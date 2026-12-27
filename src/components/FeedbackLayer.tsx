import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';

const COLORS = ['#b8f04a', '#2e9e4f', '#29b6f6', '#fdd835', '#ef6c00', '#ab47bc'];

export function FeedbackLayer() {
  const { toasts, dismissToast, confettiTick } = useAppStore();
  const [hiddenTick, setHiddenTick] = useState(0);

  useEffect(() => {
    if (confettiTick <= 0) return;
    const t = setTimeout(() => setHiddenTick(confettiTick), 1700);
    return () => clearTimeout(t);
  }, [confettiTick]);

  const showConfetti = confettiTick > 0 && confettiTick !== hiddenTick;

  return (
    <>
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <button
              key={t.id}
              className={`toast toast-${t.kind}`}
              onClick={() => dismissToast(t.id)}
            >
              {t.text}
            </button>
          ))}
        </div>
      )}

      {showConfetti && (
        <div className="confetti-layer" key={confettiTick} aria-hidden="true">
          {Array.from({ length: 28 }).map((_, i) => {
            const left = (i * 37) % 100;
            const delay = ((i % 7) * 0.05).toFixed(2);
            const drift = (i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 14);
            return (
              <span
                key={i}
                className="confetti-piece"
                style={{
                  left: `${left}%`,
                  background: COLORS[i % COLORS.length],
                  animationDelay: `${delay}s`,
                  ['--drift' as string]: `${drift}px`,
                }}
              />
            );
          })}
        </div>
      )}
    </>
  );
}
