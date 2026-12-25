/**
 * ============================================================================
 * CARTOON ILLUSTRATION STUDIO MODULE (js/nano-banana-cartoon.js)
 * Hiển thị Tranh Minh Họa Hoạt Hình (1280x740) & Mô tả chi tiết song ngữ
 * khi học sinh bấm vào bất kỳ thẻ thông tin nào của Quốc gia.
 * ============================================================================
 */

(function () {
  'use strict';

  const CARD_ORDER = [
    'animal',
    'plant',
    'landmark',
    'food',
    'capital',
    'language',
    'area',
    'population',
    'ethnicity',
    'economy',
    'funFact',
    'story'
  ];

  const CARD_META = {
    animal:     { icon: '🐾', vi: 'Động vật biểu tượng',   en: 'National Wildlife',     palette: ['#0F4C81', '#06D6A0', '#FFD166', '#FF9F1C'] },
    plant:      { icon: '🌸', vi: 'Thực vật biểu tượng',   en: 'National Flora',        palette: ['#134E4A', '#10B981', '#F472B6', '#FDE047'] },
    landmark:   { icon: '🏞️', vi: 'Danh lam thắng cảnh',   en: 'Famous Landmark',       palette: ['#1E3A8A', '#38BDF8', '#F59E0B', '#FDE68A'] },
    food:       { icon: '🍜', vi: 'Ẩm thực đặc trưng',     en: 'Traditional Cuisine',   palette: ['#7C2D12', '#FB7185', '#FBBF24', '#FEF08A'] },
    capital:    { icon: '🏛️', vi: 'Thủ đô & Châu lục',     en: 'Capital & Continent',   palette: ['#1E1B4B', '#4361EE', '#4CC9F0', '#FFD166'] },
    language:   { icon: '🗣️', vi: 'Ngôn ngữ & Lời chào',   en: 'Language & Greeting',   palette: ['#3B0764', '#9B5DE5', '#F15BB5', '#FEE440'] },
    area:       { icon: '📐', vi: 'Diện tích lãnh thổ',    en: 'Land Area & Scale',     palette: ['#064E3B', '#059669', '#34D399', '#A7F3D0'] },
    population: { icon: '👨‍👩‍👧‍👦', vi: 'Dân số & Cộng đồng', en: 'Population & Community', palette: ['#1E3A8A', '#F97316', '#FACC15', '#FEF08A'] },
    ethnicity:  { icon: '🤝', vi: 'Chủng tộc & Dân tộc',   en: 'Ethnicity & Culture',   palette: ['#4C1D95', '#EC4899', '#F59E0B', '#FDE68A'] },
    economy:    { icon: '💎', vi: 'Kinh tế & Tiền tệ',     en: 'Economy & Currency',    palette: ['#0F172A', '#3B82F6', '#F59E0B', '#FDE047'] },
    funFact:    { icon: '💡', vi: 'Sự thật thú vị',        en: 'Amazing Fun Fact',      palette: ['#311042', '#A855F7', '#F43F5E', '#FFD166'] },
    story:      { icon: '🧚', vi: 'Câu chuyện khám phá',   en: 'Discovery Story',       palette: ['#0B2545', '#134074', '#4CC9F0', '#FFD166'] }
  };

  const FLAG_SVG = {
    vn: '<svg class="inline-flag-svg" viewBox="0 0 30 20" width="18" height="12" aria-hidden="true" style="display:inline-block;vertical-align:-2px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,0.25)"><rect width="30" height="20" fill="#DA251D"/><polygon points="15,4 16.76,9.41 22.45,9.41 17.85,12.75 19.61,18.16 15,14.82 10.39,18.16 12.15,12.75 7.55,9.41 13.24,9.41" fill="#FFFF00"/></svg>',
    gb: '<svg class="inline-flag-svg" viewBox="0 0 30 20" width="18" height="12" aria-hidden="true" style="display:inline-block;vertical-align:-2px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,0.25)"><rect width="30" height="20" fill="#012169"/><path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" stroke-width="4"/><path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" stroke-width="2"/><path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" stroke-width="6"/><path d="M15,0 V20 M0,10 H30" stroke="#C8102E" stroke-width="3.6"/></svg>'
  };

  function cleanUiText(value) {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (window.SpeechText && typeof window.SpeechText.stripMeta === 'function') {
      return window.SpeechText.stripMeta(str);
    }
    return str.replace(/\b(?:Nano\s*Banana(?:\s*AI)?|Pixar|Ghibli|Midjourney|DALL[-·]?E)\b/gi, '').replace(/\s+/g, ' ').trim();
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  class NanoBananaCartoonStudio {
    constructor() {
      this.lang = 'vi';
      this.currentCountry = null;
      this.currentCardKey = 'animal';
      this.showRawGroupArtOnly = true;
      this.isFullscreenArt = false;
      this.isDetailExpanded = false;
      this.flagImgCache = new Map();
      this.groupImgCache = new Map();
      this.cardImgCache = new Map();

      this.initDOM();
    }

    initDOM() {
      this.modalEl = document.getElementById('nano-banana-modal');
      this.backdropEl = document.getElementById('nano-modal-backdrop');
      this.btnClose = document.getElementById('btn-close-nano-modal');
      this.btnToggleArt = document.getElementById('btn-nano-toggle-art');
      this.artModeLabelEl = document.getElementById('nano-art-mode-label');
      this.btnLangSwitch = document.getElementById('btn-nano-lang-switch');
      this.langBtnTextEl = document.getElementById('nano-lang-btn-text');
      this.btnPrevCard = document.getElementById('btn-nano-prev-card');
      this.btnNextCard = document.getElementById('btn-nano-next-card');
      this.btnSpeakDesc = document.getElementById('btn-nano-speak-desc');

      this.categoryPillEl = document.getElementById('nano-modal-category-pill');
      this.canvasEl = document.getElementById('nano-cartoon-canvas');
      this.rawGroupImgEl = document.getElementById('nano-raw-group-img');

      this.titlePriEl = document.getElementById('nano-card-title-primary');
      this.titleSecEl = document.getElementById('nano-card-title-secondary');
      this.factPriEl = document.getElementById('nano-card-fact-primary');
      this.factSecEl = document.getElementById('nano-card-fact-secondary');
      this.sceneDescPriEl = document.getElementById('nano-scene-desc-primary');
      this.sceneDescSecEl = document.getElementById('nano-scene-desc-secondary');
      this.cardsStripEl = document.getElementById('nano-cards-strip');
      this.factBoxEl = this.factPriEl?.parentElement || document.querySelector?.('.nano-card-fact-box') || null;
      this.sceneDescBoxEl = this.sceneDescPriEl?.parentElement || document.querySelector?.('.nano-detailed-scene-box') || null;
      this.btnToggleDetail = null;

      if (this.btnSpeakDesc) {
        this.btnSpeakDesc.classList?.add('btn-listen-full');
      }
      if (this.factPriEl) {
        this.factPriEl.classList?.add('kptg-summary');
      }
      if (this.rawGroupImgEl && this.rawGroupImgEl.style) {
        this.rawGroupImgEl.style.objectFit = 'contain';
      }
      this.ensureDetailToggleButton();

      if (this.btnClose) {
        this.btnClose.addEventListener('click', () => this.closeModal());
      }
      if (this.backdropEl) {
        this.backdropEl.addEventListener('click', () => this.closeModal());
      }
      if (this.btnToggleArt) {
        this.btnToggleArt.addEventListener('click', () => {
          this.isFullscreenArt = !this.isFullscreenArt;
          this.updateArtViewMode();
        });
      }
      if (this.rawGroupImgEl) {
        this.rawGroupImgEl.addEventListener('click', () => {
          this.isFullscreenArt = !this.isFullscreenArt;
          this.updateArtViewMode();
        });
      }
      if (this.btnLangSwitch) {
        this.btnLangSwitch.addEventListener('click', () => {
          const nextLang = this.lang === 'vi' ? 'en' : 'vi';
          if (window.GlobeApp) {
            window.GlobeApp.setLanguage(nextLang);
          } else {
            this.setLanguage(nextLang);
            window.VoiceNarrator?.setLanguage(nextLang);
          }
        });
      }
      if (this.btnPrevCard) {
        this.btnPrevCard.addEventListener('click', () => this.stepCard(-1));
      }
      if (this.btnNextCard) {
        this.btnNextCard.addEventListener('click', () => this.stepCard(1));
      }
      if (this.btnSpeakDesc) {
        this.btnSpeakDesc.addEventListener('click', () => this.speakCurrentCartoon());
      }
      if (!this._keyboardBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        this._keyboardBound = true;
        window.addEventListener('keydown', e => {
          if (!this.isOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
          const tag = document.activeElement ? document.activeElement.tagName : '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            this.stepCard(-1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            this.stepCard(1);
          }
        });
      }
      this.updateLangButtonMarkup();
    }

    updateLangButtonMarkup() {
      if (!this.langBtnTextEl) return;
      const isVi = this.lang === 'vi';
      this.langBtnTextEl.innerHTML =
        `${FLAG_SVG.vn} <span style="opacity:${isVi ? '1' : '0.72'}">Tiếng Việt</span> ⇄ ${FLAG_SVG.gb} <span style="opacity:${isVi ? '0.72' : '1'}">English</span>`;
    }

    isOpen() {
      return Boolean(this.modalEl && !this.modalEl.classList.contains('hidden'));
    }

    closeModal() {
      this.stopNarration();
      if (this.modalEl) {
        this.modalEl.classList.add('hidden');
      }
    }

    setLanguage(newLang) {
      this.lang = newLang;
      this.updateLangButtonMarkup();
      if (this.isOpen() && this.currentCountry) {
        this.renderActiveCardModal(false);
      }
    }

    ensureDetailToggleButton() {
      if (this.btnToggleDetail) return this.btnToggleDetail;
      const existing = document.getElementById?.('btn-nano-toggle-detail');
      if (existing && typeof existing.addEventListener === 'function') {
        this.btnToggleDetail = existing;
      } else if (typeof document.createElement === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btn-nano-toggle-detail';
        btn.className = 'kptg-toggle-detail';
        btn.setAttribute?.('aria-expanded', 'false');
        const host = this.factBoxEl || this.factPriEl?.parentElement || null;
        if (host && typeof host.appendChild === 'function') {
          host.appendChild(btn);
        }
        this.btnToggleDetail = btn;
      }
      if (this.btnToggleDetail && !this._detailToggleBound && typeof this.btnToggleDetail.addEventListener === 'function') {
        this._detailToggleBound = true;
        this.btnToggleDetail.addEventListener('click', () => {
          this.isDetailExpanded = !this.isDetailExpanded;
          this.applyDetailState();
        });
      }
      return this.btnToggleDetail;
    }

    applyDetailState() {
      const expanded = Boolean(this.isDetailExpanded);
      const isVi = this.lang === 'vi';
      if (this.factPriEl?.classList) {
        this.factPriEl.classList.add('kptg-summary');
        this.factPriEl.classList.toggle('expanded', expanded);
      }
      if (this.titleSecEl?.classList) {
        this.titleSecEl.classList.toggle('hidden', !expanded);
      }
      if (this.factSecEl?.classList) {
        this.factSecEl.classList.toggle('hidden', !expanded);
      }
      if (this.factBoxEl?.querySelector) {
        const lbl = this.factBoxEl.querySelector('.nano-box-label');
        if (lbl?.classList) lbl.classList.toggle('hidden', !expanded);
      }
      if (this.sceneDescBoxEl?.classList) {
        this.sceneDescBoxEl.classList.toggle('hidden', !expanded);
      } else {
        if (this.sceneDescPriEl?.classList) this.sceneDescPriEl.classList.toggle('hidden', !expanded);
        if (this.sceneDescSecEl?.classList) this.sceneDescSecEl.classList.toggle('hidden', !expanded);
      }
      const btn = this.ensureDetailToggleButton();
      if (btn) {
        btn.setAttribute?.('aria-expanded', expanded ? 'true' : 'false');
        btn.textContent = isVi
          ? (expanded ? 'Thu gọn ▴' : 'Xem chi tiết ▾')
          : (expanded ? 'Less ▴' : 'More ▾');
      }
      if (this.btnSpeakDesc) {
        this.btnSpeakDesc.classList?.add('btn-listen-full');
        this.btnSpeakDesc.textContent = isVi ? '🔊 Nghe Full' : '🔊 Listen Full';
        this.btnSpeakDesc.setAttribute?.('title', isVi ? 'Nghe toàn bộ lời thoại & mô tả đầy đủ' : 'Listen to full narration and description');
      }
    }

    stepCard(delta) {
      if (!this.currentCountry) return;
      const idx = CARD_ORDER.indexOf(this.currentCardKey);
      const nextIdx = (idx + delta + CARD_ORDER.length) % CARD_ORDER.length;
      this.currentCardKey = CARD_ORDER[nextIdx];
      this.isDetailExpanded = false;
      this.renderActiveCardModal(true);
    }

    /**
     * Lấy đường dẫn ảnh riêng biệt của từng thẻ thông tin (100% Tranh Minh Họa Hoạt Hình Full-Bleed, không dùng SVG Icon)
     */
    getCardImagePaths(country, cardKey) {
      const cid = country ? country.id : 'VNM';
      const key = cardKey || 'animal';
      const dbEntry = window.CARTOON_CARDS_DB ? window.CARTOON_CARDS_DB[cid] : null;
      const dbCard = dbEntry?.cards?.[key] || dbEntry?.[key] || null;
      const groupPath = this.getGroupImagePath(country);
      const defaultPng = `assets/cards/${cid}/${key}.webp`;
      const pngPath =
        dbCard?.cardImagePng && !String(dbCard.cardImagePng).endsWith('.svg')
          ? dbCard.cardImagePng
          : defaultPng;
      const primaryPath =
        dbCard?.cardImage && !String(dbCard.cardImage).endsWith('.svg')
          ? dbCard.cardImage
          : pngPath;
      return {
        primaryPath,
        pngPath,
        svgPath: groupPath,
        groupPath
      };
    }

    /**
     * Tính nhóm ảnh bộ sưu tập (group_01.png -> group_20.png) tương ứng với quốc gia
     */
    getGroupImagePath(country) {
      if (!country) return 'assets/cards/VNM/story.webp';
      const dbEntry = window.CARTOON_CARDS_DB ? window.CARTOON_CARDS_DB[country.id] : null;
      if (dbEntry && dbEntry.groupImage && !String(dbEntry.groupImage).includes('nano_banana')) {
        return dbEntry.groupImage;
      }
      return `assets/cards/${country.id}/story.webp`;
    }

    /**
     * Trích xuất hoặc tổng hợp dữ liệu mô tả chi tiết bức tranh hoạt hình cho từng thẻ
     */
    getCartoonCardData(country, cardKey) {
      const meta = CARD_META[cardKey] || CARD_META.animal;
      const rawCountryCards = window.CARTOON_CARDS_DB ? window.CARTOON_CARDS_DB[country.id] : null;
      const dbCard =
        rawCountryCards?.cards?.[cardKey] ||
        rawCountryCards?.[cardKey] ||
        null;

      const s = country.symbols || {};

      // Xác định thông tin cốt lõi của thẻ từ hồ sơ quốc gia
      let coreFact = { vi: '', en: '' };
      let defaultTitle = { vi: '', en: '' };
      let defaultEmojis = '🌟🌍✨';
      let fallbackCharAction = { vi: '', en: '' };
      let fallbackSpeech = { vi: '', en: '' };
      let fallbackDetailed = { vi: '', en: '' };

      if (cardKey === 'animal') {
        coreFact = { vi: s.animal?.vi || '', en: s.animal?.en || '' };
        defaultTitle = {
          vi: `${s.animal?.emoji || '🐾'} Động vật biểu tượng: ${s.animal?.vi || ''}`,
          en: `${s.animal?.emoji || '🐾'} National Wildlife: ${s.animal?.en || ''}`
        };
        defaultEmojis = `${s.animal?.emoji || '🐾'}🌿🌞`;
        fallbackCharAction = {
          vi: `Bạn nhỏ ${country.name.vi} cùng Bé Sao vẫy tay chào chú ${s.animal?.vi} đáng yêu giữa khu rừng thiên nhiên rực rỡ.`,
          en: `A young friend from ${country.name.en} and Captain Star wave to the adorable ${s.animal?.en} in its natural habitat.`
        };
        const greetingEn = country.language?.greetingEn || country.language?.greeting || 'Hello!';
        fallbackSpeech = {
          vi: `${country.language?.greeting || 'Xin chào!'} Tớ là ${s.animal?.vi}, người bạn thiên nhiên đáng tự hào của ${country.name.vi}!`,
          en: `${greetingEn} I am the ${s.animal?.en}, the proud wildlife symbol of ${country.name.en}!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình tái hiện khung cảnh thiên nhiên tươi đẹp của đất nước ${country.name.vi} tại ${country.continent.vi}. Ở chính giữa khung hình là hình ảnh chú ${s.animal?.vi} (${s.animal?.emoji}) được vẽ theo phong cách hoạt hình 3D bầu bĩnh, đôi mắt long lanh thân thiện đang vui đùa cùng Bé Sao Khám Phá. Xung quanh là thảm thực vật bản địa xanh mát, bầu trời trong xanh và lá quốc kỳ ${country.name.vi} tung bay rực rỡ.`,
          en: `This cartoon illustration depicts the vibrant natural landscape of ${country.name.en} in ${country.continent.en}. At the center of the scene, an adorable 3D-styled ${s.animal?.en} (${s.animal?.emoji}) with bright friendly eyes plays happily alongside Captain Star. Surrounded by lush native flora, sunny skies, and the waving flag of ${country.name.en}, the scene celebrates the country's precious biodiversity.`
        };
      } else if (cardKey === 'plant') {
        coreFact = { vi: s.plant?.vi || '', en: s.plant?.en || '' };
        defaultTitle = {
          vi: `${s.plant?.emoji || '🌸'} Thực vật biểu tượng: ${s.plant?.vi || ''}`,
          en: `${s.plant?.emoji || '🌸'} National Flora: ${s.plant?.en || ''}`
        };
        defaultEmojis = `${s.plant?.emoji || '🌸'}🦋🌈`;
        fallbackCharAction = {
          vi: `Các bạn nhỏ cầm kính lúp ngắm nhìn những đóa ${s.plant?.vi} khoe sắc dưới ánh nắng ban mai ấm áp.`,
          en: `Little explorers admire blooming ${s.plant?.en} glowing under the warm morning sun.`
        };
        fallbackSpeech = {
          vi: `Hương sắc của ${s.plant?.vi} làm cho mùa xuân ở ${country.name.vi} thêm rực rỡ đấy các bạn ơi!`,
          en: `The blooming ${s.plant?.en} makes nature in ${country.name.en} so colorful and fragrant!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình mở ra một khu vườn sinh thái ngập tràn ánh nắng tại ${country.name.vi}, nơi loài ${s.plant?.vi} (${s.plant?.emoji}) đang nở rộ khoe sắc thắm. Những giọt sương sớm lấp lánh trên cánh hoa, đàn bướm nhiều màu bay lượn xung quanh, và Bé Sao đang cùng các bạn học sinh tiểu học tìm hiểu ý nghĩa văn hóa cao đẹp của loài cây biểu tượng này.`,
          en: `The cartoon artwork showcases a sunlit botanical garden in ${country.name.en} where ${s.plant?.en} (${s.plant?.emoji}) blooms in full glory. Sparkling morning dewdrops rest on the petals while colorful butterflies flutter nearby as Captain Star and elementary students learn about this cherished national plant.`
        };
      } else if (cardKey === 'landmark') {
        coreFact = { vi: s.landmark?.vi || '', en: s.landmark?.en || '' };
        defaultTitle = {
          vi: `${s.landmark?.emoji || '🏞️'} Danh thắng: ${s.landmark?.vi || ''}`,
          en: `${s.landmark?.emoji || '🏞️'} Famous Landmark: ${s.landmark?.en || ''}`
        };
        defaultEmojis = `${s.landmark?.emoji || '🏞️'}📸✈️`;
        fallbackCharAction = {
          vi: `Bé Sao và các nhà thám hiểm nhí chụp ảnh kỷ niệm trước kỳ quan ${s.landmark?.vi} nổi tiếng.`,
          en: `Captain Star and young travelers take souvenir photos in front of the iconic ${s.landmark?.en}.`
        };
        fallbackSpeech = {
          vi: `Chào mừng các bạn tới tham quan ${s.landmark?.vi} — niềm tự hào của đất nước ${country.name.vi}!`,
          en: `Welcome to ${s.landmark?.en} — the breathtaking landmark of ${country.name.en}!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình góc rộng khắc họa công trình và thắng cảnh ${s.landmark?.vi} (${s.landmark?.emoji}) dưới bầu trời rực rỡ sắc màu của ${country.name.vi}. Từng đường nét kiến trúc và cảnh quan thiên nhiên được vẽ sống động, tươi sáng với những đám mây bồng bềnh và khinh khí cầu chở các bạn nhỏ bay lượn ngắm nhìn toàn cảnh từ trên cao.`,
          en: `This wide-angle cartoon scene illustrates the famous landmark ${s.landmark?.en} (${s.landmark?.emoji}) beneath a radiant sky in ${country.name.en}. Every architectural and natural detail is rendered in bright, kid-friendly colors while a cheerful hot-air balloon carries young explorers overhead.`
        };
      } else if (cardKey === 'food') {
        coreFact = { vi: s.food?.vi || '', en: s.food?.en || '' };
        defaultTitle = {
          vi: `${s.food?.emoji || '🍜'} Ẩm thực: ${s.food?.vi || ''}`,
          en: `${s.food?.emoji || '🍜'} Traditional Cuisine: ${s.food?.en || ''}`
        };
        defaultEmojis = `${s.food?.emoji || '🍜'}👨‍🍳😋`;
        fallbackCharAction = {
          vi: `Đầu bếp nhí vui vẻ giới thiệu bàn tiệc truyền thống thơm lừng với món ${s.food?.vi} đặc trưng.`,
          en: `A cheerful junior chef presents a warm, fragrant table featuring traditional ${s.food?.en}.`
        };
        fallbackSpeech = {
          vi: `Mời các bạn thưởng thức món ${s.food?.vi} thơm ngon nức tiếng của ${country.name.vi} nhé!`,
          en: `Come taste delicious ${s.food?.en}, the beloved culinary specialty of ${country.name.en}!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình ấm cúng đưa các em vào gian bếp lễ hội truyền thống của ${country.name.vi}. Trên chiếc bàn gỗ xinh xắn là món ${s.food?.vi} (${s.food?.emoji}) nóng hổi, bốc khói thơm lừng được trang trí đẹp mắt từ những nguyên liệu tươi ngon bản địa. Các bạn nhỏ quây quần bên nhau với nụ cười rạng rỡ, thể hiện nét văn hóa ẩm thực gắn kết gia đình.`,
          en: `This cozy cartoon illustration takes young viewers to a festive food street in ${country.name.en}. Center stage on a decorated table is a steaming, colorful serving of ${s.food?.en} (${s.food?.emoji}) made from fresh local ingredients, surrounded by smiling children sharing the joy of traditional cuisine.`
        };
      } else if (cardKey === 'capital') {
        coreFact = {
          vi: `Thủ đô: ${country.capital.vi} • Châu lục: ${country.continent.vi}`,
          en: `Capital: ${country.capital.en} • Continent: ${country.continent.en}`
        };
        defaultTitle = {
          vi: `🏛️ Thủ đô ${country.capital.vi} (${country.name.vi})`,
          en: `🏛️ Capital City: ${country.capital.en} (${country.name.en})`
        };
        defaultEmojis = '🏛️🗺️🌟';
        fallbackCharAction = {
          vi: `Bé Sao đứng tại quảng trường trung tâm thủ đô ${country.capital.vi}, chỉ tay lên bản đồ ${country.continent.vi}.`,
          en: `Captain Star stands in the grand square of ${country.capital.en}, pointing to ${country.continent.en} on the map.`
        };
        fallbackSpeech = {
          vi: `Đây là thủ đô ${country.capital.vi} — trái tim sôi động của ${country.name.vi} tại ${country.continent.vi}!`,
          en: `Welcome to ${country.capital.en} — the vibrant capital heart of ${country.name.en} in ${country.continent.en}!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình toàn cảnh mô tả thủ đô ${country.capital.vi} của đất nước ${country.name.vi}. Phía trước là quảng trường rợp bóng cây xanh và hoa tươi, nơi quốc kỳ ${country.name.vi} tung bay kiêu hãnh. Phía sau là sự giao hòa giữa những công trình lịch sử và nhịp sống hiện đại, thanh bình tại khu vực ${country.continent.vi}.`,
          en: `A panoramic cartoon illustration of ${country.capital.en}, the capital city of ${country.name.en}. In the foreground, a tree-lined plaza blooms with flowers where the national flag waves proudly, blending historic heritage with peaceful modern life in ${country.continent.en}.`
        };
      } else if (cardKey === 'language') {
        const greetingEnLang = country.language?.greetingEn || country.language?.greeting || 'Hello!';
        coreFact = {
          vi: `Ngôn ngữ: ${country.language.vi} • Lời chào: "${country.language.greeting}"`,
          en: `Language: ${country.language.en} • Greeting: "${greetingEnLang}"`
        };
        defaultTitle = {
          vi: `🗣️ Ngôn ngữ & Lời chào: ${country.language.greeting}`,
          en: `🗣️ Language & Greeting: ${greetingEnLang}`
        };
        defaultEmojis = '🗣️👋💬';
        fallbackCharAction = {
          vi: `Các bạn học sinh tiểu học ${country.name.vi} mặc trang phục truyền thống tươi cười vẫy tay nói "${country.language.greeting}".`,
          en: `Elementary students in ${country.name.en} wearing traditional attire wave and say "${greetingEnLang}".`
        };
        fallbackSpeech = {
          vi: `${country.language.greeting} Chúng mình nói ${country.language.vi} và rất vui được kết bạn với các em!`,
          en: `${greetingEnLang} We speak ${country.language.en} and are so happy to be your friends!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình rộn ràng tiếng cười tại một sân trường tiểu học ở ${country.name.vi}. Các bạn nhỏ địa phương đang dạy Bé Sao cách phát âm câu chào thân thiện "${country.language.greeting}" bằng ${country.language.vi}. Những bong bóng chữ nhiều màu sắc bay lên giữa khung cảnh đoàn kết, thân ái của trẻ em khắp năm châu.`,
          en: `A cheerful cartoon scene set in a sunny schoolyard in ${country.name.en}. Local children happily teach Captain Star how to say the friendly greeting "${greetingEnLang}" in ${country.language.en}, with colorful speech bubbles floating in the air.`
        };
      } else if (cardKey === 'area') {
        coreFact = { vi: country.area.vi, en: country.area.en };
        defaultTitle = {
          vi: `📐 Diện tích lãnh thổ ${country.name.vi}`,
          en: `📐 Land Area of ${country.name.en}`
        };
        defaultEmojis = '📐🗺️🧭';
        fallbackCharAction = {
          vi: `Bé Sao bay trên khinh khí cầu ngắm nhìn toàn bộ bản đồ lãnh thổ rộng ${Number(country.area.km2).toLocaleString('vi-VN')} km² của ${country.name.vi}.`,
          en: `Captain Star flies in a hot-air balloon overlooking the ${Number(country.area.km2).toLocaleString('en-US')} km² territory of ${country.name.en}.`
        };
        fallbackSpeech = {
          vi: `Nhìn từ trên cao, bản đồ ${country.name.vi} rộng ${Number(country.area.km2).toLocaleString('vi-VN')} km² đẹp như một bức tranh khổng lồ!`,
          en: `Seen from above, ${country.name.en} spans ${Number(country.area.km2).toLocaleString('en-US')} km² like a giant masterpiece!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình minh họa trực quan bản đồ địa lý của ${country.name.vi} (${country.area.vi}). Từ góc nhìn trên khinh khí cầu của Bé Sao, toàn bộ hình dáng đường biên giới, núi đồi, sông ngòi và biển cả của đất nước hiện lên rõ nét như một tấm thảm thiên nhiên kỳ vĩ tại ${country.continent.vi}.`,
          en: `An educational cartoon map view of ${country.name.en} (${country.area.en}). Seen from Captain Star's colorful hot-air balloon, the country's borders, mountains, rivers, and coastlines unfold like a living geographic tapestry in ${country.continent.en}.`
        };
      } else if (cardKey === 'population') {
        coreFact = { vi: country.population.vi, en: country.population.en };
        defaultTitle = {
          vi: `👨‍👩‍👧‍👦 Dân số & Cộng đồng ${country.name.vi}`,
          en: `👨‍👩‍👧‍👦 Population of ${country.name.en}`
        };
        defaultEmojis = '👨‍👩‍👧‍👦🏘️🎈';
        fallbackCharAction = {
          vi: `Các gia đình và trẻ em tại ${country.name.vi} vui hội đường phố nhộn nhịp, ấm áp tình yêu thương.`,
          en: `Families and children in ${country.name.en} celebrate together in a lively, welcoming community square.`
        };
        fallbackSpeech = {
          vi: `Đất nước ${country.name.vi} là ngôi nhà chung hạnh phúc của ${country.population.vi.toLowerCase()}!`,
          en: `${country.name.en} is the happy home of ${country.population.en.toLowerCase()}!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình khắc họa cuộc sống nhộn nhịp, bình yên của người dân tại ${country.name.vi} (${country.population.vi}). Trong công viên ngập tràn bóng bay và cờ hoa, ông bà, cha mẹ và các em nhỏ đang cùng nhau vui chơi, đọc sách và ca hát, thể hiện sức sống tươi trẻ của cộng đồng dân cư.`,
          en: `This lively cartoon illustration portrays the welcoming community of ${country.name.en} (${country.population.en}). In a festive park filled with balloons and music, grandparents, parents, and children gather happily, showcasing the warmth of its people.`
        };
      } else if (cardKey === 'ethnicity') {
        coreFact = { vi: country.ethnicity.vi, en: country.ethnicity.en };
        defaultTitle = {
          vi: `🤝 Văn hóa & Các dân tộc ${country.name.vi}`,
          en: `🤝 People & Ethnic Heritage of ${country.name.en}`
        };
        defaultEmojis = '🤝🎎🎶';
        fallbackCharAction = {
          vi: `Các bạn nhỏ trong những bộ trang phục truyền thống rực rỡ nắm tay nhau múa hát đoàn kết.`,
          en: `Children dressed in vibrant traditional costumes hold hands in a joyful circle dance.`
        };
        fallbackSpeech = {
          vi: `Mỗi trang phục truyền thống và điệu múa đều kể câu chuyện văn hóa tự hào của ${country.name.vi}!`,
          en: `Every traditional outfit and dance tells the proud cultural story of ${country.name.en}!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình rực rỡ sắc màu lễ hội văn hóa tại ${country.name.vi}: ${country.ethnicity.vi}. Các em nhỏ khoác lên mình những bộ trang phục truyền thống thêu hoa văn tinh xảo, cùng nhau chơi nhạc cụ dân gian và nắm tay trong vòng tròn đoàn kết ấm áp.`,
          en: `A colorful cultural festival cartoon in ${country.name.en}: ${country.ethnicity.en}. Young friends wearing finely embroidered traditional attire play folk instruments and hold hands in a circle of harmony and friendship.`
        };
      } else if (cardKey === 'economy') {
        coreFact = {
          vi: `Tiền tệ: ${country.economy.currency.vi} • ${country.economy.vi}`,
          en: `Currency: ${country.economy.currency.en} • ${country.economy.en}`
        };
        defaultTitle = {
          vi: `💎 Kinh tế & Tiền tệ (${country.economy.currency.vi})`,
          en: `💎 Economy & Currency (${country.economy.currency.en})`
        };
        defaultEmojis = '💰🚢🌾';
        fallbackCharAction = {
          vi: `Bé Sao tìm hiểu đồng tiền ${country.economy.currency.vi} và những sản vật, công nghệ nổi tiếng của ${country.name.vi}.`,
          en: `Captain Star explores the ${country.economy.currency.en} currency and famous products of ${country.name.en}.`
        };
        fallbackSpeech = {
          vi: `Ở ${country.name.vi}, chúng mình dùng đồng ${country.economy.currency.vi} và tạo ra rất nhiều sản phẩm tuyệt vời!`,
          en: `In ${country.name.en}, we use the ${country.economy.currency.en} and create amazing products for the world!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình sinh động mô tả hoạt động lao động và sáng tạo tại ${country.name.vi}. Nổi bật trên tranh là biểu tượng đồng tiền ${country.economy.currency.vi} lấp lánh, bên cạnh những cánh đồng trù phú, bến cảng nhộn nhịp và các sản phẩm đặc trưng: ${country.economy.vi}`,
          en: `An engaging cartoon scene illustrating innovation and trade in ${country.name.en}. Highlighted with the ${country.economy.currency.en} currency emblem, the artwork shows bustling harbors, green farms, and signature industries: ${country.economy.en}`
        };
      } else if (cardKey === 'funFact') {
        coreFact = { vi: country.funFact.vi, en: country.funFact.en };
        defaultTitle = {
          vi: `💡 Em Có Biết? Sự thật thú vị về ${country.name.vi}`,
          en: `💡 Did You Know? Fun Fact about ${country.name.en}`
        };
        defaultEmojis = '💡🤩✨';
        fallbackCharAction = {
          vi: `Bé Sao bật sáng bóng đèn ý tưởng kỳ diệu khi khám phá bí mật thú vị độc nhất vô nhị tại ${country.name.vi}!`,
          en: `Captain Star lights up a glowing idea bulb while discovering an amazing secret of ${country.name.en}!`
        };
        fallbackSpeech = {
          vi: `Oa! Thật bất ngờ phải không các bạn? Trái Đất của chúng mình có biết bao điều kỳ diệu!`,
          en: `Wow! Isn't that amazing? Our planet Earth is full of wonderful surprises!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình tái hiện một cách hài hước và kỳ diệu sự thật thú vị của ${country.name.vi}: "${country.funFact.vi}". Các nhân vật hoạt hình tròn xoe mắt thích thú trước khám phá khoa học và tự nhiên độc đáo này!`,
          en: `This whimsical cartoon illustration brings to life an amazing fun fact about ${country.name.en}: "${country.funFact.en}". Cute cartoon characters look on in wonder at this fascinating discovery!`
        };
      } else {
        // story
        coreFact = { vi: country.story.vi, en: country.story.en };
        defaultTitle = {
          vi: `🧚 Câu chuyện khám phá ${country.name.vi}`,
          en: `🧚 Discovery Story of ${country.name.en}`
        };
        defaultEmojis = `${s.animal?.emoji || '🌍'}${s.landmark?.emoji || '🏞️'}${s.food?.emoji || '🍜'}`;
        fallbackCharAction = {
          vi: `Bé Sao mở cuốn sách cổ tích thần kỳ đưa các bạn nhỏ bay qua khắp miền đất nước ${country.name.vi}.`,
          en: `Captain Star opens a magical storybook taking young explorers across the wonders of ${country.name.en}.`
        };
        const greetingEnStory = country.language?.greetingEn || country.language?.greeting || 'Hello!';
        fallbackSpeech = {
          vi: `${country.language?.greeting || 'Xin chào!'} Hãy cùng lật mở trang sách diệu kỳ về đất nước ${country.name.vi} nhé!`,
          en: `${greetingEnStory} Let's open the magical storybook of ${country.name.en} together!`
        };
        fallbackDetailed = {
          vi: `Bức tranh hoạt hình tổng hợp toàn cảnh hành trình khám phá ${country.name.vi}: từ thủ đô ${country.capital.vi}, danh thắng ${s.landmark?.vi}, loài ${s.animal?.vi}, đóa ${s.plant?.vi} đến món ${s.food?.vi} trứ danh. Tất cả hòa quyện trong một khung cảnh cổ tích rực rỡ sắc màu dành riêng cho học sinh tiểu học.`,
          en: `A grand storybook cartoon panorama of ${country.name.en}, uniting its capital ${country.capital.en}, landmark ${s.landmark?.en}, wildlife ${s.animal?.en}, flora ${s.plant?.en}, and traditional ${s.food?.en} into one magical illustration for elementary students.`
        };
      }

      const rawPalette = dbCard?.palette || dbCard?.cartoonScene?.palette;
      const safePalette =
        Array.isArray(rawPalette) && rawPalette.length >= 3 && String(rawPalette[0]).startsWith('#')
          ? rawPalette
          : meta.palette;

      const rawEmojis = dbCard?.emojis || dbCard?.cartoonScene?.mainEmojis || defaultEmojis;
      const safeEmojis = Array.isArray(rawEmojis)
        ? rawEmojis.map(e => String(e).trim()).filter(Boolean)
        : Array.from(String(rawEmojis).replace(/\s+/g, '')).filter(Boolean);

      return {
        key: cardKey,
        meta,
        cardPaths: this.getCardImagePaths(country, cardKey),
        palette: safePalette,
        emojis: safeEmojis.length > 0 ? safeEmojis : [meta.icon, '✨', '🌟'],
        title: {
          vi: dbCard?.title?.vi || defaultTitle.vi,
          en: dbCard?.title?.en || defaultTitle.en
        },
        coreFact,
        characterAction: {
          vi: dbCard?.characterAction?.vi || dbCard?.cartoonScene?.characterAction?.vi || fallbackCharAction.vi,
          en: dbCard?.characterAction?.en || dbCard?.cartoonScene?.characterAction?.en || fallbackCharAction.en
        },
        speechBubble: {
          vi: dbCard?.speechBubble?.vi || dbCard?.cartoonScene?.speechBubble?.vi || fallbackSpeech.vi,
          en: dbCard?.speechBubble?.en || dbCard?.cartoonScene?.speechBubble?.en || fallbackSpeech.en
        },
        detailedDescription: {
          vi: dbCard?.detailedDescription?.vi || fallbackDetailed.vi,
          en: dbCard?.detailedDescription?.en || fallbackDetailed.en
        }
      };
    }

    /**
     * Mở Cửa sổ Tranh Minh Họa Hoạt Hình cho một thẻ cụ thể của Quốc gia
     * Hiển thị trực tiếp bức ảnh minh họa của thẻ ở kích thước lớn nhất có thể (không dùng Canvas dạng Icon)
     */
    openCardModal(country, cardKey = 'animal') {
      if (!country || !this.modalEl) return;
      window.GeographyLessons?.cancelPendingNarration();
      if (window.VoiceNarrator && (window.VoiceNarrator.isSpeaking || window.VoiceNarrator.isPaused)) {
        window.VoiceNarrator.stop();
      }
      this.currentCountry = country;
      this.currentCardKey = CARD_ORDER.includes(cardKey) ? cardKey : 'animal';
      this.lang = window.GlobeApp ? window.GlobeApp.lang : this.lang;
      this.showRawGroupArtOnly = true;
      this.isFullscreenArt = false;
      this.isDetailExpanded = false;

      window.EarthFX?.play('open');
      this.modalEl.classList.remove('hidden');
      this.renderActiveCardModal(true);
    }

    openForCountry(country, cardKey = 'animal') {
      this.openCardModal(country, cardKey);
    }

    updateArtViewMode() {
      if (!this.rawGroupImgEl) return;
      const isVi = this.lang === 'vi';
      if (this.canvasEl) {
        this.canvasEl.classList.add('hidden');
      }
      this.rawGroupImgEl.classList.remove('hidden');

      if (this.modalEl) {
        this.modalEl.classList.toggle('fullscreen-art-mode', Boolean(this.isFullscreenArt));
      }
      // Xóa text node icon rời bên ngoài span nếu còn tồn tại để tránh lặp icon
      if (this.btnToggleArt && this.btnToggleArt.childNodes && this.btnToggleArt.childNodes.length > 1) {
        const firstNode = this.btnToggleArt.childNodes[0];
        if (firstNode && firstNode.nodeType === 3 && /[🔍📐]/.test(firstNode.nodeValue || '')) {
          firstNode.nodeValue = '';
        }
      }
      if (this.artModeLabelEl) {
        if (this.isFullscreenArt) {
          this.artModeLabelEl.textContent = isVi
            ? '📐 Hiện Khung Mô Tả Song Ngữ'
            : '📐 Show Bilingual Description';
        } else {
          this.artModeLabelEl.textContent = isVi
            ? '🔍 Phóng To Tranh Toàn Cửa Sổ'
            : '🔍 Maximize Full-Window Art';
        }
      }
    }

    renderActiveCardModal(autoSpeak = false) {
      if (!this.currentCountry) return;
      const country = this.currentCountry;
      const cardData = this.getCartoonCardData(country, this.currentCardKey);
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';

      this.updateLangButtonMarkup();

      // Cập nhật nhãn loại thẻ
      if (this.categoryPillEl) {
        this.categoryPillEl.textContent = `${cardData.meta.icon} ${cardData.meta[this.lang]} • ${country.name[this.lang]}`;
      }

      // Cập nhật tiêu đề, thông tin chính và mô tả chi tiết bức tranh (đã lọc sạch rác meta/AI)
      const priTitle = cleanUiText(cardData.title[this.lang]);
      const secTitle = cleanUiText(cardData.title[secLang]);
      const priFact = cleanUiText(cardData.coreFact[this.lang]);
      const secFact = cleanUiText(cardData.coreFact[secLang]);
      const priDesc = cleanUiText(cardData.detailedDescription[this.lang]);
      const secDesc = cleanUiText(cardData.detailedDescription[secLang]);

      if (this.titlePriEl) {
        this.titlePriEl.textContent = priTitle;
      }
      if (this.titleSecEl) {
        const flagHtml = isVi ? FLAG_SVG.gb : FLAG_SVG.vn;
        const label = isVi ? 'English:' : 'Tiếng Việt:';
        this.titleSecEl.innerHTML = `${flagHtml} <strong>${label}</strong> ${escapeHtml(secTitle)}`;
      }
      if (this.factPriEl) {
        this.factPriEl.textContent = priFact || priDesc;
      }
      if (this.factSecEl) {
        this.factSecEl.textContent = secFact;
      }
      if (this.sceneDescPriEl) {
        this.sceneDescPriEl.textContent = priDesc;
      }
      if (this.sceneDescSecEl) {
        this.sceneDescSecEl.textContent = secDesc;
      }
      this.applyDetailState();

      // Hiển thị trực tiếp bức ảnh minh họa gốc của thẻ với fallback đa bậc an toàn
      const { primaryPath, pngPath, groupPath } = cardData.cardPaths || {};
      const fallbackQueue = [...new Set([primaryPath, pngPath, groupPath].filter(Boolean))];
      if (this.rawGroupImgEl && fallbackQueue.length > 0) {
        if (this.rawGroupImgEl.style) {
          this.rawGroupImgEl.style.objectFit = 'contain';
        }
        this.rawGroupImgEl.classList?.remove('hidden');
        let attemptIdx = 0;
        const status = document.getElementById('art-status');
        if (status) {
          status.textContent = this.lang === 'vi' ? 'Đang tải tranh…' : 'Loading picture…';
          status.classList.remove('hidden');
        }
        this.rawGroupImgEl.onload = () => status?.classList.add('hidden');
        this.rawGroupImgEl.alt = priTitle || country.name[this.lang] || 'Cartoon Illustration';
        this.rawGroupImgEl.onerror = () => {
          attemptIdx++;
          if (attemptIdx < fallbackQueue.length) {
            this.rawGroupImgEl.src = fallbackQueue[attemptIdx];
          } else {
            this.rawGroupImgEl.onerror = null;
            this.rawGroupImgEl.classList.add('hidden');
            if (this.canvasEl) {
              this.canvasEl.classList.add('hidden');
            }
            if (status) {
              status.textContent = this.lang === 'vi' ? 'Chưa tải được tranh. Em có thể đọc phần mô tả bên cạnh.' : 'Picture unavailable. You can still read the description.';
              status.classList.remove('hidden');
            }
          }
        };
        this.rawGroupImgEl.src = fallbackQueue[0];
      }
      this.updateArtViewMode();

      // Render thanh chọn nhanh 12 thẻ ở dưới
      this.renderCardsStrip();

      if (autoSpeak) {
        this.stopNarration();
        if (window.VoiceNarrator?.autoNarrate) this.speakCurrentCartoon(false);
      }
    }

    renderCardsStrip() {
      if (!this.cardsStripEl || !this.currentCountry) return;
      this.cardsStripEl.innerHTML = '';
      CARD_ORDER.forEach(key => {
        const meta = CARD_META[key];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `nano-strip-btn${key === this.currentCardKey ? ' active' : ''}`;
        btn.innerHTML = `<span>${meta.icon}</span> <span>${meta[this.lang]}</span>`;
        btn.addEventListener('click', () => {
          this.currentCardKey = key;
          this.isDetailExpanded = false;
          this.renderActiveCardModal(true);
        });
        this.cardsStripEl.appendChild(btn);
      });
    }

    stopNarration() {
      const narrator = window.VoiceNarrator;
      if (this.narrationPayload && narrator?.currentPayload === this.narrationPayload) narrator.stop();
      this.narrationPayload = null;
    }

    speakCurrentCartoon(forceSpeak = true) {
      if (!this.isOpen() || !this.currentCountry || !window.VoiceNarrator) return;
      window.GeographyLessons?.cancelPendingNarration();
      const cardData = this.getCartoonCardData(this.currentCountry, this.currentCardKey);
      const payload = {
        vi: `${cardData.speechBubble.vi} ${cardData.detailedDescription.vi}`,
        en: `${cardData.speechBubble.en} ${cardData.detailedDescription.en}`
      };
      window.VoiceNarrator.speakBilingual(payload, { startIndex: 0, forceSpeak });
      this.narrationPayload = window.VoiceNarrator.currentPayload;
    }

    loadImageCached(url, cacheMap) {
      if (!url) return Promise.resolve(null);
      if (cacheMap.has(url)) {
        const hit = cacheMap.get(url);
        // LRU touch giữ các ảnh đang xem gần nhất
        cacheMap.delete(url);
        cacheMap.set(url, hit);
        return Promise.resolve(hit);
      }
      return new Promise(resolve => {
        const img = new Image();
        img.decoding = 'async';
        if (/^https?:\/\//i.test(url)) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
          cacheMap.set(url, img);
          if (cacheMap === this.cardImgCache && cacheMap.size > 48) {
            const oldestKey = cacheMap.keys().next().value;
            if (oldestKey) cacheMap.delete(oldestKey);
          }
          resolve(img);
        };
        img.onerror = () => resolve(null);
        img.src = url;
      });
    }

    preloadCountryCards(country) {
      if (!country || !country.id) return;
      const run = () => {
        const priorityKeys = ['story', 'funFact', 'animal', 'landmark', 'food', 'plant'];
        priorityKeys.forEach(k => {
          const { primaryPath } = this.getCardImagePaths(country, k);
          if (primaryPath && !this.cardImgCache.has(primaryPath)) {
            this.loadImageCached(primaryPath, this.cardImgCache);
          }
        });
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(run, { timeout: 1200 });
      } else {
        setTimeout(run, 180);
      }
    }

    /**
     * Vẽ khung hình chữ nhật bo góc trên Canvas 2D
     */
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    /**
     * Tự động ngắt dòng văn bản trên Canvas 2D
     */
    drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
      if (!text) return y;
      const words = String(text).split(/\s+/);
      let line = '';
      let lineCount = 0;

      for (let i = 0; i < words.length; i++) {
        const testLine = line ? `${line} ${words[i]}` : words[i];
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && line) {
          lineCount++;
          if (lineCount >= maxLines) {
            ctx.fillText(line + '…', x, y);
            return y + lineHeight;
          }
          ctx.fillText(line, x, y);
          line = words[i];
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      if (line) {
        ctx.fillText(line, x, y);
        y += lineHeight;
      }
      return y;
    }

    /**
     * Vẽ bối cảnh hoạt hình riêng biệt trên Canvas cho từng loại trong 12 thẻ
     */
    drawCardSpecificSceneElements(ctx, cardKey, country, cardData) {
      ctx.save();
      if (cardKey === 'animal') {
        // Rừng cây & núi non khu bảo tồn động vật hoang dã
        ctx.fillStyle = 'rgba(6, 95, 70, 0.55)';
        ctx.beginPath();
        ctx.moveTo(40, 510);
        ctx.lineTo(190, 250);
        ctx.lineTo(350, 510);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(4, 120, 87, 0.6)';
        ctx.beginPath();
        ctx.moveTo(260, 510);
        ctx.lineTo(440, 210);
        ctx.lineTo(620, 510);
        ctx.closePath();
        ctx.fill();

        // Cây cổ thụ hoạt hình bên trái
        ctx.fillStyle = '#78350F';
        ctx.fillRect(62, 360, 22, 130);
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(73, 335, 52, 0, Math.PI * 2);
        ctx.arc(45, 355, 38, 0, Math.PI * 2);
        ctx.arc(102, 355, 38, 0, Math.PI * 2);
        ctx.fill();
      } else if (cardKey === 'plant') {
        // Vòm vườn thực vật & Hoa lá mùa xuân
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(455, 375, 185, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '38px "Segoe UI Emoji", sans-serif';
        ctx.fillText('🦋', 280, 275);
        ctx.fillText('🐝', 610, 275);
        ctx.fillText('🌷', 85, 480);
        ctx.fillText('🌻', 755, 480);
      } else if (cardKey === 'landmark') {
        // Khinh khí cầu du lịch & Vòm kỳ quan
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
        ctx.lineWidth = 4;
        this.roundRect(ctx, 305, 220, 300, 285, 150);
        ctx.stroke();

        ctx.font = '52px "Segoe UI Emoji", sans-serif';
        ctx.fillText('🎈', 82, 285);
        ctx.fillText('📸', 745, 285);
      } else if (cardKey === 'food') {
        // Bàn tiệc gỗ ấm cúng & Làn khói thơm
        ctx.fillStyle = 'rgba(154, 52, 18, 0.85)';
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(455, 475, 230, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '46px "Segoe UI Emoji", sans-serif';
        ctx.fillText('👨‍🍳', 85, 310);
        ctx.fillText('🍽️', 745, 310);
      } else if (cardKey === 'capital') {
        // Đường chân trời Thủ đô (Skyline)
        ctx.fillStyle = 'rgba(30, 27, 75, 0.7)';
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 2;
        ctx.fillRect(55, 305, 62, 195);
        ctx.strokeRect(55, 305, 62, 195);
        ctx.fillRect(125, 345, 52, 155);
        ctx.strokeRect(125, 345, 52, 155);
        ctx.font = '44px "Segoe UI Emoji", sans-serif';
        ctx.fillText('🏛️', 85, 285);
        ctx.fillText('🚩', 745, 285);
      } else if (cardKey === 'language') {
        // Bong bóng lời chào bản địa
        this.roundRect(ctx, 42, 245, 175, 62, 18);
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = "800 18px 'Baloo 2', 'Nunito', sans-serif";
        ctx.fillStyle = '#4C1D95';
        ctx.fillText(String(country.language?.greeting || 'Hello!').slice(0, 15), 130, 282);
      } else if (cardKey === 'area') {
        // Lưới bản đồ kinh vĩ độ & La bàn
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(455, 375, 175, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '50px "Segoe UI Emoji", sans-serif';
        ctx.fillText('🧭', 82, 295);
        ctx.fillText('🗺️', 745, 295);
      } else if (cardKey === 'population') {
        // Khu phố cộng đồng & bóng bay lễ hội
        ctx.font = '48px "Segoe UI Emoji", sans-serif';
        ctx.fillText('🏘️', 82, 310);
        ctx.fillText('🎈', 265, 260);
        ctx.fillText('🎉', 635, 260);
      } else if (cardKey === 'ethnicity') {
        // Vòng tròn thổ cẩm lễ hội văn hóa
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 5;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(455, 375, 168, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '48px "Segoe UI Emoji", sans-serif';
        ctx.fillText('🎎', 82, 300);
        ctx.fillText('🥁', 745, 300);
      } else if (cardKey === 'economy') {
        // Bến cảng giao thương & Đồng tiền vàng
        ctx.font = '48px "Segoe UI Emoji", sans-serif';
        ctx.fillText('💰', 82, 300);
        ctx.fillText('🚢', 745, 300);
        ctx.fillText('🌾', 275, 260);
        ctx.fillText('⚙️', 625, 260);
      } else if (cardKey === 'funFact') {
        // Tia sáng khám phá khoa học kỳ thú
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([4, 12]);
        ctx.beginPath();
        ctx.arc(455, 375, 172, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '52px "Segoe UI Emoji", sans-serif';
        ctx.fillText('💡', 82, 290);
        ctx.fillText('🔍', 745, 290);
      } else {
        // story: Cầu vồng cổ tích nối các biểu tượng
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(455, 430, 220, Math.PI, 2 * Math.PI);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(6, 214, 160, 0.55)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(455, 430, 206, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }

    /**
     * Vẽ Bức Tranh Minh Họa Hoạt Hình Độ Phân Giải Cao (1280 x 740) riêng cho từng thẻ
     */
    async drawHighResCartoonCanvas(country, cardData) {
      if (!this.canvasEl) return;
      const ctx = this.canvasEl.getContext('2d');
      const W = this.canvasEl.width;
      const H = this.canvasEl.height;
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';

      const [c1, c2, c3] = cardData.palette;

      // 1. NỀN BẦU TRỜI & ÁNH SÁNG HOẠT HÌNH 3D RIÊNG CHO THẺ
      const skyGrad = ctx.createLinearGradient(0, 0, W, H);
      skyGrad.addColorStop(0, c1 || '#0F295A');
      skyGrad.addColorStop(0.55, c2 || '#1E40AF');
      skyGrad.addColorStop(1, '#091534');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Vầng hào quang Mặt Trời ấm áp góc trên
      const sunGrad = ctx.createRadialGradient(240, 175, 15, 240, 175, 260);
      sunGrad.addColorStop(0, 'rgba(255, 243, 176, 0.85)');
      sunGrad.addColorStop(0.35, 'rgba(255, 209, 102, 0.35)');
      sunGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(240, 175, 260, 0, Math.PI * 2);
      ctx.fill();

      // Những đám mây hoạt hình bồng bềnh
      const drawCloud = (cx, cy, scale) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.arc(28, -8, 28, 0, Math.PI * 2);
        ctx.arc(56, 2, 24, 0, Math.PI * 2);
        ctx.arc(-26, 4, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawCloud(160, 150, 1.15);
      drawCloud(560, 130, 0.95);
      drawCloud(960, 145, 1.05);

      // 2. ĐỒI NÚI & BỐI CẢNH ĐẶC TRƯNG CỦA THẺ
      ctx.fillStyle = 'rgba(6, 214, 160, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.quadraticCurveTo(320, 410, 680, 500);
      ctx.quadraticCurveTo(980, 560, W, 450);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      const hillGrad = ctx.createLinearGradient(0, 460, 0, H);
      hillGrad.addColorStop(0, 'rgba(16, 185, 129, 0.38)');
      hillGrad.addColorStop(1, 'rgba(6, 78, 59, 0.85)');
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, 545);
      ctx.quadraticCurveTo(420, 465, 840, 535);
      ctx.quadraticCurveTo(1080, 575, W, 515);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Vẽ chi tiết đồ họa riêng theo loại thẻ (animal, plant, landmark, food, capital, v.v.)
      this.drawCardSpecificSceneElements(ctx, cardData.key, country, cardData);

      // 3. BANNER TIÊU ĐỀ SONG NGỮ GỌN GÀNG PHÍA TRÊN (NHƯỜNG TỐI ĐA DIỆN TÍCH CHO HÌNH MINH HỌA)
      this.roundRect(ctx, 20, 14, W - 40, 72, 18);
      ctx.fillStyle = 'rgba(7, 19, 46, 0.9)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFD166';
      ctx.stroke();

      // Tải Quốc kỳ cục bộ (0ms, không phụ thuộc mạng ngoài), Ảnh riêng của thẻ và Ảnh bộ sưu tập nhóm
      const flagUrl = `assets/ui/flags/${encodeURIComponent((country.iso2 || 'un').toLowerCase())}.png`;
      const { primaryPath, svgPath, groupPath } = cardData.cardPaths;

      const [flagImg, primaryCardImg, fallbackSvgImg, groupImg] = await Promise.all([
        this.loadImageCached(flagUrl, this.flagImgCache),
        this.loadImageCached(primaryPath, this.cardImgCache),
        svgPath && svgPath !== primaryPath
          ? this.loadImageCached(svgPath, this.cardImgCache)
          : Promise.resolve(null),
        this.loadImageCached(groupPath, this.groupImgCache)
      ]);

      // Nếu người dùng đã chuyển sang nước/thẻ khác trong lúc chờ ảnh thì dừng
      if (
        !this.currentCountry ||
        this.currentCountry.id !== country.id ||
        this.currentCardKey !== cardData.key
      ) {
        return;
      }

      if (flagImg) {
        ctx.save();
        this.roundRect(ctx, 34, 23, 80, 54, 9);
        ctx.clip();
        ctx.drawImage(flagImg, 34, 23, 80, 54);
        ctx.restore();
        this.roundRect(ctx, 34, 23, 80, 54, 9);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.textAlign = 'left';
      ctx.font = "800 24px 'Baloo 2', 'Nunito', sans-serif";
      ctx.fillStyle = '#FFD166';
      ctx.fillText(cardData.title[this.lang], 128, 47);

      ctx.font = "700 15px 'Nunito', sans-serif";
      ctx.fillStyle = '#93C5FD';
      ctx.fillText(
        `${isVi ? '🇬🇧' : '🇻🇳'} ${cardData.title[secLang]}  •  📍 ${country.name[this.lang]} (${country.continent[this.lang]})`,
        128,
        72
      );

      // Nhãn loại thẻ góc phải trên
      this.roundRect(ctx, W - 280, 26, 242, 48, 24);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.2)';
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = "800 14.5px 'Baloo 2', 'Nunito', sans-serif";
      ctx.fillStyle = '#FFD166';
      ctx.fillText(`🎨 ${cardData.meta.icon} ${cardData.meta[this.lang].toUpperCase()}`, W - 159, 56);

      const emojiArr = cardData.emojis;
      const mainEmoji = emojiArr[0] || cardData.meta.icon;

      // 4. KHUNG HÌNH MINH HỌA HOẠT HÌNH PHÓNG TO TỐI ĐA (1240 x 524 — CHIẾM TRỌN SÂN KHẤU TRUNG TÂM)
      const imgX = 20;
      const imgY = 96;
      const imgW = W - 40; // 1240px
      const imgH = 524;

      this.roundRect(ctx, imgX, imgY, imgW, imgH, 22);
      ctx.fillStyle = 'rgba(6, 18, 44, 0.94)';
      ctx.fill();

      const showcaseImg = primaryCardImg || fallbackSvgImg || groupImg;
      if (showcaseImg) {
        ctx.save();
        this.roundRect(ctx, imgX + 4, imgY + 4, imgW - 8, imgH - 8, 19);
        ctx.clip();
        const boxX = imgX + 4;
        const boxY = imgY + 4;
        const boxW = imgW - 8;
        const boxH = imgH - 8;
        const natW = showcaseImg.naturalWidth || showcaseImg.width || boxW;
        const natH = showcaseImg.naturalHeight || showcaseImg.height || boxH;
        const fitScale = Math.min(boxW / natW, boxH / natH);
        const drawW = natW * fitScale;
        const drawH = natH * fitScale;
        ctx.drawImage(
          showcaseImg,
          boxX + (boxW - drawW) / 2,
          boxY + (boxH - drawH) / 2,
          drawW,
          drawH
        );
        ctx.restore();
      } else {
        // Fallback nếu không có ảnh: vẽ Bé Sao + Biểu tượng lớn ở giữa
        this.drawCartoonMascotStar(ctx, 260, 360, 1.25);
        ctx.textAlign = 'center';
        ctx.font = '130px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
        ctx.fillText(mainEmoji, W / 2, 390);
        this.drawLocalKidExplorer(ctx, W - 260, 365, flagImg, country.name[this.lang]);
      }

      // Viền phát sáng bao quanh bức tranh khổng lồ
      this.roundRect(ctx, imgX, imgY, imgW, imgH, 22);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#4CC9F0';
      ctx.stroke();

      // Bong bóng lời thoại gọn nhẹ ở góc dưới trái của tranh để không che hình minh họa chính
      this.roundRect(ctx, imgX + 18, imgY + imgH - 64, Math.min(760, imgW - 36), 50, 14);
      ctx.fillStyle = 'rgba(7, 19, 46, 0.86)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFD166';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = "800 15.5px 'Nunito', sans-serif";
      ctx.fillStyle = '#FFD166';
      this.drawWrappedText(
        ctx,
        `💬 "${cardData.speechBubble[this.lang]}"`,
        imgX + 32,
        imgY + imgH - 33,
        Math.min(730, imgW - 64),
        20,
        1
      );

      // 5. THANH TÓM TẮT SONG NGỮ GỌN GÀNG Ở ĐÁY CANVAS (Y = 630 -> 726)
      this.roundRect(ctx, 20, 630, W - 40, 96, 18);
      ctx.fillStyle = 'rgba(7, 19, 46, 0.94)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#06D6A0';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = "800 15.5px 'Nunito', sans-serif";
      ctx.fillStyle = '#FFFFFF';
      this.drawWrappedText(
        ctx,
        `${mainEmoji} ${cardData.detailedDescription[this.lang]}`,
        38,
        658,
        W - 76,
        21,
        2
      );

      ctx.font = "600 13.5px 'Nunito', sans-serif";
      ctx.fillStyle = '#93C5FD';
      this.drawWrappedText(
        ctx,
        `${isVi ? '🇬🇧 EN:' : '🇻🇳 VI:'} ${cardData.detailedDescription[secLang]}`,
        38,
        704,
        W - 76,
        18,
        1
      );
    }

    /**
     * Vẽ Nhân vật Bé Sao Khám Phá dễ thương lên Canvas
     */
    drawCartoonMascotStar(ctx, cx, cy, scale = 1) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Bóng đổ dưới chân
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 72, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vòng mũ phi hành gia trong suốt
      ctx.fillStyle = 'rgba(76, 201, 240, 0.25)';
      ctx.strokeStyle = '#4CC9F0';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Thân ngôi sao 5 cánh vàng rực
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#F77F00';
      ctx.lineWidth = 4;
      ctx.beginPath();
      const spikes = 5;
      const outerR = 52;
      const innerR = 26;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Đôi mắt to tròn long lanh
      ctx.fillStyle = '#073B4C';
      ctx.beginPath();
      ctx.arc(-14, -6, 6.5, 0, Math.PI * 2);
      ctx.arc(14, -6, 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-16, -8, 2.5, 0, Math.PI * 2);
      ctx.arc(12, -8, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Hai má hồng & Nụ cười tươi
      ctx.fillStyle = 'rgba(255, 107, 107, 0.7)';
      ctx.beginPath();
      ctx.ellipse(-22, 4, 7, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(22, 4, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#073B4C';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 4, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Nhãn tên dưới chân Bé Sao
      ctx.textAlign = 'center';
      ctx.font = "800 13px 'Baloo 2', 'Nunito', sans-serif";
      ctx.fillStyle = '#FFD166';
      ctx.fillText('🌟 Bé Sao / Captain Star', 0, 92);

      ctx.restore();
    }

    /**
     * Vẽ Bạn nhỏ bản địa thân thiện cầm Quốc kỳ vẫy chào
     */
    drawLocalKidExplorer(ctx, cx, cy, flagImg, countryName) {
      ctx.save();
      ctx.translate(cx, cy);

      // Bóng đổ dưới chân
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 78, 44, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cán cờ & Lá Quốc kỳ trên tay
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-36, 35);
      ctx.lineTo(-52, -75);
      ctx.stroke();

      if (flagImg) {
        ctx.save();
        ctx.translate(-50, -72);
        ctx.drawImage(flagImg, -58, 0, 56, 38);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(-58, 0, 56, 38);
        ctx.restore();
      }

      // Thân áo truyền thống rực rỡ
      ctx.fillStyle = '#06D6A0';
      ctx.strokeStyle = '#073B4C';
      ctx.lineWidth = 3.5;
      this.roundRect(ctx, -28, 8, 56, 58, 18);
      ctx.fill();
      ctx.stroke();

      // Đai áo trang trí
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(-26, 34, 52, 10);

      // Khuôn mặt bầu bĩnh dễ thương
      ctx.fillStyle = '#FFE5D9';
      ctx.strokeStyle = '#073B4C';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -22, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mái tóc hoạt hình
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, -28, 33, Math.PI, 2 * Math.PI);
      ctx.fill();

      // Mắt & Nụ cười
      ctx.fillStyle = '#073B4C';
      ctx.beginPath();
      ctx.arc(-11, -20, 4.5, 0, Math.PI * 2);
      ctx.arc(11, -20, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#EF476F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -13, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Nhãn tên dưới chân bạn nhỏ
      ctx.textAlign = 'center';
      ctx.font = "800 13.5px 'Baloo 2', 'Nunito', sans-serif";
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`👋 ${countryName}`, 0, 98);

      ctx.restore();
    }
  }

  window.NanoBananaCartoon = new NanoBananaCartoonStudio();
})();
