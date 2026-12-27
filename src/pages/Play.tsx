import { useMemo, useState } from 'react';
import { WASTE_ITEMS } from '../data/wasteItems';
import { BIN_ORDER, BIN_RULES } from '../data/binRules';
import { useAppStore } from '../store/useAppStore';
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
  const { missedItemIds, reward, markItemResult, finishQuizRound } = useAppStore();
  const [seed, setSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<BinCategory | null>(null);

  const deck = useMemo<WasteItem[]>(() => {
    const missed = WASTE_ITEMS.filter((i) => missedItemIds.includes(i.id));
    const others = fisherYates(WASTE_ITEMS.filter((i) => !missedItemIds.includes(i.id)));
    return fisherYates([...missed.slice(0, 3), ...others].slice(0, ROUND_SIZE));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const done = idx >= deck.length;
  const current = deck[idx];

  function choose(cat: BinCategory) {
    if (picked || done) return;
    setPicked(cat);
    const correct = cat === current.category;
    markItemResult(current.id, correct);
    if (correct) {
      setScore((s) => s + 1);
      reward(12, 3, true);
    }
  }

  function next() {
    if (idx + 1 >= deck.length) {
      const bonus = score >= deck.length - 1 ? 25 : 0;
      if (bonus) reward(bonus, 6, true);
      finishQuizRound(score, deck.length);
    }
    setPicked(null);
    setIdx((i) => i + 1);
  }

  function restart() {
    setIdx(0);
    setScore(0);
    setPicked(null);
    setSeed((s) => s + 1);
  }

  if (done) {
    return (
      <section>
        <h2>Sort the Waste (SWM 2016 / PMC)</h2>
        <div className="box" style={{ textAlign: 'center', padding: 32 }}>
          <h3>Round Complete!</h3>
          <p style={{ fontSize: 22 }}>Score: <b>{score} / {deck.length}</b></p>
          <p className="mut">
            {score === deck.length
              ? 'Perfect score! +25 bonus XP & +6 EcoCoins!'
              : 'Missed items will automatically reappear next round (spaced repetition).'}
          </p>
          <button className="btn" onClick={restart}>Play Next Round</button>
        </div>
      </section>
    );
  }

  const rule = BIN_RULES[current.category];

  return (
    <section>
      <h2>Sort the Waste (SWM 2016 / PMC Pune)</h2>
      <p className="mut">Green = Wet • Blue = Dry • Red = Sanitary/Hazardous • Purple = E-Waste</p>
      <div className="box">
        <p className="mut">
          Question {idx + 1} / {deck.length} &nbsp;•&nbsp; Score: <b>{score}</b>
          {missedItemIds.includes(current.id) && <span className="chip on" style={{ marginLeft: 8 }}>Review Item</span>}
        </p>
        <div className="item">{current.emoji}</div>
        <h3 style={{ textAlign: 'center', fontSize: 22 }}>{current.name}</h3>
        <div className="bins">
          {BIN_ORDER.map((cat) => (
            <button
              key={cat}
              style={{
                background: BIN_RULES[cat].color,
                outline: picked && cat === current.category ? '4px solid #b8f04a' : 'none',
              }}
              disabled={picked !== null}
              onClick={() => choose(cat)}
            >
              {BIN_RULES[cat].label}
            </button>
          ))}
        </div>

        {picked && (
          <div className={`feedback-card ${picked === current.category ? 'ok-bg' : 'no-bg'}`}>
            <b>
              {picked === current.category
                ? 'Correct! +12 XP, +3 EcoCoins'
                : `Not quite — belongs in ${rule.label} (${rule.swmTag})`}
            </b>
            <p>{current.explanation}</p>
            <p className="mut"><b>Prep tip:</b> {current.prepTip}</p>
            <button className="btn" onClick={next}>
              {idx + 1 === deck.length ? 'Finish Round' : 'Next Item →'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}