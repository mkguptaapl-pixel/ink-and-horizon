#!/usr/bin/env python3
"""Quarantine-only ORVANIA parser prototype. No network, storage promotion, or DB access."""
from __future__ import annotations

import hashlib
import json
import os
import stat
import sys
import zipfile
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree as ET

MAX_BYTES = 50 * 1024 * 1024
MAX_ENTRIES = 1000
MAX_MEMBER_BYTES = 25 * 1024 * 1024
MAX_EXPANDED_BYTES = 100 * 1024 * 1024
MAX_COMPRESSION_RATIO = 100
MAX_TEXT_CHARS = 1_000_000
MAX_XML_BYTES = 25 * 1024 * 1024
ROOT = Path(os.environ.get("QUARANTINE_DIR", "/quarantine")).resolve()
SUPPORTED = {".txt", ".docx", ".odt"}


class Rejected(Exception):
    pass


def fail(reason: str, code: int = 1) -> int:
    print(json.dumps({"outcome": "rejected", "reason": reason}), file=sys.stderr)
    return code


def checked_path(raw: str) -> Path:
    candidate = Path(raw)
    if not candidate.is_absolute():
        candidate = ROOT / candidate
    try:
        resolved = candidate.resolve(strict=True)
    except (OSError, RuntimeError) as exc:
        raise Rejected("Input path cannot be resolved") from exc
    if resolved == ROOT or ROOT not in resolved.parents:
        raise Rejected("Input must resolve inside QUARANTINE_DIR")
    try:
        mode = candidate.lstat().st_mode
    except OSError as exc:
        raise Rejected("Input metadata cannot be read") from exc
    if stat.S_ISLNK(mode) or not stat.S_ISREG(mode):
        raise Rejected("Only regular, non-symlink files are accepted")
    # Reject symlinked parent components as well.
    current = candidate
    while current != ROOT and current != current.parent:
        if current.is_symlink():
            raise Rejected("Symlink path components are not accepted")
        current = current.parent
    return resolved


def read_member(archive: zipfile.ZipFile, info: zipfile.ZipInfo) -> bytes:
    if info.flag_bits & 0x1:
        raise Rejected("Encrypted ZIP members are not accepted")
    if info.file_size > MAX_MEMBER_BYTES:
        raise Rejected("ZIP member exceeds the per-file expansion limit")
    if info.file_size and (info.compress_size == 0 or info.file_size / info.compress_size > MAX_COMPRESSION_RATIO):
        raise Rejected("ZIP compression ratio exceeds the safety limit")
    data = archive.read(info)
    if len(data) != info.file_size or len(data) > MAX_MEMBER_BYTES:
        raise Rejected("ZIP member size did not match its declared size")
    return data


def parse_safe_xml(content: bytes):
    if len(content) > MAX_XML_BYTES or b"\\x00" in content:
        raise Rejected("XML is oversized or uses an unsupported encoding")
    try:
        content.decode("utf-8-sig", errors="strict")
    except UnicodeDecodeError as exc:
        raise Rejected("XML must use UTF-8 encoding in this prototype") from exc
    upper = content.upper()
    if b"<!DOCTYPE" in upper or b"<!ENTITY" in upper:
        raise Rejected("Unsafe XML declarations")
    return ET.fromstring(content)


