// ─────────────────────────────────────────────────────────────
// Sound engine — every effect is synthesised live with the Web
// Audio API (original, no licensed samples needed). Nothing plays
// until the player turns sound on: browsers block autoplay and the
// brief asks us never to force audio.
// ─────────────────────────────────────────────────────────────

export type Sfx =
  | 'click' | 'hover' | 'ring' | 'notify' | 'scan' | 'alarm' | 'fail'
  | 'success' | 'achievement' | 'levelup' | 'reveal' | 'shield' | 'tick' | 'whoosh';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private ambientGain: GainNode | null = null;
  private ringTimer: number | null = null;
  enabled = false;
  volume = 0.7;
  music = true;

  private ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  configure(opts: { enabled: boolean; volume: number; music: boolean }) {
    this.enabled = opts.enabled;
    this.volume = opts.volume;
    this.music = opts.music;
    if (this.master) this.master.gain.value = opts.volume;
    if (!opts.enabled) { this.stopAmbient(); this.stopRing(); }
    else if (opts.music) this.startAmbient();
    else this.stopAmbient();
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.2, delay = 0, slideTo?: number) {
    const ctx = this.ensure(); if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  private noise(dur: number, gain = 0.15, delay = 0, filterFreq = 1200, sweepTo?: number) {
    const ctx = this.ensure(); if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4;
    f.frequency.setValueAtTime(filterFreq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  }

  play(name: Sfx) {
    if (!this.enabled) return;
    switch (name) {
      case 'click': this.tone(880, 0.06, 'triangle', 0.08); break;
      case 'hover': this.tone(1400, 0.03, 'sine', 0.025); break;
      case 'tick': this.tone(2000, 0.03, 'square', 0.03); break;
      case 'notify': this.tone(988, 0.12, 'sine', 0.15); this.tone(1319, 0.2, 'sine', 0.12, 0.1); break;
      case 'ring': // one ring burst: dual-tone trill, like a modern handset
        for (let i = 0; i < 6; i++) { this.tone(1046, 0.07, 'sine', 0.12, i * 0.09); this.tone(1318, 0.07, 'sine', 0.08, i * 0.09 + 0.045); }
        break;
      case 'scan': this.noise(1.2, 0.08, 0, 300, 5000); this.tone(220, 1.2, 'sawtooth', 0.03, 0, 880); break;
      case 'alarm': for (let i = 0; i < 4; i++) { this.tone(880, 0.18, 'square', 0.07, i * 0.36); this.tone(620, 0.18, 'square', 0.07, i * 0.36 + 0.18); } break;
      case 'fail': this.tone(392, 0.25, 'sawtooth', 0.1); this.tone(330, 0.3, 'sawtooth', 0.1, 0.22); this.tone(196, 0.7, 'sawtooth', 0.12, 0.48, 110); this.noise(0.6, 0.08, 0.45, 200); break;
      case 'success': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, i * 0.08)); break;
      case 'achievement': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.1, i * 0.07)); this.tone(2093, 0.8, 'sine', 0.05, 0.3); break;
      case 'levelup': [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.1, i * 0.07)); break;
      case 'shield': this.tone(180, 0.9, 'sine', 0.15, 0, 520); this.noise(0.9, 0.05, 0, 800, 3000); break;
      case 'whoosh': this.noise(0.5, 0.1, 0, 400, 3000); break;
      case 'reveal':
        this.tone(55, 4, 'sine', 0.25); this.tone(82.4, 4, 'sine', 0.12, 0.5);
        this.tone(110, 3.5, 'triangle', 0.06, 1); this.tone(164.8, 3, 'sine', 0.05, 1.5);
        this.noise(3, 0.04, 0.2, 200, 2000); break;
    }
  }

  startRing() {
    if (!this.enabled) return;
    this.stopRing();
    this.play('ring');
    this.ringTimer = window.setInterval(() => this.play('ring'), 2200);
  }
  stopRing() { if (this.ringTimer) { clearInterval(this.ringTimer); this.ringTimer = null; } }

  // Suspense bed: two detuned low drones + slow filtered noise swell.
  startAmbient() {
    const ctx = this.ensure(); if (!ctx || !this.master || this.ambientNodes.length) return;
    const g = ctx.createGain(); g.gain.value = 0; g.connect(this.master);
    g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 3);
    this.ambientGain = g;
    [55, 55.6, 82.4].forEach((f) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.05;
      const lg = ctx.createGain(); lg.gain.value = 0.6;
      lfo.connect(lg); lg.connect(o.detune);
      o.connect(g); o.start(); lfo.start();
      this.ambientNodes.push(o, lfo);
    });
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const ng = ctx.createGain(); ng.gain.value = 0.18;
    n.connect(f); f.connect(ng); ng.connect(g); n.start();
    this.ambientNodes.push(n);
  }
  stopAmbient() {
    const ctx = this.ctx;
    if (ctx && this.ambientGain) {
      const g = this.ambientGain; const nodes = this.ambientNodes;
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      setTimeout(() => { nodes.forEach((n) => { try { (n as OscillatorNode).stop(); } catch { /* already stopped */ } }); g.disconnect(); }, 900);
    }
    this.ambientNodes = []; this.ambientGain = null;
  }
  duckAmbient(on: boolean) {
    if (this.ctx && this.ambientGain) this.ambientGain.gain.linearRampToValueAtTime(on ? 0.0001 : 0.06, this.ctx.currentTime + 1.2);
  }
}

