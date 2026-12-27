import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  DisposalRecord,
  Language,
  PendingQueueItem,
  UserProfile,
  UserRole,
  VerifyDisposalRequest,
} from '../types/contracts';

function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function daysBetween(isoA: string, isoB: string): number {
  const a = new Date(`${isoA}T00:00:00Z`).getTime();
  const b = new Date(`${isoB}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

interface AppState {
  profile: UserProfile;
  language: Language;
  missedItemIds: string[];
  quizRoundsDone: number;
  quizPerfectCount: number;
  disposals: DisposalRecord[];
  offlineQueue: PendingQueueItem[];
  setLanguage: (l: Language) => void;
  setDemoRole: (r: UserRole) => void;
  setDisposals: (rows: DisposalRecord[]) => void;
  addDisposal: (rec: DisposalRecord) => void;
  reward: (xp: number, coins: number, countAsActiveDay?: boolean) => void;
  markItemResult: (itemId: string, correct: boolean) => void;
  finishQuizRound: (score: number, total: number) => void;
  spendForBiome: (item: 'tree' | 'river' | 'solar' | 'compost') => boolean;
  enqueueOffline: (payload: VerifyDisposalRequest) => void;
  clearQueueItem: (localId: string) => void;
  resetDemo: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  uid: 'demo-user-01',
  displayName: 'Waste Warrior',
  role: 'student',
  classId: '8C',
  className: 'Class 8C',
  schoolName: 'VIT Pune Pilot',
  xp: 30,
  coins: 50,
  streak: 1,
  streakFreezes: 1,
  lastActiveDate: null,
  trees: 1,
  riverLevel: 0,
  solarPanels: 0,
  compostPit: false,
  verifiedCount: 1,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: DEFAULT_PROFILE,
      language: 'en',
      missedItemIds: [],
      quizRoundsDone: 0,
      quizPerfectCount: 0,
      disposals: [],
      offlineQueue: [],

      setLanguage: (language) => set({ language }),
      setDemoRole: (role) => set((s) => ({ profile: { ...s.profile, role } })),
      setDisposals: (disposals) => set({ disposals }),

      addDisposal: (rec) =>
        set((s) => {
          const isVerified = rec.status === 'verified';
          return {
            disposals: [rec, ...s.disposals],
            profile: {
              ...s.profile,
              verifiedCount: s.profile.verifiedCount + (isVerified ? 1 : 0),
            },
          };
        }),

      reward: (xp, coins, countAsActiveDay = false) =>
        set((s) => {
          let { streak, streakFreezes, lastActiveDate } = s.profile;
          if (countAsActiveDay) {
            const today = todayIST();
            if (!lastActiveDate) {
              streak = 1;
              lastActiveDate = today;
            } else {
              const gap = daysBetween(lastActiveDate, today);
              if (gap === 1) {
                streak += 1;
                lastActiveDate = today;
              } else if (gap === 2 && streakFreezes > 0) {
                streakFreezes -= 1;
                streak += 1;
                lastActiveDate = today;
              } else if (gap > 1) {
                streak = 1;
                lastActiveDate = today;
              }
            }
          }
          return {
            profile: {
              ...s.profile,
              xp: s.profile.xp + xp,
              coins: s.profile.coins + coins,
              streak,
              streakFreezes,
              lastActiveDate,
            },
          };
        }),

      markItemResult: (itemId, correct) =>
        set((s) => ({
          missedItemIds: correct
            ? s.missedItemIds.filter((id) => id !== itemId)
            : Array.from(new Set([...s.missedItemIds, itemId])),
        })),

      finishQuizRound: (score, total) =>
        set((s) => ({
          quizRoundsDone: s.quizRoundsDone + 1,
          quizPerfectCount: s.quizPerfectCount + (score === total ? 1 : 0),
        })),

      spendForBiome: (item) => {
        const p = get().profile;
        if (item === 'tree' && p.coins >= 10 && p.trees < 18) {
          set({ profile: { ...p, coins: p.coins - 10, trees: p.trees + 1 } });
          return true;
        }
        if (item === 'river' && p.coins >= 25 && p.riverLevel < 3) {
          set({ profile: { ...p, coins: p.coins - 25, riverLevel: p.riverLevel + 1 } });
          return true;
        }
        if (item === 'solar' && p.coins >= 30 && p.solarPanels < 4) {
          set({ profile: { ...p, coins: p.coins - 30, solarPanels: p.solarPanels + 1 } });
          return true;
        }
        if (item === 'compost' && p.coins >= 40 && !p.compostPit) {
          set({ profile: { ...p, coins: p.coins - 40, compostPit: true } });
          return true;
        }
        return false;
      },

      enqueueOffline: (payload) =>
        set((s) => ({
          offlineQueue: [
            { localId: `q-${Date.now()}`, payload, queuedAt: new Date().toISOString() },
            ...s.offlineQueue,
          ],
        })),

      clearQueueItem: (localId) =>
        set((s) => ({ offlineQueue: s.offlineQueue.filter((q) => q.localId !== localId) })),

      resetDemo: () =>
        set({
          profile: DEFAULT_PROFILE,
          missedItemIds: [],
          quizRoundsDone: 0,
          quizPerfectCount: 0,
          offlineQueue: [],
        }),
    }),
    { name: 'wasteverse-v2-storage' },
  ),
);