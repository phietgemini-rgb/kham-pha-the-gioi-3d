(() => {
  'use strict';
  const button = document.getElementById('btn-sfx');
  let context, enabled = true;
  try { enabled = localStorage.getItem('earth.sfx') !== 'off'; } catch {}
  const themes = {
    tap: [650], country: [392, 587], open: [523, 659], close: [494, 370],
    stop: [440, 554, 659], right: [659, 880], retry: [392, 330], win: [523, 659, 784, 1047], station: [494, 659, 784]
  };
  function play(name) {
    if (!enabled || !context || context.state !== 'running') return;
    try {
      const voice = window.VoiceNarrator;
      const level = voice?.isSpeaking && !voice.isPaused ? .009 : .045;
      themes[name].forEach((hz, i) => {
        const t = context.currentTime + i * .079;
        const osc = context.createOscillator(), gain = context.createGain();
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(level, t + .009);
        gain.gain.exponentialRampToValueAtTime(.0001, t + .115);
        osc.connect(gain).connect(context.destination);
        osc.start(t);
        osc.stop(t + .12);
      });
    } catch {}
  }
  function update() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = document.documentElement.lang === 'en' ? 'Sound effects' : 'Âm thanh nút bấm';
    button.setAttribute('aria-label', button.title);
    button.textContent = enabled ? '🔊' : '🔇';
  }
  function unlock() {
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {}
  }
  for (const event of ['pointerdown','keydown']) {
    document.addEventListener(event, e => { if (enabled && e.isTrusted) unlock(); }, true);
  }
  button.addEventListener('click', () => {
    enabled = !enabled;
    if (enabled) unlock();
    try { localStorage.setItem('earth.sfx', enabled ? 'on' : 'off'); } catch {}
    update();
  });
  document.addEventListener('click', e => {
    const target = e.target.closest('button');
    if (!target || target.matches('[data-country-id],.lesson-stop-tab,.neighbor-chip,#btn-fly-vietnam,#btn-random-country')) return;
    play(target.id.startsWith('btn-close') ? 'close' : 'tap');
  });
  window.EarthFX = { play };
  new MutationObserver(update).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  update();

  const widget = document.getElementById('narrator-widget');
  const resize = new ResizeObserver(() => {
    document.documentElement.style.setProperty('--voice-height', Math.ceil(widget.getBoundingClientRect().height) + 'px');
  });
  resize.observe(widget);
})();
if (location.protocol === 'https:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./ui-cache.js?v=20261220_v43').catch(() => {});
}
