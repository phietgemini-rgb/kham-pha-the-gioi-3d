#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
============================================================================
AI NEURAL VOICE NARRATOR SERVER (ai_tts_server.py)
Cung cấp hệ thống 10 Giọng Đọc AI Neural Đa Ngôn Ngữ (Multilingual Neural HD)
đồng bộ từ ứng dụng Lồng Tiếng YouTube (5 Nam • 5 Nữ) và hỗ trợ trực tiếp
Google Gemini 2.5 Native TTS (gemini-2.5-flash-preview-tts):
- 5 Nam: Remy (Mặc định), Andrew, Brian, William, Florian
- 5 Nữ: Ava, Emma, Vivienne, Seraphina, Thalita
- Tự động phân tích từng vế câu (Multi-Clause Prosody Contouring) với ranh giới
  từ Unicode chuẩn xác, Circuit Breaker cho Gemini TTS, fallback cùng giới tính
  khi Edge TTS gặp lỗi nhất thời, và HTTP Server an toàn theo whitelist.
============================================================================
"""

import asyncio
import base64
import contextvars
import hashlib
import json
import math
import mimetypes
import os
import re
import struct
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT_DIR / '.runtime' / 'python'))
try:
    import edge_tts
except ImportError:
    edge_tts = None

from speech_text import normalize_spoken_text

HOST = "127.0.0.1"
PORT = 8765

CACHE_DIR = ROOT_DIR / "assets" / "tts_cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)
CONFIG_FILE = ROOT_DIR / "assets" / "tts_config.json"

EDGE_SLOTS = asyncio.Semaphore(6)
CLAUSE_TIMEOUT = 7.0
SYNTHESIS_TIMEOUT = 20.0
GEMINI_TIMEOUT = 6.0
GEMINI_COOLDOWN_SECONDS = 120.0
CACHE_MAX_BYTES = 200 * 1024 * 1024  # 200 MB
MAX_HEADER_LINES = 64
MAX_HEADER_LINE_BYTES = 8192

_gemini_disabled_until = 0.0
_cache_write_counter = 0
_last_synthesis_meta: contextvars.ContextVar[tuple[str, str]] = contextvars.ContextVar(
    "last_synthesis_meta", default=("edge-neural-hd", "")
)

# Đăng ký MIME types tường minh (tránh lỗi Registry trên Windows sạch)
for _mime, _ext in [
    ("text/html", ".html"),
    ("text/html", ".htm"),
    ("application/javascript", ".js"),
    ("application/javascript", ".mjs"),
    ("text/css", ".css"),
    ("application/json", ".json"),
    ("application/geo+json", ".geojson"),
    ("image/svg+xml", ".svg"),
    ("image/png", ".png"),
    ("image/jpeg", ".jpg"),
    ("image/jpeg", ".jpeg"),
    ("image/webp", ".webp"),
    ("image/x-icon", ".ico"),
    ("font/woff2", ".woff2"),
    ("font/woff", ".woff"),
    ("font/ttf", ".ttf"),
    ("audio/mpeg", ".mp3"),
    ("audio/wav", ".wav"),
]:
    mimetypes.add_type(_mime, _ext)


def _format_content_type(ctype: str) -> str:
    if ctype.startswith("text/") or ctype in (
        "application/javascript",
        "application/json",
        "application/geo+json",
        "image/svg+xml",
    ):
        return f"{ctype}; charset=utf-8"
    return ctype


def prune_audio_cache(cache_dir: Path = None, max_bytes: int = CACHE_MAX_BYTES):
    """Cắt tỉa thư mục cache theo LRU (mtime cũ nhất) khi vượt ngưỡng dung lượng."""
    target = cache_dir or CACHE_DIR
    try:
        entries = []
        total = 0
        for p in target.iterdir():
            if not p.is_file() or p.suffix.lower() not in (".mp3", ".wav"):
                continue
            st = p.stat()
            total += st.st_size
            entries.append((st.st_mtime, st.st_size, p))
        if total <= max_bytes:
            return
        goal = int(max_bytes * 0.85)
        entries.sort(key=lambda item: item[0])
        for _, size, p in entries:
            if total <= goal:
                break
            try:
                p.unlink(missing_ok=True)
                total -= size
            except OSError:
                pass
    except OSError:
        pass


def write_audio_cache(path: Path, data: bytes):
    """Readers must never observe a half-written audio file."""
    global _cache_write_counter
    temp_name = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
            temp_name = temp.name
            temp.write(data)
        os.replace(temp_name, path)
        _cache_write_counter += 1
        if _cache_write_counter % 20 == 0:
            prune_audio_cache(path.parent)
    except OSError:
        pass  # A read-only cache must not prevent speech.
    finally:
        if temp_name and os.path.exists(temp_name):
            try:
                os.unlink(temp_name)
            except OSError:
                pass


DEFAULT_VOICE_ID = "fr-FR-RemyMultilingualNeural"

# Danh sách 10 Giọng Đọc AI Neural Đa Ngôn Ngữ (10 giọng Gemini riêng biệt, không trùng)
VOICE_CATALOG = [
    {
        "id": "fr-FR-RemyMultilingualNeural",
        "name": "Nam 1 • Remy",
        "gender": "male",
        "badge": "🎙️ Nam • Trầm ấm, tự nhiên (Mặc định)",
        "badgeEn": "🎙️ Male • Warm & natural (Default)",
        "neuralVoice": "fr-FR-RemyMultilingualNeural",
        "geminiVoice": "Orus",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "en-US-AndrewMultilingualNeural",
        "name": "Nam 2 • Andrew",
        "gender": "male",
        "badge": "🎬 Nam • Trầm ấm, điện ảnh Mỹ",
        "badgeEn": "🎬 Male • Warm & cinematic US",
        "neuralVoice": "en-US-AndrewMultilingualNeural",
        "geminiVoice": "Puck",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "en-US-BrianMultilingualNeural",
        "name": "Nam 3 • Brian",
        "gender": "male",
        "badge": "🧭 Nam • Trẻ trung, phóng sự",
        "badgeEn": "🧭 Male • Youthful documentary",
        "neuralVoice": "en-US-BrianMultilingualNeural",
        "geminiVoice": "Charon",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "en-AU-WilliamMultilingualNeural",
        "name": "Nam 4 • William",
        "gender": "male",
        "badge": "📖 Nam • Chững chạc, kể chuyện",
        "badgeEn": "📖 Male • Composed storyteller",
        "neuralVoice": "en-AU-WilliamMultilingualNeural",
        "geminiVoice": "Alnilam",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "de-DE-FlorianMultilingualNeural",
        "name": "Nam 5 • Florian",
        "gender": "male",
        "badge": "🦁 Nam • Dày giọng, thuyết minh",
        "badgeEn": "🦁 Male • Rich & deep narrator",
        "neuralVoice": "de-DE-FlorianMultilingualNeural",
        "geminiVoice": "Fenrir",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "en-US-AvaMultilingualNeural",
        "name": "Nữ 1 • Ava",
        "gender": "female",
        "badge": "🌟 Nữ • Trong trẻo, truyền cảm",
        "badgeEn": "🌟 Female • Clear & expressive",
        "neuralVoice": "en-US-AvaMultilingualNeural",
        "geminiVoice": "Aoede",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "en-US-EmmaMultilingualNeural",
        "name": "Nữ 2 • Emma",
        "gender": "female",
        "badge": "🌸 Nữ • Dịu dàng, tự nhiên",
        "badgeEn": "🌸 Female • Gentle & natural",
        "neuralVoice": "en-US-EmmaMultilingualNeural",
        "geminiVoice": "Callirrhoe",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "fr-FR-VivienneMultilingualNeural",
        "name": "Nữ 3 • Vivienne",
        "gender": "female",
        "badge": "✨ Nữ • Thanh lịch, nhẹ nhàng",
        "badgeEn": "✨ Female • Elegant & soft",
        "neuralVoice": "fr-FR-VivienneMultilingualNeural",
        "geminiVoice": "Kore",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "de-DE-SeraphinaMultilingualNeural",
        "name": "Nữ 4 • Seraphina",
        "gender": "female",
        "badge": "🧚 Nữ • Sắc nét, biểu cảm",
        "badgeEn": "🧚 Female • Crisp & expressive",
        "neuralVoice": "de-DE-SeraphinaMultilingualNeural",
        "geminiVoice": "Leda",
        "basePitch": 0,
        "baseRate": 0,
    },
    {
        "id": "pt-BR-ThalitaMultilingualNeural",
        "name": "Nữ 5 • Thalita",
        "gender": "female",
        "badge": "🌈 Nữ • Ấm áp, giàu cảm xúc",
        "badgeEn": "🌈 Female • Warm & emotional",
        "neuralVoice": "pt-BR-ThalitaMultilingualNeural",
        "geminiVoice": "Zephyr",
        "basePitch": 0,
        "baseRate": 0,
    },
]

VOICE_BY_ID = {v["id"]: v for v in VOICE_CATALOG}

# Giọng tiếng Việt bản địa cho phép chọn đích danh qua API (không bị chặn cứng)
NATIVE_VI_PROFILES = {
    "vi-VN-HoaiMyNeural": {
        "id": "vi-VN-HoaiMyNeural",
        "name": "Nữ Việt • Hoài My",
        "gender": "female",
        "badge": "🇻🇳 Nữ • Giọng Việt chuẩn bản địa",
        "badgeEn": "🇻🇳 Female • Native Vietnamese",
        "neuralVoice": "vi-VN-HoaiMyNeural",
        "geminiVoice": "Aoede",
        "basePitch": 0,
        "baseRate": 0,
    },
    "vi-VN-NamMinhNeural": {
        "id": "vi-VN-NamMinhNeural",
        "name": "Nam Việt • Nam Minh",
        "gender": "male",
        "badge": "🇻🇳 Nam • Giọng Việt chuẩn bản địa",
        "badgeEn": "🇻🇳 Male • Native Vietnamese",
        "neuralVoice": "vi-VN-NamMinhNeural",
        "geminiVoice": "Orus",
        "basePitch": 0,
        "baseRate": 0,
    },
}

# Hỗ trợ ánh xạ các mã cũ & tên ngắn sang 10 giọng Multilingual Neural mới
VOICE_ALIASES = {
    "MULTI_AUTO": DEFAULT_VOICE_ID,
    "ai-orus": "fr-FR-RemyMultilingualNeural",
    "ai-puck": "en-US-AndrewMultilingualNeural",
    "ai-charon": "en-US-BrianMultilingualNeural",
    "ai-fenrir": "de-DE-FlorianMultilingualNeural",
    "ai-aoede": "en-US-AvaMultilingualNeural",
    "ai-kore": "fr-FR-VivienneMultilingualNeural",
    "ai-leda": "de-DE-SeraphinaMultilingualNeural",
    "ai-zephyr": "pt-BR-ThalitaMultilingualNeural",
    "vi-hoaimy": "en-US-EmmaMultilingualNeural",
    "vi-namminh": "en-US-AndrewMultilingualNeural",
    "en-ava": "en-US-AvaMultilingualNeural",
    "en-andrew": "en-US-AndrewMultilingualNeural",
    "en-ana": "de-DE-SeraphinaMultilingualNeural",
    "en-aria": "fr-FR-VivienneMultilingualNeural",
}

MALE_FALLBACK_CHAIN = [
    "fr-FR-RemyMultilingualNeural",
    "en-US-BrianMultilingualNeural",
    "en-AU-WilliamMultilingualNeural",
    "de-DE-FlorianMultilingualNeural",
]
FEMALE_FALLBACK_CHAIN_VI = [
    "vi-VN-HoaiMyNeural",
    "en-US-AvaMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "pt-BR-ThalitaMultilingualNeural",
    "fr-FR-VivienneMultilingualNeural",
    "de-DE-SeraphinaMultilingualNeural",
]
FEMALE_FALLBACK_CHAIN_EN = [
    "en-US-AvaMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "pt-BR-ThalitaMultilingualNeural",
    "fr-FR-VivienneMultilingualNeural",
    "de-DE-SeraphinaMultilingualNeural",
]


def load_gemini_api_key() -> str:
    env_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or ""
    if env_key.strip():
        return env_key.strip()
    if CONFIG_FILE.exists():
        try:
            data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            return str(data.get("gemini_api_key", "")).strip()
        except Exception:
            pass
    return ""


def save_gemini_api_key(api_key: str):
    global _gemini_disabled_until
    CONFIG_FILE.write_text(
        json.dumps({"gemini_api_key": (api_key or "").strip()}, indent=2),
        encoding="utf-8",
    )
    _gemini_disabled_until = 0.0


def resolve_voice_profile(voice_key: str, lang: str) -> dict:
    if voice_key in NATIVE_VI_PROFILES:
        profile = dict(NATIVE_VI_PROFILES[voice_key])
    else:
        mapped_id = VOICE_ALIASES.get(voice_key, voice_key)
        if mapped_id in VOICE_BY_ID:
            profile = dict(VOICE_BY_ID[mapped_id])
        else:
            profile = dict(VOICE_BY_ID[DEFAULT_VOICE_ID])

    # Nếu giọng bản địa vi-* được dùng cho tiếng Anh, tự chuyển sang giọng tiếng Anh cùng giới tính
    if lang == "en" and profile["neuralVoice"].startswith("vi-"):
        profile["neuralVoice"] = (
            "en-US-AvaMultilingualNeural"
            if profile["gender"] == "female"
            else "en-US-BrianMultilingualNeural"
        )
    return profile


def get_fallback_voices(profile: dict, lang: str) -> list[str]:
    primary = profile["neuralVoice"]
    if profile.get("gender") == "female":
        chain = FEMALE_FALLBACK_CHAIN_VI if lang == "vi" else FEMALE_FALLBACK_CHAIN_EN
    else:
        chain = MALE_FALLBACK_CHAIN
    return [v for v in chain if v != primary][:2]


def split_into_expressive_clauses(cleaned_text: str) -> list[str]:
    """
    Tách câu thành các vế ngữ điệu hợp lý mà không cắt vụn nhãn ngắn (như 'Thủ đô:'):
    - Tách tại dấu ! hoặc ? (ranh giới cảm thán / câu hỏi thực sự).
    - Nếu câu <= 140 ký tự và không có [! ?] ngăn cách nhiều câu -> giữ nguyên 1 vế duy nhất.
    - Nếu dài > 140 ký tự, chỉ tách tại ; hoặc : khi cả 2 bên đều >= 25 ký tự;
      và chỉ tách theo dấu phẩy khi cả 2 nửa đều >= 35 ký tự.
    """
    text = cleaned_text.strip()
    if not text:
        return []

    primary_parts = [p.strip() for p in re.split(r"(?<=[!?])\s+", text) if p.strip()]
    clauses = []
    for part in primary_parts:
        if len(part) <= 140:
            clauses.append(part)
            continue

        # Chỉ tách tại ; hoặc : khi cả hai bên đều đủ dài (>= 25 ký tự)
        sub_parts = [part]
        colon_splits = [s.strip() for s in re.split(r"(?<=[;:])\s+", part) if s.strip()]
        if len(colon_splits) > 1:
            merged = []
            for seg in colon_splits:
                if merged and (len(merged[-1]) < 25 or len(seg) < 25):
                    merged[-1] = f"{merged[-1]} {seg}"
                else:
                    merged.append(seg)
            if len(merged) > 1 and all(len(m) >= 25 for m in merged):
                sub_parts = merged

        for sub in sub_parts:
            if len(sub) > 140 and ", " in sub:
                comma_sub = sub.split(", ")
                mid = max(1, len(comma_sub) // 2)
                first_half = (", ".join(comma_sub[:mid]) + ",").strip()
                second_half = ", ".join(comma_sub[mid:]).strip()
                if len(first_half) >= 35 and len(second_half) >= 35:
                    clauses.append(first_half)
                    clauses.append(second_half)
                else:
                    clauses.append(sub)
            else:
                clauses.append(sub)

    return clauses if clauses else [text]


_EXCLAMATION_RE = re.compile(
    r"(?<![^\W_])(?:xin\s+chào|chào\s+mừng|oa|tuyệt\s+vời|chúc\s+mừng|chính\s+xác|"
    r"welcome|wow|awesome|congratulations|hello)(?![^\W_])",
    re.I | re.U,
)
_QUESTION_HEAD_RE = re.compile(
    r"^(?:[\"'‘“(\[]\s*)?(?:đố\s+em|em\s+có\s+biết|các\s+em\s+có\s+biết|vì\s+sao|tại\s+sao|"
    r"did\s+you\s+know|which\s+country|why)(?![^\W_])",
    re.I | re.U,
)
_HIGHLIGHT_RE = re.compile(
    r"(?<![^\W_])(?:thủ\s+đô|đặc\s+biệt|nổi\s+tiếng|lớn\s+nhất|duy\s+nhất|quốc\s+kỳ|"
    r"capital|famous|largest)(?![^\W_])",
    re.I | re.U,
)


def compute_clause_prosody(
    clause: str,
    clause_idx: int,
    total_clauses: int,
    profile: dict,
    base_speed: float = 1.0,
    style_hint: str = "",
) -> tuple[str, str, str]:
    """
    Tính toán bộ 3 thông số nhấn nhá (rate, pitch, volume) riêng cho từng vế câu
    với ranh giới từ Unicode (tránh khớp nhầm chuỗi con 'oa', 'hello', 'why ').
    """
    s = clause.strip()

    pitch_hz = int(profile.get("basePitch", 2))
    rate_delta = int(profile.get("baseRate", 0))
    vol_pct = 2

    is_exclamation = "!" in s or bool(_EXCLAMATION_RE.search(s))
    is_question = "?" in s or bool(_QUESTION_HEAD_RE.search(s))
    has_numbers = bool(re.search(r"\d", s))
    has_highlight = bool(_HIGHLIGHT_RE.search(s))

    if is_exclamation or style_hint == "excited":
        pitch_hz += 4
        rate_delta += 3
        vol_pct = 8
    elif is_question or style_hint == "question":
        pitch_hz += 5
        rate_delta -= 2
        vol_pct = 6
    elif has_numbers:
        pitch_hz += 1
        rate_delta -= 3
        vol_pct = 5
    elif has_highlight:
        pitch_hz += 2
        rate_delta -= 1
        vol_pct = 5
    elif clause_idx == 0 and total_clauses > 1:
        pitch_hz += 2
        rate_delta += 1
        vol_pct = 4
    elif clause_idx == total_clauses - 1 and total_clauses > 1:
        pitch_hz -= 1
        rate_delta -= 2
        vol_pct = 2

    total_rate_pct = int(round((base_speed - 1.0) * 100)) + rate_delta
    total_rate_pct = max(-35, min(45, total_rate_pct))
    pitch_hz = max(-15, min(20, pitch_hz))
    vol_pct = max(-10, min(20, vol_pct))

    return f"{total_rate_pct:+d}%", f"{pitch_hz:+d}Hz", f"{vol_pct:+d}%"


_BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
_BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
_SR_V1 = [44100, 48000, 32000, 0]
_SR_V2 = [22050, 24000, 16000, 0]
_SR_V25 = [11025, 12000, 8000, 0]


def strip_mp3_container_headers(data: bytes) -> bytes:
    """
    Bóc ID3v2 header ở đầu, Xing/Info VBR header ở frame đầu, và ID3v1 TAG cuối
    trước khi nối nhiều đoạn MP3. Dữ liệu không phải MP3/ID3 được giữ nguyên.
    """
    if not data:
        return data
    pos = 0
    end = len(data)
    if end >= 10 and data[:3] == b"ID3":
        size = (
            ((data[6] & 0x7F) << 21)
            | ((data[7] & 0x7F) << 14)
            | ((data[8] & 0x7F) << 7)
            | (data[9] & 0x7F)
        )
        if 10 + size < end:
            pos = 10 + size
    if end - pos >= 128 and data[end - 128 : end - 125] == b"TAG":
        end -= 128
    # Kiểm tra frame MPEG đầu tiên có chứa Xing/Info header hay không
    if pos + 4 <= end and data[pos] == 0xFF and (data[pos + 1] & 0xE0) == 0xE0:
        b1, b2 = data[pos + 1], data[pos + 2]
        ver = (b1 >> 3) & 0x03
        layer = (b1 >> 1) & 0x03
        br_idx = (b2 >> 4) & 0x0F
        sr_idx = (b2 >> 2) & 0x03
        pad = (b2 >> 1) & 0x01
        if ver != 1 and layer == 1 and br_idx not in (0, 15) and sr_idx != 3:
            if ver == 3:
                br = _BITRATES_V1_L3[br_idx] * 1000
                sr = _SR_V1[sr_idx]
                flen = int(144 * br / sr) + pad
            else:
                br = _BITRATES_V2_L3[br_idx] * 1000
                sr = _SR_V2[sr_idx] if ver == 2 else _SR_V25[sr_idx]
                flen = int(72 * br / sr) + pad
            if 4 < flen < (end - pos):
                first_frame = data[pos : pos + flen]
                if b"Xing" in first_frame[:64] or b"Info" in first_frame[:64]:
                    pos += flen
    return data[pos:end]


def join_mp3_segments(segments: list[bytes]) -> bytes:
    if len(segments) <= 1:
        return segments[0] if segments else b""
    cleaned = [strip_mp3_container_headers(seg) for seg in segments]
    return b"".join(cleaned)


def pcm16_to_wav_bytes(pcm_bytes: bytes, sample_rate: int = 24000, channels: int = 1) -> bytes:
    """Đóng gói dữ liệu PCM 16-bit trả về từ Gemini 2.5 Native TTS thành WAV chuẩn."""
    byte_rate = sample_rate * channels * 2
    block_align = channels * 2
    data_size = len(pcm_bytes)
    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF",
        36 + data_size,
        b"WAVE",
        b"fmt ",
        16,
        1,  # PCM
        channels,
        sample_rate,
        byte_rate,
        block_align,
        16,  # bits per sample
        b"data",
        data_size,
    )
    return header + pcm_bytes


def synthesize_with_gemini_api_sync(
    cleaned_text: str, lang: str, gemini_voice: str, api_key: str, style_hint: str = ""
) -> bytes:
    """
    Gọi trực tiếp mô hình giọng đọc gemini-2.5-flash-preview-tts chính thức của Google Gemini
    khi người dùng cấu hình GEMINI_API_KEY (timeout ngắn 6s để bảo vệ độ trễ).
    """
    if not api_key or not cleaned_text:
        return b""

    style_vi = {
        "excited": "tươi vui, hào hứng, nhấn nhá rõ ràng",
        "question": "gợi mở tò mò, lên giọng nhẹ cuối câu hỏi",
        "fact": "rõ ràng, chậm rãi ở các con số và địa danh",
    }.get(style_hint, "tự nhiên, ấm áp, chuyên nghiệp, có nhấn nhá biểu cảm")
    style_en = {
        "excited": "cheerful, enthusiastic, lively",
        "question": "curious and engaging with natural rising intonation",
        "fact": "clear, steady, well-paced on numbers and names",
    }.get(style_hint, "warm, expressive, engaging storytelling")

    prompt_prefix = (
        f"Hãy đọc đoạn thuyết minh sau cho học sinh tiểu học bằng giọng kể chuyện {style_vi} "
        "(chỉ đọc đúng nội dung, không thêm từ): "
        if lang == "vi"
        else f"Read the following educational narration with a {style_en} voice (speak only the provided text): "
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": f"{prompt_prefix}{cleaned_text}"}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": gemini_voice or "Aoede"}
                }
            },
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=GEMINI_TIMEOUT) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        for p in parts:
            inline = p.get("inlineData", {})
            b64 = inline.get("data")
            if b64:
                raw_pcm = base64.b64decode(b64)
                return pcm16_to_wav_bytes(raw_pcm, 24000, 1)
    return b""


async def synthesize_single_clause_mp3(
    clause_text: str, voice_name: str, rate_str: str, pitch_str: str, vol_str: str
) -> bytes:
    if edge_tts is None:
        raise RuntimeError("edge_tts_unavailable")

    async def generate():
        communicate = edge_tts.Communicate(
            text=clause_text, voice=voice_name, rate=rate_str, pitch=pitch_str, volume=vol_str,
        )
        chunks = []
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                chunks.append(chunk["data"])
        audio = b"".join(chunks)
        if len(audio) <= 256:
            raise RuntimeError("empty_clause_audio")
        return audio

    async with EDGE_SLOTS:
        for attempt in range(2):
            try:
                return await asyncio.wait_for(generate(), timeout=CLAUSE_TIMEOUT)
            except Exception:
                if attempt:
                    raise


async def _synthesize_clauses_for_voice(
    clauses: list[str],
    voice_name: str,
    profile: dict,
    speed: float,
    style_hint: str,
) -> bytes:
    tasks = []
    for idx, clause in enumerate(clauses):
        rate_str, pitch_str, vol_str = compute_clause_prosody(
            clause, idx, len(clauses), profile, speed, style_hint
        )
        tasks.append(
            synthesize_single_clause_mp3(clause, voice_name, rate_str, pitch_str, vol_str)
        )
    # Fail the whole sentence if ANY clause fails. Never cache truncated narration.
    results = await asyncio.gather(*tasks, return_exceptions=True)
    if any(isinstance(result, BaseException) or not result for result in results):
        raise RuntimeError("incomplete_audio")
    audio_bytes = join_mp3_segments(results)
    if len(audio_bytes) <= 256:
        raise RuntimeError("empty_audio")
    return audio_bytes


async def synthesize_neural_audio_with_meta(
    text: str, lang: str, voice_key: str, speed: float, style_hint: str = ""
) -> tuple[bytes, str, str, str]:
    """Trả về (audio_bytes, mime_type, engine_used, voice_used)."""
    global _gemini_disabled_until
    cleaned = normalize_spoken_text(text, lang)
    if not cleaned:
        return b"", "audio/mpeg", "none", ""

    profile = resolve_voice_profile(voice_key, lang)
    gemini_key = load_gemini_api_key()

    # 1. Nếu có GEMINI_API_KEY và circuit breaker đang mở, thử Gemini 2.5 Native TTS (timeout 6s)
    if gemini_key and time.monotonic() >= _gemini_disabled_until:
        gem_cache_id = hashlib.sha256(
            f"gemini_v2|{profile['geminiVoice']}|{lang}|{speed:.2f}|{style_hint}|{cleaned}".encode("utf-8")
        ).hexdigest()[:28]
        gem_cache_file = CACHE_DIR / f"{gem_cache_id}.wav"
        if gem_cache_file.exists() and gem_cache_file.stat().st_size > 512:
            return gem_cache_file.read_bytes(), "audio/wav", "gemini-2.5-native-tts", profile["geminiVoice"]
        try:
            wav_bytes = await asyncio.wait_for(
                asyncio.to_thread(
                    synthesize_with_gemini_api_sync,
                    cleaned,
                    lang,
                    profile["geminiVoice"],
                    gemini_key,
                    style_hint,
                ),
                timeout=GEMINI_TIMEOUT + 1.0,
            )
            if len(wav_bytes) > 512:
                write_audio_cache(gem_cache_file, wav_bytes)
                return wav_bytes, "audio/wav", "gemini-2.5-native-tts", profile["geminiVoice"]
            _gemini_disabled_until = time.monotonic() + GEMINI_COOLDOWN_SECONDS
        except Exception:
            _gemini_disabled_until = time.monotonic() + GEMINI_COOLDOWN_SECONDS

    # 2. Tổng hợp bằng Multilingual Neural HD (có timeout riêng & fallback cùng giới tính)
    primary_voice = profile["neuralVoice"]
    clauses = split_into_expressive_clauses(cleaned)

    async def try_edge_voice(vname: str, is_fallback: bool) -> tuple[bytes, str, str, str]:
        cache_id = hashlib.sha256(
            f"distinct_v7|{vname}|{profile['id'] if not is_fallback else vname}|{profile['basePitch']}|{profile['baseRate']}|{lang}|{speed:.2f}|{style_hint}|{cleaned}".encode("utf-8")
        ).hexdigest()[:28]
        cache_file = CACHE_DIR / f"{cache_id}.mp3"
        if cache_file.exists() and cache_file.stat().st_size > 256:
            engine = "edge-neural-fallback" if is_fallback else "edge-neural-hd"
            return cache_file.read_bytes(), "audio/mpeg", engine, vname

        audio_bytes = await _synthesize_clauses_for_voice(clauses, vname, profile, speed, style_hint)
        write_audio_cache(cache_file, audio_bytes)
        engine = "edge-neural-fallback" if is_fallback else "edge-neural-hd"
        return audio_bytes, "audio/mpeg", engine, vname

    async def synthesize_edge_with_fallback() -> tuple[bytes, str, str, str]:
        last_error = None
        candidates = [(primary_voice, False)] + [(fb, True) for fb in get_fallback_voices(profile, lang)]
        for vname, is_fb in candidates:
            try:
                return await try_edge_voice(vname, is_fb)
            except Exception as exc:
                last_error = exc
        raise last_error or RuntimeError("incomplete_audio")

    return await asyncio.wait_for(synthesize_edge_with_fallback(), timeout=SYNTHESIS_TIMEOUT)


async def synthesize_neural_audio(
    text: str, lang: str, voice_key: str, speed: float, style_hint: str = ""
) -> tuple[bytes, str]:
    audio_bytes, mime_type, engine_used, voice_used = await synthesize_neural_audio_with_meta(
        text, lang, voice_key, speed, style_hint
    )
    _last_synthesis_meta.set((engine_used, voice_used))
    return audio_bytes, mime_type


PUBLIC_CORS_HEADERS = (
    "Access-Control-Allow-Origin: *\r\n"
    "Access-Control-Allow-Methods: GET, POST, HEAD, OPTIONS\r\n"
    "Access-Control-Allow-Headers: Content-Type, Authorization\r\n"
    "Access-Control-Allow-Private-Network: true\r\n"
)

ALLOWED_CONFIG_ORIGINS = {
    f"http://{HOST}:{PORT}",
    f"http://localhost:{PORT}",
}

ALLOWED_ROOT_FILES = {"index.html", "favicon.ico"}
ALLOWED_DIR_EXTS = {
    "css": {".css", ".map"},
    "js": {".js", ".mjs"},
    "data": {".js", ".json", ".geojson"},
}
ALLOWED_ASSETS_CARDS_EXTS = {".png", ".jpg", ".jpeg", ".svg", ".webp"}


def is_allowed_static_file(target_file: Path) -> bool:
    """Chỉ phục vụ đúng danh sách tệp/thư mục tài nguyên ứng dụng (whitelist)."""
    try:
        rel = target_file.relative_to(ROOT_DIR)
    except ValueError:
        return False
    if not target_file.is_file() or target_file == CONFIG_FILE:
        return False
    parts = rel.parts
    if not parts:
        return False
    # Chặn mọi tệp/thư mục ẩn (.runtime, .git, ...)
    if any(p.startswith(".") for p in parts):
        return False
    if len(parts) == 1:
        return parts[0].lower() in ALLOWED_ROOT_FILES
    top = parts[0].lower()
    ext = target_file.suffix.lower()
    if top in ALLOWED_DIR_EXTS:
        return ext in ALLOWED_DIR_EXTS[top]
    if top == "assets" and len(parts) >= 3 and parts[1].lower() == "cards":
        return ext in ALLOWED_ASSETS_CARDS_EXTS
    return False


def _config_cors_headers(origin: str) -> str:
    if origin and origin in ALLOWED_CONFIG_ORIGINS:
        return (
            f"Access-Control-Allow-Origin: {origin}\r\n"
            "Vary: Origin\r\n"
            "Access-Control-Allow-Methods: POST, OPTIONS\r\n"
            "Access-Control-Allow-Headers: Content-Type\r\n"
        )
    return "Vary: Origin\r\n"


async def _send_response(
    writer: asyncio.StreamWriter,
    status: str,
    body: bytes,
    content_type: str,
    cors_headers: str = PUBLIC_CORS_HEADERS,
    extra_headers: str = "",
    head_only: bool = False,
):
    header = (
        f"HTTP/1.1 {status}\r\n"
        f"{cors_headers}"
        f"Content-Type: {content_type}\r\n"
        f"{extra_headers}"
        f"Content-Length: {len(body)}\r\n"
        f"Connection: close\r\n\r\n"
    )
    writer.write(header.encode("utf-8"))
    if not head_only and body:
        writer.write(body)
    await writer.drain()


async def handle_client(reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
    try:
        request_line = await asyncio.wait_for(reader.readline(), timeout=10.0)
        if not request_line or len(request_line) > MAX_HEADER_LINE_BYTES:
            return

        parts = request_line.decode("utf-8", errors="ignore").strip().split(" ")
        if len(parts) < 2:
            return
        method, raw_path = parts[0].upper(), parts[1]

        headers: dict[str, str] = {}
        content_length = 0
        seen_content_length = False
        header_count = 0
        while True:
            hline = await asyncio.wait_for(reader.readline(), timeout=5.0)
            if not hline or hline in (b"\r\n", b"\n"):
                break
            header_count += 1
            if header_count > MAX_HEADER_LINES or len(hline) > MAX_HEADER_LINE_BYTES:
                raise ValueError("headers_too_large")
            hstr = hline.decode("utf-8", errors="ignore").strip()
            if ":" not in hstr:
                continue
            hname, hval = hstr.split(":", 1)
            hname_l = hname.strip().lower()
            hval_s = hval.strip()
            if hname_l == "content-length":
                if seen_content_length:
                    raise ValueError("duplicate_content_length")
                seen_content_length = True
                content_length = int(hval_s)
            headers[hname_l] = hval_s

        if content_length < 0 or content_length > 262144:
            raise ValueError("request_too_large")

        if method not in ("GET", "HEAD", "POST", "OPTIONS"):
            await _send_response(
                writer,
                "405 Method Not Allowed",
                b'{"error":"method_not_allowed"}',
                "application/json; charset=utf-8",
                extra_headers="Allow: GET, HEAD, POST, OPTIONS\r\n",
            )
            return

        parsed_url = urllib.parse.urlparse(raw_path)
        route = parsed_url.path
        query = urllib.parse.parse_qs(parsed_url.query)
        origin = headers.get("origin", "")
        is_head = method == "HEAD"

        if method == "OPTIONS":
            if route == "/api/config":
                if origin and origin not in ALLOWED_CONFIG_ORIGINS:
                    await _send_response(
                        writer,
                        "403 Forbidden",
                        b'{"error":"forbidden_origin"}',
                        "application/json; charset=utf-8",
                        cors_headers=_config_cors_headers(""),
                    )
                    return
                resp = f"HTTP/1.1 204 No Content\r\n{_config_cors_headers(origin)}Content-Length: 0\r\nConnection: close\r\n\r\n"
            else:
                resp = f"HTTP/1.1 204 No Content\r\n{PUBLIC_CORS_HEADERS}Content-Length: 0\r\nConnection: close\r\n\r\n"
            writer.write(resp.encode("utf-8"))
            await writer.drain()
            return

        if route in ("/api/health", "/api/voices"):
            has_gemini = bool(load_gemini_api_key())
            gemini_cooling = has_gemini and (time.monotonic() < _gemini_disabled_until)
            payload = json.dumps(
                {
                    "ok": True,
                    "engine": "gemini-2.5-native-tts" if (has_gemini and not gemini_cooling) else "multilingual-neural-hd",
                    "hasGeminiKey": has_gemini,
                    "gemini_configured": has_gemini,
                    "geminiCoolingDown": gemini_cooling,
                    "neuralAvailable": edge_tts is not None,
                    "voices": VOICE_CATALOG,
                },
                ensure_ascii=False,
            ).encode("utf-8")
            await _send_response(
                writer,
                "200 OK",
                payload,
                "application/json; charset=utf-8",
                extra_headers="Cache-Control: no-store\r\n",
                head_only=is_head,
            )
            return

        if route == "/api/config":
            if method != "POST":
                await _send_response(
                    writer,
                    "405 Method Not Allowed",
                    b'{"error":"method_not_allowed"}',
                    "application/json; charset=utf-8",
                    cors_headers=_config_cors_headers(origin),
                    extra_headers="Allow: POST, OPTIONS\r\n",
                    head_only=is_head,
                )
                return
            if origin and origin not in ALLOWED_CONFIG_ORIGINS:
                await _send_response(
                    writer,
                    "403 Forbidden",
                    b'{"error":"forbidden_origin"}',
                    "application/json; charset=utf-8",
                    cors_headers=_config_cors_headers(""),
                )
                return
            body_bytes = (
                await asyncio.wait_for(reader.readexactly(content_length), timeout=10.0)
                if content_length > 0
                else b"{}"
            )
            try:
                data = json.loads(body_bytes.decode("utf-8"))
                if not isinstance(data, dict):
                    raise ValueError("invalid_config")
                api_key = data.get("geminiApiKey", data.get("gemini_api_key"))
                if isinstance(api_key, str):
                    save_gemini_api_key(api_key)
            except (ValueError, TypeError, UnicodeDecodeError):
                raise ValueError("invalid_config")
            has_gemini = bool(load_gemini_api_key())
            payload = json.dumps({"ok": True, "hasGeminiKey": has_gemini}).encode("utf-8")
            await _send_response(
                writer,
                "200 OK",
                payload,
                "application/json; charset=utf-8",
                cors_headers=_config_cors_headers(origin),
                extra_headers="Cache-Control: no-store\r\n",
            )
            return

        if route == "/api/tts":
            params = {}
            if method == "POST":
                if content_length > 0:
                    body_bytes = await asyncio.wait_for(reader.readexactly(content_length), timeout=10.0)
                    try:
                        params = json.loads(body_bytes.decode("utf-8"))
                    except (ValueError, TypeError, UnicodeDecodeError):
                        raise ValueError("invalid_json")
            else:
                params = {k: v[0] for k, v in query.items()}

            if not isinstance(params, dict):
                raise ValueError("invalid_request")
            text = params.get("text", "")
            lang = params.get("lang", "vi")
            voice = params.get("voice", DEFAULT_VOICE_ID)
            style_hint = params.get("style", "")
            try:
                speed = float(params.get("speed", 1.0))
            except Exception:
                raise ValueError("invalid_speed")

            if not isinstance(text, str) or len(text) > 12000:
                raise ValueError("invalid_text")
            if lang not in ("vi", "en") or not isinstance(voice, str) or not isinstance(style_hint, str):
                raise ValueError("invalid_language_or_voice")
            if not math.isfinite(speed) or not 0.5 <= speed <= 2.0:
                raise ValueError("invalid_speed")

            _last_synthesis_meta.set(("edge-neural-hd", resolve_voice_profile(voice, lang)["neuralVoice"]))
            audio_bytes, mime_type = await synthesize_neural_audio(
                text, lang, voice, speed, style_hint
            )
            engine_used, voice_used = _last_synthesis_meta.get()
            if not audio_bytes:
                await _send_response(
                    writer,
                    "400 Bad Request",
                    b'{"error":"empty_audio"}',
                    "application/json; charset=utf-8",
                    head_only=is_head,
                )
            else:
                cache_hdr = "Cache-Control: no-store\r\n" if method == "POST" else "Cache-Control: public, max-age=86400\r\n"
                meta_hdrs = (
                    f"{cache_hdr}"
                    f"X-TTS-Engine: {engine_used}\r\n"
                    f"X-TTS-Voice-Used: {voice_used}\r\n"
                    "Access-Control-Expose-Headers: X-TTS-Engine, X-TTS-Voice-Used\r\n"
                )
                await _send_response(
                    writer,
                    "200 OK",
                    audio_bytes,
                    mime_type,
                    extra_headers=meta_hdrs,
                    head_only=is_head,
                )
            return

        if method not in ("GET", "HEAD"):
            await _send_response(
                writer,
                "405 Method Not Allowed",
                b'{"error":"method_not_allowed"}',
                "application/json; charset=utf-8",
                extra_headers="Allow: GET, HEAD\r\n",
            )
            return

        rel_path = urllib.parse.unquote(route.lstrip("/"))
        if not rel_path:
            rel_path = "index.html"
        target_file = (ROOT_DIR / rel_path).resolve()
        if is_allowed_static_file(target_file):
            ctype, _ = mimetypes.guess_type(str(target_file))
            ctype = _format_content_type(ctype or "application/octet-stream")
            data = target_file.read_bytes()
            ext = target_file.suffix.lower()
            cache_hdr = (
                "Cache-Control: no-cache\r\n"
                if ext in (".html", ".htm", ".css", ".js", ".mjs")
                else "Cache-Control: public, max-age=3600\r\n"
            )
            await _send_response(
                writer,
                "200 OK",
                data,
                ctype,
                extra_headers=cache_hdr,
                head_only=is_head,
            )
        else:
            await _send_response(
                writer,
                "404 Not Found",
                b"Not Found",
                "text/plain; charset=utf-8",
                head_only=is_head,
            )
    except Exception as error:
        try:
            bad_request = isinstance(error, (ValueError, TypeError, json.JSONDecodeError))
            status = "400 Bad Request" if bad_request else "503 Service Unavailable"
            code = "invalid_request" if bad_request else "speech_unavailable"
            payload = json.dumps({"error": code, "retryable": not bad_request}).encode("utf-8")
            await _send_response(
                writer,
                status,
                payload,
                "application/json; charset=utf-8",
            )
        except Exception:
            pass
    finally:
        try:
            writer.close()
            if hasattr(writer, "wait_closed"):
                await writer.wait_closed()
        except Exception:
            pass


async def main():
    server = await asyncio.start_server(handle_client, HOST, PORT)
    print(f"[AI Neural TTS Server] Listening on http://{HOST}:{PORT}", flush=True)
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
