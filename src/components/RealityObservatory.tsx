import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { REAL_STATS } from '../lib/data';
import { usePlayer } from '../lib/store';
import { PageHeader, SimBadge, rng } from './ui';

const CATS = [
  { id: 'voice', name: 'AI voice threats', color: '#36D9FF', level: 82, body: 'Cloned voices of relatives, executives and bank staff used in calls and voice notes. Defence: safe words, callbacks on known numbers, and real-time voice detection in call flows.' },
  { id: 'deepfake', name: 'Deepfake media', color: '#875CFF', level: 74, body: 'Synthetic images and video used for fake endorsements, fraudulent KYC selfies and disinformation. Defence: check the source and run media authenticity checks inside onboarding workflows.' },
  { id: 'imperson', name: 'Identity impersonation', color: '#FF515B', level: 88, body: 'Spoofed caller IDs, look-alike accounts and fake officials. Defence: the person who initiated contact has to prove who they are, and you verify through official channels.' },
  { id: 'fraud', name: 'Fraud scenarios', color: '#FFB547', level: 69, body: 'Digital arrest, CEO fraud, fake support and refund scams. Defence: process controls such as dual approval, cooling-off periods and never sharing OTPs.' },
  { id: 'aware', name: 'Digital trust awareness', color: '#43E6A0', level: 41, body: 'Most people overestimate their ability to spot fakes. Defence: practice with games like this one, then build habits that don\'t depend on your senses.' },
];
// rough continent mask (illustrative dot map)
const MAP = [
  '..........................................................',
  '.......XXXXXXX..........XX......XXXXXXXXXXXXXXXX..........',
  '.....XXXXXXXXXXXX.....XXXX...XXXXXXXXXXXXXXXXXXXXXX.......',
  '......XXXXXXXXXX.......XX...XXXXXXXXXXXXXXXXXXXXXXXX......',
  '.......XXXXXXXX............XXXXXXXXXXXXXXXXXXXXXXX........',
  '........XXXXXX............XXXXXXXXXXXXXXXXXXXXXXX.........',
  '.........XXXX.............XXXXXXXXXXXXXXXXXXXXX...........',
  '..........XX..............XXXXXXXX..XXXXXXXXXX............',
  '...........XXX..............XXXXXX....XXXX.XX.............',
  '............XXXXX...........XXXXXX.....XX...XX............',
  '............XXXXXXX..........XXXX............XXX..........',
  '.............XXXXX...........XXXX...........XXXXXX........',
  '..............XXX.............XX............XXXXXX........',
  '..............XX.............................XX...........',
  '..........................................................',
];

function WorldMap({ color }: { color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!; const W = (c.width = 900), H = (c.height = 280); let raf = 0, t = 0;
    const cell = W / MAP[0].length; const land: [number, number][] = [];
    MAP.forEach((row, y) => [...row].forEach((ch, x) => ch === 'X' && land.push([x * cell + cell / 2, y * (H / MAP.length) + 10])));
    const r = rng(42); const nodes = Array.from({ length: 10 }, () => land[Math.floor(r() * land.length)]);
    const arcs = Array.from({ length: 8 }, () => [nodes[Math.floor(r() * 10)], nodes[Math.floor(r() * 10)], r()] as const);
    const draw = () => {
      t += 0.008; ctx.clearRect(0, 0, W, H);
      for (const [x, y] of land) { ctx.fillStyle = 'rgba(160,164,174,.25)'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
      for (const [a, b, o] of arcs) { const p = (t + o) % 1; const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 60;
        ctx.strokeStyle = color + '55'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx, my, b[0], b[1]); ctx.stroke();
        const x = (1 - p) ** 2 * a[0] + 2 * (1 - p) * p * mx + p * p * b[0], y = (1 - p) ** 2 * a[1] + 2 * (1 - p) * p * my + p * p * b[1];
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); }
      nodes.forEach(([x, y], i) => { const pulse = (t * 2 + i / 10) % 1; ctx.strokeStyle = color; ctx.globalAlpha = 1 - pulse; ctx.beginPath(); ctx.arc(x, y, 3 + pulse * 16, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); });
      raf = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, [color]);
  return <canvas ref={ref} className="w-full" />;
}

export function RealityObservatory() {
  const { markPlayed, track } = usePlayer();
  const [cat, setCat] = useState(CATS[0]);
  useEffect(() => { markPlayed('observatory'); track('observatory'); }, [markPlayed, track]);
  return (
    <div>
      <PageHeader label="Game mode 07 · Reality Observatory" title="Threat intelligence, visualised." sub="Explore the categories of AI-driven deception. The headline figures are real and sourced. The map and threat meters are illustrative." accent="#875CFF" />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {REAL_STATS.map((s) => (
          <a key={s.value + s.label} href={s.url} target="_blank" rel="noreferrer" className="glass group rounded-2xl p-5 transition hover:border-cyan/40">
            <div className="font-display text-4xl font-bold text-grad">{s.value}</div>
            <p className="mt-2 text-sm text-white/80">{s.label}</p>
            <p className="mt-3 flex items-center gap-1 text-[11px] text-mute">Source: {s.src} <ExternalLink size={10} /></p>
          </a>
        ))}
      </div>
      <div className="glass relative overflow-hidden rounded-3xl p-5">
        <div className="scan-line" />
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="label">Global threat map · {cat.name}</span><SimBadge text="Illustrative simulation, not live data" /></div>
        <WorldMap color={cat.color} />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="glass rounded-3xl p-5">
          <div className="label mb-3">Threat categories (illustrative relative risk)</div>
          {CATS.map((c) => (
            <button key={c.id} onClick={() => setCat(c)} className={`mb-2 w-full rounded-xl p-3 text-left transition ${cat.id === c.id ? 'bg-white/[.06]' : 'hover:bg-white/[.03]'}`}>
              <div className="mb-1.5 flex justify-between text-sm"><span>{c.name}</span><span className="font-mono text-xs" style={{ color: c.color }}>{c.level}</span></div>
              <div className="h-1.5 rounded-full bg-white/5"><div className="h-full rounded-full" style={{ width: `${c.level}%`, background: c.color, boxShadow: `0 0 10px ${c.color}` }} /></div>
            </button>
          ))}
        </div>
        <div className="glass rounded-3xl p-6" style={{ borderColor: cat.color + '44' }}>
          <div className="label mb-2" style={{ color: cat.color }}>Educational threat report</div>
          <h3 className="font-display text-2xl font-bold">{cat.name}</h3>
          <p className="mt-3 leading-relaxed text-white/85">{cat.body}</p>
          <p className="mt-6 text-xs text-mute">Meter values are editorial, illustrative ratings for comparison inside the game. They aren't measurements.</p>
        </div>
      </div>
    </div>
  );
}
