import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, BarChart3 } from 'lucide-react';
import { api } from '../services/api';
import { BIN_ORDER, BIN_RULES } from '../data/binRules';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type { BinRegistryItem, ClassStanding, DisposalRecord } from '../types/contracts';

export function Dashboard() {
  const { language, disposals: localDisposals, setDisposals: setStoreDisposals } = useAppStore();
  const t = useT(language);
  const [bins, setBins] = useState<BinRegistryItem[]>([]);
  const [standings, setStandings] = useState<ClassStanding[]>([]);
  const [disposals, setDisposals] = useState<DisposalRecord[]>([]);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [nowMs] = useState(() => Date.now());

  useEffect(() => {
    api.listBins().then(async (list) => {
      setBins(list);
      const map: Record<string, string> = {};
      for (const b of list) {
        map[b.binId] = await QRCode.toDataURL(b.qrPayload, { width: 220, margin: 1 });
      }
      setQrImages(map);
    });
    api.getLeaderboard().then(setStandings);
    api.listDisposals().then((rows) => {
      const merged = localDisposals.length >= rows.length ? localDisposals : rows;
      setDisposals(merged);
      if (localDisposals.length === 0) setStoreDisposals(rows);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function review(id: string, decision: 'verified' | 'rejected') {
    const updated = await api.reviewFlaggedDisposal(id, decision);
    setDisposals((prev) => prev.map((d) => (d.id === id ? updated : d)));
  }

  function exportCsv() {
    const header = 'id,binId,binType,itemName,scanMethod,status,points,createdAt\n';
    const body = disposals
      .map((d) => [d.id, d.binId, d.binType, `"${d.itemName}"`, d.scanMethod, d.status, d.pointsAwarded, d.createdAt].join(','))
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wasteverse-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const flagged = disposals.filter((d) => d.status === 'flagged');
  const verifiedTotal = disposals.filter((d) => d.status === 'verified').length;

  // Chart 1: Category Breakdown
  const catCounts = useMemo(() => {
    const counts = { wet: 0, dry: 0, hazardous: 0, ewaste: 0 };
    for (const d of disposals) counts[d.binType]++;
    const total = Math.max(1, disposals.length);
    return BIN_ORDER.map((cat) => ({ cat, count: counts[cat], pct: Math.round((counts[cat] / total) * 100) }));
  }, [disposals]);

  // Chart 2: Last 7 Days Trend
  const dailyTrend = useMemo(() => {
    const days: { label: string; iso: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(nowMs - i * 86_400_000);
      const iso = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-IN', { weekday: 'short' });
      const count = disposals.filter((d) => d.createdAt.slice(0, 10) === iso).length;
      days.push({ label, iso, count });
    }
    return days;
  }, [disposals, nowMs]);

  const maxDay = Math.max(1, ...dailyTrend.map((d) => d.count));

  return (
    <section>
      <div className="section-head">
        <h2>{t.titles.dash}</h2>
        <div className="btn-row">
          <button className="btn secondary" onClick={exportCsv}><Download size={16} /> Export CSV</button>
          <button className="btn secondary" onClick={() => window.print()}><Printer size={16} /> Print Posters</button>
        </div>
      </div>

      <div className="stats4">
        <div className="stat"><b>{bins.length}</b><small>Active Bins</small></div>
        <div className="stat"><b>{verifiedTotal}</b><small>Verified Logs</small></div>
        <div className="stat"><b>{flagged.length}</b><small>Needs Review</small></div>
        <div className="stat"><b>{Math.round(verifiedTotal * 0.14 * 10) / 10} kg</b><small>Est. Diverted*</small></div>
      </div>

      {/* Analytics Charts (Pure SVG — fast, dark-mode aware, zero bloat) */}
      <div className="two">
        <div className="box">
          <h3><BarChart3 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />7-Day Disposal Activity</h3>
          <svg viewBox="0 0 360 150" width="100%" className="chart-svg" role="img" aria-label="7-day disposal activity chart">
            {dailyTrend.map((d, idx) => {
              const barH = Math.max(4, Math.round((d.count / maxDay) * 96));
              const x = 18 + idx * 48;
              const y = 114 - barH;
              return (
                <g key={d.iso}>
                  <rect x={x} y={y} width="30" height={barH} rx="6" fill="var(--g)" />
                  <text x={x + 15} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{d.count}</text>
                  <text x={x + 15} y="136" textAnchor="middle" fontSize="11" fill="var(--mut)">{d.label}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="box">
          <h3>Bin Category Breakdown</h3>
          <div className="hbar-list">
            {catCounts.map((row) => (
              <div className="hbar-item" key={row.cat}>
                <div className="hbar-label">
                  <span>{t.bins[row.cat]}</span>
                  <b>{row.count} ({row.pct}%)</b>
                </div>
                <div className="bar">
                  <div style={{ width: `${row.pct}%`, background: BIN_RULES[row.cat].color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="box">
        <h3>Class Contamination Rate (Lower is Better)</h3>
        <div className="hbar-list">
          {standings.map((s) => {
            const barColor = s.contaminationRate <= 10 ? '#2e9e4f' : s.contaminationRate <= 18 ? '#f9a825' : '#c62828';
            return (
              <div className="hbar-item" key={s.classId}>
                <div className="hbar-label">
                  <span>{s.className}</span>
                  <b>{s.contaminationRate}% contaminated</b>
                </div>
                <div className="bar">
                  <div style={{ width: `${Math.min(100, s.contaminationRate * 3)}%`, background: barColor }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="box">
        <h3>Flagged Scans (Human Spot-Check Queue)</h3>
        {flagged.length === 0 ? (
          <p className="mut">All caught up! No flagged disposals waiting.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Item</th><th>Bin</th><th>Confidence</th><th>Action</th></tr></thead>
              <tbody>
                {flagged.map((f) => (
                  <tr key={f.id}>
                    <td>{f.itemName}</td>
                    <td>{f.binId}</td>
                    <td>{f.confidence ? `${Math.round(f.confidence * 100)}%` : '—'}</td>
                    <td className="btn-row" style={{ justifyContent: 'flex-start' }}>
                      <button className="chip on" onClick={() => review(f.id, 'verified')}>Approve</button>
                      <button className="chip" onClick={() => review(f.id, 'rejected')}>Reject</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <h3>Printable Bin QR Posters (Scan these directly from the Scan tab!)</h3>
      <div className="grid-4">
        {bins.map((b) => (
          <div className="box poster-card" key={b.binId} style={{ borderTop: `8px solid ${BIN_RULES[b.binType].color}` }}>
            <b>{t.bins[b.binType]}</b>
            <small className="mut" style={{ display: 'block' }}>{b.locationLabel}</small>
            {qrImages[b.binId] && <img src={qrImages[b.binId]} alt={`QR for ${b.binId}`} style={{ width: '100%', maxWidth: 150, margin: '10px auto', display: 'block', background: '#fff', padding: 6, borderRadius: 8 }} />}
            <code style={{ fontSize: 11 }}>{b.binId}</code>
          </div>
        ))}
      </div>
      <p className="mut"><small>*Estimated diversion weight (0.14 kg/disposal) is illustrative until physical weighing audits are linked.</small></p>
    </section>
  );
}
