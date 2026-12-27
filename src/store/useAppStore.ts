import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  DisposalRecord,
  Language,
  PendingQueueItem,
  ThemeMode,
  UsageMode,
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

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'ok' | 'info' | 'warn';
}

export type BiomeUpgradeKey = 'tree' | 'river' | 'solar' | 'compost' | 'windmill';

interface AppState {
  profile: UserProfile;
  language: Language;
  theme: ThemeMode;
  soundOn: boolean;
  usageMode: UsageMode;
  missedItemIds: string[];
  correctItemsCount: number;
  trickyCorrectCount: number;
  quizRoundsDone: number;
  quizPerfectCount: number;
  disposals: DisposalRecord[];
  offlineQueue: PendingQueueItem[];
  toasts: ToastMessage[];
  confettiTick: number;
  setLanguage: (l: Language) => void;
  toggleTheme: () => void;
  toggleSound: () => void;
  setUsageMode: (m: UsageMode) => void;
  setDemoRole: (r: UserRole) => void;
  setDisposals: (rows: DisposalRecord[]) => void;
  addDisposal: (rec: DisposalRecord) => void;
  reward: (xp: number, coins: number, countAsActiveDay?: boolean) => void;
  markItemResult: (itemId: string, correct: boolean, difficulty?: 1 | 2 | 3) => void;
  finishQuizRound: (score: number, total: number) => void;
  spendForBiome: (item: BiomeUpgradeKey) => boolean;
  enqueueOffline: (payload: VerifyDisposalRequest) => void;
  clearQueueItem: (localId: string) => void;
  pushToast: (text: string, kind?: 'ok' | 'info' | 'warn') => void;
  dismissToast: (id: number) => void;
  triggerConfetti: () => void;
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

let toastSeq = 1;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: DEFAULT_PROFILE,
      language: 'en',
      theme: 'light',
      soundOn: true,
      usageMode: 'home',
      missedItemIds: [],
      correctItemsCount: 0,
      trickyCorrectCount: 0,
      quizRoundsDone: 0,
      quizPerfectCount: 0,
      disposals: [],
      offlineQueue: [],
      toasts: [],
      confettiTick: 0,

      setLanguage: (language) => set({ language }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      setUsageMode: (usageMode) => {
        set({ usageMode });
        get().pushToast(
          usageMode === 'home'
            ? 'Switched to Home Mode (Parent + Child)'
            : 'Switched to Eco-Captain Mode (School Kiosk)',
          'info',
        );
      },
      setDemoRole: (role) => set((s) => ({ profile: { ...s.profile, role } })),
      setDisposals: (disposals) => set({ disposals }),

      addDisposal: (rec) =>
        set((s) => ({
          disposals: [rec, ...s.disposals],
          profile: {
            ...s.profile,
            verifiedCount: s.profile.verifiedCount + (rec.status === 'verified' ? 1 : 0),
          },
        })),

      reward: (xp, coins, countAsActiveDay = false) => {
        const beforeLvl = Math.floor(get().profile.xp / 100) + 1;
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
        });
        const afterLvl = Math.floor(get().profile.xp / 100) + 1;
        if (afterLvl > beforeLvl) {
          get().pushToast(`Level Up! You reached Level ${afterLvl}!`, 'ok');
          get().triggerConfetti();
        }
      },

      markItemResult: (itemId, correct, difficulty = 1) =>
        set((s) => ({
          missedItemIds: correct
            ? s.missedItemIds.filter((id) => id !== itemId)
            : Array.from(new Set([...s.missedItemIds, itemId])),
          correctItemsCount: s.correctItemsCount + (correct ? 1 : 0),
          trickyCorrectCount: s.trickyCorrectCount + (correct && difficulty === 3 ? 1 : 0),
        })),

      finishQuizRound: (score, total) => {
        set((s) => ({
          quizRoundsDone: s.quizRoundsDone + 1,
          quizPerfectCount: s.quizPerfectCount + (score === total ? 1 : 0),
        }));
        if (score === total) {
          get().triggerConfetti();
          get().pushToast('Perfect Round! +25 bonus XP!', 'ok');
        }
      },

      spendForBiome: (item) => {
        const p = get().profile;
        if (item === 'tree' && p.coins >= 10 && p.trees < 18) {
          set({ profile: { ...p, coins: p.coins - 10, trees: p.trees + 1 } });
          get().pushToast(p.trees + 1 === 5 ? 'Eco-Town Unlocked!' : 'Tree planted! (+1 green canopy)', 'ok');
          if (p.trees + 1 === 5) get().triggerConfetti();
          return true;
        }
        if (item === 'river' && p.coins >= 25 && p.riverLevel < 3) {
          set({ profile: { ...p, coins: p.coins - 25, riverLevel: p.riverLevel + 1 } });
          get().pushToast(`River cleaned to Stage ${p.riverLevel + 1}/3!`, 'ok');
          if (p.riverLevel + 1 === 3) get().triggerConfetti();
          return true;
        }
        if (item === 'solar' && p.coins >= 30 && p.solarPanels < 4) {
          set({ profile: { ...p, coins: p.coins - 30, solarPanels: p.solarPanels + 1 } });
          get().pushToast('Clean solar panel added!', 'ok');
          return true;
        }
        if (item === 'compost' && p.coins >= 40 && !p.compostPit) {
          set({ profile: { ...p, coins: p.coins - 40, compostPit: true } });
          get().pushToast('Compost pit built! Zero wet waste!', 'ok');
          get().triggerConfetti();
          return true;
        }
        if (item === 'windmill' && p.coins >= 45 && !p.windmill) {
          set({ profile: { ...p, coins: p.coins - 45, windmill: true } });
          get().pushToast('Wind Turbine activated!', 'ok');
          get().triggerConfetti();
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

      pushToast: (text, kind = 'ok') => {
        const id = toastSeq++;
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, kind }] }));
        setTimeout(() => get().dismissToast(id), 3200);
      },

      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      triggerConfetti: () => set((s) => ({ confettiTick: s.confettiTick + 1 })),

      resetDemo: () =>
        set({
          profile: DEFAULT_PROFILE,
          missedItemIds: [],
          correctItemsCount: 0,
          trickyCorrectCount: 0,
          quizRoundsDone: 0,
          quizPerfectCount: 0,
          offlineQueue: [],
        }),
    }),
    {
      name: 'wasteverse-v2-storage',
      partialize: (s) => ({
        profile: s.profile,
        language: s.language,
        theme: s.theme,
        soundOn: s.soundOn,
        usageMode: s.usageMode,
        missedItemIds: s.missedItemIds,
        correctItemsCount: s.correctItemsCount,
        trickyCorrectCount: s.trickyCorrectCount,
        quizRoundsDone: s.quizRoundsDone,
        quizPerfectCount: s.quizPerfectCount,
        disposals: s.disposals,
        offlineQueue: s.offlineQueue,
      }),
    },
  ),
);
