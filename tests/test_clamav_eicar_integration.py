#!/usr/bin/env python3
"""Real ClamAV integration check using the harmless in-memory EICAR test pattern."""
import importlib.util
import os
import pathlib
import socket
import time

os.environ.setdefault("SUPABASE_URL", "https://disposable.invalid")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-only-not-a-real-key")
module_path = pathlib.Path(__file__).parents[1] / "services" / "manuscript-scanner" / "worker.py"
spec = importlib.util.spec_from_file_location("orvania_scanner_worker_eicar", module_path)
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)

# EICAR is a standard antivirus test signature, not executable malware.
eicar = bytes([
    88, 53, 79, 33, 80, 37, 64, 65, 80, 91, 52, 92, 80, 90, 53, 52,
    40, 80, 94, 41, 55, 67, 67, 41, 55, 125, 36, 69, 73, 67, 65, 82,
    45, 83, 84, 65, 78, 68, 65, 82, 68, 45, 65, 78, 84, 73, 86, 73,
    82, 85, 83, 45, 84, 69, 83, 84, 45, 70, 73, 76, 69, 33, 36, 72,
    43, 72, 42
]) 

deadline = time.monotonic() + 180
last_error = None
while time.monotonic() < deadline:
    try:
        with socket.create_connection((worker.CLAMD_HOST, worker.CLAMD_PORT), timeout=3):
            break
    except OSError as exc:
        last_error = exc
        time.sleep(3)
else:
    raise SystemExit(f"ClamAV did not become ready: {last_error}")

result = worker.clamd_scan(eicar)
if result != "infected":
    raise SystemExit(f"EICAR was not detected as infected (result={result!r})")
print("PASS: disposable ClamAV detected the in-memory EICAR test pattern as infected.")
