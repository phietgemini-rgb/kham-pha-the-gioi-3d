'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class Element {
  constructor() {
    this.children = []; this.listeners = {}; this.nodes = new Map(); this.style = {}; this.dataset = {};
    this.textContent = ''; this.innerHTML = ''; this.value = '';
    const classes = new Set();
    this.classList = { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c),
      toggle(c, on = !classes.has(c)) { if (on) classes.add(c); else classes.delete(c); } };
  }
  addEventListener(event, cb) { (this.listeners[event] ||= []).push(cb); }
  click() { for (const cb of this.listeners.click || []) cb({ stopPropagation() {}, target: this }); }
  querySelector(selector) { if (!this.nodes.has(selector)) this.nodes.set(selector, new Element()); return this.nodes.get(selector); }
  querySelectorAll() { return []; }
  appendChild(child) { this.children.push(child); }
  insertBefore(child) { this.appendChild(child); }
  setAttribute(key, value) { this[key] = value; }
  getAttribute(key) { return this[key]; }
  closest() { return null; }
}

function fixture() {
  const nodes = new Map(), timers = new Map(), domReady = [];
  let timerId = 0;
  const calls = [];
  const narrator = {
    autoNarrate: true, lang: 'vi', currentPayload: {}, sessionToken: 0, stops: 0,
    speakBilingual(payload, options = {}) {
      this.currentPayload = { ...payload }; this.sessionToken++;
      calls.push({ payload: this.currentPayload, options });
    },
    speakCountryStory(country, forceSpeak = true) { this.speakBilingual(country.story, { forceSpeak }); },
    speakCountryProfile(country) {
      this.profileCountry = country;
      this.speakBilingual({ vi: country.officialName.vi, en: country.officialName.en }, { forceSpeak: true });
    },
    stop() { this.stops++; this.sessionToken++; },
    setLanguage(lang) { this.lang = lang; this.sessionToken++; }
  };
  const document = {
    readyState: 'loading', activeElement: null,
    getElementById(id) { if (!nodes.has(id)) nodes.set(id, new Element()); return nodes.get(id); },
    createElement: () => new Element(), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
  };
  const window = { VoiceNarrator: narrator, addEventListener(event, cb) { if (event === 'DOMContentLoaded') domReady.push(cb); } };
  const context = vm.createContext({ window, document, console, localStorage: { getItem: () => null, setItem() {} },
    performance: { now: () => 1000 }, setTimeout(cb) { const id = ++timerId; timers.set(id, cb); return id; },
    clearTimeout(id) { timers.delete(id); }, requestAnimationFrame() {}, cancelAnimationFrame() {} });
  const modules = [
    ['geography-lessons', 'GeographyLessonsController'], ['quiz-mode', 'QuizModeController'],
    ['nano-banana-cartoon', 'NanoBananaCartoonStudio'], ['bilingual-gallery', 'BilingualGalleryManager'],
    ['globe-app', 'GlobeApplication']
  ];
  for (const [file, cls] of modules) {
    // Keep production methods and event wiring; bypass unrelated WebGL/DOM constructors.
    const source = fs.readFileSync(path.join(__dirname, '../js', file + '.js'), 'utf8')
      .replace(`new ${cls}()`, `Object.create(${cls}.prototype)`);
    vm.runInContext(source, context, { filename: file + '.js' });
  }
  for (const cb of domReady) cb();
  const lessons = window.GeographyLessons, quiz = window.QuizMode, nano = window.NanoBananaCartoon;
  const gallery = window.BilingualGallery, globe = window.GlobeApp;
  const countries = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/countries_database.json'), 'utf8'));
  const a = countries.find(c => c.id === 'VNM'), b = countries.find(c => c.id === 'USA');
  Object.assign(globe, { lang: 'vi', countriesById: new Map([[a.id, a], [b.id, b]]), countriesList: [a, b],
    countryPanelEl: new Element(), featureById: new Map() });
  for (const method of ['setAutoRotate', 'flyToCoordinates', 'refreshGlobePolygons', 'highlightActiveStripCard', 'renderCountryExplorerPanel']) globe[method] = () => {};
  Object.assign(lessons, { isActive: true, lang: 'vi', activeStopIndex: 0, narrationRequest: 0,
    completedLessonIds: new Set(), visitedStopsInCurrent: new Set() });
  for (const method of ['renderPanelContent', 'renderHeaderButtonContent', 'saveCompletedLessons']) lessons[method] = () => {};
  Object.assign(quiz, { isActive: false, lang: 'vi', score: 0, streak: 0, answered: false });
  for (const method of ['renderQuestionUI', 'renderTopicFilterChips', 'updateScoreAndRankUI', 'launchConfetti']) quiz[method] = () => {};
  Object.assign(nano, { lang: 'vi', modalEl: new Element() }); nano.modalEl.classList.add('hidden');
  Object.assign(gallery, { lang: 'vi', lightboxEl: new Element() }); gallery.lightboxEl.classList.add('hidden');
  const lesson = id => ({ id, title: { vi: 'Bài ' + id, en: 'Lesson ' + id }, shortTitle: { vi: id, en: id }, stops: [a, b].map(c => ({ countryId: c.id,
    title: c.name, iso2: c.iso2,
    story: { vi: `Trạm ${id} ${c.id}`, en: `Stop ${id} ${c.id}` }, task: { vi: '💡 Khám phá', en: '💡 Explore' } })) });
  lessons.activeLesson = lesson('one');
  return { window, document, nodes, timers, calls, narrator, lessons, quiz, nano, gallery, globe, a, b, lesson,
    flush() { const pending = [...timers.values()]; timers.clear(); pending.forEach(cb => cb()); } };
}

