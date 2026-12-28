import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Upload } from 'lucide-react';

interface Props {
  onCaptured: (base64Jpeg: string, previewUrl: string) => void;
}

function resizeImageToJpegBase64(source: HTMLImageElement | HTMLVideoElement, maxSide = 768): { base64: string; url: string } {
  const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  const scale = Math.min(1, maxSide / Math.max(1, Math.max(srcW, srcH)));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, w, h);
  const url = canvas.toDataURL('image/jpeg', 0.78);
  return { base64: url.split(',')[1], url };
}

export function ItemPhotoCapture({ onCaptured }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [live, setLive] = useState(false);
  const [err, setErr] = useState('');

  function stopCam() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setLive(false);
  }

  useEffect(() => {
    return () => stopCam();
  }, []);

  async function startCam() {
    setErr('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErr('Webcam API unavailable in this browser. Use "Upload Photo" instead.');
      return;
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      } catch {
        // Fallback for laptop webcams that reject facingMode: 'environment'
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setLive(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (/NotAllowed|Permission/i.test(msg)) {
        setErr('Camera permission denied. Allow camera access in your browser address bar, or use "Upload Photo".');
      } else {
        setErr('Webcam unavailable or busy in another tab. Use "Upload Photo" instead.');
      }
    }
  }

  function snap() {
    if (!videoRef.current || !videoRef.current.videoWidth) return;
    const { base64, url } = resizeImageToJpegBase64(videoRef.current);
    stopCam();
    onCaptured(base64, url);
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    stopCam();
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const { base64, url } = resizeImageToJpegBase64(img);
        onCaptured(base64, url);
      };
      img.onerror = () => setErr('Could not read that image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="scanner-box">
      <div className={`scanner-viewport ${live ? 'is-live' : ''}`}>
        <video
          ref={videoRef}
          playsInline
          muted
          style={{ display: live ? 'block' : 'none', width: '100%', borderRadius: 12 }}
        />
        {!live && (
          <div className="scanner-placeholder">
            <Camera size={28} />
            <span>Snap a live photo or upload a waste photo to classify with on-device AI</span>
          </div>
        )}
      </div>

      <div className="btn-row">
        {!live ? (
          <button className="btn" onClick={() => void startCam()}>
            <Camera size={16} /> Open Webcam
          </button>
        ) : (
          <>
            <button className="btn lime" onClick={snap}>Capture Photo</button>
            <button className="btn secondary" onClick={stopCam}><CameraOff size={16} /> Cancel</button>
          </>
        )}
        <label className="btn secondary" style={{ cursor: 'pointer' }}>
          <Upload size={16} /> Upload Photo
          <input type="file" accept="image/*" hidden onChange={onFile} />
        </label>
      </div>
      {err && <p className="msg no">{err}</p>}
    </div>
  );
}
