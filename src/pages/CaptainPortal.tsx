import { useEffect, useState } from 'react';
import { ShieldCheck, ClipboardList, CheckCircle2, AlertTriangle, PlusCircle } from 'lucide-react';
import { api } from '../services/api';
import { BIN_RULES } from '../data/binRules';
import { WASTE_ITEMS } from '../data/wasteItems';
import { CLASS_OPTIONS, useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import { playSuccess, playWrong } from '../utils/sound';
import type { BinRegistryItem, ContaminationAudit, DisposalRecord } from '../types/contracts';

export function CaptainPortal() {
  const { profile, language, soundOn, pushToast, setDisposals: syncStoreDisposals } = useAppStore();
  const t = useT(language);

  const [bins, setBins] = useState<BinRegistryItem[]>([]);
  const [disposals, setDisposals] = useState<DisposalRecord[]>([]);
  const [audits, setAudits] = useState<ContaminationAudit[]>([]);

  // Quick class disposal state
  const [logClassId, setLogClassId] = useState('8C');
  const [logBinId, setLogBinId] = useState('');
  const [logItemId, setLogItemId] = useState(WASTE_ITEMS[0].id);

  // Contamination audit state
  const [auditClassId, setAuditClassId] = useState('8C');
  const [auditBinId, setAuditBinId] = useState('');
  const [auditClean, setAuditClean] = useState(true);
  const [wrongCount, setWrongCount] = useState(1);
  const [auditNote, setAuditNote] = useState('');

  async function refreshAll() {
    const [b, d, a] = await Promise.all([api.listBins(), api.listDisposals(), api.listAudits()]);
    const campusActive = b.filter((x) => x.active);
    setBins(campusActive);
    setDisposals(d);
    syncStoreDisposals(d);
    setAudits(a);
    if (!logBinId && campusActive[0]) setLogBinId(campusActive[0].binId);
    if (!auditBinId && campusActive[0]) setAuditBinId(campusActive[0].binId);
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.listBins(), api.listDisposals(), api.listAudits()]).then(([b, d, a]) => {
      if (cancelled) return;
      const campusActive = b.filter((x) => x.active);
      setBins(campusActive);
      setDisposals(d);
      syncStoreDisposals(d);
      setAudits(a);
      if (campusActive[0]) {
        setLogBinId((prev) => prev || campusActive[0].binId);
        setAuditBinId((prev) => prev || campusActive[0].binId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [syncStoreDisposals]);

  async function handleQuickLog(e: React.FormEvent) {
    e.preventDefault();
    const cls = CLASS_OPTIONS.find((c) => c.id === logClassId);
    const item = WASTE_ITEMS.find((i) => i.id === logItemId);
    if (!cls || !item || !logBinId) return;

    const res = await api.logCaptainDisposal({
      binId: logBinId,
      classId: cls.id,
      className: cls.name,
      itemName: item.name,
      itemCategory: item.category,
      captainName: profile.displayName,
    });
    if (res.ok) {
      playSuccess(soundOn);
      pushToast(res.message, 'ok');
      await refreshAll();
    } else {
      playWrong(soundOn);
      pushToast(res.message, 'warn');
    }
  }

  async function handleAuditSubmit(e: React.FormEvent) {
    e.preventDefault();
    const bin = bins.find((b) => b.binId === auditBinId);
    const cls = CLASS_OPTIONS.find((c) => c.id === auditClassId);
    if (!bin || !cls) return;

    await api.submitAudit({
      binId: bin.binId,
      binType: bin.binType,
      locationLabel: bin.locationLabel,
      classId: cls.id,
      className: cls.name,
      clean: auditClean,
      wrongItemCount: auditClean ? 0 : wrongCount,
      note: auditNote.trim() || (auditClean ? 'Spot check clean — proper segregation.' : `Found ${wrongCount} mis-sorted item(s).`),
      auditorName: profile.displayName,
    });
    playSuccess(soundOn);
    pushToast(
      auditClean
        ? `Clean audit logged for ${cls.name}! Contamination % improved (-2%).`
        : `Contamination audit logged for ${cls.name} & sent to Teacher Portal.`,
      auditClean ? 'ok' : 'warn',
    );
    setAuditNote('');
    setWrongCount(1);
    await refreshAll();
  }

  async function review(id: string, decision: 'verified' | 'rejected') {
    await api.reviewFlaggedDisposal(id, decision, profile.displayName);
    pushToast(`Scan marked ${decision} by Eco-Captain.`, decision === 'verified' ? 'ok' : 'warn');
    await refreshAll();
  }

  const flagged = disposals.filter((d) => d.status === 'flagged');

  return (
    <section>
      <div className="section-head">
        <div>
          <h2><ShieldCheck size={22} style={{ verticalAlign: 'middle', marginRight: 6 }} />{t.titles.captain}</h2>
          <p className="mut" style={{ margin: 0 }}>
            An <b>Eco-Captain</b> is a trained student monitor who logs disposals & runs bin spot-checks from 1 shared tablet/phone — solving school smartphone bans!
          </p>
        </div>
      </div>

      <div className="stats4">
        <div className="stat"><b>{bins.length}</b><small>Active Bins</small></div>
        <div className="stat"><b>{audits.length}</b><small>Audits Submitted</small></div>
        <div className="stat"><b>{flagged.length}</b><small>Flagged Queue</small></div>
        <div className="stat"><b>{audits.filter((a) => a.clean).length}</b><small>Clean Spot-Checks</small></div>
      </div>

      <div className="two">
        {/* Form 1: Log disposal for classmate without a phone */}
        <form className="box" onSubmit={handleQuickLog}>
          <h3><PlusCircle size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />Quick Class Disposal Log</h3>
          <p className="mut" style={{ fontSize: 12 }}>Use this when a classmate hands you segregated waste at the corridor station (no student phone needed!).</p>
          <div className="form-grid">
            <label>
              <span>Class</span>
              <select className="field" value={logClassId} onChange={(e) => setLogClassId(e.target.value)}>
                {CLASS_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>
              <span>Bin Station</span>
              <select className="field" value={logBinId} onChange={(e) => setLogBinId(e.target.value)}>
                {bins.map((b) => (
                  <option key={b.binId} value={b.binId}>{b.binId} ({t.bins[b.binType]})</option>
                ))}
              </select>
            </label>
            <label>
              <span>Waste Item</span>
              <select className="field" value={logItemId} onChange={(e) => setLogItemId(e.target.value)}>
                {WASTE_ITEMS.map((item) => (
                  <option key={item.id} value={item.id}>{item.emoji} {item.name} [{item.category.toUpperCase()}]</option>
                ))}
              </select>
            </label>
          </div>
          <button className="btn" type="submit" style={{ marginTop: 12 }}>Verify & Award +20 Class Pts</button>
        </form>

        {/* Form 2: Bin Contamination Audit */}
        <form className="box" onSubmit={handleAuditSubmit}>
          <h3><ClipboardList size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />Submit Contamination Audit</h3>
          <p className="mut" style={{ fontSize: 12 }}>Updates the class’s real <b>Contamination %</b> on the Eco-League leaderboard & Teacher Analytics!</p>
          <div className="form-grid">
            <label>
              <span>Class Responsible</span>
              <select className="field" value={auditClassId} onChange={(e) => setAuditClassId(e.target.value)}>
                {CLASS_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>
              <span>Audited Bin</span>
              <select className="field" value={auditBinId} onChange={(e) => setAuditBinId(e.target.value)}>
                {bins.map((b) => (
                  <option key={b.binId} value={b.binId}>{b.binId} ({b.locationLabel})</option>
                ))}
              </select>
            </label>
            <div className="btn-row" style={{ justifyContent: 'flex-start' }}>
              <button type="button" className={`chip ${auditClean ? 'on' : ''}`} onClick={() => setAuditClean(true)}>
                <CheckCircle2 size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Clean Bin (-2% contam)
              </button>
              <button type="button" className={`chip ${!auditClean ? 'on' : ''}`} onClick={() => setAuditClean(false)}>
                <AlertTriangle size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Contaminated
              </button>
            </div>
            {!auditClean && (
              <label>
                <span>Wrong items spotted</span>
                <input type="number" min={1} max={30} className="field" value={wrongCount} onChange={(e) => setWrongCount(Number(e.target.value) || 1)} />
              </label>
            )}
            <label>
              <span>Audit note</span>
              <input className="field" placeholder="e.g. Found 2 plastic wrappers in Wet bin" value={auditNote} onChange={(e) => setAuditNote(e.target.value)} />
            </label>
          </div>
          <button className="btn" type="submit" style={{ marginTop: 12 }}>Submit Audit</button>
        </form>
      </div>

      {/* Spot check queue */}
      <div className="box">
        <h3>Flagged Scans Spot-Check Queue</h3>
        {flagged.length === 0 ? (
          <p className="mut">No flagged scans waiting for review!</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Item</th><th>Bin</th><th>Class</th><th>Conf.</th><th>Action</th></tr></thead>
              <tbody>
                {flagged.map((f) => (
                  <tr key={f.id}>
                    <td>{f.itemName}</td>
                    <td>{f.binId}</td>
                    <td>{f.className ?? '—'}</td>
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

      {/* Recent Audits Log */}
      <div className="box">
        <h3>Recent Contamination Audits</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Bin</th><th>Class</th><th>Result</th><th>Note</th></tr></thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id}>
                  <td>{a.binId} <small className="mut">({t.bins[a.binType]})</small></td>
                  <td>{a.className}</td>
                  <td>
                    <span className={`st ${a.clean ? 'verified' : 'rejected'}`}>
                      {a.clean ? 'CLEAN' : `${a.wrongItemCount} WRONG`}
                    </span>
                  </td>
                  <td>
                    <span style={{ borderLeft: `3px solid ${BIN_RULES[a.binType].color}`, paddingLeft: 8 }}>{a.note}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
