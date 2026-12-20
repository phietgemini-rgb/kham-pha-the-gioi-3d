'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const text = require('../js/speech-text.js');

test('sentence boundaries preserve decimals, grouped numbers, abbreviations and single answers', () => {
  assert.deepEqual(text.splitSentences('Diện tích 652.230 km². Dân số 41,1 triệu.'), ['Diện tích 652.230 km².', 'Dân số 41,1 triệu.']);
  assert.deepEqual(text.splitSentences('About 41.1 million. St. George is a capital. A.'), ['About 41.1 million.', 'St. George is a capital.', 'A.']);
  const long = 'Bé Sao khám phá một vùng đất tuyệt đẹp, '.repeat(30).trim();
  const chunks = text.splitSentences(long);
  assert.equal(chunks.join(' '), long);
  assert.ok(chunks.every(s => s.length <= 320));
});

test('measurements and localized numbers keep their full values', () => {
  assert.equal(text.normalize('652.230 km²; 1.234,05 m²; 41,1%; 2.745m.', 'vi'), '652230 ki lô mét vuông; 1234 phẩy không năm mét vuông; 41 phẩy một phần trăm; 2745 mét.');
  assert.equal(text.normalize('652,230 km²; 0.44 km²; 9.58%; 2kg.', 'en'), '652230 square kilometers; 0 point four four square kilometers; 9 point five eight percent; 2 kilograms.');
  assert.equal(text.normalize('5–10 km, UTC+5:30, 20°C, 3D & 2D', 'vi'), '5 đến 10 ki lô mét, múi giờ cộng 5 giờ 30, 20 độ C, ba chiều và hai chiều');
});

test('speech removes decoration and metadata while preserving knowledge', () => {
  assert.equal(text.normalize('🌍 Cartoon: Nano Banana AI khám phá Việt Nam! 🇻🇳', 'vi'), 'khám phá Việt Nam!');
  assert.equal(text.normalize('👨‍👩‍👧‍👦', 'en'), '');
  assert.equal(text.normalize('Đền &amp; tháp <b>cổ</b>.', 'vi'), 'Đền và tháp cổ.');
});

test('corrections match complete original fields without replacement cascades', () => {
  globalThis.VOICE_TEXT_OVERRIDES = { en: [['bad field', 'good field'], ['good field', 'other field']], vi: [] };
  assert.equal(text.applyOverrides('A bad field. A good field.', 'en'), 'A good field. A other field.');
  delete globalThis.VOICE_TEXT_OVERRIDES;
});

class FakeAudio {
  constructor() { this.src = ''; this.paused = true; this.currentTime = 0; this.ended = false; }
  pause() { this.paused = true; }
  play() { this.paused = false; return Promise.resolve(); }
  load() {}
  removeAttribute() { this.src = ''; }
}
function narrator() {
  const utterances = [];
  const synth = { getVoices: () => [{ name: 'HoaiMy', lang: 'vi-VN' }, { name: 'Ava', lang: 'en-US' }], cancel() {}, speak(u) { utterances.push(u); } };
  const context = { window: { speechSynthesis: synth, SpeechText: text }, document: { getElementById: () => null, addEventListener() {} },
    Audio: FakeAudio, SpeechSynthesisUtterance: class { constructor(value) { this.text = value; } },
    localStorage: { getItem: () => null }, AbortController, URL, URLSearchParams, Blob, atob, setTimeout, clearTimeout, setInterval, clearInterval,
    fetch: () => Promise.reject(new Error('offline')), console };
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/voice-narrator.js'), 'utf8'), context);
  const n = context.window.VoiceNarrator;
  n.neuralServerAvailable = false;
  n.neuralRetryAt = Date.now() + 100000;
  return { n, utterances, context };
}

