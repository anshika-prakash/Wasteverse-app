import type {
  BinCategory,
  BinRegistryItem,
  ClassStanding,
  ClassifyWasteRequest,
  ClassifyWasteResponse,
  DisposalRecord,
  UserProfile,
  VerifyDisposalRequest,
  VerifyDisposalResponse,
  WasteVerseAPI,
} from '../types/contracts';
import { parseBinQR } from './qrParser';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SEED_BINS: BinRegistryItem[] = [
  { binId: 'VIT-CANTEEN-WET-01', locationLabel: 'Canteen East', binType: 'wet', qrPayload: 'WV1:VIT-CANTEEN-WET-01:0:demo9a1b', active: true },
  { binId: 'VIT-CANTEEN-DRY-01', locationLabel: 'Canteen East', binType: 'dry', qrPayload: 'WV1:VIT-CANTEEN-DRY-01:0:demo7c4d', active: true },
  { binId: 'VIT-MED-HAZ-01', locationLabel: 'Infirmary / Washroom', binType: 'hazardous', qrPayload: 'WV1:VIT-MED-HAZ-01:0:demo2e5f', active: true },
  { binId: 'VIT-LAB-EW-01', locationLabel: 'CS Block Lobby', binType: 'ewaste', qrPayload: 'WV1:VIT-LAB-EW-01:0:demo6g8h', active: true },
];

const SEED_STANDINGS: ClassStanding[] = [
  { classId: '7B', className: 'Class 7B (Eco Leaders)', totalPoints: 1240, verifiedCount: 54, contaminationRate: 6 },
  { classId: '6A', className: 'Class 6A', totalPoints: 1105, verifiedCount: 47, contaminationRate: 11 },
  { classId: '8C', className: 'Your Class (8C)', totalPoints: 890, verifiedCount: 38, contaminationRate: 14 },
  { classId: '8A', className: 'Class 8A', totalPoints: 790, verifiedCount: 31, contaminationRate: 19 },
  { classId: '5B', className: 'Class 5B', totalPoints: 655, verifiedCount: 28, contaminationRate: 24 },
];

const MOCK_SCENARIOS: Record<string, Omit<ClassifyWasteResponse, 'source' | 'imageHash'>> = {
  wet: { itemName: 'Banana peel', category: 'wet', confidence: 0.94, isWasteItem: true, isScreenOrPhotoSpoof: false, reason: 'Organic fruit peel decomposes into compost.', prepTip: 'Drop loose into Green Wet bin.' },
  dry: { itemName: 'PET plastic bottle', category: 'dry', confidence: 0.91, isWasteItem: true, isScreenOrPhotoSpoof: false, reason: 'Clear recyclable plastic bottle.', prepTip: 'Empty, rinse, crush, keep cap on.' },
  hazardous: { itemName: 'Used bandage', category: 'hazardous', confidence: 0.86, isWasteItem: true, isScreenOrPhotoSpoof: false, reason: 'Sanitary/biomedical waste risks infection.', prepTip: 'Wrap tightly in paper for the Red bin.' },
  ewaste: { itemName: 'AA Battery', category: 'ewaste', confidence: 0.89, isWasteItem: true, isScreenOrPhotoSpoof: false, reason: 'Contains heavy metals & fire risk.', prepTip: 'Tape ends and drop in E-Waste box.' },
  unsure: { itemName: 'Unidentified wrapper', category: 'dry', confidence: 0.42, isWasteItem: true, isScreenOrPhotoSpoof: false, reason: 'Glare/crumpling hides material type.', prepTip: 'Low confidence! Confirm manually or ask Eco-Captain.' },
  spoof: { itemName: 'Photo of screen', category: 'dry', confidence: 0.95, isWasteItem: false, isScreenOrPhotoSpoof: true, reason: 'Moire pattern detected — looks like a photo of a phone/laptop screen.', prepTip: 'Photograph the real item in your hand.' },
};

const lastBinScanMs = new Map<string, number>();
const seenImageHashes = new Set<string>();
let dailyScanCount = 0;

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

