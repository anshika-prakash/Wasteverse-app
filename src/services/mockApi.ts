import type {
  BinCategory,
  BinRegistryItem,
  ClassStanding,
  ClassifyWasteRequest,
  ClassifyWasteResponse,
  ContaminationAudit,
  CreateBinRequest,
  DisposalRecord,
  UserProfile,
  VerifyDisposalRequest,
  VerifyDisposalResponse,
  WasteVerseAPI,
} from '../types/contracts';
import { parseBinQR } from './qrParser';

const DB_KEY = 'wasteverse-local-db-v3';

interface LocalDbState {
  bins: BinRegistryItem[];
  standings: ClassStanding[];
  disposals: DisposalRecord[];
  audits: ContaminationAudit[];
  lastBinScanMs: Record<string, number>;
  seenImageHashes: string[];
  dailyCountDate: string;
  dailyScanCount: number;
  feedbackLog: { itemName: string; predicted: BinCategory; corrected: BinCategory; at: string }[];
}

function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

function randomSig(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 8);
}

function makeSeedDb(): LocalDbState {
  return {
    bins: [
      { binId: 'VIT-CANTEEN-WET-01', locationLabel: 'Campus Canteen East', binType: 'wet', scope: 'campus', qrPayload: 'WV1:VIT-CANTEEN-WET-01:0:c9a1b2f1', active: true, rotationVersion: 1 },
      { binId: 'VIT-CANTEEN-DRY-01', locationLabel: 'Campus Canteen East', binType: 'dry', scope: 'campus', qrPayload: 'WV1:VIT-CANTEEN-DRY-01:0:c7c4d3e2', active: true, rotationVersion: 1 },
      { binId: 'VIT-MED-HAZ-01', locationLabel: 'Infirmary / Washroom', binType: 'hazardous', scope: 'campus', qrPayload: 'WV1:VIT-MED-HAZ-01:0:c2e5f4a3', active: true, rotationVersion: 1 },
      { binId: 'VIT-LAB-EW-01', locationLabel: 'CS Block Lobby', binType: 'ewaste', scope: 'campus', qrPayload: 'WV1:VIT-LAB-EW-01:0:c6g8h5b4', active: true, rotationVersion: 1 },
      { binId: 'HOME-KITCHEN-WET-01', locationLabel: 'Home Kitchen', binType: 'wet', scope: 'home', qrPayload: 'WV1:HOME-KITCHEN-WET-01:0:h1a2b3c4', active: true, rotationVersion: 1 },
      { binId: 'HOME-DRY-01', locationLabel: 'Home Utility / Balcony', binType: 'dry', scope: 'home', qrPayload: 'WV1:HOME-DRY-01:0:h2b3c4d5', active: true, rotationVersion: 1 },
      { binId: 'HOME-HAZ-01', locationLabel: 'Home Bathroom / Med Box', binType: 'hazardous', scope: 'home', qrPayload: 'WV1:HOME-HAZ-01:0:h3c4d5e6', active: true, rotationVersion: 1 },
      { binId: 'HOME-EW-01', locationLabel: 'Home Study Drawer', binType: 'ewaste', scope: 'home', qrPayload: 'WV1:HOME-EW-01:0:h4d5e6f7', active: true, rotationVersion: 1 },
    ],
    standings: [
      { classId: '7B', className: 'Class 7B (Eco Leaders)', totalPoints: 1240, verifiedCount: 54, contaminationRate: 6 },
      { classId: '6A', className: 'Class 6A', totalPoints: 1105, verifiedCount: 47, contaminationRate: 11 },
      { classId: '8C', className: 'Class 8C', totalPoints: 890, verifiedCount: 38, contaminationRate: 14 },
      { classId: '8A', className: 'Class 8A', totalPoints: 790, verifiedCount: 31, contaminationRate: 19 },
      { classId: '5B', className: 'Class 5B', totalPoints: 655, verifiedCount: 28, contaminationRate: 24 },
    ],
    disposals: [
      { id: 'disp-s1', binId: 'VIT-CANTEEN-DRY-01', binType: 'dry', locationLabel: 'Campus Canteen East', classId: '8C', className: 'Class 8C', itemName: 'Rinsed Tetra Pak', itemCategory: 'dry', scanMethod: 'qr+barcode', confidence: 1, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(0) },
      { id: 'disp-s2', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Campus Canteen East', classId: '8C', className: 'Class 8C', itemName: 'Unidentified wrapper', itemCategory: 'dry', scanMethod: 'qr+ai', confidence: 0.44, status: 'flagged', pointsAwarded: 0, coinsAwarded: 0, createdAt: daysAgo(0) },
      { id: 'disp-s3', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Campus Canteen East', classId: '7B', className: 'Class 7B (Eco Leaders)', itemName: 'Banana peel', itemCategory: 'wet', scanMethod: 'qr+ai', confidence: 0.95, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(1) },
      { id: 'disp-s4', binId: 'VIT-CANTEEN-DRY-01', binType: 'dry', locationLabel: 'Campus Canteen East', classId: '6A', className: 'Class 6A', itemName: 'PET water bottle', itemCategory: 'dry', scanMethod: 'qr+barcode', confidence: 0.98, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(1) },
      { id: 'disp-s5', binId: 'VIT-LAB-EW-01', binType: 'ewaste', locationLabel: 'CS Block Lobby', classId: '8A', className: 'Class 8A', itemName: 'Dead AA battery', itemCategory: 'ewaste', scanMethod: 'qr+ai', confidence: 0.91, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(2) },
      { id: 'disp-s6', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Campus Canteen East', classId: '5B', className: 'Class 5B', itemName: 'Oily samosa paper', itemCategory: 'wet', scanMethod: 'qr+ai', confidence: 0.78, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(3) },
      { id: 'disp-s7', binId: 'VIT-MED-HAZ-01', binType: 'hazardous', locationLabel: 'Infirmary / Washroom', classId: '7B', className: 'Class 7B (Eco Leaders)', itemName: 'Used bandage', itemCategory: 'hazardous', scanMethod: 'captain_audit', confidence: 1, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(4) },
      { id: 'disp-s8', binId: 'VIT-CANTEEN-DRY-01', binType: 'dry', locationLabel: 'Campus Canteen East', classId: '8C', className: 'Class 8C', itemName: 'Maggi wrapper (MLP)', itemCategory: 'dry', scanMethod: 'qr+barcode', confidence: 0.88, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(5) },
      { id: 'disp-s9', binId: 'VIT-CANTEEN-WET-01', binType: 'wet', locationLabel: 'Campus Canteen East', classId: '6A', className: 'Class 6A', itemName: 'Apple core', itemCategory: 'wet', scanMethod: 'qr+ai', confidence: 0.93, status: 'verified', pointsAwarded: 25, coinsAwarded: 8, createdAt: daysAgo(6) },
    ],
    audits: [
      {
        id: 'aud-seed-1',
        binId: 'VIT-CANTEEN-DRY-01',
        binType: 'dry',
        locationLabel: 'Campus Canteen East',
        classId: '8C',
        className: 'Class 8C',
        clean: false,
        wrongItemCount: 2,
        note: 'Found 2 wet tissues inside blue dry bin after lunch break.',
        auditorName: 'Eco-Captain Demo',
        createdAt: daysAgo(1),
      },
    ],
    lastBinScanMs: {},
    seenImageHashes: [],
    dailyCountDate: todayIST(),
    dailyScanCount: 0,
    feedbackLog: [],
  };
}

function loadDb(): LocalDbState {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const fresh = makeSeedDb();
      localStorage.setItem(DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as LocalDbState;
    if (parsed.dailyCountDate !== todayIST()) {
      parsed.dailyCountDate = todayIST();
      parsed.dailyScanCount = 0;
    }
    return parsed;
  } catch {
    return makeSeedDb();
  }
}

function saveDb(db: LocalDbState) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

export function resetLocalMockDb() {
  const fresh = makeSeedDb();
  saveDb(fresh);
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const mockApi: WasteVerseAPI = {
  mode: 'mock',

  async getProfile(): Promise<UserProfile> {
    await delay(80);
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
    await delay(60);
    return loadDb().bins;
  },

  async createBin(req: CreateBinRequest) {
    await delay(120);
    const db = loadDb();
    const cleanId = req.binId.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '-');
    if (!cleanId) throw new Error('Bin ID is required.');
    if (db.bins.some((b) => b.binId === cleanId)) {
      throw new Error(`Bin "${cleanId}" already exists.`);
    }
    const sig = randomSig(`${cleanId}-${Date.now()}`);
    const newBin: BinRegistryItem = {
      binId: cleanId,
      locationLabel: req.locationLabel.trim() || 'Campus Station',
      binType: req.binType,
      scope: req.scope,
      qrPayload: `WV1:${cleanId}:0:${sig}`,
      active: true,
      rotationVersion: 1,
    };
    db.bins = [newBin, ...db.bins];
    saveDb(db);
    return newBin;
  },

  async toggleBinActive(binId: string) {
    await delay(80);
    const db = loadDb();
    const idx = db.bins.findIndex((b) => b.binId === binId);
    if (idx === -1) throw new Error('Bin not found.');
    db.bins[idx] = { ...db.bins[idx], active: !db.bins[idx].active };
    saveDb(db);
    return db.bins[idx];
  },

  async rotateBinQR(binId: string) {
    await delay(80);
    const db = loadDb();
    const idx = db.bins.findIndex((b) => b.binId === binId);
    if (idx === -1) throw new Error('Bin not found.');
    const nextVer = (db.bins[idx].rotationVersion ?? 1) + 1;
    const sig = randomSig(`${binId}-v${nextVer}-${Date.now()}`);
    db.bins[idx] = {
      ...db.bins[idx],
      rotationVersion: nextVer,
      qrPayload: `WV1:${binId}:0:${sig}`,
    };
    saveDb(db);
    return db.bins[idx];
  },

  async getLeaderboard() {
    await delay(60);
    return loadDb().standings;
  },

  async listDisposals() {
    await delay(60);
    return loadDb().disposals;
  },

  async listAudits() {
    await delay(60);
    return loadDb().audits;
  },

  async submitAudit(audit) {
    await delay(140);
    const db = loadDb();
    const rec: ContaminationAudit = {
      ...audit,
      id: `aud-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    db.audits = [rec, ...db.audits];

    // Really update that class's contamination rate & points!
    const sIdx = db.standings.findIndex((s) => s.classId === rec.classId);
    if (sIdx !== -1) {
      const current = db.standings[sIdx];
      const delta = rec.clean ? -2 : Math.min(8, Math.max(2, rec.wrongItemCount * 2));
      db.standings[sIdx] = {
        ...current,
        contaminationRate: Math.max(0, Math.min(100, current.contaminationRate + delta)),
        totalPoints: current.totalPoints + (rec.clean ? 15 : 0),
      };
    }

    saveDb(db);
    return rec;
  },

  async classifyWaste(req: ClassifyWasteRequest): Promise<ClassifyWasteResponse> {
    // Fallback if TF.js fails (e.g. offline without model cache)
    await delay(300);
    return {
      itemName: 'Unclassified Item (offline fallback)',
      category: 'dry',
      confidence: 0.35,
      isWasteItem: false,
      isScreenOrPhotoSpoof: false,
      reason: 'Could not reach on-device ML model weights. Pick the item manually from our 100-item catalog.',
      prepTip: 'When unsure, search the item name or ask your Eco-Captain.',
      source: 'mock_demo',
      imageHash: randomSig(req.imageBase64.slice(0, 200)),
    };
  },

  async verifyDisposal(req: VerifyDisposalRequest): Promise<VerifyDisposalResponse> {
    await delay(260);
    const db = loadDb();
    const parsed = parseBinQR(req.qrRaw);
    if (!parsed.validFormat) {
      return { ok: false, errorCode: 'INVALID_QR', message: 'Not a valid WasteVerse bin QR (expected WV1:BIN_ID:EXP:SIG).' };
    }
    if (parsed.expired) {
      return { ok: false, errorCode: 'QR_EXPIRED', message: 'This rotating QR code expired. Re-scan the latest poster/kiosk QR.' };
    }
    const bin = db.bins.find((b) => b.binId === parsed.binId);
    if (!bin) {
      return { ok: false, errorCode: 'INVALID_QR', message: `Bin "${parsed.binId}" is not registered.` };
    }
    if (!bin.active) {
      return { ok: false, errorCode: 'BIN_INACTIVE', message: `Bin "${bin.binId}" is currently marked inactive by the teacher/admin.` };
    }
    if (bin.qrPayload !== req.qrRaw.trim()) {
      return { ok: false, errorCode: 'INVALID_QR', message: `QR signature mismatch! This looks like an outdated or copied QR for ${bin.binId}. Re-print from Teacher Portal.` };
    }
    if (db.dailyScanCount >= 5) {
      return { ok: false, errorCode: 'DAILY_CAP_REACHED', message: 'Daily rewarded scan cap reached (5/day). Great job — keep segregating!' };
    }
    const last = db.lastBinScanMs[bin.binId] ?? 0;
    if (Date.now() - last < 15_000) {
      return { ok: false, errorCode: 'COOLDOWN_ACTIVE', message: 'Cooldown active on this bin (15s in local demo / 15m in production).' };
    }
    if (req.imageHash && db.seenImageHashes.includes(req.imageHash)) {
      return { ok: false, errorCode: 'DUPLICATE_IMAGE', message: 'Duplicate photo detected! Capture a fresh waste item.' };
    }
    if (req.itemCategory !== bin.binType) {
      return {
        ok: false,
        errorCode: 'BIN_MISMATCH',
        message: `Wrong bin! ${req.itemName} is ${req.itemCategory.toUpperCase()}, but ${bin.binId} is a ${bin.binType.toUpperCase()} bin.`,
      };
    }

    db.lastBinScanMs[bin.binId] = Date.now();
    if (req.imageHash) db.seenImageHashes = [req.imageHash, ...db.seenImageHashes].slice(0, 50);
    db.dailyScanCount += 1;

    const lowConf = req.confidence !== undefined && req.confidence < 0.6;
    const classId = req.classId ?? '8C';
    const className = req.className ?? 'Class 8C';

    const rec: DisposalRecord = {
      id: `disp-${Date.now()}`,
      binId: bin.binId,
      binType: bin.binType,
      locationLabel: bin.locationLabel,
      classId,
      className,
      itemName: req.itemName,
      itemCategory: req.itemCategory,
      scanMethod: req.scanMethod,
      confidence: req.confidence,
      status: lowConf ? 'flagged' : 'verified',
      pointsAwarded: lowConf ? 5 : 25,
      coinsAwarded: lowConf ? 2 : 8,
      createdAt: new Date().toISOString(),
    };
    db.disposals = [rec, ...db.disposals];

    if (!lowConf) {
      const sIdx = db.standings.findIndex((s) => s.classId === classId);
      if (sIdx !== -1) {
        db.standings[sIdx] = {
          ...db.standings[sIdx],
          totalPoints: db.standings[sIdx].totalPoints + rec.pointsAwarded,
          verifiedCount: db.standings[sIdx].verifiedCount + 1,
        };
      }
    }

    saveDb(db);

    return {
      ok: true,
      message: lowConf
        ? 'Low confidence — logged for Eco-Captain/Teacher spot-check! +5 XP, +2 EcoCoins.'
        : `Verified match on ${bin.locationLabel}! +25 XP, +8 EcoCoins (added to ${className}).`,
      record: rec,
    };
  },

  async logCaptainDisposal({ binId, classId, className, itemName, itemCategory, captainName }) {
    await delay(180);
    const db = loadDb();
    const bin = db.bins.find((b) => b.binId === binId);
    if (!bin) {
      return { ok: false, errorCode: 'INVALID_QR', message: 'Selected bin not found.' };
    }
    if (!bin.active) {
      return { ok: false, errorCode: 'BIN_INACTIVE', message: 'Selected bin is inactive.' };
    }
    if (itemCategory !== bin.binType) {
      return {
        ok: false,
        errorCode: 'BIN_MISMATCH',
        message: `Mismatch: ${itemName} belongs in ${itemCategory.toUpperCase()}, not ${bin.binType.toUpperCase()}.`,
      };
    }

    const rec: DisposalRecord = {
      id: `disp-cap-${Date.now()}`,
      binId: bin.binId,
      binType: bin.binType,
      locationLabel: bin.locationLabel,
      classId,
      className,
      itemName,
      itemCategory,
      scanMethod: 'captain_audit',
      confidence: 1,
      status: 'verified',
      pointsAwarded: 20,
      coinsAwarded: 6,
      reviewedBy: captainName,
      createdAt: new Date().toISOString(),
    };
    db.disposals = [rec, ...db.disposals];

    const sIdx = db.standings.findIndex((s) => s.classId === classId);
    if (sIdx !== -1) {
      db.standings[sIdx] = {
        ...db.standings[sIdx],
        totalPoints: db.standings[sIdx].totalPoints + 20,
        verifiedCount: db.standings[sIdx].verifiedCount + 1,
      };
    }

    saveDb(db);
    return {
      ok: true,
      message: `Captain verified: ${itemName} logged for ${className} (+20 class pts).`,
      record: rec,
    };
  },

  async reviewFlaggedDisposal(id: string, decision: 'verified' | 'rejected', reviewer = 'Teacher') {
    await delay(140);
    const db = loadDb();
    const idx = db.disposals.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error('Disposal not found');
    const prev = db.disposals[idx];
    const updated: DisposalRecord = {
      ...prev,
      status: decision,
      pointsAwarded: decision === 'verified' ? 25 : 0,
      coinsAwarded: decision === 'verified' ? 8 : 0,
      reviewedBy: reviewer,
    };
    db.disposals[idx] = updated;

    // Update class standings if approved
    if (decision === 'verified' && prev.status === 'flagged' && prev.classId) {
      const sIdx = db.standings.findIndex((s) => s.classId === prev.classId);
      if (sIdx !== -1) {
        db.standings[sIdx] = {
          ...db.standings[sIdx],
          totalPoints: db.standings[sIdx].totalPoints + 25,
          verifiedCount: db.standings[sIdx].verifiedCount + 1,
        };
      }
    }

    saveDb(db);
    return updated;
  },

  async submitClassificationFeedback(itemName: string, predicted: BinCategory, corrected: BinCategory) {
    await delay(100);
    const db = loadDb();
    db.feedbackLog = [{ itemName, predicted, corrected, at: new Date().toISOString() }, ...db.feedbackLog].slice(0, 100);
    saveDb(db);
  },
};