test('pause while fetching prevents late audio from starting', async () => {
  const { n } = narrator();
  let resolve;
  n.prefetchSentenceAudio = () => new Promise(done => { resolve = done; });
  n.prepareSentences({ vi: 'Câu thứ nhất.', en: 'First sentence.' });
  n.isSpeaking = true;
  const pending = n.speakSentenceAt(0, n.sessionToken);
  n.togglePlayPause();
  resolve('blob:late');
  await pending;
  assert.equal(n.audioEl.src, '');
  assert.equal(n.isPaused, true);
  n.stop();
});

test('stopped and replaced sessions never start stale audio', async () => {
  const { n } = narrator();
  let resolve;
  n.prefetchSentenceAudio = () => new Promise(done => { resolve = done; });
  n.prepareSentences({ vi: 'Câu đầu.', en: 'First.' }); n.isSpeaking = true;
  const pending = n.speakSentenceAt(0, n.sessionToken);
  n.stop(); resolve('blob:stale'); await pending;
  assert.equal(n.audioEl.src, ''); assert.equal(n.isSpeaking, false);
});

test('browser failure retains the sentence for retry and does not silently skip content', () => {
  const { n, utterances } = narrator();
  n.isSpeaking = true; n.currentSentenceIdx = 3;
  n.speakWithBrowserFallback('Nội dung.', 'Nội dung.', 3, n.sessionToken);
  utterances[0].onerror({ error: 'network' });
  assert.equal(n.currentSentenceIdx, 3); assert.equal(n.isSpeaking, false); assert.equal(n.pauseTimeout, null);
});

test('requested language has priority over a foreign multilingual voice', () => {
  const { n } = narrator();
  n.voices = [{ name: 'Ava Multilingual', lang: 'en-US' }, { name: 'HoaiMy', lang: 'vi-VN' }];
  assert.equal(n.getBestBrowserVoice('vi').name, 'HoaiMy');
});

test('a completed sentence advances before an inter-sentence pause', () => {
  const { n } = narrator(); n.isSpeaking = true;
  n.advanceToNextSentence(2, n.sessionToken, 10000);
  assert.equal(n.currentSentenceIdx, 3); n.stop();
});

test('all synthesized engines use the selected playback speed exactly once', () => {
  const { n } = narrator(); n.isSpeaking = true; n.speedIndex = 2;
  n.playNeuralAudioUrl('blob:audio', 'Hello.', 0, n.sessionToken);
  assert.equal(n.audioEl.playbackRate, 1.15); n.stop();
});

test('browser fallback is visible and the selected AI identity returns on neural playback', () => {
  const { n } = narrator();
  n.langBadgeEl = { textContent: '', innerHTML: '' };
  n.engineStatusBadge = { textContent: '', className: '' };
  n.isSpeaking = true;
  n.speakWithBrowserFallback('Xin chào.', 'Xin chào.', 0, n.sessionToken);
  assert.match(n.langBadgeEl.textContent, /Giọng trình duyệt/);
  assert.match(n.engineStatusBadge.textContent, /Không tải được giọng AI/);
  n.playNeuralAudioUrl('blob:neural', 'Xin chào.', 0, n.sessionToken);
  assert.match(n.langBadgeEl.innerHTML, /Remy/);
  assert.doesNotMatch(n.engineStatusBadge.textContent, /đang dùng giọng trình duyệt/);
  n.stop();
});

test('legacy saved voice ids migrate cleanly to the 10 YouTube dubbing voices', () => {
  const storage = new Map([['EARTH_GLOBE_SELECTED_AI_VOICE', 'vi-hoaimy']]);
  const synth = { getVoices: () => [{ name: 'HoaiMy', lang: 'vi-VN' }, { name: 'Ava', lang: 'en-US' }], cancel() {}, speak() {} };
  const context = {
    window: { speechSynthesis: synth, SpeechText: text },
    document: { getElementById: () => null, addEventListener() {} },
    Audio: FakeAudio,
    SpeechSynthesisUtterance: class { constructor(value) { this.text = value; } },
    localStorage: { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v) },
    AbortController, URL, URLSearchParams, Blob, atob, setTimeout, clearTimeout, setInterval, clearInterval,
    fetch: () => Promise.reject(new Error('offline')), console
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/voice-narrator.js'), 'utf8'), context);
  const n = context.window.VoiceNarrator;
  assert.equal(n.getCurrentVoiceProfile().id, 'en-US-EmmaMultilingualNeural');
  assert.equal(storage.get('EARTH_GLOBE_SELECTED_AI_VOICE'), 'en-US-EmmaMultilingualNeural');
});

