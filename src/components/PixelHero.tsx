// Pain-point hero: original pixel-art world + "who would you never doubt?" picker
// that drops the player straight into a scam aimed at that relationship.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Gift, Heart, Landmark, Phone, Star } from 'lucide-react';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { go, type Route } from './ui';

const PICKS: { id: string; label: string; who: string; icon: typeof Heart; color: string; route: Route; play?: string; hook: string }[] = [
  { id: 'family', label: 'My family', who: 'Your brother', icon: Heart, color: '#FF515B', route: 'arena', play: 'family', hook: '"Bhai, I\'m in trouble. Don\'t tell Mom…"' },
  { id: 'bank', label: 'My bank', who: 'Meridian Bank', icon: Landmark, color: '#36D9FF', route: 'banking', hook: '"Suspicious activity on your account…"' },
  { id: 'boss', label: 'My boss', who: 'Your CEO', icon: Briefcase, color: '#FFB547', route: 'arena', play: 'ceo', hook: '"Wire it before 5. Keep it confidential."' },
  { id: 'star', label: 'A superstar', who: 'A movie star', icon: Star, color: '#875CFF', route: 'arena', play: 'superstar', hook: '"Congratulations, lucky fan!"' },
  { id: 'prize', label: 'A TV prize', who: 'Quiz-show host', icon: Gift, color: '#43E6A0', route: 'arena', play: 'kbc', hook: '"You\'ve won ₹25 lakh!"' },
];

function PixelWorld() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!; const P = 8; const W = 80, H = 60; c.width = W * P; c.height = H * P;
    let t = 0, raf = 0;
    const heights = Array.from({ length: W }, (_, x) => Math.round(40 + Math.sin(x * 0.18) * 3 + Math.sin(x * 0.05) * 4));
    const px = (x: number, y: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x * P, y * P, P, P); };
    const PHONE = ['..XXXXXXXX..', '.XBBBBBBBBX.', '.XBSSSSSSBX.', '.XBSGGGGSBX.', '.XBSGWWGSBX.', '.XBSGGGGSBX.', '.XBSSSSSSBX.', '.XBSRRSSSBX.', '.XBSRRSSSBX.', '.XBSSSSSSBX.', '.XBBBWWBBBX.', '..XXXXXXXX..'];
    const PC: Record<string, string> = { X: '#000', B: '#2a2d38', S: '#1a3a5c', G: '#43E6A0', W: '#ffffff', R: '#FF515B' };
    const draw = () => {
      t++;
      for (let y = 0; y < H; y++) { const k = y / H; ctx.fillStyle = `rgb(${20 + k * 60},${16 + k * 30},${50 + k * 80})`; ctx.fillRect(0, y * P, W * P, P); }
      for (let i = 0; i < 40; i++) { const sx = (i * 37) % W, sy = (i * 13) % 25; if ((t / 20 + i) % 7 > 1) px(sx, sy, '#cfc2ff'); }
      [[(t / 8) % (W + 20) - 20, 8], [(t / 12 + 40) % (W + 20) - 20, 14]].forEach(([cx, cy]) => { for (let x = 0; x < 12; x++) for (let y = 0; y < 3; y++) if (!(y === 0 && (x < 3 || x > 8))) px(Math.floor(cx + x), cy + y, 'rgba(255,255,255,.18)'); });
      for (let x = 0; x < W; x++) { const h = heights[x];
        for (let y = h; y < H; y++) px(x, y, y === h ? '#3e9e4a' : y === h + 1 ? '#2f7d39' : y < h + 6 ? ((x + y) % 3 ? '#6b4a2f' : '#5a3d26') : ((x * 7 + y * 3) % 5 ? '#4a4a55' : '#3a3a44')); }
      for (const tx of [10, 62]) { const g = heights[tx]; for (let y = 1; y < 6; y++) px(tx, g - y, '#5a3d26'); for (let dx = -2; dx <= 2; dx++) for (let dy = 6; dy <= 9; dy++) px(tx + dx, g - dy, (dx + dy) % 2 ? '#2f7d39' : '#256b2f'); }
      const shake = Math.floor(t / 4) % 2 ? 1 : -1; const ox = 34 + (Math.floor(t / 30) % 4 < 2 ? shake : 0), oy = 25 + (Math.floor(t / 15) % 2);
      PHONE.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && px(ox + x, oy + y, PC[ch])));
      const pulse = Math.floor(t / 10) % 3;
      for (let r = 0; r <= pulse; r++) { const d = 3 + r * 3; px(ox - d, oy + 5, '#36D9FF'); px(ox - d, oy + 6, '#36D9FF'); px(ox + 11 + d, oy + 5, '#36D9FF'); px(ox + 11 + d, oy + 6, '#36D9FF'); }
      for (let i = 0; i < 6; i++) { const cy = ((t / 3 + i * 9) % 26); px(28 + i * 5, 38 + Math.floor(cy / 2), '#FFB547'); }
      raf = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="h-full w-full" style={{ imageRendering: 'pixelated' }} aria-label="Pixel world with a ringing phone" />;
}

