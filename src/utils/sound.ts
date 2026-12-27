// Zero-asset synthesized feedback tones via Web Audio API.
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function playTone(freq: number, dur: number, type: OscillatorType = 'sine', startOffset = 0, vol = 0.08) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + startOffset);
  gain.gain.setValueAtTime(vol, c.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + startOffset + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(c.currentTime + startOffset);
  osc.stop(c.currentTime + startOffset + dur);
}

export function playSuccess(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.12, 'triangle', 0, 0.09);
  playTone(659.25, 0.16, 'triangle', 0.07, 0.09);
}

export function playWrong(enabled: boolean) {
  if (!enabled) return;
  playTone(220, 0.18, 'sawtooth', 0, 0.05);
  playTone(174.61, 0.22, 'sawtooth', 0.09, 0.04);
}

export function playFanfare(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0, 0.09);
  playTone(659.25, 0.14, 'triangle', 0.1, 0.09);
  playTone(783.99, 0.18, 'triangle', 0.2, 0.1);
  playTone(1046.5, 0.3, 'triangle', 0.32, 0.11);
}
