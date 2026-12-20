'use strict';
// Independent regression checks. No network, credentials, or production writes.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const speech = require('../js/speech-text.js');
const source = fs.readFileSync(require.resolve('../js/voice-narrator.js'), 'utf8');
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const flush = async () => { for (let i = 0; i < 24; i++) await Promise.resolve(); };
function harness(t, fetchImpl) {
  const utterances = [], urls = new Map(); let nextUrl = 0;
  class FakeAudio {
    constructor() { this.src = ''; this.paused = true; this.ended = false; this.currentTime = 0; }
    pause() { this.paused = true; }
    play() { this.paused = false; return this.nextPlay || Promise.resolve(); }
    load() { this.currentTime = 0; }
    removeAttribute() { this.src = ''; }
  }
  const synth = { paused: false, speaking: false, getVoices: () => [{ name: 'HoaiMy', lang: 'vi-VN' }, { name: 'Ava', lang: 'en-US' }],
    cancel() { this.paused = false; this.speaking = false; },
    speak(u) { this.speaking = true; utterances.push(u); },
    pause() { this.paused = true; }, resume() { this.paused = false; } };
  const context = { window: { speechSynthesis: synth, SpeechText: speech },
    document: { getElementById: () => null, addEventListener() {} }, Audio: FakeAudio,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    AbortController, Blob, URL: { createObjectURL(blob) { const url = 'blob:review-' + ++nextUrl; urls.set(url, blob); return url; }, revokeObjectURL(url) { urls.delete(url); } },
    atob, setTimeout, clearTimeout, setInterval, clearInterval,
    fetch: fetchImpl || (() => Promise.reject(new Error('offline'))), console };
  vm.runInNewContext(source, context);
  const n = context.window.VoiceNarrator;
  n.neuralServerAvailable = false; n.neuralRetryAt = Date.now() + 100000;
  t.after(() => n.stop());
  return { n, utterances, urls };
}
const response = (data, type = 'application/json') => ({ ok: true, status: 200, blob: async () => new Blob([data], { type }) });

test('R1: a late resume play rejection must not undo a subsequent pause', async t => {
  const { n } = harness(t); await flush();
  n.prepareSentences({ vi: 'Một câu để đọc.', en: 'One sentence.' });
  n.isSpeaking = true; n.audioEl.src = 'blob:active'; n.audioEl.paused = false; n.audioEl.currentTime = 2;
  n.togglePlayPause(); // first pause
  const play = deferred(); n.audioEl.nextPlay = play.promise;
  n.togglePlayPause(); // resume, play() is still pending
  n.togglePlayPause(); // user pauses again, interrupting pending play()
  play.reject(Object.assign(new Error('play interrupted by pause'), { name: 'AbortError' }));
  await flush();
  assert.equal(n.isPaused, true, 'late catch restarted reading and cleared the latest pause');
});

test('R1-control: a late resume rejection cannot restart a switched-language session', async t => {
  const { n } = harness(t); await flush();
  n.prepareSentences({ vi: 'Một câu.', en: 'One sentence.' });
  n.isSpeaking = true; n.audioEl.src = 'blob:active'; n.audioEl.paused = false; n.audioEl.currentTime = 2;
  n.togglePlayPause(); const play = deferred(); n.audioEl.nextPlay = play.promise;
  n.togglePlayPause(); n.togglePlayPause(); n.setLanguage('en'); const token = n.sessionToken;
  play.reject(new Error('late rejection')); await flush();
  assert.equal(n.sessionToken, token); assert.equal(n.isPaused, true); assert.equal(n.lang, 'en');
});

test('R2: million shorthand used by actual cards must not become meters', () => {
  assert.equal(speech.normalize('Massive 14M km² White Ice Continent', 'en'), 'Massive 14 million square kilometers White Ice Continent');
  assert.equal(speech.normalize('Vibrant Nation of 216M People', 'en'), 'Vibrant Nation of 216 million People');
});

