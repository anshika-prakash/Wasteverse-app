import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats, type CameraDevice } from 'html5-qrcode';
import { Camera, CameraOff, Upload, RefreshCw } from 'lucide-react';

interface Props {
  mode: 'qr' | 'barcode';
  onDecoded: (value: string) => void;
}

export function WebcamScanner({ mode, onDecoded }: Props) {
  const reactId = useId().replace(/:/g, '');
  const containerId = `wv-scan-${mode}-${reactId}`;
  const fileContainerId = `wv-scan-file-${mode}-${reactId}`;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const busyRef = useRef(false);

  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCamId, setSelectedCamId] = useState('');
  const [err, setErr] = useState('');

  async function safeStop() {
    const inst = scannerRef.current;
    if (!inst) {
      setActive(false);
      return;
    }
    try {
      if (inst.isScanning) {
        await inst.stop();
      }
    } catch {
      // ignore stop race
    }
    try {
      inst.clear();
    } catch {
      // ignore clear error
    }
    scannerRef.current = null;
    setActive(false);
  }

  useEffect(() => {
    return () => {
      void safeStop();
    };
  }, []);

  // Re-stopping if mode changes while mounted
  useEffect(() => {
    void safeStop();
  }, [mode]);

  async function refreshCameras(): Promise<string | null> {
    try {
      const list = await Html5Qrcode.getCameras();
      setCameras(list);
      if (list.length === 0) return null;
      const rear = list.find((c) => /back|rear|environment/i.test(c.label));
      const pick = selectedCamId && list.some((c) => c.id === selectedCamId)
        ? selectedCamId
        : (rear ?? list[0]).id;
      setSelectedCamId(pick);
      return pick;
    } catch {
      return null;
    }
  }

  async function start(overrideCamId?: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setStarting(true);
    setErr('');

    try {
      await safeStop();

      const formats =
        mode === 'qr'
          ? [Html5QrcodeSupportedFormats.QR_CODE]
          : [
              Html5QrcodeSupportedFormats.EAN_13,
              Html5QrcodeSupportedFormats.EAN_8,
              Html5QrcodeSupportedFormats.UPC_A,
              Html5QrcodeSupportedFormats.UPC_E,
              Html5QrcodeSupportedFormats.CODE_128,
            ];

      const camId = overrideCamId || (await refreshCameras());
      const inst = new Html5Qrcode(containerId, { formatsToSupport: formats, verbose: false });
      scannerRef.current = inst;

      const cameraConfig: string | MediaTrackConstraints = camId
        ? camId
        : { facingMode: 'ideal' in ({} as MediaTrackConstraints) ? 'environment' : 'user' };

      const config = {
        fps: 10,
        qrbox: mode === 'qr' ? { width: 220, height: 220 } : { width: 260, height: 120 },
        aspectRatio: 1.33,
      };

      const onSuccess = (decodedText: string) => {
        void safeStop();
        onDecoded(decodedText);
      };

      try {
        await inst.start(camId ? cameraConfig : { facingMode: 'environment' }, config, onSuccess, () => {});
      } catch {
        // Fallback for Windows laptops whose webcam rejects facingMode: 'environment'
        await inst.start(camId ?? { facingMode: 'user' }, config, onSuccess, () => {});
      }

      setActive(true);
    } catch (e) {
      await safeStop();
      const msg = e instanceof Error ? e.message : String(e);
      if (/NotAllowedError|Permission/i.test(msg)) {
        setErr('Camera permission denied. Click the lock/camera icon in your browser address bar, allow Camera, and retry — or use "Upload Image".');
      } else if (/NotFoundError|no camera/i.test(msg)) {
        setErr('No webcam detected on this device. Use "Upload Image" (or type a barcode manually).');
      } else {
        setErr(`Camera error: ${msg}. You can also use "Upload Image".`);
      }
    } finally {
      setStarting(false);
      busyRef.current = false;
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    await safeStop();

    const fileScanner = new Html5Qrcode(fileContainerId, { verbose: false });
    try {
      const result = await fileScanner.scanFile(file, false);
      onDecoded(result);
    } catch {
      setErr(
        mode === 'qr'
          ? 'Could not detect a QR code in that image. Try cropping closer to the black/white square.'
          : 'Could not detect a barcode in that image. Ensure sharp focus and bright lighting, or enter the digits manually below.',
      );
    } finally {
      try {
        fileScanner.clear();
      } catch {
        // ignore
      }
    }
  }

  return (
    <div className="scanner-box">
      <div id={containerId} className={`scanner-viewport ${active ? 'is-live' : ''}`}>
        {!active && !starting && (
          <div className="scanner-placeholder">
            <Camera size={28} />
            <span>{mode === 'qr' ? 'Webcam QR preview appears here' : 'Webcam Barcode preview appears here'}</span>
          </div>
        )}
      </div>
      {/* Dedicated hidden element so file scanning never collides with live webcam container */}
      <div id={fileContainerId} style={{ display: 'none' }} />

      {cameras.length > 1 && (
        <div className="cam-select-row">
          <select
            className="inline-select"
            value={selectedCamId}
            aria-label="Select camera"
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedCamId(nextId);
              if (active) void start(nextId);
            }}
          >
            {cameras.map((c, idx) => (
              <option key={c.id} value={c.id}>
                {c.label || `Camera ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="btn-row">
        {!active ? (
          <button className="btn" disabled={starting} onClick={() => void start()}>
            {starting ? <RefreshCw size={16} className="spin-fast" /> : <Camera size={16} />}
            {starting ? 'Starting...' : `Start Webcam (${mode === 'qr' ? 'QR' : 'Barcode'})`}
          </button>
        ) : (
          <button className="btn secondary" onClick={() => void safeStop()}>
            <CameraOff size={16} /> Stop Camera
          </button>
        )}
        <label className="btn secondary" style={{ cursor: 'pointer' }}>
          <Upload size={16} /> Upload Image
          <input type="file" accept="image/*" hidden onChange={onFile} />
        </label>
      </div>
      {err && <p className="msg no">{err}</p>}
    </div>
  );
}
