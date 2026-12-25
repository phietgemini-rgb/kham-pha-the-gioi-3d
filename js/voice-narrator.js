/**
 * ============================================================================
 * AI NEURAL VOICE NARRATOR & EXPRESSIVE STORYTELLING MODULE (js/voice-narrator.js)
 * - Tích hợp Phòng Thu 10 Giọng Đọc AI Đa Ngôn Ngữ (5 Nam • 5 Nữ) đồng bộ
 *   trọn bộ từ ứng dụng Lồng Tiếng YouTube:
 *   1. 🎙️ Nam 1 • Remy (Trầm ấm, tự nhiên — Mặc định)
 *   2. 🎬 Nam 2 • Andrew (Trầm ấm, điện ảnh Mỹ)
 *   3. 🧭 Nam 3 • Brian (Trẻ trung, phóng sự)
 *   4. 📖 Nam 4 • William (Chững chạc, kể chuyện)
 *   5. 🦁 Nam 5 • Florian (Dày giọng, thuyết minh)
 *   6. 🌟 Nữ 1 • Ava (Trong trẻo, truyền cảm)
 *   7. 🌸 Nữ 2 • Emma (Dịu dàng, tự nhiên)
 *   8. ✨ Nữ 3 • Vivienne (Thanh lịch, nhẹ nhàng)
 *   9. 🧚 Nữ 4 • Seraphina (Sắc nét, biểu cảm)
 *   10. 🌈 Nữ 5 • Thalita (Ấm áp, giàu cảm xúc)
 * - Có nhấn nhá ngữ điệu tự nhiên theo từng vế câu (Multi-Clause Prosody Contouring)
 *   và hỗ trợ trực tiếp Google Gemini 2.5 Native TTS (gemini-2.5-flash-preview-tts).
 * - Chỉ đọc thuần nội dung kiến thức & câu chuyện (tuyệt đối không đọc tên các
 *   mô hình AI hay các tiêu đề/nhãn kỹ thuật thừa).
 * ============================================================================
 */

