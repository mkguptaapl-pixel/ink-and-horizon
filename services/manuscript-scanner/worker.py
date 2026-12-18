#!/usr/bin/env python3
"""Fail-closed ClamAV worker for ORVANIA private manuscript submissions."""
from __future__ import annotations

import json
import io
import os
import socket
import struct
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import uuid
from datetime import datetime, timezone

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
CLAMD_HOST = os.getenv("CLAMD_HOST", "clamav")
CLAMD_PORT = int(os.getenv("CLAMD_PORT", "3310"))
POLL_SECONDS = max(5, int(os.getenv("POLL_SECONDS", "15")))
BATCH_SIZE = min(25, max(1, int(os.getenv("BATCH_SIZE", "5"))))
MAX_BYTES = 25 * 1024 * 1024
SCANNER_NAME = "clamav-clamd"


def api_request(path: str, *, method: str = "GET", payload=None, max_response_bytes=1_000_000):
    body = payload
    headers = {
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
    }
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(
        f"{SUPABASE_URL}{path}", data=body, headers=headers, method=method
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        raw = response.read(max_response_bytes + 1)
    if len(raw) > max_response_bytes:
        raise ValueError("Supabase response exceeded the configured size limit")
    return raw


def fetch_pending():
    query = urllib.parse.urlencode({
        "select": "id,auth_user_id,bucket_id,object_path,file_size_bytes,declared_mime_type,original_filename,scan_status,object_deleted_at",
        "scan_status": "eq.pending",
        "object_deleted_at": "is.null",
        "order": "created_at.asc",
        "limit": str(BATCH_SIZE),
    })
    raw = api_request(f"/rest/v1/author_manuscript_submissions?{query}")
    return json.loads(raw or b"[]")


def download_object(row):
    owner = row["auth_user_id"]
    path = row["object_path"]
    if row["bucket_id"] != "author-manuscripts":
        raise ValueError("Unexpected bucket")
    if not isinstance(owner, str) or not isinstance(path, str):
        raise ValueError("Owner and object path must be strings")
    try:
        if str(uuid.UUID(owner)) != owner.lower():
            raise ValueError("Owner ID is not a canonical UUID")
    except (ValueError, AttributeError) as exc:
        raise ValueError("Owner ID is not a valid UUID") from exc
    # Reject encoded separators, traversal segments, empty segments and
    # backslashes before constructing the Storage API URL.
    if urllib.parse.unquote(path) != path or "\\" in path:
        raise ValueError("Object path contains encoded or unsafe characters")
    segments = path.split("/")
    if len(segments) < 2 or segments[0] != owner or any(
        segment in {"", ".", ".."} or any(ord(char) < 32 for char in segment)
        for segment in segments
    ):
        raise ValueError("Object path is not safely scoped to the submission owner")
    expected_size = int(row["file_size_bytes"])
    if expected_size < 1 or expected_size > MAX_BYTES:
        raise ValueError("Submission size is outside the approved limit")
    encoded = urllib.parse.quote(path, safe="/")
    raw = api_request(
        f"/storage/v1/object/{row['bucket_id']}/{encoded}",
        max_response_bytes=MAX_BYTES,
    )
    if len(raw) != expected_size:
        raise ValueError("Stored object size does not match submission metadata")
    validate_file_content(raw, row["declared_mime_type"], row["original_filename"])
    return raw


def validate_file_content(data: bytes, mime: str, filename: str) -> None:
    suffix = os.path.splitext(filename.lower())[1]
    allowed = {"application/pdf": ".pdf", "application/msword": ".doc", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx", "application/vnd.oasis.opendocument.text": ".odt", "application/rtf": ".rtf", "text/rtf": ".rtf", "text/plain": ".txt"}
    if mime not in allowed or suffix != allowed[mime]: raise ValueError("Filename extension and MIME type mismatch")
    if mime == "application/pdf":
        if not data.startswith(b"%PDF-"): raise ValueError("Invalid PDF signature")
        return
    if mime == "application/msword":
        if not data.startswith(bytes.fromhex("D0CF11E0A1B11AE1")): raise ValueError("Invalid DOC signature")
        return
    if mime in {"application/rtf", "text/rtf"}:
        if not data.lstrip().startswith(bytes([123, 92, 114, 116, 102])): raise ValueError("Invalid RTF signature")
        return
    if mime == "text/plain":
        if bytes([0]) in data: raise ValueError("NUL byte in text file")
        data.decode("utf-8", "strict")
        return
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            entries = archive.infolist()
            if not entries or len(entries) > 5000: raise ValueError("Invalid archive entry count")
            names = set()
            expanded = 0
            for entry in entries:
                name = entry.filename
                if not name or name.startswith("/") or chr(92) in name or any(part in {"", ".", ".."} for part in name.rstrip("/").split("/")): raise ValueError("Unsafe archive path")
                if name in names or entry.flag_bits & 1: raise ValueError("Duplicate or encrypted archive entry")
                names.add(name)
                if entry.file_size > 67108864: raise ValueError("Archive entry too large")
                expanded += entry.file_size
                if expanded > 104857600: raise ValueError("Archive expanded size too large")
                if entry.file_size and (entry.compress_size == 0 or entry.file_size > max(entry.compress_size, 1) * 200): raise ValueError("Unsafe compression ratio")
            if mime.endswith("wordprocessingml.document"):
                if "[Content_Types].xml" not in names or "word/document.xml" not in names: raise ValueError("Invalid DOCX package")
            else:
                if entries[0].filename != "mimetype" or entries[0].compress_type != zipfile.ZIP_STORED: raise ValueError("Invalid ODT mimetype entry")
                if archive.read("mimetype") != b"application/vnd.oasis.opendocument.text": raise ValueError("Invalid ODT mimetype")
    except (zipfile.BadZipFile, zipfile.LargeZipFile, OSError) as exc:
        raise ValueError("Corrupt document archive") from exc

def clamd_scan(data: bytes) -> str:
    """Return exactly OK or FOUND; raise on daemon errors or protocol ambiguity."""
    with socket.create_connection((CLAMD_HOST, CLAMD_PORT), timeout=30) as sock:
        sock.settimeout(120)
        sock.sendall(b"zINSTREAM\0")
        for offset in range(0, len(data), 64 * 1024):
            chunk = data[offset:offset + 64 * 1024]
            sock.sendall(struct.pack("!I", len(chunk)))
            sock.sendall(chunk)
        sock.sendall(struct.pack("!I", 0))
        response = bytearray()
        while not response.endswith(b"\0") and len(response) < 4096:
            part = sock.recv(1024)
            if not part:
                break
            response.extend(part)
    if not response.endswith(bytes([0])):
        raise RuntimeError("ClamAV response was empty, truncated or oversized")
    result = bytes(response[:-1]).decode("utf-8", "strict")
    if result == "stream: OK":
        return "clean"
    if result.startswith("stream: ") and result.endswith(" FOUND"):
        return "infected"
    raise RuntimeError(f"ClamAV returned an ambiguous/error response: {result[:200]}")


def clamd_signature_age_hours() -> float:
    """Read ClamAV signature build date and fail closed if stale/unparseable."""
    with socket.create_connection((CLAMD_HOST, CLAMD_PORT), timeout=15) as sock:
        sock.settimeout(15)
        sock.sendall(b"zVERSION\0")
        response = bytearray()
        while not response.endswith(bytes([0])) and len(response) < 1024:
            part = sock.recv(256)
            if not part: break
            response.extend(part)
    if not response.endswith(bytes([0])):
        raise RuntimeError("ClamAV VERSION response was truncated")
    version = bytes(response[:-1]).decode("utf-8", "strict")
    pieces = version.split("/", 2)
    if len(pieces) != 3:
        raise RuntimeError("ClamAV VERSION response has no signature timestamp")
    try:
        built_at = datetime.strptime(pieces[2], "%a %b %d %H:%M:%S %Y").replace(tzinfo=timezone.utc)
    except ValueError as exc:
        raise RuntimeError("ClamAV signature timestamp is unrecognised") from exc
    age = (datetime.now(timezone.utc) - built_at).total_seconds() / 3600
    if age < -1:
        raise RuntimeError("ClamAV signature timestamp is in the future")
    max_age = max(1, int(os.getenv("MAX_SIGNATURE_AGE_HOURS", "48")))
    if age > max_age:
        raise RuntimeError(f"ClamAV signatures are stale: age_hours={age:.1f}, max_hours={max_age}")
    return age
def write_scan_result(submission_id: str, status: str):
    if status not in {"clean", "infected", "error"}:
        raise ValueError("Invalid scan status")
    query = urllib.parse.urlencode({"id": f"eq.{submission_id}", "scan_status": "eq.pending"})
    payload = {
        "scan_status": status,
        "scanned_at": datetime.now(timezone.utc).isoformat(),
        "scanner_name": SCANNER_NAME,
    }
    api_request(
        f"/rest/v1/author_manuscript_submissions?{query}",
        method="PATCH",
        payload=payload,
    )


def process(row):
    submission_id = row["id"]
    try:
        content = download_object(row)
        status = clamd_scan(content)
        write_scan_result(submission_id, status)
        print(json.dumps({"event": "scan_completed", "submission_id": submission_id, "status": status}))
    except urllib.error.HTTPError as exc:
        # Retry rate limits, auth/configuration and server-side failures. Missing
        # objects or rejected requests are permanent for this submission.
        if exc.code in {400, 404, 410, 422}:
            try:
                write_scan_result(submission_id, "error")
            except Exception as update_exc:
                print(json.dumps({"event": "scan_result_write_failed", "submission_id": submission_id, "reason": type(update_exc).__name__}))
            print(json.dumps({"event": "scan_error", "submission_id": submission_id, "reason": "HTTPError", "http_status": exc.code}))
        else:
            print(json.dumps({"event": "scan_deferred", "submission_id": submission_id, "reason": "HTTPError", "http_status": exc.code}))
    except (urllib.error.URLError, TimeoutError, socket.timeout, ConnectionError) as exc:
        # Connectivity outages must never become a clean result; leave pending
        # so a later poll can retry after the network or daemon recovers.
        print(json.dumps({"event": "scan_deferred", "submission_id": submission_id, "reason": type(exc).__name__}))
    except Exception as exc:
        # Ambiguous scanner output and integrity failures are fail-closed.
        try:
            write_scan_result(submission_id, "error")
        except Exception as update_exc:
            print(json.dumps({"event": "scan_result_write_failed", "submission_id": submission_id, "reason": type(update_exc).__name__}))
        print(json.dumps({"event": "scan_error", "submission_id": submission_id, "reason": type(exc).__name__}))


def main():
    if not SUPABASE_URL.startswith("https://"):
        raise SystemExit("SUPABASE_URL must use HTTPS")
    while True:
        try:
            age = clamd_signature_age_hours()
            print(json.dumps({"event": "scanner_health_ok", "signature_age_hours": round(age, 2)}))
            for row in fetch_pending():
                process(row)
        except Exception as exc:
            print(json.dumps({"event": "poll_failed", "reason": type(exc).__name__}))
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
