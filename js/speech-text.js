/* Shared text preparation for every narration entry point. */
(function (root) {
  'use strict';
  const compiledOverrides = new WeakMap();
  const EN_MONTHS = [
    '', 'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  function stripMeta(value) {
    if (typeof value !== 'string') return '';
    return value.normalize('NFC')
      .replace(/\b(?:Nano\s*Banana(?:\s*AI)?(?:\s*Cartoon(?:\s*Studio)?)?|Studio\s*Ghibli|Pixar|Ghibli|Midjourney|DALL[-·]?E)\b(?:\s*:)?/gi, '')
      .replace(/(?:^|[.!?]\s+)(?:Tranh\s*hoạt\s*hình|Tranh\s*minh\s*họa|Mô\s*tả\s*chi\s*tiết\s*bức\s*tranh|Detailed\s*scene\s*description|Cartoon(?:\s*(?:Illustration|Scene))?)\s*[:–—-]\s*/gi, m => /^[.!?]/.test(m) ? m[0] + ' ' : '')
      .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/(?:&#39;|&apos;)/gi, "'")
      .replace(/&mdash;/gi, ' — ')
      .replace(/&ndash;/gi, ' – ')
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')
      .replace(/\s+/g, ' ').trim()
      .replace(/^:\s*/, '');
  }

  function applyOverrides(text, lang) {
    const overrides = root.VOICE_TEXT_OVERRIDES;
    if (!overrides || !overrides[lang]) return text;
    const rows = overrides[lang];
    // One pass: corrected text must never become input for another replacement.
    if (!rows.length) return text;
    let compiled = compiledOverrides.get(rows);
    if (!compiled) {
      const lookup = new Map(rows.map(row => [row[0], row[1]]));
      const pattern = rows.map(row => row[0]).sort((a, b) => b.length - a.length)
        .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      compiled = { lookup, pattern: new RegExp(pattern, 'gu') };
      compiledOverrides.set(rows, compiled);
    }
    return text.replace(compiled.pattern, match => compiled.lookup.get(match));
  }

  function normalizeNumbers(text, lang) {
    const digits = lang === 'vi'
      ? ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
      : ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    return text.replace(/\d+(?:[.,]\d+)*/g, token => {
      const group = lang === 'vi' ? '.' : ',';
      const decimal = lang === 'vi' ? ',' : '.';
      const pieces = token.split(decimal);
      let whole = pieces[0];
      const grouped = new RegExp('^\\d{1,3}(?:\\' + group + '\\d{3})+$');
      if (grouped.test(whole)) whole = whole.split(group).join('');
      if (pieces.length === 2 && /^\d+$/.test(whole) && /^\d+$/.test(pieces[1])) {
        return whole + (lang === 'vi' ? ' phẩy ' : ' point ') + Array.from(pieces[1], d => digits[Number(d)]).join(' ');
      }
      return pieces.length === 1 ? whole : token;
    });
  }

  function normalize(value, lang = 'vi', options = {}) {
    lang = lang === 'en' ? 'en' : 'vi';
    const raw = typeof value === 'string' ? value : '';
    const overridden = options && options.skipOverrides ? raw : applyOverrides(raw, lang);
    let t = stripMeta(overridden);
    const vi = lang === 'vi';

    // 1. Số lớn viết tắt M/K/B (CHỈ chữ HOA, cho phép dấu câu theo sau)
    t = t.replace(/(\d+(?:[.,]\d+)*)\s*([MKB])(?=$|[\s.,!?;:)\]}"'’”])/g, (_, n, unit) => n + ' ' +
      ({ M: vi ? 'triệu' : 'million', K: vi ? 'nghìn' : 'thousand', B: vi ? 'tỷ' : 'billion' })[unit]);

    // 2. Tên miền bắt đầu bằng dấu chấm (.vn, .tv, .com, .co.uk)
    t = t.replace(/(^|[\s"'‘“(])\.([a-z]{2,}(?:\.[a-z]{2,})*)(?=$|[\s"'’”):;,.!?])/gi,
      (_, prefix, domain) => {
        const dot = vi ? 'chấm ' : 'dot ';
        const parts = domain.split('.').map(p => (p.length === 2 ? p.toUpperCase().split('').join(' ') : p));
        return prefix + parts.map(p => dot + p).join(' ');
      });

    // 3. 2D / 3D
    t = t.replace(/\b([23])D\b/gi, (_, n) => vi ? (n === '3' ? 'ba chiều' : 'hai chiều') : (n === '3' ? 'three dimensional' : 'two dimensional'));

    // 4. Múi giờ GMT / UTC (tránh lặp "Múi giờ múi giờ")
    t = t.replace(/(?:(múi\s+giờ|time\s*zone)\s+)?\b(?:GMT|UTC)\s*([+−-])\s*(\d+(?::\d{2})?)/gi,
      (_, existingPrefix, sign, hours) => {
        const label = existingPrefix ? (existingPrefix + ' ') : (vi ? 'múi giờ ' : 'time zone ');
        const signWord = sign === '+' ? (vi ? 'cộng ' : 'plus ') : (vi ? 'trừ ' : 'minus ');
        return label + signWord + hours.replace(':', vi ? ' giờ ' : ' hours ');
      });

    // 5. Ngày tháng ISO YYYY-MM-DD (xử lý trước khoảng số 10-20)
    t = t.replace(/(?:(ngày)\s+)?\b(\d{4})-(\d{2})-(\d{2})\b/gi, (full, prefix, yStr, mStr, dStr) => {
      const year = Number(yStr), month = Number(mStr), day = Number(dStr);
      if (month < 1 || month > 12 || day < 1 || day > 31) return full;
      if (vi) {
        const lead = prefix ? (prefix + ' ') : 'ngày ';
        return `${lead}${day} tháng ${month} năm ${year}`;
      }
      return `${EN_MONTHS[month]} ${day}, ${year}`;
    });

    // 6. Số âm (-5°C, –5°C, −5°C, (-430m)) — xử lý trước khi đổi – thành dấu phẩy
    t = t.replace(/(^|[\s(\[])[−–-](?=\d)/g, vi ? '$1âm ' : '$1minus ');

    // 7. Khoảng số (10–20, 1945–2025)
    t = t.replace(/(\d)\s*[–—-]\s*(?=\d)/g, vi ? '$1 đến ' : '$1 to ');

    // 8. Xấp xỉ (~, ≈)
    t = t.replace(/(?:~|≈)\s*(?=\d)/g, vi ? 'khoảng ' : 'about ');

    // 9. Tiền tệ (€, $, £, ¥, ₫)
    const numPat = '\\d+(?:[.,]\\d+)*';
    const scalePat = '(?:\\s*(?:triệu|tỷ|nghìn|million|billion|thousand))?';
    t = t.replace(new RegExp('(' + numPat + scalePat + ')\\s*₫', 'gi'), vi ? '$1 đồng' : '$1 dong');
    const currencies = [
      ['€', vi ? 'ơ rô' : 'euros'],
      ['\\$', vi ? 'đô la' : 'dollars'],
      ['£', vi ? 'bảng Anh' : 'pounds'],
      ['¥', vi ? 'yên' : 'yen']
    ];
    for (const [sym, spoken] of currencies) {
      t = t.replace(new RegExp(sym + '\\s*(' + numPat + scalePat + ')', 'gi'), '$1 ' + spoken);
      t = t.replace(new RegExp('(' + numPat + scalePat + ')\\s*' + sym, 'gi'), '$1 ' + spoken);
    }

    // 10. Đơn vị ghép / rõ ràng (không thể nhầm tên riêng)
    const compoundUnits = [
      ['km\\s*/\\s*h', vi ? 'ki lô mét trên giờ' : 'kilometers per hour'],
      ['m\\s*/\\s*s', vi ? 'mét trên giây' : 'meters per second'],
      ['sq\\.?\\s*km', vi ? 'ki lô mét vuông' : 'square kilometers'],
      ['sq\\.?\\s*mi', vi ? 'dặm vuông' : 'square miles'],
      ['km(?:²|\\^?2)', vi ? 'ki lô mét vuông' : 'square kilometers'],
      ['m(?:²|\\^?2)', vi ? 'mét vuông' : 'square meters'],
      ['km(?:³|\\^?3)', vi ? 'ki lô mét khối' : 'cubic kilometers'],
      ['m(?:³|\\^?3)', vi ? 'mét khối' : 'cubic meters']
    ];
    for (const [pattern, spoken] of compoundUnits) {
      t = t.replace(new RegExp('(^|[\\s(]|\\d)\\s*' + pattern + '(?![\\p{L}\\p{N}_²³])', 'giu'), '$1 ' + spoken);
    }

    // 11. Đơn vị cơ bản BẮT BUỘC đi sau chữ số
    const numericUnitsCi = [
      ['km', vi ? 'ki lô mét' : 'kilometers'],
      ['cm', vi ? 'xen ti mét' : 'centimeters'],
      ['mm', vi ? 'mi li mét' : 'millimeters'],
      ['kg', vi ? 'ki lô gam' : 'kilograms'],
      ['ha', vi ? 'héc ta' : 'hectares'],
      ['lbs?', vi ? 'pao' : 'pounds']
    ];
    for (const [pattern, spoken] of numericUnitsCi) {
      t = t.replace(new RegExp('(\\d)\\s*' + pattern + '(?![\\p{L}\\p{N}_²³])', 'giu'), '$1 ' + spoken);
    }
    // Đơn vị 'm' (mét): BẮT BUỘC sau chữ số và PHÂN BIỆT CHỮ THƯỜNG
    t = t.replace(/(\d)\s*m(?![\p{L}\p{N}_²³])/gu, vi ? '$1 mét' : '$1 meters');

    // 12. Phần trăm & độ
    t = t.replace(/(\d)\s*%/g, vi ? '$1 phần trăm ' : '$1 percent ')
      .replace(/(\d)\s*°\s*C\b/gi, vi ? '$1 độ C ' : '$1 degrees Celsius ')
      .replace(/(\d)\s*°\s*F\b/gi, vi ? '$1 độ F ' : '$1 degrees Fahrenheit ')
      .replace(/(\d)\s*°/g, vi ? '$1 độ ' : '$1 degrees ');

    // 13. Chữ viết tắt
    t = t.replace(/\bTP\.?\s*HCM\b/gi, vi ? 'Thành phố Hồ Chí Minh' : 'Ho Chi Minh City')
      .replace(/\bGDP\b/g, vi ? 'tổng sản phẩm quốc nội' : 'gross domestic product')
      .replace(/\bapprox\.(?=$|[\s,;)\]])/gi, vi ? 'khoảng' : 'approximately')
      .replace(/\bca\.\s*(?=\d)/gi, vi ? 'khoảng ' : 'circa ')
      .replace(/\betc\.(?=$|[\s,;)\]])/gi, vi ? 'vân vân' : 'et cetera')
      .replace(/\bSt\.\s+(?=[A-ZÀ-Ỹ])/g, 'Saint ');

    // 14. Chuẩn hóa số thập phân & hàng nghìn
    t = normalizeNumbers(t, lang);

    // 15. Emoji, dấu phân cách, &, ngoặc rỗng & dấu câu
    t = t.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE00-\uFE0F\u200D\u20E3]/gu, ' ')
      .replace(/\s*[•▪▸►|]\s*/g, ', ').replace(/\s+[—–-]\s+|[—–]/g, ', ')
      .replace(/&/g, vi ? ' và ' : ' and ')
      .replace(/\(\s*\)|\[\s*\]/g, '').replace(/\s+([,.;!?])/g, '$1')
      .replace(/([!?])[!?]+/g, '$1').replace(/\s+/g, ' ').trim();
    t = stripMeta(t);
    return /[\p{L}\p{N}]/u.test(t) ? t : '';
  }

  function splitSentences(value) {
    const t = stripMeta(value);
    if (!t) return [];
    const protectedText = t
      .replace(/(\d)\.(?=\d)/g, '$1\uE000')
      .replace(/(^|[\s"'‘“(])\.[a-z]{2,}(?:\.[a-z]{2,})*(?=$|[\s"'’”):;,.!?])/gi, s => s.replace(/\./g, '\uE000'))
      .replace(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi, s => s.replace(/\./g, '\uE000'))
      .replace(/\b(?:a\.m|p\.m|e\.g|i\.e)\./gi, s => s.replace(/\./g, '\uE000'))
      .replace(/\b(?:[A-Z]\.){2,}|\b(?:Mr|Mrs|Ms|Dr|St|Mt|vs|etc|approx|ca|No|TP|Q|P)\./gi, s => s.replace(/\./g, '\uE000'))
      .replace(/\b[A-Z]\.(?=\s+[A-ZÀ-Ỹ])/g, s => s.replace(/\./g, '\uE000'))
      .replace(/(^|[:;\n]\s*)(\d{1,2})\.(?=\s+\S)/g, '$1$2\uE000');

    const parts = protectedText.match(/[^.!?…]+(?:[.!?…]+["'”’)]*)?/g) || [];
    const rawResult = [];
    for (let part of parts) {
      part = part.replace(/\uE000/g, '.').trim();
      // Keep utterances short enough for browser voices without dropping any words.
      while (part.length > 320) {
        let cut = part.lastIndexOf(', ', 300);
        if (cut < 120) cut = part.lastIndexOf(' ', 300);
        if (cut < 1) break;
        rawResult.push(part.slice(0, cut + 1).trim());
        part = part.slice(cut + 1).trim();
      }
      if (part && /[\p{L}\p{N}]/u.test(part)) rawResult.push(part);
    }

    // Không tách mảnh ngoặc đơn ngắn (như "(Hello!)" hoặc "(Xin chào!)") thành 1 câu TTS rời rạc
    const merged = [];
    for (let i = 0; i < rawResult.length; i++) {
      const piece = rawResult[i];
      const isShortParen = /^\([^()]{1,28}\)$/.test(piece);
      if (isShortParen && merged.length > 0 && (merged[merged.length - 1].length + piece.length + 1) <= 320) {
        merged[merged.length - 1] = merged[merged.length - 1] + ' ' + piece;
      } else if (isShortParen && i + 1 < rawResult.length && (piece.length + rawResult[i + 1].length + 1) <= 320) {
        rawResult[i + 1] = piece + ' ' + rawResult[i + 1];
      } else {
        merged.push(piece);
      }
    }
    return merged;
  }

  root.SpeechText = { stripMeta, normalize, splitSentences, applyOverrides };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SpeechText;
})(typeof window !== 'undefined' ? window : globalThis);
