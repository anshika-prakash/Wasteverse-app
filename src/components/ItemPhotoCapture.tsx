import { useRef, useState } from 'react';
import { Camera, Upload } from 'lucide-react';

interface Props {
  onCaptured: (base64Jpeg: string, previewUrl: string) => void;
}

function resizeImageToJpegBase64(source: HTMLImageElement | HTMLVideoElement, maxSide = 768): { base64: string; url: string } {
  const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, w, h);
  const url = canvas.toDataURL('image/jpeg', 0.72);
  return { base64: url.split(',')[1], url };
}

export function ItemPhotoCapture({ onCaptured }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [live, setLive] = useState(false);
  const [err, setErr] = useState('');

  async function startCam() {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setLive(true);
    } catch {
      setErr('Webcam unavailable or blocked. Use "Upload Test Photo" instead.');
    }
  }

  function stopCam() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
  }

  function snap() {
    if (!videoRef.current) return;
    const { base64, url } = resizeImageToJpegBase64(videoRef.current);
    stopCam();
    onCaptured(base64, url);
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const { base64, url } = resizeImageToJpegBase64(img);
        onCaptured(base64, url);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="scanner-box">
      <video ref={videoRef} playsInline muted style={{ display: live ? 'block' : 'none', width: '100%', maxWidth: 360, borderRadius: 12, margin: '0 auto 12px' }} />
      <div className="btn-row">
        {!live ? (
          <button className="btn" onClick={startCam}>
            <Camera size={16} /> Open Webcam
          </button>
        ) : (
          <>
            <button className="btn lime" onClick={snap}>Capture Item</button>
            <button className="btn secondary" onClick={stopCam}>Cancel</button>
          </>
        )}
        <label className="btn secondary" style={{ cursor: 'pointer' }}>
          <Upload size={16} /> Upload Test Photo
          <input type="file" accept="image/*" hidden onChange={onFile} />
        </label>
      </div>
      {err && <p className="msg no">{err}</p>}
    </div>
  );
}