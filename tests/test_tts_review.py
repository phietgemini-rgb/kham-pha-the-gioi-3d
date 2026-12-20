"""Independent review repros: mocks only; no provider calls or real config writes."""
import asyncio
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ai_tts_server as server
from speech_text import normalize_spoken_text


class TextReview(unittest.TestCase):
    def test_R2_card_millions_do_not_become_meters(self):
        self.assertEqual(normalize_spoken_text('Massive 14M km² White Ice Continent', 'en'),
                         'Massive 14 million square kilometers White Ice Continent')

    def test_R5_numeric_comparisons_are_not_html(self):
        self.assertEqual(normalize_spoken_text('1 < 2 và 3 > 2.', 'vi'), '1 < 2 và 3 > 2.')


class ConfigReview(unittest.IsolatedAsyncioTestCase):
    async def request(self, body):
        class Writer:
            def __init__(self): self.data = bytearray()
            def write(self, data): self.data.extend(data)
            async def drain(self): pass
            def close(self): pass
        raw = json.dumps(body).encode()
        reader = asyncio.StreamReader()
        reader.feed_data(b'POST /api/config HTTP/1.1\r\nContent-Length: ' + str(len(raw)).encode() + b'\r\n\r\n' + raw)
        reader.feed_eof()
        writer = Writer()
        await server.handle_client(reader, writer)
        return bytes(writer.data)

    async def test_R7_failed_config_write_must_not_report_success(self):
        with tempfile.TemporaryDirectory() as folder:
            # Missing parent forces a write failure without changing actual settings.
            path = Path(folder) / 'missing-parent' / 'config.json'
            with patch.object(server, 'CONFIG_FILE', path), patch.dict(server.os.environ, {}, clear=True):
                response = await self.request({'geminiApiKey': 'review-placeholder-not-a-real-key'})
                self.assertFalse(path.exists())
                self.assertNotIn(b'200 OK', response, 'save failed, yet API claimed HTTP success')

    async def test_R8_control_saved_key_roundtrip(self):
        with tempfile.TemporaryDirectory() as folder:
            with patch.object(server, 'CONFIG_FILE', Path(folder) / 'config.json'), patch.dict(server.os.environ, {}, clear=True):
                response = await self.request({'geminiApiKey': 'review-placeholder-not-a-real-key'})
                self.assertIn(b'200 OK', response)
                self.assertEqual(server.load_gemini_api_key(), 'review-placeholder-not-a-real-key')


if __name__ == '__main__':
    unittest.main()