test('unit normalization never corrupts Ha Long Bay, M-Pesa, I. M. Pei, or 10M punctuation', () => {
  assert.equal(text.normalize('Ha Long Bay Natural Wonder', 'en'), 'Ha Long Bay Natural Wonder');
  assert.equal(text.normalize("Ha'penny Bridge and Ha-lô!", 'vi'), "Ha'penny Bridge and Ha-lô!");
  assert.equal(text.normalize('M-Pesa và kiến trúc sư I. M. Pei vẽ chữ M.', 'vi'), 'M-Pesa và kiến trúc sư I. M. Pei vẽ chữ M.');
  assert.equal(text.normalize('Dân số 10M. (36M) và 5K, 2B!', 'vi'), 'Dân số 10 triệu. (36 triệu) và 5 nghìn, 2 tỷ!');
  assert.equal(text.normalize('Speed 80 km/h, 12 m/s, 587,000 sq km, 50ha, 10m.', 'en'), 'Speed 80 kilometers per hour, 12 meters per second, 587000 square kilometers, 50 hectares, 10 meters.');
  assert.equal(text.normalize('Vận tốc 80 km/h và 50 m/s.', 'vi'), 'Vận tốc 80 ki lô mét trên giờ và 50 mét trên giây.');
});

test('negative numbers, ISO dates, currencies, timezone dedup, abbreviations and entities', () => {
  assert.equal(text.normalize('Nhiệt độ –5°C và -10°C ngày 2025-12-20.', 'vi'), 'Nhiệt độ âm 5 độ C và âm 10 độ C ngày 20 tháng 12 năm 2025.');
  assert.equal(text.normalize('Temp –5°C on 2025-12-20 costs $100 and €50.', 'en'), 'Temp minus 5 degrees Celsius on December 20, 2025 costs 100 dollars and 50 euros.');
  assert.equal(text.normalize('Múi giờ GMT+5:30 và Nano Banana: Bức tranh đẹp.', 'vi'), 'Múi giờ cộng 5 giờ 30 và Bức tranh đẹp.');
  assert.equal(text.normalize('St. George, approx. 10 lbs, etc. &quot;hi&quot; 5 &lt; 10', 'en'), 'Saint George, approximately 10 pounds, et cetera "hi" 5 < 10');
});

test('splitSentences preserves a.m./p.m., initials, .co.uk and merges short parenthetical greetings', () => {
  assert.deepEqual(text.splitSentences('Meet M. Curie at 10 a.m. and 5 p.m. on .co.uk.'), ['Meet M. Curie at 10 a.m. and 5 p.m. on .co.uk.']);
  assert.deepEqual(text.splitSentences('Xin chào! (Hello!) Chào mừng đến Việt Nam.'), ['Xin chào! (Hello!)', 'Chào mừng đến Việt Nam.']);
});

