import json
import os
import subprocess
import sys
import tempfile
import unittest
import zipfile
import stat
import warnings
from pathlib import Path

PARSER = Path(__file__).resolve().parents[1] / "prototypes" / "manuscript-parser" / "parser.py"


class ParserSecurityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="orvania-parser-")
        self.root = Path(self.temp.name) / "quarantine"
        self.root.mkdir()
        self.env = {**os.environ, "QUARANTINE_DIR": str(self.root)}

    def tearDown(self):
        self.temp.cleanup()

    def run_parser(self, file):
        return subprocess.run([sys.executable, str(PARSER), str(file)], env=self.env, text=True, capture_output=True, timeout=5)

    def make_docx(self, file, document=b"<document><p>Hello DOCX</p></document>", extra=None):
        with zipfile.ZipFile(file, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("[Content_Types].xml", "<Types/>")
            archive.writestr("word/document.xml", document)
            if extra:
                for name, content in extra.items():
                    archive.writestr(name, content)

    def make_odt(self, file, content=b"<document><p>Hello ODT</p></document>"):
        with zipfile.ZipFile(file, "w") as archive:
            archive.writestr("mimetype", "application/vnd.oasis.opendocument.text", compress_type=zipfile.ZIP_STORED)
            archive.writestr("content.xml", content, compress_type=zipfile.ZIP_DEFLATED)

    def test_extracts_utf8_text(self):
        file = self.root / "sample.txt"
        file.write_text("Hello ORVANIA", encoding="utf-8")
        result = self.run_parser(file)
        self.assertEqual(result.returncode, 0, result.stderr)
        payload = json.loads(result.stdout)
        self.assertEqual(payload["text"], "Hello ORVANIA")
        self.assertEqual(payload["outcome"], "extracted_prototype_only")

    def test_rejects_invalid_utf8(self):
        file = self.root / "bad.txt"
        file.write_bytes(b"\xff")
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_extracts_docx_text(self):
        file = self.root / "sample.docx"
        self.make_docx(file)
        result = self.run_parser(file)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Hello DOCX", json.loads(result.stdout)["text"])

    def test_extracts_odt_text(self):
        file = self.root / "sample.odt"
        self.make_odt(file)
        result = self.run_parser(file)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Hello ODT", json.loads(result.stdout)["text"])

    def test_rejects_legacy_and_macro_enabled_office_formats(self):
        for suffix in ('.doc', '.docm', '.dotm'):
            file = self.root / ('legacy' + suffix)
            file.write_bytes(b'legacy office payload')
            result = self.run_parser(file)
            self.assertNotEqual(result.returncode, 0, suffix + ' must remain unsupported')
            self.assertIn('rejected', result.stderr, suffix)

    def test_rejects_pdf_and_rtf_until_separately_reviewed(self):
        for suffix in (".pdf", ".rtf"):
            file = self.root / ("sample" + suffix)
            file.write_bytes(b"not enabled")
            self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_external_docx_relationships(self):
        file = self.root / "external.docx"
        self.make_docx(file, extra={"word/_rels/document.xml.rels": '<Relationships><Relationship TargetMode="External" Target="https://example.invalid"/></Relationships>'})
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_xml_entity_declarations(self):
        file = self.root / "entity.docx"
        self.make_docx(file, document=b'<!DOCTYPE x [<!ENTITY a "boom">]><x>&a;</x>')
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_macro_payload(self):
        file = self.root / "macro.docx"
        self.make_docx(file, extra={"word/vbaProject.bin": b"dummy"})
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_embedded_docx_objects(self):
        file = self.root / "embedded.docx"
        self.make_docx(file, extra={"word/embeddings/oleObject1.bin": b"dummy"})
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_odt_scripts(self):
        file = self.root / "script.odt"
        with zipfile.ZipFile(file, "w") as archive:
            archive.writestr("mimetype", "application/vnd.oasis.opendocument.text", compress_type=zipfile.ZIP_STORED)
            archive.writestr("content.xml", "<document/>")
            archive.writestr("Scripts/script.py", "print('unsafe')")
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_zip_path_traversal(self):
        file = self.root / "traversal.docx"
        self.make_docx(file, extra={"../escape.txt": b"bad"})
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_path_outside_quarantine(self):
        outside = Path(self.temp.name) / "outside.txt"
        outside.write_text("outside", encoding="utf-8")
        self.assertNotEqual(self.run_parser(outside).returncode, 0)

    def test_rejects_bad_odt_mimetype(self):
        file = self.root / "bad.odt"
        with zipfile.ZipFile(file, "w") as archive:
            archive.writestr("mimetype", "text/plain")
            archive.writestr("content.xml", "<document/>")
        self.assertNotEqual(self.run_parser(file).returncode, 0)

    def test_rejects_duplicate_zip_member_names(self):
        file = self.root / "duplicate.docx"
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", UserWarning)
            with zipfile.ZipFile(file, "w", zipfile.ZIP_DEFLATED) as archive:
                archive.writestr("[Content_Types].xml", "<Types/>")
                archive.writestr("word/document.xml", "<document>first</document>")
                archive.writestr("word/document.xml", "<document>second</document>")
        result = self.run_parser(file)
        self.assertNotEqual(result.returncode, 0, "duplicate member names must be rejected")

    def test_rejects_zip_symbolic_links(self):
        file = self.root / "symlink.docx"
        link = zipfile.ZipInfo("word/media/link")
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        with zipfile.ZipFile(file, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("[Content_Types].xml", "<Types/>")
            archive.writestr("word/document.xml", "<document>safe</document>")
            archive.writestr(link, "target.txt")
        result = self.run_parser(file)
        self.assertNotEqual(result.returncode, 0, "ZIP symbolic links must be rejected")

    def test_rejects_zip_entry_count_over_limit(self):
        file = self.root / "many-entries.docx"
        with zipfile.ZipFile(file, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("[Content_Types].xml", "<Types/>")
            archive.writestr("word/document.xml", "<document>safe</document>")
            for index in range(999):
                archive.writestr("custom/entry-%04d.xml" % index, "<x/>")
        result = self.run_parser(file)
        self.assertNotEqual(result.returncode, 0, "archives above the entry-count limit must be rejected")

    def test_rejects_oversized_unreferenced_zip_member(self):
        file = self.root / "oversized-member.docx"
        payload = b"A" * (25 * 1024 * 1024 + 1)
        self.make_docx(file, extra={"word/media/oversized.bin": payload})
        result = self.run_parser(file)
        self.assertNotEqual(result.returncode, 0, "every archive member must respect the expansion limit")

    def test_rejects_high_ratio_unreferenced_zip_member(self):
        file = self.root / "high-ratio-member.docx"
        payload = b"A" * (2 * 1024 * 1024)
        self.make_docx(file, extra={"word/media/high-ratio.bin": payload})
        result = self.run_parser(file)
        self.assertNotEqual(result.returncode, 0, "every archive member must respect the compression-ratio limit")


if __name__ == "__main__":
    unittest.main()