test('lesson autoplay replaces the default country story and carries both story/task languages', () => {
  const f = fixture(); f.lessons.activateCurrentStopOnGlobe();
  assert.equal(f.calls.length, 0); // No transient country story before the lesson.
  f.flush();
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].payload.vi, 'Trạm one VNM Khám phá');
  assert.equal(f.calls[0].payload.en, 'Stop one VNM Explore');
  assert.equal(f.calls[0].options.forceSpeak, false);
});

test('old lesson callbacks cannot narrate after stop, lesson, country, close or language transitions', () => {
  for (const transition of ['stop', 'lesson', 'country', 'close', 'language', 'countryClose']) {
    const f = fixture(); f.lessons.activateCurrentStopOnGlobe();
    const stale = [...f.timers.values()][0];
    if (transition === 'stop') f.lessons.goToStop(1);
    if (transition === 'lesson') f.lessons.startLesson(f.lesson('two'));
    if (transition === 'country') f.globe.selectCountryById(f.b.id, { narrate: false });
    if (transition === 'close') f.lessons.closeLessonsPanel();
    if (transition === 'language') f.lessons.setLanguage('en');
    if (transition === 'countryClose') f.globe.closeCountryPanel();
    stale();
    assert.equal(f.calls.length, 0, transition);
    f.flush();
    assert.equal(f.calls.length, transition === 'stop' || transition === 'lesson' ? 1 : 0, transition);
  }
});

test('completion cancels the pending stop; auto-off keeps automatic lesson speech silent', () => {
  const f = fixture(); f.lessons.visitedStopsInCurrent = new Set([0, 1]); f.lessons.activateCurrentStopOnGlobe(); f.lessons.completeCurrentLesson(); f.flush();
  assert.equal(f.calls.length, 1); assert.match(f.calls[0].payload.en, /Congratulations/);
  const g = fixture(); g.lessons.visitedStopsInCurrent = new Set([0, 1]); g.narrator.autoNarrate = false; g.lessons.activateCurrentStopOnGlobe(); g.flush();
  assert.equal(g.calls.length, 0);
  g.lessons.speakCurrentStop(); assert.equal(g.calls.length, 1); assert.equal(g.calls[0].options.forceSpeak, true);
  g.lessons.completeCurrentLesson(); assert.equal(g.calls.length, 1);
});

test('lesson timer yields to newer explicit speech and to opening a modal with auto-off', () => {
  const f = fixture(); f.lessons.activateCurrentStopOnGlobe();
  f.narrator.speakBilingual({ vi: 'Mới', en: 'New' }); f.flush(); assert.equal(f.calls.length, 1);
  const g = fixture(); g.lessons.activateCurrentStopOnGlobe(); g.narrator.autoNarrate = false;
  g.gallery.openLightbox({ title: { vi: 'Tranh', en: 'Picture' }, caption: { vi: 'Mô tả', en: 'Caption' } });
  g.flush(); assert.equal(g.calls.length, 0); assert.equal(g.timers.size, 0);
});

