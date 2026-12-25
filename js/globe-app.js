/**
 * ============================================================================
 * 3D INTERACTIVE EARTH GLOBE APPLICATION (js/globe-app.js)
 * - Quả Địa Cầu 3D tốc độ cao 60 FPS: các quốc gia phẳng với mặt biển, chỉ nổi
 *   khối 3D và sáng viền rực rỡ khi rê chuột vào (.polygonsTransitionDuration(0))
 * - Đường ranh giới nét đứt phân biệt 7 Châu lục (.pathsData)
 * - Chế độ "Xoay theo thực tế" (Tây sang Đông) kèm Bán cầu Ngày ☀️ & Đêm 🌙
 * - Tích hợp Cửa sổ Tranh Minh Họa Hoạt Hình cho toàn bộ 12 thẻ thông tin
 * ============================================================================
 */

(function () {
  'use strict';

  // Từ điển giao diện song ngữ (UI Strings)
  const UI_I18N = {
    vi: {
      appTitle: 'Khám Phá Trái Đất 3D',
      appSubtitle: 'Bản đồ Thế giới & Tranh Minh họa Hoạt hình cho Học sinh Tiểu học',
      modeKids: 'Bản đồ Rực rỡ',
      modeRealtime: 'Xoay theo thực tế',
      modeSatellite: 'Vệ tinh Thực tế',
      modeSymbols: 'Động vật & Cờ',
      quizBtn: 'Đố Vui Thám Hiểm',
      randomBtn: 'Ngẫu nhiên',
      searchPlaceholder: 'Tìm tên nước, thủ đô, động vật...',
      contAll: 'Tất cả',
      contAsia: 'Châu Á',
      contEurope: 'Châu Âu',
      contAfrica: 'Châu Phi',
      contNA: 'Bắc Mỹ',
      contSA: 'Nam Mỹ',
      contOceania: 'Châu Đại Dương',
      contAntarctica: 'Nam Cực',
      alphabetLabel: 'Chữ cái A-Z:',
      continentBordersLegend: 'Ranh giới Châu lục',
      countriesCountLabel: 'quốc gia',
      dnHudTitle: '🌓 Chế Độ Xoay Theo Thực Tế (Ngày & Đêm 2 Bán Cầu)',
      dnFastBtn: 'Tua nhanh 24h',
      dnRealBtn: 'Giờ thực tế',
      dnExplainBtn: 'Giải thích',
      dnDayHemiTitle: 'Bán cầu Ban ngày (Hướng về Mặt Trời)',
      dnNightHemiTitle: 'Bán cầu Ban đêm (Khuất bóng Mặt Trời)',
      narratorName: '🌟 Bé Sao Kể Chuyện',
      autoVoiceLabel: 'Tự động',
      quizModalTitle: 'Đố Vui Thám Hiểm Nhí',
      quizListenBtn: 'Nghe câu hỏi',
      quizHintBtn: 'Gợi ý bản đồ',
      quizGlobeInstruction: '💡 Em có thể bấm trực tiếp vào quốc gia đó trên Quả Địa Cầu 3D hoặc chọn 1 trong 4 đáp án dưới đây!',
      quizExploreCountry: 'Xem chi tiết nước này',
      quizNextBtn: 'Câu tiếp theo',
      listenFullStory: 'Nghe Full Câu Chuyện',
      listenAllFacts: 'Nghe Full Hồ Sơ',
      nanoBananaTip: 'Bấm vào <strong>bất kỳ thẻ thông tin nào</strong> bên dưới để mở <strong>Tranh Minh Họa Hoạt Hình</strong> mô tả chi tiết!',
      viewCartoonLabel: 'Xem tranh',
      nanoSpeakBtn: 'Nghe Thuyết Minh Tranh',
      nanoFactBoxLabel: 'Thông tin chính của thẻ:',
      nanoSceneDescLabel: 'Câu chuyện trong bức tranh hoạt hình:',
      tabOverview: 'Khám Phá & Kể Chuyện',
      tabPoster: 'Poster Song Ngữ',
      tabGallery: 'Thư Viện Ảnh',
      storySectionTitle: 'Câu Chuyện Khám Phá',
      symbolsSectionTitle: '4 Biểu Tượng Đặc Trưng (Bấm xem tranh 🎨)',
      comparisonTitle: 'So Sánh Trực Quan Dễ Hiểu',
      funFactTitle: 'Em Có Biết? (Sự Thật Thú Vị)',
      neighborsTitle: 'Bay Tới Các Nước Cùng Khu Vực',
      speakBtn: 'Nghe Full',
      showMoreBtn: 'Xem thêm',
      showLessBtn: 'Thu gọn',
      posterIntroText: '✨ Poster đồ họa dưới đây vẽ trực tiếp hình dáng bản đồ và các biểu tượng của quốc gia. Hãy thử bấm nút <strong>Đổi Ngôn Ngữ (VI ⇄ EN)</strong> để xem chữ trong hình tự động chuyển đổi tức thời!',
      speakPosterBtn: 'Thuyết minh Poster',
      zoomPosterBtn: 'Phóng to',
      galleryIntroText: '🎨 Khám phá bộ tranh minh họa & kiến thức song ngữ của từng quốc gia. Bấm vào từng bức ảnh để phóng to và nghe thuyết minh nhé!',
      lightboxSpeakBtn: 'Nghe thuyết minh bức ảnh này',
      drawerDefaultTitle: 'Danh sách các quốc gia',
      closeStripBtn: '✕ Đóng',
      voicePickerTitle: '🎙️ Phòng Thu 10 Giọng Đọc AI Chuyên Nghiệp',
      voicePickerSubtitle: 'Chọn 1 trong <strong>10 giọng AI (5 Nam • 5 Nữ)</strong> hỗ trợ Tiếng Việt &amp; Tiếng Anh.',
      geminiKeyLabel: 'Tùy chọn nâng cao: Nhập <strong>Gemini API Key</strong> để dùng trực tiếp <em>gemini-2.5-flash-preview-tts</em>:',
      geminiKeyPlaceholder: 'Dán Gemini API Key (AIza...) nếu có — Mặc định đã bật sẵn 10 giọng AI Neural HD miễn phí',
      saveGeminiKeyBtn: 'Lưu khóa',
      nanoStudioBadge: '🎨 Xưởng Tranh Minh Họa 3D',
      nanoMaximizeArt: '🔍 Phóng To Toàn Màn Hình',
      nanoLangSwitchLabel: '🌐 Tiếng Việt ⇄ English',
      ariaGlobeModes: 'Chế độ Quả Địa Cầu',
      ariaNarrator: 'Trợ lý kể chuyện Bé Sao',
      ariaVoicePicker: 'Chọn giọng thuyết minh AI chuyên nghiệp',
      titleBrandReset: 'Bấm để về góc nhìn toàn cầu',
      titleModeKids: 'Bản đồ các nước phẳng mượt với mặt biển, nổi khối 3D khi rê chuột vào',
      titleModeRealtime: 'Quả Địa Cầu tự xoay theo thực tế kèm ánh sáng Ngày & Đêm ở 2 bán cầu',
      titleModeSatellite: 'Bề mặt Trái Đất vệ tinh thực tế',
      titleModeSymbols: 'Hiển thị nhãn Động vật biểu tượng và Quốc kỳ trên mặt cầu',
      titleRandomCountry: 'Bay tới một quốc gia bất kỳ!',
      titleLangToggle: 'Đổi ngôn ngữ Tiếng Việt ⇄ English (Phím tắt: L)',
      titleClearSearch: 'Xóa tìm kiếm',
      titleToggleBorders: 'Bật/Tắt đường ranh giới nét đứt phân biệt 7 Châu lục',
      titleToggleStrip: 'Ẩn/Hiện danh sách quốc gia',
      titleDnSpeed: 'Chuyển giữa Giờ Mặt Trời Thực Tế và Tua Nhanh 24 Giờ',
      titleDnSpeak: 'Nghe Bé Sao giải thích hiện tượng Ngày và Đêm trên Trái Đất',
      titleZoomIn: 'Phóng to (+)',
      titleZoomOut: 'Thu nhỏ (-)',
      titleAutoRotate: 'Bật/Tắt tự động xoay',
      titleResetView: 'Đặt lại góc nhìn toàn cầu',
      titleFlyVietnam: 'Bay về Việt Nam thân yêu!',
      titleMascot: 'Bấm vào Bé Sao để nghe lời chào!',
      titleCloseVoicePicker: 'Đóng bảng chọn giọng',
      titleOpenVoicePicker: 'Bấm để mở danh sách 10 Giọng Đọc AI Chuyên Nghiệp (Remy, Andrew, Brian, William, Florian, Ava, Emma, Vivienne, Seraphina, Thalita)',
      titleCycleVoice: 'Đổi nhanh sang giọng AI tiếp theo (10 giọng AI)',
      titleVoicePlayPause: 'Phát / Tạm dừng giọng kể',
      titleVoiceReplay: 'Đọc lại từ đầu',
      titleVoiceStop: 'Dừng đọc',
      titleVoiceSpeed: 'Tốc độ đọc',
      titleVoiceAuto: 'Tự động thuyết minh khi chọn quốc gia',
      titleMinimizeNarrator: 'Thu gọn / Mở rộng hộp lời kể',
      titleQuizScore: 'Điểm số',
      titleQuizStreak: 'Chuỗi trả lời đúng liên tiếp',
      titleCloseQuiz: 'Đóng trò chơi',
      titleQuizSpeak: 'Nghe đọc câu hỏi',
      titleQuizHint: 'Gợi ý vị trí trên Quả Địa Cầu',
      titlePanelFlag: 'Bấm để xem Quốc kỳ & Tranh hoạt hình',
      titlePanelGreeting: 'Bấm để nghe câu chào!',
      titleClosePanel: 'Đóng bảng thông tin (Esc)',
      titleReadAllFacts: 'Đọc toàn bộ hồ sơ thông tin',
      titleCardStory: 'Bấm để xem Tranh Minh Họa Hoạt Hình cho Câu chuyện khám phá',
      titleSpeakStory: 'Nghe đọc câu chuyện',
      titleSpeakSymbols: 'Nghe đọc các biểu tượng',
      titleSpeakComparison: 'Nghe đọc so sánh',
      titleCardFunfact: 'Bấm để xem Tranh Minh Họa Hoạt Hình cho Sự thật thú vị',
      titleSpeakFunfact: 'Nghe đọc sự thật thú vị',
      titleNanoToggleArt: 'Phóng to toàn màn hình hoặc thu gọn khung thuyết minh',
      titleNanoLangSwitch: 'Đổi ngôn ngữ Tiếng Việt ⇄ English ngay trong tranh',
      titleCloseModal: 'Đóng cửa sổ (Esc)',
      titleNanoPrev: 'Xem thẻ hoạt hình trước',
      titleNanoNext: 'Xem thẻ hoạt hình tiếp theo'
    },
    en: {
      appTitle: '3D Earth Explorer',
      appSubtitle: 'World Atlas & Cartoon Illustrations for Elementary Students',
      modeKids: 'Kids Atlas',
      modeRealtime: 'Real-Time Day/Night',
      modeSatellite: 'Satellite View',
      modeSymbols: 'Wildlife & Flags',
      quizBtn: 'Explorer Quiz',
      randomBtn: 'Surprise Me',
      searchPlaceholder: 'Search country, capital, or animal (e.g. Vietnam, Kangaroo, Tokyo)...',
      contAll: 'All',
      contAsia: 'Asia',
      contEurope: 'Europe',
      contAfrica: 'Africa',
      contNA: 'North America',
      contSA: 'South America',
      contOceania: 'Oceania',
      contAntarctica: 'Antarctica',
      alphabetLabel: 'Alphabet A-Z:',
      continentBordersLegend: 'Continent Borders',
      countriesCountLabel: 'countries',
      dnHudTitle: '🌓 Real-Time Rotation (Day & Night Hemispheres)',
      dnFastBtn: 'Fast-Forward 24h',
      dnRealBtn: 'Real-Time Sun',
      dnExplainBtn: 'Explain Day/Night',
      dnDayHemiTitle: 'Daytime Hemisphere (Facing the Sun)',
      dnNightHemiTitle: 'Nighttime Hemisphere (Away from Sun)',
      narratorName: '🌟 Captain Star Narrator',
      autoVoiceLabel: 'Auto-Read',
      quizModalTitle: 'Little Explorer Quiz',
      quizListenBtn: 'Listen',
      quizHintBtn: 'Map Hint',
      quizGlobeInstruction: '💡 Click directly on the country on the 3D Globe or choose one of the 4 options below!',
      quizExploreCountry: 'Explore this country',
      quizNextBtn: 'Next Question',
      listenFullStory: 'Listen Full Story',
      listenAllFacts: 'Listen Full Profile',
      nanoBananaTip: 'Click on <strong>ANY info card</strong> below to open its <strong>Cartoon Illustration</strong> &amp; detailed story!',
      viewCartoonLabel: 'Cartoon',
      nanoSpeakBtn: 'Narrate Cartoon Scene',
      nanoFactBoxLabel: 'Key Fact of this Card:',
      nanoSceneDescLabel: 'Cartoon Scene Story:',
      tabOverview: 'Story & Facts',
      tabPoster: 'Bilingual Poster',
      tabGallery: 'Photo Gallery',
      storySectionTitle: 'Discovery Story',
      symbolsSectionTitle: '4 National Symbols (Click for Cartoon 🎨)',
      comparisonTitle: 'Kid-Friendly Visual Comparison',
      funFactTitle: 'Did You Know? (Fun Fact)',
      neighborsTitle: 'Fly to Nearby Countries',
      speakBtn: 'Listen Full',
      showMoreBtn: 'See more',
      showLessBtn: 'Collapse',
      posterIntroText: '✨ This interactive SVG infographic draws the real map silhouette and national symbols. Click the <strong>Language Switch (VI ⇄ EN)</strong> to see all graphic labels translate instantly!',
      speakPosterBtn: 'Narrate Poster',
      zoomPosterBtn: 'Enlarge',
      galleryIntroText: '🎨 Explore bilingual cartoon illustrations &amp; knowledge cards for each country. Click any image to enlarge and listen!',
      lightboxSpeakBtn: 'Listen to image narration',
      drawerDefaultTitle: 'List of Countries',
      closeStripBtn: '✕ Close',
      voicePickerTitle: '🎙️ 10 Expressive AI Neural Voices Studio',
      voicePickerSubtitle: 'Pick 1 of <strong>10 AI voices (5 Male • 5 Female)</strong> for Vietnamese &amp; English.',
      geminiKeyLabel: 'Optional: Enter a <strong>Gemini API Key</strong> to use <em>gemini-2.5-flash-preview-tts</em> directly:',
      geminiKeyPlaceholder: 'Paste Gemini API Key (AIza...) if available — 10 free AI Neural HD voices are ready by default',
      saveGeminiKeyBtn: 'Save Key',
      nanoStudioBadge: '🎨 3D Illustration Studio',
      nanoMaximizeArt: '🔍 Maximize Full-Window Art',
      nanoLangSwitchLabel: '🌐 Tiếng Việt ⇄ English',
      ariaGlobeModes: '3D Globe Display Modes',
      ariaNarrator: 'Captain Star Storyteller',
      ariaVoicePicker: 'Choose an expressive AI voice',
      titleBrandReset: 'Click to reset global view',
      titleModeKids: 'Vibrant flat map over ocean that extrudes on hover',
      titleModeRealtime: 'Real-time Earth rotation with Day & Night hemispheres',
      titleModeSatellite: 'Realistic satellite Earth surface',
      titleModeSymbols: 'Show iconic wildlife and flag pins on the globe',
      titleRandomCountry: 'Fly to a random country!',
      titleLangToggle: 'Switch language Tiếng Việt ⇄ English (Shortcut: L)',
      titleClearSearch: 'Clear search',
      titleToggleBorders: 'Toggle dashed boundaries between 7 continents',
      titleToggleStrip: 'Show / Hide country list drawer',
      titleDnSpeed: 'Toggle between Real-Time Solar Hour and 24h Fast-Forward',
      titleDnSpeak: 'Listen to Captain Star explain Day & Night on Earth',
      titleZoomIn: 'Zoom in (+)',
      titleZoomOut: 'Zoom out (-)',
      titleAutoRotate: 'Toggle auto-rotation',
      titleResetView: 'Reset global view',
      titleFlyVietnam: 'Fly back to Vietnam!',
      titleMascot: 'Click Captain Star to hear a greeting!',
      titleCloseVoicePicker: 'Close voice picker',
      titleOpenVoicePicker: 'Click to open 10 AI Voices (Remy, Andrew, Brian, William, Florian, Ava, Emma, Vivienne, Seraphina, Thalita)',
      titleCycleVoice: 'Switch to next AI voice (10 voices)',
      titleVoicePlayPause: 'Play / Pause narration',
      titleVoiceReplay: 'Replay from beginning',
      titleVoiceStop: 'Stop narration',
      titleVoiceSpeed: 'Reading speed',
      titleVoiceAuto: 'Auto-narrate when selecting a country',
      titleMinimizeNarrator: 'Minimize / Expand narrator box',
      titleQuizScore: 'Score',
      titleQuizStreak: 'Correct answer streak',
      titleCloseQuiz: 'Close quiz',
      titleQuizSpeak: 'Listen to question',
      titleQuizHint: 'Show hint on the Globe',
      titlePanelFlag: 'Click to view flag & cartoon card',
      titlePanelGreeting: 'Click to hear greeting!',
      titleClosePanel: 'Close country panel (Esc)',
      titleReadAllFacts: 'Read full country profile',
      titleCardStory: 'Click to view Cartoon Illustration for Discovery Story',
      titleSpeakStory: 'Listen to story',
      titleSpeakSymbols: 'Listen to symbols',
      titleSpeakComparison: 'Listen to comparison',
      titleCardFunfact: 'Click to view Cartoon Illustration for Fun Fact',
      titleSpeakFunfact: 'Listen to fun fact',
      titleNanoToggleArt: 'Maximize artwork or show bilingual description',
      titleNanoLangSwitch: 'Switch Tiếng Việt ⇄ English inside artwork',
      titleCloseModal: 'Close modal (Esc)',
      titleNanoPrev: 'Previous cartoon card',
      titleNanoNext: 'Next cartoon card'
    }
  };

  const HTML_I18N_KEYS = new Set([
    'nanoBananaTip',
    'posterIntroText',
    'voicePickerSubtitle',
    'geminiKeyLabel'
  ]);

  const FALLBACK_CARD_SVG =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%230b1f47'/%3E%3Ccircle cx='320' cy='155' r='56' fill='%234cc9f0' fill-opacity='0.2' stroke='%23ffd166' stroke-width='3'/%3E%3Ctext x='320' y='172' text-anchor='middle' font-size='52'%3E%F0%9F%8C%8D%3C/text%3E%3Ctext x='320' y='255' text-anchor='middle' font-family='sans-serif' font-size='22' font-weight='bold' fill='%23dbeafe'%3EIllustration unavailable%3C/text%3E%3C/svg%3E";

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function inlineFlagHtml(langCode) {
    const code = langCode === 'en' ? 'gb' : 'vn';
    const label = langCode === 'en' ? 'EN' : 'VI';
    const fallbackSvg = code === 'vn'
      ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 20'%3E%3Crect width='30' height='20' fill='%23da251d'/%3E%3Cpolygon points='15,4 16.8,9.5 22.5,9.5 17.9,12.8 19.6,18 15,14.8 10.4,18 12.1,12.8 7.5,9.5 13.2,9.5' fill='%23ff0'/%3E%3C/svg%3E"
      : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 20'%3E%3Crect width='30' height='20' fill='%23012169'/%3E%3Cpath d='M0,0 L30,20 M30,0 L0,20' stroke='%23fff' stroke-width='4'/%3E%3Cpath d='M0,0 L30,20 M30,0 L0,20' stroke='%23c8102e' stroke-width='2'/%3E%3Cpath d='M15,0 V20 M0,10 H30' stroke='%23fff' stroke-width='6'/%3E%3Cpath d='M15,0 V20 M0,10 H30' stroke='%23c8102e' stroke-width='3'/%3E%3C/svg%3E";
    return `<img src="assets/ui/flags/${code}.png" onerror="this.onerror=null;this.src='${fallbackSvg}'" alt="${label}" class="mini-flag" style="vertical-align:middle;margin-right:3px;" />`;
  }

  // Bảng màu rực rỡ, tươi sáng dành cho chế độ Kids Atlas Mode
  const KIDS_ATLAS_COLORS = [
    '#FF6B6B', // Đỏ san hô tươi
    '#FFD166', // Vàng nắng ấm
    '#06D6A0', // Xanh ngọc lục bảo
    '#4CC9F0', // Xanh da trời sáng
    '#F15BB5', // Hồng cánh sen
    '#FF9F1C', // Cam rực rỡ
    '#A855F7', // Tím mộng mơ
    '#38BDF8', // Xanh biển ngọc
    '#FB7185', // Hồng đào
    '#4ADE80', // Xanh lá non
    '#FBBF24', // Vàng hổ phách
    '#818CF8'  // Xanh chàm sáng
  ];

  // Bản đồ tên Châu lục song ngữ & Tọa độ tâm Châu lục
  const CONTINENT_NAMES = {
    'Asia':          { vi: 'Châu Á',           en: 'Asia',          lat: 34,  lng: 92,   emoji: '🏮' },
    'Europe':        { vi: 'Châu Âu',          en: 'Europe',        lat: 51,  lng: 18,   emoji: '🏰' },
    'Africa':        { vi: 'Châu Phi',         en: 'Africa',        lat: 5,   lng: 21,   emoji: '🦁' },
    'North America': { vi: 'Bắc Mỹ',           en: 'North America', lat: 44,  lng: -102, emoji: '🦅' },
    'South America': { vi: 'Nam Mỹ',           en: 'South America', lat: -16, lng: -60,  emoji: '🦜' },
    'Oceania':       { vi: 'Châu Đại Dương',   en: 'Oceania',       lat: -23, lng: 138,  emoji: '🦘' },
    'Antarctica':    { vi: 'Châu Nam Cực',     en: 'Antarctica',    lat: -76, lng: 15,   emoji: '🐧' },
    'Seven seas (open ocean)': { vi: 'Hải đảo Đại dương', en: 'Oceanic Islands', lat: 0, lng: -160, emoji: '🏝️' }
  };

  // 7 ĐƯỜNG RANH GIỚI NÉT ĐỨT PHÂN BIỆT CÁC CHÂU LỤC TRÊN QUẢ ĐỊA CẦU
  const CONTINENT_BOUNDARY_PATHS = [
    {
      id: 'border-eur-asia',
      name: { vi: 'Ranh giới Châu Âu – Châu Á (Dãy Ural – Biển Caspi – Biển Đen)', en: 'Europe – Asia Border (Urals – Caspian – Black Sea)' },
      color: '#00F5D4',
      coords: [
        [60.0, 69.5], [59.5, 65.0], [58.5, 60.0], [58.0, 55.0], [52.0, 51.5],
        [51.2, 47.0], [50.3, 42.5], [47.5, 42.2], [44.0, 42.8], [41.5, 42.0],
        [35.0, 42.2], [29.0, 41.2], [26.2, 40.0], [25.5, 38.0], [27.0, 35.5]
      ]
    },
    {
      id: 'border-asia-africa',
      name: { vi: 'Ranh giới Châu Á – Châu Phi (Kênh đào Suez – Biển Đỏ)', en: 'Asia – Africa Border (Suez Canal – Red Sea)' },
      color: '#FFD166',
      coords: [
        [32.3, 31.8], [32.5, 30.0], [34.5, 27.5], [38.0, 22.0],
        [41.0, 16.5], [43.4, 12.6], [48.0, 12.0], [53.0, 12.5]
      ]
    },
    {
      id: 'border-eur-africa',
      name: { vi: 'Ranh giới Châu Âu – Châu Phi (Eo biển Gibraltar – Địa Trung Hải)', en: 'Europe – Africa Border (Gibraltar – Mediterranean Sea)' },
      color: '#00F5D4',
      coords: [
        [-9.0, 35.8], [-5.5, 35.9], [0.0, 37.2], [7.5, 38.0],
        [12.0, 36.8], [18.0, 35.5], [25.5, 34.0], [32.3, 31.8]
      ]
    },
    {
      id: 'border-na-sa',
      name: { vi: 'Ranh giới Bắc Mỹ – Nam Mỹ (Eo đất Panama – Darién)', en: 'North – South America Border (Panama – Darién)' },
      color: '#FFD166',
      coords: [
        [-82.0, 5.5], [-79.5, 8.2], [-77.4, 8.0], [-76.8, 8.6], [-74.0, 11.8]
      ]
    },
    {
      id: 'border-asia-oceania',
      name: { vi: 'Ranh giới Châu Á – Châu Đại Dương (Đường Wallace – Biển Timor)', en: 'Asia – Oceania Border (Wallace/Weber Line – Timor Sea)' },
      color: '#00F5D4',
      coords: [
        [114.0, -11.5], [120.0, -10.5], [126.5, -8.5], [129.5, -5.0],
        [130.5, -1.0], [132.5, 2.5], [138.0, 5.0]
      ]
    },
    {
      id: 'border-asia-na',
      name: { vi: 'Ranh giới Châu Á – Bắc Mỹ (Eo biển Bering)', en: 'Asia – North America Border (Bering Strait)' },
      color: '#FFD166',
      coords: [
        [-168.9, 72.0], [-168.9, 65.8], [-171.5, 60.0], [-176.0, 53.0]
      ]
    },
    {
      id: 'border-antarctica',
      name: { vi: 'Ranh giới Châu Nam Cực (Vĩ tuyến 60° Nam)', en: 'Antarctic Continent Boundary (60°S Parallel)' },
      color: '#4CC9F0',
      coords: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, -60.0])
    }
  ];

  // Cơ sở dữ liệu mẫu giàu chi tiết (phòng trường hợp countries_database.js đang tổng hợp)
  const BUILTIN_COUNTRIES_FALLBACK = {
    VNM: {
      id: 'VNM', iso2: 'vn', lat: 16.0, lng: 106.0,
      name: { vi: 'Việt Nam', en: 'Vietnam' },
      officialName: { vi: 'Cộng hòa Xã hội Chủ nghĩa Việt Nam', en: 'Socialist Republic of Vietnam' },
      capital: { vi: 'Hà Nội', en: 'Hanoi' },
      continent: { vi: 'Châu Á', en: 'Asia' },
      area: { km2: 331212, vi: '331.212 km² (Dải đất hình chữ S bên bờ Biển Đông)', en: '331,212 km² (An S-shaped land along the East Sea)' },
      population: { count: 100300000, vi: 'Khoảng 100,3 triệu người (Đông dân thứ 15 thế giới)', en: 'About 100.3 million people (15th most populous in the world)' },
      ethnicity: { vi: '54 dân tộc anh em cùng chung sống đoàn kết (dân tộc Kinh chiếm khoảng 85%, cùng các dân tộc Tày, Thái, Mường, H’Mông, Khmer...)', en: '54 brotherly ethnic groups living in harmony (Kinh majority ~85%, alongside Tay, Thai, Muong, Hmong, Khmer...)' },
      economy: {
        currency: { vi: 'Đồng Việt Nam (VND)', en: 'Vietnamese Dong (VND)' },
        vi: 'Nổi tiếng thế giới về xuất khẩu gạo, cà phê, hạt điều, điện tử công nghệ cao và du lịch biển đảo.',
        en: 'World-famous for exporting rice, coffee, cashews, high-tech electronics, and coastal tourism.'
      },
      language: { vi: 'Tiếng Việt', en: 'Vietnamese', greeting: 'Xin chào! 👋' },
      symbols: {
        animal: { emoji: '🐃', vi: 'Trâu nước & Sao la quý hiếm', en: 'Water Buffalo & Rare Saola' },
        plant: { emoji: '🪷', vi: 'Hoa Sen hồng & Cây Tre xanh', en: 'Pink Lotus & Green Bamboo' },
        landmark: { emoji: '🏞️', vi: 'Vịnh Hạ Long, Phố cổ Hội An, Hồ Gươm', en: 'Ha Long Bay, Hoi An Ancient Town, Hoan Kiem Lake' },
        food: { emoji: '🍜', vi: 'Phở, Bánh mì, Nem rán', en: 'Pho Noodle Soup, Banh Mi, Spring Rolls' }
      },
      funFact: {
        vi: 'Việt Nam sở hữu hang Sơn Đoòng tại Quảng Bình — hang động tự nhiên lớn nhất hành tinh, đủ rộng để chứa cả một khu phố cao 40 tầng!',
        en: 'Vietnam is home to Son Doong Cave — the largest natural cave on Earth, big enough to fit an entire 40-story city block inside!'
      },
      story: {
        vi: 'Chào mừng các em đến với đất nước Việt Nam hình chữ S thân yêu! Từ những thửa ruộng bậc thang vàng óng vùng núi Tây Bắc, qua thủ đô Hà Nội nghìn năm văn hiến với Hồ Gươm xanh biếc, tới hàng nghìn đảo đá vôi kỳ vĩ ở Vịnh Hạ Long và miền Tây sông nước trù phú. Ở đâu các em cũng sẽ bắt gặp nụ cười hiếu khách, hương thơm của bát Phở nóng hổi và hình ảnh chú trâu chăm chỉ bên lũy tre làng!',
        en: 'Welcome to S-shaped Vietnam! Journey from golden terraced rice fields in the northern mountains, through thousand-year-old Hanoi and the emerald waters of Ha Long Bay, down to the lush Mekong Delta. Everywhere you go, you will meet warm smiles, taste delicious Pho, and see blooming pink lotus flowers!'
      },
      gallery: [
        {
          type: 'landmark', emoji: '🏞️',
          title: { vi: 'Vịnh Hạ Long', en: 'Ha Long Bay' },
          caption: { vi: 'Di sản thiên nhiên thế giới với gần 2.000 hòn đảo đá vôi kỳ vĩ trên mặt biển xanh ngọc.', en: 'UNESCO World Heritage site featuring nearly 2,000 limestone islands rising from emerald waters.' },
          wikiQuery: 'Ha_Long_Bay'
        },
        {
          type: 'animal', emoji: '🐃',
          title: { vi: 'Sao la & Trâu nước Việt Nam', en: 'Saola & Water Buffalo' },
          caption: { vi: 'Sao la được mệnh danh là "Kỳ lân châu Á" cực kỳ quý hiếm tại dãy Trường Sơn, còn trâu nước là người bạn thân thiết của nhà nông.', en: 'The Saola is known as the rare "Asian Unicorn", while the water buffalo is the faithful friend of Vietnamese farmers.' },
          wikiQuery: 'Water_buffalo'
        },
        {
          type: 'food', emoji: '🍜',
          title: { vi: 'Phở & Bánh Mì Việt Nam', en: 'Vietnamese Pho & Banh Mi' },
          caption: { vi: 'Hai món ăn Việt Nam nổi tiếng khắp năm châu, được đưa vào cả từ điển tiếng Anh quốc tế.', en: 'Two iconic Vietnamese dishes loved worldwide and listed in international English dictionaries.' },
          wikiQuery: 'Pho'
        }
      ]
    }
  };

  // Biểu tượng mặc định thông minh theo Châu lục / Tiểu vùng nếu một vùng lãnh thổ nhỏ chưa có chi tiết riêng
  const SUBREGION_DEFAULTS = {
    'South-Eastern Asia': {
      animal: { emoji: '🐘', vi: 'Voi châu Á & Chim nhiệt đới', en: 'Asian Elephant & Tropical Birds' },
      plant:  { emoji: '🪷', vi: 'Hoa Sen, Hoa Lan & Rừng nhiệt đới', en: 'Lotus, Orchids & Tropical Flora' },
      landmark: { emoji: '🛕', vi: 'Đền tháp cổ kính & Vịnh biển xanh', en: 'Ancient Temples & Emerald Bays' },
      food:   { emoji: '🍜', vi: 'Cơm gạo thơm, Mì & Hải sản nhiệt đới', en: 'Fragrant Rice, Noodles & Tropical Seafood' },
      greeting: 'Xin chào! 👋'
    },
    'Eastern Asia': {
      animal: { emoji: '🐼', vi: 'Gấu trúc, Sếu đầu đỏ & Hươu sao', en: 'Panda, Red-crowned Crane & Deer' },
      plant:  { emoji: '🌸', vi: 'Hoa Mai, Hoa Anh Đào & Trúc xanh', en: 'Plum Blossom, Cherry Blossom & Bamboo' },
      landmark: { emoji: '🏯', vi: 'Cung điện cổ kính & Núi cao hùng vĩ', en: 'Historic Palaces & Majestic Mountains' },
      food:   { emoji: '🥟', vi: 'Bánh bao, Mì truyền thống & Trà đạo', en: 'Dumplings, Traditional Noodles & Tea' },
      greeting: 'Hello! 👋'
    },
    'Southern Asia': {
      animal: { emoji: '🐅', vi: 'Hổ Bengal, Voi & Báo tuyết', en: 'Bengal Tiger, Elephant & Snow Leopard' },
      plant:  { emoji: '🌺', vi: 'Hoa Sen, Hoa Đỗ quyên & Cây Đa', en: 'Lotus, Rhododendron & Banyan Tree' },
      landmark: { emoji: '🕌', vi: 'Đền đài cổ đại & Dãy núi Himalaya', en: 'Ancient Temples & Himalayan Peaks' },
      food:   { emoji: '🍛', vi: 'Cà ri gia vị, Bánh mì dẹt & Cơm Biryani', en: 'Spiced Curry, Flatbread & Biryani' },
      greeting: 'Namaste! 🙏'
    },
    'Western Asia': {
      animal: { emoji: '🐪', vi: 'Lạc đà sa mạc, Linh dương Oryx & Chim ưng', en: 'Desert Camel, Arabian Oryx & Falcon' },
      plant:  { emoji: '🌴', vi: 'Cây Chà là & Cây Tuyết tùng', en: 'Date Palm & Cedar Tree' },
      landmark: { emoji: '🕌', vi: 'Thành cổ lịch sử & Ốc đảo sa mạc', en: 'Historic Citadels & Desert Oases' },
      food:   { emoji: '🥙', vi: 'Bánh mì Pita, Hummus & Thịt nướng Kebab', en: 'Pita Bread, Hummus & Kebab' },
      greeting: 'Marhaban! 👋'
    },
    'Africa': {
      animal: { emoji: '🦁', vi: 'Sư tử, Voi thảo nguyên & Hươu cao cổ', en: 'Lion, Savannah Elephant & Giraffe' },
      plant:  { emoji: '🌳', vi: 'Cây Bao báp khổng lồ & Cây Keo thảo nguyên', en: 'Giant Baobab & Acacia Tree' },
      landmark: { emoji: '🌅', vi: 'Thảo nguyên hoang dã & Thác nước hùng vĩ', en: 'Wild Savannahs & Majestic Waterfalls' },
      food:   { emoji: '🍲', vi: 'Bánh ngũ cốc truyền thống & Trái cây nhiệt đới', en: 'Traditional Grain Dishes & Tropical Fruits' },
      greeting: 'Hello! Jambo! 👋'
    },
    'Europe': {
      animal: { emoji: '🦌', vi: 'Hươu đỏ, Đại bàng & Thiên nga trắng', en: 'Red Deer, Golden Eagle & White Swan' },
      plant:  { emoji: '🌷', vi: 'Hoa Hồng, Hoa Tulip & Cây Sồi cổ thụ', en: 'Rose, Tulip & Ancient Oak Tree' },
      landmark: { emoji: '🏰', vi: 'Lâu đài cổ tích & Quảng trường lịch sử', en: 'Fairytale Castles & Historic Squares' },
      food:   { emoji: '🥐', vi: 'Bánh mì nướng, Phô mai & Bánh ngọt truyền thống', en: 'Artisan Bread, Cheese & Pastries' },
      greeting: 'Hello! 👋'
    },
    'North America': {
      animal: { emoji: '🦅', vi: 'Đại bàng, Gấu nâu & Chim Toucan nhiệt đới', en: 'Eagle, Brown Bear & Tropical Toucan' },
      plant:  { emoji: '🍁', vi: 'Cây Phong lá đỏ, Hoa Lan & Cây Thông', en: 'Maple Tree, Orchid & Pine' },
      landmark: { emoji: '🏞️', vi: 'Vườn quốc gia kỳ vĩ & Bờ biển xanh', en: 'Grand National Parks & Turquoise Coasts' },
      food:   { emoji: '🌮', vi: 'Bánh ngô truyền thống, Siro lá phong & Trái cây', en: 'Traditional Corn Dishes, Maple Treats & Fruit' },
      greeting: 'Hello! Hola! 👋'
    },
    'South America': {
      animal: { emoji: '🦙', vi: 'Lạc đà không bướu Llama, Vẹt Macaw & Chim Thần ưng', en: 'Andean Llama, Macaw & Condor' },
      plant:  { emoji: '🌺', vi: 'Hoa Lan rừng Amazon & Cây Ceibo', en: 'Amazonian Orchid & Ceibo Tree' },
      landmark: { emoji: '⛰️', vi: 'Dãy núi Andes hùng vĩ & Rừng mưa nhiệt đới', en: 'Majestic Andes Mountains & Rainforest' },
      food:   { emoji: '🥟', vi: 'Bánh Empanada, Ngô nướng & Cacao nguyên chất', en: 'Empanadas, Roasted Corn & Pure Cocoa' },
      greeting: '¡Hola! 👋'
    },
    'Oceania': {
      animal: { emoji: '🐢', vi: 'Rùa biển xanh, Cá heo & Chim biển nhiệt đới', en: 'Green Sea Turtle, Dolphin & Seabirds' },
      plant:  { emoji: '🌺', vi: 'Hoa Dâm bụt nhiệt đới, Dừa biển & Dương xỉ bạc', en: 'Tropical Hibiscus, Coconut Palm & Silver Fern' },
      landmark: { emoji: '🏝️', vi: 'Rạn san hô rực rỡ & Đảo ngọc Thái Bình Dương', en: 'Coral Reefs & Pacific Lagoons' },
      food:   { emoji: '🥥', vi: 'Trái cây nhiệt đới, Dừa tươi & Hải sản biển đảo', en: 'Tropical Fruits, Fresh Coconut & Island Seafood' },
      greeting: 'Hello! Kia Ora! 🌺'
    }
  };

  class GlobeApplication {
    constructor() {
      this.lang = 'vi';
      this.globeMode = 'kids'; // 'kids' | 'realtime' | 'satellite' | 'symbols'
      this.autoRotate = true;
      this.showContinentBorders = true;

      // Trạng thái chế độ Ngày & Đêm thực tế ở 2 bán cầu
      this.dayNightMesh = null;
      this.dayNightUniforms = null;
      this.dayNightFastForward = false;
      this.simulatedSolarHours = 12.0; // Giờ GMT+7 mô phỏng khi tua nhanh
      this._dayNightRafId = null;
      this._dayNightLastTime = 0;
      this._raycastMeshesCache = null;
      this._lastPointerUpHandledAt = 0;

      this.geoFeatures = [];
      this.featureById = new Map();
      this.countriesById = new Map();
      this.countriesList = [];

      this.selectedCountryId = null;
      this.hoveredCountryId = null;
      this.quizHighlightId = null;

      this.activeContinent = 'ALL';
      this.activeLetter = 'ALL';
      this.searchQuery = '';

      this.globe = null;
      this.kidsOceanDataUrl = null;

      this.initStarfield();
      this.initDOM();
      this.bootstrapDataAndGlobe();
    }

    /**
     * Khởi tạo bầu trời sao nhẹ mượt trên Canvas nền (tiết kiệm tối đa GPU cho Quả Địa Cầu 3D)
     */
    initStarfield() {
      const canvas = document.getElementById('starfield-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let stars = [];

      const drawStars = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          ctx.globalAlpha = s.alpha;
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x, s.y, s.size, s.size);
        }
      };

      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const count = Math.min(110, Math.floor((canvas.width * canvas.height) / 14000));
        stars = Array.from({ length: count }, () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: Math.random() * 2.0 + 1.0,
          alpha: Math.random() * 0.65 + 0.25,
          color: Math.random() > 0.8 ? '#FFD166' : Math.random() > 0.6 ? '#4CC9F0' : '#FFFFFF'
        }));
        drawStars();
      };

      resize();
      window.addEventListener('resize', resize);
    }

    /**
     * Tạo kết cấu đại dương tươi sáng có đường kinh tuyến/vĩ tuyến cho chế độ Kids Atlas Mode
     */
    createKidsOceanTexture() {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 512;
      const ctx = c.getContext('2d');

      const grad = ctx.createLinearGradient(0, 0, 0, c.height);
      grad.addColorStop(0, '#0B4F8A');
      grad.addColorStop(0.25, '#0E74BC');
      grad.addColorStop(0.5, '#1292DC');
      grad.addColorStop(0.75, '#0E74BC');
      grad.addColorStop(1, '#0B4F8A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;

      for (let x = 0; x <= c.width; x += c.width / 18) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, c.height);
        ctx.stroke();
      }
      for (let y = 0; y <= c.height; y += c.height / 12) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(c.width, y);
        ctx.stroke();
      }

      // Đường Xích Đạo nổi bật nhẹ
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, c.height / 2);
      ctx.lineTo(c.width, c.height / 2);
      ctx.stroke();

      return c.toDataURL('image/png');
    }

    initDOM() {
      this.viewportEl = document.getElementById('globe-viewport');
      this.tooltipEl = document.getElementById('globe-tooltip');
      this.loadingOverlayEl = document.getElementById('loading-overlay');
      this.loaderProgressEl = document.getElementById('loader-progress-fill');

      // Nút Header & Chế độ
      this.btnBrandReset = document.getElementById('btn-brand-reset');
      this.btnLangToggle = document.getElementById('btn-lang-toggle');
      this.langPillVi = document.getElementById('lang-pill-vi');
      this.langPillEn = document.getElementById('lang-pill-en');
      this.btnRandomCountry = document.getElementById('btn-random-country');

      this.modeBtns = document.querySelectorAll('.mode-btn');

      // Bảng Ngày & Đêm 2 Bán Cầu (Real-time HUD)
      this.dayNightHudEl = document.getElementById('day-night-hud');
      this.btnDnSpeedToggle = document.getElementById('btn-dn-speed-toggle');
      this.dnSpeedLabelEl = document.getElementById('dn-speed-label');
      this.btnDnSpeak = document.getElementById('btn-dn-speak');
      this.dnDayContinentsEl = document.getElementById('dn-day-continents');
      this.dnNightContinentsEl = document.getElementById('dn-night-continents');
      this.dnSolarClockEl = document.getElementById('dn-solar-clock');

      // Tìm kiếm, Châu lục, Ranh giới Châu lục & A-Z
      this.searchInput = document.getElementById('country-search-input');
      this.btnClearSearch = document.getElementById('btn-clear-search');
      this.searchDropdown = document.getElementById('search-results-dropdown');
      this.continentChips = document.querySelectorAll('.continent-chip');
      this.alphabetButtonsEl = document.getElementById('alphabet-buttons');
      this.btnToggleContinentBorders = document.getElementById('btn-toggle-continent-borders');
      this.btnToggleStrip = document.getElementById('btn-toggle-country-strip');
      this.stripCountBadge = document.getElementById('strip-count-badge');
      this.stripChevron = document.getElementById('strip-chevron');
      this.drawerStripEl = document.getElementById('country-drawer-strip');
      this.drawerFilterTitleEl = document.getElementById('drawer-filter-title');
      this.btnCloseStrip = document.getElementById('btn-close-strip');
      this.countryCardsScrollEl = document.getElementById('country-cards-scroll');

      // Điều khiển Camera góc trái
      this.btnZoomIn = document.getElementById('btn-zoom-in');
      this.btnZoomOut = document.getElementById('btn-zoom-out');
      this.btnAutoRotate = document.getElementById('btn-auto-rotate');
      this.btnResetView = document.getElementById('btn-reset-view');
      this.btnFlyVietnam = document.getElementById('btn-fly-vietnam');

      // Panel Khám Phá Quốc Gia
      this.countryPanelEl = document.getElementById('country-explorer-panel');
      this.btnClosePanel = document.getElementById('btn-close-panel');
      this.panelFlagWrap = document.getElementById('panel-flag-wrap');
      this.panelFlagImg = document.getElementById('panel-flag-img');
      this.panelContinentBadge = document.getElementById('panel-continent-badge');
      this.panelIsoBadge = document.getElementById('panel-iso-badge');
      this.btnPanelGreeting = document.getElementById('btn-panel-greeting');
      this.panelGreetingText = document.getElementById('panel-greeting-text');
      this.panelCountryName = document.getElementById('panel-country-name');
      this.panelOfficialName = document.getElementById('panel-official-name');
      this.panelSecondaryName = document.getElementById('panel-secondary-name');

      this.btnNarrateStory = document.getElementById('btn-narrate-country-story');
      this.btnNarrateAllFacts = document.getElementById('btn-narrate-all-facts');
      this.panelTabs = document.querySelectorAll('.panel-tab');

      this.cardStoryBoxEl = document.getElementById('card-story-box');
      this.cardFunfactBoxEl = document.getElementById('card-funfact-box');
      this.panelStoryImg = document.getElementById('panel-story-img');
      this.panelFunfactImg = document.getElementById('panel-funfact-img');
      this.panelStoryText = document.getElementById('panel-story-text');
      this.panelSymbolsGrid = document.getElementById('panel-symbols-grid');
      this.panelFactsGrid = document.getElementById('panel-facts-grid');
      this.panelFunfactText = document.getElementById('panel-funfact-text');
      this.btnToggleStoryDetail = document.getElementById('btn-toggle-story-detail');
      this.btnToggleFunfactDetail = document.getElementById('btn-toggle-funfact-detail');
      this.panelNeighborsList = document.getElementById('panel-neighbors-list');

      this.btnSpeakStory = document.getElementById('btn-speak-story');
      this.btnSpeakSymbols = document.getElementById('btn-speak-symbols');
      this.btnSpeakComparison = document.getElementById('btn-speak-comparison');
      this.btnSpeakFunfact = document.getElementById('btn-speak-funfact');

      this.bindEvents();
    }

    bindEvents() {
      // Đổi ngôn ngữ tức thời (Nút bấm hoặc phím L)
      if (this.btnLangToggle) {
        this.btnLangToggle.addEventListener('click', () => {
          this.setLanguage(this.lang === 'vi' ? 'en' : 'vi');
        });
      }

      window.addEventListener('keydown', e => {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') {
          if (e.key === 'Escape') {
            document.activeElement.blur();
            this.hideSearchDropdown();
          }
          return;
        }
        if (e.key.toLowerCase() === 'l') {
          this.setLanguage(this.lang === 'vi' ? 'en' : 'vi');
        } else if (e.key === 'Escape') {
          if (window.NanoBananaCartoon && window.NanoBananaCartoon.isOpen()) {
            window.NanoBananaCartoon.closeModal();
          } else if (window.BilingualGallery && window.BilingualGallery.activeLightboxData) {
            window.BilingualGallery.closeLightbox();
          } else if (this.countryPanelEl && !this.countryPanelEl.classList.contains('hidden')) {
            this.closeCountryPanel();
          }
        }
      });

      // Chuyển đổi 4 chế độ hiển thị Quả Địa Cầu
      this.modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-mode');
          this.setGlobeMode(mode);
        });
      });

      // Nút bật/tắt đường ranh giới nét đứt phân biệt Châu lục
      if (this.btnToggleContinentBorders) {
        this.btnToggleContinentBorders.addEventListener('click', () => {
          this.showContinentBorders = !this.showContinentBorders;
          this.btnToggleContinentBorders.classList.toggle('active', this.showContinentBorders);
          this.updateContinentPathsAndHoverBorder();
          this.update3DSymbolPins();
        });
      }

      // Nút điều khiển trong Bảng Ngày & Đêm 2 Bán Cầu
      if (this.btnDnSpeedToggle) {
        this.btnDnSpeedToggle.addEventListener('click', () => {
          this.dayNightFastForward = !this.dayNightFastForward;
          this.btnDnSpeedToggle.classList.toggle('active', this.dayNightFastForward);
          const dict = UI_I18N[this.lang];
          if (this.dnSpeedLabelEl) {
            this.dnSpeedLabelEl.textContent = this.dayNightFastForward ? dict.dnRealBtn : dict.dnFastBtn;
          }
        });
      }
      if (this.btnDnSpeak) {
        this.btnDnSpeak.addEventListener('click', () => {
          if (!window.VoiceNarrator) return;
          window.GeographyLessons?.cancelPendingNarration();
          const lists = this.dayNightContinentKeys || { day: [], night: [] };
          const names = lang => ({
            day: lists.day.map(key => CONTINENT_NAMES[key][lang]).join(', ') || (lang === 'vi' ? 'Thái Bình Dương' : 'Pacific Ocean'),
            night: lists.night.map(key => CONTINENT_NAMES[key][lang]).join(', ') || (lang === 'vi' ? 'Đại Tây Dương' : 'Atlantic Ocean')
          });
          const vi = names('vi');
          const en = names('en');
          window.VoiceNarrator.speakBilingual({
            vi: `Trái Đất của chúng ta tự quay quanh trục từ Tây sang Đông một vòng hết 24 giờ! Vì Trái Đất hình cầu nên bất cứ lúc nào cũng chỉ có một nửa hướng về Mặt Trời là Ban Ngày (${vi.day}), còn nửa kia khuất bóng Mặt Trời là Ban Đêm (${vi.night})!`,
            en: `Our planet Earth rotates on its axis from West to East once every 24 hours! Because Earth is a sphere, one half always faces the Sun experiencing Daytime (${en.day}), while the opposite hemisphere faces away into Nighttime (${en.night})!`
          }, { startIndex: 0, forceSpeak: true });
        });
      }

      // Nút Khám phá ngẫu nhiên
      if (this.btnRandomCountry) {
        this.btnRandomCountry.addEventListener('click', () => this.selectRandomCountry());
      }

      // Nút Reset góc nhìn & Bay về Việt Nam
      if (this.btnBrandReset) {
        this.btnBrandReset.addEventListener('click', () => this.resetGlobeView());
      }
      if (this.btnResetView) {
        this.btnResetView.addEventListener('click', () => this.resetGlobeView());
      }
      if (this.btnFlyVietnam) {
        this.btnFlyVietnam.addEventListener('click', () => {
          this.selectCountryById('VNM', { fly: true, openPanel: true });
        });
      }
      if (this.btnAutoRotate) {
        this.btnAutoRotate.addEventListener('click', () => {
          this.setAutoRotate(!this.autoRotate);
        });
      }
      if (this.btnZoomIn) {
        this.btnZoomIn.addEventListener('click', () => this.zoomGlobe(-0.45));
      }
      if (this.btnZoomOut) {
        this.btnZoomOut.addEventListener('click', () => this.zoomGlobe(0.55));
      }

      // Ô tìm kiếm thông minh
      if (this.searchInput) {
        this.searchInput.addEventListener('input', () => {
          this.searchQuery = this.searchInput.value.trim();
          if (this.btnClearSearch) {
            this.btnClearSearch.classList.toggle('hidden', !this.searchQuery);
          }
          this.renderSearchDropdown();
        });
        this.searchInput.addEventListener('focus', () => {
          if (this.searchQuery) this.renderSearchDropdown();
        });
      }
      if (this.btnClearSearch) {
        this.btnClearSearch.addEventListener('click', () => {
          this.searchQuery = '';
          if (this.searchInput) this.searchInput.value = '';
          this.btnClearSearch.classList.add('hidden');
          this.hideSearchDropdown();
        });
      }
      document.addEventListener('click', e => {
        if (!e.target.closest('.search-box-wrap')) {
          this.hideSearchDropdown();
        }
      });

      // Bộ lọc Châu lục
      this.continentChips.forEach(chip => {
        chip.addEventListener('click', () => {
          const cont = chip.getAttribute('data-continent');
          this.setContinentFilter(cont);
        });
      });

      // Khay danh sách quốc gia A-Z
      if (this.btnToggleStrip) {
        this.btnToggleStrip.addEventListener('click', () => this.toggleCountryStrip());
      }
      if (this.btnCloseStrip) {
        this.btnCloseStrip.addEventListener('click', () => this.closeCountryStrip());
      }

      // Panel Khám phá Quốc gia
      if (this.btnClosePanel) {
        this.btnClosePanel.addEventListener('click', () => this.closeCountryPanel());
      }
      this.panelTabs.forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
          const targetTab = tabBtn.getAttribute('data-tab');
          this.switchPanelTab(targetTab);
        });
      });

      if (this.btnNarrateStory) {
        this.btnNarrateStory.addEventListener('click', () => {
          const voice = window.VoiceNarrator;
          if (voice?.isSpeaking && voice.sourceButton === this.btnNarrateStory.id) {
            voice.togglePlayPause();
            return;
          }
          const c = this.getSelectedCountry();
          if (c && window.VoiceNarrator) {
            this.narrate('speakCountryStory', c, true);
          }
        });
      }
      if (this.btnNarrateAllFacts) {
        this.btnNarrateAllFacts.addEventListener('click', () => {
          const voice = window.VoiceNarrator;
          if (voice?.isSpeaking && voice.sourceButton === this.btnNarrateAllFacts.id) {
            voice.togglePlayPause();
            return;
          }
          const c = this.getSelectedCountry();
          if (c && window.VoiceNarrator) {
            this.narrate('speakCountryProfile', c);
          }
        });
      }
      if (this.btnPanelGreeting) {
        this.btnPanelGreeting.addEventListener('click', () => {
          const c = this.getSelectedCountry();
          if (c && window.VoiceNarrator) {
            const greetVi = c.language?.greeting || 'Xin chào!';
            const greetEn = c.language?.greetingEn || greetVi;
            this.narrate('speakBilingual', {
              vi: `Ở ${c.name.vi}, người dân nói ${c.language.vi} và chào nhau là: ${greetVi}`,
              en: `In ${c.name.en}, people speak ${c.language.en} and greet each other with: ${greetEn}`
            }, { startIndex: 0, forceSpeak: true });
          }
        });
      }
      if (this.panelFlagWrap) {
        this.panelFlagWrap.addEventListener('click', () => {
          const c = this.getSelectedCountry();
          if (c && window.NanoBananaCartoon) {
            window.NanoBananaCartoon.openCardModal(c, 'capital');
          }
        });
      }

      // Click vào hộp Câu chuyện hoặc hộp Sự thật thú vị -> Mở Tranh Minh Họa Hoạt Hình
      if (this.cardStoryBoxEl) {
        this.cardStoryBoxEl.addEventListener('click', e => {
          if (e.target.closest('#btn-speak-story, .kptg-toggle-detail')) return;
          const c = this.getSelectedCountry();
          if (c && window.NanoBananaCartoon) {
            window.NanoBananaCartoon.openCardModal(c, 'story');
          }
        });
      }
      if (this.cardFunfactBoxEl) {
        this.cardFunfactBoxEl.addEventListener('click', e => {
          if (e.target.closest('#btn-speak-funfact, .kptg-toggle-detail')) return;
          const c = this.getSelectedCountry();
          if (c && window.NanoBananaCartoon) {
            window.NanoBananaCartoon.openCardModal(c, 'funFact');
          }
        });
      }
      if (this.btnToggleStoryDetail && this.panelStoryText) {
        this.btnToggleStoryDetail.addEventListener('click', e => {
          e.stopPropagation();
          const expanded = this.panelStoryText.classList.toggle('expanded');
          this.btnToggleStoryDetail.setAttribute('aria-expanded', String(expanded));
          this.btnToggleStoryDetail.textContent = expanded ? UI_I18N[this.lang].showLessBtn : UI_I18N[this.lang].showMoreBtn;
        });
      }
      if (this.btnToggleFunfactDetail && this.panelFunfactText) {
        this.btnToggleFunfactDetail.addEventListener('click', e => {
          e.stopPropagation();
          const expanded = this.panelFunfactText.classList.toggle('expanded');
          this.btnToggleFunfactDetail.setAttribute('aria-expanded', String(expanded));
          this.btnToggleFunfactDetail.textContent = expanded ? UI_I18N[this.lang].showLessBtn : UI_I18N[this.lang].showMoreBtn;
        });
      }

      // Nút loa riêng cho từng hộp lớn trong Tab Overview
      if (this.btnSpeakStory) {
        this.btnSpeakStory.addEventListener('click', e => {
          e.stopPropagation();
          const c = this.getSelectedCountry();
          if (c && window.VoiceNarrator) {
            this.narrate('speakBilingual', c.story, { startIndex: 0, forceSpeak: true });
          }
        });
      }
      if (this.btnSpeakSymbols) {
        this.btnSpeakSymbols.addEventListener('click', e => {
          e.stopPropagation();
          const c = this.getSelectedCountry();
          if (!c || !window.VoiceNarrator) return;
          const s = c.symbols;
          this.narrate('speakBilingual', {
            vi: `Tại ${c.name.vi}, loài động vật tiêu biểu là ${s.animal.vi}, loài thực vật biểu tượng là ${s.plant.vi}. Danh thắng nổi tiếng là ${s.landmark.vi}, cùng món ăn đặc trưng là ${s.food.vi}.`,
            en: `In ${c.name.en}, the iconic wildlife is the ${s.animal.en}, and the national plant is the ${s.plant.en}. Its famous landmark is ${s.landmark.en}, alongside the traditional dish ${s.food.en}.`
          }, { startIndex: 0, forceSpeak: true });
        });
      }
      if (this.btnSpeakComparison) {
        this.btnSpeakComparison.addEventListener('click', e => {
          e.stopPropagation();
          if (window.BilingualGallery && window.BilingualGallery.currentComparisonSpeech && window.VoiceNarrator) {
            this.narrate('speakBilingual', window.BilingualGallery.currentComparisonSpeech, {
              startIndex: 0,
              forceSpeak: true
            });
          }
        });
      }
      if (this.btnSpeakFunfact) {
        this.btnSpeakFunfact.addEventListener('click', e => {
          e.stopPropagation();
          const c = this.getSelectedCountry();
          if (c && window.VoiceNarrator) {
            this.narrate('speakBilingual', {
              vi: c.funFact.vi,
              en: c.funFact.en
            }, { startIndex: 0, forceSpeak: true });
          }
        });
      }

      // Theo dõi di chuột trên khung 3D để đặt vị trí Tooltip nổi
      window.addEventListener('mousemove', e => {
        if (!this.tooltipEl || this.tooltipEl.classList.contains('hidden')) return;
        const maxX = window.innerWidth - 320;
        const maxY = window.innerHeight - 190;
        const x = Math.min(maxX, e.clientX);
        const y = Math.min(maxY, e.clientY);
        this.tooltipEl.style.left = `${x}px`;
        this.tooltipEl.style.top = `${y}px`;
      });
    }

    /**
     * Nạp GeoJSON và hợp nhất với cơ sở dữ liệu quốc gia
     */
    async bootstrapDataAndGlobe() {
      this.setLoaderProgress(55);

      try {
        let geojson = window.WORLD_GEOJSON || null;
        if (!geojson) {
          try {
            const res = await fetch('data/ne_50m_admin_0_countries.geojson');
            if (res.ok) geojson = await res.json();
          } catch (err) {
            console.warn('Fetch geojson fallback:', err);
          }
        }

        if (!geojson || !Array.isArray(geojson.features)) {
          console.error('Không tìm thấy dữ liệu GeoJSON!');
          return;
        }

        this.geoFeatures = geojson.features;
        this.setLoaderProgress(80);

        this.processAllCountriesData();
        this.renderAlphabetBar();
        this.updateContinentChipCounts();
        this.renderCountryStripCards();

        this.init3DGlobe();
      } catch (err) {
        console.error('Lỗi khi khởi tạo Quả Địa Cầu 3D:', err);
      } finally {
        this.setLoaderProgress(100);
        setTimeout(() => {
          if (this.loadingOverlayEl) {
            this.loadingOverlayEl.classList.add('fade-out');
          }
        }, 220);
      }
    }

    setLoaderProgress(pct) {
      if (this.loaderProgressEl) {
        this.loaderProgressEl.style.width = `${pct}%`;
      }
    }

    getFeatureId(feature) {
      if (!feature || !feature.properties) return 'UNK';
      const p = feature.properties;
      return p.ADM0_A3 || p.ISO_A3 || p.GU_A3 || p.SOV_A3 || p.NAME;
    }

    estimateAreaFromFeature(feature) {
      const bbox = feature.bbox;
      if (!bbox || bbox.length < 4) return 45000;
      const dLng = Math.abs(bbox[2] - bbox[0]);
      const dLat = Math.abs(bbox[3] - bbox[1]);
      const midLatRad = (((bbox[1] + bbox[3]) / 2) * Math.PI) / 180;
      const approxKm2 = Math.round(dLng * 111 * Math.cos(midLatRad) * (dLat * 111) * 0.48);
      return Math.max(50, approxKm2);
    }

    /**
     * Chuẩn hóa dữ liệu của từng quốc gia để đảm bảo 100% đủ trường song ngữ
     */
    normalizeCountryEntry(id, rawDb, feature) {
      const p = (feature && feature.properties) ? feature.properties : {};
      const fallback = BUILTIN_COUNTRIES_FALLBACK[id] || {};
      const src = rawDb || fallback || {};

      const nameEn = src.name?.en || p.NAME_EN || p.NAME || p.ADMIN || id;
      const nameVi = src.name?.vi || p.NAME_VI || nameEn;

      const officialEn = src.officialName?.en || p.FORMAL_EN || p.NAME_LONG || nameEn;
      const officialVi = src.officialName?.vi || (nameVi !== nameEn ? `Nhà nước / Cộng hòa ${nameVi}` : officialEn);

      let iso2 = (src.iso2 || p.ISO_A2 || p.ISO_A2_EH || p.WB_A2 || '').toLowerCase();
      if (!iso2 || iso2 === '-99' || iso2.length !== 2) {
        const specialIso = { FRA: 'fr', NOR: 'no', KOS: 'xk', CYN: 'cy', SOL: 'so', TWN: 'tw' };
        iso2 = specialIso[id] || id.slice(0, 2).toLowerCase();
      }

      const lat = Number.isFinite(src.lat) ? src.lat : (Number.isFinite(p.LABEL_Y) ? p.LABEL_Y : 0);
      const lng = Number.isFinite(src.lng) ? src.lng : (Number.isFinite(p.LABEL_X) ? p.LABEL_X : 0);

      const rawContKey = p.CONTINENT || src.continent?.en || 'Asia';
      const contInfo = CONTINENT_NAMES[rawContKey] || {
        vi: src.continent?.vi || rawContKey,
        en: src.continent?.en || rawContKey
      };

      const subregion = p.SUBREGION || rawContKey;
      const subDefaults =
        SUBREGION_DEFAULTS[subregion] ||
        SUBREGION_DEFAULTS[rawContKey] ||
        SUBREGION_DEFAULTS['South-Eastern Asia'];

      const capitalVi = src.capital?.vi || src.capital?.en || `Thủ đô của ${nameVi}`;
      const capitalEn = src.capital?.en || src.capital?.vi || `Capital of ${nameEn}`;

      const areaKm2 = Number(src.area?.km2) || this.estimateAreaFromFeature(feature);
      const areaKm2ViStr = areaKm2.toLocaleString('vi-VN');
      const areaKm2EnStr = areaKm2.toLocaleString('en-US');

      const popCount = Number(src.population?.count || p.POP_EST || 500000);
      const popViStr = popCount.toLocaleString('vi-VN');
      const popEnStr = popCount.toLocaleString('en-US');

      const symbols = {
        animal: {
          emoji: src.symbols?.animal?.emoji || subDefaults.animal.emoji,
          vi: src.symbols?.animal?.vi || subDefaults.animal.vi,
          en: src.symbols?.animal?.en || subDefaults.animal.en
        },
        plant: {
          emoji: src.symbols?.plant?.emoji || subDefaults.plant.emoji,
          vi: src.symbols?.plant?.vi || subDefaults.plant.vi,
          en: src.symbols?.plant?.en || subDefaults.plant.en
        },
        landmark: {
          emoji: src.symbols?.landmark?.emoji || subDefaults.landmark.emoji,
          vi: src.symbols?.landmark?.vi || `${subDefaults.landmark.vi} tại ${nameVi}`,
          en: src.symbols?.landmark?.en || `${subDefaults.landmark.en} in ${nameEn}`
        },
        food: {
          emoji: src.symbols?.food?.emoji || subDefaults.food.emoji,
          vi: src.symbols?.food?.vi || subDefaults.food.vi,
          en: src.symbols?.food?.en || subDefaults.food.en
        }
      };

      return {
        id,
        iso2,
        lat,
        lng,
        continentKey: rawContKey === 'Seven seas (open ocean)' ? 'Oceania' : rawContKey,
        subregion,
        mapColorIdx: Number(p.MAPCOLOR13 || p.MAPCOLOR7 || 1),
        name: { vi: nameVi, en: nameEn },
        officialName: { vi: officialVi, en: officialEn },
        capital: { vi: capitalVi, en: capitalEn },
        continent: { vi: contInfo.vi, en: contInfo.en },
        area: {
          km2: areaKm2,
          vi: src.area?.vi || `${areaKm2ViStr} km² (Nằm tại khu vực ${contInfo.vi})`,
          en: src.area?.en || `${areaKm2EnStr} km² (Located in ${contInfo.en})`
        },
        population: {
          count: popCount,
          vi: src.population?.vi || `Khoảng ${popViStr} người dân sinh sống`,
          en: src.population?.en || `About ${popEnStr} residents`
        },
        ethnicity: {
          vi: src.ethnicity?.vi || `Cộng đồng người dân ${nameVi} bản địa giàu truyền thống và hiếu khách`,
          en: src.ethnicity?.en || `Warm and welcoming native communities of ${nameEn}`
        },
        economy: {
          currency: {
            vi: src.economy?.currency?.vi || `Đồng nội tệ ${nameVi}`,
            en: src.economy?.currency?.en || `National Currency of ${nameEn}`
          },
          vi: src.economy?.vi || `Phát triển du lịch sinh thái, nông nghiệp, văn hóa và giao thương tại ${contInfo.vi}.`,
          en: src.economy?.en || `Known for eco-tourism, agriculture, cultural heritage, and trade in ${contInfo.en}.`
        },
        language: {
          vi: src.language?.vi || `Ngôn ngữ bản địa tại ${nameVi}`,
          en: src.language?.en || `Official language of ${nameEn}`,
          greeting: src.language?.greeting || subDefaults.greeting,
          greetingEn: src.language?.greetingEn || src.language?.greeting || subDefaults.greeting
        },
        symbols,
        funFact: {
          vi: src.funFact?.vi || `${nameVi} sở hữu thiên nhiên tươi đẹp và văn hóa lâu đời độc đáo tại ${contInfo.vi}!`,
          en: src.funFact?.en || `${nameEn} boasts unique natural landscapes and vibrant cultural traditions in ${contInfo.en}!`
        },
        story: {
          vi: src.story?.vi || `Chào mừng các nhà thám hiểm nhí đến với ${nameVi} (${officialVi}) tại ${contInfo.vi}! Nơi đây có thủ đô ${capitalVi}, những cảnh sắc thiên nhiên tuyệt đẹp và văn hóa bản địa đầy sắc màu đang chờ các em khám phá!`,
          en: src.story?.en || `Welcome little explorers to ${nameEn} (${officialEn}) in ${contInfo.en}! Discover its capital ${capitalEn}, wonderful wildlife, and vibrant local traditions!`
        },
        gallery: Array.isArray(src.gallery) && src.gallery.length > 0
          ? src.gallery
          : [
              {
                type: 'landmark',
                emoji: symbols.landmark.emoji,
                title: { vi: `Khám phá ${nameVi}`, en: `Discover ${nameEn}` },
                caption: {
                  vi: `Cảnh quan thiên nhiên và kiến trúc đặc trưng của ${nameVi} tại ${contInfo.vi}.`,
                  en: `Scenic landscapes and cultural heritage of ${nameEn} in ${contInfo.en}.`
                },
                wikiQuery: nameEn.replace(/\s+/g, '_')
              }
            ]
      };
    }

    processAllCountriesData() {
      const externalDb = window.COUNTRIES_DB || {};
      this.countriesById.clear();
      this.featureById.clear();
      this.countriesList = [];

      this.geoFeatures.forEach(feature => {
        const id = this.getFeatureId(feature);
        feature.__countryId = id;
        this.featureById.set(id, feature);

        const rawEntry = externalDb[id] || BUILTIN_COUNTRIES_FALLBACK[id] || null;
        const normalized = this.normalizeCountryEntry(id, rawEntry, feature);

        this.countriesById.set(id, normalized);
        this.countriesList.push(normalized);
      });

      this.sortCountriesList();
    }

    sortCountriesList() {
      const lang = this.lang;
      this.countriesList.sort((a, b) =>
        a.name[lang].localeCompare(b.name[lang], lang === 'vi' ? 'vi' : 'en')
      );
    }

    getCountryById(id) {
      return this.countriesById.get(id) || null;
    }

    getSelectedCountry() {
      return this.selectedCountryId ? this.getCountryById(this.selectedCountryId) : null;
    }

    /**
     * Khởi tạo Quả Địa Cầu 3D với Globe.gl & Three.js
     * - Đặt polygonsTransitionDuration(0) để loại bỏ hoàn toàn giật lag khi rê chuột!
     * - Phẳng toàn bộ quốc gia với mặt biển, chỉ nổi khối 3D + sáng viền khi rê chuột vào!
     */
    init3DGlobe() {
      if (!this.viewportEl || typeof Globe === 'undefined') return;

      this.kidsOceanDataUrl = this.createKidsOceanTexture();

      const globeInstance = Globe()(this.viewportEl)
        .width(this.viewportEl.clientWidth)
        .height(this.viewportEl.clientHeight)
        .backgroundColor('rgba(0,0,0,0)')
        .showAtmosphere(true)
        .atmosphereColor('#56CCF2')
        .atmosphereAltitude(0.22)
        .globeImageUrl(this.kidsOceanDataUrl)
        .polygonsData(this.geoFeatures);

      if (typeof globeInstance.polygonCapCurvatureResolution === 'function') {
        globeInstance.polygonCapCurvatureResolution(5);
      } else if (typeof globeInstance.polygonCurvatureResolution === 'function') {
        globeInstance.polygonCurvatureResolution(5);
      }

      this.globe = globeInstance
        .polygonAltitude(0.005)
        .polygonCapColor(feat => this.getPolygonCapColor(feat))
        .polygonSideColor(feat => this.getPolygonSideColor(feat))
        .polygonStrokeColor(feat => this.getPolygonStrokeColor(feat))
        .polygonsTransitionDuration(0) // Tắt tween rebuild mesh để đạt 60 FPS tức thì không lag!
        .onPolygonHover(hoverFeat => this.handlePolygonHover(hoverFeat))
        .onPolygonClick(clickFeat => {
          if (this._lastPointerUpHandledAt && performance.now() - this._lastPointerUpHandledAt < 500) {
            return;
          }
          this.handlePolygonClick(clickFeat);
        })
        .onGlobeClick(() => {
          // Khi đang ở chế độ Xoay theo thực tế, click vào Trái Đất vẫn duy trì/bật tự xoay thực tế
          if (this.globeMode === 'realtime') {
            this.setAutoRotate(true);
          }
        });

      // Giới hạn PixelRatio hợp lý để GPU luôn giữ 60 FPS mượt mà trên màn hình độ phân giải cao (2K/4K/Retina)
      try {
        const renderer = typeof this.globe.renderer === 'function' ? this.globe.renderer() : null;
        if (renderer && typeof renderer.setPixelRatio === 'function') {
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
        }
      } catch (e) {
        // Bỏ qua nếu renderer chưa khởi tạo
      }

      // Hạ mặt nước biển xuống một khoảng nhỏ (scale 0.992 + polygonOffset) để không bao giờ
      // bị chồng lấn / đâm xuyên mặt phẳng tam giác ở tâm các quốc gia diện tích lớn
      this.lowerOceanSphereSurface();

      // Cấu hình đường ranh giới nét đứt phân biệt 7 Châu lục (Tắt animTime liên tục để giải phóng CPU)
      this.globe
        .pathPoints('coords')
        .pathPointLat(p => p[1])
        .pathPointLng(p => p[0])
        .pathPointAlt(d => d.alt || 0.007)
        .pathColor(d => d.color || '#FFD166')
        .pathStroke(d => d.stroke || 2.2)
        .pathDashLength(d => d.dashLen || 0.025)
        .pathDashGap(d => d.dashGap || 0.015)
        .pathDashAnimateTime(0)
        .pathTransitionDuration(0);

      this.updateContinentPathsAndHoverBorder();
      this.update3DSymbolPins();

      // Khởi tạo lớp Bán cầu Ngày & Đêm 3D & hào quang khí quyển Fresnel ngoài cùng
      this.initAtmosphereGlowHalo();
      this.initDayNightHemisphereShader();

      // Cấu hình điều khiển xoay mượt mà cho học sinh tiểu học
      const controls = this.globe.controls();
      if (controls) {
        controls.autoRotate = this.autoRotate;
        controls.autoRotateSpeed = -0.5; // Chiều tự quay thực tế của Trái Đất (Tây sang Đông)
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.minDistance = 125;
        controls.maxDistance = 560;
      }

      // Đặt góc nhìn ban đầu thích ứng tỷ lệ màn hình (màn dọc mobile lùi xa để trọn quả cầu)
      this.globe.pointOfView({ lat: 16.0, lng: 106.0, altitude: this.getDefaultAltitude() }, 0);

      // Gắn bộ bắt sự kiện Click 3D nhạy bén (chống mất click khi chuột nhích nhẹ hoặc Địa Cầu đang tự xoay)
      this.bindGlobeReliableClickInteraction();

      window.addEventListener('resize', () => {
        if (this.globe && this.viewportEl) {
          this.globe.width(this.viewportEl.clientWidth);
          this.globe.height(this.viewportEl.clientHeight);
        }
      });
    }

    /**
     * Tính độ cao camera mặc định theo tỷ lệ màn hình để Quả Địa Cầu luôn trọn khung
     */
    getDefaultAltitude() {
      const w = this.viewportEl?.clientWidth || window.innerWidth || 1440;
      const h = this.viewportEl?.clientHeight || window.innerHeight || 900;
      const aspect = w / Math.max(1, h);
      if (aspect < 0.72) return 3.35;
      if (aspect < 0.92) return 2.95;
      if (aspect < 1.15) return 2.5;
      return 2.15;
    }

    /**
     * Hào quang khí quyển Fresnel 3D dịu mắt bao quanh Quả Địa Cầu
     */
    initAtmosphereGlowHalo() {
      if (!this.globe || typeof THREE === 'undefined' || this.atmosphereGlowMesh) return;
      const scene = this.globe.scene();
      if (!scene) return;
      const vertexShader = `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `;
      const fragmentShader = `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = clamp(0.66 - dot(vNormal, -vViewDir), 0.0, 1.0);
          float glow = pow(rim, 3.2);
          vec3 outerColor = mix(vec3(0.18, 0.62, 0.98), vec3(0.45, 0.90, 1.0), glow);
          gl_FragColor = vec4(outerColor, glow * 0.58);
        }
      `;
      const geom = new THREE.SphereGeometry(111.5, 48, 48);
      const mat = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false
      });
      this.atmosphereGlowMesh = new THREE.Mesh(geom, mat);
      this.atmosphereGlowMesh.renderOrder = 1;
      this.atmosphereGlowMesh.raycast = () => {};
      scene.add(this.atmosphereGlowMesh);
    }

    /**
     * Hạ mặt cầu đại dương (Ocean Sphere) xuống một khoảng nhỏ (scale 0.992)
     * và bật polygonOffset trên vật liệu mặt biển để triệt tiêu hoàn toàn hiện tượng
     * mặt nước biển đâm xuyên qua tâm các đa giác quốc gia diện tích lớn.
     */
    lowerOceanSphereSurface() {
      if (!this.globe) return;

      const applyOceanOffset = () => {
        try {
          if (typeof this.globe.globeMaterial === 'function') {
            const mat = this.globe.globeMaterial();
            if (mat) {
              mat.polygonOffset = true;
              mat.polygonOffsetFactor = 2;
              mat.polygonOffsetUnits = 2;
              mat.needsUpdate = true;
            }
          }
          const scene = typeof this.globe.scene === 'function' ? this.globe.scene() : null;
          if (scene) {
            const cachedRaycastMeshes = [];
            scene.traverse(obj => {
              if (!obj) return;
              if (obj.isMesh && obj.parent && obj.parent.__globeObjType === 'polygon') {
                cachedRaycastMeshes.push(obj);
              } else if (obj.isMesh && obj.__globeObjType === 'globe') {
                cachedRaycastMeshes.push(obj);
              }
              if (obj.__globeObjType === 'polygon' && obj.__data) {
                const mesh = obj.children && obj.children[0];
                if (mesh && mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.position && !obj.__checkedBounds) {
                  obj.__checkedBounds = true;
                  const pos = mesh.geometry.attributes.position;
                  let minX = Infinity, maxX = -Infinity;
                  let minY = Infinity, maxY = -Infinity;
                  let minZ = Infinity, maxZ = -Infinity;
                  for (let i = 0; i < pos.count; i++) {
                    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
                    if (x < minX) minX = x; if (x > maxX) maxX = x;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
                  }
                  if (maxX - minX > 185 && maxY - minY > 185 && maxZ - minZ > 185) {
                    obj.visible = false;
                    obj.children.forEach(ch => {
                      ch.visible = false;
                      ch.raycast = () => {};
                    });
                    return;
                  }
                }
                const feat = obj.__data.data || obj.__data;
                if (feat) {
                  if (!feat.__threePolygonGroups) feat.__threePolygonGroups = new Set();
                  feat.__threePolygonGroups.add(obj);
                }
              }
              if (
                obj.isMesh &&
                obj !== this.dayNightMesh &&
                obj.geometry &&
                obj.geometry.type &&
                obj.geometry.type.includes('Sphere') &&
                obj.geometry.parameters &&
                Math.abs((obj.geometry.parameters.radius || 0) - 100) < 0.05
              ) {
                obj.scale.setScalar(0.992);
              }
            });
            if (cachedRaycastMeshes.length > 0) {
              this._raycastMeshesCache = cachedRaycastMeshes;
            }
          }
        } catch (err) {
          // Bỏ qua nếu Three.js scene chưa sẵn sàng
        }
      };

      applyOceanOffset();
      setTimeout(applyOceanOffset, 250);
      setTimeout(applyOceanOffset, 900);
    }

    /**
     * Khởi tạo Shader 3D hiển thị Bán cầu Ban Ngày ☀️ & Bán cầu Ban Đêm 🌙
     */
    initDayNightHemisphereShader() {
      if (!this.globe || typeof THREE === 'undefined') return;
      const scene = this.globe.scene();
      if (!scene) return;

      this.dayNightUniforms = {
        uSunDir: { value: new THREE.Vector3(1, 0.2, 0.5).normalize() }
      };

      const vertexShader = `
        varying vec3 vWorldNormal;
        varying vec3 vPosition;
        void main() {
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `;

      const fragmentShader = `
        uniform vec3 uSunDir;
        varying vec3 vWorldNormal;
        varying vec3 vPosition;

        void main() {
          vec3 n = normalize(vWorldNormal);
          float sunDot = dot(n, normalize(uSunDir));

          // Đường phân chia Ngày & Đêm (Terminator line) tại sunDot ~ 0.0
          float nightFactor = smoothstep(0.08, -0.14, sunDot);
          float twilightBand = exp(-pow(sunDot * 11.0, 2.0));
          float terminatorLine = exp(-pow(sunDot * 42.0, 2.0));

          // Ánh đèn thành phố lấp lánh ở bán cầu ban đêm
          float latPattern = sin(vPosition.y * 0.85) * cos(vPosition.x * 0.85) * sin(vPosition.z * 0.85);
          float cityLights = smoothstep(0.56, 0.62, latPattern) * smoothstep(-0.08, -0.35, sunDot);

          vec3 nightColor = vec3(0.015, 0.04, 0.13);
          vec3 twilightColor = vec3(1.0, 0.48, 0.15);
          vec3 lineColor = vec3(1.0, 0.88, 0.35);
          vec3 cityColor = vec3(1.0, 0.82, 0.38);

          vec3 finalRgb = mix(vec3(1.0, 0.96, 0.82), nightColor, nightFactor);
          finalRgb = mix(finalRgb, twilightColor, twilightBand * 0.65);
          finalRgb += cityColor * cityLights * 0.55;
          finalRgb = mix(finalRgb, lineColor, terminatorLine * 0.9);

          // Bán cầu ban ngày trong suốt để thấy rõ màu bản đồ, bán cầu ban đêm phủ bóng tối dịu
          float alpha = nightFactor * 0.76 + twilightBand * 0.24 + terminatorLine * 0.55;
          gl_FragColor = vec4(finalRgb, clamp(alpha, 0.0, 0.84));
        }
      `;

      // Nâng bán kính lên 100.85 để phủ bóng tối Ban Đêm lên cả bề mặt quốc gia (r=100.5) và viền châu lục (r=100.7)
      const geom = new THREE.SphereGeometry(100.85, 64, 64);
      const mat = new THREE.ShaderMaterial({
        uniforms: this.dayNightUniforms,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false
      });

      this.dayNightMesh = new THREE.Mesh(geom, mat);
      this.dayNightMesh.renderOrder = 5;
      // Không chặn tia chuột raycast để học sinh click/hover quốc gia xuyên qua lớp ánh sáng Ngày/Đêm!
      this.dayNightMesh.raycast = () => {};
      this.dayNightMesh.visible = this.globeMode === 'realtime';
      scene.add(this.dayNightMesh);

      if (this.globeMode === 'realtime') {
        this.startDayNightLoop();
      }
    }

    startDayNightLoop() {
      if (this._dayNightRafId !== null || !this.dayNightMesh) return;
      this.dayNightMesh.visible = true;
      this._dayNightLastTime = performance.now();
      const tickDayNight = now => {
        if (this.globeMode !== 'realtime' || !this.dayNightMesh) {
          this._dayNightRafId = null;
          if (this.dayNightMesh) this.dayNightMesh.visible = false;
          return;
        }
        const dt = Math.min(0.25, Math.max(0, (now - this._dayNightLastTime) / 1000));
        this._dayNightLastTime = now;
        this.updateSunDirectionAndHud(dt);
        this._dayNightRafId = requestAnimationFrame(tickDayNight);
      };
      this._dayNightRafId = requestAnimationFrame(tickDayNight);
    }

    stopDayNightLoop() {
      if (this._dayNightRafId !== null) {
        cancelAnimationFrame(this._dayNightRafId);
        this._dayNightRafId = null;
      }
      if (this.dayNightMesh) {
        this.dayNightMesh.visible = false;
      }
    }

    /**
     * Tính toán kinh độ & vĩ độ Mặt Trời chiếu thẳng góc (Subsolar Point) theo ngày thực tế
     */
    updateSunDirectionAndHud(dtSeconds) {
      if (!this.dayNightUniforms) return;

      const now = new Date();
      let vnHours = 12.0;
      if (this.dayNightFastForward) {
        // Tua nhanh: 1 giờ trôi qua trong 1.2 giây
        this.simulatedSolarHours = (this.simulatedSolarHours + dtSeconds * 0.85) % 24;
        vnHours = this.simulatedSolarHours;
      } else {
        const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
        vnHours = (utcHours + 7) % 24;
        this.simulatedSolarHours = vnHours;
      }

      const utcEquivalent = (vnHours - 7 + 24) % 24;
      // Kinh độ nơi đang là 12:00 trưa (Mặt Trời chiếu đỉnh đầu)
      const subsolarLng = (12 - utcEquivalent) * 15; // từ -180 đến +180
      // Tính độ nghiêng Mặt Trời (solar declination) xấp xỉ theo ngày trong năm
      const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));
      const dayOfYear = Math.floor((now - startOfYear) / 86400000);
      const subsolarLat = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));

      const latRad = (subsolarLat * Math.PI) / 180;
      const lngRad = (subsolarLng * Math.PI) / 180;

      // Hệ tọa độ Three-Globe: lat=0,lng=0 nằm trên trục +Z; lng=90E nằm trên trục +X; lat=90N nằm trên trục +Y
      const sx = Math.cos(latRad) * Math.sin(lngRad);
      const sy = Math.sin(latRad);
      const sz = Math.cos(latRad) * Math.cos(lngRad);
      this.dayNightUniforms.uSunDir.value.set(sx, sy, sz).normalize();

      // Cập nhật HUD chữ mỗi ~200ms để siêu nhẹ
      if (!this._lastHudUpdate || performance.now() - this._lastHudUpdate > 220) {
        this._lastHudUpdate = performance.now();
        this.renderDayNightHudInfo(subsolarLng, vnHours);
      }
    }

    renderDayNightHudInfo(subsolarLng, vnHours) {
      if (!this.dayNightHudEl || this.dayNightHudEl.classList.contains('hidden')) return;
      const isVi = this.lang === 'vi';

      const mainContinents = ['Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania'];
      const dayList = [];
      const nightList = [];
      this.dayNightContinentKeys = { day: [], night: [] };

      mainContinents.forEach(key => {
        const info = CONTINENT_NAMES[key];
        let diff = Math.abs(info.lng - subsolarLng) % 360;
        if (diff > 180) diff = 360 - diff;
        if (diff <= 90) {
          this.dayNightContinentKeys.day.push(key);
          dayList.push(`${info.emoji} ${info[this.lang]}`);
        } else {
          this.dayNightContinentKeys.night.push(key);
          nightList.push(`${info.emoji} ${info[this.lang]}`);
        }
      });

      if (this.dnDayContinentsEl) {
        this.dnDayContinentsEl.textContent = dayList.join(', ') || (isVi ? 'Thái Bình Dương' : 'Pacific Ocean');
      }
      if (this.dnNightContinentsEl) {
        this.dnNightContinentsEl.textContent = nightList.join(', ') || (isVi ? 'Đại Tây Dương' : 'Atlantic Ocean');
      }

      if (this.dnSolarClockEl) {
        const hh = String(Math.floor(vnHours)).padStart(2, '0');
        const mm = String(Math.floor((vnHours % 1) * 60)).padStart(2, '0');
        const vnIsDay = vnHours >= 6 && vnHours < 18;
        const vnStatus = vnIsDay
          ? (isVi ? '☀️ Việt Nam đang là Ban ngày' : '☀️ Vietnam is in Daytime')
          : (isVi ? '🌙 Việt Nam đang là Ban đêm' : '🌙 Vietnam is in Nighttime');
        this.dnSolarClockEl.textContent = isVi
          ? `🕒 Giờ Việt Nam (GMT+7): ${hh}:${mm} (${vnStatus}) • Trái Đất tự quay từ Tây sang Đông`
          : `🕒 Vietnam Time (GMT+7): ${hh}:${mm} (${vnStatus}) • Earth rotates West to East`;
      }
    }

    /**
     * Cập nhật các đường ranh giới Châu lục nét đứt (chỉ gọi khi bật/tắt ranh giới, không gọi khi hover để giữ 60 FPS)
     */
    updateContinentPathsAndHoverBorder() {
      if (!this.globe) return;
      const paths = [];

      if (this.showContinentBorders) {
        CONTINENT_BOUNDARY_PATHS.forEach(p => {
          paths.push({
            id: p.id,
            coords: p.coords,
            color: p.color,
            stroke: 2.2,
            dashLen: 0.025,
            dashGap: 0.015,
            animTime: 0,
            alt: 0.007
          });
        });
      }

      this.globe.pathsData(paths);
    }

    /**
     * Tính độ cao 3D của đa giác quốc gia (cố định 0.005 để không bao giờ phải chia lại lưới tam giác CPU)
     */
    getPolygonAltitude() {
      return 0.005;
    }

    /**
     * Tính màu sắc mặt trên của đa giác quốc gia
     */
    getPolygonCapColor(feat) {
      const id = feat.__countryId;
      const country = this.countriesById.get(id);

      if (id === this.quizHighlightId) {
        return 'rgba(6, 214, 160, 0.96)';
      }
      if (id === this.hoveredCountryId) {
        return '#00F5D4'; // Phát sáng xanh ngọc rực rỡ khi rê chuột vào
      }
      if (id === this.selectedCountryId) {
        return '#FFD166'; // Đánh dấu màu vàng sáng nhưng vẫn phẳng với mặt biển
      }

      const matchesFilter = country ? this.doesCountryMatchFilters(country) : true;

      if (this.globeMode === 'satellite') {
        if (!matchesFilter) return 'rgba(10, 20, 40, 0.45)';
        return 'rgba(76, 201, 240, 0.14)';
      }

      const colorIdx = country ? Math.abs(country.mapColorIdx) % KIDS_ATLAS_COLORS.length : 0;
      const baseHex = KIDS_ATLAS_COLORS[colorIdx];

      if (!matchesFilter) {
        return 'rgba(30, 52, 90, 0.42)';
      }
      return baseHex;
    }

    getPolygonSideColor(feat) {
      const id = feat.__countryId;
      if (id === this.hoveredCountryId || id === this.quizHighlightId) {
        return 'rgba(0, 245, 212, 0.88)';
      }
      return 'rgba(7, 22, 52, 0.15)';
    }

    getPolygonStrokeColor(feat) {
      const id = feat.__countryId;
      if (id === this.hoveredCountryId) {
        return '#FFFFFF';
      }
      if (id === this.selectedCountryId) {
        return '#FFD166';
      }
      if (this.globeMode === 'satellite') {
        return 'rgba(255, 209, 102, 0.65)';
      }
      return 'rgba(12, 32, 68, 0.55)';
    }

    /**
     * Cập nhật màu sắc các đa giác mà KHÔNG tính lại lưới hình học 3D (0ms CPU overhead)
     */
    refreshGlobePolygons() {
      if (!this.globe) return;
      this.globe
        .polygonCapColor(feat => this.getPolygonCapColor(feat))
        .polygonSideColor(feat => this.getPolygonSideColor(feat))
        .polygonStrokeColor(feat => this.getPolygonStrokeColor(feat));
    }

    /**
     * Chuyển đổi giữa 4 chế độ hiển thị Quả Địa Cầu:
     * 1. 'kids': Bản đồ Giáo dục Rực rỡ (Phẳng với mặt biển, nổi lên khi hover)
     * 2. 'realtime': Xoay theo thực tế (Tự quay Tây -> Đông kèm Bán cầu Ngày ☀️ & Đêm 🌙)
     * 3. 'satellite': Trái Đất Vệ tinh Thực tế
     * 4. 'symbols': Bản đồ Động vật & Cờ 3D
     */
    setGlobeMode(mode) {
      if (!['kids', 'realtime', 'satellite', 'symbols'].includes(mode)) return;
      const modeChanged = this.globeMode !== mode;
      this.globeMode = mode;

      if (modeChanged) {
        window.GeographyLessons?.cancelPendingNarration();
        this.stopNarration();
      }

      this.modeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
      });

      if (this.dayNightHudEl) {
        this.dayNightHudEl.classList.toggle('hidden', mode !== 'realtime');
      }

      if (!this.globe) return;

      if (mode === 'satellite') {
        const texture = (file, setter) => {
          const localSrc = 'assets/ui/' + file;
          const cdn = 'https://unpkg.com/three-globe/example/img/' + file;
          const tryLoad = (src, fallbackSrc) => {
            const image = new Image();
            if (src.startsWith('http')) image.crossOrigin = 'anonymous';
            image.onload = () => {
              if (this.globeMode === 'satellite') this.globe[setter](src);
            };
            image.onerror = () => {
              if (this.globeMode !== 'satellite') return;
              if (fallbackSrc) tryLoad(fallbackSrc, null);
              else this.globe[setter](setter === 'bumpImageUrl' ? null : this.kidsOceanDataUrl);
            };
            image.src = src;
          };
          tryLoad(localSrc, cdn);
        };
        texture('earth-blue-marble.jpg', 'globeImageUrl');
        texture('earth-topology.png', 'bumpImageUrl');
      } else {
        this.globe
          .globeImageUrl(this.kidsOceanDataUrl)
          .bumpImageUrl(null);
      }

      if (mode === 'realtime') {
        this.startDayNightLoop();
        // Bật tự động xoay theo chiều thực tế của Trái Đất (Tây sang Đông)
        this.setAutoRotate(true);
        const controls = this.globe.controls();
        if (controls) {
          controls.autoRotateSpeed = -0.65;
        }
      } else {
        this.stopDayNightLoop();
        const controls = this.globe.controls();
        if (controls) {
          controls.autoRotateSpeed = -0.45;
        }
      }

      this.lowerOceanSphereSurface();
      this.update3DSymbolPins();
      this.refreshGlobePolygons();
    }

    /**
     * Hiển thị Nhãn Tên 7 Châu Lục và/hoặc Nhãn Pin Động Vật & Cờ trên Quả Địa Cầu
     */
    update3DSymbolPins() {
      if (!this.globe) return;
      const htmlItems = [];

      // Luôn hiển thị nhãn tên 7 Châu lục khi bật Ranh giới Châu lục để học sinh dễ nhận biết
      if (this.showContinentBorders) {
        ['Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania', 'Antarctica'].forEach(key => {
          const cInfo = CONTINENT_NAMES[key];
          htmlItems.push({
            isContinentLabel: true,
            lat: cInfo.lat,
            lng: cInfo.lng,
            text: `${cInfo.emoji} ${cInfo[this.lang]}`
          });
        });
      }

      // Nếu đang ở chế độ Động vật & Cờ thì thêm các Pin quốc gia
      if (this.globeMode === 'symbols') {
        const filtered = this.countriesList.filter(c => this.doesCountryMatchFilters(c));
        const sortedByArea = [...filtered].sort((a, b) => (b.area?.km2 || 0) - (a.area?.km2 || 0));
        sortedByArea.slice(0, 50).forEach(d => {
          htmlItems.push({
            isContinentLabel: false,
            lat: d.lat,
            lng: d.lng,
            country: d
          });
        });
      }

      this.globe
        .htmlElementsData(htmlItems)
        .htmlLat(d => d.lat)
        .htmlLng(d => d.lng)
        .htmlAltitude(d => (d.isContinentLabel ? 0.012 : 0.022))
        .htmlElement(d => {
          if (d.isContinentLabel) {
            const el = document.createElement('div');
            el.className = 'globe-continent-label';
            el.textContent = d.text;
            return el;
          }
          const c = d.country;
          const el = document.createElement('div');
          el.className = 'globe-animal-pin';
          const flagUrl = `assets/ui/flags/${encodeURIComponent((c.iso2 || 'un').toLowerCase())}.png`;
          const emoji = escapeHtml(c.symbols?.animal?.emoji || '🐾');
          el.innerHTML = `
            <span class="pin-emoji">${emoji}</span>
            <img src="${flagUrl}" alt="" class="pin-flag" />
            <span>${escapeHtml(c.name[this.lang])}</span>
          `;
          el.addEventListener('click', e => {
            e.stopPropagation();
            this.selectCountryById(c.id, { fly: true, openPanel: true });
          });
          return el;
        });
    }

    /**
     * Nâng hoặc hạ độ dày khối 3D riêng cho duy nhất quốc gia đang rê chuột (0.001ms GPU matrix scale)
     * Trong Three-Globe, mesh của mỗi quốc gia là khối nón cụt từ tâm Trái Đất (r=0) tới mặt biển (r=100),
     * nên chỉ cần scale (1 + alt) là vách 3D của quốc gia đó tự động trồi lên khỏi mặt biển!
     */
    setPolygonExtrusion(polyGroup, isExtruded) {
      if (!polyGroup || !polyGroup.children || polyGroup.children.length === 0) return;
      try {
        const mesh = polyGroup.children[0];
        const line = polyGroup.children[1];
        const alt = isExtruded ? 0.038 : 0.005;
        if (mesh && mesh.scale) {
          mesh.scale.setScalar(1 + alt);
        }
        if (line && line.scale) {
          line.scale.setScalar(1 + alt + 0.0002);
        }
        polyGroup.__currentTargetD = { alt };
      } catch (err) {
        // Fallback an toàn
      }
    }

    /**
     * Bắn tia Raycast 3D trực tiếp vào mặt cầu phía trước để tìm đa giác quốc gia ngay tại tọa độ chuột
     */
    raycastCountryFeatureAtPoint(clientX, clientY) {
      if (!this.globe || !this.viewportEl || typeof THREE === 'undefined') return null;
      try {
        const rect = this.viewportEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

        const camera = typeof this.globe.camera === 'function' ? this.globe.camera() : null;
        const scene = typeof this.globe.scene === 'function' ? this.globe.scene() : null;
        if (!camera || !scene) return null;

        if (!this._clickRaycaster) {
          this._clickRaycaster = new THREE.Raycaster();
        }
        this._clickRaycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

        if (!this._raycastMeshesCache || this._raycastMeshesCache.length === 0) {
          const cached = [];
          scene.traverse(obj => {
            if (obj && obj.isMesh && obj.parent && obj.parent.__globeObjType === 'polygon') {
              cached.push(obj);
            } else if (obj && obj.isMesh && obj.__globeObjType === 'globe') {
              cached.push(obj);
            }
          });
          this._raycastMeshesCache = cached;
        }
        const meshes = this._raycastMeshesCache;

        const hits = this._clickRaycaster.intersectObjects(meshes, false);
        for (let i = 0; i < hits.length; i++) {
          const hitObj = hits[i].object;
          if (hitObj.__globeObjType === 'globe') {
            const nextHit = hits[i + 1];
            if (
              nextHit &&
              nextHit.object &&
              nextHit.object.parent &&
              nextHit.object.parent.__globeObjType === 'polygon' &&
              Math.abs(nextHit.distance - hits[i].distance) < 3.5
            ) {
              const pData = nextHit.object.parent.__data;
              return (pData && pData.data) || pData || null;
            }
            break;
          }
          if (hitObj.parent && hitObj.parent.__globeObjType === 'polygon') {
            const pData = hitObj.parent.__data;
            return (pData && pData.data) || pData || null;
          }
        }
      } catch (err) {
        // Fallback sang hoveredFeature
      }
      return null;
    }

    /**
     * Bắt sự kiện Click chuột / cảm ứng nhạy bén trên Quả Địa Cầu:
     * Khắc phục hoàn toàn lỗi của thư viện three-render-objects bỏ qua click khi chuột nhích nhẹ 1-4px
     * hoặc khi Quả Địa Cầu đang tự động xoay (autoRotate).
     */
    bindGlobeReliableClickInteraction() {
      if (!this.viewportEl || this._boundReliableClick) return;
      this._boundReliableClick = true;
      const activePointers = new Set();

      this.viewportEl.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        activePointers.add(e.pointerId);
        // Chụm 2 ngón zoom trên điện thoại -> hủy tap để tránh mở nhầm quốc gia
        if (activePointers.size > 1) {
          this._pointerDownState = null;
          return;
        }
        if (e.target && e.target.closest && e.target.closest('.globe-animal-pin')) return;
        const featAtDown = this.raycastCountryFeatureAtPoint(e.clientX, e.clientY) || this.hoveredFeature;
        this._pointerDownState = {
          pointerId: e.pointerId,
          pointerType: e.pointerType || 'mouse',
          x: e.clientX,
          y: e.clientY,
          time: performance.now(),
          feat: featAtDown
        };
      });

      this.viewportEl.addEventListener('pointerup', e => {
        activePointers.delete(e.pointerId);
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (!this._pointerDownState || this._pointerDownState.pointerId !== e.pointerId) return;
        const down = this._pointerDownState;
        this._pointerDownState = null;

        const moveDist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
        const elapsed = performance.now() - down.time;
        const maxMove = down.pointerType === 'touch' ? 18 : 15;

        // Ưu tiên raycast tại đúng tọa độ thả tay/chuột để tránh mở lại quốc gia cũ trên màn cảm ứng
        if (moveDist <= maxMove && elapsed < 800) {
          const hitAtUp = this.raycastCountryFeatureAtPoint(e.clientX, e.clientY);
          const targetFeat =
            hitAtUp ||
            (down.pointerType === 'touch' ? down.feat : (this.hoveredFeature || down.feat));
          if (targetFeat) {
            this._lastPointerUpHandledAt = performance.now();
            this.handlePolygonClick(targetFeat);
          }
        }
      });

      window.addEventListener('pointercancel', e => {
        activePointers.delete(e.pointerId);
        this._pointerDownState = null;
      });
      window.addEventListener('pointerup', e => {
        activePointers.delete(e.pointerId);
        if (this._pointerDownState && !this.viewportEl.contains(e.target)) {
          this._pointerDownState = null;
        }
      });
    }

    /**
     * Xử lý sự kiện di chuột lên đa giác quốc gia trên Quả Địa Cầu (60 FPS tức thì)
     * - Chỉ nâng độ dày 3D + sáng viền ranh giới cho duy nhất quốc gia đang rê chuột vào
     */
    handlePolygonHover(hoverFeat) {
      this.hoveredFeature = hoverFeat || null;
      const newHoverId = hoverFeat ? hoverFeat.__countryId : null;
      if (newHoverId === this.hoveredCountryId) return;

      // Hạ khối quốc gia cũ về mặt phẳng chuẩn với mặt biển
      if (this._lastHoveredGroups && this._lastHoveredGroups.size > 0) {
        this._lastHoveredGroups.forEach(grp => this.setPolygonExtrusion(grp, false));
        this._lastHoveredGroups = null;
      }

      this.hoveredCountryId = newHoverId;

      if (hoverFeat && (!hoverFeat.__threePolygonGroups || hoverFeat.__threePolygonGroups.size === 0) && this.globe && typeof this.globe.scene === 'function') {
        const scene = this.globe.scene();
        if (scene) {
          scene.traverse(obj => {
            if (obj && obj.__globeObjType === 'polygon' && obj.__data) {
              const feat = obj.__data.data || obj.__data;
              if (feat) {
                if (!feat.__threePolygonGroups) feat.__threePolygonGroups = new Set();
                feat.__threePolygonGroups.add(obj);
              }
            }
          });
        }
      }

      // Nâng khối 3D có độ dày cho quốc gia đang rê chuột lên
      if (hoverFeat && hoverFeat.__threePolygonGroups && hoverFeat.__threePolygonGroups.size > 0) {
        hoverFeat.__threePolygonGroups.forEach(grp => this.setPolygonExtrusion(grp, true));
        this._lastHoveredGroups = hoverFeat.__threePolygonGroups;
      }

      if (this.viewportEl) {
        this.viewportEl.style.cursor = newHoverId ? 'pointer' : 'grab';
      }

      this.refreshGlobePolygons();

      if (!newHoverId) {
        if (this.tooltipEl) this.tooltipEl.classList.add('hidden');
        return;
      }

      const country = this.countriesById.get(newHoverId);
      if (country) {
        this.renderHoverTooltip(country);
      }
    }

    renderHoverTooltip(country) {
      if (!this.tooltipEl || !country) return;
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const flagUrl = `assets/ui/flags/${encodeURIComponent((country.iso2 || 'un').toLowerCase())}.png`;
      const animal = country.symbols?.animal || { emoji: '🐾', vi: '', en: '' };
      const greeting = isVi
        ? (country.language?.greeting || 'Xin chào!')
        : (country.language?.greetingEn || country.language?.greeting || 'Hello!');

      this.tooltipEl.innerHTML = `
        <div class="tooltip-header">
          <img src="${flagUrl}" alt="${escapeHtml(country.name[this.lang])}" class="tooltip-flag" />
          <div class="tooltip-title-wrap">
            <h4>${escapeHtml(country.name[this.lang])}</h4>
            <p>${inlineFlagHtml(secLang)} ${escapeHtml(country.name[secLang])} • ${escapeHtml(country.continent[this.lang])}</p>
          </div>
        </div>
        <div class="tooltip-meta-list">
          <div>🏛️ <strong>${isVi ? 'Thủ đô:' : 'Capital:'}</strong> ${escapeHtml(country.capital[this.lang])}</div>
          <div>${escapeHtml(animal.emoji)} <strong>${isVi ? 'Động vật:' : 'Wildlife:'}</strong> ${escapeHtml(animal[this.lang])}</div>
        </div>
        <div class="tooltip-greeting">👋 ${escapeHtml(greeting)}</div>
        <div class="tooltip-cta">${isVi ? '🎨 Bấm để khám phá & xem Tranh Hoạt Hình!' : '🎨 Click to explore & view Cartoons!'}</div>
      `;

      this.tooltipEl.classList.remove('hidden');
    }

    /**
     * Xử lý khi học sinh click vào một quốc gia trên Quả Địa Cầu
     */
    handlePolygonClick(clickFeat) {
      if (!clickFeat) return;
      const id = clickFeat.__countryId || this.getFeatureId(clickFeat);
      if (!id) return;

      const now = performance.now();
      if (this._lastClickAt && now - this._lastClickAt < 220 && this._lastClickCountryId === id) {
        return;
      }
      this._lastClickAt = now;
      this._lastClickCountryId = id;

      if (window.QuizMode && window.QuizMode.handleGlobeCountryClick(id)) {
        return;
      }

      // Nếu đang ở chế độ Xoay theo thực tế, vẫn giữ tự xoay thực tế khi click!
      const keepSpinning = this.globeMode === 'realtime';
      this.selectCountryById(id, { fly: !keepSpinning, openPanel: true, keepAutoRotate: keepSpinning });
    }

    narrate(method, ...args) {
      const narrator = window.VoiceNarrator;
      if (!narrator) return;
      window.GeographyLessons?.cancelPendingNarration();
      narrator[method](...args);
      this.narrationPayload = narrator.currentPayload;
    }

    stopNarration() {
      const narrator = window.VoiceNarrator;
      if (this.narrationPayload && narrator?.currentPayload === this.narrationPayload) narrator.stop();
      this.narrationPayload = null;
    }

    selectCountryById(id, options = {}) {
      const { fly = true, openPanel = true, keepAutoRotate = false, narrate = true } = options;
      const country = this.countriesById.get(id);
      if (!country) return;

      window.GeographyLessons?.cancelPendingNarration();
      window.GeographyLessons?.stopNarration();
      this.stopNarration();
      if (window.NanoBananaCartoon?.currentCountry?.id !== id) window.NanoBananaCartoon?.closeModal();

      if (openPanel) {
        if (window.innerWidth <= 980) {
          if (window.GeographyLessons?.isActive) window.GeographyLessons.closeLessonsPanel();
          if (window.QuizMode?.isActive) window.QuizMode.closeQuizPanel();
        }
        window.EarthFX?.play('country');
      }
      this.selectedCountryId = id;
      if (keepAutoRotate || this.globeMode === 'realtime') {
        this.setAutoRotate(true);
      } else {
        this.setAutoRotate(false);
      }

      if (fly) {
        const areaKm2 = country.area?.km2 || 100000;
        const altitude = areaKm2 > 5000000 ? 1.65 : areaKm2 > 500000 ? 1.35 : 1.08;
        // Lệch tâm camera sang phải khi mở panel bên phải trên màn hình rộng để quốc gia nằm giữa vùng trống
        let targetLng = country.lng;
        if (openPanel && window.innerWidth > 768) {
          const panelShiftDeg = altitude >= 1.5 ? 18 : altitude >= 1.25 ? 14 : 11;
          targetLng = ((country.lng + panelShiftDeg + 540) % 360) - 180;
        }
        this.flyToCoordinates(country.lat, targetLng, altitude, 950);
      }

      this.refreshGlobePolygons();
      this.highlightActiveStripCard(id);

      if (openPanel) {
        if (this.countryPanelEl) {
          this.countryPanelEl.classList.remove('hidden');
        }
        try {
          this.renderCountryExplorerPanel(country);
        } catch (err) {
          console.error('Lỗi hiển thị bảng thông tin quốc gia:', err);
        }
        const scrollBody = document.getElementById('panel-scroll-body');
        if (scrollBody) {
          scrollBody.scrollTop = 0;
        }
        if (narrate && window.VoiceNarrator) {
          this.narrate('speakCountryStory', country, false);
        }
      }
    }

    flyToCoordinates(lat, lng, altitude = 1.4, durationMs = 950) {
      if (!this.globe) return;
      this.globe.pointOfView({ lat, lng, altitude }, durationMs);
    }

    setQuizHighlightId(id) {
      this.quizHighlightId = id;
      this.refreshGlobePolygons();
    }

    setAutoRotate(enabled) {
      this.autoRotate = Boolean(enabled);
      if (this.btnAutoRotate) {
        this.btnAutoRotate.classList.toggle('active', this.autoRotate);
      }
      if (this.globe && this.globe.controls()) {
        this.globe.controls().autoRotate = this.autoRotate;
      }
    }

    zoomGlobe(deltaAltitude) {
      if (!this.globe) return;
      const pov = this.globe.pointOfView();
      const nextAlt = Math.max(0.45, Math.min(3.5, (pov.altitude || 2.0) + deltaAltitude));
      this.globe.pointOfView({ altitude: nextAlt }, 350);
    }

    resetGlobeView() {
      this.selectedCountryId = null;
      this.quizHighlightId = null;
      this.closeCountryPanel();
      this.setAutoRotate(true);
      this.flyToCoordinates(16.0, 106.0, this.getDefaultAltitude(), 900);
      this.refreshGlobePolygons();
    }

    selectRandomCountry() {
      const pool = this.countriesList.filter(c => this.doesCountryMatchFilters(c));
      const list = pool.length > 0 ? pool : this.countriesList;
      if (list.length === 0) return;
      const randomCountry = list[Math.floor(Math.random() * list.length)];
      this.selectCountryById(randomCountry.id, { fly: true, openPanel: true });
    }

    /**
     * ================= HIỂN THỊ BẢNG KHÁM PHÁ QUỐC GIA (COUNTRY EXPLORER PANEL) =================
     */
    renderCountryExplorerPanel(country) {
      if (!country) return;
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const geoFeature = this.featureById.get(country.id);

      if (this.panelFlagImg) {
        const _fCode = encodeURIComponent((country.iso2 || 'un').toLowerCase());
        this.panelFlagImg.onerror = () => {
          this.panelFlagImg.onerror = null;
          this.panelFlagImg.src = 'assets/ui/flags/un.png';
        };
        this.panelFlagImg.src = `assets/ui/flags/${_fCode}.png`;
        this.panelFlagImg.alt = country.name[this.lang];
      }
      if (this.panelContinentBadge) {
        this.panelContinentBadge.textContent = `🌍 ${country.continent[this.lang]}`;
      }
      if (this.panelIsoBadge) {
        this.panelIsoBadge.textContent = country.id;
      }
      if (this.panelGreetingText) {
        this.panelGreetingText.textContent = isVi
          ? (country.language?.greeting || 'Xin chào!')
          : (country.language?.greetingEn || country.language?.greeting || 'Hello!');
      }
      if (this.panelCountryName) {
        this.panelCountryName.textContent = country.name[this.lang];
      }
      if (this.panelOfficialName) {
        this.panelOfficialName.textContent = country.officialName[this.lang];
      }
      if (this.panelSecondaryName) {
        this.panelSecondaryName.innerHTML = `${inlineFlagHtml(secLang)} <span>${isVi ? 'English:' : 'Tiếng Việt:'} ${escapeHtml(country.name[secLang])}  •  🏛️ ${isVi ? 'Thủ đô:' : 'Capital:'} ${escapeHtml(country.capital[this.lang])}</span>`;
      }

      if (this.panelStoryImg) {
        const storyPaths = window.NanoBananaCartoon
          ? window.NanoBananaCartoon.getCardImagePaths(country, 'story')
          : {
              primaryPath: `assets/cards/${country.id}/story.webp`,
              svgPath: FALLBACK_CARD_SVG
            };
        this.panelStoryImg.onerror = () => {
          this.panelStoryImg.onerror = () => {
            this.panelStoryImg.onerror = null;
            this.panelStoryImg.src = FALLBACK_CARD_SVG;
          };
          this.panelStoryImg.src = storyPaths.svgPath && storyPaths.svgPath !== storyPaths.primaryPath
            ? storyPaths.svgPath
            : FALLBACK_CARD_SVG;
        };
        this.panelStoryImg.src = storyPaths.primaryPath;
      }

      if (this.panelFunfactImg) {
        const funPaths = window.NanoBananaCartoon
          ? window.NanoBananaCartoon.getCardImagePaths(country, 'funFact')
          : {
              primaryPath: `assets/cards/${country.id}/funFact.webp`,
              svgPath: `assets/cards/${country.id}/story.webp`
            };
        this.panelFunfactImg.onerror = () => {
          this.panelFunfactImg.onerror = () => {
            this.panelFunfactImg.onerror = null;
            this.panelFunfactImg.src = FALLBACK_CARD_SVG;
          };
          this.panelFunfactImg.src = funPaths.svgPath && funPaths.svgPath !== funPaths.primaryPath
            ? funPaths.svgPath
            : FALLBACK_CARD_SVG;
        };
        this.panelFunfactImg.src = funPaths.primaryPath;
      }

      if (this.panelStoryText) {
        this.panelStoryText.textContent = country.story[this.lang];
        this.panelStoryText.classList.remove('expanded');
      }
      if (this.btnToggleStoryDetail) {
        this.btnToggleStoryDetail.setAttribute('aria-expanded', 'false');
        this.btnToggleStoryDetail.textContent = UI_I18N[this.lang].showMoreBtn;
      }
      if (this.panelFunfactText) {
        this.panelFunfactText.textContent = country.funFact[this.lang];
        this.panelFunfactText.classList.remove('expanded');
      }
      if (this.btnToggleFunfactDetail) {
        this.btnToggleFunfactDetail.setAttribute('aria-expanded', 'false');
        this.btnToggleFunfactDetail.textContent = UI_I18N[this.lang].showMoreBtn;
      }

      // Lưới 4 Biểu tượng tự hào quốc gia (Click vào thẻ -> Mở Tranh Minh Họa Hoạt Hình!)
      this.renderSymbolsGrid(country);

      // Lưới 6 Thẻ Hồ Sơ Quốc Gia (Click vào thẻ -> Mở Tranh Minh Họa Hoạt Hình!)
      this.renderFactsGrid(country);

      // Các quốc gia cùng khu vực
      this.renderNeighborsChips(country);

      // Vẽ Poster Đồ họa Song ngữ SVG, Bộ sưu tập ảnh Wikipedia & Thanh so sánh
      if (window.BilingualGallery) {
        window.BilingualGallery.renderAllForCountry(country, geoFeature, this.lang);
      }
      // Nạp trước nhẹ các thẻ WebP chính để lật 12 thẻ hoạt hình mượt tức thì
      if (window.NanoBananaCartoon && typeof window.NanoBananaCartoon.preloadCountryCards === 'function') {
        window.NanoBananaCartoon.preloadCountryCards(country);
      }
    }

    renderSymbolsGrid(country) {
      if (!this.panelSymbolsGrid || !country) return;
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const s = country.symbols || {};

      const symbolItems = [
        {
          key: 'animal',
          label: isVi ? 'Động vật biểu tượng' : 'National Wildlife',
          emoji: s.animal?.emoji || '🐾',
          vi: s.animal?.vi || '',
          en: s.animal?.en || ''
        },
        {
          key: 'plant',
          label: isVi ? 'Thực vật biểu tượng' : 'National Flora',
          emoji: s.plant?.emoji || '🌸',
          vi: s.plant?.vi || '',
          en: s.plant?.en || ''
        },
        {
          key: 'landmark',
          label: isVi ? 'Danh lam thắng cảnh' : 'Famous Landmark',
          emoji: s.landmark?.emoji || '🏞️',
          vi: s.landmark?.vi || '',
          en: s.landmark?.en || ''
        },
        {
          key: 'food',
          label: isVi ? 'Ẩm thực đặc trưng' : 'Traditional Food',
          emoji: s.food?.emoji || '🍜',
          vi: s.food?.vi || '',
          en: s.food?.en || ''
        }
      ];

      this.panelSymbolsGrid.innerHTML = '';
      symbolItems.forEach(item => {
        const card = document.createElement('div');
        card.className = 'symbol-item-card';
        card.title = isVi
          ? `Bấm để xem Tranh Minh Họa Hoạt Hình: ${item.label}`
          : `Click to view Cartoon Illustration: ${item.label}`;
        const cardPaths = window.NanoBananaCartoon
          ? window.NanoBananaCartoon.getCardImagePaths(country, item.key)
          : {
              primaryPath: `assets/cards/${country.id}/${item.key}.webp`,
              svgPath: `assets/cards/${country.id}/story.webp`
            };
        const showMoreLabel = UI_I18N[this.lang].showMoreBtn;
        const showLessLabel = UI_I18N[this.lang].showLessBtn;
        card.innerHTML = `
          <div class="symbol-card-thumb-wrap">
            <img src="${escapeHtml(cardPaths.primaryPath)}" alt="" class="symbol-card-thumb" loading="lazy" />
            <span class="symbol-emoji-badge">${escapeHtml(item.emoji)}</span>
          </div>
          <div class="symbol-info">
            <div class="symbol-type-label">${escapeHtml(item.label)} <span style="color:#FFD166;">🎨</span></div>
            <div class="symbol-primary-val kptg-summary">${escapeHtml(item[this.lang])}</div>
            <div class="symbol-secondary-val kptg-detail-extra">${escapeHtml(item[secLang])}</div>
            <button type="button" class="kptg-toggle-detail" aria-expanded="false">${escapeHtml(showMoreLabel)}</button>
          </div>
          <span class="symbol-mini-speaker" title="${isVi ? 'Nghe Full mục này' : 'Listen Full'}">🔊</span>
        `;
        const symbolToggleBtn = card.querySelector('.kptg-toggle-detail');
        const symbolInfoEl = card.querySelector('.symbol-info');
        const symbolPrimaryEl = card.querySelector('.symbol-primary-val');
        if (symbolToggleBtn && symbolInfoEl && symbolPrimaryEl) {
          symbolToggleBtn.addEventListener('click', e => {
            e.stopPropagation();
            const expanded = symbolInfoEl.classList.toggle('expanded');
            symbolPrimaryEl.classList.toggle('expanded', expanded);
            symbolToggleBtn.setAttribute('aria-expanded', String(expanded));
            symbolToggleBtn.textContent = expanded ? showLessLabel : showMoreLabel;
          });
        }
        const thumbImg = card.querySelector('.symbol-card-thumb');
        if (thumbImg) {
          thumbImg.onerror = () => {
            thumbImg.onerror = () => {
              thumbImg.onerror = null;
              thumbImg.src = FALLBACK_CARD_SVG;
            };
            thumbImg.src = cardPaths.svgPath && cardPaths.svgPath !== cardPaths.primaryPath
              ? cardPaths.svgPath
              : FALLBACK_CARD_SVG;
          };
        }

        // Click vào biểu tượng loa nhỏ thì đọc nhanh, click vào thân thẻ thì mở Tranh Minh Họa Hoạt Hình!
        const speakerIcon = card.querySelector('.symbol-mini-speaker');
        if (speakerIcon) {
          speakerIcon.addEventListener('click', e => {
            e.stopPropagation();
            if (window.BilingualGallery) {
              window.BilingualGallery.speakPosterCard(country, item.key);
            }
          });
        }

        card.addEventListener('click', () => {
          if (window.NanoBananaCartoon) {
            window.NanoBananaCartoon.openCardModal(country, item.key);
          }
        });

        this.panelSymbolsGrid.appendChild(card);
      });
    }

    renderFactsGrid(country) {
      if (!this.panelFactsGrid || !country) return;
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';
      const viewCartoonTxt = UI_I18N[this.lang].viewCartoonLabel;

      const cardsData = [
        {
          key: 'capital',
          icon: '🏛️',
          label: { vi: 'Thủ đô & Châu lục', en: 'Capital & Continent' },
          primary: `${country.capital[this.lang]} (${country.continent[this.lang]})`,
          secondary: `${country.capital[secLang]} (${country.continent[secLang]})`,
          speech: {
            vi: `Thủ đô của ${country.name.vi} là ${country.capital.vi}, nằm tại ${country.continent.vi}.`,
            en: `The capital of ${country.name.en} is ${country.capital.en}, located in ${country.continent.en}.`
          }
        },
        {
          key: 'language',
          icon: '🗣️',
          label: { vi: 'Ngôn ngữ & Lời chào', en: 'Language & Greeting' },
          primary: `${country.language[this.lang]} • "${country.language.greeting}"`,
          secondary: `${country.language[secLang]}`,
          speech: {
            vi: `Ngôn ngữ chính của ${country.name.vi} là ${country.language.vi}. Lời chào thân thiện là ${country.language.greeting}.`,
            en: `The main language of ${country.name.en} is ${country.language.en}. Their greeting is ${country.language.greeting}.`
          }
        },
        {
          key: 'area',
          icon: '📐',
          label: { vi: 'Diện tích lãnh thổ', en: 'Total Land Area' },
          primary: country.area[this.lang],
          secondary: country.area[secLang],
          speech: {
            vi: `Lãnh thổ ${country.name.vi} có diện tích ${country.area.vi}.`,
            en: `The territory of ${country.name.en} spans ${country.area.en}.`
          }
        },
        {
          key: 'population',
          icon: '👨‍👩‍👧‍👦',
          label: { vi: 'Dân số', en: 'Population' },
          primary: country.population[this.lang],
          secondary: country.population[secLang],
          speech: {
            vi: `Tại ${country.name.vi} hiện có ${country.population.vi.charAt(0).toLowerCase() + country.population.vi.slice(1)}.`,
            en: `${country.name.en} is home to ${country.population.en.charAt(0).toLowerCase() + country.population.en.slice(1)}.`
          }
        },
        {
          key: 'ethnicity',
          icon: '🤝',
          fullWidth: true,
          label: { vi: 'Chủng tộc & Các dân tộc', en: 'Ethnicity & People' },
          primary: country.ethnicity[this.lang],
          secondary: country.ethnicity[secLang],
          speech: {
            vi: country.ethnicity.vi,
            en: country.ethnicity.en
          }
        },
        {
          key: 'economy',
          icon: '💎',
          fullWidth: true,
          label: { vi: 'Kinh tế & Tiền tệ', en: 'Economy & Currency' },
          primary: `💰 ${country.economy.currency[this.lang]} — ${country.economy[this.lang]}`,
          secondary: `💰 ${country.economy.currency[secLang]} — ${country.economy[secLang]}`,
          speech: {
            vi: `Đơn vị tiền tệ của ${country.name.vi} là ${country.economy.currency.vi}. ${country.economy.vi}`,
            en: `The currency of ${country.name.en} is the ${country.economy.currency.en}. ${country.economy.en}`
          }
        }
      ];

      this.panelFactsGrid.innerHTML = '';
      cardsData.forEach(item => {
        const card = document.createElement('div');
        card.className = `fact-card${item.fullWidth ? ' full-width' : ''}`;
        card.title = isVi
          ? `Bấm vào thẻ để xem Tranh Minh Họa Hoạt Hình: ${item.label.vi}`
          : `Click card to open Cartoon Illustration: ${item.label.en}`;
        const cardPaths = window.NanoBananaCartoon
          ? window.NanoBananaCartoon.getCardImagePaths(country, item.key)
          : {
              primaryPath: `assets/cards/${country.id}/${item.key}.webp`,
              svgPath: `assets/cards/${country.id}/story.webp`
            };
        const showMoreLabel = UI_I18N[this.lang].showMoreBtn;
        const showLessLabel = UI_I18N[this.lang].showLessBtn;
        card.innerHTML = `
          <div class="fact-card-top">
            <span class="fact-label">${escapeHtml(item.icon)} ${escapeHtml(item.label[this.lang])}</span>
            <div class="card-action-group">
              <span class="nano-card-pill">🎨 ${escapeHtml(viewCartoonTxt)}</span>
              <button type="button" class="card-speaker-btn" title="${isVi ? 'Nghe Full mục này' : 'Listen Full'}">
                🔊
              </button>
            </div>
          </div>
          <div class="fact-card-body-row">
            <img src="${escapeHtml(cardPaths.primaryPath)}" alt="" class="fact-card-thumb" loading="lazy" />
            <div class="fact-card-texts">
              <div class="fact-value-primary kptg-summary">${escapeHtml(item.primary)}</div>
              <div class="fact-value-secondary kptg-detail-extra">${escapeHtml(item.secondary)}</div>
              <button type="button" class="kptg-toggle-detail" aria-expanded="false">${escapeHtml(showMoreLabel)}</button>
            </div>
          </div>
        `;
        const factToggleBtn = card.querySelector('.kptg-toggle-detail');
        const factTextsEl = card.querySelector('.fact-card-texts');
        const factPrimaryEl = card.querySelector('.fact-value-primary');
        if (factToggleBtn && factTextsEl && factPrimaryEl) {
          factToggleBtn.addEventListener('click', e => {
            e.stopPropagation();
            const expanded = factTextsEl.classList.toggle('expanded');
            factPrimaryEl.classList.toggle('expanded', expanded);
            factToggleBtn.setAttribute('aria-expanded', String(expanded));
            factToggleBtn.textContent = expanded ? showLessLabel : showMoreLabel;
          });
        }
        const factThumb = card.querySelector('.fact-card-thumb');
        if (factThumb) {
          factThumb.onerror = () => {
            factThumb.onerror = () => {
              factThumb.onerror = null;
              factThumb.src = FALLBACK_CARD_SVG;
            };
            factThumb.src = cardPaths.svgPath && cardPaths.svgPath !== cardPaths.primaryPath
              ? cardPaths.svgPath
              : FALLBACK_CARD_SVG;
          };
        }

        const btn = card.querySelector('.card-speaker-btn');
        if (btn) {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            if (window.VoiceNarrator) {
              this.narrate('speakBilingual', item.speech, { startIndex: 0, forceSpeak: true });
            }
          });
        }

        // Click vào bất kỳ đâu trên thẻ -> Mở Tranh Minh Họa Hoạt Hình mô tả chi tiết!
        card.addEventListener('click', () => {
          if (window.NanoBananaCartoon) {
            window.NanoBananaCartoon.openCardModal(country, item.key);
          }
        });

        this.panelFactsGrid.appendChild(card);
      });
    }

    renderNeighborsChips(country) {
      if (!this.panelNeighborsList || !country) return;
      const toRad = deg => (deg * Math.PI) / 180;
      const haversineDist = (lat1, lng1, lat2, lng2) => {
        const dLat = toRad(lat2 - lat1);
        let rawDLng = Math.abs(lng2 - lng1);
        if (rawDLng > 180) rawDLng = 360 - rawDLng;
        const dLng = toRad(rawDLng);
        const a = Math.sin(dLat / 2) ** 2 +
          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
        return 2 * Math.asin(Math.min(1, Math.sqrt(a)));
      };

      const others = this.countriesList
        .filter(c => c.id !== country.id)
        .map(c => ({ country: c, dist: haversineDist(country.lat, country.lng, c.lat, c.lng) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 7);

      this.panelNeighborsList.innerHTML = '';
      others.forEach(({ country: nb }) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'neighbor-chip';
        const flagUrl = `assets/ui/flags/${encodeURIComponent((nb.iso2 || 'un').toLowerCase())}.png`;
        chip.innerHTML = `
          <img src="${flagUrl}" alt="" />
          <span>${escapeHtml(nb.symbols?.animal?.emoji || '🐾')} ${escapeHtml(nb.name[this.lang])}</span>
        `;
        chip.addEventListener('click', () => {
          this.selectCountryById(nb.id, { fly: true, openPanel: true });
        });
        this.panelNeighborsList.appendChild(chip);
      });
    }

    switchPanelTab(tabName) {
      window.GeographyLessons?.cancelPendingNarration();
      window.BilingualGallery?.stopNarration();
      this.stopNarration();
      if (window.VoiceNarrator?.isSpeaking) {
        window.VoiceNarrator.stop();
      }
      this.panelTabs.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
      });
      ['overview', 'poster', 'gallery'].forEach(t => {
        const pane = document.getElementById(`tab-content-${t}`);
        if (pane) {
          pane.classList.toggle('hidden', t !== tabName);
          pane.classList.toggle('active', t === tabName);
        }
      });
    }

    closeCountryPanel() {
      window.GeographyLessons?.cancelPendingNarration();
      window.GeographyLessons?.stopNarration();
      window.NanoBananaCartoon?.closeModal();
      window.BilingualGallery?.closeLightbox();
      window.BilingualGallery?.stopNarration();
      this.stopNarration();
      if (this.countryPanelEl) {
        this.countryPanelEl.classList.add('hidden');
      }
      this.selectedCountryId = null;
      this.refreshGlobePolygons();
    }

    /**
     * ================= BỘ LỌC CHÂU LỤC, BẢNG CHỮ CÁI A-Z & TÌM KIẾM =================
     */
    normalizeForCompare(str) {
      if (!str) return '';
      return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toUpperCase()
        .trim();
    }

    doesCountryMatchFilters(country) {
      if (!country) return false;
      if (this.activeContinent !== 'ALL' && country.continentKey !== this.activeContinent) {
        return false;
      }
      if (this.activeLetter !== 'ALL') {
        const cleanVi = this.normalizeForCompare(country.name.vi);
        const cleanEn = this.normalizeForCompare(country.name.en);
        const target = this.activeLetter;
        const firstActive = this.normalizeForCompare(country.name[this.lang]).charAt(0);
        if (firstActive !== target && cleanVi.charAt(0) !== target && cleanEn.charAt(0) !== target) {
          return false;
        }
      }
      return true;
    }

    setContinentFilter(continentKey) {
      this.activeContinent = continentKey;
      this.continentChips.forEach(chip => {
        chip.classList.toggle('active', chip.getAttribute('data-continent') === continentKey);
      });

      const continentCenters = {
        'Asia': { lat: 28, lng: 95, alt: 2.0 },
        'Europe': { lat: 50, lng: 15, alt: 1.75 },
        'Africa': { lat: 4, lng: 20, alt: 1.95 },
        'North America': { lat: 40, lng: -100, alt: 1.95 },
        'South America': { lat: -15, lng: -60, alt: 1.95 },
        'Oceania': { lat: -22, lng: 140, alt: 1.9 },
        'Antarctica': { lat: -80, lng: 0, alt: 1.9 }
      };
      if (continentCenters[continentKey]) {
        const c = continentCenters[continentKey];
        this.flyToCoordinates(c.lat, c.lng, c.alt, 900);
      }

      this.renderAlphabetBar();
      this.renderCountryStripCards();
      this.openCountryStrip();
      this.update3DSymbolPins();
      this.refreshGlobePolygons();
    }

    renderAlphabetBar() {
      if (!this.alphabetButtonsEl) return;
      const letters = ['ALL', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

      const availableLetters = new Set(['ALL']);
      this.countriesList.forEach(c => {
        if (this.activeContinent !== 'ALL' && c.continentKey !== this.activeContinent) return;
        const ch = this.normalizeForCompare(c.name[this.lang]).charAt(0);
        if (ch) availableLetters.add(ch);
      });

      this.alphabetButtonsEl.innerHTML = '';
      letters.forEach(letter => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const hasMatch = availableLetters.has(letter);
        btn.className = `alpha-btn${this.activeLetter === letter ? ' active' : ''}${!hasMatch ? ' disabled' : ''}`;
        btn.textContent = letter === 'ALL' ? (this.lang === 'vi' ? 'Tất cả' : 'ALL') : letter;

        if (hasMatch) {
          btn.addEventListener('click', () => {
            this.activeLetter = letter;
            this.renderAlphabetBar();
            this.renderCountryStripCards();
            this.openCountryStrip();
            this.update3DSymbolPins();
            this.refreshGlobePolygons();
          });
        }
        this.alphabetButtonsEl.appendChild(btn);
      });
    }

    updateContinentChipCounts() {
      const counts = { ALL: this.countriesList.length };
      this.countriesList.forEach(c => {
        counts[c.continentKey] = (counts[c.continentKey] || 0) + 1;
      });

      const dict = UI_I18N[this.lang];
      const mapKeyToI18n = {
        'ALL': 'contAll',
        'Asia': 'contAsia',
        'Europe': 'contEurope',
        'Africa': 'contAfrica',
        'North America': 'contNA',
        'South America': 'contSA',
        'Oceania': 'contOceania',
        'Antarctica': 'contAntarctica'
      };

      this.continentChips.forEach(chip => {
        const key = chip.getAttribute('data-continent');
        const labelSpan = chip.querySelector('[data-i18n]');
        if (labelSpan && mapKeyToI18n[key]) {
          const baseText = dict[mapKeyToI18n[key]];
          const cnt = counts[key] || 0;
          labelSpan.textContent = `${baseText} (${cnt})`;
        }
      });
    }

    renderCountryStripCards() {
      if (!this.countryCardsScrollEl) return;
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';

      const filtered = this.countriesList.filter(c => this.doesCountryMatchFilters(c));
      if (this.stripCountBadge) {
        this.stripCountBadge.textContent = String(filtered.length);
      }

      if (this.drawerFilterTitleEl) {
        const contName =
          this.activeContinent === 'ALL'
            ? (isVi ? 'Toàn thế giới' : 'All Continents')
            : (CONTINENT_NAMES[this.activeContinent]?.[this.lang] || this.activeContinent);
        const letterInfo =
          this.activeLetter === 'ALL'
            ? (isVi ? 'Tất cả chữ cái A-Z' : 'All Letters A-Z')
            : `${isVi ? 'Chữ cái' : 'Letter'} "${this.activeLetter}"`;
        this.drawerFilterTitleEl.textContent = `🌍 ${contName} • 🔤 ${letterInfo} (${filtered.length})`;
      }

      this.countryCardsScrollEl.innerHTML = '';
      filtered.forEach(c => {
        const card = document.createElement('div');
        card.className = `mini-country-card${c.id === this.selectedCountryId ? ' active' : ''}`;
        card.dataset.countryId = c.id;
        const flagUrl = `assets/ui/flags/${encodeURIComponent((c.iso2 || 'un').toLowerCase())}.png`;
        card.innerHTML = `
          <img src="${flagUrl}" alt="" class="mini-card-flag" loading="lazy" />
          <div class="mini-card-info">
            <span class="mini-card-name">${escapeHtml(c.name[this.lang])}</span>
            <span class="mini-card-sub">${escapeHtml(c.name[secLang])} • ${escapeHtml(c.capital[this.lang])}</span>
          </div>
          <span class="mini-card-emoji">${escapeHtml(c.symbols?.animal?.emoji || '🐾')}</span>
        `;
        card.addEventListener('click', () => {
          this.selectCountryById(c.id, { fly: true, openPanel: true });
        });
        this.countryCardsScrollEl.appendChild(card);
      });
    }

    highlightActiveStripCard(id) {
      if (!this.countryCardsScrollEl) return;
      const cards = this.countryCardsScrollEl.querySelectorAll('.mini-country-card');
      cards.forEach(c => {
        const match = c.dataset.countryId === id;
        c.classList.toggle('active', match);
        if (match) {
          c.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    }

    toggleCountryStrip() {
      if (!this.drawerStripEl) return;
      const isHidden = this.drawerStripEl.classList.contains('hidden');
      if (isHidden) {
        this.openCountryStrip();
      } else {
        this.closeCountryStrip();
      }
    }

    openCountryStrip() {
      if (!this.drawerStripEl) return;
      this.drawerStripEl.classList.remove('hidden');
      if (this.stripChevron) this.stripChevron.textContent = '▲';
    }

    closeCountryStrip() {
      if (!this.drawerStripEl) return;
      this.drawerStripEl.classList.add('hidden');
      if (this.stripChevron) this.stripChevron.textContent = '▼';
    }

    /**
     * Tìm kiếm thông minh theo tên tiếng Việt, tiếng Anh, Thủ đô hoặc Động vật biểu tượng
     */
    renderSearchDropdown() {
      if (!this.searchDropdown) return;
      if (!this.searchQuery) {
        this.hideSearchDropdown();
        return;
      }

      const q = this.normalizeForCompare(this.searchQuery);
      const isVi = this.lang === 'vi';
      const secLang = isVi ? 'en' : 'vi';

      const matches = this.countriesList
        .filter(c => {
          const hay = [
            c.name.vi,
            c.name.en,
            c.id,
            c.capital.vi,
            c.capital.en,
            c.symbols?.animal?.vi,
            c.symbols?.animal?.en,
            c.symbols?.landmark?.vi,
            c.symbols?.landmark?.en
          ]
            .map(s => this.normalizeForCompare(s))
            .join(' ');
          return hay.includes(q);
        })
        .slice(0, 12);

      this.searchDropdown.innerHTML = '';
      if (matches.length === 0) {
        this.searchDropdown.innerHTML = `
          <div style="padding: 12px; text-align: center; color: #93C5FD; font-size: 0.85rem;">
            ${isVi ? 'Không tìm thấy quốc gia phù hợp. Hãy thử từ khóa khác nhé!' : 'No matching country found. Try another keyword!'}
          </div>
        `;
        this.searchDropdown.classList.remove('hidden');
        return;
      }

      matches.forEach(c => {
        const item = document.createElement('div');
        item.className = 'search-result-item';
        const flagUrl = `assets/ui/flags/${encodeURIComponent((c.iso2 || 'un').toLowerCase())}.png`;
        item.innerHTML = `
          <div class="search-item-left">
            <img src="${flagUrl}" alt="" class="search-item-flag" />
            <div>
              <div class="search-item-title">${escapeHtml(c.name[this.lang])} <span style="opacity:0.75;font-weight:600;">(${escapeHtml(c.name[secLang])})</span></div>
              <div class="search-item-sub">🏛️ ${escapeHtml(c.capital[this.lang])} • 🌍 ${escapeHtml(c.continent[this.lang])} • ${escapeHtml(c.symbols?.animal?.[this.lang] || '')}</div>
            </div>
          </div>
          <span class="search-item-animal">${escapeHtml(c.symbols?.animal?.emoji || '🐾')}</span>
        `;
        item.addEventListener('click', () => {
          this.hideSearchDropdown();
          this.selectCountryById(c.id, { fly: true, openPanel: true });
        });
        this.searchDropdown.appendChild(item);
      });

      this.searchDropdown.classList.remove('hidden');
    }

    hideSearchDropdown() {
      if (this.searchDropdown) {
        this.searchDropdown.classList.add('hidden');
      }
    }

    /**
     * ================= CHUYỂN ĐỔI SONG NGỮ ANH / VIỆT TỨC THỜI (ANYTIME) =================
     */
    setLanguage(newLang) {
      if (newLang !== 'vi' && newLang !== 'en') return;
      this.lang = newLang;
      document.documentElement.lang = newLang;
      document.body.className = `lang-${newLang}`;

      if (this.langPillVi) this.langPillVi.classList.toggle('active', newLang === 'vi');
      if (this.langPillEn) this.langPillEn.classList.toggle('active', newLang === 'en');

      const dict = UI_I18N[newLang];
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (!dict[key]) return;
        if (HTML_I18N_KEYS.has(key)) {
          el.innerHTML = dict[key];
        } else {
          el.textContent = dict[key];
        }
      });
      document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.getAttribute('data-i18n-title');
        if (dict[key]) el.setAttribute('title', dict[key]);
      });
      document.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
        const key = el.getAttribute('data-i18n-aria-label');
        if (dict[key]) el.setAttribute('aria-label', dict[key]);
      });
      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (dict[key]) el.setAttribute('placeholder', dict[key]);
      });

      if (this.dnSpeedLabelEl) {
        this.dnSpeedLabelEl.textContent = this.dayNightFastForward ? dict.dnRealBtn : dict.dnFastBtn;
      }

      if (this.searchInput) {
        this.searchInput.placeholder = dict.searchPlaceholder;
      }

      this.sortCountriesList();
      this.updateContinentChipCounts();
      this.renderAlphabetBar();
      this.renderCountryStripCards();

      if (this.searchDropdown && !this.searchDropdown.classList.contains('hidden')) {
        this.renderSearchDropdown();
      }

      // Cập nhật nhãn Châu lục & Pin trên Quả Địa Cầu
      this.update3DSymbolPins();

      if (this.hoveredCountryId) {
        const hoveredCountry = this.countriesById.get(this.hoveredCountryId);
        if (hoveredCountry) this.renderHoverTooltip(hoveredCountry);
      }

      const selected = this.getSelectedCountry();
      if (selected && this.countryPanelEl && !this.countryPanelEl.classList.contains('hidden')) {
        this.renderCountryExplorerPanel(selected);
        if (window.BilingualGallery?.activeLightboxData) {
          window.BilingualGallery.updateLightboxLanguage(newLang);
        }
      } else if (window.BilingualGallery) {
        window.BilingualGallery.setLanguage(newLang);
      }

      // Cập nhật ngay Cửa sổ Tranh Minh Họa Hoạt Hình nếu đang mở
      if (window.NanoBananaCartoon) {
        window.NanoBananaCartoon.setLanguage(newLang);
      }

      if (window.QuizMode) {
        window.QuizMode.setLanguage(newLang);
      }

      if (window.VoiceNarrator) {
        window.VoiceNarrator.setLanguage(newLang);
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.GlobeApp = new GlobeApplication();
  });
})();
