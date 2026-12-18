import importlib.util
import io
import zipfile
import os
import pathlib
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-only-not-a-real-key")

MODULE_PATH = pathlib.Path(__file__).parents[1] / "services" / "manuscript-scanner" / "worker.py"
spec = importlib.util.spec_from_file_location("orvania_scanner_worker", MODULE_PATH)
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)


class FakeSocket:
    def __init__(self, response):
        self.response = response
        self.sent = []

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def settimeout(self, _timeout):
        pass

    def sendall(self, data):
        self.sent.append(data)

    def recv(self, _size):
        if self.response is None:
            return b""
        response, self.response = self.response, None
        return response


class ScannerWorkerTests(unittest.TestCase):
    def scan_with_response(self, response):
        fake = FakeSocket(response)
        with patch.object(worker.socket, "create_connection", return_value=fake):
            result = worker.clamd_scan(b"safe test bytes")
        return result, fake

    def test_signature_timestamp_is_checked(self):
        stamp = datetime.now(timezone.utc).strftime("%a %b %d %H:%M:%S %Y")
        fake = FakeSocket(f"ClamAV 1.4.0/12345/{stamp}".encode() + bytes([0]))
        with patch.object(worker.socket, "create_connection", return_value=fake):
            with patch.dict(os.environ, {"MAX_SIGNATURE_AGE_HOURS": "48"}):
                self.assertLess(worker.clamd_signature_age_hours(), 1)
        self.assertEqual(fake.sent, [b"zVERSION" + bytes([0])])

    def test_stale_signature_database_fails_closed(self):
        fake = FakeSocket(b"ClamAV 1.4.0/12345/Mon Jan 01 00:00:00 2024" + bytes([0]))
        with patch.object(worker.socket, "create_connection", return_value=fake):
            with patch.dict(os.environ, {"MAX_SIGNATURE_AGE_HOURS": "48"}):
                with self.assertRaises(RuntimeError):
                    worker.clamd_signature_age_hours()
    def test_only_explicit_ok_is_clean(self):
        result, _ = self.scan_with_response(b"stream: OK\0")
        self.assertEqual(result, "clean")

    def test_found_is_infected(self):
        result, _ = self.scan_with_response(b"stream: Eicar-Test-Signature FOUND\0")
        self.assertEqual(result, "infected")

    def test_ambiguous_response_fails_closed(self):
        with self.assertRaises(RuntimeError):
            self.scan_with_response(b"stream: ERROR\0")

    def test_stream_uses_terminating_zero_length_chunk(self):
        _, fake = self.scan_with_response(b"stream: OK\0")
        self.assertTrue(fake.sent[0].startswith(b"zINSTREAM\0"))
        self.assertEqual(fake.sent[-1], b"\0\0\0\0")

    def test_rejects_wrong_bucket_and_owner_path(self):
        row = {
            "auth_user_id": "123e4567-e89b-12d3-a456-426614174000",
            "bucket_id": "public",
            "object_path": "123e4567-e89b-12d3-a456-426614174000/book.pdf",
            "file_size_bytes": 100,
        }
        with self.assertRaises(ValueError):
            worker.download_object(row)

        row["bucket_id"] = "author-manuscripts"
        row["object_path"] = "123e4567-e89b-12d3-a456-426614174001/book.pdf"
        with self.assertRaises(ValueError):
            worker.download_object(row)

    def test_rejects_path_traversal_and_encoded_path_segments(self):
        base = {
            "auth_user_id": "123e4567-e89b-12d3-a456-426614174000",
            "bucket_id": "author-manuscripts",
            "file_size_bytes": 100,
        }
        for path in (
            "123e4567-e89b-12d3-a456-426614174000/../other/file.pdf",
            "123e4567-e89b-12d3-a456-426614174000/%2e%2e/other.pdf",
            "123e4567-e89b-12d3-a456-426614174000//file.pdf",
            "123e4567-e89b-12d3-a456-426614174000\\\\other.pdf",
        ):
            row = {**base, "object_path": path}
            with self.subTest(path=path), self.assertRaises(ValueError):
                worker.download_object(row)

    def test_rejects_non_uuid_owner(self):
        row = {
            "auth_user_id": "not-a-uuid",
            "bucket_id": "author-manuscripts",
            "object_path": "not-a-uuid/book.pdf",
            "file_size_bytes": 100,
        }
        with self.assertRaises(ValueError):
            worker.download_object(row)

    def test_rejects_truncated_clamd_response(self):
        fake = FakeSocket(b"stream: OK")
        with patch.object(worker.socket, "create_connection", return_value=fake):
            with self.assertRaises(RuntimeError):
                worker.clamd_scan(b"safe test bytes")

    def test_pdf_signature_is_validated(self):
        worker.validate_file_content(b"%PDF-1.7 test", "application/pdf", "sample.pdf")
        with self.assertRaises(ValueError):
            worker.validate_file_content(b"not a pdf", "application/pdf", "sample.pdf")

    def test_extension_must_match_declared_mime(self):
        with self.assertRaises(ValueError):
            worker.validate_file_content(b"%PDF-1.7", "application/pdf", "sample.docx")

    def test_plain_text_rejects_binary_and_invalid_utf8(self):
        with self.assertRaises(ValueError):
            worker.validate_file_content(bytes([65, 0, 66]), "text/plain", "sample.txt")
        with self.assertRaises(UnicodeDecodeError):
            worker.validate_file_content(bytes([255, 254]), "text/plain", "sample.txt")

    def test_docx_and_odt_reject_corrupt_zip(self):
        with self.assertRaises(ValueError):
            worker.validate_file_content(b"not a zip", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "sample.docx")
        with self.assertRaises(ValueError):
            worker.validate_file_content(b"not a zip", "application/vnd.oasis.opendocument.text", "sample.odt")
    def test_valid_docx_container_is_accepted(self):
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("[Content_Types].xml", "<Types/>")
            archive.writestr("word/document.xml", "<document/>")
        worker.validate_file_content(data.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "sample.docx")

    def test_valid_odt_container_is_accepted(self):
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w") as archive:
            info = zipfile.ZipInfo("mimetype")
            info.compress_type = zipfile.ZIP_STORED
            archive.writestr(info, "application/vnd.oasis.opendocument.text")
            archive.writestr("content.xml", "<document/>")
        worker.validate_file_content(data.getvalue(), "application/vnd.oasis.opendocument.text", "sample.odt")

    def test_docx_archive_expansion_limit_fails_closed(self):
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("[Content_Types].xml", "<Types/>")
            archive.writestr("word/document.xml", "A" * 200000)
        with self.assertRaises(ValueError):
            worker.validate_file_content(data.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "sample.docx")

    def test_archive_path_traversal_is_rejected(self):
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("[Content_Types].xml", "<Types/>")
            archive.writestr("word/document.xml", "<document/>")
            archive.writestr("../outside.txt", "bad")
        with self.assertRaises(ValueError):
            worker.validate_file_content(data.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "sample.docx")
    def test_rejects_oversized_metadata_before_download(self):
        row = {
            "auth_user_id": "123e4567-e89b-12d3-a456-426614174000",
            "bucket_id": "author-manuscripts",
            "object_path": "123e4567-e89b-12d3-a456-426614174000/book.pdf",
            "file_size_bytes": worker.MAX_BYTES + 1,
        }
        with self.assertRaises(ValueError):
            worker.download_object(row)


if __name__ == "__main__":
    unittest.main()