test('quiz respects auto-off, manual listen works, and closed quiz cannot speak or accept late answers', () => {
  const f = fixture(); const q = f.quiz;
  q.currentQuestion = { target: f.a, questionText: { vi: 'Câu hỏi', en: 'Question' } };
  f.narrator.autoNarrate = false; q.openQuizPanel(); assert.equal(f.calls.length, 0);
  q.speakCurrentQuestion(); assert.equal(f.calls.length, 1);
  q.closeQuizPanel(); assert.equal(f.narrator.stops, 1);
  q.speakCurrentQuestion(); q.giveMapHint(); q.submitAnswer(f.a.id); q.nextQuestion();
  assert.equal(f.calls.length, 1); assert.equal(q.score, 0);
});

test('quiz questions, hints and correct/retry feedback contain both matching languages', () => {
  const f = fixture(), q = f.quiz; q.isActive = true; q.getQuizPool = () => [f.a];
  q.nextQuestion();
  assert.ok(q.currentQuestion.questionText.vi); assert.ok(q.currentQuestion.questionText.en);
  assert.equal(f.calls.at(-1).payload.en, q.currentQuestion.questionText.en);
  q.giveMapHint(); assert.ok(f.calls.at(-1).payload.vi.includes(f.a.capital.vi));
  assert.ok(f.calls.at(-1).payload.en.includes(f.a.capital.en));
  q.submitAnswer(f.b.id); assert.ok(f.calls.at(-1).payload.en.includes(f.b.name.en));
  q.submitAnswer(f.a.id); assert.equal(f.calls.at(-1).payload.vi, q.currentQuestion.lastFeedback.vi);
  q.closeQuizPanel(); assert.equal(f.narrator.stops, 1);
});

test('cartoon auto-off, explicit listen, card navigation and close use the current bilingual card only', () => {
  const f = fixture(), n = f.nano;
  n.getCartoonCardData = (c, key) => ({ meta: { icon: '', vi: '', en: '' }, title: {}, coreFact: {}, cardPaths: {},
    speechBubble: { vi: `Lời ${c.id} ${key}`, en: `Bubble ${c.id} ${key}` },
    detailedDescription: { vi: `Mô tả ${key}`, en: `Description ${key}` } });
  n.renderCardsStrip = () => {}; n.updateArtViewMode = () => {};
  f.narrator.autoNarrate = false; n.openCardModal(f.a, 'animal'); assert.equal(f.calls.length, 0);
  n.speakCurrentCartoon(); assert.equal(f.calls[0].payload.vi, 'Lời VNM animal Mô tả animal');
  assert.equal(f.calls[0].payload.en, 'Bubble VNM animal Description animal');
  n.stepCard(1); assert.equal(f.narrator.stops, 1); assert.equal(f.calls.length, 1);
  f.narrator.autoNarrate = true; n.stepCard(1); assert.match(f.calls.at(-1).payload.en, /landmark/);
  n.closeModal(); assert.equal(f.narrator.stops, 2);
  n.speakCurrentCartoon(); assert.equal(f.calls.length, 2);
});

test('lightbox auto-off/manual listen, replacement, country change, and close cancel its own narration', () => {
  const f = fixture(), g = f.gallery;
  const data = { title: { vi: 'Tên', en: 'Title' }, caption: { vi: 'Mô tả', en: 'Caption' } };
  f.narrator.autoNarrate = false; g.openLightbox(data); assert.equal(f.calls.length, 0);
  g.speakLightbox(); assert.equal(f.calls[0].payload.vi, 'Tên. Mô tả'); assert.equal(f.calls[0].payload.en, 'Title. Caption');
  g.closeLightbox(); assert.equal(f.narrator.stops, 1); g.speakLightbox(); assert.equal(f.calls.length, 1);
  f.narrator.autoNarrate = true; g.openLightbox(data); g.openLightbox(data); assert.equal(f.narrator.stops, 2);
  g.currentCountry = f.a; g.renderAllForCountry(f.b, null, 'en');
  assert.equal(f.narrator.stops, 3); assert.equal(g.activeLightboxData, null);
});