export function PixelHero({ onHow }: { onHow: () => void }) {
  const { track } = usePlayer();
  const [pick, setPick] = useState<(typeof PICKS)[number] | null>(null);
  const [count, setCount] = useState(3);
  useEffect(() => {
    if (!pick) return;
    sound.startRing();
    if (count === 0) { sound.stopRing(); go(pick.route, pick.play ? `play=${pick.play}` : ''); return; }
    const id = setTimeout(() => setCount((c) => c - 1), 900);
    return () => clearTimeout(id);
  }, [pick, count]);
  useEffect(() => () => sound.stopRing(), []);

  return (
    <section className="relative -mx-4 -mt-6 mb-10 md:-mx-8">
      <div className="relative h-[300px] overflow-hidden border-b-4 border-black md:h-[420px]">
        <PixelWorld />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-transparent to-transparent" />
        <div className="absolute inset-x-0 top-6 text-center md:top-10">
          <div className="pixel-title text-4xl md:text-7xl">THE TRUST PROTOCOL</div>
          <div className="mt-3 inline-block border-2 border-black bg-[#FFB547] px-3 py-1 font-display text-sm font-bold text-black md:text-base">Can you tell a real voice from an AI?</div>
        </div>
      </div>
      <div className="relative mx-auto -mt-16 max-w-5xl px-4">
        <div className="glass-hi p-6 md:p-8">
          <p className="font-display text-sm text-danger">⚠ LAST MONTH, SOMEONE'S MOM SENT ₹25,000 TO A VOICE THAT SOUNDED EXACTLY LIKE HER SON.</p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight md:text-5xl">Who would <span className="text-[#FFB547]">you</span> never doubt?</h1>
          <p className="mt-2 text-mute">Pick one. Your phone will ring, and a scammer will become that voice. Let's see if you'd fall for it.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
            {PICKS.map((p) => (
              <motion.button key={p.id} whileHover={{ y: -6 }} whileTap={{ y: 2 }} onClick={() => { sound.play('click'); track(`hero:${p.id}`); setCount(3); setPick(p); }}
                className="group flex flex-col items-center gap-2 border-[3px] border-black p-4 text-center" style={{ background: p.color + '26', boxShadow: `inset 3px 3px 0 ${p.color}55, inset -3px -4px 0 rgba(0,0,0,.4), 0 5px 0 #000` }}>
                <span className="flex h-12 w-12 items-center justify-center border-[3px] border-black" style={{ background: p.color }}><p.icon size={24} color="#000" /></span>
                <span className="font-display text-lg font-bold">{p.label}</span>
                <span className="text-[11px] leading-tight text-white/60">{p.hook}</span>
              </motion.button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
            <button className="btn btn-primary !py-2" onClick={() => go('rush')}>🎮 Play CALL RUSH (arcade)</button>
            <button className="btn btn-ghost !py-2" onClick={() => go('voice')}>🎧 Real voice or AI?</button>
            <button className="btn btn-ghost !py-2" onClick={() => go('studio')}>🎙 Record your own voice</button>
            <button className="btn btn-ghost !py-2" onClick={onHow}>How to play</button>
            <span className="text-xs text-mute">Turn sound on 🔊 (top right) for the full scare.</span>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {pick && (
          <motion.div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/90" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="ring-shake flex h-28 w-28 items-center justify-center border-4 border-black bg-[#43E6A0]"><Phone size={56} color="#000" /></div>
            <div className="mt-8 font-display text-2xl text-mute">INCOMING CALL</div>
            <div className="pixel-title mt-2 text-4xl md:text-6xl">{pick.who}</div>
            <div className="mt-6 font-display text-7xl text-[#FFB547]">{count || '📞'}</div>
            <button className="mt-8 text-xs text-mute underline" onClick={() => { sound.stopRing(); setPick(null); }}>Cancel</button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
