import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import type { ClassStanding } from '../types/contracts';

export function Leaderboard() {
  const { profile } = useAppStore();
  const [rows, setRows] = useState<ClassStanding[]>([]);

  useEffect(() => {
    api.getLeaderboard().then(setRows);
  }, []);

  const ranked = rows
    .map((r) => (r.classId === profile.classId ? { ...r, totalPoints: r.totalPoints + profile.xp } : r))
    .sort((a, b) => b.totalPoints - a.totalPoints);

  return (
    <section>
      <h2>School Eco-League</h2>
      <p className="mut">Rankings weigh both verified points and contamination rate (lower is better).</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Rank</th><th>Class</th><th>Points</th><th>Verified</th><th>Contamination</th></tr>
          </thead>
          <tbody>
            {ranked.map((r, i) => (
              <tr key={r.classId} className={r.classId === profile.classId ? 'me' : ''}>
                <td>{['🥇', '🥈', '🥉'][i] ?? i + 1}</td>
                <td>{r.className}</td>
                <td>{r.totalPoints}</td>
                <td>{r.verifiedCount}</td>
                <td>{r.contaminationRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}