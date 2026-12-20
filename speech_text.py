"""Text preparation for the local TTS endpoint (kept in parity with speech-text.js)."""
import re
import unicodedata

_EN_MONTHS = (
    "",
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
)

_META_LABEL_RE = re.compile(
    r"(?:^|[.!?]\s+)(?:Tranh\s*hoạt\s*hình|Tranh\s*minh\s*họa|Mô\s*tả\s*chi\s*tiết\s*bức\s*tranh|"
    r"Detailed\s*scene\s*description|Cartoon(?:\s*(?:Illustration|Scene))?)\s*[:–—-]\s*",
    re.I,
)
_AI_MODEL_RE = re.compile(
    r"\b(?:Nano\s*Banana(?:\s*AI)?(?:\s*Cartoon(?:\s*Studio)?)?|Studio\s*Ghibli|Pixar|Ghibli|Midjourney|DALL[-·]?E)\b(?:\s*:)?",
    re.I,
)


def _strip_meta(text: str) -> str:
    t = unicodedata.normalize("NFC", text)
    t = _AI_MODEL_RE.sub("", t)
    t = _META_LABEL_RE.sub(lambda m: m[0][0] + " " if m[0][0] in ".!?" else "", t)
    t = re.sub(r"<\/?[A-Za-z][^>]*>", " ", t)
    t = re.sub(r"&nbsp;", " ", t, flags=re.I)
    t = re.sub(r"&amp;", "&", t, flags=re.I)
    t = re.sub(r"&lt;", "<", t, flags=re.I)
    t = re.sub(r"&gt;", ">", t, flags=re.I)
    t = re.sub(r"&quot;", '"', t, flags=re.I)
    t = re.sub(r"(?:&#39;|&apos;)", "'", t, flags=re.I)
    t = re.sub(r"&mdash;", " — ", t, flags=re.I)
    t = re.sub(r"&ndash;", " – ", t, flags=re.I)
    t = re.sub(r"[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"^:\s*", "", t)
    return t


def normalize_spoken_text(text: str, lang: str = "vi") -> str:
    if not isinstance(text, str):
        return ""
    vi = lang != "en"
    t = _strip_meta(text)

    # 1. Số lớn viết tắt M/K/B (CHỈ chữ HOA, cho phép dấu câu theo sau)
    t = re.sub(
        r"(\d+(?:[.,]\d+)*)\s*([MKB])(?=$|[\s.,!?;:)\]}\"'’”])",
        lambda m: m[1] + " " + {
            "M": "triệu" if vi else "million",
            "K": "nghìn" if vi else "thousand",
            "B": "tỷ" if vi else "billion",
        }[m[2]],
        t,
    )

    # 2. Tên miền bắt đầu bằng dấu chấm (.vn, .tv, .com, .co.uk)
    def _domain_repl(m):
        prefix = m[1]
        parts = m[2].split(".")
        dot = "chấm " if vi else "dot "
        spoken_parts = [
            " ".join(p.upper()) if len(p) == 2 else p
            for p in parts
        ]
        return prefix + " ".join(dot + sp for sp in spoken_parts)

    t = re.sub(
        r'''(^|[\s"'‘“(])\.([a-z]{2,}(?:\.[a-z]{2,})*)(?=$|[\s"'’”):;,.!?])''',
        _domain_repl,
        t,
        flags=re.I,
    )

    # 3. 2D / 3D
    t = re.sub(
        r"\b([23])D\b",
        lambda m: ("ba chiều" if m[1] == "3" else "hai chiều")
        if vi
        else ("three dimensional" if m[1] == "3" else "two dimensional"),
        t,
        flags=re.I,
    )

    # 4. Múi giờ GMT / UTC (tránh lặp "Múi giờ múi giờ")
    def _timezone(m):
        existing_prefix = m[1]
        sign = ("cộng " if vi else "plus ") if m[2] == "+" else ("trừ " if vi else "minus ")
        label = (existing_prefix + " ") if existing_prefix else ("múi giờ " if vi else "time zone ")
        return label + sign + m[3].replace(":", " giờ " if vi else " hours ")

    t = re.sub(
        r"(?:(múi\s+giờ|time\s*zone)\s+)?\b(?:GMT|UTC)\s*([+−-])\s*(\d+(?::\d{2})?)",
        _timezone,
        t,
        flags=re.I,
    )

    # 5. Ngày tháng ISO YYYY-MM-DD (xử lý trước khoảng số 10-20)
    def _iso_date(m):
        prefix = m[1]
        year, month, day = int(m[2]), int(m[3]), int(m[4])
        if not (1 <= month <= 12 and 1 <= day <= 31):
            return m[0]
        if vi:
            lead = (prefix + " ") if prefix else "ngày "
            return f"{lead}{day} tháng {month} năm {year}"
        return f"{_EN_MONTHS[month]} {day}, {year}"

    t = re.sub(r"(?:(ngày)\s+)?\b(\d{4})-(\d{2})-(\d{2})\b", _iso_date, t, flags=re.I)

    # 6. Số âm (-5°C, –5°C, −5°C, (-430m)) — xử lý trước khi đổi – thành dấu phẩy
    t = re.sub(
        r"(^|[\s(\[])[−–-](?=\d)",
        r"\1âm " if vi else r"\1minus ",
        t,
    )

    # 7. Khoảng số (10–20, 1945–2025)
    t = re.sub(r"(\d)\s*[–—-]\s*(?=\d)", r"\1 đến " if vi else r"\1 to ", t)

    # 8. Xấp xỉ (~, ≈)
    t = re.sub(r"(?:~|≈)\s*(?=\d)", "khoảng " if vi else "about ", t)

    # 9. Tiền tệ (€, $, £, ¥, ₫)
    num_pat = r"\d+(?:[.,]\d+)*"
    scale_pat = r"(?:\s*(?:triệu|tỷ|nghìn|million|billion|thousand))?"
    t = re.sub(r"(" + num_pat + scale_pat + r")\s*₫", r"\1 đồng" if vi else r"\1 dong", t, flags=re.I)
    for sym, vi_cur, en_cur in [
        (r"€", "ơ rô", "euros"),
        (r"\$", "đô la", "dollars"),
        (r"£", "bảng Anh", "pounds"),
        (r"¥", "yên", "yen"),
    ]:
        spoken_cur = vi_cur if vi else en_cur
        t = re.sub(sym + r"\s*(" + num_pat + scale_pat + r")", r"\1 " + spoken_cur, t, flags=re.I)
        t = re.sub(r"(" + num_pat + scale_pat + r")\s*" + sym, r"\1 " + spoken_cur, t, flags=re.I)

    # 10. Đơn vị ghép / rõ ràng (không thể nhầm tên riêng)
    compound_units = [
        (r"km\s*/\s*h", "ki lô mét trên giờ", "kilometers per hour"),
        (r"m\s*/\s*s", "mét trên giây", "meters per second"),
        (r"sq\.?\s*km", "ki lô mét vuông", "square kilometers"),
        (r"sq\.?\s*mi", "dặm vuông", "square miles"),
        (r"km(?:²|\^?2)", "ki lô mét vuông", "square kilometers"),
        (r"m(?:²|\^?2)", "mét vuông", "square meters"),
        (r"km(?:³|\^?3)", "ki lô mét khối", "cubic kilometers"),
        (r"m(?:³|\^?3)", "mét khối", "cubic meters"),
    ]
    for pattern, vietnamese, english in compound_units:
        t = re.sub(
            r"(^|[\s(]|\d)\s*" + pattern + r"(?![\w²³])",
            r"\1 " + (vietnamese if vi else english),
            t,
            flags=re.I,
        )

    # 11. Đơn vị cơ bản BẮT BUỘC đi sau chữ số (tránh biến Ha Long -> hectares Long, M-Pesa -> mét-Pesa)
    numeric_units_ci = [
        ("km", "ki lô mét", "kilometers"),
        ("cm", "xen ti mét", "centimeters"),
        ("mm", "mi li mét", "millimeters"),
        ("kg", "ki lô gam", "kilograms"),
        ("ha", "héc ta", "hectares"),
        ("lbs?", "pao", "pounds"),
    ]
    for pattern, vietnamese, english in numeric_units_ci:
        t = re.sub(
            r"(\d)\s*" + pattern + r"(?![\w²³])",
            r"\1 " + (vietnamese if vi else english),
            t,
            flags=re.I,
        )
    # Đơn vị 'm' (mét): BẮT BUỘC sau chữ số và PHÂN BIỆT CHỮ THƯỜNG (không khớp M hoa)
    t = re.sub(
        r"(\d)\s*m(?![\w²³])",
        r"\1 " + ("mét" if vi else "meters"),
        t,
    )

    # 12. Phần trăm & độ
    for pattern, vietnamese, english in [
        (r"(\d)\s*%", "phần trăm", "percent"),
        (r"(\d)\s*°\s*C\b", "độ C", "degrees Celsius"),
        (r"(\d)\s*°\s*F\b", "độ F", "degrees Fahrenheit"),
        (r"(\d)\s*°", "độ", "degrees"),
    ]:
        t = re.sub(pattern, r"\1 " + (vietnamese if vi else english) + " ", t, flags=re.I)

    # 13. Chữ viết tắt
    t = re.sub(r"\bTP\.?\s*HCM\b", "Thành phố Hồ Chí Minh" if vi else "Ho Chi Minh City", t, flags=re.I)
    t = re.sub(r"\bGDP\b", "tổng sản phẩm quốc nội" if vi else "gross domestic product", t)
    t = re.sub(r"\bapprox\.(?=$|[\s,;)\]])", "khoảng" if vi else "approximately", t, flags=re.I)
    t = re.sub(r"\bca\.\s*(?=\d)", "khoảng " if vi else "circa ", t, flags=re.I)
    t = re.sub(r"\betc\.(?=$|[\s,;)\]])", "vân vân" if vi else "et cetera", t, flags=re.I)
    t = re.sub(r"\bSt\.\s+(?=[A-ZÀ-Ỹ])", "Saint ", t)

    # 14. Chuẩn hóa số thập phân & hàng nghìn theo ngôn ngữ
    digits = (
        "không một hai ba bốn năm sáu bảy tám chín"
        if vi
        else "zero one two three four five six seven eight nine"
    ).split()

    def _number(m):
        token = m[0]
        group, decimal = (".", ",") if vi else (",", ".")
        pieces = token.split(decimal)
        whole = pieces[0]
        if re.fullmatch(r"\d{1,3}(?:" + re.escape(group) + r"\d{3})+", whole):
            whole = whole.replace(group, "")
        if len(pieces) == 2 and whole.isdigit() and pieces[1].isdigit():
            return whole + (" phẩy " if vi else " point ") + " ".join(digits[int(d)] for d in pieces[1])
        return whole if len(pieces) == 1 else token

    t = re.sub(r"\d+(?:[.,]\d+)*", _number, t)

    # 15. Emoji, dấu gạch phân cách, &, ngoặc rỗng & dấu câu
    t = re.sub(r"[\U0001F1E6-\U0001F1FF\U0001F300-\U0001FAFF\u2600-\u27BF\uFE00-\uFE0F\u200D\u20E3]", " ", t)
    t = re.sub(r"\s*[•▪▸►|]\s*", ", ", t)
    t = re.sub(r"\s+[—–-]\s+|[—–]", ", ", t)
    t = t.replace("&", " và " if vi else " and ")
    t = re.sub(r"\(\s*\)|\[\s*\]", "", t)
    t = re.sub(r"\s+([,.;!?])", r"\1", t)
    t = re.sub(r"([!?])[!?]+", r"\1", t)
    t = re.sub(r"\s+", " ", t).strip()
    t = _strip_meta(t)
    return t if any(ch.isalnum() for ch in t) else ""