test('R3: changing Gemini configuration must finish before synthesizing and caching the preview', async t => {
  const config = deferred(), events = [];
  const { n, urls } = harness(t, async (url, options) => {
    if (url.endsWith('/api/health')) return response(JSON.stringify({ hasGeminiKey: false }));
    if (url.endsWith('/api/config')) { events.push('config-start'); await config.promise; events.push('config-saved'); return response('{"ok":true,"hasGeminiKey":true}'); }
    if (url.endsWith('/api/tts')) { events.push('tts-before-save=' + !events.includes('config-saved')); return response('old-engine-audio'.repeat(30), 'audio/mpeg'); }
    throw new Error('Unexpected endpoint');
  });
  await flush(); n.neuralServerAvailable = true;
  n.prepareSentences({ vi: 'Câu dùng để thử.', en: 'Preview.' });
  n.geminiKeyInput = { value: 'review-placeholder-not-a-real-key' };
  n.saveGeminiApiKey(); await flush();
  const earlyCacheEntries = [...n.audioBlobCache.values()];
  const cachedText = earlyCacheEntries.length ? await urls.get(earlyCacheEntries[0]).text() : '';
  config.resolve(); await flush();
  assert.equal(events.includes('tts-before-save=true'), false,
    'TTS ran before config saved; old engine output cached=' + cachedText.startsWith('old-engine-audio'));
});

test('R4-control: replacing payload while a fetch is outstanding never plays the old payload', async t => {
  const { n, utterances } = harness(t); await flush();
  const stale = deferred(); n.prefetchSentenceAudio = s => s.includes('Cũ') ? stale.promise : Promise.resolve(null);
  n.speakBilingual({ vi: 'Cũ.', en: 'Old.' });
  n.speakBilingual({ vi: 'Mới.', en: 'New.' }); await flush();
  stale.resolve('blob:old'); await flush();
  assert.equal(n.audioEl.src, ''); assert.deepEqual(utterances.map(u => u.text), ['Mới.']);
});

test('R5: numeric comparisons are narration content, not HTML tags', () => {
  assert.equal(speech.normalize('1 < 2 và 3 > 2.', 'vi'), '1 < 2 và 3 > 2.');
});

test('R9: the actual Tuvalu domain .tv must not be cut into two utterances', () => {
  const raw = "Tuvalu earns revenue from its '.tv' internet domain.";
  assert.deepEqual(speech.splitSentences(raw), [raw]);
});

test('R6: failed audio decode must evict its blob so retry can refetch', async t => {
  const { n } = harness(t); await flush();
  const raw = 'Một câu.';
  const key = n.getCacheKey(n.cleanTextForSpeech(raw, 'vi'), 'vi', n.getCurrentVoiceProfile().id, 1, n.detectSentenceStyle(raw));
  n.audioBlobCache.set(key, 'blob:corrupt'); n.isSpeaking = true;
  n.playNeuralAudioUrl('blob:corrupt', raw, 0, n.sessionToken);
  n.audioEl.onerror({ code: 3 });
  assert.equal(n.audioBlobCache.has(key), false, 'decode failure leaves corrupt blob cached for every replay');
});

test('R10: browser fallback must leave global synthesis pause when starting a replacement session', async t => {
  const { n } = harness(t); await flush();
  const audible = [], queued = [];
  // Web Speech specification: cancel() clears the queue but does NOT reset paused.
  n.synth.cancel = () => { queued.length = 0; n.synth.speaking = false; };
  n.synth.speak = u => {
    queued.push(u); n.synth.speaking = true;
    if (!n.synth.paused) audible.push(u.text);
  };
  n.synth.resume = () => {
    n.synth.paused = false;
    if (queued.length) audible.push(queued[0].text);
  };
  n.prefetchSentenceAudio = () => Promise.resolve(null);
  n.speakBilingual({ vi: 'Câu cũ.', en: 'Old sentence.' }); await flush();
  assert.deepEqual(audible, ['Câu cũ.']);
  n.togglePlayPause(); assert.equal(n.synth.paused, true);
  n.stop();
  n.speakBilingual({ vi: 'Câu mới.', en: 'New sentence.' }); await flush();
  assert.deepEqual(audible, ['Câu cũ.', 'Câu mới.'], 'new utterance is stuck behind SpeechSynthesis.paused although narrator.isPaused is false');
});
