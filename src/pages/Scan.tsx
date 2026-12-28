import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  Barcode,
  Sparkles,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Search as SearchIcon,
  RefreshCw,
} from 'lucide-react';
import { WebcamScanner } from '../components/WebcamScanner';
import { ItemPhotoCapture } from '../components/ItemPhotoCapture';
import { api } from '../services/api';
import { lookupProductBarcode, type BarcodeLookupResult } from '../services/barcode';
import { classifyImageOnDevice } from '../services/visionClassifier';
import { BIN_RULES } from '../data/binRules';
import { WASTE_ITEMS } from '../data/wasteItems';
import { CLASS_OPTIONS, useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import { playSuccess, playWrong } from '../utils/sound';
import type {
  BinCategory,
  BinRegistryItem,
  ClassifyWasteResponse,
  DisposalRecord,
  VerifyDisposalRequest,
} from '../types/contracts';

type Tab = 'item' | 'barcode' | 'qr';

export function Scan() {
  const {
    language,
    soundOn,
    usageMode,
    kioskClassId,
    setKioskClassId,
    setDisposals: syncStoreDisposals,
    addDisposal,
    reward,
    offlineQueue,
    enqueueOffline,
    clearQueueItem,
    pushToast,
  } = useAppStore();
  const t = useT(language);

  const [tab, setTab] = useState<Tab>('item');
  const [bins, setBins] = useState<BinRegistryItem[]>([]);
  const [disposals, setDisposals] = useState<DisposalRecord[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [aiRes, setAiRes] = useState<ClassifyWasteResponse | null>(null);
  const [aiLoadingMsg, setAiLoadingMsg] = useState('');
  const [bcRes, setBcRes] = useState<BarcodeLookupResult | null>(null);
  const [manualBarcode, setManualBarcode] = useState('');
  const [manualItemId, setManualItemId] = useState(WASTE_ITEMS[0].id);

  const [selectedItem, setSelectedItem] = useState<{
    name: string;
    category: BinCategory;
    method: 'qr+ai' | 'qr+barcode' | 'qr_only';
    confidence?: number;
    hash?: string;
  } | null>(null);

  const [status, setStatus] = useState<{ kind: 'ok' | 'no' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const activeScope = usageMode === 'home' ? 'home' : 'campus';
  const scopeBins = bins.filter((b) => b.scope === activeScope && b.active);
  const activeClass = CLASS_OPTIONS.find((c) => c.id === kioskClassId) ?? CLASS_OPTIONS[4];

  async function loadLive() {
    const [b, d] = await Promise.all([api.listBins(), api.listDisposals()]);
    setBins(b);
    setDisposals(d);
    syncStoreDisposals(d);
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.listBins(), api.listDisposals()]).then(([b, d]) => {
      if (cancelled) return;
      setBins(b);
      setDisposals(d);
      syncStoreDisposals(d);
    });
    return () => {
      cancelled = true;
    };
  }, [syncStoreDisposals]);

  async function handlePhoto(base64: string, previewUrl: string) {
    setPreview(previewUrl);
    setBusy(true);
    setAiRes(null);
    setStatus(null);
    setAiLoadingMsg('Loading on-device AI model (MobileNet v2) & analyzing photo...');
    try {
      const res = await classifyImageOnDevice(previewUrl);
      setAiRes(res);
      if (res.isScreenOrPhotoSpoof) {
        playWrong(soundOn);
        setStatus({ kind: 'no', text: `Possible screen/device detected: ${res.reason}` });
        setSelectedItem(null);
      } else {
        playSuccess(soundOn);
        setSelectedItem({
          name: res.itemName,
          category: res.category,
          method: 'qr+ai',
          confidence: res.confidence,
          hash: res.imageHash,
        });
        setStatus({
          kind: res.confidence >= 0.6 ? 'ok' : 'info',
          text:
            res.confidence >= 0.6
              ? `Real AI detected: ${res.itemName} (${Math.round(res.confidence * 100)}%). Now scan the matching Bin QR!`
              : `Low confidence (${Math.round(res.confidence * 100)}%). You can correct the item below before scanning the bin.`,
        });
      }
    } catch {
      // Honest offline fallback
      const fallback = await api.classifyWaste({ imageBase64: base64, cityProfile: 'PMC_PUNE' });
      setAiRes(fallback);
      setStatus({ kind: 'no', text: fallback.reason });
    } finally {
      setAiLoadingMsg('');
      setBusy(false);
    }
  }

  async function handleBarcode(code: string) {
    const clean = code.trim();
    if (!clean) return;
    setBusy(true);
    setStatus({ kind: 'info', text: `Querying live Open Food Facts API for barcode ${clean}...` });
    const res = await lookupProductBarcode(clean);
    setBcRes(res);
    setSelectedItem({
      name: res.productName,
      category: res.suggestedCategory,
      method: 'qr+barcode',
      confidence: res.found ? 0.92 : 0.5,
    });
    setStatus({
      kind: res.found ? 'ok' : 'info',
      text: res.found ? `Found live product: ${res.productName}` : `${res.productName} (${clean})`,
    });
    if (res.found) playSuccess(soundOn);
    setBusy(false);
  }

  function applyManualOverride(cat: BinCategory, label?: string) {
    const name = label ?? selectedItem?.name ?? 'Manually selected item';
    setSelectedItem({
      name,
      category: cat,
      method: 'qr+ai',
      confidence: 0.95,
      hash: selectedItem?.hash,
    });
    if (aiRes && aiRes.category !== cat) {
      void api.submitClassificationFeedback(aiRes.itemName, aiRes.category, cat);
      pushToast(`Thanks! Corrected to ${t.bins[cat]} & logged feedback.`, 'info');
    } else {
      pushToast(`Selected: ${name} → ${t.bins[cat]}`, 'info');
    }
  }

  async function submitQr(rawQr: string) {
    const payload: VerifyDisposalRequest = {
      qrRaw: rawQr,
      itemName: selectedItem?.name ?? 'Direct bin check-in',
      itemCategory: selectedItem?.category ?? 'dry',
      scanMethod: selectedItem?.method ?? 'qr_only',
      classId: activeClass.id,
      className: activeClass.name,
      confidence: selectedItem?.confidence,
      imageHash: selectedItem?.hash,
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
        await loadLive();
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
    await loadLive();
    setStatus({ kind: 'ok', text: 'Offline queue synced!' });
  }

  return (
    <section>
      <div className="section-head">
        <div>
          <h2>{t.titles.scan}</h2>
          <p className="mut" style={{ margin: 0 }}>
            <b>Mode:</b> {usageMode === 'home' ? 'Home (showing household bins)' : `School Kiosk (tagging ${activeClass.name})`} •{' '}
            <Link to="/search" style={{ color: 'var(--g)', fontWeight: 600 }}>
              <SearchIcon size={13} style={{ verticalAlign: 'middle' }} /> 100-Item Search
            </Link>
          </p>
        </div>

        {usageMode === 'kiosk' && (
          <label style={{ fontSize: 12, fontWeight: 600 }}>
            Active Class:{' '}
            <select
              className="inline-select"
              value={kioskClassId}
              onChange={(e) => setKioskClassId(e.target.value)}
            >
              {CLASS_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
      </div>

      {/* 2-Step Visual Progress Tracker */}
      <div className="step-tracker">
        <div className={`step-pill ${selectedItem ? 'done' : tab !== 'qr' ? 'active' : ''}`}>
          <span>1</span> Identify Item {selectedItem ? `✓ (${selectedItem.name})` : ''}
        </div>
        <div className="step-line" />
        <div className={`step-pill ${tab === 'qr' ? 'active' : ''}`}>
          <span>2</span> Scan {activeScope === 'home' ? 'Home' : 'Campus'} Bin QR
        </div>
      </div>

      <div className="tabs">
        <button className={tab === 'item' ? 'on' : ''} onClick={() => setTab('item')}><Sparkles size={15} /> 1. Real AI Photo Scan</button>
        <button className={tab === 'barcode' ? 'on' : ''} onClick={() => setTab('barcode')}><Barcode size={15} /> 1b. Live Barcode</button>
        <button className={tab === 'qr' ? 'on' : ''} onClick={() => setTab('qr')}><QrCode size={15} /> 2. Live Bin QR</button>
      </div>

      {selectedItem && (
        <div className="ready-banner" style={{ borderLeftColor: BIN_RULES[selectedItem.category].color }}>
          <span>
            Ready to bin: <b>{selectedItem.name}</b> → <b>{t.bins[selectedItem.category]}</b> ({selectedItem.method})
          </span>
          {tab !== 'qr' && <button className="btn" onClick={() => setTab('qr')}>Step 2: Scan Bin QR →</button>}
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
          <button className="btn" onClick={() => void flushQueue()}>Sync Now</button>
        </div>
      )}

      <div className="two" style={{ marginTop: 14 }}>
        <div className="box scan-panel">
          {tab === 'item' && (
            <>
              <h3>Real On-Device AI Classifier <span className="chip on">TF.js MobileNet v2</span></h3>
              <p className="mut" style={{ fontSize: 12 }}>
                Runs genuinely inside your browser with <b>real object recognition</b> & <b>real 64-bit perceptual duplicate hash (dHash)</b> — photos never leave your device!
              </p>
              <ItemPhotoCapture onCaptured={handlePhoto} />
              {preview && <img src={preview} alt="Captured item" className="preview-img" />}
              {busy && aiLoadingMsg && (
                <p className="mut" style={{ textAlign: 'center', marginTop: 10 }}>
                  <RefreshCw size={14} className="spin-fast" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  {aiLoadingMsg}
                </p>
              )}

              {aiRes && (
                <div className="result-card" style={{ borderColor: BIN_RULES[aiRes.category].color }}>
                  <b>{aiRes.itemName}</b> — {Math.round(aiRes.confidence * 100)}% confident
                  <p style={{ margin: '6px 0' }}><b>Bin:</b> {t.bins[aiRes.category]} ({BIN_RULES[aiRes.category].swmTag})</p>
                  <p className="mut" style={{ margin: '4px 0' }}>{aiRes.reason}</p>
                  <p className="mut" style={{ margin: '4px 0' }}><b>Prep:</b> {aiRes.prepTip}</p>

                  {aiRes.topPredictions && aiRes.topPredictions.length > 0 && (
                    <div className="pred-list">
                      <small className="mut"><b>Raw model guesses:</b></small>
                      {aiRes.topPredictions.slice(0, 4).map((p) => (
                        <div key={p.label} className="pred-row">
                          <span>{p.label}</span>
                          <span>{Math.round(p.probability * 100)}% {p.mappedCategory ? `→ ${p.mappedCategory.toUpperCase()}` : ''}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ marginTop: 10 }}>
                    <small className="mut">Wrong guess? Correct the category:</small>
                    <div className="btn-row" style={{ justifyContent: 'flex-start', marginTop: 6 }}>
                      {(['wet', 'dry', 'hazardous', 'ewaste'] as BinCategory[]).map((cat) => (
                        <button
                          key={cat}
                          className={`chip ${selectedItem?.category === cat ? 'on' : ''}`}
                          onClick={() => applyManualOverride(cat)}
                        >
                          {t.bins[cat]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <small className="mut" style={{ display: 'block', marginTop: 8 }}>
                    Engine: {aiRes.source} • dHash: <code>{aiRes.imageHash}</code>
                  </small>
                </div>
              )}

              <div className="quick-test">
                <small className="mut">Or pick manually from our 100-item catalog:</small>
                <div className="btn-row" style={{ marginTop: 6, justifyContent: 'flex-start' }}>
                  <select className="inline-select" value={manualItemId} onChange={(e) => setManualItemId(e.target.value)}>
                    {WASTE_ITEMS.map((item) => (
                      <option key={item.id} value={item.id}>{item.emoji} {item.name} ({item.category})</option>
                    ))}
                  </select>
                  <button
                    className="chip on"
                    onClick={() => {
                      const it = WASTE_ITEMS.find((x) => x.id === manualItemId);
                      if (it) applyManualOverride(it.category, it.name);
                    }}
                  >
                    Use Item
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'barcode' && (
            <>
              <h3>Live Product Barcode Scanner</h3>
              <p className="mut" style={{ fontSize: 12 }}>
                Hold a bottle/chips/Tetra Pak barcode to your webcam, upload a photo, or type any EAN-13 number below. Queries the live Open Food Facts API!
              </p>
              <WebcamScanner mode="barcode" onDecoded={handleBarcode} />

              <form
                className="inline-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleBarcode(manualBarcode);
                }}
              >
                <input
                  className="field"
                  value={manualBarcode}
                  onChange={(e) => setManualBarcode(e.target.value)}
                  placeholder="Enter barcode digits (e.g. 8901063162891)"
                />
                <button className="btn secondary" type="submit" disabled={busy || !manualBarcode.trim()}>
                  Lookup
                </button>
              </form>

              <div className="btn-row" style={{ marginTop: 8, justifyContent: 'flex-start' }}>
                <small className="mut">Try live samples:</small>
                <button className="chip" onClick={() => { setManualBarcode('8901725181130'); void handleBarcode('8901725181130'); }}>Bingo / ITC</button>
                <button className="chip" onClick={() => { setManualBarcode('8901058852424'); void handleBarcode('8901058852424'); }}>Maggi</button>
                <button className="chip" onClick={() => { setManualBarcode('5449000000996'); void handleBarcode('5449000000996'); }}>Coca-Cola Can</button>
              </div>

              {bcRes && (
                <div className="result-card" style={{ borderColor: BIN_RULES[bcRes.suggestedCategory].color }}>
                  <b>{bcRes.productName}</b> ({bcRes.barcode})
                  <p style={{ margin: '4px 0' }}><b>Packaging:</b> {bcRes.packagingSummary}</p>
                  <p style={{ margin: '4px 0' }}><b>Suggested bin:</b> {t.bins[bcRes.suggestedCategory]}</p>
                  <p className="mut" style={{ margin: 0 }}>{bcRes.prepTip}</p>
                </div>
              )}
            </>
          )}

          {tab === 'qr' && (
            <>
              <h3>Live Bin QR Scanner ({activeScope === 'home' ? 'Home' : 'Campus'} Bins)</h3>
              <p className="mut" style={{ fontSize: 12 }}>
                Scan a printed Bin QR from the Teacher Portal (or upload a saved poster screenshot) — verified against the live local bin registry & anti-cheat rules!
              </p>
              <WebcamScanner mode="qr" onDecoded={submitQr} />

              <div className="quick-test">
                <small className="mut">Simulate scanning an active <b>{activeScope}</b> bin (or fake QR):</small>
                <div className="btn-row" style={{ marginTop: 6 }}>
                  {scopeBins.map((b) => (
                    <button
                      key={b.binId}
                      className="chip"
                      style={{ borderColor: BIN_RULES[b.binType].color }}
                      onClick={() => void submitQr(b.qrPayload)}
                    >
                      {t.bins[b.binType]} ({b.binId.split('-').slice(-2).join('-')})
                    </button>
                  ))}
                  <button className="chip" onClick={() => void submitQr('RANDOM-FAKE-QR')}>Fake QR</button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="box">
          <h3>Live Disposal Log</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Item</th><th>Bin</th><th>Class</th><th>Status</th><th>XP</th></tr>
              </thead>
              <tbody>
                {disposals.slice(0, 12).map((d) => (
                  <tr key={d.id}>
                    <td>{d.itemName}</td>
                    <td>{t.bins[d.binType]}</td>
                    <td>{d.className ?? '—'}</td>
                    <td><span className={`st ${d.status}`}>{d.status}</span></td>
                    <td>+{d.pointsAwarded}</td>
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
