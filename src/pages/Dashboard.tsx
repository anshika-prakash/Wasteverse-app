import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer } from 'lucide-react';
import { api } from '../services/api';
import { BIN_RULES } from '../data/binRules';
import type { BinRegistryItem, DisposalRecord } from '../types/contracts';

export function Dashboard() {
  const [bins, setBins] = useState<BinRegistryItem[]>([]);
  const [disposals, setDisposals] = useState<DisposalRecord[]>([]);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});

  useEffect(() => {
    api.listBins().then(async (list) => {
      setBins(list);
      const map: Record<string, string> = {};
      for (const b of list) {
        map[b.binId] = await QRCode.toDataURL(b.qrPayload, { width: 220, margin: 1 });
      }
      setQrImages(map);
    });
    api.listDisposals().then(setDisposals);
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

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <h2>Teacher & Eco-Captain Dashboard</h2>
        <div className="btn-row">
          <button className="btn secondary" onClick={exportCsv}><Download size={16} /> Export CSV</button>
          <button className="btn secondary" onClick={() => window.print()}><Printer size={16} /> Print Bin Posters</button>
        </div>
      </div>

      <div className="stats4">
        <div className="stat"><b>{bins.length}</b><small>Active Bins</small></div>
        <div className="stat"><b>{verifiedTotal}</b><small>Verified Logs</small></div>
        <div className="stat"><b>{flagged.length}</b><small>Needs Review</small></div>
        <div className="stat"><b>{Math.round(verifiedTotal * 0.12 * 10) / 10} kg</b><small>Est. Diverted*</small></div>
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
            <b>{BIN_RULES[b.binType].label}</b>
            <small className="mut" style={{ display: 'block' }}>{b.locationLabel}</small>
            {qrImages[b.binId] && <img src={qrImages[b.binId]} alt={`QR for ${b.binId}`} style={{ width: '100%', maxWidth: 160, margin: '10px auto', display: 'block' }} />}
            <code style={{ fontSize: 11 }}>{b.binId}</code>
          </div>
        ))}
      </div>
      <p className="mut"><small>*Estimated diversion weight is a placeholder heuristic (0.12 kg/disposal) until real weighing audits are linked.</small></p>
    </section>
  );
}