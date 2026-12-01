"use client";

/**
 * Procedural Web Audio synthesizer for ArchiSpace:
 * 1. Minimalistic Nothing-OS-inspired UI micro-acoustics across interactive elements
 * 2. Generative Lo-Fi / Rain-on-Glass Ambient Focus Synth with real low-pass case-occlusion muffling
 * 3. Controlled globally by opening/closing the 3D Nothing Ear case!
 */

const STORAGE_KEY = "archispace:ear-sfx-enabled";
const EVENT_NAME = "archispace:ear-sfx-change";
const FOCUS_EVENT = "archispace:focus-synth-change";

let sharedCtx: AudioContext | null = null;
let cachedEnabled: boolean | null = null;
let focusWanted = false;

type FocusGraph = {
  masterGain: GainNode;
  lowpass: BiquadFilterNode;
  oscs: OscillatorNode[];
  noiseSource: AudioBufferSourceNode;
  chordTimer: ReturnType<typeof setInterval>;
};

let activeFocusGraph: FocusGraph | null = null;

export function getEarCaseAudioEnabled(): boolean {
  if (typeof window === "undefined") return true;
  if (cachedEnabled !== null) return cachedEnabled;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cachedEnabled = raw === null ? true : raw === "1";
  } catch {
    cachedEnabled = true;
  }
  return cachedEnabled;
}

export function getFocusSynthActive(): boolean {
  return focusWanted;
}

export function subscribeFocusSynth(handler: (wanted: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (e: Event) => {
    const ce = e as CustomEvent<boolean>;
    handler(Boolean(ce.detail));
  };
  window.addEventListener(FOCUS_EVENT, listener);
  return () => window.removeEventListener(FOCUS_EVENT, listener);
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

const CHORDS: number[][] = [
  [130.81, 164.81, 196.0, 246.94, 293.66], // Cmaj9
  [110.0, 164.81, 196.0, 246.94, 261.63],  // Am9
  [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
  [146.83, 196.0, 246.94, 293.66, 329.63], // G6/9
];

function startFocusGraph() {
  if (activeFocusGraph) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.setValueAtTime(140, now);
  lowpass.Q.setValueAtTime(0.8, now);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);

  lowpass.connect(masterGain);
  masterGain.connect(ctx.destination);

  // Warm detuned ambient Rhodes-like sine/triangle voices
  const oscs: OscillatorNode[] = [];
  CHORDS[0].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const vGain = ctx.createGain();
    osc.type = idx % 2 === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime((idx - 2) * 4.5, now);
    vGain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.12, now);
    osc.connect(vGain);
    vGain.connect(lowpass);
    osc.start(now);
    oscs.push(osc);
  });

  // Soft filtered pink-noise Bengaluru rain-on-glass bed
  const bufLen = ctx.sampleRate * 2;
  const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const out = noiseBuf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < bufLen; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    out[i] = (b0 + b1 + b2 + white * 0.1848) * 0.035;
  }
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noiseBuf;
  noiseSource.loop = true;
  const rainGain = ctx.createGain();
  rainGain.gain.setValueAtTime(0.28, now);
  noiseSource.connect(rainGain);
  rainGain.connect(lowpass);
  noiseSource.start(now);

  let chordIdx = 0;
  const chordTimer = setInterval(() => {
    if (!sharedCtx || !activeFocusGraph) return;
    chordIdx = (chordIdx + 1) % CHORDS.length;
    const t = sharedCtx.currentTime;
    CHORDS[chordIdx].forEach((f, idx) => {
      oscs[idx]?.frequency.exponentialRampToValueAtTime(f, t + 1.8);
    });
  }, 5400);

  activeFocusGraph = { masterGain, lowpass, oscs, noiseSource, chordTimer };

  if (getEarCaseAudioEnabled()) {
    lowpass.frequency.exponentialRampToValueAtTime(1650, now + 0.45);
    masterGain.gain.linearRampToValueAtTime(0.055, now + 0.5);
  }
}

function stopFocusGraph() {
  if (!activeFocusGraph || !sharedCtx) return;
  const g = activeFocusGraph;
  activeFocusGraph = null;
  clearInterval(g.chordTimer);
  const now = sharedCtx.currentTime;
  try {
    g.lowpass.frequency.exponentialRampToValueAtTime(110, now + 0.22);
    g.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    setTimeout(() => {
      g.oscs.forEach((o) => {
        try { o.stop(); } catch {}
      });
      try { g.noiseSource.stop(); } catch {}
      try { g.masterGain.disconnect(); } catch {}
    }, 280);
  } catch {
    // ignore cleanup races
  }
}

