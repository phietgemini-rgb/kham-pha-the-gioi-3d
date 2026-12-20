/**
 * ============================================================================
 * BILINGUAL VISUAL GALLERY & INTERACTIVE SVG POSTER MODULE (js/bilingual-gallery.js)
 * - Vẽ Poster Đồ họa Song ngữ SVG tương tác (kèm hình dáng bản đồ GeoJSON thực tế)
 * - Tự động tải ảnh thực tế từ Wikipedia REST API kết hợp tranh minh họa SVG
 * - Thanh so sánh trực quan diện tích & dân số cho học sinh tiểu học
 * - Hộp phóng to ảnh Lightbox có thuyết minh giọng đọc song ngữ
 * ============================================================================
 */

(function () {
  'use strict';

  const TYPE_LABELS = {
    landmark: { vi: '🏞️ Danh thắng nổi tiếng', en: '🏞️ Famous Landmark', color: '#4CC9F0' },
    animal:   { vi: '🐾 Động vật biểu tượng', en: '🐾 National Wildlife', color: '#FFD166' },
    food:     { vi: '🍜 Ẩm thực đặc trưng', en: '🍜 Traditional Food', color: '#FF6B6B' },
    plant:    { vi: '🌸 Thực vật biểu tượng', en: '🌸 National Flora', color: '#06D6A0' },
    culture:  { vi: '🎭 Văn hóa & Con người', en: '🎭 Culture & People', color: '#9B5DE5' }
  };

  const FLAG_SVG = {
    vn: '<svg class="inline-flag-svg" viewBox="0 0 30 20" width="18" height="12" aria-hidden="true" style="display:inline-block;vertical-align:-2px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,0.25)"><rect width="30" height="20" fill="#DA251D"/><polygon points="15,4 16.76,9.41 22.45,9.41 17.85,12.75 19.61,18.16 15,14.82 10.39,18.16 12.15,12.75 7.55,9.41 13.24,9.41" fill="#FFFF00"/></svg>',
    gb: '<svg class="inline-flag-svg" viewBox="0 0 30 20" width="18" height="12" aria-hidden="true" style="display:inline-block;vertical-align:-2px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,0.25)"><rect width="30" height="20" fill="#012169"/><path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" stroke-width="4"/><path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" stroke-width="2"/><path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" stroke-width="6"/><path d="M15,0 V20 M0,10 H30" stroke="#C8102E" stroke-width="3.6"/></svg>'
  };

  class BilingualGalleryManager {
    constructor() {
      this.wikiCache = new Map();
      this.currentCountry = null;
      this.currentGeoFeature = null;
      this.lang = 'vi';
      this.activeLightboxData = null;
      this.lightboxExpanded = false;

      this.initDOM();
    }

    initDOM() {
      this.posterWrapEl = document.getElementById('bilingual-svg-poster-wrap');
      this.galleryGridEl = document.getElementById('bilingual-gallery-grid');
      this.comparisonBodyEl = document.getElementById('kid-comparison-body');

      // Lightbox DOM
      this.lightboxEl = document.getElementById('gallery-lightbox');
      this.lightboxBackdropEl = document.getElementById('lightbox-backdrop');
      this.lightboxCloseBtn = document.getElementById('btn-close-lightbox');
      this.lightboxMediaWrap = document.getElementById('lightbox-media-wrap');
      this.lightboxTypeBadge = document.getElementById('lightbox-type-badge');
      this.lightboxTitlePrimary = document.getElementById('lightbox-title-primary');
      this.lightboxTitleSecondary = document.getElementById('lightbox-title-secondary');
      this.lightboxCaptionPrimary = document.getElementById('lightbox-caption-primary');
      this.lightboxCaptionSecondary = document.getElementById('lightbox-caption-secondary');
      this.lightboxSpeakBtn = document.getElementById('btn-lightbox-speak');
      this.lightboxToggleDetailBtn = null;

      if (this.lightboxSpeakBtn) {
        this.lightboxSpeakBtn.classList?.add('btn-listen-full');
      }
      if (this.lightboxCaptionPrimary) {
        this.lightboxCaptionPrimary.classList?.add('kptg-summary');
      }
      if (this.lightboxTitleSecondary) {
        this.lightboxTitleSecondary.classList?.add('hidden');
      }
      this.ensureLightboxToggleButton();

      this.btnSpeakPoster = document.getElementById('btn-speak-poster');
      this.btnFullscreenPoster = document.getElementById('btn-fullscreen-poster');

      const move = direction => {
        if (!this.activeLightboxData || !this.slides?.length) return;
        const index = this.activeLightboxData.slideIndex ?? (direction > 0 ? -1 : 0);
        this.openLightbox(this.slides[(index + direction + this.slides.length) % this.slides.length]);
      };
      document.getElementById('lb-prev')?.addEventListener('click', () => move(-1));
      document.getElementById('lb-next')?.addEventListener('click', () => move(1));
      window.addEventListener('keydown', event => {
        if (!this.activeLightboxData || window.NanoBananaCartoon?.isOpen() || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      });
      if (this.lightboxCloseBtn) {
        this.lightboxCloseBtn.addEventListener('click', () => this.closeLightbox());
      }
      if (this.lightboxBackdropEl) {
        this.lightboxBackdropEl.addEventListener('click', () => this.closeLightbox());
      }
      if (this.lightboxSpeakBtn) {
        this.lightboxSpeakBtn.addEventListener('click', () => {
          this.speakLightbox();
        });
      }
      if (this.btnSpeakPoster) {
        this.btnSpeakPoster.addEventListener('click', () => {
          if (this.currentCountry && window.VoiceNarrator) {
            window.GeographyLessons?.cancelPendingNarration();
            window.VoiceNarrator.speakCountryProfile(this.currentCountry);
            this.narrationPayload = window.VoiceNarrator.currentPayload;
          }
        });
      }
      if (this.btnFullscreenPoster) {
        this.btnFullscreenPoster.addEventListener('click', () => {
          if (!this.currentCountry) return;
          const c = this.currentCountry;
          const svgMarkup = this.buildCountryPosterSVG(
            c,
            this.currentGeoFeature,
            this.lang
          );
          const viCaption = `${c.officialName?.vi || c.name?.vi || ''} có thủ đô là ${c.capital?.vi || ''}. Loài động vật tiêu biểu là ${c.symbols?.animal?.vi || ''}, cùng danh thắng nổi tiếng ${c.symbols?.landmark?.vi || ''}.`;
          const enCaption = `${c.officialName?.en || c.name?.en || ''} has its capital at ${c.capital?.en || ''}. Its iconic wildlife is the ${c.symbols?.animal?.en || ''}, alongside the famous landmark ${c.symbols?.landmark?.en || ''}.`;
          this.openLightbox({
            isSvgMarkup: true,
            isCountryPoster: true,
            svgMarkup,
            typeBadge: {
              vi: '🎨 Poster Đồ Họa Song Ngữ',
              en: '🎨 Bilingual Infographic Poster'
            },
            title: {
              vi: `Poster Toàn Cảnh: ${c.name?.vi || ''}`,
              en: `Infographic Poster: ${c.name?.en || ''}`
            },
            caption: { vi: viCaption, en: enCaption },
            speechPayload: { vi: viCaption, en: enCaption }
          });
        });
      }
    }

    ensureLightboxToggleButton() {
      if (this.lightboxToggleDetailBtn) return this.lightboxToggleDetailBtn;
      const existing = document.getElementById?.('btn-lightbox-toggle-detail');
      if (existing && typeof existing.addEventListener === 'function') {
        this.lightboxToggleDetailBtn = existing;
      } else if (typeof document.createElement === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btn-lightbox-toggle-detail';
        btn.className = 'kptg-toggle-detail';
        btn.setAttribute?.('aria-expanded', 'false');
        const host = this.lightboxCaptionPrimary?.parentElement || document.querySelector?.('.lightbox-info-wrap') || null;
        if (host && typeof host.appendChild === 'function') {
          host.appendChild(btn);
        }
        this.lightboxToggleDetailBtn = btn;
      }
      if (this.lightboxToggleDetailBtn && !this._lbDetailToggleBound && typeof this.lightboxToggleDetailBtn.addEventListener === 'function') {
        this._lbDetailToggleBound = true;
        this.lightboxToggleDetailBtn.addEventListener('click', () => {
          this.lightboxExpanded = !this.lightboxExpanded;
          this.applyLightboxDetailState();
        });
      }
      return this.lightboxToggleDetailBtn;
    }

    applyLightboxDetailState(lang = this.lang) {
      const expanded = Boolean(this.lightboxExpanded);
      const isVi = lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const hasSecCaption = Boolean(this.activeLightboxData?.caption?.[secLang]);

      if (this.lightboxCaptionPrimary?.classList) {
        this.lightboxCaptionPrimary.classList.add('kptg-summary');
        this.lightboxCaptionPrimary.classList.toggle('expanded', expanded);
      }
      // Bỏ phụ đề tiêu đề phụ thừa lặp trong Lightbox
      if (this.lightboxTitleSecondary?.classList) {
        this.lightboxTitleSecondary.classList.add('hidden');
      }
      if (this.lightboxCaptionSecondary?.classList) {
        this.lightboxCaptionSecondary.classList.toggle('hidden', !(expanded && hasSecCaption));
      }
      const btn = this.ensureLightboxToggleButton();
      if (btn) {
        btn.setAttribute?.('aria-expanded', expanded ? 'true' : 'false');
        btn.textContent = isVi
          ? (expanded ? 'Thu gọn ▴' : 'Xem thêm ▾')
          : (expanded ? 'Less ▴' : 'More ▾');
      }
      if (this.lightboxSpeakBtn) {
        this.lightboxSpeakBtn.classList?.add('btn-listen-full');
        this.lightboxSpeakBtn.textContent = isVi ? '🔊 Nghe Full' : '🔊 Listen Full';
        this.lightboxSpeakBtn.setAttribute?.('title', isVi ? 'Nghe thuyết minh đầy đủ' : 'Listen to full narration');
      }
    }

    escapeXml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    truncateText(str, maxLen = 38) {
      if (!str) return '';
      const s = String(str).trim();
      return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
    }

    getFlagUrl(iso2, width = 320) {
      const code = (iso2 || 'un').toLowerCase().trim();
      if (!code || code === '-99' || code.length !== 2) {
        return 'https://flagcdn.com/w320/un.png';
      }
      return `https://flagcdn.com/w${width}/${code}.png`;
    }

    /**
     * Chuyển đổi hình học GeoJSON (Polygon / MultiPolygon) của quốc gia
     * sang chuỗi đường dẫn SVG <path d="..."> vừa khít khung hình chữ nhật
     */
    geoFeatureToSvgPath(geoFeature, boxX, boxY, boxW, boxH) {
      if (!geoFeature || !geoFeature.geometry) return '';
      const geom = geoFeature.geometry;
      const rings = [];

      if (geom.type === 'Polygon') {
        geom.coordinates.forEach(ring => rings.push(ring));
      } else if (geom.type === 'MultiPolygon') {
        geom.coordinates.forEach(poly => {
          poly.forEach(ring => rings.push(ring));
        });
      }

      if (rings.length === 0) return '';

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      rings.forEach(ring => {
        ring.forEach(pt => {
          const lng = pt[0];
          const lat = pt[1];
          if (lng < minX) minX = lng;
          if (lng > maxX) maxX = lng;
          if (lat < minY) minY = lat;
          if (lat > maxY) maxY = lat;
        });
      });

      const spanX = Math.max(0.1, maxX - minX);
      const spanY = Math.max(0.1, maxY - minY);
      const pad = 14;
      const availW = boxW - pad * 2;
      const availH = boxH - pad * 2;
      const scale = Math.min(availW / spanX, availH / spanY);

      const offsetX = boxX + pad + (availW - spanX * scale) / 2;
      const offsetY = boxY + pad + (availH - spanY * scale) / 2;

      const pathParts = [];
      rings.forEach(ring => {
        if (!ring || ring.length < 3) return;
        // Giảm bớt điểm nếu đa giác quá dày để SVG nhẹ và mượt
        const step = ring.length > 250 ? Math.ceil(ring.length / 250) : 1;
        let cmd = 'M';
        for (let i = 0; i < ring.length; i += step) {
          const pt = ring[i];
          const x = (offsetX + (pt[0] - minX) * scale).toFixed(1);
          const y = (offsetY + (maxY - pt[1]) * scale).toFixed(1);
          pathParts.push(`${cmd}${x},${y}`);
          cmd = 'L';
        }
        pathParts.push('Z');
      });

      return pathParts.join(' ');
    }

    /**
     * Vẽ toàn bộ nội dung: Poster SVG Song ngữ + Bộ sưu tập ảnh + Thanh so sánh
     */
    renderAllForCountry(country, geoFeature, lang) {
      if (this.currentCountry?.id !== country?.id) {
        this.closeLightbox();
        this.stopNarration();
      }
      this.currentCountry = country;
      this.currentGeoFeature = geoFeature;
      this.lang = lang || 'vi';

      this.renderPoster(country, geoFeature, this.lang);
      this.renderComparison(country, this.lang);
      this.renderGallery(country, this.lang);

      if (this.activeLightboxData && this.lightboxEl && !this.lightboxEl.classList.contains('hidden')) {
        this.updateLightboxLanguage(this.lang);
      }
    }

    /**
     * Cập nhật tức thời toàn bộ nhãn chữ trong Poster SVG, Bộ sưu tập & Lightbox khi đổi ngôn ngữ
     */
    setLanguage(newLang) {
      this.lang = newLang;
      if (this.currentCountry) {
        this.renderPoster(this.currentCountry, this.currentGeoFeature, newLang);
        this.renderComparison(this.currentCountry, newLang);
        this.renderGallery(this.currentCountry, newLang);
      }
      if (this.activeLightboxData && this.lightboxEl && !this.lightboxEl.classList.contains('hidden')) {
        this.updateLightboxLanguage(newLang);
      }
    }

    /**
     * Tạo mã SVG cho Poster Đồ Họa Song Ngữ Tương Tác (Interactive Bilingual SVG Infographic)
     */
    buildCountryPosterSVG(country, geoFeature, lang) {
      const isVi = lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';

      const primaryName = this.escapeXml(country.name[lang]);
      const secondaryName = this.escapeXml(country.name[secLang]);
      const capitalVal = this.escapeXml(country.capital[lang]);
      const capitalSec = this.escapeXml(country.capital[secLang]);
      const continentVal = this.escapeXml(country.continent[lang]);
      const flagUrl = this.getFlagUrl(country.iso2, 320);

      const mapPath = this.geoFeatureToSvgPath(geoFeature, 25, 118, 255, 290);

      const s = country.symbols || {};
      const animalPri = this.escapeXml(this.truncateText(s.animal?.[lang] || '', 30));
      const animalSec = this.escapeXml(this.truncateText(s.animal?.[secLang] || '', 34));
      const plantPri = this.escapeXml(this.truncateText(s.plant?.[lang] || '', 30));
      const plantSec = this.escapeXml(this.truncateText(s.plant?.[secLang] || '', 34));
      const landmarkPri = this.escapeXml(this.truncateText(s.landmark?.[lang] || '', 30));
      const landmarkSec = this.escapeXml(this.truncateText(s.landmark?.[secLang] || '', 34));
      const foodPri = this.escapeXml(this.truncateText(s.food?.[lang] || '', 30));
      const foodSec = this.escapeXml(this.truncateText(s.food?.[secLang] || '', 34));

      const currencyPri = this.escapeXml(this.truncateText(country.economy?.currency?.[lang] || '', 30));
      const currencySec = this.escapeXml(this.truncateText(country.economy?.currency?.[secLang] || '', 34));
      const langPri = this.escapeXml(this.truncateText(`${country.language?.[lang] || ''} (${(isVi ? country.language?.greeting : (country.language?.greetingEn || country.language?.greeting)) || '👋'})`, 32));
      const langSec = this.escapeXml(this.truncateText(country.language?.[secLang] || '', 34));

      const areaNum = Number(country.area?.km2 || 0).toLocaleString(isVi ? 'vi-VN' : 'en-US');
      const popNum = Number(country.population?.count || 0).toLocaleString(isVi ? 'vi-VN' : 'en-US');

      const lblCapital = isVi ? 'THỦ ĐÔ / CAPITAL' : 'CAPITAL / THỦ ĐÔ';
      const lblAnimal = isVi ? 'ĐỘNG VẬT / WILDLIFE' : 'WILDLIFE / ĐỘNG VẬT';
      const lblPlant = isVi ? 'THỰC VẬT / FLORA' : 'FLORA / THỰC VẬT';
      const lblLandmark = isVi ? 'DANH THẮNG / LANDMARK' : 'LANDMARK / DANH THẮNG';
      const lblFood = isVi ? 'ẨM THỰC / CUISINE' : 'CUISINE / ẨM THỰC';
      const lblCurrency = isVi ? 'TIỀN TỆ / CURRENCY' : 'CURRENCY / TIỀN TỆ';
      const lblLanguage = isVi ? 'NGÔN NGỮ / LANGUAGE' : 'LANGUAGE / NGÔN NGỮ';
      const lblMapBox = isVi ? 'BẢN ĐỒ LÃNH THỔ' : 'COUNTRY SILHOUETTE';
      const lblArea = isVi ? `📐 Diện tích: ${areaNum} km²` : `📐 Area: ${areaNum} km²`;
      const lblPop = isVi ? `👨‍👩‍👧‍👦 Dân số: ~${popNum} người` : `👨‍👩‍👧‍👦 Population: ~${popNum}`;

      return `
      <svg viewBox="0 0 800 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${primaryName} Infographic Poster">
        <defs>
          <linearGradient id="posterBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#081A3E" />
            <stop offset="55%" stop-color="#0F295A" />
            <stop offset="100%" stop-color="#091534" />
          </linearGradient>
          <linearGradient id="mapFillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#06D6A0" />
            <stop offset="100%" stop-color="#4CC9F0" />
          </linearGradient>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#FFD166" />
            <stop offset="100%" stop-color="#FF9F1C" />
          </linearGradient>
          <filter id="mapGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#4CC9F0" flood-opacity="0.55" />
          </filter>
          <clipPath id="flagClip">
            <rect x="28" y="22" width="96" height="66" rx="10" />
          </clipPath>
        </defs>

        <!-- Nền Poster -->
        <rect width="800" height="560" rx="18" fill="url(#posterBg)" />
        <rect x="8" y="8" width="784" height="544" rx="14" fill="none" stroke="#4CC9F0" stroke-opacity="0.35" stroke-width="2" />

        <!-- Họa tiết sao trang trí -->
        <circle cx="750" cy="40" r="2.5" fill="#FFD166" opacity="0.8" />
        <circle cx="720" cy="70" r="1.8" fill="#4CC9F0" opacity="0.7" />
        <circle cx="670" cy="30" r="2" fill="#FFFFFF" opacity="0.6" />

        <!-- HEADER: QUỐC KỲ + TÊN NƯỚC SONG NGỮ + THỦ ĐÔ -->
        <g>
          <rect x="26" y="20" width="100" height="70" rx="12" fill="#1E3A8A" stroke="#FFD166" stroke-width="2.5" />
          <image href="${flagUrl}" x="28" y="22" width="96" height="66" preserveAspectRatio="xMidYMid slice" clip-path="url(#flagClip)" />

          <text x="142" y="50" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="28" font-weight="800" fill="#FFFFFF">
            ${primaryName}
          </text>
          <text x="142" y="75" font-family="'Nunito', sans-serif" font-size="15" font-weight="700" fill="#FFD166">
            🌐 ${secondaryName}  •  📍 ${continentVal} (${this.escapeXml(country.id)})
          </text>

          <!-- Huy hiệu Thủ đô góc phải trên -->
          <rect x="530" y="22" width="244" height="66" rx="14" fill="#132D62" stroke="#FFD166" stroke-width="2" />
          <text x="548" y="44" font-family="'Nunito', sans-serif" font-size="11" font-weight="800" fill="#4CC9F0">
            🏛️ ${lblCapital}
          </text>
          <text x="548" y="65" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="18" font-weight="800" fill="#FFD166">
            ${this.truncateText(capitalVal, 22)}
          </text>
          <text x="548" y="81" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">
            (${this.truncateText(capitalSec, 26)})
          </text>
        </g>

        <!-- CỘT TRÁI: HÌNH DÁNG BẢN ĐỒ GEOJSON QUỐC GIA -->
        <g>
          <rect x="25" y="106" width="255" height="328" rx="16" fill="#0A193C" stroke="#4CC9F0" stroke-opacity="0.5" stroke-width="1.8" />
          <!-- Lưới tọa độ nhẹ -->
          <line x1="25" y1="215" x2="280" y2="215" stroke="#4CC9F0" stroke-opacity="0.12" stroke-dasharray="4 4" />
          <line x1="25" y1="325" x2="280" y2="325" stroke="#4CC9F0" stroke-opacity="0.12" stroke-dasharray="4 4" />
          <line x1="152" y1="106" x2="152" y2="434" stroke="#4CC9F0" stroke-opacity="0.12" stroke-dasharray="4 4" />

          <text x="152" y="128" text-anchor="middle" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="800" fill="#4CC9F0">
            🗺️ ${lblMapBox}
          </text>

          ${
            mapPath
              ? `<path d="${mapPath}" fill="url(#mapFillGrad)" stroke="#FFD166" stroke-width="2" stroke-linejoin="round" filter="url(#mapGlow)" />`
              : `<circle cx="152" cy="265" r="58" fill="url(#mapFillGrad)" stroke="#FFD166" stroke-width="2" />`
          }

          <!-- Ngôi sao đánh dấu tâm quốc gia -->
          <circle cx="152" cy="268" r="6" fill="#FF6B6B" stroke="#FFFFFF" stroke-width="2" />
          <text x="152" y="420" text-anchor="middle" font-family="'Nunito', sans-serif" font-size="12" font-weight="700" fill="#DBEAFE">
            🧭 Lat: ${Number(country.lat).toFixed(1)}° • Lng: ${Number(country.lng).toFixed(1)}°
          </text>
        </g>

        <!-- CỘT PHẢI: 6 THẺ ĐỒ HỌA BIỂU TƯỢNG SONG NGỮ -->
        <!-- 1. Động vật biểu tượng -->
        <g class="poster-interactive-card" data-card="animal" style="cursor:pointer">
          <rect x="296" y="106" width="232" height="102" rx="14" fill="#132B5E" stroke="#FFD166" stroke-width="1.8" />
          <circle cx="332" cy="157" r="24" fill="#1E3F82" stroke="#FFD166" stroke-width="1.5" />
          <text x="332" y="166" text-anchor="middle" font-size="26">${this.escapeXml(s.animal?.emoji || '🐾')}</text>
          <text x="366" y="132" font-family="'Nunito', sans-serif" font-size="10.5" font-weight="800" fill="#FFD166">${lblAnimal}</text>
          <text x="366" y="156" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="15" font-weight="800" fill="#FFFFFF">${animalPri}</text>
          <text x="366" y="177" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">${animalSec}</text>
        </g>

        <!-- 2. Thực vật biểu tượng -->
        <g class="poster-interactive-card" data-card="plant" style="cursor:pointer">
          <rect x="542" y="106" width="232" height="102" rx="14" fill="#132B5E" stroke="#06D6A0" stroke-width="1.8" />
          <circle cx="578" cy="157" r="24" fill="#103E4E" stroke="#06D6A0" stroke-width="1.5" />
          <text x="578" y="166" text-anchor="middle" font-size="26">${this.escapeXml(s.plant?.emoji || '🌸')}</text>
          <text x="612" y="132" font-family="'Nunito', sans-serif" font-size="10.5" font-weight="800" fill="#06D6A0">${lblPlant}</text>
          <text x="612" y="156" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="15" font-weight="800" fill="#FFFFFF">${plantPri}</text>
          <text x="612" y="177" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">${plantSec}</text>
        </g>

        <!-- 3. Danh lam thắng cảnh -->
        <g class="poster-interactive-card" data-card="landmark" style="cursor:pointer">
          <rect x="296" y="219" width="232" height="102" rx="14" fill="#132B5E" stroke="#4CC9F0" stroke-width="1.8" />
          <circle cx="332" cy="270" r="24" fill="#143C6E" stroke="#4CC9F0" stroke-width="1.5" />
          <text x="332" y="279" text-anchor="middle" font-size="26">${this.escapeXml(s.landmark?.emoji || '🏞️')}</text>
          <text x="366" y="245" font-family="'Nunito', sans-serif" font-size="10.5" font-weight="800" fill="#4CC9F0">${lblLandmark}</text>
          <text x="366" y="269" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="15" font-weight="800" fill="#FFFFFF">${landmarkPri}</text>
          <text x="366" y="290" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">${landmarkSec}</text>
        </g>

        <!-- 4. Ẩm thực đặc trưng -->
        <g class="poster-interactive-card" data-card="food" style="cursor:pointer">
          <rect x="542" y="219" width="232" height="102" rx="14" fill="#132B5E" stroke="#FF6B6B" stroke-width="1.8" />
          <circle cx="578" cy="270" r="24" fill="#482344" stroke="#FF6B6B" stroke-width="1.5" />
          <text x="578" y="279" text-anchor="middle" font-size="26">${this.escapeXml(s.food?.emoji || '🍜')}</text>
          <text x="612" y="245" font-family="'Nunito', sans-serif" font-size="10.5" font-weight="800" fill="#FF6B6B">${lblFood}</text>
          <text x="612" y="269" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="15" font-weight="800" fill="#FFFFFF">${foodPri}</text>
          <text x="612" y="290" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">${foodSec}</text>
        </g>

        <!-- 5. Tiền tệ & Kinh tế -->
        <g class="poster-interactive-card" data-card="currency" style="cursor:pointer">
          <rect x="296" y="332" width="232" height="102" rx="14" fill="#132B5E" stroke="#9B5DE5" stroke-width="1.8" />
          <circle cx="332" cy="383" r="24" fill="#2E225C" stroke="#9B5DE5" stroke-width="1.5" />
          <text x="332" y="392" text-anchor="middle" font-size="25">💰</text>
          <text x="366" y="358" font-family="'Nunito', sans-serif" font-size="10.5" font-weight="800" fill="#C084FC">${lblCurrency}</text>
          <text x="366" y="382" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="14.5" font-weight="800" fill="#FFFFFF">${currencyPri}</text>
          <text x="366" y="403" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">${currencySec}</text>
        </g>

        <!-- 6. Ngôn ngữ & Lời chào -->
        <g class="poster-interactive-card" data-card="language" style="cursor:pointer">
          <rect x="542" y="332" width="232" height="102" rx="14" fill="#132B5E" stroke="#F15BB5" stroke-width="1.8" />
          <circle cx="578" cy="383" r="24" fill="#461E47" stroke="#F15BB5" stroke-width="1.5" />
          <text x="578" y="392" text-anchor="middle" font-size="25">🗣️</text>
          <text x="612" y="358" font-family="'Nunito', sans-serif" font-size="10.5" font-weight="800" fill="#F472B6">${lblLanguage}</text>
          <text x="612" y="382" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="14.5" font-weight="800" fill="#FFFFFF">${langPri}</text>
          <text x="612" y="403" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">${langSec}</text>
        </g>

        <!-- THANH CHÂN POSTER: DIỆN TÍCH, DÂN SỐ & SỰ THẬT THÚ VỊ -->
        <g>
          <rect x="25" y="448" width="365" height="44" rx="12" fill="#0F2A56" stroke="#06D6A0" stroke-width="1.5" />
          <text x="42" y="475" font-family="'Nunito', sans-serif" font-size="13.5" font-weight="800" fill="#06D6A0">
            ${this.escapeXml(lblArea)}
          </text>

          <rect x="408" y="448" width="366" height="44" rx="12" fill="#0F2A56" stroke="#FFD166" stroke-width="1.5" />
          <text x="425" y="475" font-family="'Nunito', sans-serif" font-size="13.5" font-weight="800" fill="#FFD166">
            ${this.escapeXml(lblPop)}
          </text>

          <rect x="25" y="502" width="749" height="40" rx="10" fill="url(#goldGrad)" />
          <text x="400" y="527" text-anchor="middle" font-family="'Nunito', sans-serif" font-size="13" font-weight="800" fill="#07223B">
            💡 ${this.escapeXml(this.truncateText(country.funFact?.[lang] || '', 92))}
          </text>
        </g>
      </svg>`;
    }

    bindPosterCardClicks(containerEl, country) {
      if (!containerEl || !country || typeof containerEl.querySelectorAll !== 'function') return;
      const cards = containerEl.querySelectorAll('.poster-interactive-card');
      cards.forEach(cardEl => {
        cardEl.addEventListener('click', () => {
          const type = cardEl.getAttribute('data-card');
          this.speakPosterCard(country, type);
        });
      });
    }

    renderPoster(country, geoFeature, lang) {
      if (!this.posterWrapEl || !country) return;
      this.posterWrapEl.innerHTML = this.buildCountryPosterSVG(country, geoFeature, lang);
      // Cho phép học sinh bấm vào từng ô biểu tượng trong Poster SVG để nghe đọc!
      this.bindPosterCardClicks(this.posterWrapEl, country);
    }

    speakPosterCard(country, type) {
      if (!country || !window.VoiceNarrator) return;
      const s = country.symbols || {};
      const nameVi = country.name?.vi || '';
      const nameEn = country.name?.en || '';
      let payload = null;
      if (type === 'animal') {
        payload = {
          vi: `Động vật biểu tượng của ${nameVi} là ${s.animal?.vi || ''}.`,
          en: `The national animal of ${nameEn} is ${s.animal?.en || ''}.`
        };
      } else if (type === 'plant') {
        payload = {
          vi: `Thực vật biểu tượng của ${nameVi} là ${s.plant?.vi || ''}.`,
          en: `The national plant of ${nameEn} is ${s.plant?.en || ''}.`
        };
      } else if (type === 'landmark') {
        payload = {
          vi: `Danh lam thắng cảnh nổi tiếng của ${nameVi} là ${s.landmark?.vi || ''}.`,
          en: `The famous landmark of ${nameEn} is ${s.landmark?.en || ''}.`
        };
      } else if (type === 'food') {
        payload = {
          vi: `Ẩm thực đặc trưng của ${nameVi} là ${s.food?.vi || ''}.`,
          en: `The famous traditional food of ${nameEn} is ${s.food?.en || ''}.`
        };
      } else if (type === 'currency') {
        payload = {
          vi: `Đồng tiền của ${nameVi} là ${country.economy?.currency?.vi || ''}. ${country.economy?.vi || ''}`,
          en: `The currency of ${nameEn} is ${country.economy?.currency?.en || ''}. ${country.economy?.en || ''}`
        };
      } else if (type === 'language') {
        const greetVi = country.language?.greeting || '';
        const greetEn = country.language?.greetingEn || greetVi;
        payload = {
          vi: `Người dân ${nameVi} nói ${country.language?.vi || ''}. Câu chào thân thuộc là: ${greetVi}`,
          en: `People in ${nameEn} speak ${country.language?.en || ''}. Their friendly greeting is: ${greetEn}`
        };
      }
      if (payload) {
        this.narrate(payload);
      }
    }

    /**
     * Thanh So Sánh Trực Quan Diện Tích & Dân Số Dành Cho Học Sinh Tiểu Học
     */
    renderComparison(country, lang) {
      if (!this.comparisonBodyEl || !country) return;
      const isVi = lang === 'vi';
      const areaKm2 = Math.max(1, Number(country.area?.km2 || 1000));
      const popCount = Math.max(100, Number(country.population?.count || 100000));

      const vnArea = 331212;
      const vnPop = 100300000;

      // Tính tỉ lệ so với Việt Nam
      const areaRatio = areaKm2 / vnArea;
      const popRatio = popCount / vnPop;

      // Quy đổi sang phần trăm thanh bar (log scale để nước nhỏ và nước lớn đều hiển thị đẹp)
      const areaBarPct = Math.min(100, Math.max(10, Math.round((Math.log10(areaKm2) / Math.log10(17100000)) * 100)));
      const popBarPct = Math.min(100, Math.max(10, Math.round((Math.log10(popCount) / Math.log10(1450000000)) * 100)));

      let areaCompareVi = '';
      let areaCompareEn = '';
      if (country.id === 'VNM') {
        areaCompareVi = '🇻🇳 Đây chính là quê hương Việt Nam thân yêu với hình chữ S trải dài từ Bắc vào Nam!';
        areaCompareEn = '🇻🇳 This is S-shaped Vietnam, stretching along the eastern coast of Southeast Asia!';
      } else if (areaRatio >= 1.2) {
        areaCompareVi = `✈️ Rộng gấp khoảng ${areaRatio.toFixed(1)} lần diện tích Việt Nam!`;
        areaCompareEn = `✈️ About ${areaRatio.toFixed(1)} times larger in area than Vietnam!`;
      } else if (areaRatio >= 0.8) {
        areaCompareVi = '🗺️ Có diện tích gần tương đương với đất nước Việt Nam!';
        areaCompareEn = '🗺️ Roughly similar in size to Vietnam!';
      } else {
        areaCompareVi = `🏝️ Bằng khoảng ${(areaRatio * 100).toFixed(1)}% diện tích của Việt Nam.`;
        areaCompareEn = `🏝️ About ${(areaRatio * 100).toFixed(1)}% the area of Vietnam.`;
      }

      let popCompareVi = '';
      let popCompareEn = '';
      if (country.id === 'VNM') {
        popCompareVi = '👨‍👩‍👧‍👦 Việt Nam có hơn 100 triệu người thuộc 54 dân tộc anh em đoàn kết!';
        popCompareEn = '👨‍👩‍👧‍👦 Home to over 100 million people across 54 brotherly ethnic groups!';
      } else if (popRatio >= 1.2) {
        popCompareVi = `👨‍👩‍👧‍👦 Đông dân gấp khoảng ${popRatio.toFixed(1)} lần dân số Việt Nam!`;
        popCompareEn = `👨‍👩‍👧‍👦 About ${popRatio.toFixed(1)} times the population of Vietnam!`;
      } else if (popRatio >= 0.8) {
        popCompareVi = '👨‍👩‍👧‍👦 Có quy mô dân số gần bằng với Việt Nam (~100 triệu người)!';
        popCompareEn = '👨‍👩‍👧‍👦 Similar population size to Vietnam (~100 million people)!';
      } else {
        popCompareVi = `👨‍👩‍👧‍👦 Dân số bằng khoảng ${(popRatio * 100).toFixed(1)}% dân số Việt Nam.`;
        popCompareEn = `👨‍👩‍👧‍👦 Population is about ${(popRatio * 100).toFixed(1)}% of Vietnam's population.`;
      }

      const areaNumStr = areaKm2.toLocaleString(isVi ? 'vi-VN' : 'en-US');
      const popNumStr = popCount.toLocaleString(isVi ? 'vi-VN' : 'en-US');

      this.comparisonBodyEl.innerHTML = `
        <div class="comp-row">
          <div class="comp-row-header">
            <span>🗺️ ${isVi ? 'Quy mô Diện tích' : 'Land Area Scale'}</span>
            <span>${areaNumStr} km²</span>
          </div>
          <div class="comp-bar-track">
            <div class="comp-bar-fill" style="width: ${areaBarPct}%"></div>
          </div>
          <div class="comp-kid-note">${isVi ? areaCompareVi : areaCompareEn}</div>
        </div>
        <div class="comp-row">
          <div class="comp-row-header">
            <span>👨‍👩‍👧‍👦 ${isVi ? 'Quy mô Dân số' : 'Population Scale'}</span>
            <span>~${popNumStr} ${isVi ? 'người' : 'people'}</span>
          </div>
          <div class="comp-bar-track">
            <div class="comp-bar-fill pop-fill" style="width: ${popBarPct}%"></div>
          </div>
          <div class="comp-kid-note">${isVi ? popCompareVi : popCompareEn}</div>
        </div>
      `;

      // Lưu câu thuyết minh so sánh để nút loa đọc
      this.currentComparisonSpeech = {
        vi: `Diện tích của ${country.name.vi} khoảng ${areaKm2.toLocaleString('vi-VN')} ki lô mét vuông. ${areaCompareVi} Dân số nơi đây có khoảng ${popCount.toLocaleString('vi-VN')} người. ${popCompareVi}`,
        en: `${country.name.en} covers an area of ${areaKm2.toLocaleString('en-US')} square kilometers. ${areaCompareEn} Its population is about ${popCount.toLocaleString('en-US')} people. ${popCompareEn}`
      };
    }

    /**
     * Chuẩn bị danh sách các mục trong Bộ Sưu Tập Hình Ảnh Song Ngữ
     * (Kết hợp country.gallery + các biểu tượng Động vật, Thực vật, Danh thắng, Ẩm thực)
     */
    buildGalleryItems(country) {
      const items = [];
      const existing = Array.isArray(country.gallery) ? country.gallery : [];
      const seenTypes = new Set();

      existing.forEach(g => {
        if (!g || !g.title) return;
        seenTypes.add(g.type);
        items.push({
          type: g.type || 'landmark',
          emoji: g.emoji || '🌟',
          title: {
            vi: g.title.vi || country.name.vi,
            en: g.title.en || country.name.en
          },
          caption: {
            vi: g.caption?.vi || '',
            en: g.caption?.en || ''
          },
          wikiQuery: g.wikiQuery || ''
        });
      });

      const s = country.symbols || {};

      // Bổ sung đủ 4 khía cạnh trực quan nếu gallery gốc có ít mục
      if (!seenTypes.has('landmark') && s.landmark) {
        items.push({
          type: 'landmark',
          emoji: s.landmark.emoji || '🏞️',
          title: { vi: s.landmark.vi, en: s.landmark.en },
          caption: {
            vi: `Công trình và danh lam thắng cảnh biểu tượng nổi tiếng của ${country.name.vi}, thu hút du khách khắp thế giới.`,
            en: `Iconic landmark and natural wonder of ${country.name.en}, admired by visitors around the world.`
          },
          wikiQuery: this.extractPrimaryWikiQuery(s.landmark.en, country.name.en)
        });
      }

      if (!seenTypes.has('animal') && s.animal) {
        items.push({
          type: 'animal',
          emoji: s.animal.emoji || '🐾',
          title: { vi: s.animal.vi, en: s.animal.en },
          caption: {
            vi: `Loài động vật quý giá đại diện cho thiên nhiên hoang dã và sức sống của đất nước ${country.name.vi}.`,
            en: `Precious wildlife species representing the natural heritage and spirit of ${country.name.en}.`
          },
          wikiQuery: this.extractPrimaryWikiQuery(s.animal.en, '')
        });
      }

      if (!seenTypes.has('food') && s.food) {
        items.push({
          type: 'food',
          emoji: s.food.emoji || '🍜',
          title: { vi: s.food.vi, en: s.food.en },
          caption: {
            vi: `Món ăn truyền thống thơm ngon mang đậm hương vị văn hóa ẩm thực của người dân ${country.name.vi}.`,
            en: `Delicious traditional dish showcasing the rich culinary heritage of ${country.name.en}.`
          },
          wikiQuery: this.extractPrimaryWikiQuery(s.food.en, '')
        });
      }

      if (!seenTypes.has('plant') && s.plant) {
        items.push({
          type: 'plant',
          emoji: s.plant.emoji || '🌸',
          title: { vi: s.plant.vi, en: s.plant.en },
          caption: {
            vi: `Loài hoa và cây cối biểu tượng tô điểm cho vẻ đẹp thiên nhiên tươi đẹp của ${country.name.vi}.`,
            en: `Symbolic flower and plant celebrating the natural beauty of ${country.name.en}.`
          },
          wikiQuery: this.extractPrimaryWikiQuery(s.plant.en, '')
        });
      }

      return items;
    }

    extractPrimaryWikiQuery(rawEnText, fallbackSuffix = '') {
      if (!rawEnText) return fallbackSuffix.replace(/\s+/g, '_');
      // Lấy cụm từ chính đầu tiên trước dấu gạch ngang, dấu phẩy, dấu & hoặc ngoặc đơn
      const firstPart = rawEnText.split(/\s+[-–—]\s+|[,&/()]/)[0].trim();
      return firstPart.replace(/\s+/g, '_');
    }

    /**
     * Vẽ Tranh Minh Họa SVG Song Ngữ cho từng thẻ Gallery (hiển thị tức thì & khi offline)
     */
    buildCardIllustrationSVG(item, country, lang) {
      const isVi = lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const typeInfo = TYPE_LABELS[item.type] || TYPE_LABELS.landmark;
      const priTitle = this.escapeXml(this.truncateText(item.title[lang], 32));
      const secTitle = this.escapeXml(this.truncateText(item.title[secLang], 38));
      const countryLabel = this.escapeXml(`${country.name[lang]} (${country.name[secLang]})`);

      return `
      <svg viewBox="0 0 480 240" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cardGrad_${item.type}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0E275C" />
            <stop offset="100%" stop-color="#1E1B4B" />
          </linearGradient>
        </defs>
        <rect width="480" height="240" fill="url(#cardGrad_${item.type})" />
        <circle cx="410" cy="45" r="75" fill="${typeInfo.color}" opacity="0.14" />
        <circle cx="70" cy="195" r="65" fill="#FFD166" opacity="0.1" />
        <circle cx="240" cy="95" r="46" fill="rgba(255,255,255,0.08)" stroke="${typeInfo.color}" stroke-width="2" />
        <text x="240" y="112" text-anchor="middle" font-size="48">${this.escapeXml(item.emoji || '🌟')}</text>
        <text x="240" y="168" text-anchor="middle" font-family="'Baloo 2', 'Nunito', sans-serif" font-size="20" font-weight="800" fill="#FFFFFF">
          ${priTitle}
        </text>
        <text x="240" y="192" text-anchor="middle" font-family="'Nunito', sans-serif" font-size="13.5" font-weight="700" fill="#FFD166">
          ${secTitle}
        </text>
        <text x="240" y="218" text-anchor="middle" font-family="'Nunito', sans-serif" font-size="11.5" font-weight="600" fill="#93C5FD">
          📍 ${countryLabel}
        </text>
      </svg>`;
    }

    /**
     * Tải ảnh thực tế từ Wikipedia REST API có bộ nhớ đệm
     */
    async fetchWikipediaImage(wikiQuery) {
      if (!wikiQuery) return null;
      const cleanQuery = encodeURIComponent(wikiQuery.trim().replace(/\s+/g, '_'));
      if (this.wikiCache.has(cleanQuery)) {
        return this.wikiCache.get(cleanQuery);
      }

      try {
        const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${cleanQuery}`);
        if (!res.ok) {
          this.wikiCache.set(cleanQuery, null);
          return null;
        }
        const data = await res.json();
        const imgUrl = data.originalimage?.source || data.thumbnail?.source || null;
        const result = imgUrl
          ? {
              imgUrl: data.thumbnail?.source || imgUrl,
              highResUrl: imgUrl,
              extractEn: data.extract || ''
            }
          : null;
        this.wikiCache.set(cleanQuery, result);
        return result;
      } catch (err) {
        return null;
      }
    }

    /**
     * Render danh sách Thẻ Hình Ảnh Song Ngữ (Mỗi thẻ hiển thị ảnh minh họa hoạt hình riêng biệt của thẻ đó)
     */
    renderGallery(country, lang) {
      if (!this.galleryGridEl || !country) return;
      const isVi = lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const items = this.buildGalleryItems(country);

      this.slides = [];
      this.galleryGridEl.innerHTML = '';

      const mapTypeToCardKey = {
        landmark: 'landmark',
        animal: 'animal',
        food: 'food',
        plant: 'plant',
        culture: 'ethnicity'
      };

      const seenCardKeyCount = new Map();

      items.forEach((item, idx) => {
        const typeMeta = TYPE_LABELS[item.type] || TYPE_LABELS.landmark;
        const baseCardKey = mapTypeToCardKey[item.type] || 'landmark';
        const occurrence = (seenCardKeyCount.get(baseCardKey) || 0) + 1;
        seenCardKeyCount.set(baseCardKey, occurrence);
        const isDuplicateCardType = occurrence > 1;
        // Với các quốc gia có 2 mục cùng type (ví dụ 2 landmark: ATA, ARG, AUS, AUT, VAT),
        // dùng ảnh minh họa khác (area/story) và mở đúng Lightbox của mục đó thay vì mở trùng thẻ 1
        const visualCardKey = isDuplicateCardType
          ? (occurrence === 2 ? 'area' : 'story')
          : baseCardKey;

        const cardPaths = window.NanoBananaCartoon
          ? window.NanoBananaCartoon.getCardImagePaths(country, visualCardKey)
          : {
              primaryPath: `assets/cards/${country.id}/${visualCardKey}.webp`,
              svgPath: `assets/cards/${country.id}/story.webp`,
              groupPath: `assets/cards/${country.id}/story.webp`
            };
        const fallbackImgPath = cardPaths.groupPath || cardPaths.svgPath || `assets/cards/${country.id}/story.webp`;

        const cardEl = document.createElement('article');
        cardEl.className = 'gallery-card';
        const mediaId = `gallery-media-${this.escapeXml(country.id)}-${idx}`;
        const secFlagHtml = isVi ? FLAG_SVG.gb : FLAG_SVG.vn;

        cardEl.innerHTML = `
          <div class="gallery-media-box" id="${mediaId}" title="${isVi ? 'Bấm để xem Tranh Minh Họa Hoạt Hình chi tiết' : 'Click to open Cartoon Illustration modal'}">
            <img class="gallery-card-img" src="${this.escapeXml(cardPaths.primaryPath)}" alt="${this.escapeXml(item.title[lang])}" loading="lazy" />
            <span class="gallery-type-pill">${this.escapeXml(typeMeta[lang])}</span>
            <span class="gallery-source-pill">🎨 ${isVi ? 'Tranh Minh Họa' : 'Illustrated Art'}</span>
          </div>
          <div class="gallery-card-body">
            <div class="gallery-card-header">
              <div>
                <h4 class="gallery-title-primary">${this.escapeXml(item.emoji)} ${this.escapeXml(item.title[lang])}</h4>
                <p class="gallery-title-secondary gallery-detail-extra hidden">${secFlagHtml} ${this.escapeXml(item.title[secLang])}</p>
              </div>
              <button type="button" class="card-speaker-btn btn-gallery-item-speak btn-listen-full">
                🔊 ${isVi ? 'Nghe Full' : 'Listen Full'}
              </button>
            </div>
            <p class="gallery-caption-primary kptg-summary">${this.escapeXml(item.caption[lang])}</p>
            <p class="gallery-caption-secondary gallery-detail-extra hidden">${this.escapeXml(item.caption[secLang])}</p>
            <button type="button" class="kptg-toggle-detail" aria-expanded="false">${isVi ? 'Xem thêm ▾' : 'More ▾'}</button>
          </div>
        `;

        const imgEl = cardEl.querySelector('.gallery-card-img');
        if (imgEl && typeof imgEl.addEventListener === 'function') {
          let triedFallback = false;
          imgEl.addEventListener('error', () => {
            if (!triedFallback && fallbackImgPath && imgEl.src !== fallbackImgPath) {
              triedFallback = true;
              imgEl.src = fallbackImgPath;
            }
          });
        }

        const speechPayload = {
          vi: item.caption.vi || `${item.title.vi} tại ${country.name.vi}.`,
          en: item.caption.en || `${item.title.en} in ${country.name.en}.`
        };

        const speakBtn = cardEl.querySelector('.btn-gallery-item-speak');
        if (speakBtn) {
          speakBtn.addEventListener('click', e => {
            e.stopPropagation();
            if (window.VoiceNarrator) {
              this.narrate(speechPayload);
            }
          });
        }

        const toggleDetailBtn = cardEl.querySelector('.kptg-toggle-detail');
        if (toggleDetailBtn && typeof toggleDetailBtn.addEventListener === 'function') {
          let expanded = false;
          toggleDetailBtn.addEventListener('click', e => {
            e.stopPropagation();
            expanded = !expanded;
            const summaryEl = cardEl.querySelector('.gallery-caption-primary');
            summaryEl?.classList?.toggle('expanded', expanded);
            const titleSecEl = cardEl.querySelector('.gallery-title-secondary');
            titleSecEl?.classList?.toggle('hidden', !expanded);
            const captionSecEl = cardEl.querySelector('.gallery-caption-secondary');
            captionSecEl?.classList?.toggle('hidden', !expanded);
            toggleDetailBtn.setAttribute?.('aria-expanded', expanded ? 'true' : 'false');
            toggleDetailBtn.textContent = isVi
              ? (expanded ? 'Thu gọn ▴' : 'Xem thêm ▾')
              : (expanded ? 'Less ▴' : 'More ▾');
          });
        }

        const slide = { isSvgMarkup: false, imgUrl: cardPaths.primaryPath,
          fallbackImgUrl: fallbackImgPath, typeBadge: typeMeta, title: item.title,
          caption: item.caption, speechPayload, slideIndex: this.slides.length };
        this.slides.push(slide);
        cardEl.addEventListener('click', () => {
          if (window.NanoBananaCartoon && !isDuplicateCardType) {
            window.NanoBananaCartoon.openCardModal(country, baseCardKey);
          } else {
            this.openLightbox(slide);
          }
        });

        this.galleryGridEl.appendChild(cardEl);
      });
    }

    /**
     * Mở hộp phóng to Lightbox (hỗ trợ cả Ảnh thực tế, Quốc kỳ & SVG Poster)
     */
    openLightbox(data) {
      if (!this.lightboxEl) return;
      this.closeLightbox();
      window.GeographyLessons?.cancelPendingNarration();
      this.lightboxExpanded = false;
      this.activeLightboxData = {
        ...data,
        speechPayload: data.speechPayload || {
          vi: `${data.title.vi}. ${data.caption.vi}`,
          en: `${data.title.en}. ${data.caption.en}`
        }
      };

      this.updateLightboxLanguage(this.lang);
      window.EarthFX?.play('open');
      this.lightboxEl.classList.remove('hidden');

      // Tự động thuyết minh bức ảnh khi phóng to
      if (window.VoiceNarrator && window.VoiceNarrator.autoNarrate) {
        this.speakLightbox(false);
      }
    }

    narrate(payload, forceSpeak = true) {
      if (!window.VoiceNarrator) return;
      window.GeographyLessons?.cancelPendingNarration();
      window.VoiceNarrator.speakBilingual(payload, { startIndex: 0, forceSpeak });
      this.narrationPayload = window.VoiceNarrator.currentPayload;
    }

    stopNarration() {
      const narrator = window.VoiceNarrator;
      if (this.narrationPayload && narrator?.currentPayload === this.narrationPayload) narrator.stop();
      this.narrationPayload = null;
    }

    speakLightbox(forceSpeak = true) {
      if (!this.activeLightboxData || !this.lightboxEl || this.lightboxEl.classList.contains('hidden')) return;
      this.narrate(this.activeLightboxData.speechPayload, forceSpeak);
      this.lightboxNarrationPayload = this.narrationPayload;
    }

    updateLightboxLanguage(lang) {
      if (!this.activeLightboxData) return;
      const isVi = lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const d = this.activeLightboxData;

      if (this.lightboxMediaWrap) {
        if (d.imgUrl) {
          this.lightboxMediaWrap.innerHTML = '';
          const img = document.createElement('img');
          img.src = d.imgUrl;
          img.alt = d.title?.[lang] || '';
          const fallbackUrl =
            d.fallbackImgUrl ||
            (this.currentCountry ? `assets/cards/${this.currentCountry.id}/story.webp` : '');
          let fallbackTried = false;
          img.addEventListener('error', () => {
            if (!fallbackTried && fallbackUrl && img.src !== fallbackUrl) {
              fallbackTried = true;
              img.src = fallbackUrl;
            } else if (this.currentCountry) {
              this.lightboxMediaWrap.innerHTML = this.buildCardIllustrationSVG(
                { type: 'landmark', emoji: '🖼️', title: d.title || { vi: '', en: '' } },
                this.currentCountry,
                lang
              );
            }
          });
          this.lightboxMediaWrap.appendChild(img);
        } else if (d.isSvgMarkup && d.svgMarkup) {
          // Nếu đang phóng to Poster của quốc gia thì vẽ lại đúng ngôn ngữ mới và gắn lại sự kiện click!
          if (this.currentCountry && (d.isCountryPoster || d.title?.en?.includes('Infographic Poster'))) {
            this.lightboxMediaWrap.innerHTML = this.buildCountryPosterSVG(
              this.currentCountry,
              this.currentGeoFeature,
              lang
            );
            this.bindPosterCardClicks(this.lightboxMediaWrap, this.currentCountry);
          } else {
            this.lightboxMediaWrap.innerHTML = d.svgMarkup;
          }
        }
      }

      if (this.lightboxTypeBadge && d.typeBadge) {
        this.lightboxTypeBadge.textContent = d.typeBadge[lang] || d.typeBadge.vi;
      }
      if (this.lightboxTitlePrimary) {
        this.lightboxTitlePrimary.textContent = d.title[lang] || '';
      }
      if (this.lightboxTitleSecondary) {
        this.lightboxTitleSecondary.textContent = '';
        this.lightboxTitleSecondary.classList?.add('hidden');
      }
      if (this.lightboxCaptionPrimary) {
        this.lightboxCaptionPrimary.textContent = d.caption[lang] || '';
      }
      if (this.lightboxCaptionSecondary) {
        this.lightboxCaptionSecondary.textContent = d.caption[secLang] || '';
      }
      this.applyLightboxDetailState(lang);
    }

    closeLightbox() {
      if (!this.lightboxEl) return;
      const narrator = window.VoiceNarrator;
      if (this.lightboxNarrationPayload && narrator?.currentPayload === this.lightboxNarrationPayload) narrator.stop();
      if (this.narrationPayload === this.lightboxNarrationPayload) this.narrationPayload = null;
      this.lightboxNarrationPayload = null;
      this.lightboxExpanded = false;
      this.lightboxEl.classList.add('hidden');
      this.activeLightboxData = null;
    }
  }

  window.BilingualGallery = new BilingualGalleryManager();
})();
