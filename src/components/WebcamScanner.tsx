import { useEffect, useId, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, CameraOff, Upload } from 'lucide-react';

interface Props {
  mode: 'qr' | 'barcode';
  onDecoded: (value: string) => void;
}

export function WebcamScanner({ mode, onDecoded }: Props) {
  const reactId = useId().replace(/:/g, '');
  const containerId = `wv-scan-${mode}-${reactId}`;
  const [active, setActive] = useState(false);
  const [err, setErr] = useState('');
  const [scanner, setScanner] = useState<Html5Qrcode | null>(null);

  useEffect(() => {
    return () => {
      if (scanner && scanner.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, [scanner]);

  async function start() {
    setErr('');
    try {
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
      const inst = new Html5Qrcode(containerId, { formatsToSupport: formats, verbose: false });
      setScanner(inst);
      setActive(true);

      await inst.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: mode === 'qr' ? { width: 220, height: 220 } : { width: 260, height: 120 } },
        (decodedText) => {
          inst.stop().catch(() => {});
          setActive(false);
          onDecoded(decodedText);
        },
        () => {},
      );
    } catch (e) {
      setActive(false);
      setErr(e instanceof Error ? `Camera error: ${e.message}` : 'Camera permission denied or unavailable.');
    }
  }

  async function stop() {
    if (scanner && scanner.isScanning) {
      await scanner.stop().catch(() => {});
    }
    setActive(false);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    try {
      const inst = new Html5Qrcode(containerId, { verbose: false });
      const result = await inst.scanFile(file, false);
      onDecoded(result);
    } catch {
      setErr('Could not detect a clear code in that image. Try cropping closer or better lighting.');
    }
  }

  return (
    <div className="scanner-box">
      <div id={containerId} className="scanner-viewport" />
      <div className="btn-row">
        {!active ? (
          <button className="btn" onClick={start}>
            <Camera size={16} /> Start Webcam ({mode === 'qr' ? 'QR' : 'Barcode'})
          </button>
        ) : (
          <button className="btn secondary" onClick={stop}>
            <CameraOff size={16} /> Stop Camera
          </button>
        )}
        <label className="btn secondary" style={{ cursor: 'pointer' }}>
          <Upload size={16} /> Test from Image
          <input type="file" accept="image/*" hidden onChange={onFile} />
        </label>
      </div>
      {err && <p className="msg no">{err}</p>}
    </div>
  );
}