(function () {
  'use strict';

  const SPEEDS = [1.0, 0.9, 1.15];
  const LOCAL_AI_TTS_BASE = 'http://127.0.0.1:8765';
  const IS_LOCAL_TTS_HOST = (() => {
    if (typeof window === 'undefined' || !window.location) return true;
    const { protocol, hostname, port, search } = window.location;
    if (search && /(?:[?&])tts=1(?:&|$)/.test(search)) return true;
    if (protocol === 'file:') return true;
    if (hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]') {
      // Chỉ gọi máy chủ TTS cục bộ khi chạy đúng cổng 8765 (hoặc môi trường kiểm thử không khai báo port)
      return !port || port === '8765';
    }
    return false;
  })();
  const STORAGE_VOICE_KEY = 'EARTH_GLOBE_SELECTED_AI_VOICE';
  const STORAGE_GEMINI_KEY = 'EARTH_GLOBE_GEMINI_API_KEY';

  async function timedFetch(url, options = {}, timeout = 16000, parentSignal) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (parentSignal?.aborted) controller.abort();
    parentSignal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, timeout);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      // Keep the timeout active until the body has arrived as well.
      const blob = await response.blob();
      return { engine: response.headers?.get?.("X-TTS-Engine"), ok: response.ok, status: response.status, blob, json: () => blob.text().then(JSON.parse) };
    } finally {
      clearTimeout(timer);
      parentSignal?.removeEventListener('abort', abort);
    }
  }

  // Danh mục 10 Giọng Đọc AI Đa Ngôn Ngữ (Đồng bộ 100% từ ứng dụng Lồng Tiếng YouTube)
  const AI_VOICE_CATALOG = [
    {
      id: 'fr-FR-RemyMultilingualNeural',
      shortName: 'Remy',
      icon: '🎙️',
      nameVi: 'Nam 1 • Remy',
      nameEn: 'Male 1 • Remy',
      gender: 'male',
      genderLabelVi: 'Nam AI',
      genderLabelEn: 'Male AI',
      descVi: 'Trầm ấm, tự nhiên (Mặc định)',
      descEn: 'Warm & natural narrator (Default)',
      geminiVoice: 'Orus'
    },
    {
      id: 'en-US-AndrewMultilingualNeural',
      shortName: 'Andrew',
      icon: '🎬',
      nameVi: 'Nam 2 • Andrew',
      nameEn: 'Male 2 • Andrew',
      gender: 'male',
      genderLabelVi: 'Nam AI',
      genderLabelEn: 'Male AI',
      descVi: 'Trầm ấm, điện ảnh Mỹ',
      descEn: 'Warm, cinematic US voice',
      geminiVoice: 'Puck'
    },
    {
      id: 'en-US-BrianMultilingualNeural',
      shortName: 'Brian',
      icon: '🧭',
      nameVi: 'Nam 3 • Brian',
      nameEn: 'Male 3 • Brian',
      gender: 'male',
      genderLabelVi: 'Nam AI',
      genderLabelEn: 'Male AI',
      descVi: 'Trẻ trung, phóng sự',
      descEn: 'Youthful documentary style',
      geminiVoice: 'Charon'
    },
    {
      id: 'en-AU-WilliamMultilingualNeural',
      shortName: 'William',
      icon: '📖',
      nameVi: 'Nam 4 • William',
      nameEn: 'Male 4 • William',
      gender: 'male',
      genderLabelVi: 'Nam AI',
      genderLabelEn: 'Male AI',
      descVi: 'Chững chạc, kể chuyện',
      descEn: 'Composed storyteller',
      geminiVoice: 'Alnilam'
    },
    {
      id: 'de-DE-FlorianMultilingualNeural',
      shortName: 'Florian',
      icon: '🦁',
      nameVi: 'Nam 5 • Florian',
      nameEn: 'Male 5 • Florian',
      gender: 'male',
      genderLabelVi: 'Nam AI',
      genderLabelEn: 'Male AI',
      descVi: 'Dày giọng, thuyết minh',
      descEn: 'Rich & deep narrator',
      geminiVoice: 'Fenrir'
    },
    {
      id: 'en-US-AvaMultilingualNeural',
      shortName: 'Ava',
      icon: '🌟',
      nameVi: 'Nữ 1 • Ava',
      nameEn: 'Female 1 • Ava',
      gender: 'female',
      genderLabelVi: 'Nữ AI',
      genderLabelEn: 'Female AI',
      descVi: 'Trong trẻo, truyền cảm',
      descEn: 'Clear & expressive narrator',
      geminiVoice: 'Aoede'
    },
    {
      id: 'en-US-EmmaMultilingualNeural',
      shortName: 'Emma',
      icon: '🌸',
      nameVi: 'Nữ 2 • Emma',
      nameEn: 'Female 2 • Emma',
      gender: 'female',
      genderLabelVi: 'Nữ AI',
      genderLabelEn: 'Female AI',
      descVi: 'Dịu dàng, tự nhiên',
      descEn: 'Gentle & natural storyteller',
      geminiVoice: 'Callirrhoe'
    },
    {
      id: 'fr-FR-VivienneMultilingualNeural',
      shortName: 'Vivienne',
      icon: '✨',
      nameVi: 'Nữ 3 • Vivienne',
      nameEn: 'Female 3 • Vivienne',
      gender: 'female',
      genderLabelVi: 'Nữ AI',
      genderLabelEn: 'Female AI',
      descVi: 'Thanh lịch, nhẹ nhàng',
      descEn: 'Elegant & soft-spoken',
      geminiVoice: 'Kore'
    },
    {
      id: 'de-DE-SeraphinaMultilingualNeural',
      shortName: 'Seraphina',
      icon: '🧚',
      nameVi: 'Nữ 4 • Seraphina',
      nameEn: 'Female 4 • Seraphina',
      gender: 'female',
      genderLabelVi: 'Nữ AI',
      genderLabelEn: 'Female AI',
      descVi: 'Sắc nét, biểu cảm',
      descEn: 'Crisp & expressive tone',
      geminiVoice: 'Leda'
    },
    {
      id: 'pt-BR-ThalitaMultilingualNeural',
      shortName: 'Thalita',
      icon: '🌈',
      nameVi: 'Nữ 5 • Thalita',
      nameEn: 'Female 5 • Thalita',
      gender: 'female',
      genderLabelVi: 'Nữ AI',
      genderLabelEn: 'Female AI',
      descVi: 'Ấm áp, giàu cảm xúc',
      descEn: 'Warm & emotional storyteller',
      geminiVoice: 'Zephyr'
    }
  ];

  const LEGACY_VOICE_ALIASES = {
    MULTI_AUTO: 'fr-FR-RemyMultilingualNeural',
    'ai-orus': 'fr-FR-RemyMultilingualNeural',
    'ai-puck': 'en-US-AndrewMultilingualNeural',
    'ai-charon': 'en-US-BrianMultilingualNeural',
    'ai-fenrir': 'de-DE-FlorianMultilingualNeural',
    'ai-aoede': 'en-US-AvaMultilingualNeural',
    'ai-kore': 'fr-FR-VivienneMultilingualNeural',
    'ai-leda': 'de-DE-SeraphinaMultilingualNeural',
    'ai-zephyr': 'pt-BR-ThalitaMultilingualNeural',
    'vi-hoaimy': 'en-US-EmmaMultilingualNeural',
    'vi-namminh': 'en-US-AndrewMultilingualNeural',
    'vi-VN-HoaiMyNeural': 'en-US-EmmaMultilingualNeural',
    'vi-VN-NamMinhNeural': 'en-US-AndrewMultilingualNeural'
  };

  const DEFAULT_GREETINGS = {
    vi: 'Xin chào các nhà thám hiểm nhí! Hãy xoay Quả Địa Cầu 3D và bấm vào bất kỳ quốc gia nào để cùng Bé Sao khám phá thiên nhiên, muông thú và những câu chuyện kỳ thú nhé!',
    en: 'Hello little explorers! Spin the 3D Earth Globe and click on any country to discover wildlife, landmarks, and amazing stories with Captain Star!'
  };

  class VoiceNarratorController {
    constructor() {
      this.synth = window.speechSynthesis || null;
      this.voices = [];
      this.lang = 'vi'; // 'vi' | 'en'
      this.selectedVoiceIdx = 0;
      this.speedIndex = 0; // 1.0x mặc định
      this.autoNarrate = true;
      this.isSpeaking = false;
      this.isPaused = false;

      // Trạng thái kết nối AI Neural TTS Server & Gemini Direct API
      this.neuralServerAvailable = null;
      this.neuralRetryAt = 0;
      this.activeEngine = null;
      this.serverGeminiConfigured = false;
      this.geminiApiKey = '';
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      this.audioEl.crossOrigin = 'anonymous';
      this.onlineAudioEl = new Audio();
      this.onlineAudioEl.preload = 'auto';
      if (typeof this.onlineAudioEl.setAttribute === 'function') {
        this.onlineAudioEl.setAttribute('referrerpolicy', 'no-referrer');
      }
      this.onlineAudioEl.referrerPolicy = 'no-referrer';
      this.fallbackUrls = new Set();
      this.audioBlobCache = new Map();
      this.pendingRevokeUrls = new Set();
      this.inflightFetches = new Map();
      this.fetchControllers = new Map();
      this.cacheGeneration = 0;
      this.currentUtterance = null;
      this.pauseTimeout = null;
      this._saveKeyTimer = null;
      this._lastSpeakAt = 0;
      this._voicesWaited = false;

      // Lưu trữ nội dung song ngữ hiện tại
      this.currentPayload = {
        vi: DEFAULT_GREETINGS.vi,
        en: DEFAULT_GREETINGS.en
      };
      this.sentences = { vi: [], en: [] };
      this.currentSentenceIdx = 0;
      this.mouthTimer = null;
      this.sessionToken = 0;

      this.loadSavedPreferences();
      this.initDOM();
      this.initVoices();
      this.probeNeuralServer();
    }

    loadSavedPreferences() {
      try {
        const savedVoiceId = localStorage.getItem(STORAGE_VOICE_KEY);
        if (savedVoiceId) {
          const normalizedId = LEGACY_VOICE_ALIASES[savedVoiceId] || savedVoiceId;
          const foundIdx = AI_VOICE_CATALOG.findIndex(v => v.id === normalizedId);
          if (foundIdx >= 0) {
            this.selectedVoiceIdx = foundIdx;
            if (normalizedId !== savedVoiceId) {
              localStorage.setItem(STORAGE_VOICE_KEY, normalizedId);
            }
          }
        }
        const savedKey = localStorage.getItem(STORAGE_GEMINI_KEY);
        if (savedKey && savedKey.trim()) {
          this.geminiApiKey = savedKey.trim();
        }
      } catch (e) {}
    }

    initDOM() {
      this.widgetEl = document.getElementById('narrator-widget');
      this.contentBoxEl = document.getElementById('narrator-content-box');
      this.subtitleTextEl = document.getElementById('story-subtitle-text');
      this.langBadgeEl = document.getElementById('narrator-lang-badge');
      this.btnCycleVoice = document.getElementById('btn-cycle-ai-voice');
      this.voicePickerPopover = document.getElementById('ai-voice-picker-popover');
      this.voiceGridEl = document.getElementById('ai-voice-grid');
      this.btnCloseVoicePicker = document.getElementById('btn-close-voice-picker');
      this.engineStatusBadge = document.getElementById('ai-engine-status-badge');
      this.geminiKeyInput = document.getElementById('gemini-api-key-input');
      this.btnSaveGeminiKey = document.getElementById('btn-save-gemini-key');

      this.waveEl = document.getElementById('voice-wave-indicator');
      this.mouthIdleEl = document.getElementById('mascot-mouth-idle');
      this.mouthTalkingEl = document.getElementById('mascot-mouth-talking');

      this.btnPlayPause = document.getElementById('btn-voice-play-pause');
      this.btnReplay = document.getElementById('btn-voice-replay');
      this.btnStop = document.getElementById('btn-voice-stop');
      this.btnSpeed = document.getElementById('btn-voice-speed');
      this.btnAuto = document.getElementById('btn-voice-auto');
      this.btnMinimize = document.getElementById('btn-minimize-narrator');
      this.mascotTrigger = document.getElementById('mascot-trigger');

      if (this.btnPlayPause) {
        this.btnPlayPause.addEventListener('click', () => this.togglePlayPause());
      }
      if (this.btnReplay) {
        this.btnReplay.addEventListener('click', () => this.replay());
      }
      if (this.btnStop) {
        this.btnStop.addEventListener('click', () => this.stop());
      }
      if (this.btnSpeed) {
        this.btnSpeed.addEventListener('click', () => this.cycleSpeed());
      }
      if (this.btnAuto) {
        this.btnAuto.addEventListener('click', () => this.toggleAutoNarrate());
      }
      if (this.btnMinimize) {
        this.btnMinimize.addEventListener('click', () => this.toggleMinimize());
      }

      // Nút mở Bảng Chọn 10 Giọng Đọc AI Chuyên Nghiệp
      if (this.langBadgeEl) {
        this.langBadgeEl.style.cursor = 'pointer';
        this.langBadgeEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleVoicePickerPopover();
        });
      }

      // Nút xoay vòng nhanh qua 10 giọng AI
      if (this.btnCycleVoice) {
        this.btnCycleVoice.addEventListener('click', (e) => {
          e.stopPropagation();
          this.cycleAiVoice();
        });
      }

      if (this.btnCloseVoicePicker) {
        this.btnCloseVoicePicker.addEventListener('click', (e) => {
          e.stopPropagation();
          this.closeVoicePickerPopover();
        });
      }

      if (this.geminiKeyInput && this.geminiApiKey) {
        this.geminiKeyInput.value = this.geminiApiKey;
      }

      if (this.btnSaveGeminiKey) {
        this.btnSaveGeminiKey.addEventListener('click', () => this.saveGeminiApiKey());
      }

      // Đóng popover khi bấm ra ngoài
      document.addEventListener('click', (e) => {
        if (
          this.voicePickerPopover &&
          !this.voicePickerPopover.classList.contains('hidden') &&
          !this.voicePickerPopover.contains(e.target) &&
          e.target !== this.langBadgeEl
        ) {
          this.closeVoicePickerPopover();
        }
      });

      if (this.mascotTrigger) {
        this.mascotTrigger.addEventListener('click', () => {
          if (this.isSpeaking) {
            this.togglePlayPause();
          } else {
            this.replay();
          }
        });
      }

      this.renderVoicePickerGrid();
      this.updateVoiceBadgeUI();
      this.updateEngineStatusUI();
      this.prepareSentences(this.currentPayload);
      this.renderSubtitles(-1);
    }

    async probeNeuralServer() {
      if (!IS_LOCAL_TTS_HOST) {
        this.neuralServerAvailable = false;
        this.neuralRetryAt = Infinity;
        this.updateEngineStatusUI(Boolean(this.geminiApiKey));
        return;
      }
      try {
        const res = await timedFetch(`${LOCAL_AI_TTS_BASE}/api/health`, {}, 2200);
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          this.neuralServerAvailable = true;
          this.serverGeminiConfigured = Boolean(data.hasGeminiKey);
          // Nếu trình duyệt đã lưu Gemini API Key, đồng bộ sang Server
          if (this.geminiApiKey && !data.hasGeminiKey) {
            this.configurationPromise = this.syncGeminiKeyToServer(this.geminiApiKey);
          }
          this.updateEngineStatusUI(data.hasGeminiKey || Boolean(this.geminiApiKey));
        } else {
          throw new Error('TTS server unavailable');
        }
      } catch (e) {
        this.neuralServerAvailable = false;
        this.neuralRetryAt = Date.now() + 15000;
        this.updateEngineStatusUI(Boolean(this.geminiApiKey));
      }
    }

    async syncGeminiKeyToServer(apiKey) {
      if (!IS_LOCAL_TTS_HOST) {
        this.neuralServerAvailable = false;
        this.neuralRetryAt = Infinity;
        return false;
      }
      try {
        const response = await timedFetch(`${LOCAL_AI_TTS_BASE}/api/config`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ geminiApiKey: apiKey })
        });
        if (!response.ok) throw new Error('Configuration was not saved');
        const config = await response.json();
        this.serverGeminiConfigured = Boolean(config.hasGeminiKey);
        this.neuralRetryAt = 0;
        return true;
      } catch (e) {
        this.neuralServerAvailable = false;
        this.neuralRetryAt = Date.now() + 15000;
        return false;
      }
    }

    async saveGeminiApiKey() {
      if (!this.geminiKeyInput) return;
      const key = this.geminiKeyInput.value.trim();
      this.geminiApiKey = key;
      try {
        if (key) {
          localStorage.setItem(STORAGE_GEMINI_KEY, key);
        } else {
          localStorage.removeItem(STORAGE_GEMINI_KEY);
        }
      } catch (e) {}

      this.sessionToken++;
      const token = this.sessionToken;
      this.cancelCurrentAudio();
      this.isSpeaking = false;
      this.isPaused = false;
      this.setTalkingAnimation(false);
      this.configurationPromise = this.syncGeminiKeyToServer(key);
      this.cacheGeneration++;
      for (const url of this.audioBlobCache.values()) URL.revokeObjectURL(url);
      this.audioBlobCache.clear();
      this.fallbackUrls.clear();
      this.updateEngineStatusUI(Boolean(key));

      let originalText = '';
      if (this.btnSaveGeminiKey) {
        if (this._saveKeyTimer) {
          clearTimeout(this._saveKeyTimer);
          this._saveKeyTimer = null;
        }
        originalText = this.btnSaveGeminiKey.dataset?.origText || this.btnSaveGeminiKey.textContent;
        if (this.btnSaveGeminiKey.dataset) this.btnSaveGeminiKey.dataset.origText = originalText;
        this.btnSaveGeminiKey.textContent = key
          ? (this.lang === 'vi' ? '✓ Đang kích hoạt Gemini...' : '✓ Activating Gemini...')
          : (this.lang === 'vi' ? '✓ Đã xóa khóa' : '✓ Key cleared');
      }

      // Never synthesize/cache with the previous server configuration.
      const saved = await this.configurationPromise;
      if (this.btnSaveGeminiKey) {
        if (!saved) {
          this.btnSaveGeminiKey.textContent = this.lang === 'vi'
            ? 'Đã lưu cục bộ; chưa đồng bộ máy chủ'
            : 'Saved locally; server sync failed';
        } else if (key) {
          this.btnSaveGeminiKey.textContent = this.lang === 'vi'
            ? '✓ Đã kích hoạt Gemini!'
            : '✓ Gemini Activated!';
        }
        this._saveKeyTimer = setTimeout(() => {
          this._saveKeyTimer = null;
          if (this.btnSaveGeminiKey) this.btnSaveGeminiKey.textContent = originalText;
        }, 2200);
      }
      if (token === this.sessionToken) this.startReadingFrom(this.currentSentenceIdx || 0);
    }

    updateEngineStatusUI(geminiActive = Boolean(this.geminiApiKey) || this.serverGeminiConfigured) {
      const grid = document.getElementById('ai-voice-grid');
      if (!IS_LOCAL_TTS_HOST && grid) {
        grid.inert = !geminiActive;
        const cycle = document.getElementById('btn-cycle-ai-voice');
        if (cycle) cycle.disabled = !geminiActive;
        const note = document.getElementById('ai-voice-picker-subtitle');
        if (note) note.textContent = this.lang === 'vi'
          ? '10 giọng AI phòng thu dùng trên bản máy tính hoặc khi có Gemini API Key. Khi chưa có khóa, ứng dụng tự chọn giọng đọc trực tuyến.'
          : 'The 10 studio voices require the desktop app or a Gemini API key. Otherwise a voice is selected automatically.';
      }
      if (!this.engineStatusBadge) return;
      if (this.activeEngine === 'online-tts') {
        this.engineStatusBadge.className = 'ai-engine-status-badge';
        this.engineStatusBadge.textContent = this.lang === 'vi'
          ? '☁️ Đang dùng giọng đọc trực tuyến (mở trên máy tính để dùng 10 giọng AI).'
          : '☁️ Online voice active (run locally for 10 studio AI voices).';
        return;
      }
      if (this.activeEngine === 'browser') {
        this.engineStatusBadge.className = 'ai-engine-status-badge';
        if (!IS_LOCAL_TTS_HOST) {
          this.engineStatusBadge.textContent = this.lang === 'vi'
            ? '🔈 Chế độ trực tuyến: đang dùng giọng trình duyệt (mở trên máy tính để dùng 10 giọng AI).'
            : '🔈 Online mode: using a browser voice (run locally for 10 studio AI voices).';
        } else {
          this.engineStatusBadge.textContent = this.lang === 'vi'
            ? 'Không tải được giọng AI đã chọn; đang dùng giọng trình duyệt.'
            : 'The selected AI voice could not load; using a browser voice.';
        }
        return;
      }
      if (geminiActive) {
        this.engineStatusBadge.className = 'ai-engine-status-badge gemini-active';
        this.engineStatusBadge.textContent =
          this.lang === 'vi'
            ? '✨ Gemini 2.5 Native TTS + AI Neural HD'
            : '✨ Gemini 2.5 Native TTS Active';
      } else {
        this.engineStatusBadge.className = 'ai-engine-status-badge';
        this.engineStatusBadge.textContent =
          this.neuralServerAvailable === false
            ? (!IS_LOCAL_TTS_HOST
              ? (this.lang === 'vi'
                ? '☁️ Chế độ trực tuyến: tự dùng giọng trình duyệt hoặc giọng trực tuyến.'
                : '☁️ Online mode: browser voice with automatic online fallback.')
              : (this.lang === 'vi' ? 'Giọng dự phòng của trình duyệt' : 'Browser voice fallback'))
            : this.lang === 'vi'
            ? '🟢 10 Giọng AI Neural HD (Nhấn nhá tự nhiên)'
            : '🟢 10 Expressive AI Neural HD Voices';
      }
    }

    toggleVoicePickerPopover() {
      if (!this.voicePickerPopover) return;
      const isHidden = this.voicePickerPopover.classList.toggle('hidden');
      if (!isHidden) {
        this.renderVoicePickerGrid();
      }
    }

    closeVoicePickerPopover() {
      if (this.voicePickerPopover) {
        this.voicePickerPopover.classList.add('hidden');
      }
    }

    renderVoicePickerGrid() {
      if (!this.voiceGridEl) return;
      const isVi = this.lang === 'vi';
      const currentProfile = this.getCurrentVoiceProfile();

      this.voiceGridEl.innerHTML = AI_VOICE_CATALOG.map((voice, idx) => {
        const isActive = voice.id === currentProfile.id;
        const name = isVi ? voice.nameVi : voice.nameEn;
        const genderLabel = isVi ? voice.genderLabelVi : voice.genderLabelEn;
        const desc = isVi ? voice.descVi : voice.descEn;
        const genderClass = voice.gender === 'male' ? 'male' : 'female';

        return `
          <button type="button" class="ai-voice-card ${isActive ? 'active' : ''}" data-voice-idx="${idx}">
            <div class="ai-voice-card-info">
              <div class="ai-voice-card-top">
                <span class="ai-voice-card-name">${voice.icon} ${name}</span>
                <span class="ai-voice-gender-tag ${genderClass}">${genderLabel}</span>
              </div>
              <span class="ai-voice-card-desc">${desc}</span>
            </div>
            <span class="ai-voice-preview-icon" title="${isVi ? 'Chọn & Nghe ngay' : 'Select & Listen'}">${isActive ? '🔊' : '▶️'}</span>
          </button>
        `;
      }).join('');

      const cards = this.voiceGridEl.querySelectorAll('.ai-voice-card');
      cards.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.getAttribute('data-voice-idx'), 10);
          if (!Number.isNaN(idx)) {
            this.selectAiVoiceByIndex(idx);
          }
        });
      });
    }

    selectAiVoiceByIndex(idx) {
      if (idx < 0 || idx >= AI_VOICE_CATALOG.length) return;
      this.selectedVoiceIdx = idx;
      this.activeEngine = null;
      this.neuralRetryAt = 0;
      const profile = this.getCurrentVoiceProfile();
      try {
        localStorage.setItem(STORAGE_VOICE_KEY, profile.id);
      } catch (e) {}

      this.updateVoiceBadgeUI();
      this.renderVoicePickerGrid();

      if (this.isSpeaking && !this.isPaused) {
        this.startReadingFrom(this.currentSentenceIdx);
      } else if (this.isPaused) {
        this.sessionToken++;
        this.cancelCurrentAudio();
      } else if (this.autoNarrate) {
        this.startReadingFrom(0);
      }
    }

    initVoices() {
      if (!this.synth) return;
      const load = () => {
        this.voices = this.synth.getVoices() || [];
      };
      load();
      if (typeof this.synth.onvoiceschanged !== 'undefined') {
        this.synth.onvoiceschanged = load;
      }
    }

    getCurrentVoiceProfile() {
      const idx = (this.selectedVoiceIdx || 0) % AI_VOICE_CATALOG.length;
      return AI_VOICE_CATALOG[idx];
    }

    updateVoiceBadgeUI() {
      if (!this.langBadgeEl) return;
      const hasGemini = Boolean(this.geminiApiKey) || this.serverGeminiConfigured;
      if (this.activeEngine === 'online-tts' || (!IS_LOCAL_TTS_HOST && !hasGemini && !this.activeEngine)) {
        this.langBadgeEl.textContent = this.lang === 'vi' ? '☁️ Giọng trực tuyến ▾' : '☁️ Online voice ▾';
        return;
      }
      if (this.activeEngine === 'browser') {
        this.langBadgeEl.textContent = this.lang === 'vi' ? '🔈 Giọng trình duyệt (dự phòng) ▾' : '🔈 Browser voice (fallback) ▾';
        return;
      }
      const profile = this.getCurrentVoiceProfile();
      const isVi = this.lang === 'vi';
      const genderShort = isVi
        ? (profile.gender === 'male' ? 'Nam' : 'Nữ')
        : (profile.gender === 'male' ? 'M' : 'F');
      const name = isVi ? profile.nameVi : profile.nameEn;
      const orderTag = `${this.selectedVoiceIdx + 1}/${AI_VOICE_CATALOG.length}`;
      this.langBadgeEl.innerHTML = `${profile.icon} ${name} (${genderShort} • ${orderTag}) ▾`;
    }

    /**
     * Xoay vòng qua toàn bộ 10 Giọng Đọc AI Chuyên Nghiệp
     */
    cycleAiVoice() {
      const nextIdx = ((this.selectedVoiceIdx || 0) + 1) % AI_VOICE_CATALOG.length;
      this.selectAiVoiceByIndex(nextIdx);
    }

    /**
     * Làm sạch triệt để tên mô hình AI và các nhãn tiêu đề kỹ thuật khỏi văn bản
     * để phụ đề và giọng thuyết minh CHỈ đọc nội dung thực chất.
     */
    stripAiModelAndMetaLabels(rawText) {
      return window.SpeechText.stripMeta(rawText);
    }

    splitIntoSentences(text) {
      return window.SpeechText.splitSentences(text);
    }

    cleanTextForSpeech(text, targetLang = this.lang, options = {}) {
      return window.SpeechText.normalize(text, targetLang, options);
    }

    detectSentenceStyle(sentence) {
      if (!sentence) return 'story';
      const s = sentence.trim();
      if (
        s.includes('!') ||
        /(?<![\p{L}\p{N}])(?:xin\s+chào|chào\s+mừng|oa|tuyệt\s+vời|chính\s+xác|chúc\s+mừng|welcome|wow|awesome|congratulations|hello)(?![\p{L}\p{N}])/iu.test(s)
      ) {
        return 'excited';
      }
      if (
        s.includes('?') ||
        /^(?:["'‘“(\[]\s*)?(?:đố\s+em|em\s+có\s+biết|các\s+em\s+có\s+biết|vì\s+sao|tại\s+sao|did\s+you\s+know|which\s+country|why)(?![\p{L}\p{N}])/iu.test(s)
      ) {
        return 'question';
      }
      if (/\d/.test(s)) {
        return 'fact';
      }
      return 'story';
    }

    prepareSentences(payload) {
      const viText = this.stripAiModelAndMetaLabels(window.SpeechText.applyOverrides(payload?.vi || '', 'vi'));
      const enText = this.stripAiModelAndMetaLabels(window.SpeechText.applyOverrides(payload?.en || '', 'en'));
      this.currentPayload = { vi: viText, en: enText };
      this.sentences = {
        vi: this.splitIntoSentences(viText),
        en: this.splitIntoSentences(enText)
      };
    }

    renderSubtitles(activeIdx = -1) {
      if (!this.subtitleTextEl) return;
      const list = this.sentences[this.lang] || [];
      if (list.length === 0) {
        this.subtitleTextEl.textContent = this.currentPayload[this.lang] || '';
        return;
      }

      const html = list
        .map((sentence, idx) => {
          const safe = sentence
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
          if (idx === activeIdx) {
            return `<span class="active-sentence" id="active-spoken-sentence">${safe}</span>`;
          }
          return `<span>${safe}</span>`;
        })
        .join(' ');

      this.subtitleTextEl.innerHTML = html;

      const activeSpan = document.getElementById('active-spoken-sentence');
      if (activeSpan && this.subtitleTextEl.parentElement) {
        activeSpan.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    /**
     * Bật/tắt hiệu ứng miệng cử động và sóng âm của Bé Sao
     */
    showPlaybackState(loading = false) {
      this.preparing = loading;
      const state = document.getElementById('voice-state');
      const vi = this.lang === 'vi';
      const total = this.sentences?.[this.lang]?.length || 0;
      const progress = total ? (this.currentSentenceIdx + 1) + '/' + total : '';
      const status = loading ? (vi ? 'Đang chuẩn bị giọng đọc...' : 'Preparing voice...')
        : this.isPaused ? (vi ? 'Tạm dừng' : 'Paused')
        : this.usingFallback ? (vi ? 'Đang dùng giọng dự phòng' : 'Backup voice')
        : (vi ? 'Đang đọc' : 'Playing');
      if (state) {
        state.textContent = this.isSpeaking ? progress + '  ·  ' + status : '';
        state.dataset.loading = String(loading);
      }
      for (const id of ['btn-voice-play-pause','btn-voice-replay','btn-narrate-country-story','btn-narrate-all-facts','btn-nano-speak-desc','btn-lightbox-speak']) {
        const el = document.getElementById(id);
        if (!el) continue;
        const current = this.isSpeaking && id === this.sourceButton;
        el.disabled = loading && (current || id.startsWith('btn-voice-'));
        if (id.startsWith('btn-narrate-') && el.querySelector) {
          const icon = el.querySelector('span');
          if (icon) icon.textContent = current ? (loading ? '⏳' : this.isPaused ? '▶' : 'Ⅱ') : id.endsWith('story') ? '🎧' : '📢';
        }
      }
    }

    setTalkingAnimation(active) {
      this.showPlaybackState(false);
      if (!this.widgetEl) return;
      if (active) {
        this.widgetEl.classList.add('speaking');
        if (this.waveEl) this.waveEl.classList.remove('hidden');
        if (this.btnPlayPause) this.btnPlayPause.textContent = '⏸️';
        if (!this.mouthTimer) {
          let open = true;
          this.mouthTimer = setInterval(() => {
            if (this.mouthIdleEl && this.mouthTalkingEl) {
              this.mouthIdleEl.classList.toggle('hidden', open);
              this.mouthTalkingEl.classList.toggle('hidden', !open);
            }
            open = !open;
          }, 155);
        }
      } else {
        this.widgetEl.classList.remove('speaking');
        if (this.waveEl) this.waveEl.classList.add('hidden');
        if (this.btnPlayPause) this.btnPlayPause.textContent = '▶️';
        if (this.mouthTimer) {
          clearInterval(this.mouthTimer);
          this.mouthTimer = null;
        }
        if (this.mouthIdleEl) this.mouthIdleEl.classList.remove('hidden');
        if (this.mouthTalkingEl) this.mouthTalkingEl.classList.add('hidden');
      }
    }

    getCacheKey(spokenText, lang, voiceId, speed, style) {
      return `distinct-v3|${lang}|${voiceId}|${speed}|${style}|${spokenText}`;
    }

    /**
     * Đóng gói Base64 PCM 16-bit 24kHz từ Gemini 2.5 Native TTS thành WAV Blob trực tiếp trên trình duyệt
     */
    pcm16Base64ToWavBlob(base64Pcm, sampleRate = 24000) {
      const binaryStr = atob(base64Pcm);
      const pcmLen = binaryStr.length;
      const buffer = new ArrayBuffer(44 + pcmLen);
      const view = new DataView(buffer);

      const writeStr = (offset, str) => {
        for (let i = 0; i < str.length; i++) {
          view.setUint8(offset + i, str.charCodeAt(i));
        }
      };

      writeStr(0, 'RIFF');
      view.setUint32(4, 36 + pcmLen, true);
      writeStr(8, 'WAVE');
      writeStr(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true); // PCM
      view.setUint16(22, 1, true); // Mono
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, 'data');
      view.setUint32(40, pcmLen, true);

      const uint8 = new Uint8Array(buffer, 44);
      for (let i = 0; i < pcmLen; i++) {
        uint8[i] = binaryStr.charCodeAt(i);
      }
      return new Blob([buffer], { type: 'audio/wav' });
    }

    /**
     * Gọi trực tiếp Google Gemini 2.5 Flash TTS từ trình duyệt (nếu người dùng đã nhập Gemini API Key)
     */
    async fetchDirectGeminiTtsBlobUrl(spokenText, lang, voiceProfile, signal) {
      if (!this.geminiApiKey) return null;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(this.geminiApiKey)}`;
      const instruction =
        lang === 'vi'
          ? 'Đọc nội dung sau bằng giọng thuyết minh AI tiếng Việt tự nhiên, ấm áp, truyền cảm, có nhấn nhá sinh động như người thật, tuyệt đối không thêm bất kỳ từ nào ngoài văn bản:'
          : 'Read the following text in an expressive, warm, natural storytelling voice with lively intonation. Speak only the provided text:';

      const res = await timedFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${instruction}\n\n${spokenText}` }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceProfile.geminiVoice || 'Aoede'
                }
              }
            }
          }
        })
      }, 18000, signal);

      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      const b64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64) throw new Error('Empty Gemini audio');
      const wavBlob = this.pcm16Base64ToWavBlob(b64, 24000);
      return URL.createObjectURL(wavBlob);
    }

    flushPendingRevokes() {
      if (!this.pendingRevokeUrls || this.pendingRevokeUrls.size === 0) return;
      for (const url of [...this.pendingRevokeUrls]) {
        if (!this.audioEl || url !== this.audioEl.src) {
          this.pendingRevokeUrls.delete(url);
          try { URL.revokeObjectURL(url); } catch (e) {}
        }
      }
    }

    /**
     * Tải trước (Pre-fetch) âm thanh AI Neural cho câu chỉ định vào RAM Blob
     * để khi chuyển sang câu tiếp theo sẽ phát tức thì không có độ trễ mạng
     */
    prefetchSentenceAudio(rawSentence, lang = this.lang, options = {}) {
      const spokenText = this.cleanTextForSpeech(rawSentence, lang, options);
      if (!spokenText) return Promise.resolve(null);
      const voiceProfile = this.getCurrentVoiceProfile();
      const style = this.detectSentenceStyle(rawSentence);
      // Speed is applied once at playback, including Gemini and browser fallback.
      const cacheKey = this.getCacheKey(spokenText, lang, voiceProfile.id, 1, style);
      if (this.audioBlobCache.has(cacheKey)) {
        const hit = this.audioBlobCache.get(cacheKey);
        // LRU touch: đẩy mục vừa dùng xuống cuối Map
        this.audioBlobCache.delete(cacheKey);
        this.audioBlobCache.set(cacheKey, hit);
        return Promise.resolve(hit);
      }
      if (this.inflightFetches.has(cacheKey)) return this.inflightFetches.get(cacheKey);
      const controller = new AbortController();
      const generation = this.cacheGeneration;
      const promise = (async () => {
        if (this.configurationPromise) await this.configurationPromise;
        if (controller.signal.aborted || generation !== this.cacheGeneration) return null;
        let blobUrl = null;
        if (IS_LOCAL_TTS_HOST && (this.neuralServerAvailable !== false || Date.now() >= this.neuralRetryAt)) {
          try {
            const res = await timedFetch(`${LOCAL_AI_TTS_BASE}/api/tts`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: spokenText, lang, voice: voiceProfile.id, speed: 1, style })
            }, 22000, controller.signal);
            if (!res.ok || res.blob.size < 256 || !res.blob.type.startsWith('audio/')) throw new Error('Invalid TTS response');
            if (controller.signal.aborted) return null;
            this.neuralServerAvailable = true;
            this.neuralRetryAt = 0;
            blobUrl = URL.createObjectURL(res.blob);
            if (res.engine === 'edge-neural-fallback') this.fallbackUrls.add(blobUrl);
          } catch (err) {
            if (controller.signal.aborted) return null;
            this.neuralServerAvailable = false;
            this.neuralRetryAt = Date.now() + 15000;
          }
        }
        if (!blobUrl && this.geminiApiKey && !controller.signal.aborted) {
          try {
            blobUrl = await this.fetchDirectGeminiTtsBlobUrl(spokenText, lang, voiceProfile, controller.signal);
          } catch (err) { /* Browser fallback remains available. */ }
        }
        if (controller.signal.aborted || generation !== this.cacheGeneration) {
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          return null;
        }
        if (blobUrl) {
          this.audioBlobCache.set(cacheKey, blobUrl);
          while (this.audioBlobCache.size > 90) {
            const oldest = this.audioBlobCache.keys().next().value;
            const url = this.audioBlobCache.get(oldest);
            this.audioBlobCache.delete(oldest);
            this.fallbackUrls.delete(url);
            if (url === this.audioEl.src) {
              this.pendingRevokeUrls.add(url);
            } else {
              URL.revokeObjectURL(url);
            }
          }
        }
        return blobUrl;
      })().finally(() => {
        if (this.fetchControllers.get(cacheKey) === controller) {
          this.inflightFetches.delete(cacheKey);
          this.fetchControllers.delete(cacheKey);
        }
      });
      this.fetchControllers.set(cacheKey, controller);
      this.inflightFetches.set(cacheKey, promise);
      return promise;
    }

    speakBilingual(payload, options = {}) {
      const { startIndex = 0, forceSpeak = true } = options;
      const prevVi = this.currentPayload?.vi;
      const prevEn = this.currentPayload?.en;
      this.sourceButton = options.sourceButton || (document.activeElement?.id ?? '');
      this.prepareSentences(payload);

      if (this.contentBoxEl && this.contentBoxEl.classList.contains('minimized')) {
        this.contentBoxEl.classList.remove('minimized');
        if (this.btnMinimize) this.btnMinimize.textContent = '−';
      }

      if (!forceSpeak && !this.autoNarrate) {
        this.stop();
        this.renderSubtitles(-1);
        return;
      }

      // Chống gọi lặp trùng payload trong 350ms (tránh bắn lặp đôi request khi mở modal)
      const now = Date.now();
      if (
        this.isSpeaking &&
        !this.isPaused &&
        this.currentPayload.vi === prevVi &&
        this.currentPayload.en === prevEn &&
        this.currentSentenceIdx === startIndex &&
        (!this.audioEl || this.audioEl.currentTime === 0) &&
        (now - this._lastSpeakAt) < 350
      ) {
        return;
      }
      this._lastSpeakAt = now;
      this.startReadingFrom(startIndex);
    }

    cancelCurrentAudio() {
      for (const controller of this.fetchControllers.values()) controller.abort();
      this.fetchControllers.clear();
      this.inflightFetches.clear();
      this.currentUtterance = null;
      if (this.pauseTimeout) {
        clearTimeout(this.pauseTimeout);
        this.pauseTimeout = null;
      }
      if (this.audioEl) {
        this.audioEl.onplaying = null;
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        try {
          this.audioEl.pause();
          this.audioEl.removeAttribute('src');
          this.audioEl.load();
        } catch (e) {}
      }
      if (this.onlineAudioEl) {
        this.onlineAudioEl.onplaying = null;
        this.onlineAudioEl.onended = null;
        this.onlineAudioEl.onerror = null;
        try {
          this.onlineAudioEl.pause();
          if (typeof this.onlineAudioEl.removeAttribute === 'function') {
            this.onlineAudioEl.removeAttribute('src');
          } else {
            this.onlineAudioEl.src = '';
          }
          if (typeof this.onlineAudioEl.load === 'function') this.onlineAudioEl.load();
        } catch (e) {}
      }
      this.flushPendingRevokes();
      if (this.synth) {
        try {
          this.synth.cancel();
          if (this.synth.paused) this.synth.resume();
        } catch (e) {}
      }
    }

    startReadingFrom(index = 0) {
      this.sessionToken++;
      const token = this.sessionToken;

      this.cancelCurrentAudio();

      const activeList = this.sentences[this.lang] || [];
      if (activeList.length === 0) {
        this.isSpeaking = false;
        this.isPaused = false;
        this.setTalkingAnimation(false);
        return;
      }

      this.currentSentenceIdx = Math.max(0, Math.min(index, activeList.length - 1));
      this.isSpeaking = true;
      this.isPaused = false;
      this.setTalkingAnimation(true);

      // Nạp trước (Lookahead Pre-fetch) cho 3 câu đầu tiên ngay lập tức
      for (let k = this.currentSentenceIdx; k < Math.min(activeList.length, this.currentSentenceIdx + 3); k++) {
        this.prefetchSentenceAudio(activeList[k], this.lang, { skipOverrides: true });
      }

      this.speakSentenceAt(this.currentSentenceIdx, token);
    }

    async speakSentenceAt(idx, token) {
      if (token !== this.sessionToken) return;
      const activeList = this.sentences[this.lang] || [];
      if (idx >= activeList.length) {
        this.isSpeaking = false;
        this.isPaused = false;
        this.currentSentenceIdx = 0;
        this.setTalkingAnimation(false);
        this.renderSubtitles(-1);
        return;
      }

      this.currentSentenceIdx = idx;
      this.renderSubtitles(idx);
      this.usingFallback = false;
      this.showPlaybackState(true);

      // Nạp trước 2 câu kế tiếp trong lúc câu hiện tại đang phát
      if (idx + 1 < activeList.length) {
        this.prefetchSentenceAudio(activeList[idx + 1], this.lang, { skipOverrides: true });
      }
      if (idx + 2 < activeList.length) {
        this.prefetchSentenceAudio(activeList[idx + 2], this.lang, { skipOverrides: true });
      }

      const rawSentence = activeList[idx];
      const spokenText = this.cleanTextForSpeech(rawSentence, this.lang, { skipOverrides: true });
      if (!spokenText) {
        this.advanceToNextSentence(idx, token, 100);
        return;
      }

      // Ưu tiên phát bằng giọng AI Neural HD Đa Ngôn Ngữ có nhấn nhá từ Server (hoặc Gemini 2.5 TTS)
      const blobUrl = await this.prefetchSentenceAudio(rawSentence, this.lang, { skipOverrides: true });
      if (token !== this.sessionToken || this.isPaused || !this.isSpeaking) return;

      if (blobUrl) {
        this.playNeuralAudioUrl(blobUrl, rawSentence, idx, token);
        return;
      }

      // Dự phòng nếu mở offline hoàn toàn: dùng giọng Neural trong trình duyệt kèm biến thiên ngữ điệu
      this.speakWithBrowserFallback(spokenText, rawSentence, idx, token);
    }

    playNeuralAudioUrl(audioUrl, rawSentence, idx, token) {
      if (token !== this.sessionToken || this.isPaused || !this.isSpeaking) return;
      this.activeEngine = 'neural';
      this.usingFallback = this.fallbackUrls.has(audioUrl);
      this.audioEl.onplaying = () => {
        if (token === this.sessionToken && !this.isPaused) this.showPlaybackState();
      };
      this.updateVoiceBadgeUI();
      this.updateEngineStatusUI();
      let settled = false;
      const fallback = error => {
        if (settled || token !== this.sessionToken || this.isPaused || !this.isSpeaking) return;
        settled = true;
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.pause();
        if (error?.name === 'NotAllowedError') {
          this.failPlayback(this.lang === 'vi' ? 'Bấm Phát để cho phép phát âm thanh.' : 'Press Play to enable audio.');
          return;
        }
        for (const [key, url] of this.audioBlobCache) {
          if (url === audioUrl) this.audioBlobCache.delete(key);
        }
        if (typeof audioUrl === 'string' && audioUrl.startsWith('blob:')) {
          URL.revokeObjectURL(audioUrl);
        }
        this.fallbackUrls.delete(audioUrl);
        this.usingFallback = false;
        this.speakWithBrowserFallback(this.cleanTextForSpeech(rawSentence, this.lang), rawSentence, idx, token);
      };
      this.audioEl.onended = () => {
        if (settled || token !== this.sessionToken) return;
        settled = true;
        if (this.pendingRevokeUrls.has(audioUrl)) {
          this.pendingRevokeUrls.delete(audioUrl);
          try { URL.revokeObjectURL(audioUrl); } catch (e) {}
        }
        this.advanceToNextSentence(idx, token, /[!?]/.test(rawSentence) ? 220 : 165);
      };
      this.audioEl.onerror = fallback;
      this.audioEl.src = audioUrl;
      this.audioEl.playbackRate = SPEEDS[this.speedIndex];
      try {
        const promise = this.audioEl.play();
        if (promise?.catch) promise.catch(fallback);
      } catch (error) { fallback(error); }
    }

    advanceToNextSentence(idx, token, delayMs = 150) {
      if (token !== this.sessionToken) return;
      this.currentSentenceIdx = idx + 1;
      this.pauseTimeout = setTimeout(() => {
        if (token === this.sessionToken && this.isSpeaking && !this.isPaused) {
          this.speakSentenceAt(idx + 1, token);
        }
      }, delayMs);
    }

    getBestBrowserVoice(targetLang) {
      if (!this.voices || !this.voices.length) {
        this.voices = this.synth ? this.synth.getVoices() : [];
      }
      const profile = this.getCurrentVoiceProfile();

      if (targetLang === 'vi') {
        const viVoices = this.voices.filter(
          v => /^vi(?:[-_]|$)/i.test(v.lang || '') || (v.name || '').toLowerCase().includes('viet')
        );
        if (viVoices.length > 0) {
          if (profile.shortName) {
            const matched = viVoices.find(v => v.name.includes(profile.shortName));
            if (matched) return matched;
          }
          if (profile.gender === 'male') {
            const maleNeural =
              viVoices.find(v => v.name.includes('NamMinh')) ||
              viVoices.find(v => /\bAn\b|Microsoft An/i.test(v.name)) ||
              viVoices.find(v => /male|\bnam\b/i.test(v.name));
            if (maleNeural) return maleNeural;
          }
          const neural =
            viVoices.find(v => v.name.includes('HoaiMy') && v.name.includes('Natural')) ||
            viVoices.find(v => v.name.includes('Natural') || v.name.includes('Online')) ||
            viVoices.find(v => v.name.includes('HoaiMy')) ||
            viVoices.find(v => v.name.includes('Google'));
          return neural || viVoices[0];
        }
        return null;
      } else {
        const enVoices = this.voices.filter(v => /^en(?:[-_]|$)/i.test(v.lang || ''));
        if (enVoices.length > 0) {
          if (profile.shortName) {
            const matched = enVoices.find(v => v.name.includes(profile.shortName));
            if (matched) return matched;
          }
          if (profile.gender === 'male') {
            const maleNeural = enVoices.find(
              v => v.name.includes('Andrew') || v.name.includes('Brian') || v.name.includes('William') || v.name.includes('Guy') || v.name.includes('David') || /\bmale\b/i.test(v.name)
            );
            if (maleNeural) return maleNeural;
          }
          const neural =
            enVoices.find(v => v.name.includes('Ava') && v.name.includes('Natural')) ||
            enVoices.find(v => v.name.includes('Emma') && v.name.includes('Natural')) ||
            enVoices.find(v => v.name.includes('Aria') && v.name.includes('Natural')) ||
            enVoices.find(v => v.name.includes('Ana') && v.name.includes('Natural')) ||
            enVoices.find(v => v.name.includes('Jenny') || v.name.includes('Natural')) ||
            enVoices.find(v => v.name.includes('Zira') || /\bfemale\b/i.test(v.name)) ||
            enVoices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha'));
          return neural || enVoices[0];
        }
        return null;
      }
    }

    waitForBrowserVoices(timeoutMs = 500) {
      if (!this.synth || this._voicesWaited) return Promise.resolve();
      this._voicesWaited = true;
      const existing = this.synth.getVoices ? this.synth.getVoices() : [];
      if (existing && existing.length > 0) {
        this.voices = existing;
        return Promise.resolve();
      }
      if (typeof this.synth.addEventListener !== 'function') return Promise.resolve();
      return new Promise(resolve => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          try { this.synth.removeEventListener('voiceschanged', finish); } catch (e) {}
          this.voices = this.synth.getVoices ? (this.synth.getVoices() || []) : [];
          resolve();
        };
        const timer = setTimeout(finish, timeoutMs);
        this.synth.addEventListener('voiceschanged', finish, { once: true });
      });
    }

    speakWithBrowserFallback(spokenText, rawSentence, idx, token) {
      if (token !== this.sessionToken || this.isPaused || !this.isSpeaking) return;
      if (!this.synth || !spokenText) {
        this.failPlayback(this.lang === 'vi' ? 'Chưa có giọng đọc. Hãy chạy máy chủ giọng đọc và bấm Phát.' : 'No voice available. Start the voice server, then press Play.');
        return;
      }

      let bestVoice = this.getBestBrowserVoice(this.lang);
      if (!bestVoice && (!this.voices || this.voices.length === 0) && !this._voicesWaited && typeof this.synth.addEventListener === 'function') {
        this.waitForBrowserVoices(500).then(() => {
          if (token === this.sessionToken && this.isSpeaking && !this.isPaused) {
            this.speakWithBrowserFallback(spokenText, rawSentence, idx, token);
          }
        });
        return;
      }
      if (!bestVoice) {
        if (!IS_LOCAL_TTS_HOST) {
          this.playOnlineTtsChunks(spokenText, rawSentence, idx, token);
          return;
        }
        this.failPlayback(this.lang === 'vi' ? 'Chưa có giọng tiếng Việt. Hãy bật máy chủ giọng đọc và bấm Phát.' : 'No English voice available. Start the voice server and press Play.');
        return;
      }

      const style = this.detectSentenceStyle(rawSentence);
      const baseRate = SPEEDS[this.speedIndex];
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.voice = bestVoice;
      this.currentUtterance = utterance;
      this.activeEngine = 'browser';
      this.showPlaybackState();
      this.updateVoiceBadgeUI();
      this.updateEngineStatusUI();
      utterance.lang = this.lang === 'vi' ? 'vi-VN' : 'en-US';

      // Biến thiên cao độ và tốc độ theo từng hồ sơ trong 10 giọng AI
      const voiceOffsetPitch = ((this.selectedVoiceIdx % 5) - 2) * 0.04;
      if (style === 'excited') {
        utterance.rate = baseRate * 1.03;
        utterance.pitch = Math.max(0.8, Math.min(1.25, 1.05 + voiceOffsetPitch));
      } else if (style === 'question') {
        utterance.rate = baseRate * 0.97;
        utterance.pitch = Math.max(0.8, Math.min(1.25, 1.07 + voiceOffsetPitch));
      } else if (style === 'fact') {
        utterance.rate = baseRate * 0.98;
        utterance.pitch = Math.max(0.8, Math.min(1.25, 1.0 + voiceOffsetPitch));
      } else {
        utterance.rate = baseRate;
        utterance.pitch = Math.max(0.8, Math.min(1.25, 1.02 + voiceOffsetPitch));
      }

      utterance.onend = () => {
        if (token !== this.sessionToken) return;
        if (this.isSpeaking && !this.isPaused) {
          this.advanceToNextSentence(idx, token, 180);
        }
      };

      utterance.onerror = event => {
        if (token !== this.sessionToken || !this.isSpeaking || this.isPaused) return;
        if (!IS_LOCAL_TTS_HOST) {
          this.playOnlineTtsChunks(spokenText, rawSentence, idx, token);
          return;
        }
        this.failPlayback(this.lang === 'vi' ? 'Giọng đọc bị gián đoạn. Bấm Phát để thử lại câu này.' : 'Speech was interrupted. Press Play to retry this sentence.');
      };
      try { this.synth.speak(utterance); }
      catch (error) { utterance.onerror(error); }
    }

    splitTextForOnlineTts(text, maxLen = 170) {
      const clean = String(text || '').replace(/\s+/g, ' ').trim();
      if (!clean) return [];
      if (clean.length <= maxLen) return [clean];
      const parts = clean.split(/(?<=[,;:.!?–—])\s+/).filter(Boolean);
      const chunks = [];
      let cur = '';
      const pushLong = piece => {
        const words = piece.split(/\s+/);
        let buf = '';
        for (let w of words) {
          if (w.length > maxLen && buf) { chunks.push(buf); buf = ''; }
          while (w.length > maxLen) {
            const at = /[\uD800-\uDBFF]/.test(w[maxLen - 1]) ? maxLen - 1 : maxLen;
            chunks.push(w.slice(0, at));
            w = w.slice(at);
          }
          if (!buf) {
            buf = w;
          } else if (buf.length + 1 + w.length <= maxLen) {
            buf += ' ' + w;
          } else {
            chunks.push(buf);
            buf = w;
          }
        }
        if (buf) chunks.push(buf);
      };
      for (const part of parts) {
        if (part.length > maxLen) {
          if (cur) { chunks.push(cur); cur = ''; }
          pushLong(part);
        } else if (!cur) {
          cur = part;
        } else if (cur.length + 1 + part.length <= maxLen) {
          cur += ' ' + part;
        } else {
          chunks.push(cur);
          cur = part;
        }
      }
      if (cur) chunks.push(cur);
      return chunks;
    }

    playOnlineTtsChunks(spokenText, rawSentence, idx, token) {
      if (token !== this.sessionToken || this.isPaused || !this.isSpeaking) return;
      if (!this.onlineAudioEl) {
        this.failPlayback(this.lang === 'vi' ? 'Trình duyệt chưa hỗ trợ phát giọng đọc trực tuyến.' : 'Online voice playback is unavailable.');
        return;
      }
      const chunks = this.splitTextForOnlineTts(spokenText, 170);
      if (!chunks.length) {
        this.advanceToNextSentence(idx, token, 100);
        return;
      }
      const tl = this.lang === 'vi' ? 'vi' : 'en';
      const hosts = [
        'https://translate.googleapis.com/translate_tts',
        'https://translate.google.com/translate_tts'
      ];
      this.activeEngine = 'online-tts';
      this.updateVoiceBadgeUI();
      this.updateEngineStatusUI();

      let chunkIdx = 0;
      let hostIdx = 0;
      const playCurrentChunk = () => {
        if (token !== this.sessionToken || this.isPaused || !this.isSpeaking) return;
        if (chunkIdx >= chunks.length) {
          this.advanceToNextSentence(idx, token, /[!?]/.test(rawSentence) ? 200 : 140);
          return;
        }
        const chunk = chunks[chunkIdx];
        const url = `${hosts[hostIdx]}?ie=UTF-8&tl=${tl}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
        let settled = false;
        const onFail = error => {
          if (settled || token !== this.sessionToken || this.isPaused || !this.isSpeaking) return;
          settled = true;
          this.onlineAudioEl.onended = null;
          this.onlineAudioEl.onerror = null;
          if (error?.name === 'NotAllowedError') {
            this.failPlayback(this.lang === 'vi' ? 'Bấm Phát để cho phép phát âm thanh.' : 'Press Play to enable audio.');
            return;
          }
          if (hostIdx + 1 < hosts.length) {
            hostIdx++;
            playCurrentChunk();
            return;
          }
          this.failPlayback(this.lang === 'vi' ? 'Không kết nối được giọng đọc trực tuyến. Bấm Phát để thử lại.' : 'Could not reach online voice. Press Play to retry.');
        };
        this.onlineAudioEl.onended = () => {
          if (settled || token !== this.sessionToken) return;
          settled = true;
          hostIdx = 0;
          chunkIdx++;
          playCurrentChunk();
        };
        this.onlineAudioEl.onplaying = () => {
          if (!settled && token === this.sessionToken && !this.isPaused) this.showPlaybackState();
        };
        this.onlineAudioEl.onerror = onFail;
        this.onlineAudioEl.src = url;
        this.onlineAudioEl.playbackRate = SPEEDS[this.speedIndex];
        try {
          const promise = this.onlineAudioEl.play();
          if (promise?.catch) promise.catch(onFail);
        } catch (err) {
          onFail(err);
        }
      };
      playCurrentChunk();
    }

    failPlayback(message) {
      this.sessionToken++;
      this.cancelCurrentAudio();
      this.isSpeaking = false;
      this.isPaused = false;
      this.setTalkingAnimation(false);
      if (this.engineStatusBadge) {
        this.engineStatusBadge.setAttribute('role', 'status');
        this.engineStatusBadge.textContent = message;
      }
    }

    togglePlayPause() {
      if (!this.isSpeaking) {
        this.neuralRetryAt = 0;
        this.startReadingFrom(this.currentSentenceIdx || 0);
        return;
      }
      if (this.isPaused) {
        this.isPaused = false;
        this.setTalkingAnimation(true);
        if (this.currentSentenceIdx >= (this.sentences[this.lang] || []).length) {
          this.speakSentenceAt(this.currentSentenceIdx, this.sessionToken);
        } else if (this.onlineAudioEl?.src && this.onlineAudioEl.paused && !this.onlineAudioEl.ended && (this.activeEngine === 'online-tts' || (this.activeEngine !== 'neural' && this.onlineAudioEl.currentTime > 0))) {
          const token = this.sessionToken;
          this.onlineAudioEl.playbackRate = SPEEDS[this.speedIndex];
          this.onlineAudioEl.play().catch(() => {
            if (token === this.sessionToken && this.isSpeaking && !this.isPaused) this.startReadingFrom(this.currentSentenceIdx);
          });
        } else if (this.audioEl.src && this.audioEl.paused && !this.audioEl.ended && (this.activeEngine === 'neural' || (this.activeEngine !== 'online-tts' && this.audioEl.currentTime > 0))) {
          const token = this.sessionToken;
          this.audioEl.playbackRate = SPEEDS[this.speedIndex];
          this.audioEl.play().catch(() => {
            if (token === this.sessionToken && this.isSpeaking && !this.isPaused) this.startReadingFrom(this.currentSentenceIdx);
          });
        } else if (this.synth?.paused && this.currentUtterance) {
          this.synth.resume();
        } else {
          this.startReadingFrom(this.currentSentenceIdx);
        }
      } else {
        this.isPaused = true;
        if (this.pauseTimeout) clearTimeout(this.pauseTimeout);
        this.pauseTimeout = null;
        if (this.onlineAudioEl && !this.onlineAudioEl.paused) this.onlineAudioEl.pause();
        if (!this.audioEl.paused) this.audioEl.pause();
        if (this.synth?.speaking) this.synth.pause();
        this.setTalkingAnimation(false);
      }
    }

    replay() {
      this.neuralRetryAt = 0;
      this.startReadingFrom(0);
    }

    stop() {
      this.sessionToken++;
      this.cancelCurrentAudio();
      this.isSpeaking = false;
      this.isPaused = false;
      this.currentSentenceIdx = 0;
      this.setTalkingAnimation(false);
      this.renderSubtitles(-1);
    }

    cycleSpeed() {
      this.speedIndex = (this.speedIndex + 1) % SPEEDS.length;
      const rate = SPEEDS[this.speedIndex];
      if (this.btnSpeed) {
        this.btnSpeed.textContent = `${String(rate)}x`;
      }
      if (this.isSpeaking && !this.isPaused) {
        if (this.activeEngine === 'online-tts' && this.onlineAudioEl && this.onlineAudioEl.src && !this.onlineAudioEl.ended) {
          this.onlineAudioEl.playbackRate = rate;
        } else if (this.activeEngine === 'neural' && this.audioEl && this.audioEl.src && !this.audioEl.ended) {
          this.audioEl.playbackRate = rate;
        } else {
          this.startReadingFrom(this.currentSentenceIdx);
        }
      }
    }

    toggleAutoNarrate() {
      this.autoNarrate = !this.autoNarrate;
      if (this.btnAuto) {
        this.btnAuto.classList.toggle('active', this.autoNarrate);
      }
    }

    toggleMinimize() {
      if (!this.contentBoxEl) return;
      const minimized = this.contentBoxEl.classList.toggle('minimized');
      if (this.btnMinimize) {
        this.btnMinimize.textContent = minimized ? '+' : '−';
      }
    }

    /**
     * Khi người dùng bấm nút Đổi Ngôn Ngữ (VI ⇄ EN) bất cứ lúc nào:
     * Đổi phụ đề ngay lập tức và nếu đang đọc thì chuyển sang đọc tiếp bằng ngôn ngữ mới!
     */
    setLanguage(newLang) {
      if (newLang !== 'vi' && newLang !== 'en') return;
      const prevLang = this.lang;
      this.lang = newLang;
      this.updateVoiceBadgeUI();
      this.updateEngineStatusUI();
      this.renderVoicePickerGrid();

      if (prevLang !== newLang) {
        if (this.isSpeaking && !this.isPaused) {
          const ratio =
            this.sentences[prevLang] && this.sentences[prevLang].length > 0
              ? this.currentSentenceIdx / this.sentences[prevLang].length
              : 0;
          const targetList = this.sentences[newLang] || [];
          const mappedIdx = Math.min(
            Math.floor(ratio * targetList.length),
            Math.max(0, targetList.length - 1)
          );
          this.startReadingFrom(mappedIdx);
        } else {
          const wasPaused = this.isPaused;
          const ratio = this.currentSentenceIdx / Math.max(1, (this.sentences[prevLang] || []).length);
          this.sessionToken++;
          this.cancelCurrentAudio();
          this.currentSentenceIdx = Math.min(Math.floor(ratio * (this.sentences[newLang] || []).length), Math.max(0, (this.sentences[newLang] || []).length - 1));
          this.isPaused = wasPaused;
          this.showPlaybackState();
          this.renderSubtitles(-1);
        }
      }
    }

    /**
     * Đọc câu chuyện khám phá của một quốc gia (thuần nội dung tự nhiên, truyền cảm)
     */
    speakCountryStory(country, forceSpeak = true) {
      if (!country) return;
      const rawGreeting = country.language?.greeting || '';
      const rawGreetingEn = country.language?.greetingEn || '';
      const cleanGreeting = (text, lang) => {
        let g = window.SpeechText.applyOverrides(text, lang);
        // Loại bỏ chú giải phụ trong ngoặc đơn (ví dụ "(Hello!)" hoặc "(Xin chào!...)")
        g = g.replace(/\s*\([^()]*\)/g, '').trim();
        return g.replace(/[!.?\s]+$/, '');
      };
      const viGreeting = cleanGreeting(rawGreeting, 'vi');
      const rawEnGreeting = rawGreetingEn
        ? rawGreetingEn.trim().replace(/[!.?\s]+$/, '')
        : cleanGreeting(rawGreeting, 'en');
      const enGreeting = /[\u1ea0-\u1ef9]/i.test(rawEnGreeting.normalize("NFC")) || /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(rawEnGreeting)
        ? 'Hello'
        : rawEnGreeting;

      const viName = country.name?.vi || '';
      const enName = country.name?.en || '';
      const viContinent = country.continent?.vi || '';
      const enContinent = country.continent?.en || '';
      const viCapital = country.capital?.vi || '';
      const enCapital = country.capital?.en || '';
      const noCapVi = !viCapital || /^(?:không có thủ đô|none)/i.test(viCapital);
      const noCapEn = !enCapital || /^(?:none|no capital)/i.test(enCapital);

      const viCapPart = noCapVi ? '' : `, với thủ đô là ${viCapital}`;
      const enCapPart = noCapEn ? '' : `, where the capital city is ${enCapital}`;

      const viIntro = `${viGreeting ? viGreeting + '! ' : ''}Chào mừng các em đến với đất nước ${viName}, nằm tại ${viContinent}${viCapPart}. `;
      const enIntro = `${enGreeting ? enGreeting + '! ' : ''}Welcome to ${enName} in ${enContinent}${enCapPart}. `;

      const payload = {
        vi: viIntro + (country.story?.vi || '') + ' ' + (country.funFact?.vi ? country.funFact.vi : ''),
        en: enIntro + (country.story?.en || '') + ' ' + (country.funFact?.en ? country.funFact.en : '')
      };

      this.speakBilingual(payload, { startIndex: 0, forceSpeak, sourceButton: 'btn-narrate-country-story' });
    }

    /**
     * Đọc toàn bộ thông tin của một quốc gia bằng văn phong thuyết minh mượt mà, tự nhiên
     */
    speakCountryProfile(country) {
      if (!country) return;
      const ensurePeriod = text => {
        const s = (text || '').trim().replace(/\.{2,}$/, '.');
        if (!s) return '';
        return /[.!?…]$/.test(s) ? s : `${s}.`;
      };
      const s = country.symbols || {};
      const viName = country.name?.vi || '';
      const enName = country.name?.en || '';
      const viOfficial = country.officialName?.vi || viName;
      const enOfficial = country.officialName?.en || enName;
      const viContinent = country.continent?.vi || '';
      const enContinent = country.continent?.en || '';
      const viCapital = (country.capital?.vi || '').trim();
      const enCapital = (country.capital?.en || '').trim();
      const noCapVi = !viCapital || /^(?:không có thủ đô|none)/i.test(viCapital);
      const noCapEn = !enCapital || /^(?:none|no capital)/i.test(enCapital);

      const areaVi = (country.area?.vi || '').trim();
      const areaEn = (country.area?.en || '').trim();
      const popVi = (country.population?.vi || '').trim().toLowerCase();
      const popEn = (country.population?.en || '').trim().toLowerCase();
      const ethVi = ensurePeriod(country.ethnicity?.vi || '');
      const ethEn = ensurePeriod(country.ethnicity?.en || '');
      const langVi = (country.language?.vi || '').trim();
      const langEn = (country.language?.en || '').trim();
      const curVi = (country.economy?.currency?.vi || '').trim();
      const curEn = (country.economy?.currency?.en || '').trim();
      const econVi = ensurePeriod(country.economy?.vi || '');
      const econEn = ensurePeriod(country.economy?.en || '');

      const animalVi = (s.animal?.vi || '').trim();
      const plantVi = (s.plant?.vi || '').trim();
      const landmarkVi = (s.landmark?.vi || '').trim();
      const foodVi = (s.food?.vi || '').trim();
      const foodViPhrase = /^món\s+/i.test(foodVi) ? foodVi : `món ${foodVi}`;
      const animalViPhrase = /^loài\s+/i.test(animalVi) ? animalVi : `loài ${animalVi}`;
      const areaViPhrase = /^khoảng\s+/i.test(areaVi) ? `Lãnh thổ rộng ${areaVi}` : `Lãnh thổ rộng khoảng ${areaVi}`;

      const animalEn = (s.animal?.en || '').trim();
      const plantEn = (s.plant?.en || '').trim();
      const landmarkEn = (s.landmark?.en || '').trim();
      const foodEn = (s.food?.en || '').trim();
      const foodEnPhrase = /^(?:traditional|delicious)\s+/i.test(foodEn) ? foodEn : `delicious ${foodEn}`;

      const langSentenceEn = /\bis the official language\b|\bare the official languages\b/i.test(langEn)
        ? `${ensurePeriod(langEn)} The local currency is ${curEn}. ${econEn}`
        : `People primarily speak ${langEn} and use the ${curEn}. ${econEn}`;

      const vi = [
        `Cùng khám phá đất nước ${viName}, tên chính thức là ${viOfficial}.`,
        noCapVi
          ? `Vùng lãnh thổ này nằm ở ${viContinent} và không có thủ đô riêng.`
          : `Đất nước này nằm ở ${viContinent}, có thủ đô là ${viCapital}.`,
        `${areaViPhrase}, với quy mô dân số ${popVi}.`,
        ethVi,
        `Người dân nơi đây giao tiếp chính bằng ${langVi}, sử dụng đồng tiền ${curVi}. ${econVi}`,
        `Những biểu tượng đáng tự hào của ${viName} gồm có ${animalViPhrase}, ${plantVi}, danh thắng ${landmarkVi}, và ${foodViPhrase}.`,
        country.funFact?.vi || ''
      ].filter(Boolean).join(' ');

      const en = [
        `Let's explore ${enName}, officially known as the ${enOfficial}.`,
        noCapEn
          ? `Located in ${enContinent}, this territory has no capital city.`
          : `Located in ${enContinent}, its capital city is ${enCapital}.`,
        `The country covers ${areaEn}, with a population of ${popEn}.`,
        ethEn,
        langSentenceEn,
        `Proud national symbols of ${enName} include the ${animalEn}, ${plantEn}, the famous landmark ${landmarkEn}, and ${foodEnPhrase}.`,
        country.funFact?.en || ''
      ].filter(Boolean).join(' ');

      this.speakBilingual({ vi, en }, { startIndex: 0, forceSpeak: true, sourceButton: 'btn-narrate-all-facts' });
    }
  }

  window.VoiceNarrator = new VoiceNarratorController();
})();
