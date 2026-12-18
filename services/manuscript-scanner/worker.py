#!/usr/bin/env python3
"""Fail-closed ClamAV worker for ORVANIA private manuscript submissions.

This process is intended for a private, isolated container network. It uses a
Supabase service-role key, which must never be exposed to browsers or logs.
"""
from __future__ import annotations

import json
import os
import socket
import struct
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
CLAMD_HOST = os.getenv("CLAMD_HOST", "clamav")
CLAMD_PORT = int(os.getenv("CLAMD_PORT", "3310"))
POLL_SECONDS = max(5, int(os.getenv("POLL_SECONDS", "15")))
BATCH_SIZE = min(25, max(1, int(os.getenv("BATCH_SIZE", "5"))))
MAX_BYTES = 25 * 1024 * 1024
SCANNER_NAME = "clamav-clamd"


def api_request(path: str, *, method: str = "GET", payload=None, binary=False):
    body = payload
    headers = {
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
    }
    if payload is not None and not binary:
        body = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(
        f"{SUPABASE_URL}{path}", data=body, headers=headers, method=method
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def fetch_pending():
    query = urllib.parse.urlencode({
        "select": "id,auth_user_id,bucket_id,object_path,file_size_bytes,scan_status,object_deleted_at",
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
    if not isinstance(owner, str) or not path.startswith(owner + "/"):
        raise ValueError("Object path is not scoped to the submission owner")
    if int(row["file_size_bytes"]) < 1 or int(row["file_size_bytes"]) > MAX_BYTES:
        raise ValueError("Submission size is outside the approved limit")
    encoded = urllib.parse.quote(path, safe="/")
    raw = api_request(f"/storage/v1/object/{row['bucket_id']}/{encoded}")
    if len(raw) > MAX_BYTES:
        raise ValueError("Downloaded object exceeds the approved size limit")
    if len(raw) != int(row["file_size_bytes"]):
        raise ValueError("Stored object size does not match submission metadata")
    return raw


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
    result = bytes(response).rstrip(b"\0").decode("utf-8", "replace")
    if result.endswith(": OK"):
        return "clean"
    if result.endswith(" FOUND"):
        return "infected"
    raise RuntimeError(f"ClamAV returned an ambiguous/error response: {result[:200]}")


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
    except (urllib.error.URLError, TimeoutError, socket.timeout, ConnectionError) as exc:
        # Infrastructure outages must never become a clean result. Leave pending
        # so a later poll can retry after connectivity or the daemon recovers.
        print(json.dumps({"event": "scan_deferred", "submission_id": submission_id, "reason": type(exc).__name__}))
    except Exception as exc:
        # Ambiguous scanner output and integrity failures are fail-closed.
        # The database constraint prevents editorial review unless status=clean.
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
            for row in fetch_pending():
                process(row)
        except Exception as exc:
            print(json.dumps({"event": "poll_failed", "reason": type(exc).__name__}))
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