test('closing an old quiz/modal/panel never stops newer narration from a different source', () => {
  for (const owner of ['quiz', 'nano', 'gallery', 'globe', 'lessons']) {
    const f = fixture(), instance = f[owner];
    f.narrator.speakBilingual({ vi: 'Cũ', en: 'Old' }); instance.narrationPayload = f.narrator.currentPayload;
    instance.lightboxNarrationPayload = instance.narrationPayload;
    f.narrator.speakBilingual({ vi: 'Mới', en: 'New' });
    if (owner === 'quiz') instance.closeQuizPanel();
    if (owner === 'nano') instance.closeModal();
    if (owner === 'gallery') instance.closeLightbox();
    if (owner === 'globe') instance.closeCountryPanel();
    if (owner === 'lessons') instance.closeLessonsPanel();
    assert.equal(f.narrator.stops, 0, owner);
  }
});

test('comparison payload locales are independent of the current UI language', () => {
  const f = fixture(), g = f.gallery; g.comparisonBodyEl = new Element();
  for (const lang of ['vi', 'en']) {
    g.renderComparison(f.a, lang);
    assert.ok(g.currentComparisonSpeech.vi.includes(f.a.area.km2.toLocaleString('vi-VN')));
    assert.ok(g.currentComparisonSpeech.en.includes(f.a.area.km2.toLocaleString('en-US')));
    assert.ok(g.currentComparisonSpeech.vi.includes(f.a.population.count.toLocaleString('vi-VN')));
    assert.ok(g.currentComparisonSpeech.en.includes(f.a.population.count.toLocaleString('en-US')));
  }
});

test('gallery speaker reads that item in both languages and does not open the cartoon', () => {
  const f = fixture(), g = f.gallery; g.galleryGridEl = new Element();
  g.renderGallery(f.a, 'en');
  const expected = g.buildGalleryItems(f.a)[0];
  g.galleryGridEl.children[0].querySelector('.btn-gallery-item-speak').click();
  assert.equal(f.calls[0].payload.vi, expected.caption.vi); assert.equal(f.calls[0].payload.en, expected.caption.en);
  assert.equal(f.nano.currentCountry, undefined);
  const sparse = g.buildGalleryItems({ name: f.a.name, symbols: {}, gallery: [{ title: { vi: 'Tên Việt' }, caption: { vi: 'Nội dung Việt' } }] });
  assert.equal(sparse[0].title.en, f.a.name.en); assert.equal(sparse[0].caption.en, '');
});

test('all poster symbol buttons route the full corresponding bilingual source text', () => {
  const f = fixture();
  for (const key of ['animal', 'plant', 'landmark', 'food', 'currency', 'language']) {
    f.gallery.speakPosterCard(f.a, key);
    const source = key === 'currency' ? f.a.economy.currency : key === 'language' ? f.a.language : f.a.symbols[key];
    assert.ok(f.calls.at(-1).payload.vi.includes(source.vi), key);
    assert.ok(f.calls.at(-1).payload.en.includes(source.en), key);
  }
});

test('country panel story/profile/fact buttons route current country, both languages, and stop on close', () => {
  const f = fixture(), g = f.globe; g.initDOM(); g.selectedCountryId = f.b.id;
  f.nodes.get('btn-narrate-country-story').click(); assert.equal(f.calls.at(-1).payload.en, f.b.story.en);
  f.nodes.get('btn-narrate-all-facts').click(); assert.equal(f.narrator.profileCountry, f.b);
  f.nodes.get('btn-speak-story').click(); assert.equal(f.calls.at(-1).payload.vi, f.b.story.vi);
  f.nodes.get('btn-speak-funfact').click(); assert.equal(f.calls.at(-1).payload.en, f.b.funFact.en);
  g.renderFactsGrid(f.b);
  g.panelFactsGrid.children[0].querySelector('.card-speaker-btn').click();
  assert.ok(f.calls.at(-1).payload.vi.includes(f.b.capital.vi)); assert.ok(f.calls.at(-1).payload.en.includes(f.b.capital.en));
  g.closeCountryPanel(); assert.equal(f.narrator.stops, 1);
});