let disposals: DisposalRecord[] = [
  { id: 'disp-s1', binId: 'VIT-CANTEEN-DRY-01', binType: 'dry', locationLabel: 'Canteen East', itemName: 'Rinsed Tetra Pak', itemCategory: 'dry', scanMethod: 'qr+barcode', confidence: 1, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(0) },
  { id: 'disp-s2', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Canteen East', itemName: 'Unidentified wrapper', itemCategory: 'dry', scanMethod: 'qr+ai', confidence: 0.44, status: 'flagged', pointsAwarded: 0, coinsAwarded: 0, createdAt: daysAgo(0) },
  { id: 'disp-s3', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Canteen East', itemName: 'Banana peel', itemCategory: 'wet', scanMethod: 'qr+ai', confidence: 0.95, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(1) },
  { id: 'disp-s4', binId: 'VIT-CANTEEN-DRY-01', binType: 'dry', locationLabel: 'Canteen East', itemName: 'PET water bottle', itemCategory: 'dry', scanMethod: 'qr+barcode', confidence: 0.98, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(1) },
  { id: 'disp-s5', binId: 'VIT-LAB-EW-01', binType: 'ewaste', locationLabel: 'CS Block Lobby', itemName: 'Dead AA battery', itemCategory: 'ewaste', scanMethod: 'qr+ai', confidence: 0.91, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(2) },
  { id: 'disp-s6', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Canteen East', itemName: 'Oily samosa paper', itemCategory: 'wet', scanMethod: 'qr+ai', confidence: 0.78, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(3) },
  { id: 'disp-s7', binId: 'VIT-MED-HAZ-01', binType: 'hazardous', locationLabel: 'Infirmary / Washroom', itemName: 'Used bandage', itemCategory: 'hazardous', scanMethod: 'captain_audit', confidence: 1, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(4) },
  { id: 'disp-s8', binId: 'VIT-CANTEEN-DRY-01', binType: 'dry', locationLabel: 'Canteen East', itemName: 'Maggi wrapper (MLP)', itemCategory: 'dry', scanMethod: 'qr+barcode', confidence: 0.88, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(5) },
  { id: 'disp-s9', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Canteen East', itemName: 'Apple core', itemCategory: 'wet', scanMethod: 'qr+ai', confidence: 0.93, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(6) },
];

async function simpleHash(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input.slice(0, 5000));
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const mockApi: WasteVerseAPI = {
  mode: 'mock',

  async getProfile(): Promise<UserProfile> {
    await delay(150);
    return {
      uid: 'demo-user-01',
      displayName: 'Waste Warrior',
      role: 'student',
      classId: '8C',
      className: 'Class 8C',
      schoolName: 'VIT Pune Pilot',
      xp: 30,
      coins: 55,
      streak: 1,
      streakFreezes: 1,
      lastActiveDate: null,
      trees: 2,
      riverLevel: 0,
      solarPanels: 0,
      compostPit: false,
      windmill: false,
      verifiedCount: 1,
    };
  },

  async listBins() {
    await delay(120);
    return SEED_BINS;
  },

  async getLeaderboard() {
    await delay(150);
    return SEED_STANDINGS;
  },

  async listDisposals() {
    await delay(120);
    return [...disposals];
  },

  async classifyWaste(req: ClassifyWasteRequest): Promise<ClassifyWasteResponse> {
    await delay(750);
    const scenario = MOCK_SCENARIOS[req.hintCategory ?? 'dry'] ?? MOCK_SCENARIOS.dry;
    const hash = await simpleHash(req.imageBase64 || String(Date.now()));
    return { ...scenario, source: 'mock_demo', imageHash: hash };
  },

  async verifyDisposal(req: VerifyDisposalRequest): Promise<VerifyDisposalResponse> {
    await delay(450);
    const parsed = parseBinQR(req.qrRaw);
    if (!parsed.validFormat) {
      return { ok: false, errorCode: 'INVALID_QR', message: 'Not a valid WasteVerse bin QR (expected WV1:BIN_ID:EXP:SIG).' };
    }
    if (parsed.expired) {
      return { ok: false, errorCode: 'QR_EXPIRED', message: 'This rotating QR code expired. Re-scan the live screen.' };
    }
    const bin = SEED_BINS.find((b) => b.binId === parsed.binId);
    if (!bin) {
      return { ok: false, errorCode: 'INVALID_QR', message: `Bin "${parsed.binId}" is not registered.` };
    }
    if (dailyScanCount >= 5) {
      return { ok: false, errorCode: 'DAILY_CAP_REACHED', message: 'Daily rewarded scan cap reached (5/day). Great job — keep segregating!' };
    }
    const last = lastBinScanMs.get(bin.binId) ?? 0;
    if (Date.now() - last < 20_000) {
      return { ok: false, errorCode: 'COOLDOWN_ACTIVE', message: 'Cooldown active on this bin (20s in demo / 15m in production).' };
    }
    if (req.imageHash && seenImageHashes.has(req.imageHash)) {
      return { ok: false, errorCode: 'DUPLICATE_IMAGE', message: 'Duplicate photo detected. Capture a fresh waste item.' };
    }
    if (req.itemCategory !== bin.binType) {
      return {
        ok: false,
        errorCode: 'BIN_MISMATCH',
        message: `Wrong bin! ${req.itemName} is ${req.itemCategory.toUpperCase()}, but ${bin.binId} is a ${bin.binType.toUpperCase()} bin.`,
      };
    }

    lastBinScanMs.set(bin.binId, Date.now());
    if (req.imageHash) seenImageHashes.add(req.imageHash);
    dailyScanCount++;

    const lowConf = req.confidence !== undefined && req.confidence < 0.65;
    const rec: DisposalRecord = {
      id: `disp-${Date.now()}`,
      binId: bin.binId,
      binType: bin.binType,
      locationLabel: bin.locationLabel,
      itemName: req.itemName,
      itemCategory: req.itemCategory,
      scanMethod: req.scanMethod,
      confidence: req.confidence,
      status: lowConf ? 'flagged' : 'verified',
      pointsAwarded: lowConf ? 5 : 25,
      coinsAwarded: lowConf ? 2 : 8,
      createdAt: new Date().toISOString(),
    };
    disposals = [rec, ...disposals];

    return {
      ok: true,
      message: lowConf
        ? 'Logged for Eco-Captain spot-check! +5 XP, +2 EcoCoins.'
        : `Verified match on ${bin.locationLabel}! +25 XP, +8 EcoCoins.`,
      record: rec,
    };
  },

  async reviewFlaggedDisposal(id: string, decision: 'verified' | 'rejected') {
    await delay(250);
    const idx = disposals.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error('Disposal not found');
    const updated: DisposalRecord = {
      ...disposals[idx],
      status: decision,
      pointsAwarded: decision === 'verified' ? 25 : 0,
      coinsAwarded: decision === 'verified' ? 8 : 0,
    };
    disposals = disposals.map((d) => (d.id === id ? updated : d));
    return updated;
  },

  async submitClassificationFeedback(itemName: string, predicted: BinCategory, corrected: BinCategory) {
    console.info('[Mock Feedback Logged]', { itemName, predicted, corrected });
    await delay(150);
  },
};
