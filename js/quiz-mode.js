/**
 * ============================================================================
 * WORLD GEOGRAPHY & CULTURE QUIZ MODULE (js/quiz-mode.js)
 * Trò chơi "Đố Vui Thám Hiểm Địa Lý" tương tác trực tiếp với Quả Địa Cầu 3D:
 * - Đa chủ đề Địa lý: Thủ đô & Quốc kỳ, Kỳ quan & Ẩm thực, Quy mô Diện tích/Dân số,
 *   Ngôn ngữ/Lời chào & Tiền tệ, Sự thật kỳ thú, Thiên nhiên & Động vật.
 * - Hỗ trợ lọc chủ đề câu hỏi và chế độ "Ôn tập theo Bài Học Địa Lý".
 * ============================================================================
 */

(function () {
  'use strict';

  const RANKS = [
    { minScore: 0,   vi: '🏅 Cấp bậc: Tân Binh Địa Lý',          en: '🏅 Rank: Geography Rookie' },
    { minScore: 30,  vi: '🌟 Cấp bậc: Nhà Thám Hiểm Nhí',        en: '🌟 Rank: Little Explorer' },
    { minScore: 70,  vi: '🚀 Cấp bậc: Thuyền Trưởng Địa Cầu',    en: '🚀 Rank: Captain Globe' },
    { minScore: 120, vi: '👑 Cấp bậc: Bậc Thầy Địa Lý 3D',       en: '👑 Rank: 3D Geography Master' }
  ];

  // Danh sách các quốc gia tiêu biểu ưu tiên xuất hiện trong câu đố cho học sinh tiểu học
  const PRIORITY_QUIZ_IDS = [
    'VNM', 'USA', 'JPN', 'FRA', 'AUS', 'BRA', 'EGY', 'KEN', 'CHN', 'IND',
    'GBR', 'CAN', 'KOR', 'THA', 'SGP', 'IDN', 'MYS', 'PHL', 'DEU', 'ITA',
    'ESP', 'RUS', 'MEX', 'ARG', 'ZAF', 'NZL', 'CHE', 'NLD', 'GRC', 'TUR',
    'PER', 'CHL', 'COL', 'MDG', 'MAR', 'NGA', 'ETH', 'SAU', 'ARE', 'NPL',
    'NOR', 'SWE', 'FIN', 'ISL', 'POL', 'UKR', 'AUT', 'BEL', 'PRT', 'IRL',
    'CUB', 'JAM', 'CRI', 'PAN', 'FJI', 'PNG', 'MNG', 'KHM', 'LAO', 'MMR'
  ];

  // 6 lãnh thổ đặc biệt / không có dân cư thường trú — loại khỏi pool ngẫu nhiên "Tất cả"
  const EXCLUDED_RANDOM_QUIZ_IDS = new Set(['ATA', 'ATC', 'HMD', 'KAS', 'ATF', 'SGS']);

  // Các bí danh quốc gia/tính từ quốc tịch thường gặp để che khỏi câu đố tránh lộ đáp án
  const EXTRA_MASK_ALIASES = {
    USA: ['United States', 'America', 'American', 'Hoa Kỳ', 'Mỹ', 'nước Mỹ', 'US', 'U.S.'],
    GBR: ['United Kingdom', 'Britain', 'British', 'England', 'English', 'Scotland', 'Scottish', 'Wales', 'Welsh', 'Vương quốc Anh', 'nước Anh', 'UK'],
    RUS: ['Russia', 'Russian', 'Liên bang Nga', 'nước Nga', 'Nga'],
    CHN: ['China', 'Chinese', 'Trung Hoa', 'Trung Quốc'],
    JPN: ['Japan', 'Japanese', 'Nhật Bản', 'Nhật'],
    KOR: ['South Korea', 'Korea', 'Korean', 'Hàn Quốc'],
    PRK: ['North Korea', 'Triều Tiên'],
    FRA: ['France', 'French', 'Pháp', 'nước Pháp'],
    DEU: ['Germany', 'German', 'Đức', 'nước Đức'],
    ITA: ['Italy', 'Italian', 'nước Ý', 'Ý'],
    ESP: ['Spain', 'Spanish', 'Tây Ban Nha'],
    PRT: ['Portugal', 'Portuguese', 'Bồ Đào Nha'],
    NLD: ['Netherlands', 'Holland', 'Dutch', 'Hà Lan'],
    BEL: ['Belgium', 'Belgian', 'Bỉ', 'nước Bỉ'],
    CHE: ['Switzerland', 'Swiss', 'Thụy Sĩ'],
    SWE: ['Sweden', 'Swedish', 'Thụy Điển'],
    NOR: ['Norway', 'Norwegian', 'Na Uy'],
    DNK: ['Denmark', 'Danish', 'Đan Mạch'],
    FIN: ['Finland', 'Finnish', 'Phần Lan'],
    ISL: ['Iceland', 'Icelandic'],
    IRL: ['Ireland', 'Irish'],
    GRC: ['Greece', 'Greek', 'Hy Lạp'],
    TUR: ['Turkey', 'Türkiye', 'Turkish', 'Thổ Nhĩ Kỳ'],
    POL: ['Poland', 'Polish', 'Ba Lan'],
    UKR: ['Ukraine', 'Ukrainian', 'Ukraina'],
    AUT: ['Austria', 'Austrian', 'nước Áo', 'Áo'],
    CZE: ['Czechia', 'Czech Republic', 'Czech', 'Cộng hòa Séc', 'Séc'],
    HUN: ['Hungary', 'Hungarian'],
    ROU: ['Romania', 'Romanian'],
    BGR: ['Bulgaria', 'Bulgarian'],
    AUS: ['Australia', 'Australian', 'nước Úc', 'Úc'],
    NZL: ['New Zealand', 'Kiwi'],
    CAN: ['Canada', 'Canadian'],
    MEX: ['Mexico', 'Mexican'],
    BRA: ['Brazil', 'Brazilian'],
    ARG: ['Argentina', 'Argentine', 'Argentinian'],
    CHL: ['Chile', 'Chilean'],
    PER: ['Peru', 'Peruvian'],
    COL: ['Colombia', 'Colombian'],
    EGY: ['Egypt', 'Egyptian', 'Ai Cập'],
    ZAF: ['South Africa', 'South African', 'Nam Phi'],
    KEN: ['Kenya', 'Kenyan'],
    MAR: ['Morocco', 'Moroccan', 'Maroc'],
    NGA: ['Nigeria', 'Nigerian'],
    ETH: ['Ethiopia', 'Ethiopian'],
    MDG: ['Madagascar', 'Malagasy'],
    VNM: ['Vietnam', 'Viet Nam', 'Vietnamese', 'Việt Nam'],
    THA: ['Thailand', 'Thai', 'Thái Lan'],
    SGP: ['Singapore', 'Singaporean'],
    MYS: ['Malaysia', 'Malaysian'],
    IDN: ['Indonesia', 'Indonesian'],
    PHL: ['Philippines', 'Philippine', 'Filipino'],
    IND: ['India', 'Indian', 'Ấn Độ'],
    SAU: ['Saudi Arabia', 'Saudi', 'Ả Rập Xê Út'],
    ARE: ['United Arab Emirates', 'UAE', 'Emirati', 'Tiểu Vương quốc Ả Rập Thống nhất'],
    IRN: ['Iran', 'Iranian', 'Persian', 'Ba Tư'],
    TWN: ['Taiwan', 'Taiwanese', 'Formosa', 'Formosan', 'Đài Loan'],
    KHM: ['Cambodia', 'Cambodian', 'Khmer', 'Campuchia'],
    LAO: ['Laos', 'Lao', 'Lào'],
    MMR: ['Myanmar', 'Burma', 'Burmese', 'Miến Điện'],
    NPL: ['Nepal', 'Nepalese', 'Nepali'],
    LKA: ['Sri Lanka', 'Sri Lankan'],
    PAK: ['Pakistan', 'Pakistani'],
    BGD: ['Bangladesh', 'Bangladeshi'],
    MNG: ['Mongolia', 'Mongolian', 'Mông Cổ'],
    ISR: ['Israel', 'Israeli'],
    CYP: ['Cyprus', 'Cypriot', 'Síp'],
    CUB: ['Cuba', 'Cuban'],
    JAM: ['Jamaica', 'Jamaican'],
    CRI: ['Costa Rica', 'Costa Rican'],
    PAN: ['Panama', 'Panamanian'],
    FJI: ['Fiji', 'Fijian'],
    PNG: ['Papua New Guinea'],
    SAH: ['Western Sahara', 'Sahrawi', 'Tây Sahara'],
    CIV: ["Côte d'Ivoire", 'Ivory Coast', 'Bờ Biển Ngà'],
    GEO: ['Georgia', 'Georgian', 'Gruzia'],
    SRB: ['Serbia', 'Serbian'],
    HRV: ['Croatia', 'Croatian'],
    SVK: ['Slovakia', 'Slovak'],
    SVN: ['Slovenia', 'Slovenian'],
    ARM: ['Armenia', 'Armenian'],
    KAZ: ['Kazakhstan', 'Kazakh', 'Kazakhstani'],
    UZB: ['Uzbekistan', 'Uzbek', 'Uzbekistani'],
    GHA: ['Ghana', 'Ghanaian'],
    SEN: ['Senegal', 'Senegalese'],
    TUN: ['Tunisia', 'Tunisian'],
    DZA: ['Algeria', 'Algerian'],
    LBY: ['Libya', 'Libyan'],
    SDN: ['Sudan', 'Sudanese'],
    SDS: ['South Sudan', 'South Sudanese', 'Nam Sudan'],
    HTI: ['Haiti', 'Haitian'],
    DOM: ['Dominican Republic', 'Dominican', 'Cộng hòa Dominica'],
    ECU: ['Ecuador', 'Ecuadorian'],
    VEN: ['Venezuela', 'Venezuelan'],
    BOL: ['Bolivia', 'Bolivian'],
    URY: ['Uruguay', 'Uruguayan'],
    PRY: ['Paraguay', 'Paraguayan'],
    BTN: ['Bhutan', 'Bhutanese'],
    QAT: ['Qatar', 'Qatari'],
    KWT: ['Kuwait', 'Kuwaiti'],
    OMN: ['Oman', 'Omani'],
    JOR: ['Jordan', 'Jordanian'],
    LBN: ['Lebanon', 'Lebanese', 'Li-băng'],
    SYR: ['Syria', 'Syrian'],
    IRQ: ['Iraq', 'Iraqi'],
    YEM: ['Yemen', 'Yemeni'],
    AFG: ['Afghanistan', 'Afghan'],
    ALB: ['Albania', 'Albanian'],
    MNE: ['Montenegro', 'Montenegrin'],
    MKD: ['North Macedonia', 'Macedonia', 'Macedonian', 'Bắc Macedonia'],
    BGR: ['Bulgaria', 'Bulgarian'],
    EST: ['Estonia', 'Estonian'],
    LVA: ['Latvia', 'Latvian'],
    LTU: ['Lithuania', 'Lithuanian', 'Litva'],
    BLR: ['Belarus', 'Belarusian'],
    MDA: ['Moldova', 'Moldovan'],
    LUX: ['Luxembourg', 'Luxembourgish'],
    MLT: ['Malta', 'Maltese'],
    MCO: ['Monaco', 'Monégasque'],
    SMR: ['San Marino', 'Sammarinese'],
    VAT: ['Vatican', 'Vatican City'],
    LIE: ['Liechtenstein'],
    AND: ['Andorra', 'Andorran'],
    NAM: ['Namibia', 'Namibian'],
    BWA: ['Botswana'],
    ZMB: ['Zambia', 'Zambian'],
    ZWE: ['Zimbabwe', 'Zimbabwean'],
    TZA: ['Tanzania', 'Tanzanian'],
    UGA: ['Uganda', 'Ugandan'],
    RWA: ['Rwanda', 'Rwandan'],
    MWI: ['Malawi', 'Malawian'],
    MOZ: ['Mozambique', 'Mozambican'],
    AGO: ['Angola', 'Angolan'],
    CMR: ['Cameroon', 'Cameroonian'],
    GAB: ['Gabon', 'Gabonese'],
    COG: ['Republic of the Congo', 'Congo', 'Congolese'],
    COD: ['Democratic Republic of the Congo', 'DR Congo', 'Congo', 'Congolese'],
    MLI: ['Mali', 'Malian'],
    NER: ['Niger'],
    TCD: ['Chad', 'Chadian'],
    SOM: ['Somalia', 'Somali'],
    SOL: ['Somaliland'],
    MUS: ['Mauritius', 'Mauritian'],
    SYC: ['Seychelles', 'Seychellois'],
    MDV: ['Maldives', 'Maldivian'],
    BRN: ['Brunei', 'Bruneian'],
    TLS: ['East Timor', 'Timor-Leste', 'Đông Timor'],
    GTM: ['Guatemala', 'Guatemalan'],
    HND: ['Honduras', 'Honduran'],
    SLV: ['El Salvador', 'Salvadoran'],
    NIC: ['Nicaragua', 'Nicaraguan'],
    BLZ: ['Belize', 'Belizean'],
    GUY: ['Guyana', 'Guyanese'],
    SUR: ['Suriname', 'Surinamese'],
    TTO: ['Trinidad and Tobago', 'Trinidad', 'Tobago', 'Trinidadian'],
    BRB: ['Barbados', 'Barbadian', 'Bajan'],
    BHS: ['Bahamas', 'Bahamian'],
    WSM: ['Samoa', 'Samoan'],
    TON: ['Tonga', 'Tongan'],
    VUT: ['Vanuatu'],
    SLB: ['Solomon Islands'],
    KIR: ['Kiribati'],
    PLW: ['Palau', 'Palauan'],
    FSM: ['Micronesia', 'Micronesian'],
    MHL: ['Marshall Islands', 'Marshallese'],
    NRU: ['Nauru', 'Nauruan'],
    TUV: ['Tuvalu', 'Tuvaluan'],
    HKG: ['Hong Kong', 'Hồng Kông'],
    MAC: ['Macau', 'Macao', 'Macanese', 'Ma Cao'],
    GRL: ['Greenland', 'Greenlandic'],
    PRI: ['Puerto Rico', 'Puerto Rican'],
    BMU: ['Bermuda', 'Bermudian'],
    CYM: ['Cayman Islands', 'Cayman'],
    ABW: ['Aruba', 'Aruban'],
    CUW: ['Curaçao'],
    GUM: ['Guam'],
    NFK: ['Norfolk Island', 'Norfolk'],
    NCL: ['New Caledonia'],
    PYF: ['French Polynesia', 'Tahiti', 'Tahitian'],
    COK: ['Cook Islands'],
    NIU: ['Niue', 'Niuean'],
    FRO: ['Faroe Islands', 'Faroe', 'Faroese'],
    GGY: ['Guernsey'],
    JEY: ['Jersey'],
    IMN: ['Isle of Man', 'Manx'],
    ALD: ['Åland Islands', 'Åland'],
    CYN: ['Northern Cyprus', 'Cyprus', 'Bắc Síp', 'Síp'],
    PSX: ['Palestine', 'Palestinian'],
    KOS: ['Kosovo', 'Kosovar'],
    BIH: ['Bosnia and Herzegovina', 'Bosnia', 'Herzegovina', 'Bosnian'],
    UZB: ['Uzbekistan', 'Uzbek'],
    TKM: ['Turkmenistan', 'Turkmen'],
    TJK: ['Tajikistan', 'Tajik'],
    KGZ: ['Kyrgyzstan', 'Kyrgyz'],
    AZE: ['Azerbaijan', 'Azerbaijani'],
    BHR: ['Bahrain', 'Bahraini'],
    GNQ: ['Equatorial Guinea', 'Guinea Xích Đạo'],
    GNB: ['Guinea-Bissau'],
    GIN: ['Guinea', 'Guinean'],
    SLE: ['Sierra Leone'],
    LBR: ['Liberia', 'Liberian'],
    BEN: ['Benin', 'Beninese'],
    BFA: ['Burkina Faso'],
    TGO: ['Togo', 'Togolese'],
    GMB: ['The Gambia', 'Gambia', 'Gambian'],
    CPV: ['Cape Verde', 'Cabo Verde'],
    STP: ['São Tomé and Príncipe', 'São Tomé', 'Príncipe'],
    COM: ['Comoros', 'Comorian'],
    DJI: ['Djibouti', 'Djiboutian'],
    ERI: ['Eritrea', 'Eritrean'],
    SWZ: ['Eswatini', 'Swaziland', 'Swazi'],
    LSO: ['Lesotho', 'Basotho'],
    BDI: ['Burundi', 'Burundian'],
    CAF: ['Central African Republic', 'Cộng hòa Trung Phi'],
    MRT: ['Mauritania', 'Mauritanian'],
    VCT: ['Saint Vincent and the Grenadines', 'Saint Vincent', 'Grenadines'],
    KNA: ['Saint Kitts and Nevis', 'Saint Kitts', 'Nevis'],
    LCA: ['Saint Lucia'],
    DMA: ['Dominica', 'Dominican'],
    GRD: ['Grenada', 'Grenadian'],
    ATG: ['Antigua and Barbuda', 'Antigua', 'Barbuda', 'Antiguan'],
    AIA: ['Anguilla'],
    MSR: ['Montserrat'],
    BLM: ['Saint Barthélemy', 'Saint-Barthélemy'],
    MAF: ['Saint Martin', 'Saint-Martin'],
    SXM: ['Sint Maarten'],
    SPM: ['Saint Pierre and Miquelon', 'Saint-Pierre'],
    VGB: ['British Virgin Islands'],
    VIR: ['U.S. Virgin Islands'],
    TCA: ['Turks and Caicos'],
    FLK: ['Falkland Islands', 'Falkland', 'Malvinas'],
    SHN: ['Saint Helena'],
    MNP: ['Northern Mariana Islands', 'Mariana'],
    ASM: ['American Samoa', 'Samoa thuộc Mỹ'],
    WLF: ['Wallis and Futuna', 'Wallis', 'Futuna'],
    PCN: ['Pitcairn Islands', 'Pitcairn'],
    IOT: ['Chagos Archipelago', 'Chagos'],
    IOA: ['Christmas Island', 'Cocos', 'Đảo Giáng Sinh']
  };

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normKey(s) {
    return String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function currencyCodeKey(s) {
    const raw = String(s ?? '');
    const m = raw.match(/\(([A-Z]{3})\b/);
    return m ? m[1] : normKey(raw.split('(')[0]);
  }

  function maskCountryName(text, country, lang) {
    let out = String(text ?? '');
    if (!out || !country) return out;
    const replacement = '[...]';
    const rawTerms = new Set();

    const addName = (n) => {
      if (!n) return;
      const full = String(n).trim();
      if (full.length >= 2) rawTerms.add(full);
      const base = full.split('(')[0].trim();
      if (base.length >= 2) rawTerms.add(base);
      const noThe = base.replace(/^(the|cộng hòa|vương quốc|nhà nước|quần đảo|đảo|liên bang|thân vương quốc|đại công quốc|thành bang|thành)\s+/i, '').trim();
      if (noThe.length >= 3) rawTerms.add(noThe);
    };

    addName(country.name?.vi);
    addName(country.name?.en);
    addName(country.officialName?.vi);
    addName(country.officialName?.en);

    (EXTRA_MASK_ALIASES[country.id] || []).forEach(a => rawTerms.add(a));

    const terms = [...rawTerms]
      .filter(t => t && t.length >= 2)
      .sort((a, b) => b.length - a.length);

    terms.forEach(term => {
      // Dùng biên từ Unicode để không cắt giữa từ tiếng Việt/Anh (vd "Ý" không ăn vào "ý nghĩa", "Úc" không ăn vào "trúc")
      const pat = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(term)}(?![\\p{L}\\p{N}])`, 'giu');
      out = out.replace(pat, replacement);
    });

    // Dọn dẹp cụm lặp liên tiếp "[...] [...]"
    out = out.replace(/\[\.\.\.\](?:\s+\[\.\.\.\])+/g, '[...]');
    return out;
  }

  // Các nhóm chủ đề lọc câu hỏi Địa lý
  const QUIZ_TOPICS = [
    { id: 'all',              vi: '🌐 Tất cả',             en: '🌐 All Topics' },
    { id: 'flag_capital',     vi: '🏛️ Thủ đô & Cờ',        en: '🏛️ Capitals & Flags' },
    { id: 'landmark_culture', vi: '🗽 Kỳ quan & Ẩm thực',  en: '🗽 Landmarks & Food' },
    { id: 'geo_scale',        vi: '📐 Quy mô & Châu lục',  en: '📐 Scale & Continents' },
    { id: 'lang_currency',    vi: '🗣️ Ngôn ngữ & Tiền tệ', en: '🗣️ Language & Money' },
    { id: 'nature_wildlife',  vi: '🌿 Thiên nhiên & Thú',  en: '🌿 Nature & Wildlife' }
  ];

  class QuizModeController {
    constructor() {
      this.isActive = false;
      this.lang = 'vi';
      this.score = 0;
      this.streak = 0;
      this.activeTopic = 'all';
      this.customPoolIds = null;
      this.customLessonTitle = null;
      this.currentQuestion = null;
      this.answered = false;
      this.confettiParticles = [];
      this.confettiAnimId = null;

      this.initDOM();
      this.initConfettiCanvas();
    }

    initDOM() {
      this.panelEl = document.getElementById('quiz-hud-panel');
      this.btnOpenQuiz = document.getElementById('btn-open-quiz');
      this.btnCloseQuiz = document.getElementById('btn-close-quiz');
      this.headerScoreEl = document.getElementById('header-quiz-score');

      this.rankLabelEl = document.getElementById('quiz-rank-label');
      this.scoreValEl = document.getElementById('quiz-score-val');
      this.streakValEl = document.getElementById('quiz-streak-val');
      this.categoryBadgeEl = document.getElementById('quiz-category-badge');
      this.visualClueEl = document.getElementById('quiz-visual-clue');
      this.questionTextEl = document.getElementById('quiz-question-text');
      this.optionsGridEl = document.getElementById('quiz-options-grid');

      this.feedbackBoxEl = document.getElementById('quiz-feedback-box');
      this.feedbackTextEl = document.getElementById('quiz-feedback-text');
      this.btnSpeakQuestion = document.getElementById('btn-quiz-speak');
      this.btnHint = document.getElementById('btn-quiz-hint');
      this.btnExploreCountry = document.getElementById('btn-quiz-explore-country');
      this.btnNextQuestion = document.getElementById('btn-quiz-next');

      this.initCompactEnhancements();
      this.injectTopicFilterBar();
      this.syncQuizCompactLabels();

      if (this.btnOpenQuiz) {
        this.btnOpenQuiz.addEventListener('click', () => this.toggleQuizPanel());
      }
      if (this.btnCloseQuiz) {
        this.btnCloseQuiz.addEventListener('click', () => this.closeQuizPanel());
      }
      if (this.btnSpeakQuestion) {
        this.btnSpeakQuestion.addEventListener('click', () => this.speakCurrentQuestion());
      }
      if (this.btnHint) {
        this.btnHint.addEventListener('click', () => this.giveMapHint());
      }
      if (this.btnExploreCountry) {
        this.btnExploreCountry.addEventListener('click', () => {
          if (this.isActive && this.currentQuestion && window.GlobeApp) {
            window.GlobeApp.selectCountryById(this.currentQuestion.target.id, {
              fly: true,
              openPanel: true,
              fromQuiz: false
            });
          }
        });
      }
      if (this.btnNextQuestion) {
        this.btnNextQuestion.addEventListener('click', () => this.nextQuestion());
      }
    }

    /**
     * Atlas v4.3: Tinh gọn chú thích phụ trong khung Quiz, ưu tiên rõ câu hỏi + 4 đáp án + nút Nghe Full
     */
    initCompactEnhancements() {
      if (!this.panelEl) return;
      this.tipExpanded = false;
      this.feedbackExpanded = false;

      this.globeInstructionEl = this.panelEl.querySelector('.quiz-globe-instruction');
      if (this.globeInstructionEl) {
        if (typeof this.globeInstructionEl.removeAttribute === 'function') {
          this.globeInstructionEl.removeAttribute('data-i18n');
        }
        this.globeInstructionEl.classList.add('hidden');
      }

      const helperBtns = this.panelEl.querySelector('.quiz-helper-btns');
      if (helperBtns && this.globeInstructionEl && !this.btnToggleTip) {
        this.btnToggleTip = document.createElement('button');
        this.btnToggleTip.type = 'button';
        this.btnToggleTip.id = 'btn-quiz-toggle-tip';
        this.btnToggleTip.className = 'kptg-toggle-detail quiz-tip-toggle';
        this.btnToggleTip.setAttribute('aria-expanded', 'false');
        this.btnToggleTip.addEventListener('click', () => {
          this.tipExpanded = !this.tipExpanded;
          this.syncQuizCompactLabels();
        });
        helperBtns.appendChild(this.btnToggleTip);
      }

      if (this.feedbackTextEl) {
        this.feedbackTextEl.classList.add('kptg-summary');
      }

      if (this.feedbackBoxEl && this.feedbackTextEl && !this.btnToggleFeedback) {
        this.btnToggleFeedback = document.createElement('button');
        this.btnToggleFeedback.type = 'button';
        this.btnToggleFeedback.id = 'btn-quiz-feedback-toggle';
        this.btnToggleFeedback.className = 'kptg-toggle-detail quiz-feedback-toggle';
        this.btnToggleFeedback.setAttribute('aria-expanded', 'false');
        this.btnToggleFeedback.addEventListener('click', () => {
          this.feedbackExpanded = !this.feedbackExpanded;
          this.syncQuizCompactLabels();
        });
        const actions = this.feedbackBoxEl.querySelector('.quiz-feedback-actions');
        if (actions && typeof this.feedbackBoxEl.insertBefore === 'function') {
          this.feedbackBoxEl.insertBefore(this.btnToggleFeedback, actions);
        } else {
          this.feedbackBoxEl.appendChild(this.btnToggleFeedback);
        }
      }
    }

    syncQuizCompactLabels() {
      const isVi = this.lang === 'vi';

      if (this.btnSpeakQuestion) {
        this.btnSpeakQuestion.classList.add('btn-listen-full');
        if (typeof this.btnSpeakQuestion.removeAttribute === 'function') {
          this.btnSpeakQuestion.removeAttribute('data-i18n-title');
        }
        this.btnSpeakQuestion.title = isVi ? 'Nghe đầy đủ câu hỏi' : 'Listen to full question';
        this.btnSpeakQuestion.innerHTML = `🔊 <span>${isVi ? 'Nghe Full' : 'Listen Full'}</span>`;
      }

      if (this.btnHint) {
        if (typeof this.btnHint.removeAttribute === 'function') {
          this.btnHint.removeAttribute('data-i18n-title');
        }
        this.btnHint.title = isVi ? 'Xoay bản đồ & nghe gợi ý' : 'Spin globe & hear hint';
        this.btnHint.innerHTML = `💡 <span>${isVi ? 'Gợi ý' : 'Hint'}</span>`;
      }

      if (this.globeInstructionEl) {
        this.globeInstructionEl.textContent = isVi
          ? 'Chọn 1 trong 4 đáp án hoặc bấm thẳng lên Quả Địa Cầu.'
          : 'Pick 1 of 4 answers or click the 3D Globe.';
        this.globeInstructionEl.classList.toggle('hidden', !this.tipExpanded);
      }

      if (this.btnToggleTip) {
        this.btnToggleTip.setAttribute('aria-expanded', this.tipExpanded ? 'true' : 'false');
        this.btnToggleTip.textContent = this.tipExpanded
          ? (isVi ? 'Thu gọn' : 'Less')
          : (isVi ? 'Mẹo' : 'Tips');
      }

      if (this.feedbackTextEl) {
        this.feedbackTextEl.classList.toggle('expanded', !!this.feedbackExpanded);
      }

      if (this.btnToggleFeedback) {
        this.btnToggleFeedback.setAttribute('aria-expanded', this.feedbackExpanded ? 'true' : 'false');
        this.btnToggleFeedback.textContent = this.feedbackExpanded
          ? (isVi ? 'Thu gọn' : 'Less')
          : (isVi ? 'Xem thêm' : 'More');
      }
    }

    /**
     * Chèn thanh chọn chủ đề Địa lý vào đầu phần thân Đố Vui mà không cần sửa cấu trúc HTML gốc
     */
    injectTopicFilterBar() {
      if (!this.panelEl) return;
      const quizBody = this.panelEl.querySelector('.quiz-body');
      const categoryRow = this.panelEl.querySelector('.quiz-category-row');
      if (!quizBody || !categoryRow) return;

      this.topicFiltersEl = document.createElement('div');
      this.topicFiltersEl.className = 'quiz-topic-filters';
      quizBody.insertBefore(this.topicFiltersEl, categoryRow);
      this.renderTopicFilterChips();
    }

    renderTopicFilterChips() {
      if (!this.topicFiltersEl) return;
      this.topicFiltersEl.innerHTML = '';

      const topics = [...QUIZ_TOPICS];
      if (this.customPoolIds && this.customPoolIds.length > 0 && this.customLessonTitle) {
        topics.unshift({
          id: 'lesson',
          vi: `🎓 ${this.customLessonTitle.vi}`,
          en: `🎓 ${this.customLessonTitle.en}`
        });
      }

      topics.forEach(t => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `quiz-topic-chip${this.activeTopic === t.id ? ' active' : ''}`;
        chip.textContent = t[this.lang];
        chip.addEventListener('click', () => {
          this.activeTopic = t.id;
          if (t.id !== 'lesson') {
            this.customPoolIds = null;
            this.customLessonTitle = null;
          }
          this.renderTopicFilterChips();
          this.nextQuestion();
        });
        this.topicFiltersEl.appendChild(chip);
      });
    }

    initConfettiCanvas() {
      this.confettiCanvas = document.getElementById('confetti-canvas');
      if (!this.confettiCanvas) return;
      this.confettiCtx = this.confettiCanvas.getContext('2d');
      const resize = () => {
        this.confettiCanvas.width = window.innerWidth;
        this.confettiCanvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener('resize', resize);
    }

    toggleQuizPanel() {
      if (this.isActive) {
        this.closeQuizPanel();
      } else {
        this.openQuizPanel();
      }
    }

    openQuizPanel() {
      if (window.GlobeApp?.selectedCountryId) window.GlobeApp.closeCountryPanel?.();
      window.GeographyLessons?.cancelPendingNarration();
      // Đóng bảng Bài học nếu đang mở để tránh chồng lấp góc trái
      if (window.GeographyLessons && window.GeographyLessons.isActive) {
        window.GeographyLessons.closeLessonsPanel();
      }
      this.isActive = true;
      if (this.panelEl) this.panelEl.classList.remove('hidden');
      if (this.btnOpenQuiz) this.btnOpenQuiz.classList.add('active');
      this.renderTopicFilterChips();
      this.syncQuizCompactLabels();
      if (!this.currentQuestion || this.answered) {
        this.nextQuestion();
      } else {
        this.renderQuestionUI();
        this.speakCurrentQuestion(false);
      }
    }

    /**
     * Khởi chạy Đố Vui ôn tập riêng cho một Bài Học Địa Lý vừa hoàn thành
     */
    startLessonQuiz(lesson) {
      if (!lesson) return;
      this.customPoolIds = Array.isArray(lesson.countryIds) ? [...lesson.countryIds] : null;
      this.customLessonTitle = lesson.shortTitle || lesson.title;
      this.activeTopic = 'lesson';
      this.answered = true; // buộc tạo câu hỏi mới từ bài học
      this.openQuizPanel();
    }

    closeQuizPanel() {
      this.stopNarration();
      this.isActive = false;
      if (this.panelEl) this.panelEl.classList.add('hidden');
      if (this.btnOpenQuiz) this.btnOpenQuiz.classList.remove('active');
      if (window.GlobeApp) {
        window.GlobeApp.setQuizHighlightId(null);
      }
    }

    setLanguage(newLang) {
      this.lang = newLang;
      this.updateScoreAndRankUI();
      this.renderTopicFilterChips();
      this.syncQuizCompactLabels();
      if (this.currentQuestion) {
        this.renderQuestionUI();
      }
    }

    getRankText() {
      let current = RANKS[0];
      for (const r of RANKS) {
        if (this.score >= r.minScore) current = r;
      }
      return current[this.lang];
    }

    updateScoreAndRankUI() {
      if (this.scoreValEl) this.scoreValEl.textContent = String(this.score);
      if (this.streakValEl) this.streakValEl.textContent = String(this.streak);
      if (this.headerScoreEl) this.headerScoreEl.textContent = `🏆 ${this.score}`;
      if (this.rankLabelEl) this.rankLabelEl.textContent = this.getRankText();
    }

    /**
     * Lấy danh sách quốc gia hợp lệ từ GlobeApp để tạo câu đố
     */
    getQuizPool() {
      if (!window.GlobeApp || !window.GlobeApp.countriesList) return [];
      const all = window.GlobeApp.countriesList;

      if (this.activeTopic === 'lesson' && this.customPoolIds && this.customPoolIds.length > 0) {
        const lessonCountries = all.filter(c => this.customPoolIds.includes(c.id));
        if (lessonCountries.length > 0) return lessonCountries;
      }

      const nonSpecial = all.filter(c => !EXCLUDED_RANDOM_QUIZ_IDS.has(c.id));
      const baseAll = nonSpecial.length >= 4 ? nonSpecial : all;
      const priority = baseAll.filter(c => PRIORITY_QUIZ_IDS.includes(c.id));
      if (priority.length >= 12 && Math.random() < 0.78) {
        return priority;
      }
      return baseAll;
    }

    /**
     * Chọn loại câu hỏi dựa theo Bộ lọc Chủ đề Địa lý đang bật
     */
    pickQuestionType() {
      const mapTopicToTypes = {
        flag_capital:     ['flag_capital', 'globe_find'],
        landmark_culture: ['landmark', 'food', 'funfact_mystery'],
        geo_scale:        ['geo_scale', 'globe_find'],
        lang_currency:    ['lang_currency', 'globe_find'],
        nature_wildlife:  ['animal', 'plant_nature']
      };

      if (mapTopicToTypes[this.activeTopic]) {
        const arr = mapTopicToTypes[this.activeTopic];
        return arr[Math.floor(Math.random() * arr.length)];
      }

      // Mặc định (Tất cả hoặc Ôn tập bài học): Trọng tâm là Địa lý, Văn hóa, Kỳ quan, Thủ đô; Động vật chiếm 1 phần nhỏ
      const allTypes = [
        'flag_capital',
        'landmark',
        'geo_scale',
        'lang_currency',
        'food',
        'funfact_mystery',
        'plant_nature',
        'globe_find',
        'animal'
      ];
      return allTypes[Math.floor(Math.random() * allTypes.length)];
    }

    /**
     * Sinh một câu đố Địa lý thuộc các chủ đề đa dạng
     */
    nextQuestion() {
      if (!this.isActive) return;
      this.stopNarration();
      const pool = this.getQuizPool();
      if (pool.length === 0 || !window.GlobeApp || !window.GlobeApp.countriesList) return;

      this.answered = false;
      this.feedbackExpanded = false;
      if (window.GlobeApp) {
        window.GlobeApp.setQuizHighlightId(null);
      }

      const target = pool[Math.floor(Math.random() * pool.length)];
      const qType = this.pickQuestionType();

      // Chọn 3 phương án nhiễu khác nhau — lọc trùng capital, animal, plant, currency, iso2
      const allCountries = window.GlobeApp.countriesList.filter(c =>
        this.activeTopic === 'lesson' || !EXCLUDED_RANDOM_QUIZ_IDS.has(c.id)
      );
      const tCapVi = normKey(target.capital?.vi);
      const tCapEn = normKey(target.capital?.en);
      const tAniVi = normKey(target.symbols?.animal?.vi);
      const tAniEn = normKey(target.symbols?.animal?.en);
      const tPlaVi = normKey(target.symbols?.plant?.vi);
      const tPlaEn = normKey(target.symbols?.plant?.en);
      const tCurVi = currencyCodeKey(target.economy?.currency?.vi);
      const tCurEn = currencyCodeKey(target.economy?.currency?.en);
      const tIso2 = normKey(target.iso2);

      const usedIds = new Set([target.id]);
      const usedIso2 = new Set(tIso2 ? [tIso2] : []);
      const distractors = [];

      const conflictsWithTarget = (cand, strictCurrency) => {
        const cIso2 = normKey(cand.iso2);
        if (cIso2 && usedIso2.has(cIso2)) return true;
        if (tCapVi && normKey(cand.capital?.vi) === tCapVi) return true;
        if (tCapEn && normKey(cand.capital?.en) === tCapEn) return true;
        if (tAniVi && normKey(cand.symbols?.animal?.vi) === tAniVi) return true;
        if (tAniEn && normKey(cand.symbols?.animal?.en) === tAniEn) return true;
        if (tPlaVi && normKey(cand.symbols?.plant?.vi) === tPlaVi) return true;
        if (tPlaEn && normKey(cand.symbols?.plant?.en) === tPlaEn) return true;
        if (strictCurrency) {
          if (tCurVi && currencyCodeKey(cand.economy?.currency?.vi) === tCurVi) return true;
          if (tCurEn && currencyCodeKey(cand.economy?.currency?.en) === tCurEn) return true;
        }
        return false;
      };

      for (const strictCurrency of [true, false]) {
        let guard = 0;
        while (distractors.length < 3 && guard < 400) {
          guard++;
          const cand = allCountries[Math.floor(Math.random() * allCountries.length)];
          if (!cand || usedIds.has(cand.id)) continue;
          if (conflictsWithTarget(cand, strictCurrency)) continue;
          usedIds.add(cand.id);
          if (cand.iso2) usedIso2.add(normKey(cand.iso2));
          distractors.push(cand);
        }
        if (distractors.length >= 3) break;
      }

      const options = [target, ...distractors].sort(() => Math.random() - 0.5);

      const s = target.symbols || {};
      const flagUrl = `https://flagcdn.com/w160/${encodeURIComponent((target.iso2 || 'un').toLowerCase())}.png`;
      const maskedLandmarkVi = maskCountryName(s.landmark?.vi || '', target, 'vi');
      const maskedLandmarkEn = maskCountryName(s.landmark?.en || '', target, 'en');
      const maskedFoodVi = maskCountryName(s.food?.vi || '', target, 'vi');
      const maskedFoodEn = maskCountryName(s.food?.en || '', target, 'en');
      const maskedPlantVi = maskCountryName(s.plant?.vi || '', target, 'vi');
      const maskedPlantEn = maskCountryName(s.plant?.en || '', target, 'en');
      const maskedAnimalVi = maskCountryName(s.animal?.vi || '', target, 'vi');
      const maskedAnimalEn = maskCountryName(s.animal?.en || '', target, 'en');
      const maskedFunFactVi = maskCountryName(target.funFact?.vi || '', target, 'vi');
      const maskedFunFactEn = maskCountryName(target.funFact?.en || '', target, 'en');
      let categoryBadge = { vi: '', en: '' };
      let questionText = { vi: '', en: '' };
      let visualHtml = '';

      if (qType === 'flag_capital') {
        categoryBadge = { vi: '🏛️ Quốc Kỳ & Thủ Đô', en: '🏛️ Flag & Capital Master' };
        visualHtml = `<img src="${escapeHtml(flagUrl)}" alt="Flag" class="quiz-clue-flag" />`;
        questionText = {
          vi: `Lá quốc kỳ trên và thủ đô "${target.capital?.vi || ''}" thuộc về quốc gia nào ở ${target.continent?.vi || ''}?`,
          en: `This national flag and the capital city "${target.capital?.en || ''}" belong to which country in ${target.continent?.en || ''}?`
        };
      } else if (qType === 'landmark') {
        categoryBadge = { vi: '🗽 Kỳ Quan & Danh Thắng', en: '🗽 World Landmarks' };
        visualHtml = `<span class="quiz-clue-emoji">${escapeHtml(s.landmark?.emoji || '🏞️')}</span>`;
        questionText = {
          vi: `Đố em danh lam thắng cảnh nổi tiếng "${maskedLandmarkVi}" nằm ở quốc gia nào trên Quả Địa Cầu?`,
          en: `In which country on the 3D Globe can you visit the famous landmark "${maskedLandmarkEn}"?`
        };
      } else if (qType === 'geo_scale') {
        categoryBadge = { vi: '📐 Địa Lý & Quy Mô Lãnh Thổ', en: '📐 Geography & Scale' };
        visualHtml = `<span class="quiz-clue-emoji">🗺️</span>`;
        questionText = {
          vi: `Quốc gia nào nằm ở ${target.continent?.vi || ''}, có thủ đô là ${target.capital?.vi || ''} và quy mô diện tích khoảng ${target.area?.vi || 'rộng lớn'}?`,
          en: `Which country in ${target.continent?.en || ''} has the capital ${target.capital?.en || ''} and a land area of ${target.area?.en || 'notable size'}?`
        };
      } else if (qType === 'lang_currency') {
        categoryBadge = { vi: '🗣️ Ngôn Ngữ, Lời Chào & Tiền Tệ', en: '🗣️ Language & Currency' };
        visualHtml = `<span class="quiz-clue-emoji">💬</span>`;
        const currencyVi = target.economy?.currency?.vi || 'tiền tệ riêng';
        const currencyEn = target.economy?.currency?.en || 'local currency';
        const greetVi = target.language?.greeting || 'Hello';
        const greetEn = target.language?.greetingEn || target.language?.greeting || 'Hello';
        questionText = {
          vi: `Người dân nước nào chào nhau bằng câu "${greetVi}", nói ${target.language?.vi || ''} và sử dụng đồng "${currencyVi}"?`,
          en: `In which country do people greet with "${greetEn}", speak ${target.language?.en || ''}, and use the "${currencyEn}"?`
        };
      } else if (qType === 'food') {
        categoryBadge = { vi: '🍜 Bản Đồ Ẩm Thực Thế Giới', en: '🍜 World Culinary Map' };
        visualHtml = `<span class="quiz-clue-emoji">${escapeHtml(s.food?.emoji || '🍜')}</span>`;
        questionText = {
          vi: `Món ăn truyền thống nổi tiếng "${maskedFoodVi}" là nét văn hóa ẩm thực tự hào của đất nước nào?`,
          en: `Which country is famous around the world for its traditional dish "${maskedFoodEn}"?`
        };
      } else if (qType === 'funfact_mystery') {
        categoryBadge = { vi: '💡 Bí Mật Địa Lý Kỳ Thú', en: '💡 Geography Mystery' };
        visualHtml = `<span class="quiz-clue-emoji">🔍</span>`;
        questionText = {
          vi: `Đố em đây là nước nào ở ${target.continent?.vi || ''}? Gợi ý: "${maskedFunFactVi}"`,
          en: `Which country in ${target.continent?.en || ''} is this? Clue: "${maskedFunFactEn}"`
        };
      } else if (qType === 'plant_nature') {
        categoryBadge = { vi: '🌸 Thiên Nhiên & Thực Vật', en: '🌸 Nature & National Flora' };
        visualHtml = `<span class="quiz-clue-emoji">${escapeHtml(s.plant?.emoji || '🌸')}</span>`;
        questionText = {
          vi: `Loài thực vật biểu tượng "${maskedPlantVi}" cùng danh thắng "${maskedLandmarkVi}" gắn liền với quốc gia nào?`,
          en: `The national plant "${maskedPlantEn}" and landmark "${maskedLandmarkEn}" belong to which country?`
        };
      } else if (qType === 'animal') {
        categoryBadge = { vi: '🐾 Động Vật & Sinh Thái', en: '🐾 Wildlife & Ecology' };
        visualHtml = `<span class="quiz-clue-emoji">${escapeHtml(s.animal?.emoji || '🐾')}</span>`;
        questionText = {
          vi: `Đất nước nào ở ${target.continent?.vi || ''} có loài vật biểu tượng là "${maskedAnimalVi}" và thủ đô là ${target.capital?.vi || ''}?`,
          en: `Which country in ${target.continent?.en || ''} has the national animal "${maskedAnimalEn}" and capital ${target.capital?.en || ''}?`
        };
      } else {
        categoryBadge = { vi: '🌍 Định Vị Trên Quả Địa Cầu 3D', en: '🌍 3D Globe Locator' };
        visualHtml = `<img src="${escapeHtml(flagUrl)}" alt="Flag" class="quiz-clue-flag" /><span class="quiz-clue-emoji">${escapeHtml(s.landmark?.emoji || '🧭')}</span>`;
        questionText = {
          vi: `Hãy xoay Quả Địa Cầu tới ${target.continent?.vi || ''} để tìm nước có thủ đô ${target.capital?.vi || ''} và kỳ quan "${maskedLandmarkVi}"!`,
          en: `Spin the Globe to ${target.continent?.en || ''} and find the country with capital ${target.capital?.en || ''} and landmark "${maskedLandmarkEn}"!`
        };
      }

      this.currentQuestion = {
        qType,
        target,
        options,
        categoryBadge,
        questionText,
        visualHtml,
        lastFeedback: null
      };

      this.renderQuestionUI();
      this.speakCurrentQuestion(false);
    }

    renderQuestionUI() {
      if (!this.currentQuestion) return;
      const q = this.currentQuestion;
      const lang = this.lang;

      if (this.categoryBadgeEl) {
        this.categoryBadgeEl.textContent = q.categoryBadge[lang];
      }
      if (this.visualClueEl) {
        this.visualClueEl.innerHTML = q.visualHtml;
      }
      if (this.questionTextEl) {
        this.questionTextEl.textContent = q.questionText[lang];
        const retry = document.getElementById('retry-note');
        if (retry) retry.textContent = q.retry?.[lang] || '';
      }

      if (this.optionsGridEl) {
        this.optionsGridEl.innerHTML = '';
        q.options.forEach(opt => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'quiz-option-btn';
          btn.dataset.countryId = opt.id;
          if (!this.answered && q.tried?.has(opt.id)) {
            btn.disabled = true;
            btn.classList.add('wrong');
          }
          if (this.answered) {
            btn.disabled = true;
            if (opt.id === q.target.id) {
              btn.classList.add('correct');
            } else if (q.selectedId === opt.id) {
              btn.classList.add('wrong');
            }
          }

          // Ẩn cờ trên các nút đáp án khi đề bài đang hiển thị quốc kỳ (tránh ghép hình đoán đúng 100%)
          const hideOptionFlag = !this.answered && (q.qType === 'flag_capital' || q.qType === 'globe_find');
          const flagUrl = `assets/ui/flags/${encodeURIComponent((opt.iso2 || 'un').toLowerCase())}.png`;
          btn.innerHTML = hideOptionFlag
            ? `<span>${escapeHtml(opt.name[lang])}</span>`
            : `<img src="${escapeHtml(flagUrl)}" alt="${escapeHtml(opt.name[lang])}" class="quiz-opt-flag" /><span>${escapeHtml(opt.name[lang])}</span>`;

          btn.addEventListener('click', () => this.submitAnswer(opt.id));
          this.optionsGridEl.appendChild(btn);
        });
      }

      if (this.feedbackBoxEl) {
        if (this.answered && q.lastFeedback) {
          this.feedbackBoxEl.classList.remove('hidden');
          if (this.feedbackTextEl) {
            this.feedbackTextEl.textContent = q.lastFeedback[lang];
          }
          this.syncQuizCompactLabels();
        } else {
          this.feedbackExpanded = false;
          this.feedbackBoxEl.classList.add('hidden');
        }
      }
    }

    narrate(payload, forceSpeak = true) {
      if (!this.isActive || !window.VoiceNarrator || (!forceSpeak && !window.VoiceNarrator.autoNarrate)) return;
      window.GeographyLessons?.cancelPendingNarration();
      window.VoiceNarrator.speakBilingual(payload, { startIndex: 0, forceSpeak });
      this.narrationPayload = window.VoiceNarrator.currentPayload;
    }

    stopNarration() {
      const narrator = window.VoiceNarrator;
      if (this.narrationPayload && narrator?.currentPayload === this.narrationPayload) narrator.stop();
      this.narrationPayload = null;
    }

    speakCurrentQuestion(forceSpeak = true) {
      if (!this.isActive || !this.currentQuestion || !window.VoiceNarrator) return;
      this.narrate(this.currentQuestion.questionText, forceSpeak);
    }

    /**
     * Nút Gợi ý: Xoay Quả Địa Cầu về phía vùng lãnh thổ của quốc gia đáp án
     */
    giveMapHint() {
      if (!this.isActive || !this.currentQuestion || !window.GlobeApp) return;
      const t = this.currentQuestion.target;
      window.GlobeApp.flyToCoordinates(t.lat, t.lng, 1.85, 1100);

      const hintSpeech = {
        vi: `Gợi ý địa lý cho em nhé: Đất nước này nằm ở ${t.continent.vi}, có thủ đô là ${t.capital.vi} và danh thắng ${t.symbols?.landmark?.vi || ''}. Hãy nhìn vào tâm màn hình Quả Địa Cầu!`,
        en: `Geography hint: This country is in ${t.continent.en}, its capital is ${t.capital.en}, and its landmark is ${t.symbols?.landmark?.en || ''}. Look at the center of the Globe!`
      };
      if (window.VoiceNarrator) {
        this.narrate(hintSpeech);
      }
    }

    /**
     * Khi học sinh bấm trực tiếp vào một quốc gia trên Quả Địa Cầu trong lúc đang mở Đố Vui
     */
    handleGlobeCountryClick(countryId) {
      if (!this.isActive || !this.currentQuestion || this.answered) return false;
      this.submitAnswer(countryId);
      return true;
    }

    /**
     * Kiểm tra đáp án học sinh chọn (từ nút bấm hoặc từ cú click trên Quả Địa Cầu)
     */
    submitAnswer(chosenId) {
      if (!this.isActive || !this.currentQuestion || this.answered) return;
      const q = this.currentQuestion;
      if (q.tried?.has(chosenId)) return;
      const isCorrect = chosenId === q.target.id;

      if (isCorrect) {
        this.answered = true;
        q.selectedId = chosenId;
        this.streak += 1;
        q.retry = null;
        window.EarthFX?.play(this.streak % 3 === 0 ? 'win' : 'right');
        const bonus = this.streak >= 3 ? 5 : 0;
        this.score += 10 + bonus;
        this.updateScoreAndRankUI();

        q.lastFeedback = {
          vi: `🎉 Chính xác tuyệt vời! Đó chính là ${q.target.name.vi}, với thủ đô ${q.target.capital.vi} tại ${q.target.continent.vi}. ${q.target.funFact.vi}`,
          en: `🎉 Awesome job! That is ${q.target.name.en}, with its capital ${q.target.capital.en} in ${q.target.continent.en}. ${q.target.funFact.en}`
        };

        this.renderQuestionUI();
        if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) this.launchConfetti();

        if (window.GlobeApp) {
          window.GlobeApp.setQuizHighlightId(q.target.id);
          window.GlobeApp.flyToCoordinates(q.target.lat, q.target.lng, 1.35, 1200);
        }

        if (window.VoiceNarrator) {
          this.narrate(q.lastFeedback, false);
        }
      } else {
        this.streak = 0;
        this.updateScoreAndRankUI();

        const wrongCountry = window.GlobeApp ? window.GlobeApp.getCountryById(chosenId) : null;
        const wrongNameVi = wrongCountry ? wrongCountry.name.vi : 'quốc gia đó';
        const wrongNameEn = wrongCountry ? wrongCountry.name.en : 'that country';

        if (this.optionsGridEl) {
          const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(chosenId) : chosenId.replace(/["\\]/g, '\\$&');
          const btn = this.optionsGridEl.querySelector(`[data-country-id="${safeId}"]`);
          if (btn) {
            btn.classList.add('wrong');
            btn.disabled = true;
          }
        }

        q.tried ??= new Set();
        q.tried.add(chosenId);
        window.EarthFX?.play('retry');
        q.retry = {
          vi: wrongNameVi + ' chưa khớp với gợi ý. Thử loại đáp án này và xem lại bản đồ nhé!',
          en: wrongNameEn + ' does not match the clue. Rule it out and check the map again!'
        };
        const retry = document.getElementById('retry-note');
        if (retry) retry.textContent = q.retry[this.lang];
        const retrySpeech = {
          vi: `Ồ, ${wrongNameVi} chưa phải đáp án đúng rồi! Em hãy đọc kỹ gợi ý hoặc bấm nút Gợi ý trên bản đồ để tìm ra đáp án nhé!`,
          en: `Oops, ${wrongNameEn} is not the right answer yet! Read the clue carefully or press the Map Hint button to try again!`
        };

        if (window.VoiceNarrator) {
          this.narrate(retrySpeech, false);
        }
      }
    }

    /**
     * Hiệu ứng pháo hoa giấy chúc mừng (Confetti) trên Canvas
     */
    launchConfetti() {
      if (!this.confettiCanvas || !this.confettiCtx) return;
      const colors = ['#FFD166', '#06D6A0', '#4CC9F0', '#FF6B6B', '#F15BB5', '#9B5DE5'];
      const w = this.confettiCanvas.width;
      const h = this.confettiCanvas.height;

      for (let i = 0; i < 95; i++) {
        this.confettiParticles.push({
          x: w * 0.5 + (Math.random() - 0.5) * 260,
          y: h * 0.35 + (Math.random() - 0.5) * 80,
          vx: (Math.random() - 0.5) * 14,
          vy: -Math.random() * 12 - 4,
          size: Math.random() * 8 + 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          alpha: 1
        });
      }

      if (!this.confettiAnimId) {
        const step = () => {
          this.confettiCtx.clearRect(0, 0, this.confettiCanvas.width, this.confettiCanvas.height);
          this.confettiParticles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.36;
            p.rot += p.vRot;
            p.alpha -= 0.012;

            this.confettiCtx.save();
            this.confettiCtx.globalAlpha = Math.max(0, p.alpha);
            this.confettiCtx.translate(p.x, p.y);
            this.confettiCtx.rotate(p.rot);
            this.confettiCtx.fillStyle = p.color;
            this.confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            this.confettiCtx.restore();
          });

          this.confettiParticles = this.confettiParticles.filter(
            p => p.alpha > 0 && p.y < this.confettiCanvas.height + 40
          );

          if (this.confettiParticles.length > 0) {
            this.confettiAnimId = requestAnimationFrame(step);
          } else {
            this.confettiCtx.clearRect(0, 0, this.confettiCanvas.width, this.confettiCanvas.height);
            this.confettiAnimId = null;
          }
        };
        this.confettiAnimId = requestAnimationFrame(step);
      }
    }
  }

  window.QuizMode = new QuizModeController();
})();
