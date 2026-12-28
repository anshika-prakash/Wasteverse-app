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

const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Backend teammate: attach Authorization Bearer token here when Auth is wired
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const httpApi: WasteVerseAPI = {
  mode: 'http',
  getProfile: () => request<UserProfile>('/profile'),
  listBins: () => request<BinRegistryItem[]>('/bins'),
  createBin: (req: CreateBinRequest) =>
    request<BinRegistryItem>('/bins', { method: 'POST', body: JSON.stringify(req) }),
  toggleBinActive: (binId: string) =>
    request<BinRegistryItem>(`/bins/${binId}/toggle`, { method: 'PATCH' }),
  rotateBinQR: (binId: string) =>
    request<BinRegistryItem>(`/bins/${binId}/rotate-qr`, { method: 'POST' }),
  getLeaderboard: () => request<ClassStanding[]>('/leaderboard'),
  listDisposals: () => request<DisposalRecord[]>('/disposals'),
  listAudits: () => request<ContaminationAudit[]>('/audits'),
  submitAudit: (audit) =>
    request<ContaminationAudit>('/audits', { method: 'POST', body: JSON.stringify(audit) }),
  classifyWaste: (req: ClassifyWasteRequest) =>
    request<ClassifyWasteResponse>('/classify-waste', { method: 'POST', body: JSON.stringify(req) }),
  verifyDisposal: (req: VerifyDisposalRequest) =>
    request<VerifyDisposalResponse>('/disposals/verify', { method: 'POST', body: JSON.stringify(req) }),
  logCaptainDisposal: (params) =>
    request<VerifyDisposalResponse>('/captain/disposals', { method: 'POST', body: JSON.stringify(params) }),
  reviewFlaggedDisposal: (id: string, decision: 'verified' | 'rejected', reviewer?: string) =>
    request<DisposalRecord>(`/disposals/${id}/review`, { method: 'PATCH', body: JSON.stringify({ decision, reviewer }) }),
  submitClassificationFeedback: (itemName: string, predicted: BinCategory, corrected: BinCategory) =>
    request<void>('/feedback', { method: 'POST', body: JSON.stringify({ itemName, predicted, corrected }) }),
};
