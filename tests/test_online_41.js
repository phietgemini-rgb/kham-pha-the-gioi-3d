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
  const context = { window: { location: { protocol: 'https:', hostname: 'phietgemini-rgb.github.io' }, speechSynthesis: synth, SpeechText: speech },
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

test('Online VI chunks, pause, rate, replacement and delayed events', async t => {
  const calls = [];
  const { n } = harness(t, async url => { calls.push(url); throw Error('unexpected network'); });
  await flush();
  n.isSpeaking = true;
  const text = 'Việt Nam có nhiều cảnh đẹp '.repeat(22).trim();
  const parts = n.splitTextForOnlineTts(text);
  assert.ok(parts.length > 2 && parts.every(s => s.length <= 170));
  assert.equal(parts.join(' '), text);
  assert.ok(n.splitTextForOnlineTts('a'.repeat(467)).every(s => s.length <= 170));
  n.playOnlineTtsChunks(text, text, 0, n.sessionToken);
  const audio = n.onlineAudioEl;
  assert.equal(audio.crossOrigin, undefined);
  assert.equal(audio.referrerPolicy, 'no-referrer');
  for (const [i, part] of parts.entries()) {
    const src = new URL(audio.src);
    assert.equal(src.searchParams.get('q'),part);
    assert.equal(src.searchParams.get('tl'),'vi');
    audio.onplaying();
    assert.equal(n.preparing,false);
    if (i === 1) {
      n.togglePlayPause(); assert.equal(audio.paused,true);
      n.togglePlayPause(); assert.equal(audio.paused,false);
      for (const rate of [.9,1.15,1]) { n.cycleSpeed(); assert.equal(audio.playbackRate,rate); }
    }
    if (i < parts.length - 1) audio.onended();
  }
  const late = audio.onended;
  n.speakCountryStory({name:{vi:'Việt Nam',en:'Vietnam'},language:{greeting:'Xin chào!'}});
  n.speakCountryStory({name:{vi:'Pháp',en:'France'},language:{greeting:'Xin chào!'}});
  n.setLanguage('en');
  await flush();
  late();
  assert.match(n.currentPayload.en,/^Hello! Welcome to France/);
  assert.equal(audio.paused,true);
  assert.equal(calls.some(url=>url.includes('127.0.0.1')),false);
});

