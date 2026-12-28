import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, BarChart3, Plus, RefreshCw, Power } from 'lucide-react';
import { api } from '../services/api';
import { BIN_ORDER, BIN_RULES } from '../data/binRules';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type {
  BinCategory,
  BinRegistryItem,
  BinScope,
  ClassStanding,
  ContaminationAudit,
  DisposalRecord,
} from '../types/contracts';

export function Dashboard() {
  const { profile, language, setDisposals: syncStoreDisposals, pushToast } = useAppStore();
  const t = useT(language);

  const [bins, setBins] = useState<BinRegistryItem[]>([]);
  const [standings, setStandings] = useState<ClassStanding[]>([]);
  const [disposals, setDisposals] = useState<DisposalRecord[]>([]);
  const [audits, setAudits] = useState<ContaminationAudit[]>([]);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [nowMs] = useState(() => Date.now());

  // New bin form state
  const [newBinId, setNewBinId] = useState('');
  const [newLoc, setNewLoc] = useState('');
  const [newType, setNewType] = useState<BinCategory>('wet');
  const [newScope, setNewScope] = useState<BinScope>('campus');
  const [posterFilter, setPosterFilter] = useState<'all' | BinScope>('all');

  async function buildQrs(list: BinRegistryItem[]) {
    const map: Record<string, string> = {};
    for (const b of list) {
      map[b.binId] = await QRCode.toDataURL(b.qrPayload, { width: 220, margin: 1 });
    }
    setQrImages(map);
  }

  async function refreshAll() {
    const [b, s, d, a] = await Promise.all([
      api.listBins(),
      api.getLeaderboard(),
      api.listDisposals(),
      api.listAudits(),
    ]);
    setBins(b);
    await buildQrs(b);
    setStandings(s);
    setDisposals(d);
    syncStoreDisposals(d);
    setAudits(a);
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.listBins(),
      api.getLeaderboard(),
      api.listDisposals(),
      api.listAudits(),
    ]).then(async ([b, s, d, a]) => {
      if (cancelled) return;
      setBins(b);
      const map: Record<string, string> = {};
      for (const item of b) {
        map[item.binId] = await QRCode.toDataURL(item.qrPayload, { width: 220, margin: 1 });
      }
      if (cancelled) return;
      setQrImages(map);
      setStandings(s);
      setDisposals(d);
      syncStoreDisposals(d);
      setAudits(a);
    });
    return () => {
      cancelled = true;
    };
  }, [syncStoreDisposals]);

  async function review(id: string, decision: 'verified' | 'rejected') {
    await api.reviewFlaggedDisposal(id, decision, profile.displayName);
    pushToast(
      decision === 'verified' ? 'Approved & awarded class points!' : 'Rejected flagged disposal.',
      decision === 'verified' ? 'ok' : 'warn',
    );
    await refreshAll();
  }

  async function handleAddBin(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await api.createBin({
        binId: newBinId,
        locationLabel: newLoc,
        binType: newType,
        scope: newScope,
      });
      setNewBinId('');
      setNewLoc('');
      pushToast(`Created bin ${created.binId} with signed QR!`, 'ok');
      await refreshAll();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not create bin.', 'warn');
    }
  }

  async function handleToggleBin(binId: string) {
    const updated = await api.toggleBinActive(binId);
    pushToast(`${binId} is now ${updated.active ? 'ACTIVE' : 'INACTIVE'}.`, 'info');
    await refreshAll();
  }

  async function handleRotateQr(binId: string) {
    const updated = await api.rotateBinQR(binId);
    pushToast(`Rotated QR signature for ${binId} (v${updated.rotationVersion}). Old stickers invalidated!`, 'info');
    await refreshAll();
  }

  function exportCsv() {
    const header = 'id,binId,binType,className,itemName,scanMethod,status,points,reviewedBy,createdAt\n';
    const body = disposals
      .map((d) =>
        [d.id, d.binId, d.binType, `"${d.className ?? ''}"`, `"${d.itemName}"`, d.scanMethod, d.status, d.pointsAwarded, `"${d.reviewedBy ?? ''}"`, d.createdAt].join(','),
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wasteverse-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('CSV compliance report downloaded.', 'ok');
  }

  const flagged = disposals.filter((d) => d.status === 'flagged');
  const verifiedTotal = disposals.filter((d) => d.status === 'verified').length;

  const catCounts = useMemo(() => {
    const counts = { wet: 0, dry: 0, hazardous: 0, ewaste: 0 };
    for (const d of disposals) counts[d.binType]++;
    const total = Math.max(1, disposals.length);
    return BIN_ORDER.map((cat) => ({ cat, count: counts[cat], pct: Math.round((counts[cat] / total) * 100) }));
  }, [disposals]);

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
  const visibleBins = bins.filter((b) => posterFilter === 'all' || b.scope === posterFilter);

  return (
    <section>
      <div className="section-head">
        <div>
          <h2>{t.titles.dash}</h2>
          <p className="mut" style={{ margin: 0 }}>
            Signed in as <b>{profile.displayName}</b> • Live synced with Student & Eco-Captain portals.
          </p>
        </div>
        <div className="btn-row">
          <button className="btn secondary" onClick={exportCsv}><Download size={16} /> Export CSV</button>
          <button className="btn secondary" onClick={() => window.print()}><Printer size={16} /> Print Posters</button>
        </div>
      </div>

      <div className="stats4">
        <div className="stat"><b>{bins.filter((b) => b.active).length}/{bins.length}</b><small>Active Bins</small></div>
        <div className="stat"><b>{verifiedTotal}</b><small>Verified Logs</small></div>
        <div className="stat"><b>{flagged.length}</b><small>Needs Review</small></div>
        <div className="stat"><b>{Math.round(verifiedTotal * 0.14 * 10) / 10} kg</b><small>Est. Diverted*</small></div>
      </div>

      {/* Live Analytics Charts */}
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

      <div className="two">
        <div className="box">
          <h3>Class Contamination Rate (Updates from Captain Audits!)</h3>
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
          <h3>Flagged Scans Approval Queue</h3>
          {flagged.length === 0 ? (
            <p className="mut">All caught up! No flagged disposals waiting.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Item</th><th>Bin</th><th>Conf.</th><th>Action</th></tr></thead>
                <tbody>
                  {flagged.map((f) => (
                    <tr key={f.id}>
                      <td>{f.itemName}</td>
                      <td>{f.binId}</td>
                      <td>{f.confidence ? `${Math.round(f.confidence * 100)}%` : '—'}</td>
                      <td className="btn-row" style={{ justifyContent: 'flex-start' }}>
                        <button className="chip on" onClick={() => void review(f.id, 'verified')}>Approve</button>
                        <button className="chip" onClick={() => void review(f.id, 'rejected')}>Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Real Bin Registry Management */}
      <div className="box">
        <h3><Plus size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />Add New Bin Station</h3>
        <form className="bin-create-form" onSubmit={(e) => void handleAddBin(e)}>
          <input className="field" placeholder="Bin ID (e.g. VIT-HOSTEL-WET-02)" value={newBinId} onChange={(e) => setNewBinId(e.target.value)} required />
          <input className="field" placeholder="Location (e.g. Hostel Block A, Floor 2)" value={newLoc} onChange={(e) => setNewLoc(e.target.value)} required />
          <select className="field" value={newType} onChange={(e) => setNewType(e.target.value as BinCategory)}>
            {BIN_ORDER.map((c) => <option key={c} value={c}>{t.bins[c]}</option>)}
          </select>
          <select className="field" value={newScope} onChange={(e) => setNewScope(e.target.value as BinScope)}>
            <option value="campus">Campus Bin</option>
            <option value="home">Home Bin</option>
          </select>
          <button className="btn" type="submit">Create Bin</button>
        </form>
      </div>

      {/* Recent Captain Audits */}
      <div className="box">
        <h3>Captain Contamination Audits ({audits.length})</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Bin</th><th>Class</th><th>Result</th><th>Auditor</th><th>Note</th></tr></thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id}>
                  <td>{a.binId}</td>
                  <td>{a.className}</td>
                  <td><span className={`st ${a.clean ? 'verified' : 'rejected'}`}>{a.clean ? 'CLEAN' : `${a.wrongItemCount} WRONG`}</span></td>
                  <td>{a.auditorName}</td>
                  <td>{a.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage & Print QR Posters */}
      <div className="section-head" style={{ marginTop: 18 }}>
        <h3 style={{ margin: 0 }}>Bin Registry & Printable QR Posters</h3>
        <div className="tabs" style={{ margin: 0 }}>
          {(['all', 'campus', 'home'] as const).map((f) => (
            <button key={f} className={posterFilter === f ? 'on' : ''} onClick={() => setPosterFilter(f)}>
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-4">
        {visibleBins.map((b) => (
          <div
            className="box poster-card"
            key={b.binId}
            style={{
              borderTop: `8px solid ${BIN_RULES[b.binType].color}`,
              opacity: b.active ? 1 : 0.55,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, marginBottom: 4 }}>
              <span className={`st ${b.active ? 'verified' : 'rejected'}`}>{b.active ? 'Active' : 'Inactive'}</span>
              <span className="mut">{b.scope} • v{b.rotationVersion ?? 1}</span>
            </div>
            <b>{t.bins[b.binType]}</b>
            <small className="mut" style={{ display: 'block' }}>{b.locationLabel}</small>
            {qrImages[b.binId] && (
              <img
                src={qrImages[b.binId]}
                alt={`QR for ${b.binId}`}
                style={{ width: '100%', maxWidth: 145, margin: '10px auto', display: 'block', background: '#fff', padding: 6, borderRadius: 8 }}
              />
            )}
            <code style={{ fontSize: 11, display: 'block', marginBottom: 8 }}>{b.binId}</code>
            <div className="btn-row no-print">
              <button className="chip" onClick={() => void handleToggleBin(b.binId)}>
                <Power size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                {b.active ? 'Disable' : 'Enable'}
              </button>
              <button className="chip" onClick={() => void handleRotateQr(b.binId)}>
                <RefreshCw size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                Rotate QR
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="mut"><small>*Estimated diversion weight (0.14 kg/disposal) is illustrative until physical weighing audits are linked.</small></p>
    </section>
  );
}
