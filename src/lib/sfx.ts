type SoundKind = "hover" | "open" | "close" | "toggle";

let context: AudioContext | null = null;
let enabled = false;
let lastHover = 0;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
  if (value) audio();
}

const tones: Record<SoundKind, { freq: number; to: number; duration: number; volume: number }> = {
  hover: { freq: 1180, to: 1180, duration: 0.045, volume: 0.018 },
  open: { freq: 520, to: 760, duration: 0.14, volume: 0.03 },
  close: { freq: 380, to: 260, duration: 0.12, volume: 0.022 },
  toggle: { freq: 720, to: 980, duration: 0.09, volume: 0.025 },
};

export function playSound(kind: SoundKind) {
  if (!enabled) return;
  const now = performance.now();
  if (kind === "hover") {
    if (now - lastHover < 90) return;
    lastHover = now;
  }
  const ctx = audio();
  if (!ctx) return;
  const tone = tones[kind];
  const start = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = kind === "open" ? "triangle" : "sine";
  oscillator.frequency.setValueAtTime(tone.freq, start);
  oscillator.frequency.exponentialRampToValueAtTime(tone.to, start + tone.duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(tone.volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + tone.duration + 0.02);
}