export const sound = new SoundEngine();

// ─────────────────────────────────────────────────────────────
// Character voices. Every caller line is spoken with the browser's
// speech synthesiser — which is itself a synthetic voice. That's
// deliberate and disclosed to the player.
// ─────────────────────────────────────────────────────────────

export type VoiceProfile = { pitch: number; rate: number; gender?: 'f' | 'm'; seed?: number };

let voicesCache: SpeechSynthesisVoice[] = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return [];
  const v = window.speechSynthesis.getVoices();
  if (v.length) voicesCache = v;
  return voicesCache;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => loadVoices();
}

const FEMALE_HINTS = /female|woman|samantha|victoria|karen|moira|tessa|zira|aria|jenny|libby|sonia|natasha|serena|fiona|veena|heera|neerja|google uk english female|google us english/i;
const MALE_HINTS = /male|man|daniel|alex|fred|david|mark|guy|ryan|thomas|rishi|ravi|prabhat|google uk english male/i;

export function englishVoices() {
  return loadVoices().filter((v) => v.lang?.toLowerCase().startsWith('en'));
}

export function pickVoice(p: VoiceProfile): SpeechSynthesisVoice | undefined {
  const all = englishVoices(); if (!all.length) return undefined;
  const pool = p.gender === 'f' ? all.filter((v) => FEMALE_HINTS.test(v.name) && !/\bmale\b/i.test(v.name))
    : p.gender === 'm' ? all.filter((v) => MALE_HINTS.test(v.name) && !/female/i.test(v.name)) : all;
  const list = pool.length ? pool : all;
  return list[(p.seed ?? 0) % list.length];
}

export const speech = {
  supported: typeof window !== 'undefined' && 'speechSynthesis' in window,
  enabled: false,
  volume: 0.9,
  speak(text: string, p: VoiceProfile, cb?: { onStart?: () => void; onEnd?: () => void; onBoundary?: () => void }, force = false) {
    if (!this.supported || (!this.enabled && !force)) { cb?.onEnd?.(); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(p); if (v) u.voice = v;
    u.pitch = p.pitch; u.rate = p.rate; u.volume = this.volume;
    u.onstart = () => cb?.onStart?.();
    u.onend = () => cb?.onEnd?.();
    u.onerror = () => cb?.onEnd?.();
    u.onboundary = () => cb?.onBoundary?.();
    window.speechSynthesis.speak(u);
  },
  speakWith(text: string, voice: SpeechSynthesisVoice | undefined, pitch: number, rate: number, cb?: { onStart?: () => void; onEnd?: () => void }) {
    if (!this.supported) { cb?.onEnd?.(); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.pitch = pitch; u.rate = rate; u.volume = this.volume;
    u.onstart = () => cb?.onStart?.(); u.onend = () => cb?.onEnd?.(); u.onerror = () => cb?.onEnd?.();
    window.speechSynthesis.speak(u);
  },
  pause() { if (this.supported) window.speechSynthesis.pause(); },
  resume() { if (this.supported) window.speechSynthesis.resume(); },
  stop() { if (this.supported) window.speechSynthesis.cancel(); },
};
