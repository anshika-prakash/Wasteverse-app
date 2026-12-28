export type Language = 'en' | 'mr' | 'hi';

export type UserRole = 'student' | 'captain' | 'teacher' | 'admin';

export type UsageMode = 'home' | 'kiosk';

export type BinScope = 'home' | 'campus';

export type ThemeMode = 'light' | 'dark';

export type BinCategory = 'wet' | 'dry' | 'hazardous' | 'ewaste';

export type CityProfile = 'PMC_PUNE' | 'SWACHH_2BIN';

export interface WasteItem {
  id: string;
  name: string;
  emoji: string;
  category: BinCategory;
  difficulty: 1 | 2 | 3;
  explanation: string;
  prepTip: string;
  tags: string[];
}

export interface BinRegistryItem {
  binId: string;
  locationLabel: string;
  binType: BinCategory;
  scope: BinScope;
  qrPayload: string;
  active: boolean;
  rotationVersion?: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  classId: string;
  className: string;
  schoolName: string;
  xp: number;
  coins: number;
  streak: number;
  streakFreezes: number;
  lastActiveDate: string | null;
  trees: number;
  riverLevel: number;
  solarPanels: number;
  compostPit: boolean;
  windmill: boolean;
  verifiedCount: number;
}

export interface DisposalRecord {
  id: string;
  binId: string;
  binType: BinCategory;
  locationLabel: string;
  classId?: string;
  className?: string;
  itemName: string;
  itemCategory: BinCategory;
  scanMethod: 'qr+ai' | 'qr+barcode' | 'qr_only' | 'captain_audit';
  confidence?: number;
  status: 'verified' | 'flagged' | 'rejected' | 'queued';
  pointsAwarded: number;
  coinsAwarded: number;
  reviewedBy?: string;
  createdAt: string;
}

export interface ContaminationAudit {
  id: string;
  binId: string;
  binType: BinCategory;
  locationLabel: string;
  classId: string;
  className: string;
  clean: boolean;
  wrongItemCount: number;
  note: string;
  auditorName: string;
  createdAt: string;
}

export interface ClassStanding {
  classId: string;
  className: string;
  totalPoints: number;
  verifiedCount: number;
  contaminationRate: number;
}

export interface ClassifyWasteRequest {
  imageBase64: string;
  cityProfile: CityProfile;
  hintCategory?: string;
}

export interface ClassifyWasteResponse {
  itemName: string;
  category: BinCategory;
  confidence: number;
  isWasteItem: boolean;
  isScreenOrPhotoSpoof: boolean;
  reason: string;
  prepTip: string;
  topPredictions?: { label: string; probability: number; mappedCategory: BinCategory | null }[];
  source: 'ai_backend' | 'on_device_tfjs' | 'mock_demo';
  imageHash: string;
}

export interface VerifyDisposalRequest {
  qrRaw: string;
  itemName: string;
  itemCategory: BinCategory;
  scanMethod: 'qr+ai' | 'qr+barcode' | 'qr_only';
  classId?: string;
  className?: string;
  confidence?: number;
  imageHash?: string;
}

export type VerifyErrorCode =
  | 'INVALID_QR'
  | 'QR_EXPIRED'
  | 'BIN_INACTIVE'
  | 'BIN_MISMATCH'
  | 'COOLDOWN_ACTIVE'
  | 'DAILY_CAP_REACHED'
  | 'DUPLICATE_IMAGE'
  | 'SPOOF_DETECTED';

export interface VerifyDisposalResponse {
  ok: boolean;
  errorCode?: VerifyErrorCode;
  message: string;
  record?: DisposalRecord;
  updatedTotals?: Pick<UserProfile, 'xp' | 'coins' | 'streak' | 'verifiedCount'>;
}

export interface PendingQueueItem {
  localId: string;
  payload: VerifyDisposalRequest;
  queuedAt: string;
}

export interface CreateBinRequest {
  binId: string;
  locationLabel: string;
  binType: BinCategory;
  scope: BinScope;
}

export interface WasteVerseAPI {
  mode: 'mock' | 'http';
  getProfile(): Promise<UserProfile>;
  listBins(): Promise<BinRegistryItem[]>;
  createBin(req: CreateBinRequest): Promise<BinRegistryItem>;
  toggleBinActive(binId: string): Promise<BinRegistryItem>;
  rotateBinQR(binId: string): Promise<BinRegistryItem>;
  getLeaderboard(): Promise<ClassStanding[]>;
  listDisposals(): Promise<DisposalRecord[]>;
  listAudits(): Promise<ContaminationAudit[]>;
  submitAudit(audit: Omit<ContaminationAudit, 'id' | 'createdAt'>): Promise<ContaminationAudit>;
  classifyWaste(req: ClassifyWasteRequest): Promise<ClassifyWasteResponse>;
  verifyDisposal(req: VerifyDisposalRequest): Promise<VerifyDisposalResponse>;
  logCaptainDisposal(params: {
    binId: string;
    classId: string;
    className: string;
    itemName: string;
    itemCategory: BinCategory;
    captainName: string;
  }): Promise<VerifyDisposalResponse>;
  reviewFlaggedDisposal(id: string, decision: 'verified' | 'rejected', reviewer?: string): Promise<DisposalRecord>;
  submitClassificationFeedback(itemName: string, predicted: BinCategory, corrected: BinCategory): Promise<void>;
}
