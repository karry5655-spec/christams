export const THEMES = {
  champagne: {
    id: 'champagne',
    name: '香槟鎏金',
    subtitle: 'Champagne Gold',
    swatch: 'linear-gradient(135deg, #ffe7a8, #d4a34b, #1d3c2e)',
    bgTop: '#050814',
    bgBottom: '#110d1b',
    fogColor: 0x080a16,
    primary: 0xf7d88b,     // Champagne gold
    secondary: 0x2d6a4f,   // Deep luxury pine emerald
    accent: 0xffd166,      // Warm fairy light gold
    highlight: 0xfff6dc,   // Pearl ivory
    ornamentColors: [0xf7d88b, 0xffb703, 0xe63946, 0xfff3d6, 0xd4a373],
    ribbonColor: 0xffe49e,
    starColor: 0xfff0b3,
    floorColor: 0xf0c975,
    bloomStrength: 0.48,
    bloomRadius: 0.5,
    bloomThreshold: 0.58,
    cardAccent: '#f5d283',
    cardAccentSoft: 'rgba(245, 210, 131, 0.22)',
    cardBg: 'linear-gradient(155deg, rgba(22, 18, 30, 0.94), rgba(11, 16, 26, 0.96))',
    sealBg: 'linear-gradient(135deg, #c93b42, #7a141b)'
  },
  rosequartz: {
    id: 'rosequartz',
    name: '粉晶幻梦',
    subtitle: 'Rose Quartz',
    swatch: 'linear-gradient(135deg, #ffd6e8, #ff85b3, #6d3b6e)',
    bgTop: '#120718',
    bgBottom: '#1f0d24',
    fogColor: 0x15091b,
    primary: 0xff9ec7,     // Sakura crystal pink
    secondary: 0xb86bff,   // Soft orchid violet
    accent: 0xffe3f1,      // Diamond blush
    highlight: 0xffffff,   // Pure crystal sparkle
    ornamentColors: [0xff8fab, 0xffc2d1, 0xffe5ec, 0xe0aaff, 0xffd6a5],
    ribbonColor: 0xffe0ee,
    starColor: 0xffe6f2,
    floorColor: 0xff9ec7,
    bloomStrength: 0.52,
    bloomRadius: 0.54,
    bloomThreshold: 0.56,
    cardAccent: '#ffb3d1',
    cardAccentSoft: 'rgba(255, 179, 209, 0.24)',
    cardBg: 'linear-gradient(155deg, rgba(34, 15, 38, 0.94), rgba(18, 9, 28, 0.96))',
    sealBg: 'linear-gradient(135deg, #e86ca0, #8a2356)'
  },
  aurora: {
    id: 'aurora',
    name: '极光冰蓝',
    subtitle: 'Aurora Frost',
    swatch: 'linear-gradient(135deg, #aef6ff, #48cae4, #5e60ce)',
    bgTop: '#030b17',
    bgBottom: '#0a1829',
    fogColor: 0x050e1c,
    primary: 0x72efdd,     // Aurora aqua
    secondary: 0x4ea8de,   // Glacial blue
    accent: 0xb8c0ff,      // Frost lavender
    highlight: 0xe8fbff,   // Ice diamond
    ornamentColors: [0x90e0ef, 0x72efdd, 0xc8b6ff, 0xffffff, 0x48bfe3],
    ribbonColor: 0xc2f8ff,
    starColor: 0xdffbff,
    floorColor: 0x72efdd,
    bloomStrength: 0.5,
    bloomRadius: 0.52,
    bloomThreshold: 0.58,
    cardAccent: '#8cebf7',
    cardAccentSoft: 'rgba(140, 235, 247, 0.22)',
    cardBg: 'linear-gradient(155deg, rgba(10, 25, 42, 0.94), rgba(6, 14, 28, 0.96))',
    sealBg: 'linear-gradient(135deg, #2d8ab8, #19446e)'
  },
  classic: {
    id: 'classic',
    name: '复古圣诞',
    subtitle: 'Classic Noel',
    swatch: 'linear-gradient(135deg, #e63946, #2a9d8f, #f4a261)',
    bgTop: '#07110d',
    bgBottom: '#190c0c',
    fogColor: 0x0a110d,
    primary: 0x38a169,     // Rich pine green
    secondary: 0x1b4332,   // Deep forest green
    accent: 0xffc857,      // Warm incandescent amber
    highlight: 0xff595e,   // Noel berry red
    ornamentColors: [0xe63946, 0xffc857, 0xfff1d0, 0xd62828, 0xf4a261],
    ribbonColor: 0xffd166,
    starColor: 0xffe082,
    floorColor: 0xf4b942,
    bloomStrength: 0.45,
    bloomRadius: 0.48,
    bloomThreshold: 0.6,
    cardAccent: '#f4c163',
    cardAccentSoft: 'rgba(244, 193, 99, 0.22)',
    cardBg: 'linear-gradient(155deg, rgba(28, 14, 15, 0.94), rgba(10, 24, 18, 0.96))',
    sealBg: 'linear-gradient(135deg, #c92a2a, #7d1111)'
  }
};

export const BLESSING_PRESETS = [
  {
    label: '浪漫治愈',
    to: '最珍贵的你',
    from: '一直惦记你的人',
    message: '愿这棵跨越星河点亮的粒子圣诞树，替我把 2026 冬日所有的温柔与好运都送到你身边。雪落成诗，星光满途，圣诞快乐，岁岁常安。'
  },
  {
    label: '极简高级',
    to: 'Dear Friend',
    from: 'With Warmth',
    message: 'May the golden starlight of this winter illuminate every dream ahead. Wishing you peace, wonder, and a luminous Merry Christmas 2026.'
  },
  {
    label: '闺蜜/好友',
    to: '宇宙最佳拍档',
    from: '你的圣诞老人',
    message: '叮咚！2026 限量版电子圣诞树已签收～愿你暴富、暴美、好运全开，热红酒微醺，雪夜有惊喜，新的一年继续一起闪闪发光！'
  },
  {
    label: '职场高情商',
    to: '敬爱的伙伴',
    from: '诚挚祝福',
    message: '感谢这一年的并肩同行与悉心关照。岁末钟声将至，祝您圣诞喜乐、万事顺遂，愿新的一年灵感常在、硕果盈枝、光芒万丈。'
  }
];
