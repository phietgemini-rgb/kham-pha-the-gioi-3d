'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const sandbox = { window: {} };
for (const file of ['data/countries_database.js', 'data/cartoon_cards_database.js', 'data/voice_text_overrides.js', 'js/speech-text.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const text = sandbox.window.SpeechText;
const corpus = [];
function walk(value, keyPath, countryId) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (['vi', 'en'].includes(key) && typeof child === 'string') corpus.push({ countryId, path: keyPath + '.' + key, lang: key, text: child });
    else if (key === 'greeting' && typeof child === 'string') {
      const hasGreetingEn = typeof value.greetingEn === 'string' && value.greetingEn.trim().length > 0;
      corpus.push({ countryId, path: keyPath + '.greeting', lang: 'vi', text: child, hasGreetingEn });
      if (!hasGreetingEn) corpus.push({ countryId, path: keyPath + '.greeting', lang: 'en', text: child, hasGreetingEn: false });
    } else if (key === 'greetingEn' && typeof child === 'string') {
      corpus.push({ countryId, path: keyPath + '.greetingEn', lang: 'en', text: child, hasGreetingEn: true });
    } else if (typeof child === 'object') walk(child, keyPath + '.' + key, countryId);
  }
}
const countries = sandbox.window.COUNTRIES_DB;
if (!Array.isArray(countries)) throw new Error('Expected array of countries');
for (const country of countries) {
  walk(country, 'country', country.id);
  walk(sandbox.window.CARTOON_CARDS_DB[country.id], 'cards', country.id);
}

const RE_MODEL_NAME = /\b(?:Nano\s*Banana|Pixar|Ghibli|Midjourney|DALL[-·]?E)\b/i;
const RE_UNSPOKEN_MEASURE = /\d\s*(?:km²|m²|km2|km³|m³|%|km\/h|m\/s|sq\.?\s*km|sq\.?\s*mi)/i;
const RE_WRONG_SEP_VI = /(?<!\d)\d{1,3}(?:,\d{3})+\s*(?:km[²2]|m[²2]|người|dân)/i;
const RE_WRONG_SEP_EN = /(?<!\d)\d{1,3}(?:\.\d{3})+\s*(?:km[²2]|m[²2]|people|inhabitants)/i;
const RE_VI_GLOSS_IN_EN = /(?<![\p{L}])(?:xin chào|chào bạn|chào buổi|chúc bạn|chúc ngày|bằng tiếng|trong tiếng|nghĩa là|cảm ơn|bình an|tốt lành|hòa bình|lời chào|phát âm|đọc là|ô-la|a-xa-lôm|xa-lam|cô-mô|ét-tát|dạo này|khỏe không|bạn khỏe|chuyện gì vui|tên gọi|chúc một ngày)(?![\p{L}])/iu;
const RE_DOA_WRONG = /đóa\s+(?!(?:hoa|lan|cúc|hồng|sen|mai|đào|phượng)(?![\p{L}]))(?:[A-ZĐ][\p{L}]*\s+)?(?:cây|quả|trái|cỏ|lô\s*hội|xương\s*rồng|rêu|rừng|dừa|tre|dương\s*xỉ|gỗ)(?![\p{L}])/iu;
const RE_MON_MON = /\bmón\s+Món\b/;
const RE_KHOANG_KHOANG = /\bkhoảng\s+Khoảng\b/;
const RE_DOT_COMMA = /\.,\s+/;

const issues = [];
const warnings = [];
let sentences = 0;

