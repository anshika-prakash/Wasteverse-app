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

const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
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
  getLeaderboard: () => request<ClassStanding[]>('/leaderboard'),
  listDisposals: () => request<DisposalRecord[]>('/disposals'),
  classifyWaste: (req: ClassifyWasteRequest) =>
    request<ClassifyWasteResponse>('/classify-waste', { method: 'POST', body: JSON.stringify(req) }),
  verifyDisposal: (req: VerifyDisposalRequest) =>
    request<VerifyDisposalResponse>('/disposals/verify', { method: 'POST', body: JSON.stringify(req) }),
  reviewFlaggedDisposal: (id: string, decision: 'verified' | 'rejected') =>
    request<DisposalRecord>(`/disposals/${id}/review`, { method: 'PATCH', body: JSON.stringify({ decision }) }),
  submitClassificationFeedback: (itemName: string, predicted: BinCategory, corrected: BinCategory) =>
    request<void>('/feedback', { method: 'POST', body: JSON.stringify({ itemName, predicted, corrected }) }),
};