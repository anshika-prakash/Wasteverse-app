import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type { ClassStanding } from '../types/contracts';

export function Leaderboard() {
  const { profile, language, kioskClassId } = useAppStore();
  const t = useT(language);
  const [rows, setRows] = useState<ClassStanding[]>([]);
  const [sortBy, setSortBy] = useState<'points' | 'clean'>('points');

  useEffect(() => {
    api.getLeaderboard().then(setRows);
  }, [profile.verifiedCount, kioskClassId]);

  const ranked = [...rows].sort((a, b) =>
    sortBy === 'points' ? b.totalPoints - a.totalPoints : a.contaminationRate - b.contaminationRate,
  );

  return (
    <section>
      <div className="section-head">
        <div>
          <h2>{t.titles.board}</h2>
          <p className="mut" style={{ margin: 0 }}>
            Live standings — updates automatically from verified Student scans, Eco-Captain audits & Teacher approvals.
          </p>
        </div>
        <div className="tabs" style={{ margin: 0 }}>
          <button className={sortBy === 'points' ? 'on' : ''} onClick={() => setSortBy('points')}>Top Points</button>
          <button className={sortBy === 'clean' ? 'on' : ''} onClick={() => setSortBy('clean')}>Cleanest Bins</button>
        </div>
      </div>

      <div className="table-wrap" style={{ marginTop: 14 }}>
        <table>
          <thead>
            <tr><th>Rank</th><th>Class</th><th>Points</th><th>Verified</th><th>Contamination</th></tr>
          </thead>
          <tbody>
            {ranked.map((r, i) => (
              <tr key={r.classId} className={r.classId === profile.classId ? 'me' : ''}>
                <td>{['🥇', '🥈', '🥉'][i] ?? i + 1}</td>
                <td>{r.className} {r.classId === profile.classId && <small>(Your class)</small>}</td>
                <td><b>{r.totalPoints}</b></td>
                <td>{r.verifiedCount}</td>
                <td>
                  <span className={`st ${r.contaminationRate <= 10 ? 'verified' : r.contaminationRate <= 18 ? 'flagged' : 'rejected'}`}>
                    {r.contaminationRate}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
