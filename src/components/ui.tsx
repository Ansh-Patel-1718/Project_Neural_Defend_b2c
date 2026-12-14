import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { sound } from '../lib/sound';

// ---------- tiny hash router ----------
export type Route = 'lobby' | 'banking' | 'arena' | 'voice' | 'powerups' | 'forensics' | 'visual' | 'observatory' | 'dashboard' | 'leaderboard' | 'technology' | 'reveal' | 'studio' | 'rush';
const ROUTES: Route[] = ['lobby', 'banking', 'arena', 'voice', 'powerups', 'forensics', 'visual', 'observatory', 'dashboard', 'leaderboard', 'technology', 'reveal', 'studio', 'rush'];
const parse = (): Route => { const h = window.location.hash.replace('#/', '').replace('#', '').split('?')[0] as Route; return ROUTES.includes(h) ? h : 'lobby'; };
export function useRoute() {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => { const f = () => { setRoute(parse()); window.scrollTo({ top: 0 }); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return route;
}
export const go = (r: Route, q = '') => { sound.play('whoosh'); window.location.hash = '#/' + r + (q ? '?' + q : ''); };
export const routeParam = (k: string) => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get(k);

// ---------- typewriter ----------
export function useTyped(text: string, speed = 18, enabled = true) {
  const [out, setOut] = useState(enabled ? '' : text);
  useEffect(() => {
    if (!enabled) { setOut(text); return; }
    setOut(''); let i = 0;
    const id = setInterval(() => { i += 2; setOut(text.slice(0, i)); if (i >= text.length) clearInterval(id); }, speed);
    return () => clearInterval(id);
  }, [text, speed, enabled]);
  return out;
}

// ---------- page header ----------
export function PageHeader({ label, title, sub, accent = '#875CFF', children }: { label: string; title: string; sub?: string; accent?: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="label mb-3 flex items-center gap-2" style={{ color: accent }}>
          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />{label}
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight md:text-5xl"><span className="text-grad">{title}</span></h1>
        {sub && <p className="mt-3 max-w-2xl text-mute">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function SimBadge({ text = 'Simulation · scripted game content' }: { text?: string }) {
  return <span className="chip" style={{ borderColor: 'rgba(255,181,71,.35)', color: '#FFCF8A' }}>◇ {text}</span>;
}

export function Bar({ pct, color = '#875CFF', h = 6 }: { pct: number; color?: string; h?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/5" style={{ height: h }}>
      <motion.div className="h-full rounded-full" initial={false} animate={{ width: `${Math.max(0, Math.min(1, pct)) * 100}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }}
        style={{ background: `linear-gradient(90deg, ${color}, #36D9FF)`, boxShadow: `0 0 12px ${color}` }} />
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} className={`glass-hi relative max-h-[88vh] w-full overflow-y-auto rounded-2xl p-6 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
            initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 10 }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{title}</h2>
              <button className="rounded-lg p-2 text-mute hover:bg-white/5 hover:text-white" onClick={onClose} aria-label="Close"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- Particle field (lobby / reveal backdrop) ----------
export function Particles({ density = 70, color = '135,92,255' }: { density?: number; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); window.addEventListener('resize', resize);
    const pts = Array.from({ length: density }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, r: Math.random() * 1.6 + 0.3 }));
    const reduce = document.documentElement.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        if (!reduce) { p.x += p.vx; p.y += p.vy; }
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0; if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = `rgba(${color},.7)`; ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 110) { ctx.strokeStyle = `rgba(${color},${(1 - d / 110) * 0.18})`; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [density, color]);
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

// ---------- Animated waveform ----------
// Procedural "voice activity" visual. It's identical for every source so it
// never gives away which recording is synthetic.
export function Waveform({ active, color = '#36D9FF', bars = 48, height = 56, seed = 1 }: { active: boolean; color?: string; bars?: number; height?: number; seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active); activeRef.current = active;
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0, t = 0, energy = 0;
    const draw = () => {
      const w = c.clientWidth; const h = height;
      if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
      energy += ((activeRef.current ? 1 : 0.08) - energy) * 0.08;
      t += 0.06; ctx.clearRect(0, 0, w, h);
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const n = Math.sin(i * 0.45 + t * 2 + seed) * 0.5 + Math.sin(i * 0.17 - t * 3.1 + seed * 2) * 0.35 + Math.sin(i * 1.3 + t * 5) * 0.15;
        const env = Math.sin((i / bars) * Math.PI);
        const amp = Math.max(0.06, Math.abs(n) * env * energy + 0.04);
        const bh = amp * h;
        ctx.fillStyle = color; ctx.globalAlpha = 0.35 + amp * 0.65;
        ctx.fillRect(i * bw + bw * 0.2, (h - bh) / 2, bw * 0.6, bh);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [bars, color, height, seed]);
  return <canvas ref={ref} style={{ height, width: '100%' }} aria-hidden />;
}

// ---------- Human-like holographic portrait ----------
const SKIN = [['#f1c7a6', '#c99272'], ['#d9a27c', '#a8704f'], ['#b97f58', '#8a5638'], ['#8d5a3c', '#5e3a25'], ['#e8b896', '#b98563']];
const HAIR = ['#1b1410', '#2b1d14', '#4a3222', '#0e0e10', '#5a4a3a', '#2a2a30'];
export type Emotion = 'neutral' | 'shocked' | 'happy' | 'stern' | 'worried';

export function HoloAvatar({ hue = 265, seed = 0, speaking = false, emotion = 'neutral', size = 160, longHair, label }: { hue?: number; seed?: number; speaking?: boolean; emotion?: Emotion; size?: number; longHair?: boolean; label?: string }) {
  const [mouth, setMouth] = useState(0.15);
  useEffect(() => {
    if (!speaking) { setMouth(emotion === 'shocked' ? 0.9 : 0.15); return; }
    const id = setInterval(() => setMouth(0.15 + Math.random() * 0.85), 90);
    return () => clearInterval(id);
  }, [speaking, emotion]);
  const [skinLight, skinDark] = SKIN[seed % SKIN.length];
  const hair = HAIR[(seed * 3) % HAIR.length];
  const long = longHair ?? seed % 2 === 1;
  const id = `av${hue}-${seed}-${size}`;
  const brow = emotion === 'stern' ? 'M74 92 L92 97 M128 92 L110 97' : emotion === 'worried' || emotion === 'shocked' ? 'M74 95 L92 90 M128 95 L110 90' : 'M74 93 Q83 89 92 93 M110 93 Q119 89 128 93';
  const eyeR = emotion === 'shocked' ? 4.2 : 3.2;
  const mouthPath = emotion === 'happy' && !speaking ? 'M88 142 Q101 152 114 142' : null;
  return (
    <div className="relative" style={{ width: size, height: size * 1.1 }} aria-label={label} role={label ? 'img' : undefined}>
      <svg viewBox="0 0 200 220" width={size} height={size * 1.1} className="relative z-[1]">
        <defs>
          <radialGradient id={`${id}-bg`} cx="50%" cy="40%" r="60%"><stop offset="0%" stopColor={`hsla(${hue},90%,62%,.45)`} /><stop offset="100%" stopColor={`hsla(${hue},90%,40%,0)`} /></radialGradient>
          <linearGradient id={`${id}-skin`} x1="0" x2="1" y1="0" y2="1"><stop offset="0%" stopColor={skinLight} /><stop offset="100%" stopColor={skinDark} /></linearGradient>
          <linearGradient id={`${id}-cloth`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={`hsl(${hue},35%,26%)`} /><stop offset="100%" stopColor={`hsl(${hue},40%,10%)`} /></linearGradient>
          <linearGradient id={`${id}-rim`} x1="0" x2="1"><stop offset="0%" stopColor={`hsla(${hue},100%,70%,.0)`} /><stop offset="100%" stopColor={`hsla(${hue},100%,70%,.55)`} /></linearGradient>
          <clipPath id={`${id}-clip`}><rect x="0" y="0" width="200" height="220" rx="24" /></clipPath>
        </defs>
        <g clipPath={`url(#${id}-clip)`}>
          <rect width="200" height="220" fill="#0c0d12" />
          <circle cx="100" cy="95" r="110" fill={`url(#${id}-bg)`} />
          {long && <path d="M52 100 Q48 40 100 34 Q152 40 148 100 L156 190 L44 190 Z" fill={hair} />}
          <path d="M20 220 Q24 172 70 160 L86 152 L114 152 L130 160 Q176 172 180 220 Z" fill={`url(#${id}-cloth)`} />
          <path d="M86 152 L100 172 L114 152" fill="none" stroke={`hsla(${hue},80%,70%,.35)`} strokeWidth="1.2" />
          <path d="M86 128 L86 156 Q100 166 114 156 L114 128 Z" fill={skinDark} />
          <ellipse cx="100" cy="100" rx="38" ry="47" fill={`url(#${id}-skin)`} />
          <ellipse cx="62" cy="104" rx="5" ry="9" fill={skinDark} /><ellipse cx="138" cy="104" rx="5" ry="9" fill={skinDark} />
          <path d={long ? 'M60 96 Q58 50 100 48 Q142 50 140 96 Q132 66 100 64 Q74 64 60 96 Z' : seed % 3 === 0 ? 'M61 92 Q60 52 100 50 Q140 52 139 92 Q134 70 112 66 Q92 72 70 70 Q63 78 61 92 Z' : 'M62 90 Q64 54 100 52 Q138 54 138 90 Q128 64 100 66 Q72 64 62 90 Z'} fill={hair} />
          <path d={brow} stroke={hair} strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <g className="eye-blink"><ellipse cx="84" cy="104" rx="6" ry={eyeR + 1} fill="#f4f4f6" /><circle cx="84" cy="104" r={eyeR} fill="#2a1d14" /><circle cx="85" cy="103" r="1" fill="#fff" /></g>
          <g className="eye-blink"><ellipse cx="117" cy="104" rx="6" ry={eyeR + 1} fill="#f4f4f6" /><circle cx="117" cy="104" r={eyeR} fill="#2a1d14" /><circle cx="118" cy="103" r="1" fill="#fff" /></g>
          <path d="M100 108 Q97 122 101 126" stroke={skinDark} strokeWidth="2" fill="none" strokeLinecap="round" />
          {mouthPath ? <path d={mouthPath} stroke="#7a3b35" strokeWidth="3" fill="none" strokeLinecap="round" /> :
            <ellipse cx="101" cy="142" rx={emotion === 'shocked' ? 7 : 10} ry={1.5 + mouth * (emotion === 'shocked' ? 7 : 5)} fill="#5a2622" stroke="#8a4a42" strokeWidth="1" />}
          <rect x="100" y="0" width="100" height="220" fill={`url(#${id}-rim)`} opacity=".35" />
          {Array.from({ length: 36 }).map((_, i) => <rect key={i} x="0" y={i * 6.2} width="200" height="1" fill="#fff" opacity=".025" />)}
        </g>
        <rect x="1" y="1" width="198" height="218" rx="24" fill="none" stroke={`hsla(${hue},90%,70%,.35)`} />
      </svg>
      {speaking && <div className="absolute inset-0 rounded-[24px]" style={{ boxShadow: `0 0 40px hsla(${hue},90%,60%,.45)` }} />}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-mute">{children}</kbd>;
}

// Seeded RNG shared by procedural canvases.
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
