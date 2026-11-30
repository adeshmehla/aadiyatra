/**
 * Image Registry & Asset Map
 * Reference guide for the photography team: recommended dimensions, subjects, and file placements.
 * No hotlinked random stock photos; uses controlled placeholders and fallback styling until real media is added.
 */

export interface ImageSlotMeta {
  slotId: string;
  filePath: string;
  aspectRatio: '16:9' | '21:9' | '4:3' | '1:1' | '20:19';
  recommendedResolution: string;
  subjectDescription: string;
  altText: string;
  fallbackGradient: string;
}

export const IMAGE_SLOTS: Record<string, ImageSlotMeta> = {
  // Hero & CTA
  hero: {
    slotId: 'hero',
    filePath: '/images/hero-image.jpg',
    aspectRatio: '21:9',
    recommendedResolution: '2560x1200 px (WebP optimized, < 250kb)',
    subjectDescription: 'Winding mountain road bordered by deodar pines with distant misty Himalayan snow peaks in early morning sunlight.',
    altText: 'Winding Himalayan road cutting through deodar pine forest with soft morning sun on snow peaks',
    fallbackGradient: 'from-[#193F32] via-[#245C48] to-[#122A22]',
  },
  cta: {
    slotId: 'cta',
    filePath: '/images/manalitown.jpg',
    aspectRatio: '21:9',
    recommendedResolution: '2560x1080 px (WebP, < 200kb)',
    subjectDescription: 'Dramatic panoramic ridge line at dusk in Himalayas with warm alpine glow on mountain tops.',
    altText: 'Alpenglow on jagged Himalayan peaks above quiet green valley at dusk',
    fallbackGradient: 'from-[#17382D] via-[#204F3E] to-[#0F261E]',
  },

  // 1. Shimla-Manali 6N/7D
  'sm-1': {
    slotId: 'sm-1',
    filePath: '/images/shimla-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Snow-covered pine trees and wooden colonial balustrades overlooking the Shimla ridge.',
    altText: 'Panoramic view of snowy Shimla valley and deodar forests',
    fallbackGradient: 'from-[#2B5445] to-[#1A382D]',
  },
  'sm-2': {
    slotId: 'sm-2',
    filePath: '/images/shimla-winter-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Scenic winter balustrade and snow-clad deodars along Shimla Mall Road.',
    altText: 'Winter snow covering the cedar slopes of Shimla',
    fallbackGradient: 'from-[#245C48] to-[#16382C]',
  },
  'sm-3': {
    slotId: 'sm-3',
    filePath: '/images/manalitown.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Manali town and pine valley surrounded by Himalayan summits.',
    altText: 'Old Manali mountain town framed by pine forests and snowy summits',
    fallbackGradient: 'from-[#1F4C3B] to-[#143328]',
  },
  'sm-4': {
    slotId: 'sm-4',
    filePath: '/images/solang-vally.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Solang Valley alpine slopes and adventure grounds with snow peaks.',
    altText: 'Alpine meadows of Solang Valley with snowy summits',
    fallbackGradient: 'from-[#2D624E] to-[#1D4033]',
  },

  // 2. Manali-Kasol 5N/6D
  'mk-1': {
    slotId: 'mk-1',
    filePath: '/images/kasol-paravati-velly.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Crystal clear turquoise Parvati river with cedar woods near Kasol.',
    altText: 'Turquoise Parvati river rushing over pebbles in Kasol pine forest',
    fallbackGradient: 'from-[#234F40] to-[#143328]',
  },
  'mk-2': {
    slotId: 'mk-2',
    filePath: '/images/manalitown.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Manali alpine valley and wooden cottages bathed in afternoon sunlight.',
    altText: 'Mountain village nestled in green pine valley',
    fallbackGradient: 'from-[#265746] to-[#193A2E]',
  },
  'mk-3': {
    slotId: 'mk-3',
    filePath: '/images/solang-vally.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Solang mountain pass with views of snow peaks and valley meadows.',
    altText: 'Snow capped summits rising over lush green mountain pass',
    fallbackGradient: 'from-[#2C5F4D] to-[#1A3D30]',
  },
  'mk-4': {
    slotId: 'mk-4',
    filePath: '/images/hero-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Scenic mountain highway winding through cedar forests in Himachal.',
    altText: 'Winding scenic mountain road in Himachal Pradesh',
    fallbackGradient: 'from-[#20493B] to-[#132F26]',
  },

  // 3. Dharamshala-Bir-Khajjiar 6N/7D
  'dbk-1': {
    slotId: 'dbk-1',
    filePath: '/images/dharamshala.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Dramatic Dhauladhar snow wall rising sharply above McLeod Ganj pine valley.',
    altText: 'Soaring Dhauladhar mountain peaks above McLeod Ganj pine valley',
    fallbackGradient: 'from-[#285947] to-[#17362B]',
  },
  'dbk-2': {
    slotId: 'dbk-2',
    filePath: '/images/dharamshala-trek.avif',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Triund mountain ridge trail overlooking Kangra valley.',
    altText: 'Alpine mountain ridge trail with views of snow ridges',
    fallbackGradient: 'from-[#306853] to-[#1F4537]',
  },
  'dbk-3': {
    slotId: 'dbk-3',
    filePath: '/images/hero-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Scenic pine road connecting McLeod Ganj to Kangra valley.',
    altText: 'Mountain road through cedar forests in Dharamshala',
    fallbackGradient: 'from-[#22503F] to-[#153429]',
  },
  'dbk-4': {
    slotId: 'dbk-4',
    filePath: '/images/solang-vally.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Green mountain meadows and cedar woods in Himachal.',
    altText: 'Alpine meadow surrounded by towering Himalayan mountains',
    fallbackGradient: 'from-[#295D4A] to-[#1B3E31]',
  },

  // 4. Spiti Valley Expedition 8N/9D
  'spiti-1': {
    slotId: 'spiti-1',
    filePath: '/images/spiti-valley.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'High altitude mountain expedition route through Spiti cold desert.',
    altText: 'Dramatic centuries-old mountain valley and winding high-altitude riverbed in Spiti',
    fallbackGradient: 'from-[#3A5D4F] to-[#1E3B30]',
  },
  'spiti-2': {
    slotId: 'spiti-2',
    filePath: '/images/spiti-valley2.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'High-altitude mountain vistas and ancient village terraces in Spiti.',
    altText: 'Ancient stone settlements and stark Himalayan peaks of Spiti',
    fallbackGradient: 'from-[#255242] to-[#15342A]',
  },
  'spiti-3': {
    slotId: 'spiti-3',
    filePath: '/images/solang-vally.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Rohtang and Atal Tunnel gateway approach with snow peaks.',
    altText: 'High mountain pass leading towards Spiti Valley',
    fallbackGradient: 'from-[#2B5A49] to-[#193A2F]',
  },
  'spiti-4': {
    slotId: 'spiti-4',
    filePath: '/images/hero-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Himalayan highway traversing grand pine valleys and mountain rivers.',
    altText: 'Himalayan road expedition through majestic mountain scenery',
    fallbackGradient: 'from-[#336351] to-[#204034]',
  },

  // 5. Haridwar-Rishikesh-Mussoorie 5N/6D
  'hrm-1': {
    slotId: 'hrm-1',
    filePath: '/images/hero-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Misty green mountain pass along the foothills of Garhwal.',
    altText: 'Lush green mountain road in Uttarakhand foothills',
    fallbackGradient: 'from-[#2A5C4C] to-[#18392F]',
  },
  'hrm-2': {
    slotId: 'hrm-2',
    filePath: '/images/kasol-paravati-velly.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Fresh emerald river waters cascading over smooth stones.',
    altText: 'Clear river rushing through mountain valley',
    fallbackGradient: 'from-[#224D3E] to-[#143228]',
  },
  'hrm-3': {
    slotId: 'hrm-3',
    filePath: '/images/shimla-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Scenic colonial hill station ridge and viewpoints.',
    altText: 'Hill station ridge overlooking green mountain ranges',
    fallbackGradient: 'from-[#2E6351] to-[#1C4134]',
  },
  'hrm-4': {
    slotId: 'hrm-4',
    filePath: '/images/solang-vally.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Pine covered slopes and fresh mountain air in hill resort.',
    altText: 'Pine woods and green slopes in the Himalayan foothills',
    fallbackGradient: 'from-[#265545] to-[#18362B]',
  },

  // 6. Kedarnath-Badrinath Do Dham 5N/6D
  'kb-1': {
    slotId: 'kb-1',
    filePath: '/images/spiti-valley.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Majestic sacred peaks of Garhwal Himalayas.',
    altText: 'Towering snow-clad peaks in the sacred Himalayas',
    fallbackGradient: 'from-[#1B4335] to-[#102B21]',
  },
  'kb-2': {
    slotId: 'kb-2',
    filePath: '/images/dharamshala.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Spiritual mountain shrine and deep river valleys.',
    altText: 'High mountain valley with prayer flags and ancient stone paths',
    fallbackGradient: 'from-[#275344] to-[#17352B]',
  },
  'kb-3': {
    slotId: 'kb-3',
    filePath: '/images/spiti-valley2.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'High altitude pilgrimage path and sacred mountain river.',
    altText: 'Sacred mountain river valley path in Uttarakhand',
    fallbackGradient: 'from-[#214A3C] to-[#132F26]',
  },
  'kb-4': {
    slotId: 'kb-4',
    filePath: '/images/hero-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Winding pilgrims route through cedar woods.',
    altText: 'Pilgrims highway through Himalayan pine forest',
    fallbackGradient: 'from-[#2D5F4D] to-[#1C3E32]',
  },

  // 7. Manali Only 3N/4D
  'mo-1': {
    slotId: 'mo-1',
    filePath: '/images/manalitown.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Manali town view with green apple orchards and deodar pines.',
    altText: 'Sunny mountain views of pine valleys in Manali',
    fallbackGradient: 'from-[#245C48] to-[#16382C]',
  },
  'mo-2': {
    slotId: 'mo-2',
    filePath: '/images/solang-vally.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Solang Valley meadows with snow peaks and open skies.',
    altText: 'Solang Valley mountain slopes in Manali',
    fallbackGradient: 'from-[#2C5F4D] to-[#1A3D30]',
  },
  'mo-3': {
    slotId: 'mo-3',
    filePath: '/images/kasol-paravati-velly.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Rushing mountain river beside pine woods in Kullu valley.',
    altText: 'Walking trail beside river in mountain valley',
    fallbackGradient: 'from-[#1F4C3B] to-[#143328]',
  },

  // 8. Shimla Only 3N/4D
  'so-1': {
    slotId: 'so-1',
    filePath: '/images/shimla-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Historic Shimla ridge and colonial balustrade with pine views.',
    altText: 'Historic ridge view in colonial Shimla',
    fallbackGradient: 'from-[#2B5445] to-[#1A382D]',
  },
  'so-2': {
    slotId: 'so-2',
    filePath: '/images/shimla-winter-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Snowy balustrade and winter deodar woods in Shimla.',
    altText: 'Winter snow on deodars along the Shimla hills',
    fallbackGradient: 'from-[#224D3E] to-[#143228]',
  },
  'so-3': {
    slotId: 'so-3',
    filePath: '/images/hero-image.jpg',
    aspectRatio: '4:3',
    recommendedResolution: '1200x900 px',
    subjectDescription: 'Pine forest mountain road towards Kufri ridge.',
    altText: 'Scenic pine road winding through Kufri hills',
    fallbackGradient: 'from-[#2D624E] to-[#1D4033]',
  },
};
