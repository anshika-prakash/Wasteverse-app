import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, Barcode, Sparkles, WifiOff, CheckCircle2, AlertTriangle, Search as SearchIcon } from 'lucide-react';
import { WebcamScanner } from '../components/WebcamScanner';
import { ItemPhotoCapture } from '../components/ItemPhotoCapture';
import { api } from '../services/api';
import { lookupProductBarcode, type BarcodeLookupResult } from '../services/barcode';
import { BIN_RULES } from '../data/binRules';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import { playSuccess, playWrong } from '../utils/sound';
import type { BinCategory, ClassifyWasteResponse, VerifyDisposalRequest } from '../types/contracts';

type Tab = 'item' | 'barcode' | 'qr';

export function Scan() {
  const { language, soundOn, disposals, setDisposals, addDisposal, reward, offlineQueue, enqueueOffline, clearQueueItem, pushToast } = useAppStore();
  const t = useT(language);
  const [tab, setTab] = useState<Tab>('item');
  const [aiScenario, setAiScenario] = useState('dry');
  const [preview, setPreview] = useState<string | null>(null);
  const [aiRes, setAiRes] = useState<ClassifyWasteResponse | null>(null);
  const [bcRes, setBcRes] = useState<BarcodeLookupResult | null>(null);
  const [manualItem, setManualItem] = useState<{ name: string; category: BinCategory; method: 'qr+ai' | 'qr+barcode' | 'qr_only'; confidence?: number; hash?: string } | null>(null);
  const [status, setStatus] = useState<{ kind: 'ok' | 'no' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.listDisposals().then((rows) => {
      if (disposals.length === 0) setDisposals(rows);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handlePhoto(base64: string, previewUrl: string) {
    setPreview(previewUrl);
    setBusy(true);
    setStatus(null);
    try {
      const res = await api.classifyWaste({
        imageBase64: base64,
        cityProfile: 'PMC_PUNE',
        hintCategory: aiScenario,
      });
      setAiRes(res);
      if (res.isScreenOrPhotoSpoof) {
        playWrong(soundOn);
        setStatus({ kind: 'no', text: `Spoof alert: ${res.reason}` });
        setManualItem(null);
      } else {
        playSuccess(soundOn);
        setManualItem({ name: res.itemName, category: res.category, method: 'qr+ai', confidence: res.confidence, hash: res.imageHash });
      }
    } catch (e) {
      setStatus({ kind: 'no', text: e instanceof Error ? e.message : 'Classification failed.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleBarcode(code: string) {
    setBusy(true);
    setStatus({ kind: 'info', text: `Looking up barcode ${code} on Open Food Facts...` });
    const res = await lookupProductBarcode(code);
    setBcRes(res);
    setManualItem({ name: res.productName, category: res.suggestedCategory, method: 'qr+barcode', confidence: res.found ? 0.9 : 0.5 });
    setStatus({ kind: res.found ? 'ok' : 'info', text: res.found ? `Found: ${res.productName}` : res.productName });
    if (res.found) playSuccess(soundOn);
    setBusy(false);
  }

  async function submitQr(rawQr: string) {
    const payload: VerifyDisposalRequest = {
      qrRaw: rawQr,
      itemName: manualItem?.name ?? 'Direct bin check-in',
      itemCategory: manualItem?.category ?? 'dry',
      scanMethod: manualItem?.method ?? 'qr_only',
      confidence: manualItem?.confidence,
      imageHash: manualItem?.hash,
    };

    if (!navigator.onLine) {
      enqueueOffline(payload);
      setStatus({ kind: 'info', text: 'Offline — scan queued locally. Sync when connected!' });
      return;
    }

    setBusy(true);
    try {
      const res = await api.verifyDisposal(payload);
      if (res.ok && res.record) {
        addDisposal(res.record);
        reward(res.record.pointsAwarded, res.record.coinsAwarded, true);
        playSuccess(soundOn);
        pushToast(`Verified! +${res.record.pointsAwarded} XP • +${res.record.coinsAwarded} 🪙`, 'ok');
        setStatus({ kind: 'ok', text: res.message });
      } else {
        playWrong(soundOn);
        setStatus({ kind: 'no', text: `[${res.errorCode ?? 'ERROR'}] ${res.message}` });
      }
    } catch (e) {
      setStatus({ kind: 'no', text: e instanceof Error ? e.message : 'Verification error.' });
    } finally {
      setBusy(false);
    }
  }

  async function flushQueue() {
    for (const q of offlineQueue) {
      const res = await api.verifyDisposal(q.payload);
      if (res.ok && res.record) {
        addDisposal(res.record);
        reward(res.record.pointsAwarded, res.record.coinsAwarded, true);
      }
      clearQueueItem(q.localId);
    }
    setStatus({ kind: 'ok', text: 'Offline queue synced!' });
  }

  return (
    <section>
      <div className="section-head">
        <div>
          <h2>{t.titles.scan}</h2>
          <p className="mut" style={{ margin: 0 }}>Don’t have a camera handy? Try instant <Link to="/search" style={{ color: 'var(--g)', fontWeight: 600 }}><SearchIcon size={13} style={{ verticalAlign: 'middle' }} /> 100-item Search</Link>.</p>
        </div>
      </div>

      {/* 2-Step Visual Progress Tracker */}
      <div className="step-tracker">
        <div className={`step-pill ${manualItem ? 'done' : tab !== 'qr' ? 'active' : ''}`}>
          <span>1</span> Identify Item {manualItem ? `✓ (${manualItem.name})` : ''}
        </div>
        <div className="step-line" />
        <div className={`step-pill ${tab === 'qr' ? 'active' : ''}`}>
          <span>2</span> Match Bin QR
        </div>
      </div>

      <div className="tabs">
        <button className={tab === 'item' ? 'on' : ''} onClick={() => setTab('item')}><Sparkles size={15} /> 1. AI Item Scan</button>
        <button className={tab === 'barcode' ? 'on' : ''} onClick={() => setTab('barcode')}><Barcode size={15} /> 1b. Barcode (Live)</button>
        <button className={tab === 'qr' ? 'on' : ''} onClick={() => setTab('qr')}><QrCode size={15} /> 2. Bin QR (Live)</button>
      </div>

      {manualItem && (
        <div className="ready-banner" style={{ borderLeftColor: BIN_RULES[manualItem.category].color }}>
          <span>
            Ready to bin: <b>{manualItem.name}</b> → <b>{t.bins[manualItem.category]}</b> ({manualItem.method})
          </span>
          {tab !== 'qr' && <button className="btn" onClick={() => setTab('qr')}>Scan Matching Bin QR →</button>}
        </div>
      )}

      {status && (
        <div className={`feedback-card ${status.kind === 'ok' ? 'ok-bg' : status.kind === 'no' ? 'no-bg' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {status.kind === 'ok' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span>{status.text}</span>
        </div>
      )}

      {offlineQueue.length > 0 && (
        <div className="box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span><WifiOff size={16} /> {offlineQueue.length} scan(s) queued offline.</span>
          <button className="btn" onClick={flushQueue}>Sync Now</button>
        </div>
      )}

      <div className="two" style={{ marginTop: 14 }}>
        <div className="box scan-panel">
          {tab === 'item' && (
            <>
              <h3>AI Waste Classifier {api.mode === 'mock' && <span className="chip on">Mock Mode</span>}</h3>
              {api.mode === 'mock' && (
                <p className="mut">
                  Test scenario (real backend ignores this):{' '}
                  <select value={aiScenario} onChange={(e) => setAiScenario(e.target.value)} className="inline-select">
                    <option value="dry">PET bottle (Dry)</option>
                    <option value="wet">Banana peel (Wet)</option>
                    <option value="hazardous">Bandage (Hazardous)</option>
                    <option value="ewaste">AA Battery (E-Waste)</option>
                    <option value="unsure">Low confidence (42%)</option>
                    <option value="spoof">Screen spoof detected</option>
                  </select>
                </p>
              )}
              <ItemPhotoCapture onCaptured={handlePhoto} />
              {preview && <img src={preview} alt="Captured item" className="preview-img" />}
              {busy && <p className="mut">Analyzing...</p>}
              {aiRes && (
                <div className="result-card" style={{ borderColor: BIN_RULES[aiRes.category].color }}>
                  <b>{aiRes.itemName}</b> — {Math.round(aiRes.confidence * 100)}% confident
                  <p><b>Bin:</b> {t.bins[aiRes.category]} ({BIN_RULES[aiRes.category].swmTag})</p>
                  <p className="mut">{aiRes.reason}</p>
                  <p className="mut"><b>Prep:</b> {aiRes.prepTip}</p>
                  <small className="mut">Source: {aiRes.source} • pHash: {aiRes.imageHash}</small>
                </div>
              )}
            </>
          )}

          {tab === 'barcode' && (
            <>
              <h3>Live Product Barcode Scanner</h3>
              <p className="mut">Hold any bottle/chips/Tetra Pak barcode to your webcam. Queries the live Open Food Facts API!</p>
              <WebcamScanner mode="barcode" onDecoded={handleBarcode} />
              {bcRes && (
                <div className="result-card" style={{ borderColor: BIN_RULES[bcRes.suggestedCategory].color }}>
                  <b>{bcRes.productName}</b> ({bcRes.barcode})
                  <p><b>Packaging:</b> {bcRes.packagingSummary}</p>
                  <p><b>Suggested bin:</b> {t.bins[bcRes.suggestedCategory]}</p>
                  <p className="mut">{bcRes.prepTip}</p>
                </div>
              )}
            </>
          )}

          {tab === 'qr' && (
            <>
              <h3>Live Bin QR Scanner</h3>
              <p className="mut">Generate a poster QR in the <b>Teacher</b> tab and scan with your webcam — or quick-test payloads below.</p>
              <WebcamScanner mode="qr" onDecoded={submitQr} />
              {api.mode === 'mock' && (
                <div className="quick-test">
                  <small className="mut">Quick-test bin QRs:</small>
                  <div className="btn-row" style={{ marginTop: 6 }}>
                    <button className="chip" onClick={() => submitQr('WV1:VIT-CANTEEN-DRY-01:0:demo7c4d')}>DRY Bin QR</button>
                    <button className="chip" onClick={() => submitQr('WV1:VIT-CANTEEN-WET-01:0:demo9a1b')}>WET Bin QR</button>
                    <button className="chip" onClick={() => submitQr('WV1:VIT-LAB-EW-01:0:demo6g8h')}>E-WASTE QR</button>
                    <button className="chip" onClick={() => submitQr('RANDOM-FAKE-QR')}>Fake QR</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="box">
          <h3>Recent Disposal Log</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Item</th><th>Bin</th><th>Status</th><th>Reward</th></tr>
              </thead>
              <tbody>
                {disposals.slice(0, 10).map((d) => (
                  <tr key={d.id}>
                    <td>{d.itemName}</td>
                    <td>{t.bins[d.binType]}</td>
                    <td><span className={`st ${d.status}`}>{d.status}</span></td>
                    <td>+{d.pointsAwarded} XP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