test('narrator fixes: finite neuralRetryAt, live playbackRate speed switch, browser voice matching, profile dedup', async () => {
  const { n } = narrator();
  // syncGeminiKeyToServer failure must use finite retry cooldown, not Infinity
  const ok = await n.syncGeminiKeyToServer('bad-key');
  assert.equal(ok, false);
  assert.ok(Number.isFinite(n.neuralRetryAt));

  // detectSentenceStyle must not trigger excited on Vietnamese words containing 'oa'
  assert.equal(n.detectSentenceStyle('Những đóa hoa tulip hoang dã trên thảo nguyên.'), 'story');
  assert.equal(n.detectSentenceStyle('Oa, đẹp quá'), 'excited');
  assert.equal(n.detectSentenceStyle('This explains why the ocean is blue.'), 'story');
  assert.equal(n.detectSentenceStyle('Why is the sky blue'), 'question');

  // getBestBrowserVoice must reject en-VI for Vietnamese and pick An (male VI) / Zira (female EN)
  n.voices = [
    { name: 'English Virgin Islands', lang: 'en-VI' },
    { name: 'Microsoft An - Vietnamese', lang: 'vi-VN' },
    { name: 'Microsoft David Desktop', lang: 'en-US' },
    { name: 'Microsoft Zira Desktop', lang: 'en-US' }
  ];
  n.selectedVoiceIdx = 0; // male
  assert.equal(n.getBestBrowserVoice('vi').name, 'Microsoft An - Vietnamese');
  n.selectedVoiceIdx = 9; // female Thalita
  assert.equal(n.getBestBrowserVoice('en').name, 'Microsoft Zira Desktop');

  // cycleSpeed updates playbackRate in place for active neural playback without restarting
  n.isSpeaking = true; n.isPaused = false; n.activeEngine = 'neural';
  n.audioEl.src = 'blob:playing'; n.audioEl.ended = false;
  const tokBefore = n.sessionToken;
  n.cycleSpeed();
  assert.equal(n.sessionToken, tokBefore);
  assert.equal(n.audioEl.playbackRate, 0.9);

  // selectAiVoiceByIndex while paused preserves currentSentenceIdx and stays paused
  n.isPaused = true; n.currentSentenceIdx = 4;
  n.selectAiVoiceByIndex(2);
  assert.equal(n.isPaused, true);
  assert.equal(n.currentSentenceIdx, 4);
  assert.equal(n.neuralRetryAt, 0);

  // speakCountryProfile avoids duplicate prefixes, double dots, and handles Antarctica & greetingEn
  let captured = null;
  n.speakBilingual = payload => { captured = payload; };
  n.speakCountryProfile({
    name: { vi: 'Angola', en: 'Angola' },
    officialName: { vi: 'CH Angola', en: 'Republic of Angola' },
    continent: { vi: 'Châu Phi', en: 'Africa' },
    capital: { vi: 'Luanda', en: 'Luanda' },
    area: { vi: 'Khoảng 1.246.700 km²', en: '1,246,700 km²' },
    population: { vi: '36 triệu người', en: '36 million' },
    ethnicity: { vi: 'Đa dân tộc.', en: 'Diverse ethnic groups.' },
    language: { vi: 'Tiếng Bồ Đào Nha', en: 'Portuguese is the official language.' },
    economy: { currency: { vi: 'Kwanza', en: 'Kwanza' }, vi: 'Giàu dầu mỏ', en: 'Rich in oil' },
    symbols: { animal: { vi: 'Linh dương', en: 'Antelope' }, plant: { vi: 'Bao báp', en: 'Baobab' }, landmark: { vi: 'Thác Kalandula', en: 'Kalandula Falls' }, food: { vi: 'Món gà sốt cọ', en: 'Traditional Muamba' } },
    funFact: { vi: 'Rất thú vị!', en: 'Very interesting!' }
  });
  assert.ok(!captured.vi.includes('món Món'));
  assert.ok(!captured.vi.includes('khoảng Khoảng'));
  assert.ok(!captured.vi.includes('..'));
  assert.ok(!captured.en.includes('..'));
  assert.ok(!captured.en.includes('delicious Traditional'));
  assert.ok(!captured.en.includes('People primarily speak Portuguese is the official language'));

  n.speakCountryStory({
    name: { vi: 'Việt Nam', en: 'Vietnam' },
    continent: { vi: 'Châu Á', en: 'Asia' },
    capital: { vi: 'Hà Nội', en: 'Hanoi' },
    language: { greeting: 'Xin chào! (Hello!)', greetingEn: 'Hello!' },
    story: { vi: 'Truyện Việt.', en: 'English story.' },
    funFact: { vi: '', en: '' }
  });
  assert.ok(captured.en.startsWith('Hello! Welcome to Vietnam'));
  assert.ok(!captured.vi.includes('(Hello!)'));
});
