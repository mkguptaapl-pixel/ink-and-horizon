import importlib.util
import os
import pathlib
import unittest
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

    def test_only_explicit_ok_is_clean(self):
        result, _ = self.scan_with_response(b"stream: OK\\0")
        self.assertEqual(result, "clean")

    def test_found_is_infected(self):
        result, _ = self.scan_with_response(b"stream: Eicar-Test-Signature FOUND\\0")
        self.assertEqual(result, "infected")

    def test_ambiguous_response_fails_closed(self):
        with self.assertRaises(RuntimeError):
            self.scan_with_response(b"stream: ERROR\\0")

    def test_stream_uses_terminating_zero_length_chunk(self):
        _, fake = self.scan_with_response(b"stream: OK\\0")
        self.assertTrue(fake.sent[0].startswith(b"zINSTREAM\\0"))
        self.assertEqual(fake.sent[-1], b"\\0\\0\\0\\0")

    def test_rejects_wrong_bucket_and_owner_path(self):
        row = {
            "auth_user_id": "author-uuid",
            "bucket_id": "public",
            "object_path": "author-uuid/book.pdf",
            "file_size_bytes": 100,
        }
        with self.assertRaises(ValueError):
            worker.download_object(row)

        row["bucket_id"] = "author-manuscripts"
        row["object_path"] = "another-author/book.pdf"
        with self.assertRaises(ValueError):
            worker.download_object(row)

    def test_rejects_oversized_metadata_before_download(self):
        row = {
            "auth_user_id": "author-uuid",
            "bucket_id": "author-manuscripts",
            "object_path": "author-uuid/book.pdf",
            "file_size_bytes": worker.MAX_BYTES + 1,
        }
        with self.assertRaises(ValueError):
            worker.download_object(row)


if __name__ == "__main__":
    unittest.main()