for (const field of corpus) {
  const corrected = text.applyOverrides(field.text, field.lang);
  const chunks = text.splitSentences(corrected);
  const normalized = text.normalize(corrected, field.lang);
  sentences += chunks.length;

  if (!normalized && /[\p{L}\p{N}]/u.test(text.stripMeta(corrected))) {
    issues.push({ ...field, error: 'empty_narration' });
  }
  if (RE_MODEL_NAME.test(normalized)) {
    issues.push({ ...field, error: 'model_name_in_narration' });
  }
  if (RE_UNSPOKEN_MEASURE.test(normalized)) {
    issues.push({ ...field, error: 'unspoken_measurement', sample: normalized.match(RE_UNSPOKEN_MEASURE)[0] });
  }
  for (const token of text.stripMeta(corrected).match(/\d[\d.,]*[.,]\d+/g) || []) {
    if (!chunks.some(chunk => chunk.includes(token))) {
      issues.push({ ...field, token, error: 'number_split' });
    }
  }
  if (field.lang === 'vi' && RE_WRONG_SEP_VI.test(corrected)) {
    issues.push({ ...field, error: 'wrong_thousands_separator_vi', sample: corrected.match(RE_WRONG_SEP_VI)[0] });
  }
  if (field.lang === 'en' && RE_WRONG_SEP_EN.test(corrected)) {
    issues.push({ ...field, error: 'wrong_thousands_separator_en', sample: corrected.match(RE_WRONG_SEP_EN)[0] });
  }
  if (field.lang === 'en' && field.countryId !== 'VNM' && field.countryId !== 'ATA' && RE_VI_GLOSS_IN_EN.test(corrected)) {
    issues.push({ ...field, error: 'vi_gloss_in_en', sample: corrected.match(RE_VI_GLOSS_IN_EN)[0] });
  }
  if (field.lang === 'vi' && RE_DOA_WRONG.test(corrected)) {
    issues.push({ ...field, error: 'classifier_doa_wrong', sample: corrected.match(RE_DOA_WRONG)[0] });
  }
  if (field.lang === 'vi' && RE_MON_MON.test(corrected)) {
    issues.push({ ...field, error: 'dup_mon_mon', sample: corrected.match(RE_MON_MON)[0] });
  }
  if (field.lang === 'vi' && RE_KHOANG_KHOANG.test(corrected)) {
    issues.push({ ...field, error: 'dup_khoang_khoang', sample: corrected.match(RE_KHOANG_KHOANG)[0] });
  }
  if (RE_DOT_COMMA.test(corrected) && !/D\.C\.,\s+/.test(corrected)) {
    issues.push({ ...field, error: 'double_dot_comma', sample: corrected.match(RE_DOT_COMMA)[0] });
  }
  // Detect SpeechText normalizer corruptions on real corpus strings (e.g. Ha Long -> hectares Long, M-Pesa -> mét-Pesa, 10M. -> 10 mét.)
  if (/\bHa\s+Long\b/i.test(corrected) && /\b(?:hectares|héc\s+ta)\s+Long\b/i.test(normalized)) {
    warnings.push({ ...field, warning: 'normalizer_ha_long_corrupted' });
  }
  if (/\bM-Pesa\b/i.test(corrected) && /\b(?:meters|mét)-Pesa\b/i.test(normalized)) {
    warnings.push({ ...field, warning: 'normalizer_mpesa_corrupted' });
  }
  if (/\b\d[\d.,]*\s*M(?=[.,!?;:)])/.test(corrected) && /\b(?:meters|mét)\b/i.test(normalized)) {
    warnings.push({ ...field, warning: 'normalizer_M_to_meters' });
  }
}

// Synthetic smoke checks for SpeechText normalizer regressions
const normalizerProbes = [
  { label: 'ha_long_en', input: 'Ha Long Bay', lang: 'en', bad: /hectares/i },
  { label: 'mpesa_en', input: 'M-Pesa mobile banking', lang: 'en', bad: /meters/i },
  { label: 'm_punct_en', input: 'Population is 10M.', lang: 'en', bad: /meters/i },
  { label: 'kmh_vi', input: 'Tốc độ 100 km/h', lang: 'vi', bad: /ki lô mét\/h/i },
  { label: 'sq_km_en', input: 'Area 500 sq km', lang: 'en', bad: /sq kilometers/i }
];
for (const probe of normalizerProbes) {
  const actual = text.normalize(probe.input, probe.lang);
  if (probe.bad.test(actual)) warnings.push({ error: 'normalizer_probe', probe: probe.label, input: probe.input, actual });
}

// Check speakCountryProfile concatenation templates for all countries
for (const c of countries) {
  const s = c.symbols || {};
  const areaVi = String(c.area?.vi || '');
  const foodVi = String(s.food?.vi || '');
  const profileVi = `Lãnh thổ rộng khoảng ${areaVi}. và món ${foodVi}.`;
  if (RE_MON_MON.test(profileVi)) {
    warnings.push({ countryId: c.id, path: 'profile.food', lang: 'vi', warning: 'profile_template_mon_Mon' });
  }
  if (RE_KHOANG_KHOANG.test(profileVi)) {
    warnings.push({ countryId: c.id, path: 'profile.area', lang: 'vi', warning: 'profile_template_khoang_Khoang' });
  }
}

const byType = (arr, key) => arr.reduce((acc, x) => { const k = x[key] || 'unknown'; acc[k] = (acc[k] || 0) + 1; return acc; }, {});
const report = {
  countries: countries.length,
  fields: corpus.length,
  sentences,
  issueCount: issues.length,
  issueCountsByType: byType(issues, 'error'),
  warningCount: warnings.length,
  warningCountsByType: byType(warnings, 'warning'),
  issues,
  warnings
};
const outDir = path.join(root, 'scratch/voice-audit');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'corpus-report.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(outDir, 'corpus.json'), JSON.stringify(corpus.map(field => ({ lang: field.lang, text: text.applyOverrides(field.text, field.lang), expected: text.normalize(field.text, field.lang) }))));
console.log(JSON.stringify({
  countries: report.countries,
  fields: report.fields,
  sentences,
  issues: issues.length,
  issueCountsByType: report.issueCountsByType,
  warnings: warnings.length,
  warningCountsByType: report.warningCountsByType,
  examples: issues.slice(0, 5)
}));
if (issues.length) process.exitCode = 1;