test('day/night speech uses language-specific continent names even when the UI is English', () => {
  const f = fixture(), g = f.globe; g.initDOM(); g.lang = 'en';
  g.dayNightHudEl.classList.remove('hidden'); g.renderDayNightHudInfo(105, 12);
  f.nodes.get('btn-dn-speak').click();
  const p = f.calls.at(-1).payload;
  assert.ok(p.vi.includes('Châu Á')); assert.ok(p.en.includes('Asia')); assert.ok(!p.vi.includes('Asia'));
  assert.ok(p.vi.includes('Ban Đêm')); assert.ok(p.en.includes('Nighttime'));
});

test('returning to the lesson list cancels queued and active lesson narration', () => {
  const f = fixture(); f.lessons.activateCurrentStopOnGlobe();
  const stale = [...f.timers.values()][0], container = new Element();
  f.lessons.renderActiveLessonStage(container);
  container.children[0].children[0].querySelector('#btn-back-lesson-list').click();
  stale(); f.flush(); assert.equal(f.calls.length, 0); assert.equal(f.lessons.activeLesson, null);
});

test('auto-off also suppresses answer feedback, while the explicit hint remains available', () => {
  const f = fixture(), q = f.quiz; q.isActive = true; q.getQuizPool = () => [f.a];
  f.narrator.autoNarrate = false; q.nextQuestion();
  q.submitAnswer(f.b.id); q.submitAnswer(f.a.id); assert.equal(f.calls.length, 0);
  q.giveMapHint(); assert.equal(f.calls.length, 1); assert.equal(f.calls[0].options.forceSpeak, true);
});

test('all 12 real cartoon cards retain the correct speech bubble and full description in both languages', () => {
  const f = fixture();
  const database = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/cartoon_cards_database.json'), 'utf8'));
  f.window.CARTOON_CARDS_DB = { [f.a.id]: database[f.a.id], [f.b.id]: database[f.b.id] };
  f.nano.modalEl.classList.remove('hidden');
  for (const country of [f.a, f.b]) {
    f.nano.currentCountry = country;
    for (const [key, card] of Object.entries(database[country.id].cards)) {
      f.nano.currentCardKey = key; f.nano.speakCurrentCartoon();
      assert.equal(f.calls.at(-1).payload.vi, `${card.speechBubble.vi} ${card.detailedDescription.vi}`, `${country.id}/${key}/vi`);
      assert.equal(f.calls.at(-1).payload.en, `${card.speechBubble.en} ${card.detailedDescription.en}`, `${country.id}/${key}/en`);
    }
  }
  assert.equal(f.calls.length, 24);
});

test('profile and story buttons integrate with the real narrator payload builders without losing either language', () => {
  const f = fixture(), captured = [];
  const source = fs.readFileSync(path.join(__dirname, '../js/voice-narrator.js'), 'utf8')
    .replace('new VoiceNarratorController()', 'Object.create(VoiceNarratorController.prototype)');
  const context = { window: { SpeechText: require('../js/speech-text.js') }, console };
  vm.runInNewContext(source, context);
  const n = context.window.VoiceNarrator;
  n.speakBilingual = function (payload, options) { this.currentPayload = payload; captured.push({ payload, options }); };
  f.window.VoiceNarrator = n; f.globe.initDOM(); f.globe.selectedCountryId = f.a.id;
  f.nodes.get('btn-narrate-all-facts').click();
  for (const lang of ['vi', 'en']) {
    const p = captured.at(-1).payload[lang];
    for (const field of ['officialName', 'capital', 'area', 'ethnicity', 'language', 'funFact']) assert.ok(p.includes(f.a[field][lang]), field + '/' + lang);
    assert.ok(p.includes(f.a.population[lang].toLowerCase()));
    assert.ok(p.includes(f.a.economy.currency[lang])); assert.ok(p.includes(f.a.economy[lang]));
    for (const symbol of Object.values(f.a.symbols)) assert.ok(p.includes(symbol[lang]));
  }
  f.nodes.get('btn-narrate-country-story').click();
  for (const lang of ['vi', 'en']) {
    assert.ok(captured.at(-1).payload[lang].includes(f.a.story[lang]));
    assert.ok(captured.at(-1).payload[lang].includes(f.a.funFact[lang]));
  }
  assert.equal(captured.at(-1).options.forceSpeak, true);
});
