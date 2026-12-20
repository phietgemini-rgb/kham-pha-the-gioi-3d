# Khám Phá Trái Đất 3D

Ứng dụng web tương tác 3D khám phá **242 quốc gia và vùng lãnh thổ** kèm **2.904 thẻ tranh hoạt hình** (12 thẻ/quốc gia), bài học địa lý có hướng dẫn, chế độ đố vui trắc nghiệm và thuyết minh song ngữ Việt – Anh.

## Chơi trực tiếp trên web (GitHub Pages)

Sau khi bật GitHub Pages trên nhánh `main` (thư mục `/`), mở đường dẫn trang live của kho:
`https://phietgemini-rgb.github.io/kham-pha-the-gioi-3d/`

> Lưu ý: Trên bản web tĩnh online, trình duyệt tự chuyển sang **giọng đọc tích hợp sẵn của trình duyệt** (hoặc dùng khóa Gemini API do người dùng tự nhập cục bộ trên máy). Để dùng đầy đủ **10 giọng đọc AI phòng thu** chạy qua `ai_tts_server.py`, hãy tải kho về máy và chạy theo hướng dẫn bên dưới.

## Chạy trên máy tính (đủ 10 giọng đọc AI)

### Cách 1: Windows (nhanh nhất)
Nhấp đúp `start_app.bat` (hoặc `KhamPhaTraiDat3D.exe`). Launcher tự khởi chạy máy chủ giọng đọc tại `http://127.0.0.1:8765` và mở ứng dụng trên trình duyệt.

### Cách 2: Chạy bằng Python
```bash
pip install -r requirements-tts.txt
python -X utf8 ai_tts_server.py
```
Sau đó mở `http://127.0.0.1:8765/index.html`.

### Cách 3: Chỉ xem giao diện tĩnh (không cần Python TTS)
```bash
python -m http.server 8765
```

## Tính năng chính
- **Quả địa cầu 3D** (ngày/đêm theo thời gian thực, đường biên giới, chọn quốc gia trực tiếp).
- **242 quốc gia × 12 thẻ hoạt hình song ngữ** (`story`, `funFact`, `animal`, `plant`, `food`, `landmark`, `culture`, `language`, `area`, `population`, `ethnicity`, `economy`).
- **Bộ ảnh tối ưu WebP (`1376×768`, `q=82`)** giúp tải nhanh trên web và vừa gọn giới hạn GitHub / GitHub Pages (bản gốc `2.904` PNG `5,61 GB` được lưu riêng trên máy phát triển).
- **Chế độ Bài học địa lý & Đố vui** (che tên nước tránh lộ đáp án, nhiều dạng câu hỏi, hỗ trợ song ngữ Việt/Anh bằng phím `L`).
- **Chuẩn hóa văn bản đọc song ngữ** (`speech_text.py` ↔ `js/speech-text.js`) đồng nhất 100%, kèm bộ kiểm thử tự động trong `tests/`.

## Kiểm thử nhanh
```bash
node --test tests/test_speech_text.js tests/test_voice_review.js tests/test_voice_integrations.js
node scripts/audit_voice_corpus.js
python -X utf8 -m unittest tests.test_tts_review tests.test_tts_server -v
```

## Bảo mật
- Các tệp cục bộ như `.runtime/`, `assets/tts_cache/`, `assets/tts_config.json`, `OUTPUT/`, `scratch/` đã được chặn trong `.gitignore`.
- Không lưu khóa API cá nhân trong mã nguồn.
