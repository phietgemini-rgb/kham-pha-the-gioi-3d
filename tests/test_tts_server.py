import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ai_tts_server as server
from speech_text import normalize_spoken_text


class TextTests(unittest.TestCase):
    def test_localized_measurements(self):
        self.assertEqual(normalize_spoken_text('652.230 km²; 1.234,05 m²; 41,1%; 2.745m.', 'vi'), '652230 ki lô mét vuông; 1234 phẩy không năm mét vuông; 41 phẩy một phần trăm; 2745 mét.')
        self.assertEqual(normalize_spoken_text('652,230 km²; 0.44 km²; 9.58%; 2kg.', 'en'), '652230 square kilometers; 0 point four four square kilometers; 9 point five eight percent; 2 kilograms.')

    def test_vietnamese_preserves_all_ten_distinct_selected_voices(self):
        selected = []
        for voice in server.VOICE_CATALOG:
            profile = server.resolve_voice_profile(voice['id'], 'vi')
            self.assertEqual(profile['neuralVoice'], voice['neuralVoice'])
            self.assertEqual(profile['gender'], voice['gender'])
            selected.append(profile['neuralVoice'])
        self.assertEqual(len(set(selected)), 10, 'Ten voice choices must not collapse into two native voices')
        expected = {
            'fr-FR-RemyMultilingualNeural',
            'en-US-AndrewMultilingualNeural',
            'en-US-BrianMultilingualNeural',
            'en-AU-WilliamMultilingualNeural',
            'de-DE-FlorianMultilingualNeural',
            'en-US-AvaMultilingualNeural',
            'en-US-EmmaMultilingualNeural',
            'fr-FR-VivienneMultilingualNeural',
            'de-DE-SeraphinaMultilingualNeural',
            'pt-BR-ThalitaMultilingualNeural',
        }
        self.assertEqual(set(selected), expected)
        self.assertEqual(server.resolve_voice_profile('vi-hoaimy', 'vi')['neuralVoice'], 'en-US-EmmaMultilingualNeural')
        self.assertEqual(server.resolve_voice_profile('vi-namminh', 'vi')['neuralVoice'], 'en-US-AndrewMultilingualNeural')
        self.assertEqual(server.resolve_voice_profile('ai-aoede', 'vi')['neuralVoice'], 'en-US-AvaMultilingualNeural')
        self.assertEqual(server.resolve_voice_profile('MULTI_AUTO', 'vi')['neuralVoice'], 'fr-FR-RemyMultilingualNeural')

    def test_decorations_and_empty_text(self):
        self.assertEqual(normalize_spoken_text('🌍 Cartoon: Nano Banana AI khám phá Việt Nam!', 'vi'), 'khám phá Việt Nam!')
        self.assertEqual(normalize_spoken_text('🎉', 'en'), '')


