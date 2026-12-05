import base64
import json
import os
import time
import unittest
from unittest.mock import patch
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from starlette.requests import Request
from fastapi import HTTPException
import server


class VoiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_accepts_current_signed_event_and_requires_configuration(self):
        key = Ed25519PrivateKey.generate()
        body = json.dumps({"data": {"event_type": "test", "payload": {}}}).encode()
        timestamp = str(int(time.time())).encode()
        signature = base64.b64encode(key.sign(timestamp + b"|" + body))
        async def receive():
            return {"type": "http.request", "body": body}
        request = Request({"type": "http", "headers": [
            (b"telnyx-timestamp", timestamp), (b"telnyx-signature-ed25519", signature),
        ]}, receive)
        public_key = base64.b64encode(key.public_key().public_bytes_raw()).decode()
        with patch.dict(os.environ, {"TELNYX_PUBLIC_KEY": public_key}):
            self.assertEqual((await server.telnyx_webhook(request)).status_code, 200)
        with patch.dict(os.environ, {"TELNYX_PUBLIC_KEY": ""}):
            with self.assertRaises(HTTPException) as result:
                await server.telnyx_webhook(request)
            self.assertEqual(result.exception.status_code, 503)

    async def test_call_events_and_summaries_only_resolve_one_matching_call(self):
        prefix = "synthetic-call-prefix-"
        first = {"status": "ended"}
        second = {"status": "dialing"}
        with patch.dict(server.active_calls, {prefix + "first": first, prefix + "second": second}, clear=True):
            self.assertIsNone(server._find_call(""))
            self.assertIsNone(server._find_call(prefix))
            self.assertIs(server._find_call(prefix + "fir"), first)
            self.assertIs(server._find_call(prefix + "second"), second)
            self.assertEqual((await server.get_call_summary(prefix)).status_code, 404)