function syncFocusMufflingWithEarCase(earOpen: boolean) {
  if (!focusWanted) return;
  if (earOpen) {
    if (!activeFocusGraph) {
      startFocusGraph();
    } else if (sharedCtx) {
      const now = sharedCtx.currentTime;
      activeFocusGraph.lowpass.frequency.cancelScheduledValues(now);
      activeFocusGraph.masterGain.gain.cancelScheduledValues(now);
      activeFocusGraph.lowpass.frequency.setValueAtTime(140, now);
      activeFocusGraph.lowpass.frequency.exponentialRampToValueAtTime(1650, now + 0.38);
      activeFocusGraph.masterGain.gain.linearRampToValueAtTime(0.055, now + 0.4);
    }
  } else if (activeFocusGraph && sharedCtx) {
    // Smooth low-pass muffle down to silence like sealing earbuds inside polycarbonate case!
    const now = sharedCtx.currentTime;
    activeFocusGraph.lowpass.frequency.cancelScheduledValues(now);
    activeFocusGraph.masterGain.gain.cancelScheduledValues(now);
    activeFocusGraph.lowpass.frequency.exponentialRampToValueAtTime(105, now + 0.24);
    activeFocusGraph.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.28);
  }
}

export function setFocusSynthActive(next: boolean) {
  focusWanted = next;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<boolean>(FOCUS_EVENT, { detail: next }));
  }
  if (next) {
    startFocusGraph();
  } else {
    stopFocusGraph();
  }
}

export function setEarCaseAudioEnabled(next: boolean, playLatchFeedback = true) {
  cachedEnabled = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent<boolean>(EVENT_NAME, { detail: next }));
  }
  syncFocusMufflingWithEarCase(next);
  if (playLatchFeedback) {
    playCaseLatch(next, true);
  }
}

export function subscribeEarCaseAudio(handler: (enabled: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (e: Event) => {
    const ce = e as CustomEvent<boolean>;
    handler(Boolean(ce.detail));
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}

export function playUiClick() {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1120, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.018);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.022, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.024);
}

export function playUiModal(opening: boolean) {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(opening ? 480 : 680, now);
  osc.frequency.exponentialRampToValueAtTime(opening ? 760 : 390, now + 0.055);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.024, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

export function playTerminalKey(isEnter = false) {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = isEnter ? "triangle" : "sine";
  osc.frequency.setValueAtTime(isEnter ? 660 : 1480, now);
  osc.frequency.exponentialRampToValueAtTime(isEnter ? 990 : 520, now + (isEnter ? 0.04 : 0.012));

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(isEnter ? 0.028 : 0.012, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (isEnter ? 0.045 : 0.014));

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + (isEnter ? 0.05 : 0.016));
}

export function playLampSwitch(turningOn: boolean) {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(turningOn ? 720 : 940, now);
  osc.frequency.exponentialRampToValueAtTime(turningOn ? 1180 : 410, now + 0.032);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.026, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

export function playArchiveToggle(enabling: boolean) {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = "sine";
  osc2.type = "triangle";

  if (enabling) {
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.22);
    osc2.frequency.setValueAtTime(330, now + 0.05);
    osc2.frequency.exponentialRampToValueAtTime(1320, now + 0.28);
  } else {
    osc1.frequency.setValueAtTime(740, now);
    osc1.frequency.exponentialRampToValueAtTime(185, now + 0.22);
    osc2.frequency.setValueAtTime(980, now);
    osc2.frequency.exponentialRampToValueAtTime(240, now + 0.24);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.31);
  osc2.stop(now + 0.31);
}

export function playCaseLatch(opening: boolean, forcePlay = false) {
  if (!forcePlay && !getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(opening ? 540 : 860, now);
  osc.frequency.exponentialRampToValueAtTime(opening ? 1240 : 240, now + 0.055);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.045, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);

  if (opening) {
    const pair = ctx.createOscillator();
    const pairGain = ctx.createGain();
    pair.type = "sine";
    pair.frequency.setValueAtTime(1046.5, now + 0.065);
    pair.frequency.exponentialRampToValueAtTime(1318.5, now + 0.16);
    pairGain.gain.setValueAtTime(0.0001, now + 0.065);
    pairGain.gain.linearRampToValueAtTime(0.028, now + 0.08);
    pairGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    pair.connect(pairGain);
    pairGain.connect(ctx.destination);
    pair.start(now + 0.065);
    pair.stop(now + 0.19);
  }
}

export function playStepperChirp() {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  [390, 490, 620].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = now + idx * 0.04;
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.022, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.036);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.04);
  });
}

export function playHudTick() {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.032);

  gain.gain.setValueAtTime(0.03, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

const GLYPH_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function playGlyphChime(padIndex = 0) {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freq = GLYPH_NOTES[Math.abs(padIndex) % GLYPH_NOTES.length];

  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  overtone.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  overtone.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.042, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

  osc.connect(gain);
  overtone.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + 0.23);
  overtone.stop(now + 0.14);
}

export function playGlyphCascade() {
  if (!getEarCaseAudioEnabled()) return;
  [0, 2, 3, 5].forEach((noteIdx, i) => {
    setTimeout(() => playGlyphChime(noteIdx), i * 65);
  });
}

export function playCameraSwoosh() {
  if (!getEarCaseAudioEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(540, now + 0.08);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.02, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.095);
}