class ServerTests(unittest.IsolatedAsyncioTestCase):
    async def test_failed_clause_is_not_dropped_or_cached(self):
        async def provider(clause, *args):
            if 'second' in clause: raise RuntimeError('provider failure')
            return b'a' * 300
        with tempfile.TemporaryDirectory() as folder, patch.object(server, 'CACHE_DIR', Path(folder)), patch.object(server, 'load_gemini_api_key', return_value=''), patch.object(server, 'synthesize_single_clause_mp3', side_effect=provider):
            with self.assertRaisesRegex(RuntimeError, 'incomplete_audio'):
                await server.synthesize_neural_audio('First clause! second clause!', 'en', 'ai-aoede', 1)
            self.assertEqual(list(Path(folder).iterdir()), [])

    async def test_successful_clauses_remain_in_order_and_cache_is_complete(self):
        async def provider(clause, *args):
            if clause.startswith('First'):
                await asyncio.sleep(0.01)
                return b'a' * 300
            return b'b' * 300
        with tempfile.TemporaryDirectory() as folder, patch.object(server, 'CACHE_DIR', Path(folder)), patch.object(server, 'load_gemini_api_key', return_value=''), patch.object(server, 'synthesize_single_clause_mp3', side_effect=provider):
            data, mime = await server.synthesize_neural_audio('First clause! Second clause!', 'en', 'ai-aoede', 1)
            self.assertEqual(data, b'a' * 300 + b'b' * 300)
            self.assertEqual(mime, 'audio/mpeg')
            self.assertEqual(next(Path(folder).iterdir()).read_bytes(), data)

    async def request(self, request):
        class Writer:
            def __init__(self): self.data = bytearray()
            def write(self, data): self.data.extend(data)
            async def drain(self): pass
            def close(self): pass
        reader = asyncio.StreamReader()
        reader.feed_data(request); reader.feed_eof()
        writer = Writer()
        await server.handle_client(reader, writer)
        return bytes(writer.data)

    async def test_provider_failure_returns_json_error_for_client_fallback(self):
        with patch.object(server, 'synthesize_neural_audio', side_effect=RuntimeError('secret provider details')):
            response = await self.request(b'GET /api/tts?text=Hello&lang=en HTTP/1.1\r\n\r\n')
        self.assertIn(b'503 Service Unavailable', response)
        self.assertIn(b'speech_unavailable', response)
        self.assertNotIn(b'secret provider details', response)

    async def test_invalid_language_speed_and_body_are_rejected(self):
        for query in ['text=Hello&lang=xx', 'text=Hello&speed=NaN', 'text=Hello&speed=99']:
            response = await self.request(('GET /api/tts?' + query + ' HTTP/1.1\r\n\r\n').encode())
            self.assertIn(b'400 Bad Request', response)

    async def test_config_camel_case_key_matches_frontend(self):
        body = json.dumps({'geminiApiKey': 'test-key'}).encode()
        with patch.object(server, 'save_gemini_api_key') as save, patch.object(server, 'load_gemini_api_key', return_value=''):
            response = await self.request(b'POST /api/config HTTP/1.1\r\nContent-Length: ' + str(len(body)).encode() + b'\r\n\r\n' + body)
            save.assert_called_once_with('test-key')
        self.assertIn(b'200 OK', response)

    async def test_voice_presets_have_distinct_cache_keys(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(server, 'CACHE_DIR', Path(folder)), patch.object(server, 'load_gemini_api_key', return_value=''), patch.object(server, 'synthesize_single_clause_mp3', new=AsyncMock(return_value=b'a' * 300)):
            await server.synthesize_neural_audio('Xin chào!', 'vi', 'ai-aoede', 1)
            await server.synthesize_neural_audio('Xin chào!', 'vi', 'ai-kore', 1)
            self.assertEqual(len(list(Path(folder).iterdir())), 2)

    def test_prosody_word_boundaries_and_clause_splitting(self):
        profile = server.VOICE_BY_ID[server.DEFAULT_VOICE_ID]
        # 'hoa', 'hoang', 'Seychellois', 'reason why ' must NOT falsely trigger exclamation/question
        rate_oa, pitch_oa, vol_oa = server.compute_clause_prosody(
            'Những đóa hoa tulip hoang dã mọc trên thảo nguyên.', 0, 1, profile
        )
        self.assertEqual((rate_oa, pitch_oa, vol_oa), ('+0%', '+0Hz', '+2%'))
        rate_sey, pitch_sey, vol_sey = server.compute_clause_prosody(
            'Seychellois cuisine features fresh grilled fish.', 0, 1, profile
        )
        self.assertEqual((rate_sey, pitch_sey, vol_sey), ('+0%', '+0Hz', '+2%'))
        rate_why, pitch_why, vol_why = server.compute_clause_prosody(
            'This explains why the coast stays warm.', 0, 1, profile
        )
        self.assertEqual((rate_why, pitch_why, vol_why), ('+0%', '+0Hz', '+2%'))
        # Standalone 'Oa' and leading 'Why' still trigger properly
        self.assertEqual(server.compute_clause_prosody('Oa, thật đẹp', 0, 1, profile)[1], '+4Hz')
        self.assertEqual(server.compute_clause_prosody('Why do penguins swim', 0, 1, profile)[1], '+5Hz')
        # Short colon label must NOT be split into tiny fragments
        self.assertEqual(
            server.split_into_expressive_clauses('Thủ đô: Kabul, Châu lục: Châu Á'),
            ['Thủ đô: Kabul, Châu lục: Châu Á'],
        )

    def test_native_vi_voices_allowed_and_distinct_gemini_voices(self):
        self.assertEqual(server.resolve_voice_profile('vi-VN-HoaiMyNeural', 'vi')['neuralVoice'], 'vi-VN-HoaiMyNeural')
        self.assertEqual(server.resolve_voice_profile('vi-VN-NamMinhNeural', 'vi')['neuralVoice'], 'vi-VN-NamMinhNeural')
        self.assertEqual(server.resolve_voice_profile('vi-VN-HoaiMyNeural', 'en')['neuralVoice'], 'en-US-AvaMultilingualNeural')
        self.assertEqual(server.resolve_voice_profile('vi-VN-NamMinhNeural', 'en')['neuralVoice'], 'en-US-BrianMultilingualNeural')
        gem_voices = [v['geminiVoice'] for v in server.VOICE_CATALOG]
        self.assertEqual(len(set(gem_voices)), 10, 'All 10 catalog voices must map to distinct Gemini voices')

    async def test_static_whitelist_head_method_and_csrf_protection(self):
        # Blocked sensitive/source files
        for blocked in ['/ai_tts_server.py', '/.runtime/tts-server.log', '/assets/tts_config.json', '/speech_text.py']:
            resp = await self.request(f'GET {blocked} HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n'.encode())
            self.assertIn(b'404 Not Found', resp, blocked)

        # Allowed static file + HEAD returns headers only with non-zero Content-Length
        head_resp = await self.request(b'HEAD /index.html HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n')
        head_part, _, body_part = head_resp.partition(b'\r\n\r\n')
        self.assertIn(b'200 OK', head_part)
        self.assertIn(b'text/html; charset=utf-8', head_part)
        self.assertEqual(body_part, b'')

        # Method not allowed
        put_resp = await self.request(b'PUT /index.html HTTP/1.1\r\n\r\n')
        self.assertIn(b'405 Method Not Allowed', put_resp)

        # Invalid JSON on POST /api/tts returns 400 invalid_request (not empty_audio)
        bad_json_resp = await self.request(b'POST /api/tts HTTP/1.1\r\nContent-Length: 7\r\n\r\n{badjso')
        self.assertIn(b'400 Bad Request', bad_json_resp)
        self.assertIn(b'invalid_request', bad_json_resp)

        # CSRF on POST /api/config: reject external Origin
        body = json.dumps({'geminiApiKey': 'evil'}).encode()
        csrf_resp = await self.request(
            b'POST /api/config HTTP/1.1\r\nOrigin: https://evil.example\r\nContent-Length: '
            + str(len(body)).encode() + b'\r\n\r\n' + body
        )
        self.assertIn(b'403 Forbidden', csrf_resp)
        self.assertNotIn(b'Access-Control-Allow-Origin: *', csrf_resp)

    async def test_gemini_circuit_breaker_and_same_gender_edge_fallback(self):
        calls = []
        async def edge_mock(clause, voice_name, *args):
            calls.append(voice_name)
            if voice_name == 'en-US-AndrewMultilingualNeural':
                raise RuntimeError('NoAudioReceived')
            return b'x' * 400

        gem_calls = []
        def gem_fail(*args, **kwargs):
            gem_calls.append(1)
            raise TimeoutError('gemini timed out')

        with tempfile.TemporaryDirectory() as folder, \
             patch.object(server, 'CACHE_DIR', Path(folder)), \
             patch.object(server, 'load_gemini_api_key', return_value='fake-key'), \
             patch.object(server, 'synthesize_with_gemini_api_sync', side_effect=gem_fail), \
             patch.object(server, 'synthesize_single_clause_mp3', side_effect=edge_mock), \
             patch.object(server, '_gemini_disabled_until', 0.0):
            # 1st call: Gemini fails -> circuit breaker opens; Andrew fails -> falls back to Remy (same male gender)
            data1, mime1, eng1, voice1 = await server.synthesize_neural_audio_with_meta(
                'Xin chào Việt Nam.', 'vi', 'en-US-AndrewMultilingualNeural', 1.0
            )
            self.assertEqual(mime1, 'audio/mpeg')
            self.assertEqual(eng1, 'edge-neural-fallback')
            self.assertEqual(voice1, 'fr-FR-RemyMultilingualNeural')
            self.assertEqual(len(gem_calls), 1)

            # 2nd call during cooldown: Gemini is skipped immediately (still 1 call)
            await server.synthesize_neural_audio_with_meta(
                'Câu thứ hai.', 'vi', 'en-US-BrianMultilingualNeural', 1.0
            )
            self.assertEqual(len(gem_calls), 1)

    def test_python_speech_text_fixes_parity(self):
        self.assertEqual(normalize_spoken_text('Ha Long Bay Natural Wonder', 'en'), 'Ha Long Bay Natural Wonder')
        self.assertEqual(normalize_spoken_text('M-Pesa và I. M. Pei', 'vi'), 'M-Pesa và I. M. Pei')
        self.assertEqual(normalize_spoken_text('Dân số 10M. Tốc độ 80 km/h.', 'vi'), 'Dân số 10 triệu. Tốc độ 80 ki lô mét trên giờ.')
        self.assertEqual(normalize_spoken_text('Nhiệt độ –5°C ngày 2025-12-20.', 'vi'), 'Nhiệt độ âm 5 độ C ngày 20 tháng 12 năm 2025.')
        self.assertEqual(normalize_spoken_text('587,000 sq km at 80 km/h', 'en'), '587000 square kilometers at 80 kilometers per hour')

    def test_strip_mp3_container_headers_removes_id3v2_and_tag(self):
        # ID3v2 header of size 5 + fake payload + ID3v1 TAG (128 bytes)
        id3v2 = b'ID3\x03\x00\x00\x00\x00\x00\x05hello'
        payload = b'\xff\xf3\x64\xc4' + b'\x00' * 140
        id3v1 = b'TAG' + b'\x00' * 125
        self.assertEqual(server.strip_mp3_container_headers(id3v2 + payload + id3v1), payload)


if __name__ == '__main__':
    unittest.main()
