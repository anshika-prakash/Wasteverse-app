import type { Language } from '../types/contracts';

const DICT = {
  en: {
    brand: 'WasteVerse',
    heroTitle: 'Learn waste segregation by',
    heroAccent: 'playing',
    heroSub: 'Become a Waste Warrior. Sort Indian waste accurately, scan bins and product barcodes, and grow a cleaner eco-biome.',
    startPlaying: 'Start Playing',
    scanNow: 'Scan Bin / Item',
    nav: { home: 'Home', play: 'Play', scan: 'Scan', forest: 'Biome', journey: 'Journey', board: 'League', dash: 'Teacher', about: 'About' },
  },
  mr: {
    brand: 'WasteVerse',
    heroTitle: 'खेळातून शिका',
    heroAccent: 'कचरा वर्गीकरण',
    heroSub: 'ओला, सुका, घातक आणि ई-कचरा योग्य डब्यात टाका, QR व बारकोड स्कॅन करा आणि तुमचे हरित शहर घडवा.',
    startPlaying: 'खेळ सुरू करा',
    scanNow: 'स्कॅन करा',
    nav: { home: 'मुख्य', play: 'खेळ', scan: 'स्कॅन', forest: 'जंगल', journey: 'प्रवास', board: 'लीग', dash: 'शिक्षक', about: 'माहिती' },
  },
  hi: {
    brand: 'WasteVerse',
    heroTitle: 'खेल-खेल में सीखें',
    heroAccent: 'कचरा पृथक्करण',
    heroSub: 'गीला, सूखा, खतरनाक और ई-कचरा सही डिब्बे में डालें, QR व बारकोड स्कैन करें और अपना हरा शहर बनाएं।',
    startPlaying: 'खेल शुरू करें',
    scanNow: 'स्कैन करें',
    nav: { home: 'होम', play: 'खेल', scan: 'स्कैन', forest: 'बायोम', journey: 'सफर', board: 'लीग', dash: 'शिक्षक', about: 'परिचय' },
  },
} satisfies Record<Language, unknown>;

export function useT(lang: Language) {
  return DICT[lang];
}