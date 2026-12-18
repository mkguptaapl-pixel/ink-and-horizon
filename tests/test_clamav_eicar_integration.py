#!/usr/bin/env python3
"""Exercise the scanner against real ClamAV and a loopback-only Supabase stub."""
import importlib.util
import json
import os
import pathlib
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

os.environ.setdefault("SUPABASE_URL", "https://disposable.invalid")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-only-not-a-real-key")
module_path = pathlib.Path(__file__).parents[1] / "services" / "manuscript-scanner" / "worker.py"
spec = importlib.util.spec_from_file_location("orvania_scanner_worker_eicar", module_path)
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)

# Canonical 68-byte EICAR antivirus test pattern; never written to disk.
eicar = bytes([
    88, 53, 79, 33, 80, 37, 64, 65, 80, 91, 52, 92, 80, 90, 88, 53, 52,
    40, 80, 94, 41, 55, 67, 67, 41, 55, 125, 36, 69, 73, 67, 65, 82,
    45, 83, 84, 65, 78, 68, 65, 82, 68, 45, 65, 78, 84, 73, 86, 73,
    82, 85, 83, 45, 84, 69, 83, 84, 45, 70, 73, 76, 69, 33, 36, 72,
    43, 72, 42,
]) 
if len(eicar) != 68:
    raise SystemExit("EICAR fixture must be the canonical 68-byte test pattern")

class StubHandler(BaseHTTPRequestHandler):
    objects = {}
    updates = []
    def do_GET(self):
        prefix = "/storage/v1/object/author-manuscripts/"
        if not self.path.startswith(prefix):
            self.send_error(404)
            return
        key = self.path[len(prefix):]
        data = self.objects.get(key)
        if data is None:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_PATCH(self):
        length = int(self.headers.get("Content-Length", "0"))
        payload = json.loads(self.rfile.read(length))
        self.updates.append(payload)
        self.send_response(204)
        self.end_headers()
    def log_message(self, *_args):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), StubHandler)
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
worker.SUPABASE_URL = f"http://127.0.0.1:{server.server_port}"
owner = "123e4567-e89b-12d3-a456-426614174000"

def submission(filename, data):
    path = f"{owner}/{filename}"
    StubHandler.objects[path] = data
    return {
        "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        "auth_user_id": owner,
        "bucket_id": "author-manuscripts",
        "object_path": path,
        "file_size_bytes": len(data),
        "declared_mime_type": "text/plain",
        "original_filename": filename,
        "scan_status": "pending",
        "object_deleted_at": None,
    }

try:
    deadline = time.monotonic() + 240
    last_error = None
    while time.monotonic() < deadline:
        try:
            result = worker.clamd_scan(eicar)
            if result == "infected":
                break
            last_error = f"ClamAV returned {result!r}; signatures may still be loading"
        except (OSError, RuntimeError) as exc:
            last_error = f"{type(exc).__name__}: {exc}"
        time.sleep(5)
    else:
        raise SystemExit(f"ClamAV did not detect EICAR before timeout: {last_error}")

    # Run the real worker download -> validation -> ClamAV -> REST PATCH path.
    worker.process(submission("eicar.txt", eicar))
    if not StubHandler.updates or StubHandler.updates[-1].get("scan_status") != "infected":
        raise SystemExit(f"Worker did not persist infected quarantine status: {StubHandler.updates!r}")

    # Confirm a normal UTF-8 text manuscript traverses the same path and is clean.
    safe = b"A harmless manuscript sample for the disposable integration test."
    worker.process(submission("sample.txt", safe))
    if len(StubHandler.updates) < 2 or StubHandler.updates[-1].get("scan_status") != "clean":
        raise SystemExit(f"Worker did not persist clean scan status: {StubHandler.updates!r}")
    print("PASS: real ClamAV detected EICAR; worker persisted infected and clean results through a loopback-only Supabase stub.")
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
