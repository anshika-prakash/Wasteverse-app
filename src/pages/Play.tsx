import { useCallback, useEffect, useMemo, useState } from 'react';
import { Keyboard, Sparkles } from 'lucide-react';
import { WASTE_ITEMS } from '../data/wasteItems';
import { BIN_ORDER, BIN_RULES } from '../data/binRules';
import { WasteItemBadge } from '../components/WasteItemBadge';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import { playFanfare, playSuccess, playWrong } from '../utils/sound';
import type { BinCategory, WasteItem } from '../types/contracts';

function fisherYates<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ROUND_SIZE = 7;

export function Play() {
  const { language, soundOn, missedItemIds, reward, markItemResult, finishQuizRound, pushToast } = useAppStore();
  const t = useT(language);
  const [trickyOnly, setTrickyOnly] = useState(false);
  const [seed, setSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [picked, setPicked] = useState<BinCategory | null>(null);

  const deck = useMemo<WasteItem[]>(() => {
    const pool = trickyOnly ? WASTE_ITEMS.filter((i) => i.difficulty === 3) : WASTE_ITEMS;
    const missed = pool.filter((i) => missedItemIds.includes(i.id));
    const others = fisherYates(pool.filter((i) => !missedItemIds.includes(i.id)));
    return fisherYates([...missed.slice(0, 3), ...others].slice(0, ROUND_SIZE));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, trickyOnly]);

  const done = idx >= deck.length;
  const current = deck[idx];

  const choose = useCallback(
    (cat: BinCategory) => {
      if (picked || done || !current) return;
      setPicked(cat);
      const correct = cat === current.category;
      markItemResult(current.id, correct, current.difficulty);
      if (correct) {
        const nextCombo = combo + 1;
        const bonusXp = current.difficulty === 3 ? 6 : 0;
        const comboBonus = nextCombo >= 3 ? 4 : 0;
        const totalXp = 12 + bonusXp + comboBonus;
        const totalCoins = 3 + (current.difficulty === 3 ? 2 : 0);
        setScore((s) => s + 1);
        setCombo(nextCombo);
        reward(totalXp, totalCoins, true);
        playSuccess(soundOn);
        pushToast(`+${totalXp} XP • +${totalCoins} 🪙${nextCombo >= 3 ? ` (${nextCombo}x combo!)` : ''}`, 'ok');
      } else {
        setCombo(0);
        playWrong(soundOn);
      }
    },
    [picked, done, current, combo, markItemResult, reward, soundOn, pushToast],
  );

  const next = useCallback(() => {
    if (!picked || done) return;
    if (idx + 1 >= deck.length) {
      const bonus = score >= deck.length - 1 ? 25 : 0;
      if (bonus) {
        reward(bonus, 6, true);
        playFanfare(soundOn);
      }
      finishQuizRound(score, deck.length);
    }
    setPicked(null);
    setIdx((i) => i + 1);
  }, [picked, done, idx, deck.length, score, reward, soundOn, finishQuizRound]);

  function restart(nextTricky = trickyOnly) {
    setTrickyOnly(nextTricky);
    setIdx(0);
    setScore(0);
    setCombo(0);
    setPicked(null);
    setSeed((s) => s + 1);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done) return;
      if (!picked) {
        const keyMap: Record<string, BinCategory> = { '1': 'wet', '2': 'dry', '3': 'hazardous', '4': 'ewaste' };
        if (keyMap[e.key]) choose(keyMap[e.key]);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, picked, choose, next]);

  if (done) {
    return (
      <section>
        <h2>{t.titles.play}</h2>
        <div className="box" style={{ textAlign: 'center', padding: 34 }}>
          <h3 style={{ fontSize: 24 }}>Round Complete!</h3>
          <p style={{ fontSize: 26, margin: '8px 0' }}>Score: <b>{score} / {deck.length}</b></p>
          <p className="mut">
            {score === deck.length
              ? 'Perfect round! +25 bonus XP & +6 EcoCoins!'
              : 'Every missed item returns automatically in future rounds (spaced repetition).'}
          </p>
          <div className="btn-row" style={{ marginTop: 14 }}>
            <button className="btn" onClick={() => restart(trickyOnly)}>{t.actions.playAgain}</button>
            <button className="btn secondary" onClick={() => restart(!trickyOnly)}>
              {trickyOnly ? 'Switch to All 100 Items' : 'Try Tricky Myth-Buster Mode'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const rule = BIN_RULES[current.category];

  return (
    <section>
      <div className="section-head">
        <div>
          <h2>{t.titles.play}</h2>
          <p className="mut" style={{ margin: 0 }}>Green = {t.bins.wet} • Blue = {t.bins.dry} • Red = {t.bins.hazardous} • Purple = {t.bins.ewaste}</p>
        </div>
        <button className={`chip ${trickyOnly ? 'on' : ''}`} onClick={() => restart(!trickyOnly)}>
          <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          {trickyOnly ? 'Tricky Mode ON' : 'Tricky Mode'}
        </button>
      </div>

      <div className="bar" style={{ marginBottom: 14, height: 8 }}>
        <div style={{ width: `${((idx + (picked ? 1 : 0)) / deck.length) * 100}%` }} />
      </div>

      <div className="box quiz-card">
        <div className="quiz-meta">
          <span className="mut">Question <b>{idx + 1}</b> / {deck.length} • Score: <b>{score}</b></span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {combo >= 2 && <span className="combo-pill">🔥 {combo}x Combo</span>}
            {current.difficulty === 3 && <span className="tricky-pill">Tricky +6 XP</span>}
            {missedItemIds.includes(current.id) && <span className="chip on">Review Item</span>}
          </div>
        </div>

        <WasteItemBadge
          emoji={current.emoji}
          category={current.category}
          revealed={picked !== null}
          size="lg"
        />
        <h3 style={{ textAlign: 'center', fontSize: 23, marginTop: 8 }}>{current.name}</h3>

        <div className="bins">
          {BIN_ORDER.map((cat, i) => (
            <button
              key={cat}
              style={{
                background: BIN_RULES[cat].color,
                outline: picked && cat === current.category ? '4px solid var(--lime)' : 'none',
                opacity: picked && cat !== current.category && cat !== picked ? 0.45 : 1,
              }}
              disabled={picked !== null}
              onClick={() => choose(cat)}
            >
              <span className="key-hint">{i + 1}</span>
              {t.bins[cat]}
            </button>
          ))}
        </div>

        <p className="mut kbd-tip"><Keyboard size={13} /> Tip: press keys 1–4 to pick, Enter for next</p>

        {picked && (
          <div className={`feedback-card ${picked === current.category ? 'ok-bg' : 'no-bg'}`}>
            <b>
              {picked === current.category
                ? `Correct! ${t.bins[current.category]} (${rule.swmTag})`
                : `Oops — belongs in ${t.bins[current.category]} (${rule.swmTag})`}
            </b>
            <p style={{ margin: '4px 0' }}>{current.explanation}</p>
            <p className="mut" style={{ margin: '0 0 8px' }}><b>Prep tip:</b> {current.prepTip}</p>
            <button className="btn" onClick={next}>
              {idx + 1 === deck.length ? t.actions.finish : t.actions.next}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
