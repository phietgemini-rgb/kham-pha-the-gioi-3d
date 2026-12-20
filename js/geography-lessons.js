/**
 * ============================================================================
 * INTERACTIVE WORLD GEOGRAPHY LESSONS MODULE (js/geography-lessons.js)
 * Hệ thống "Hộ Chiếu Bài Học Địa Lý 3D" gồm 8 bài học tương tác trực tiếp với
 * Quả Địa Cầu 3D, dẫn dắt học sinh tiểu học khám phá:
 * 1. Ngày & Đêm - Trái Đất tự quay (Realtime Day/Night)
 * 2. Đọc vị Trái Đất từ Vũ trụ (Vệ tinh: Sa mạc, Rừng mưa, Băng giá)
 * 3. Hình dáng Lãnh thổ kỳ thú (Quốc đảo & Lục địa)
 * 4. Quy mô Quốc gia: Những người khổng lồ & Tí hon (Diện tích & Dân số)
 * 5. Những người hàng xóm của Việt Nam (Đông Nam Á & Châu Á)
 * 6. Hành trình Kỳ quan Nhân loại & Ẩm thực Năm Châu
 * 7. Xin chào Thế giới! Ngôn ngữ, Văn hóa & Tiền tệ
 * 8. Thiên nhiên Kỳ thú & Biểu tượng Sinh thái quanh Địa Cầu
 *
 * Thiết kế độc lập 100% (Zero-Conflict) không chạm vào các tiến trình dữ liệu khác.
 * ============================================================================
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'earth3d_completed_geo_lessons_v1';

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripLeadingEmoji(text) {
    return String(text ?? '').replace(/^(?:[\p{Extended_Pictographic}\uFE0F\u200D]+\s*)+/gu, '').trim();
  }

  const GEOGRAPHY_LESSONS = [
    {
      id: 'lesson_day_night',
      emoji: '🌓',
      globeMode: 'realtime',
      topicTag: { vi: 'Bài 1 • Địa lý Tự nhiên', en: 'Lesson 1 • Earth Science' },
      shortTitle: { vi: 'Ngày & Đêm 2 Bán Cầu', en: 'Day & Night Hemispheres' },
      title: {
        vi: 'Vì Sao Có Ngày Và Đêm Trên Trái Đất?',
        en: 'Why Do We Have Day and Night on Earth?'
      },
      desc: {
        vi: 'Bật chế độ Xoay thực tế để xem nửa Trái Đất hướng về Mặt Trời là ban ngày, nửa khuất bóng là ban đêm!',
        en: 'Switch to Real-Time Rotation to see how the sunlit hemisphere has day while the opposite side has night!'
      },
      countryIds: ['VNM', 'JPN', 'USA'],
      stops: [
        {
          countryId: 'VNM',
          iso2: 'vn',
          cardCategory: 'story',
          title: { vi: 'Trạm 1: Việt Nam & Giờ Mặt Trời', en: 'Stop 1: Vietnam & Solar Time' },
          story: {
            vi: 'Trái Đất tự quay quanh trục từ Tây sang Đông một vòng mất 24 giờ. Khi Việt Nam hướng về phía Mặt Trời, bầu trời sáng rực để chúng mình đi học!',
            en: 'Earth rotates from West to East every 24 hours. When Vietnam faces the Sun, the sky is bright and sunny for school!'
          },
          task: {
            vi: '💡 Nhìn bảng Ngày & Đêm góc trên: Hãy bấm nút "⚡ Tua nhanh 24h" để xem ánh sáng Mặt Trời di chuyển quanh Địa Cầu nhé!',
            en: '💡 Look at the Day & Night HUD at the top: Click "⚡ Fast-Forward 24h" to watch sunlight sweep across the Globe!'
          }
        },
        {
          countryId: 'JPN',
          iso2: 'jp',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 2: Nhật Bản – Đất Nước Mặt Trời Mọc', en: 'Stop 2: Japan – Land of the Rising Sun' },
          story: {
            vi: 'Nằm ở phía Đông Châu Á, Nhật Bản là một trong những nơi đón ánh bình minh sớm nhất mỗi ngày. Vì thế quốc kỳ Nhật Bản có hình vòng tròn Mặt Trời đỏ!',
            en: 'Located in East Asia, Japan is one of the first places to greet the sunrise each day, inspiring the red sun disc on its flag!'
          },
          task: {
            vi: '💡 Quan sát vị trí quần đảo Nhật Bản nằm ở rìa phía Đông Châu Á tiếp giáp Thái Bình Dương.',
            en: '💡 Observe how the Japanese archipelago sits along the eastern edge of Asia by the Pacific Ocean.'
          }
        },
        {
          countryId: 'USA',
          iso2: 'us',
          cardCategory: 'capital',
          title: { vi: 'Trạm 3: Hoa Kỳ – Nửa Vòng Trái Đất', en: 'Stop 3: USA – Halfway Around the Globe' },
          story: {
            vi: 'Hoa Kỳ nằm ở Bắc Mỹ, cách Việt Nam nửa vòng Quả Địa Cầu! Khi ở Việt Nam là ban ngày (12 giờ trưa) thì ở New York và Washington D.C. đang là nửa đêm.',
            en: 'The United States is in North America, on the opposite side of the Globe from Vietnam! When it is noon in Vietnam, it is midnight in Washington D.C.'
          },
          task: {
            vi: '💡 Hãy xoay Quả Địa Cầu để thấy Bắc Mỹ và Châu Á nằm ở hai phía đối diện nhau!',
            en: '💡 Rotate the Globe to see how North America and Asia sit on opposite sides of Earth!'
          }
        }
      ]
    },
    {
      id: 'lesson_satellite_biomes',
      emoji: '🛰️',
      globeMode: 'satellite',
      topicTag: { vi: 'Bài 2 • Bản đồ Vệ tinh', en: 'Lesson 2 • Satellite View' },
      shortTitle: { vi: 'Giải Mã Màu Sắc Trái Đất', en: 'Decoding Earth Colors' },
      title: {
        vi: 'Đọc Vị Trái Đất Từ Vũ Trụ: Sa Mạc, Rừng Xanh & Băng Giá',
        en: 'Reading Earth from Space: Deserts, Rainforests & Ice'
      },
      desc: {
        vi: 'Quan sát ảnh chụp Vệ tinh thực tế để hiểu ý nghĩa của vùng màu vàng nâu, xanh thẫm và trắng xóa trên bề mặt Trái Đất.',
        en: 'Use Satellite View to discover what golden deserts, deep green rainforests, and white ice caps look like from space.'
      },
      countryIds: ['EGY', 'BRA', 'ISL'],
      stops: [
        {
          countryId: 'EGY',
          iso2: 'eg',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 1: Ai Cập & Vùng Màu Vàng Sa Mạc Sahara', en: 'Stop 1: Egypt & Golden Sahara Desert' },
          story: {
            vi: 'Trên ảnh vệ tinh, toàn bộ Bắc Phi có màu vàng cam khổng lồ — đó là Sa mạc nóng Sahara! Giữa sa mạc có một dải màu xanh lục mảnh mai chính là dòng sông Nile nuôi sống Ai Cập.',
            en: 'In satellite view, North Africa glows golden-brown — that is the vast Sahara Desert! Running through Egypt is the green ribbon of the Nile River.'
          },
          task: {
            vi: '💡 Phóng to vào Ai Cập trên chế độ Vệ tinh để tìm dải đất xanh dọc sông Nile và Kim Tự Tháp Giza!',
            en: '💡 Zoom in on Egypt in Satellite mode to spot the green Nile valley and the Pyramids of Giza!'
          }
        },
        {
          countryId: 'BRA',
          iso2: 'br',
          cardCategory: 'plant',
          title: { vi: 'Trạm 2: Brazil & Lá Phổi Xanh Rừng Amazon', en: 'Stop 2: Brazil & Green Amazon Rainforest' },
          story: {
            vi: 'Bay sang Nam Mỹ, em sẽ thấy một mảng màu xanh lá cây đậm rộng mênh mông tại Brazil. Đó là rừng mưa nhiệt đới Amazon — lá phổi xanh lớn nhất hành tinh!',
            en: 'Flying to South America, you will see a massive deep-green expanse in Brazil: the Amazon Rainforest, Earth’s largest green lung!'
          },
          task: {
            vi: '💡 So sánh màu xanh thẫm của rừng Amazon ở Brazil với màu vàng của sa mạc Sahara ở Châu Phi.',
            en: '💡 Compare the deep green of Brazil’s Amazon with the golden desert of North Africa.'
          }
        },
        {
          countryId: 'ISL',
          iso2: 'is',
          cardCategory: 'funFact',
          title: { vi: 'Trạm 3: Iceland – Vùng Đất Băng Và Lửa Bắc Âu', en: 'Stop 3: Iceland – Land of Fire and Ice' },
          story: {
            vi: 'Ở gần vòng Bắc Cực, khí hậu rất lạnh giá nên vệ tinh chụp được những dòng sông băng trắng xóa trên đảo quốc Iceland và Greenland kế bên.',
            en: 'Near the Arctic Circle, freezing temperatures create bright white glaciers across the island nation of Iceland and neighboring Greenland.'
          },
          task: {
            vi: '💡 Bấm xem thẻ "Sự thật thú vị" của Iceland để biết vì sao nơi đây vừa có băng tuyết vừa có suối nước nóng!',
            en: '💡 Click Iceland’s Fun Fact card to see how glaciers and volcanic hot springs exist side by side!'
          }
        }
      ]
    },
    {
      id: 'lesson_country_shapes',
      emoji: '🗺️',
      globeMode: 'kids',
      topicTag: { vi: 'Bài 3 • Hình dáng Bản đồ', en: 'Lesson 3 • Map Shapes' },
      shortTitle: { vi: 'Hình Dáng Lãnh Thổ & Quốc Đảo', en: 'Country Shapes & Islands' },
      title: {
        vi: 'Thám Tử Bản Đồ: Chữ S, Chiếc Ủng & Các Quốc Đảo',
        en: 'Map Detective: S-Shape, The Boot & Island Nations'
      },
      desc: {
        vi: 'Mỗi quốc gia có một đường biên giới độc đáo! Hãy tìm nước hình chữ S, nước hình chiếc ủng và phân biệt Quốc đảo với Lục địa.',
        en: 'Every country has a unique silhouette! Find the S-shaped nation, the boot-shaped peninsula, and island nations.'
      },
      countryIds: ['VNM', 'ITA', 'IDN', 'CHL'],
      stops: [
        {
          countryId: 'VNM',
          iso2: 'vn',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 1: Việt Nam – Dải Đất Hình Chữ S', en: 'Stop 1: Vietnam – The S-Shaped Coastline' },
          story: {
            vi: 'Việt Nam nằm ở rìa phía Đông bán đảo Đông Dương, uốn lượn mềm mại như chữ S trải dài từ Bắc vào Nam với hơn 3.260 km bờ biển!',
            en: 'Vietnam curves gracefully like the letter S along the eastern edge of the Indochina Peninsula with over 3,260 km of coastline!'
          },
          task: {
            vi: '💡 Hãy mở tab "🎨 Poster Song Ngữ" ở bảng bên phải để ngắm đường viền bản đồ chữ S của Việt Nam!',
            en: '💡 Open the "🎨 Bilingual Poster" tab on the right panel to see Vietnam’s S-shaped silhouette!'
          }
        },
        {
          countryId: 'ITA',
          iso2: 'it',
          cardCategory: 'food',
          title: { vi: 'Trạm 2: Nước Ý – Bán Đảo Hình Chiếc Ủng', en: 'Stop 2: Italy – The Boot-Shaped Peninsula' },
          story: {
            vi: 'Ở Nam Âu, nước Ý (Italy) vươn dài ra biển Địa Trung Hải với hình dáng giống hệt một chiếc ủng cao cổ đang đá quả bóng đảo Sicily!',
            en: 'In Southern Europe, Italy stretches into the Mediterranean Sea shaped just like a high-heeled boot kicking the island of Sicily!'
          },
          task: {
            vi: '💡 Phóng to vào nước Ý trên Quả Địa Cầu để tìm phần "gót ủng" và "mũi ủng" nhé!',
            en: '💡 Zoom in on Italy on the 3D Globe to spot the "heel" and "toe" of the boot!'
          }
        },
        {
          countryId: 'IDN',
          iso2: 'id',
          cardCategory: 'animal',
          title: { vi: 'Trạm 3: Indonesia – Quốc Gia Vạn Đảo', en: 'Stop 3: Indonesia – Country of 17,000 Islands' },
          story: {
            vi: 'Khác với các nước nằm liền một khối trên lục địa, Indonesia là quốc gia quần đảo lớn nhất thế giới với hơn 17.000 hòn đảo lớn nhỏ nối giữa Thái Bình Dương và Ấn Độ Dương!',
            en: 'Unlike continental countries, Indonesia is the world’s largest archipelagic state, made up of over 17,000 islands between two oceans!'
          },
          task: {
            vi: '💡 Đố em tìm thêm 1 quốc đảo khác ở Đông Nam Á gần Indonesia (Gợi ý: Philippines hoặc Singapore)!',
            en: '💡 Can you spot another island nation in Southeast Asia near Indonesia (Hint: Philippines or Singapore)?'
          }
        },
        {
          countryId: 'CHL',
          iso2: 'cl',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 4: Chile – Đất Nước Dài Và Hẹp Nhất Thế Giới', en: 'Stop 4: Chile – The Longest, Narrowest Country' },
          story: {
            vi: 'Nằm kẹp giữa dãy núi Andes cao vợi và Thái Bình Dương ở Nam Mỹ, Chile dài hơn 4.300 km nhưng chiều ngang trung bình chỉ rộng khoảng 177 km!',
            en: 'Tucked between the towering Andes Mountains and the Pacific Ocean in South America, Chile is over 4,300 km long but averages only 177 km wide!'
          },
          task: {
            vi: '💡 Quan sát dải đất màu sắc chạy dọc bờ biển phía Tây Nam Mỹ — đó chính là Chile!',
            en: '💡 Look at the long ribbon of land along the western coast of South America — that is Chile!'
          }
        }
      ]
    },
    {
      id: 'lesson_scale_giants',
      emoji: '📐',
      globeMode: 'kids',
      topicTag: { vi: 'Bài 4 • Quy mô Địa lý', en: 'Lesson 4 • Geographic Scale' },
      shortTitle: { vi: 'Nước Khổng Lồ & Tí Hon', en: 'Giant & Tiny Nations' },
      title: {
        vi: 'Toán Học Quanh Địa Cầu: Diện Tích & Dân Số Các Nước',
        en: 'Math Around the Globe: Area & Population Scale'
      },
      desc: {
        vi: 'So sánh trực quan với Việt Nam để biết quốc gia nào rộng nhất hành tinh, quốc gia nào đông dân nhất và quốc đảo nào nhỏ xinh nhất!',
        en: 'Compare countries visually with Vietnam to discover the largest territories, biggest populations, and compact city-states!'
      },
      countryIds: ['RUS', 'CAN', 'IND', 'SGP'],
      stops: [
        {
          countryId: 'RUS',
          iso2: 'ru',
          cardCategory: 'area',
          title: { vi: 'Trạm 1: Liên Bang Nga – Quốc Gia Rộng Nhất Hành Tinh', en: 'Stop 1: Russia – Largest Country by Area' },
          story: {
            vi: 'Với diện tích hơn 17 triệu km², Nga rộng gấp hơn 51 lần Việt Nam và trải dài qua cả hai châu lục Á - Âu với 11 múi giờ khác nhau!',
            en: 'Covering over 17 million km², Russia is more than 51 times the size of Vietnam and spans across both Europe and Asia!'
          },
          task: {
            vi: '💡 Cuộn xuống mục "📏 So Sánh Trực Quan Dễ Hiểu" ở bảng bên phải để xem thanh so sánh diện tích Nga và Việt Nam!',
            en: '💡 Scroll to the "📏 Kid-Friendly Visual Comparison" card on the right to compare Russia and Vietnam!'
          }
        },
        {
          countryId: 'CAN',
          iso2: 'ca',
          cardCategory: 'plant',
          title: { vi: 'Trạm 2: Canada – Người Khổng Lồ Xứ Sở Lá Phong', en: 'Stop 2: Canada – Giant of the Maple Leaf' },
          story: {
            vi: 'Canada là quốc gia rộng lớn thứ hai trên thế giới (hơn 9,9 triệu km²), nằm ở Bắc Mỹ và sở hữu đường bờ biển dài nhất hành tinh cùng hàng triệu hồ nước ngọt!',
            en: 'Canada is the world’s second-largest country (over 9.9 million km²), located in North America with the longest coastline on Earth!'
          },
          task: {
            vi: '💡 Dù diện tích gấp 30 lần Việt Nam, hãy nhìn thẻ Dân số xem Canada đông dân hơn hay ít dân hơn Việt Nam nhé!',
            en: '💡 Even though Canada is 30 times larger in area, check the Population card to see if it has more or fewer people than Vietnam!'
          }
        },
        {
          countryId: 'IND',
          iso2: 'in',
          cardCategory: 'population',
          title: { vi: 'Trạm 3: Ấn Độ – Quốc Gia Hơn 1,4 Tỷ Dân', en: 'Stop 3: India – Over 1.4 Billion People' },
          story: {
            vi: 'Ấn Độ tại Nam Á cùng với Trung Quốc là hai quốc gia đông dân nhất thế giới, mỗi nước có hơn 1,4 tỷ người — gấp khoảng 14 lần dân số Việt Nam!',
            en: 'India in South Asia, along with China, is home to over 1.4 billion people — about 14 times the population of Vietnam!'
          },
          task: {
            vi: '💡 Bấm vào thẻ "👨‍👩‍👧‍👦 Dân số" của Ấn Độ để xem Tranh Minh Họa Hoạt Hình mô tả nhịp sống đông vui nơi đây!',
            en: '💡 Click India’s "👨‍👩‍👧‍👦 Population" card to view the Cartoon Illustration!'
          }
        },
        {
          countryId: 'SGP',
          iso2: 'sg',
          cardCategory: 'economy',
          title: { vi: 'Trạm 4: Singapore – Quốc Đảo Nhỏ Xinh Nhưng Hiện Đại', en: 'Stop 4: Singapore – Small Island, Big Innovation' },
          story: {
            vi: 'Singapore ở Đông Nam Á có diện tích chỉ khoảng 730 km² (nhỏ hơn cả thành phố Hà Nội hay TP.HCM), nhưng lại là một trung tâm kinh tế, cảng biển và vườn cây xanh sạch bậc nhất thế giới!',
            en: 'Singapore in Southeast Asia covers only about 730 km², yet it is one of the world’s greenest, most advanced economic and maritime hubs!'
          },
          task: {
            vi: '💡 Bài học rút ra: Một đất nước dù diện tích nhỏ vẫn có thể rất giàu mạnh nhờ tri thức và khoa học công nghệ!',
            en: '💡 Takeaway: Even a geographically small country can thrive through education, science, and innovation!'
          }
        }
      ]
    },
    {
      id: 'lesson_vietnam_neighbors',
      emoji: '✈️',
      globeMode: 'kids',
      topicTag: { vi: 'Bài 5 • Khu vực Đông Nam Á', en: 'Lesson 5 • Southeast Asia' },
      shortTitle: { vi: 'Hàng Xóm Của Việt Nam', en: 'Vietnam’s Neighbors' },
      title: {
        vi: 'Từ Việt Nam Bay Ra Khu Vực: Những Người Hàng Xóm Thân Thiết',
        en: 'Flying from Vietnam: Our Closest Regional Neighbors'
      },
      desc: {
        vi: 'Khởi hành từ Việt Nam để ghé thăm Lào, Campuchia, Thái Lan và tìm hiểu nét tương đồng văn hóa Đông Nam Á.',
        en: 'Take off from Vietnam to visit Laos, Cambodia, and Thailand and explore shared Southeast Asian geography and culture.'
      },
      countryIds: ['VNM', 'LAO', 'KHM', 'THA'],
      stops: [
        {
          countryId: 'VNM',
          iso2: 'vn',
          cardCategory: 'capital',
          title: { vi: 'Trạm 1: Việt Nam – Điểm Khởi Hành Thân Yêu', en: 'Stop 1: Vietnam – Our Home Base' },
          story: {
            vi: 'Việt Nam nằm ở trung tâm khu vực Đông Nam Á, phía Bắc giáp Trung Quốc, phía Tây giáp Lào và Campuchia, phía Đông và Nam mở ra Biển Đông rộng lớn.',
            en: 'Vietnam sits at the heart of Southeast Asia, bordering China to the north, Laos and Cambodia to the west, and the East Sea.'
          },
          task: {
            vi: '💡 Hãy nhìn mục "✈️ Bay Tới Các Nước Cùng Khu Vực" ở cuối bảng thông tin bên phải để thấy các nước láng giềng!',
            en: '💡 Look at the "✈️ Fly to Nearby Countries" section at the bottom of the right panel!'
          }
        },
        {
          countryId: 'LAO',
          iso2: 'la',
          cardCategory: 'animal',
          title: { vi: 'Trạm 2: Lào – Đất Nước Triệu Voi Bên Kia Dãy Trường Sơn', en: 'Stop 2: Laos – Land of a Million Elephants' },
          story: {
            vi: 'Lào là quốc gia duy nhất ở Đông Nam Á không giáp biển, có chung đường biên giới dài với Việt Nam qua dãy núi Trường Sơn hùng vĩ và dòng sông Mê Kông hiền hòa.',
            en: 'Laos is the only landlocked nation in Southeast Asia, sharing the majestic Truong Son mountain range and Mekong River with Vietnam.'
          },
          task: {
            vi: '💡 Nghe câu chào "Sabaidee!" của người bạn Lào và xem quốc hoa Chăm-pa nhé!',
            en: '💡 Listen to the friendly Lao greeting "Sabaidee!" and discover the Dok Champa flower!'
          }
        },
        {
          countryId: 'KHM',
          iso2: 'kh',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 3: Campuchia – Xứ Sở Đền Tháp Angkor Wat', en: 'Stop 3: Cambodia – Kingdom of Angkor Wat' },
          story: {
            vi: 'Nằm ở phía Tây Nam Việt Nam, Campuchia nổi tiếng với quần thể đền đá cổ Angkor Wat được in ngay trên chính giữa lá quốc kỳ của đất nước!',
            en: 'Bordering southwest Vietnam, Cambodia is famous for the ancient stone temple complex of Angkor Wat, featured right on its national flag!'
          },
          task: {
            vi: '💡 Đố em: Campuchia và Việt Nam cùng có dòng sông lớn nào chảy qua? (Đó là sông Mê Kông / Cửu Long!)',
            en: '💡 Pop question: Which great river flows through both Cambodia and southern Vietnam? (The Mekong River!)'
          }
        },
        {
          countryId: 'THA',
          iso2: 'th',
          cardCategory: 'food',
          title: { vi: 'Trạm 4: Thái Lan – Xứ Sở Chùa Vàng & Nụ Cười', en: 'Stop 4: Thailand – Land of Golden Temples & Smiles' },
          story: {
            vi: 'Thái Lan có thủ đô Bangkok nhộn nhịp, những ngôi chùa mái vàng rực rỡ và nền ẩm thực chua cay đặc trưng của vùng nhiệt đới Đông Nam Á.',
            en: 'Thailand features the vibrant capital Bangkok, glittering golden temples, and world-famous tropical cuisine.'
          },
          task: {
            vi: '💡 Bấm vào nút Loa 🔊 trên các thẻ biểu tượng để nghe thuyết minh về văn hóa Thái Lan!',
            en: '💡 Click the Speaker 🔊 button on the symbol cards to hear about Thai culture!'
          }
        }
      ]
    },
    {
      id: 'lesson_world_wonders',
      emoji: '🗽',
      globeMode: 'kids',
      topicTag: { vi: 'Bài 6 • Kỳ quan & Văn hóa', en: 'Lesson 6 • Wonders & Culture' },
      shortTitle: { vi: 'Kỳ Quan & Ẩm Thực Năm Châu', en: 'World Wonders & Cuisine' },
      title: {
        vi: 'Hành Trình Kỳ Quan Nhân Loại & Bản Đồ Ẩm Thực Thế Giới',
        en: 'Humanity’s Greatest Landmarks & World Culinary Tour'
      },
      desc: {
        vi: 'Chu du qua 4 châu lục để chiêm ngưỡng những công trình kiến trúc biểu tượng và khám phá món ăn truyền thống của từng đất nước.',
        en: 'Travel across 4 continents to admire iconic architectural wonders and taste traditional dishes from around the world.'
      },
      countryIds: ['FRA', 'CHN', 'PER', 'AUS'],
      stops: [
        {
          countryId: 'FRA',
          iso2: 'fr',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 1: Pháp (Châu Âu) – Tháp Eiffel & Bánh Sừng Bò', en: 'Stop 1: France (Europe) – Eiffel Tower & Croissants' },
          story: {
            vi: 'Thủ đô Paris của nước Pháp được mệnh danh là "Kinh đô Ánh sáng" với Tháp Eiffel bằng sắt cao hơn 300 mét và nghệ thuật làm bánh mì Baguette, bánh sừng bò Croissant trứ danh.',
            en: 'Paris, the capital of France, is known as the "City of Light" with its iconic iron Eiffel Tower and world-famous croissants and baguettes.'
          },
          task: {
            vi: '💡 Mở tab "📸 Thư Viện Ảnh" hoặc bấm vào thẻ Danh thắng của Pháp để xem hình ảnh chi tiết!',
            en: '💡 Open the "📸 Photo Gallery" tab or click France’s Landmark card to see detailed artwork!'
          }
        },
        {
          countryId: 'CHN',
          iso2: 'cn',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 2: Trung Quốc (Châu Á) – Vạn Lý Trường Thành', en: 'Stop 2: China (Asia) – The Great Wall' },
          story: {
            vi: 'Vạn Lý Trường Thành là công trình phòng thủ cổ đại dài hơn 21.000 km uốn lượn trên các dãy núi hiểm trở phía Bắc Trung Quốc, được xây dựng qua hàng nghìn năm lịch sử.',
            en: 'The Great Wall of China stretches over 21,000 km across rugged northern mountain ridges, built over centuries of history.'
          },
          task: {
            vi: '💡 Khám phá thêm món Vịt quay Bắc Kinh / Dimsum và loài Gấu trúc tại hồ sơ Trung Quốc!',
            en: '💡 Explore Peking Duck / Dim Sum and the Giant Panda in China’s country profile!'
          }
        },
        {
          countryId: 'PER',
          iso2: 'pe',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 3: Peru (Nam Mỹ) – Thành Cổ Machu Picchu Trên Mây', en: 'Stop 3: Peru (South America) – Machu Picchu in the Clouds' },
          story: {
            vi: 'Trên đỉnh núi Andes cao hơn 2.400 mét ở Peru, người Inca cổ đại đã ghép những khối đá khổng lồ khít đến mức không dùng vữa để xây nên thành phố kỳ quan Machu Picchu.',
            en: 'High in the Andes Mountains of Peru at 2,400 meters, the ancient Inca built the stone citadel of Machu Picchu high among the clouds.'
          },
          task: {
            vi: '💡 Em có biết: Peru và dãy Andes cũng chính là quê hương đầu tiên của cây Khoai tây trên thế giới!',
            en: '💡 Did you know: Peru and the Andes Mountains are the original homeland of the potato!'
          }
        },
        {
          countryId: 'AUS',
          iso2: 'au',
          cardCategory: 'landmark',
          title: { vi: 'Trạm 4: Úc (Châu Đại Dương) – Nhà Hát Con Sò Sydney', en: 'Stop 4: Australia (Oceania) – Sydney Opera House' },
          story: {
            vi: 'Nằm bên cảng biển xanh biếc, Nhà hát Opera Sydney với những mái vòm trắng muốt như những cánh buồm căng gió là biểu tượng kiến trúc hiện đại của Châu Đại Dương.',
            en: 'Sitting by the sparkling harbor, the Sydney Opera House with its white sail-shaped shells is the modern architectural icon of Oceania.'
          },
          task: {
            vi: '💡 Vì Úc nằm ở Bán cầu Nam nên các mùa trong năm ngược với Việt Nam: Tháng 12 ở Úc là giữa mùa Hè!',
            en: '💡 Because Australia is in the Southern Hemisphere, its seasons are opposite to Vietnam’s: December is summer!'
          }
        }
      ]
    },
    {
      id: 'lesson_languages_currencies',
      emoji: '🗣️',
      globeMode: 'kids',
      topicTag: { vi: 'Bài 7 • Con người & Kinh tế', en: 'Lesson 7 • People & Economy' },
      shortTitle: { vi: 'Ngôn Ngữ, Lời Chào & Tiền Tệ', en: 'Languages, Greetings & Money' },
      title: {
        vi: 'Công Dân Toàn Cầu Nhí: Lời Chào Bản Xứ, Ngôn Ngữ & Tiền Tệ',
        en: 'Junior Global Citizen: Native Greetings, Languages & Currencies'
      },
      desc: {
        vi: 'Học cách chào hỏi của người dân các châu lục, khám phá đồng tiền chung Euro, đồng Yên, Bảng Anh và thế mạnh kinh tế thế giới.',
        en: 'Learn how people greet each other across continents and discover world currencies like the Euro, Yen, Pound, and Won.'
      },
      countryIds: ['GBR', 'DEU', 'KOR', 'ARE'],
      stops: [
        {
          countryId: 'GBR',
          iso2: 'gb',
          cardCategory: 'language',
          title: { vi: 'Trạm 1: Vương Quốc Anh – Tiếng Anh Quốc Tế & Đồng Bảng Anh', en: 'Stop 1: United Kingdom – English & Pound Sterling' },
          story: {
            vi: 'Vương quốc Anh là quê hương của Tiếng Anh ("Hello!") — ngôn ngữ cầu nối giúp mọi người trên khắp thế giới giao tiếp với nhau, và sử dụng đồng Bảng Anh (GBP) lâu đời nhất thế giới.',
            en: 'The United Kingdom is the birthplace of the English language ("Hello!") and uses the Pound Sterling (GBP), the oldest currency still in use.'
          },
          task: {
            vi: '💡 Hãy thử bấm nút "Tiếng Việt ⇄ English (Phím L)" ở góc trên cùng bên phải để luyện đọc hồ sơ bằng cả 2 thứ tiếng!',
            en: '💡 Try clicking the "Tiếng Việt ⇄ English (Key L)" switch at the top right to practice reading in both languages!'
          }
        },
        {
          countryId: 'DEU',
          iso2: 'de',
          cardCategory: 'economy',
          title: { vi: 'Trạm 2: Đức – Trái Tim Kinh Tế Châu Âu & Đồng Euro (€)', en: 'Stop 2: Germany – European Engineering & The Euro (€)' },
          story: {
            vi: 'Người Đức chào nhau là "Guten Tag!". Đức cùng với Pháp, Ý, Tây Ban Nha và nhiều nước thuộc Liên minh Châu Âu (EU) cùng sử dụng chung một đồng tiền là đồng Euro (€) để đi lại, mua sắm dễ dàng.',
            en: 'Germans greet with "Guten Tag!". Germany and many European Union neighbors share a single currency — the Euro (€) — making travel and trade seamless.'
          },
          task: {
            vi: '💡 Bấm vào thẻ "💎 Kinh tế & Tiền tệ" của Đức để tìm hiểu ngành chế tạo ô tô và khoa học kỹ thuật nổi tiếng!',
            en: '💡 Click Germany’s "💎 Economy & Currency" card to learn about its world-famous engineering!'
          }
        },
        {
          countryId: 'KOR',
          iso2: 'kr',
          cardCategory: 'language',
          title: { vi: 'Trạm 3: Hàn Quốc – Chữ Viết Hangul & Công Nghệ Hiện Đại', en: 'Stop 3: South Korea – Hangul Alphabet & High Tech' },
          story: {
            vi: 'Hàn Quốc có lời chào thân thiện "Annyeonghaseyo!", bảng chữ cái khoa học Hangul riêng biệt, sử dụng đồng Won (KRW) và nổi tiếng toàn cầu về điện tử, tàu biển và âm nhạc.',
            en: 'South Korea greets with "Annyeonghaseyo!", writes in its own scientific Hangul alphabet, uses the Won (KRW), and leads in electronics and pop culture.'
          },
          task: {
            vi: '💡 Bấm vào nút "👋 Annyeonghaseyo! 🔊" ngay dưới quốc kỳ Hàn Quốc để nghe Bé Sao đọc câu chào!',
            en: '💡 Click the "👋 Annyeonghaseyo! 🔊" badge next to South Korea’s flag to hear the greeting!'
          }
        },
        {
          countryId: 'ARE',
          iso2: 'ae',
          cardCategory: 'economy',
          title: { vi: 'Trạm 4: UAE – Kỳ Tích Giữa Sa Mạc Trung Đông', en: 'Stop 4: UAE – Desert Oasis of Innovation' },
          story: {
            vi: 'Các Tiểu vương quốc Ả Rập Thống nhất (UAE) nói tiếng Ả Rập (chào "Marhaban!"), dùng đồng Dirham và đã biến vùng sa mạc nắng gió thành trung tâm hàng không, du lịch với tòa tháp Burj Khalifa cao nhất thế giới!',
            en: 'The United Arab Emirates (UAE) speaks Arabic ("Marhaban!"), uses the Dirham, and transformed desert sands into a global hub home to the Burj Khalifa!'
          },
          task: {
            vi: '💡 Khám phá cách người dân Trung Đông phát triển du lịch và năng lượng xanh từ vùng đất sa mạc!',
            en: '💡 Discover how Middle Eastern nations build futuristic cities in the desert!'
          }
        }
      ]
    },
    {
      id: 'lesson_nature_ecology',
      emoji: '🌿',
      globeMode: 'symbols',
      topicTag: { vi: 'Bài 8 • Sinh thái & Tự nhiên', en: 'Lesson 8 • Nature & Ecology' },
      shortTitle: { vi: 'Thiên Nhiên & Động Vật', en: 'Nature & Iconic Wildlife' },
      title: {
        vi: 'Thiên Nhiên Kỳ Thú: Vì Sao Mỗi Châu Lục Có Loài Vật Riêng?',
        en: 'Amazing Nature: Why Does Each Continent Have Unique Wildlife?'
      },
      desc: {
        vi: 'Bật chế độ Động vật & Cờ để khám phá mối liên hệ giữa vị trí địa lý, khí hậu và những loài động - thực vật biểu tượng của các nước.',
        en: 'Switch to Wildlife & Flags mode to see how geography and climate shape iconic plants and animals around the world.'
      },
      countryIds: ['KEN', 'MDG', 'AUS'],
      stops: [
        {
          countryId: 'KEN',
          iso2: 'ke',
          cardCategory: 'animal',
          title: { vi: 'Trạm 1: Kenya – Thảo Nguyên Savannah Đông Phi', en: 'Stop 1: Kenya – East African Savannah' },
          story: {
            vi: 'Nằm ngay trên đường Xích Đạo ở Đông Phi, Kenya có những đồng cỏ Savannah rộng bạt ngàn — ngôi nhà tự nhiên lý tưởng của Sư tử, Voi, Hươu cao cổ và cuộc di cư vĩ đại của Linh dương.',
            en: 'Located right on the Equator in East Africa, Kenya’s vast savannah grasslands are home to lions, elephants, giraffes, and great wildlife migrations.'
          },
          task: {
            vi: '💡 Bấm vào thẻ Động vật của Kenya để mở Tranh Minh Họa Hoạt Hình sống động!',
            en: '💡 Click Kenya’s National Wildlife card to open the vibrant Cartoon Illustration!'
          }
        },
        {
          countryId: 'MDG',
          iso2: 'mg',
          cardCategory: 'plant',
          title: { vi: 'Trạm 2: Madagascar – Hòn Đảo Biệt Lập Của Cây Bao Báp & Vượn Cáo', en: 'Stop 2: Madagascar – Island of Baobabs & Lemurs' },
          story: {
            vi: 'Vì tách khỏi lục địa Châu Phi từ hàng chục triệu năm trước, đảo quốc Madagascar có tới hơn 80% loài động thực vật (như Vượn cáo Lemur và hàng cây Bao báp khổng lồ) không thể tìm thấy ở bất kỳ nơi nào khác trên Trái Đất!',
            en: 'Separated from mainland Africa for millions of years, over 80% of Madagascar’s wildlife and giant Baobab trees exist nowhere else on Earth!'
          },
          task: {
            vi: '💡 Quan sát vị trí hòn đảo Madagascar nằm tách biệt ngoài khơi bờ biển Đông Nam Châu Phi.',
            en: '💡 Notice how the island of Madagascar sits offshore in the Indian Ocean southeast of Africa.'
          }
        },
        {
          countryId: 'AUS',
          iso2: 'au',
          cardCategory: 'animal',
          title: { vi: 'Trạm 3: Úc – Lục Địa Đảo Của Loài Thú Có Túi', en: 'Stop 3: Australia – Island Continent of Marsupials' },
          story: {
            vi: 'Cũng nhờ vị trí địa lý là một lục địa đảo tách biệt ở Châu Đại Dương, nước Úc là vương quốc của các loài thú có túi độc đáo như Chuột túi Kangaroo và Gấu túi Koala!',
            en: 'As an isolated island continent in Oceania, Australia became the sanctuary of unique marsupials like the Kangaroo and Koala!'
          },
          task: {
            vi: '💡 Hãy thử bấm nút "🎯 Làm Đố Vui Bài Học Này" bên dưới để kiểm tra tài năng Thám hiểm Địa lý của em nhé!',
            en: '💡 Click the "🎯 Take This Lesson’s Quiz" button below to test your Geography Explorer skills!'
          }
        }
      ]
    }
  ];

  class GeographyLessonsController {
    constructor() {
      this.isActive = false;
      this.lang = 'vi';
      this.activeLesson = null;
      this.activeStopIndex = 0;
      this.completedLessonIds = new Set(this.loadCompletedLessons());
      this.visitedStopsInCurrent = new Set();
      this.narrationTimer = null;
      this.narrationRequest = 0;

      this.initWhenReady();
    }

    loadCompletedLessons() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }

    saveCompletedLessons() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.completedLessonIds]));
      } catch (e) {
        // Bỏ qua nếu trình duyệt chặn localStorage
      }
    }

    initWhenReady() {
      const start = () => {
        this.injectHeaderButton();
        this.injectLessonsPanel();
        this.hookIntoGlobeApp();
        this.updateGeographyBrandingText();
      };

      if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', () => setTimeout(start, 60));
      } else {
        setTimeout(start, 60);
      }
    }

    /**
     * Tinh chỉnh nhẹ nhàng phụ đề giao diện sang trọng tâm Địa Lý & Khám Phá Thế Giới
     * mà không sửa trực tiếp vào file globe-app.js đang chạy.
     */
    updateGeographyBrandingText() {
      const subEl = document.querySelector('[data-i18n="appSubtitle"]');
      if (subEl && this.lang === 'vi') {
        subEl.textContent = 'Bản đồ Địa lý Thế giới, Văn hóa & Tranh Hoạt hình cho Học sinh Tiểu học';
      }
      const searchInput = document.getElementById('country-search-input');
      if (searchInput && this.lang === 'vi') {
        searchInput.placeholder = 'Tìm tên nước, thủ đô, kỳ quan, châu lục (VD: Việt Nam, Paris, Ai Cập)...';
      }
    }

    /**
     * Chèn nút "🎓 Bài Học Địa Lý" lên thanh Header cạnh nút Đố Vui
     */
    injectHeaderButton() {
      const headerActions = document.querySelector('.header-actions');
      const quizBtn = document.getElementById('btn-open-quiz');
      if (!headerActions || document.getElementById('btn-open-lessons')) return;

      this.btnOpenLessons = document.createElement('button');
      this.btnOpenLessons.type = 'button';
      this.btnOpenLessons.id = 'btn-open-lessons';
      this.btnOpenLessons.className = 'action-pill lesson-pill';
      this.btnOpenLessons.title = 'Mở Hộ Chiếu Bài Học Địa Lý 3D tương tác từng bước';
      this.renderHeaderButtonContent();

      this.btnOpenLessons.addEventListener('click', () => this.toggleLessonsPanel());
      headerActions.insertBefore(this.btnOpenLessons, quizBtn || headerActions.firstChild);
    }

    renderHeaderButtonContent() {
      if (!this.btnOpenLessons) return;
      const done = this.completedLessonIds.size;
      const total = GEOGRAPHY_LESSONS.length;
      const label = this.lang === 'vi' ? 'Bài Học Địa Lý' : 'Geo Lessons';
      this.btnOpenLessons.title = this.lang === 'vi'
        ? 'Mở Hộ Chiếu Bài Học Địa Lý 3D tương tác từng bước'
        : 'Open the interactive 3D Geography Lesson Passport';
      this.btnOpenLessons.innerHTML = `
        <span class="pill-icon">🎓</span>
        <span class="pill-text">${esc(label)}</span>
        <span class="lesson-progress-badge">🌟 ${done}/${total}</span>
      `;
    }

    /**
     * Khởi tạo khung Hộ Chiếu Bài Học Địa Lý 3D bên trong .main-stage
     */
    injectLessonsPanel() {
      const mainStage = document.querySelector('.main-stage');
      if (!mainStage || document.getElementById('geo-lessons-panel')) return;

      this.panelEl = document.createElement('section');
      this.panelEl.id = 'geo-lessons-panel';
      this.panelEl.className = 'geo-lessons-panel hidden';
      this.panelEl.setAttribute('aria-label', 'Hộ Chiếu Bài Học Địa Lý 3D');

      mainStage.appendChild(this.panelEl);
      this.renderPanelContent();
    }

    /**
     * Kết nối an toàn (Non-destructive Hook) với window.GlobeApp
     */
    hookIntoGlobeApp() {
      const tryHook = () => {
        if (!window.GlobeApp) {
          setTimeout(tryHook, 200);
          return;
        }
        if (this._hookedGlobeApp) return;
        this._hookedGlobeApp = true;

        this.lang = window.GlobeApp.lang || 'vi';
        this.renderHeaderButtonContent();
        this.renderPanelContent();

        // Hook khi người dùng chuyển đổi ngôn ngữ VI ⇄ EN
        const origSetLanguage = window.GlobeApp.setLanguage.bind(window.GlobeApp);
        window.GlobeApp.setLanguage = (newLang) => {
          origSetLanguage(newLang);
          this.setLanguage(newLang);
          if (newLang === 'vi') {
            this.updateGeographyBrandingText();
          } else {
            const subEl = document.querySelector('[data-i18n="appSubtitle"]');
            if (subEl) subEl.textContent = '3D World Geography, Culture & Interactive Atlas for Kids';
          }
        };
      };
      tryHook();
    }

    setLanguage(newLang) {
      this.cancelPendingNarration();
      this.lang = newLang;
      this.renderHeaderButtonContent();
      this.renderPanelContent();
    }

    toggleLessonsPanel() {
      if (this.isActive) {
        this.closeLessonsPanel();
      } else {
        this.openLessonsPanel();
      }
    }

    openLessonsPanel() {
      if (window.GlobeApp?.selectedCountryId) window.GlobeApp.closeCountryPanel?.();
      // Nếu bảng Đố Vui đang mở thì đóng lại để không đè nhau ở góc trái
      if (window.QuizMode && window.QuizMode.isActive) {
        window.QuizMode.closeQuizPanel();
      }
      this.isActive = true;
      if (this.panelEl) this.panelEl.classList.remove('hidden');
      if (this.btnOpenLessons) this.btnOpenLessons.classList.add('active');
      this.renderPanelContent();
    }

    closeLessonsPanel() {
      this.cancelPendingNarration();
      this.stopNarration();
      this.isActive = false;
      if (this.panelEl) this.panelEl.classList.add('hidden');
      if (this.btnOpenLessons) this.btnOpenLessons.classList.remove('active');
    }

    /**
     * Render nội dung Panel: Danh sách 8 Bài học HOẶC Trình dẫn đường từng Trạm (Active Lesson)
     */
    renderPanelContent() {
      if (!this.panelEl) return;
      const isVi = this.lang === 'vi';
      const done = this.completedLessonIds.size;
      const total = GEOGRAPHY_LESSONS.length;

      const headerTitle = isVi ? 'Hộ Chiếu Bài Học Địa Lý 3D' : '3D Geography Lesson Passport';
      const headerSub = isVi
        ? `${done}/${total} bài hoàn thành`
        : `${done}/${total} completed`;

      this.panelEl.innerHTML = `
        <div class="geo-lessons-header">
          <div class="geo-lessons-title-wrap">
            <span class="geo-lessons-icon">🎓</span>
            <div>
              <h3>${headerTitle}</h3>
              <p class="geo-lessons-subtitle">${headerSub}</p>
            </div>
          </div>
          <div class="geo-lessons-header-actions">
            <span class="geo-lessons-badge-pill">🏅 ${done}/${total}</span>
            <button type="button" class="quiz-close-btn" id="btn-close-geo-lessons" title="${isVi ? 'Đóng bảng bài học' : 'Close lessons'}">✕</button>
          </div>
        </div>
        <div class="geo-lessons-body" id="geo-lessons-body"></div>
      `;

      const closeBtn = this.panelEl.querySelector('#btn-close-geo-lessons');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => this.closeLessonsPanel());
      }

      const bodyEl = this.panelEl.querySelector('#geo-lessons-body');
      if (!bodyEl) return;

      if (!this.activeLesson) {
        this.renderLessonsList(bodyEl);
      } else {
        this.renderActiveLessonStage(bodyEl);
      }
    }

    /**
     * Hiển thị danh sách 8 Bài Học Khám Phá Địa Lý Thế Giới
     */
    renderLessonsList(container) {
      const isVi = this.lang === 'vi';
      const intro = document.createElement('p');
      intro.className = 'geo-lessons-intro';
      intro.textContent = isVi
        ? '🧭 Chọn bài học để xem tóm tắt nhanh và nghe đầy đủ.'
        : '🧭 Pick a lesson for a quick summary and full audio.';
      container.appendChild(intro);

      const grid = document.createElement('div');
      grid.className = 'geo-lessons-grid';

      GEOGRAPHY_LESSONS.forEach(lesson => {
        const isDone = this.completedLessonIds.has(lesson.id);
        const card = document.createElement('div');
        card.className = `geo-lesson-card${isDone ? ' completed' : ''}`;

        const stopsHtml = lesson.stops
          .map(st => {
            const cObj = window.GlobeApp ? window.GlobeApp.getCountryById(st.countryId) : null;
            const cName = cObj ? cObj.name[this.lang] : st.countryId;
            return `
              <span class="geo-stop-mini-chip">
                <img src="assets/ui/flags/${esc(st.iso2)}.png" alt="" loading="lazy" />
                <span>${esc(cName)}</span>
              </span>
            `;
          })
          .join('');

        const statusLabel = isDone
          ? (isVi ? '✅ Xong' : '✅ Done')
          : (isVi ? `${lesson.stops.length} trạm` : `${lesson.stops.length} stops`);
        const fullTitle = lesson.title[this.lang];
        const shortTitle = lesson.shortTitle ? lesson.shortTitle[this.lang] : fullTitle;
        const showFullTitle = fullTitle && fullTitle !== shortTitle;

        card.innerHTML = `
          <div class="geo-lesson-emoji-box">${esc(lesson.emoji)}</div>
          <div class="geo-lesson-info">
            <div class="geo-lesson-top-row">
              <span class="geo-lesson-topic-tag">${esc(lesson.topicTag[this.lang])}</span>
              <span class="geo-lesson-status-pill">${esc(statusLabel)}</span>
            </div>
            <h4 class="geo-lesson-title">${esc(shortTitle)}</h4>
            <p class="geo-lesson-desc kptg-summary">${esc(lesson.desc[this.lang])}</p>
            <div class="geo-lesson-card-actions">
              <button type="button" class="btn-listen-full btn-lesson-card-listen">
                🔊 ${isVi ? 'Nghe Full' : 'Listen Full'}
              </button>
              <button type="button" class="kptg-toggle-detail" aria-expanded="false">
                ${isVi ? 'Xem thêm' : 'More'}
              </button>
            </div>
            <div class="geo-lesson-extra hidden">
              ${showFullTitle ? `<p class="geo-lesson-full-title">${esc(fullTitle)}</p>` : ''}
              <div class="geo-lesson-stops-preview">${stopsHtml}</div>
            </div>
          </div>
        `;

        const listenBtn = card.querySelector('.btn-lesson-card-listen');
        if (listenBtn) {
          listenBtn.addEventListener('click', (e) => {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            this.speakLessonOverview(lesson);
          });
        }

        const toggleBtn = card.querySelector('.kptg-toggle-detail');
        const descEl = card.querySelector('.geo-lesson-desc');
        const extraEl = card.querySelector('.geo-lesson-extra');
        if (toggleBtn) {
          toggleBtn.addEventListener('click', (e) => {
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            const isOpen = descEl ? descEl.classList.toggle('expanded') : false;
            if (extraEl) extraEl.classList.toggle('hidden', !isOpen);
            toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            toggleBtn.textContent = isOpen
              ? (isVi ? 'Thu gọn' : 'Less')
              : (isVi ? 'Xem thêm' : 'More');
          });
        }

        card.addEventListener('click', () => {
          this.startLesson(lesson);
        });

        grid.appendChild(card);
      });

      container.appendChild(grid);
    }

    /**
     * Bắt đầu một Bài học và tự động kích hoạt Trạm dừng số 1 trên Quả Địa Cầu 3D
     */
    startLesson(lesson) {
      this.cancelPendingNarration();
      this.stopNarration();
      this.activeLesson = lesson;
      this.activeStopIndex = 0;
      this.visitedStopsInCurrent = new Set([0]);

      // Chuyển chế độ hiển thị Quả Địa Cầu phù hợp với bài học (realtime / satellite / kids / symbols)
      if (lesson.globeMode && window.GlobeApp && typeof window.GlobeApp.setGlobeMode === 'function') {
        window.GlobeApp.setGlobeMode(lesson.globeMode);
      }

      this.renderPanelContent();
      this.activateCurrentStopOnGlobe(true);
    }

    /**
     * Hiển thị giao diện Trạm dừng đang học (Active Lesson Player)
     */
    renderActiveLessonStage(container) {
      const lesson = this.activeLesson;
      if (!lesson) return;
      const isVi = this.lang === 'vi';
      const stop = lesson.stops[this.activeStopIndex];
      const totalStops = lesson.stops.length;
      const country = window.GlobeApp ? window.GlobeApp.getCountryById(stop.countryId) : null;
      const countryName = country ? country.name[this.lang] : stop.countryId;
      const capitalName = country ? country.capital[this.lang] : '';
      const continentName = country ? country.continent[this.lang] : '';

      const stage = document.createElement('div');
      stage.className = 'active-lesson-stage';

      // Thanh quay lại Danh sách bài học
      const backBar = document.createElement('div');
      backBar.className = 'lesson-back-bar';
      backBar.innerHTML = `
        <button type="button" class="btn-back-lessons" id="btn-back-lesson-list">
          ⬅️ ${isVi ? '8 bài học' : '8 Lessons'}
        </button>
        <span class="lesson-step-counter">
          ${lesson.emoji} ${isVi ? `Trạm ${this.activeStopIndex + 1} / ${totalStops}` : `Stop ${this.activeStopIndex + 1} of ${totalStops}`}
        </span>
      `;
      stage.appendChild(backBar);

      backBar.querySelector('#btn-back-lesson-list').addEventListener('click', () => {
        this.cancelPendingNarration();
        this.stopNarration();
        this.activeLesson = null;
        this.renderPanelContent();
      });

      // Thanh chọn các Trạm dừng (Stepper)
      const stepper = document.createElement('div');
      stepper.className = 'lesson-stops-stepper';
      lesson.stops.forEach((st, idx) => {
        const cObj = window.GlobeApp ? window.GlobeApp.getCountryById(st.countryId) : null;
        const cLabel = cObj ? cObj.name[this.lang] : st.countryId;
        const tab = document.createElement('button');
        tab.type = 'button';
        const isCurrent = idx === this.activeStopIndex;
        const isVisited = this.visitedStopsInCurrent.has(idx);
        tab.className = `lesson-stop-tab${isCurrent ? ' active' : ''}${isVisited ? ' visited' : ''}`;
        if (isCurrent) tab.setAttribute('aria-current', 'step');
        tab.innerHTML = `
          <img src="assets/ui/flags/${esc(st.iso2)}.png" alt="" />
          <span>${idx + 1}. ${esc(cLabel)}</span>
        `;
        tab.addEventListener('click', () => {
          this.goToStop(idx);
        });
        stepper.appendChild(tab);
      });
      const progress = document.createElement('progress');
      progress.className = 'stop-progress';
      progress.value = this.visitedStopsInCurrent.size;
      progress.max = totalStops;
      const label = document.createElement('strong');
      label.textContent = (isVi ? 'Đã ghé ' : 'Visited ') + progress.value + '/' + totalStops;
      progress.setAttribute('aria-label', label.textContent);
      stage.appendChild(label);
      stage.appendChild(progress);
      stage.appendChild(stepper);

      // Thẻ nội dung chi tiết của Trạm dừng hiện tại
      const visitedCount = this.visitedStopsInCurrent.size;
      const allVisited = visitedCount >= totalStops;
      const stopCard = document.createElement('div');
      stopCard.className = 'lesson-current-stop-card';
      stopCard.innerHTML = `
        <div class="stop-country-banner">
          <div class="stop-country-left">
            <img src="assets/ui/flags/${esc(stop.iso2)}.png" alt="${esc(countryName)}" class="stop-flag-img" />
            <div>
              <h4 class="stop-title-text">${esc(stop.title[this.lang])}</h4>
              <p class="stop-sub-text">🌍 ${esc(continentName)} • 🏛️ ${esc(capitalName)}</p>
            </div>
          </div>
        </div>

        <p class="stop-story-paragraph kptg-summary" id="stop-story-summary">${esc(stop.story[this.lang])}</p>

        <div class="stop-summary-controls">
          <button type="button" class="btn-stop-speak btn-listen-full" id="btn-speak-current-stop">
            🔊 ${isVi ? 'Nghe Full' : 'Listen Full'}
          </button>
          <button type="button" class="kptg-toggle-detail" id="btn-toggle-stop-detail" aria-expanded="false">
            ${isVi ? 'Xem thêm' : 'More'}
          </button>
        </div>

        <div class="stop-detail-collapsible hidden" id="stop-detail-collapsible">
          <div class="stop-task-prompt">${esc(stop.task[this.lang])}</div>

          <div class="stop-quick-actions">
            <button type="button" class="stop-action-chip" id="btn-stop-fly-again">
              ✈️ ${isVi ? `Bay tới ${esc(countryName)}` : `Fly to ${esc(countryName)}`}
            </button>
            <button type="button" class="stop-action-chip" id="btn-stop-open-cartoon">
              🎨 ${isVi ? 'Tranh Hoạt Hình' : 'Cartoon Card'}
            </button>
            <button type="button" class="stop-action-chip" id="btn-stop-open-poster">
              🗺️ ${isVi ? 'Poster Bản Đồ' : 'Map Poster'}
            </button>
          </div>
        </div>
      `;
      stage.appendChild(stopCard);

      // Sự kiện các nút trong thẻ Trạm dừng
      stopCard.querySelector('#btn-speak-current-stop').addEventListener('click', () => {
        this.speakCurrentStop();
      });
      const toggleStopBtn = stopCard.querySelector('#btn-toggle-stop-detail');
      const stopSummaryEl = stopCard.querySelector('#stop-story-summary');
      const stopDetailEl = stopCard.querySelector('#stop-detail-collapsible');
      if (toggleStopBtn) {
        toggleStopBtn.addEventListener('click', () => {
          const isOpen = stopSummaryEl ? stopSummaryEl.classList.toggle('expanded') : false;
          if (stopDetailEl) stopDetailEl.classList.toggle('hidden', !isOpen);
          toggleStopBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          toggleStopBtn.textContent = isOpen
            ? (isVi ? 'Thu gọn' : 'Less')
            : (isVi ? 'Xem thêm' : 'More');
        });
      }
      stopCard.querySelector('#btn-stop-fly-again').addEventListener('click', () => {
        this.activateCurrentStopOnGlobe(false);
      });
      stopCard.querySelector('#btn-stop-open-cartoon').addEventListener('click', () => {
        if (country && window.NanoBananaCartoon) {
          window.NanoBananaCartoon.openForCountry(country, stop.cardCategory || 'landmark');
        }
      });
      stopCard.querySelector('#btn-stop-open-poster').addEventListener('click', () => {
        this.activateCurrentStopOnGlobe(false);
        const posterTab = document.querySelector('.panel-tab[data-tab="poster"]');
        if (posterTab) posterTab.click();
      });

      // Thanh điều hướng Trước / Tiếp theo
      const navFooter = document.createElement('div');
      navFooter.className = 'lesson-nav-footer';
      const isLastStop = this.activeStopIndex >= totalStops - 1;

      navFooter.innerHTML = `
        <button type="button" class="btn-lesson-nav" id="btn-prev-stop" ${this.activeStopIndex === 0 ? 'disabled' : ''}>
          ⬅️ ${isVi ? 'Trạm trước' : 'Previous'}
        </button>
        <button type="button" class="btn-lesson-nav btn-lesson-next-primary" id="btn-next-stop">
          ${
            isLastStop
              ? (allVisited
                  ? (isVi ? '🎉 Hoàn Thành Bài Học & Nhận Huy Hiệu!' : '🎉 Complete Lesson & Claim Badge!')
                  : (isVi ? `🧭 Ghé Trạm Chưa Học (${visitedCount}/${totalStops})` : `🧭 Visit Remaining Stop (${visitedCount}/${totalStops})`))
              : (isVi ? 'Trạm tiếp theo ➡️' : 'Next Stop ➡️')
          }
        </button>
      `;
      stage.appendChild(navFooter);

      navFooter.querySelector('#btn-prev-stop').addEventListener('click', () => {
        if (this.activeStopIndex > 0) {
          this.goToStop(this.activeStopIndex - 1);
        }
      });

      navFooter.querySelector('#btn-next-stop').addEventListener('click', () => {
        if (!isLastStop) {
          this.goToStop(this.activeStopIndex + 1);
        } else {
          this.completeCurrentLesson();
        }
      });

      // Nút chuyển sang Đố Vui ôn tập đúng các quốc gia trong bài học này
      const quizBtn = document.createElement('button');
      quizBtn.type = 'button';
      quizBtn.className = 'btn-lesson-quiz-launch';
      quizBtn.innerHTML = `
        <span>🎯</span>
        <span>${isVi ? `Đố Vui Bài Này (${esc(lesson.shortTitle.vi)})` : `Quiz: ${esc(lesson.shortTitle.en)}`}</span>
      `;
      quizBtn.addEventListener('click', () => {
        if (window.QuizMode && typeof window.QuizMode.startLessonQuiz === 'function') {
          window.QuizMode.startLessonQuiz(lesson);
        }
      });
      stage.appendChild(quizBtn);

      container.appendChild(stage);
    }

    goToStop(index) {
      if (!this.activeLesson) return;
      if (index < 0 || index >= this.activeLesson.stops.length) return;
      this.cancelPendingNarration();
      this.stopNarration();
      this.activeStopIndex = index;
      if (!this.visitedStopsInCurrent.has(index)) window.EarthFX?.play('stop');
      this.visitedStopsInCurrent.add(index);

      // Nếu tất cả các trạm đã được ghé thăm, tự động đánh dấu hoàn thành bài học
      if (this.visitedStopsInCurrent.size >= this.activeLesson.stops.length) {
        this.completedLessonIds.add(this.activeLesson.id);
        this.saveCompletedLessons();
        this.renderHeaderButtonContent();
      }

      this.renderPanelContent();
      this.activateCurrentStopOnGlobe(true);
    }

    /**
     * Điều khiển Quả Địa Cầu 3D bay tới quốc gia của Trạm dừng hiện tại,
     * mở bảng thông tin chi tiết bên phải và đọc lời giảng của Bé Sao
     */
    activateCurrentStopOnGlobe(shouldSpeak = true) {
      this.cancelPendingNarration();
      if (!this.isActive || !this.activeLesson || !window.GlobeApp) return;
      const stop = this.activeLesson.stops[this.activeStopIndex];
      if (!stop) return;

      // Mở bảng thông tin quốc gia bên phải và bay camera tới đó
      window.GlobeApp.selectCountryById(stop.countryId, {
        fly: true,
        openPanel: !(window.innerWidth <= 980),
        narrate: false
      });

      if (shouldSpeak && window.VoiceNarrator?.autoNarrate) {
        // Đọc lời giảng chuyên đề của Trạm dừng thay vì đọc mặc định
        const lesson = this.activeLesson;
        const request = this.narrationRequest;
        const narrator = window.VoiceNarrator;
        const payload = narrator.currentPayload;
        const session = narrator.sessionToken;
        this.narrationTimer = setTimeout(() => {
          if (request !== this.narrationRequest) return;
          this.narrationTimer = null;
          if (!this.isActive || this.activeLesson !== lesson ||
              lesson.stops[this.activeStopIndex] !== stop || window.GlobeApp.selectedCountryId !== stop.countryId ||
              window.VoiceNarrator !== narrator || narrator.currentPayload !== payload || narrator.sessionToken !== session ||
              !narrator.autoNarrate || window.NanoBananaCartoon?.isOpen() || window.BilingualGallery?.activeLightboxData) return;
          this.speakCurrentStop(false);
        }, 120);
      }
    }

    cancelPendingNarration() {
      clearTimeout(this.narrationTimer);
      this.narrationTimer = null;
      this.narrationRequest = (this.narrationRequest || 0) + 1;
    }

    stopNarration() {
      const narrator = window.VoiceNarrator;
      if (this.narrationPayload && narrator?.currentPayload === this.narrationPayload) narrator.stop();
      this.narrationPayload = null;
    }

    speakLessonOverview(lesson) {
      if (!lesson || !window.VoiceNarrator) return;
      this.cancelPendingNarration();
      const stopTitlesVi = (lesson.stops || []).map(st => st.title.vi).join('. ');
      const stopTitlesEn = (lesson.stops || []).map(st => st.title.en).join('. ');
      const speechObj = {
        vi: `${lesson.title.vi}. ${lesson.desc.vi}${stopTitlesVi ? ` Các trạm: ${stopTitlesVi}.` : ''}`,
        en: `${lesson.title.en}. ${lesson.desc.en}${stopTitlesEn ? ` Stops: ${stopTitlesEn}.` : ''}`
      };
      window.VoiceNarrator.speakBilingual(speechObj, {
        startIndex: 0,
        forceSpeak: true
      });
      this.narrationPayload = window.VoiceNarrator.currentPayload;
    }

    speakCurrentStop(forceSpeak = true) {
      if (!this.isActive || !this.activeLesson || !window.VoiceNarrator) return;
      this.cancelPendingNarration();
      const stop = this.activeLesson.stops[this.activeStopIndex];
      if (!stop) return;

      const speechObj = {
        vi: `${stop.story.vi} ${stripLeadingEmoji(stop.task.vi)}`,
        en: `${stop.story.en} ${stripLeadingEmoji(stop.task.en)}`
      };

      window.VoiceNarrator.speakBilingual(speechObj, {
        startIndex: 0,
        forceSpeak
      });
      this.narrationPayload = window.VoiceNarrator.currentPayload;
    }

    completeCurrentLesson() {
      if (!this.isActive || !this.activeLesson) return;
      const lesson = this.activeLesson;
      const firstUnvisited = lesson.stops.findIndex((_, idx) => !this.visitedStopsInCurrent.has(idx));
      if (firstUnvisited !== -1) {
        const remindSpeech = {
          vi: `Em vẫn còn trạm chưa ghé thăm (${this.visitedStopsInCurrent.size}/${lesson.stops.length}). Mình cùng bay tới trạm đó trước khi nhận huy hiệu nhé!`,
          en: `You still have an unvisited stop (${this.visitedStopsInCurrent.size}/${lesson.stops.length}). Let's visit it before claiming your badge!`
        };
        this.goToStop(firstUnvisited);
        if (window.VoiceNarrator?.autoNarrate) {
          window.VoiceNarrator.speakBilingual(remindSpeech, {
            startIndex: 0,
            forceSpeak: false
          });
          this.narrationPayload = window.VoiceNarrator.currentPayload;
        }
        return;
      }
      this.cancelPendingNarration();
      this.stopNarration();
      this.completedLessonIds.add(lesson.id);
      this.saveCompletedLessons();
      this.renderHeaderButtonContent();

      if (window.QuizMode && typeof window.QuizMode.launchConfetti === 'function') {
        window.QuizMode.launchConfetti();
      }

      const congratsSpeech = {
        vi: `Chúc mừng nhà thám hiểm nhí đã hoàn thành xuất sắc bài học: ${lesson.title.vi}! Bây giờ chúng mình cùng thử sức với Đố Vui Địa Lý của bài học này nhé!`,
        en: `Congratulations on completing the lesson: ${lesson.title.en}! Now let's test your skills with this lesson's Geography Quiz!`
      };

      if (window.VoiceNarrator?.autoNarrate) {
        window.VoiceNarrator.speakBilingual(congratsSpeech, {
          startIndex: 0,
          forceSpeak: false
        });
        this.narrationPayload = window.VoiceNarrator.currentPayload;
      }

      // Quay về danh sách bài học đã có dấu tích Hoàn thành
      this.activeLesson = null;
      this.renderPanelContent();
    }
  }

  window.GeographyLessons = new GeographyLessonsController();
})();
