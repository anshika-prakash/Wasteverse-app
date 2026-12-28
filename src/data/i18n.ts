import type { BinCategory, Language } from '../types/contracts';

interface TranslationPack {
  brand: string;
  heroTitle: string;
  heroAccent: string;
  heroSub: string;
  startPlaying: string;
  scanNow: string;
  quickSearch: string;
  homeMode: string;
  captainMode: string;
  nav: {
    home: string;
    play: string;
    search: string;
    scan: string;
    forest: string;
    journey: string;
    board: string;
    captain: string;
    dash: string;
    about: string;
    portal: string;
  };
  bins: Record<BinCategory, string>;
  titles: {
    play: string;
    search: string;
    scan: string;
    forest: string;
    journey: string;
    board: string;
    captain: string;
    dash: string;
    about: string;
    portal: string;
  };
  actions: {
    next: string;
    finish: string;
    playAgain: string;
    trickyOnly: string;
    allItems: string;
    reset: string;
  };
}

const DICT: Record<Language, TranslationPack> = {
  en: {
    brand: 'WasteVerse',
    heroTitle: 'Learn waste segregation by',
    heroAccent: 'playing',
    heroSub: 'Sort 100 real Indian waste items, scan with real on-device AI + Barcodes + Bin QRs, and grow your living eco-biome.',
    startPlaying: 'Start Playing',
    scanNow: 'Scan Bin / Item',
    quickSearch: 'Where does X go?',
    homeMode: 'Home Mode (Family)',
    captainMode: 'School Kiosk Mode',
    nav: {
      home: 'Home',
      play: 'Play',
      search: 'Search',
      scan: 'Scan',
      forest: 'Biome',
      journey: 'Journey',
      board: 'League',
      captain: 'Captain Desk',
      dash: 'Teacher',
      about: 'About',
      portal: 'Switch Role',
    },
    bins: { wet: 'Wet Waste', dry: 'Dry Waste', hazardous: 'Hazardous / Sanitary', ewaste: 'E-Waste' },
    titles: {
      play: 'Sort the Waste (SWM 2016 / PMC Pune)',
      search: 'Where Does It Go? (100 Indian Items)',
      scan: 'Working Waste Scanner (AI + Barcode + QR)',
      forest: 'My Living Eco-Biome',
      journey: 'The Waste Journey',
      board: 'School Eco-League',
      captain: 'Eco-Captain Verification Portal',
      dash: 'Teacher & Admin Portal',
      about: 'About WasteVerse',
      portal: 'Choose Your Portal (Demo Auth)',
    },
    actions: {
      next: 'Next Item →',
      finish: 'Finish Round',
      playAgain: 'Play Next Round',
      trickyOnly: 'Tricky Items Only',
      allItems: 'All Items',
      reset: 'Reset All Demo Data',
    },
  },
  mr: {
    brand: 'WasteVerse',
    heroTitle: 'खेळातून शिका',
    heroAccent: 'कचरा वर्गीकरण',
    heroSub: '१०० भारतीय कचरा वस्तू अचूक वेगळ्या करा, AI, बारकोड व QR स्कॅन करा आणि तुमचे जिवंत हरित बायोम घडवा.',
    startPlaying: 'खेळ सुरू करा',
    scanNow: 'स्कॅन करा',
    quickSearch: 'कोणता कचरा कुठे?',
    homeMode: 'घर मोड (कुटुंब)',
    captainMode: 'शाळा किओस्क मोड',
    nav: {
      home: 'मुख्य',
      play: 'खेळ',
      search: 'शोधा',
      scan: 'स्कॅन',
      forest: 'बायोम',
      journey: 'प्रवास',
      board: 'लीग',
      captain: 'कॅप्टन',
      dash: 'शिक्षक',
      about: 'माहिती',
      portal: 'भूमिका',
    },
    bins: { wet: 'ओला कचरा', dry: 'सुका कचरा', hazardous: 'घातक / सॅनिटरी', ewaste: 'ई-कचरा' },
    titles: {
      play: 'कचरा वर्गीकरण खेळ (SWM 2016 / PMC पुणे)',
      search: 'कोणता कचरा कुठे टाकावा? (१०० वस्तू)',
      scan: 'कचरा स्कॅनर (AI + बारकोड + QR)',
      forest: 'माझे जिवंत हरित बायोम',
      journey: 'कचऱ्याचा प्रवास',
      board: 'शाळा इको-लीग',
      captain: 'इको-कॅप्टन पडताळणी पोर्टल',
      dash: 'शिक्षक व अ‍ॅडमिन पोर्टल',
      about: 'WasteVerse विषयी',
      portal: 'तुमचे पोर्टल निवडा',
    },
    actions: {
      next: 'पुढील वस्तू →',
      finish: 'फेरी पूर्ण करा',
      playAgain: 'पुन्हा खेळा',
      trickyOnly: 'फक्त अवघड वस्तू',
      allItems: 'सर्व वस्तू',
      reset: 'डेमो रीसेट',
    },
  },
  hi: {
    brand: 'WasteVerse',
    heroTitle: 'खेल-खेल में सीखें',
    heroAccent: 'कचरा पृथक्करण',
    heroSub: '100 भारतीय कचरा वस्तुएँ सही डिब्बे में डालें, AI, बारकोड व QR स्कैन करें और अपना जीवंत इको-बायोम बनाएं।',
    startPlaying: 'खेल शुरू करें',
    scanNow: 'स्कैन करें',
    quickSearch: 'कौन सा कचरा कहाँ?',
    homeMode: 'होम मोड (परिवार)',
    captainMode: 'स्कूल कियोस्क मोड',
    nav: {
      home: 'होम',
      play: 'खेल',
      search: 'खोजें',
      scan: 'स्कैन',
      forest: 'बायोम',
      journey: 'सफर',
      board: 'लीग',
      captain: 'कैप्टन',
      dash: 'शिक्षक',
      about: 'परिचय',
      portal: 'भूमिका',
    },
    bins: { wet: 'गीला कचरा', dry: 'सूखा कचरा', hazardous: 'खतरनाक / सैनिटरी', ewaste: 'ई-कचरा' },
    titles: {
      play: 'कचरा अलग करें खेल (SWM 2016 / PMC पुणे)',
      search: 'कौन सा कचरा कहाँ डालें? (100 वस्तुएँ)',
      scan: 'कचरा स्कैनर (AI + बारकोड + QR)',
      forest: 'मेरा जीवंत इको-बायोम',
      journey: 'कचरे का सफर',
      board: 'स्कूल इको-लीग',
      captain: 'इको-कैप्टन सत्यापन पोर्टल',
      dash: 'शिक्षक व एडमिन पोर्टल',
      about: 'WasteVerse के बारे में',
      portal: 'अपना पोर्टल चुनें',
    },
    actions: {
      next: 'अगली वस्तु →',
      finish: 'राउंड समाप्त',
      playAgain: 'फिर खेलें',
      trickyOnly: 'केवल कठिन वस्तुएँ',
      allItems: 'सभी वस्तुएँ',
      reset: 'डेमो रीसेट',
    },
  },
};

export function useT(lang: Language): TranslationPack {
  return DICT[lang];
}