def inspect_archive(path: Path) -> tuple[str, str]:
    try:
        with zipfile.ZipFile(path, "r") as archive:
            infos = archive.infolist()
            if not infos or len(infos) > MAX_ENTRIES:
                raise Rejected("ZIP entry count is outside the safety limit")
            total = 0
            seen = set()
            for info in infos:
                name = info.filename
                pure = PurePosixPath(name)
                if not name or pure.is_absolute() or ".." in pure.parts or "\\" in name:
                    raise Rejected("Unsafe ZIP member path")
                normalized = str(pure)
                if normalized in seen:
                    raise Rejected("Duplicate ZIP member path")
                seen.add(normalized)
                mode = (info.external_attr >> 16) & 0xFFFF
                if stat.S_ISLNK(mode):
                    raise Rejected("ZIP symbolic links are not accepted")
                # Enforce archive-member limits against every central-directory
                # entry, including media/attachments that this text extractor
                # never opens. Otherwise oversized or highly-compressed unused
                # members can bypass the documented package policy.
                if info.flag_bits & 0x1:
                    raise Rejected("Encrypted ZIP members are not accepted")
                if info.file_size > MAX_MEMBER_BYTES:
                    raise Rejected("ZIP member exceeds the per-file expansion limit")
                if info.file_size and (info.compress_size == 0 or info.file_size / info.compress_size > MAX_COMPRESSION_RATIO):
                    raise Rejected("ZIP compression ratio exceeds the safety limit")
                total += info.file_size
                if total > MAX_EXPANDED_BYTES:
                    raise Rejected("Total ZIP expansion exceeds the safety limit")
            names = {item.filename for item in infos}
            suffix = path.suffix.lower()
            if suffix == ".docx":
                if "[Content_Types].xml" not in names or "word/document.xml" not in names:
                    raise Rejected("File is not a valid DOCX package")
                lowered_names = {name.lower() for name in names}
                if any(name.endswith("vbaproject.bin") for name in lowered_names):
                    raise Rejected("Macro-enabled document content is not accepted")
                if any(name.startswith(("word/embeddings/", "word/activex/")) for name in lowered_names):
                    raise Rejected("Embedded objects and ActiveX content are not accepted")
                content_types = read_member(archive, archive.getinfo("[Content_Types].xml"))
                parse_safe_xml(content_types)
                content = read_member(archive, archive.getinfo("word/document.xml"))
                for name in names:
                    if name.endswith(".rels"):
                        rels = read_member(archive, archive.getinfo(name))
                        root = parse_safe_xml(rels)
                        if any(node.attrib.get("TargetMode", "").lower() == "external" for node in root):
                            raise Rejected("External DOCX relationships are not accepted")
                kind = "docx"
            elif suffix == ".odt":
                lowered_names = {name.lower() for name in names}
                if any(name.startswith(("basic/", "scripts/", "objectreplacements/")) or name.startswith("objects/") for name in lowered_names):
                    raise Rejected("ODT scripts and embedded objects are not accepted")
                if "mimetype" not in names or "content.xml" not in names:
                    raise Rejected("File is not a valid ODT package")
                if infos[0].filename != "mimetype" or infos[0].compress_type != zipfile.ZIP_STORED:
                    raise Rejected("ODT mimetype must be the first uncompressed ZIP member")
                mime = read_member(archive, archive.getinfo("mimetype"))
                if mime != b"application/vnd.oasis.opendocument.text":
                    raise Rejected("ODT mimetype is invalid")
                content = read_member(archive, archive.getinfo("content.xml"))
                kind = "odt"
            else:
                raise Rejected("Unsupported archive format")
            root = parse_safe_xml(content)
            text = " ".join((node.text or "").strip() for node in root.iter() if node.text and node.text.strip())
            return kind, text
    except (zipfile.BadZipFile, KeyError, OSError, ET.ParseError, RuntimeError) as exc:
        raise Rejected("Malformed or unreadable document package") from exc


def parse(path: Path) -> dict:
    size = path.stat().st_size
    if size < 1 or size > MAX_BYTES:
        raise Rejected("File size is outside the 1 byte–50 MiB pilot limit")
    suffix = path.suffix.lower()
    if suffix not in SUPPORTED:
        raise Rejected("Prototype supports .txt, .docx and .odt only; PDF and RTF are not enabled")
    raw_hash = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            raw_hash.update(chunk)
    if suffix == ".txt":
        try:
            text = path.read_text(encoding="utf-8", errors="strict")
        except (UnicodeDecodeError, OSError) as exc:
            raise Rejected("Text file is not valid UTF-8") from exc
        if "\x00" in text:
            raise Rejected("NUL byte detected in text file")
        kind = "txt"
    else:
        kind, text = inspect_archive(path)
    if len(text) > MAX_TEXT_CHARS:
        raise Rejected("Extracted text exceeds the output limit")
    return {
        "outcome": "extracted_prototype_only",
        "format": kind,
        "sha256": raw_hash.hexdigest(),
        "bytes": size,
        "characters": len(text),
        "text": text,
        "note": "No database update, storage promotion, AI review, or author download is performed."
    }


def main() -> int:
    if len(sys.argv) != 2:
        return fail("Usage: parser.py <quarantined-file>")
    try:
        file = checked_path(sys.argv[1])
        result = parse(file)
        print(json.dumps(result, ensure_ascii=False))
        return 0
    except Rejected as exc:
        return fail(str(exc))
    except Exception:
        return fail("Unexpected parser failure; rejected without extraction")


if __name__ == "__main__":
    raise SystemExit(main())
