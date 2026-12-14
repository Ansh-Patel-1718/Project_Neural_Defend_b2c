// Visual Reality — procedurally generated scenes. One candidate gets a real
// copy-move manipulation (a classic forensic case), so the answer is known exactly.
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye } from 'lucide-react';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { PageHeader, rng } from './ui';

const W = 360, H = 240;
type Box = { sx: number; sy: number; dx: number; dy: number; w: number; h: number };

function scene(ctx: CanvasRenderingContext2D, seed: number) {
  const r = rng(seed);
  const sky = ctx.createLinearGradient(0, 0, 0, H); const hue = 200 + r() * 60;
  sky.addColorStop(0, `hsl(${hue},45%,${18 + r() * 20}%)`); sky.addColorStop(1, `hsl(${hue + 30},50%,${55 + r() * 15}%)`);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,240,210,.9)'; ctx.beginPath(); ctx.arc(60 + r() * 240, 40 + r() * 40, 14 + r() * 10, 0, 7); ctx.fill();
  for (let c = 0; c < 4; c++) { const cx = r() * W, cy = 20 + r() * 70; ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(cx + k * 9, cy + Math.sin(k) * 4, 14, 8, 0, 0, 7); ctx.fill(); } }
  for (let l = 0; l < 3; l++) {
    ctx.fillStyle = `hsl(${hue + 40 + l * 10},25%,${30 - l * 8}%)`; ctx.beginPath(); ctx.moveTo(0, H);
    let y = 120 + l * 30; for (let x = 0; x <= W; x += 6) { y += (r() - 0.5) * 10; y = Math.max(90 + l * 25, Math.min(200, y)); ctx.lineTo(x, y); }
    ctx.lineTo(W, H); ctx.fill();
  }
  for (let t = 0; t < 14; t++) { const x = r() * W, y = 170 + r() * 60, s = 10 + r() * 18; ctx.fillStyle = `hsl(${120 + r() * 40},35%,${14 + r() * 12}%)`; ctx.beginPath(); ctx.moveTo(x, y - s * 2); ctx.lineTo(x - s * 0.6, y); ctx.lineTo(x + s * 0.6, y); ctx.fill(); }
  const img = ctx.getImageData(0, 0, W, H); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

function Candidate({ seed, box, onPick, state, showBox }: { seed: number; box: Box | null; onPick: () => void; state: 'idle' | 'right' | 'wrong' | 'truth'; showBox: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!; scene(ctx, seed);
    if (box) { const patch = ctx.getImageData(box.sx, box.sy, box.w, box.h); ctx.putImageData(patch, box.dx, box.dy); }
  }, [seed, box]);
  const col = state === 'right' ? '#43E6A0' : state === 'wrong' ? '#FF515B' : state === 'truth' ? '#FFB547' : 'transparent';
  return (
    <button onClick={onPick} className="group relative overflow-hidden rounded-2xl border-2 transition hover:scale-[1.01]" style={{ borderColor: col === 'transparent' ? 'rgba(255,255,255,.08)' : col }}>
      <canvas ref={ref} width={W} height={H} className="block w-full" />
      {showBox && box && <>
        <div className="absolute border-2 border-dashed border-cyan" style={{ left: `${(box.sx / W) * 100}%`, top: `${(box.sy / H) * 100}%`, width: `${(box.w / W) * 100}%`, height: `${(box.h / H) * 100}%` }}><span className="absolute -top-5 left-0 bg-black/70 px-1 font-mono text-[10px] text-cyan">source</span></div>
        <div className="absolute border-2 border-danger bg-danger/15" style={{ left: `${(box.dx / W) * 100}%`, top: `${(box.dy / H) * 100}%`, width: `${(box.w / W) * 100}%`, height: `${(box.h / H) * 100}%` }}><span className="absolute -top-5 left-0 bg-black/70 px-1 font-mono text-[10px] text-danger">cloned</span></div>
      </>}
    </button>
  );
}

export function VisualReality() {
  const { player, award, update, unlock, markPlayed, track } = usePlayer();
  const [level, setLevel] = useState(Math.min(4, player.best.visualLevel));
  const [n, setN] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const count = level < 2 ? 2 : level < 4 ? 3 : 4;
  const puzzle = useMemo(() => {
    const r = rng(Date.now() % 100000 + n * 7919); const base = Math.floor(r() * 99999);
    const fake = Math.floor(r() * count); const size = [70, 56, 44, 34, 26][level];
    const box: Box = { sx: Math.floor(r() * (W - size)), sy: 140 + Math.floor(r() * (H - 140 - size)), dx: 0, dy: 0, w: size, h: size };
    box.dx = (box.sx + W / 2) % (W - size); box.dy = Math.max(100, Math.min(H - size, box.sy + Math.floor((r() - 0.5) * 60)));
    return { base, fake, box, seeds: Array.from({ length: count }, (_, i) => base + i * 13) };
  }, [n, level, count]);

  const choose = (i: number) => {
    if (pick !== null) return; setPick(i); const ok = i === puzzle.fake; sound.play(ok ? 'success' : 'fail');
    award(ok ? 20 + level * 10 : 5, ok ? 'Visual Reality: spotted the manipulation' : 'Visual Reality: fooled');
    update((p) => { const vc = p.stats.visualCorrect + (ok ? 1 : 0); if (vc >= 3) setTimeout(() => unlock('deepfake-hunter'), 0); return { ...p, stats: { ...p.stats, visualCorrect: vc, visualTotal: p.stats.visualTotal + 1 }, best: { ...p.best, visualLevel: Math.max(p.best.visualLevel, ok ? level + 1 : level) } }; });
    if (ok && level < 4) setTimeout(() => setLevel((l) => l + 1), 0);
    markPlayed('visual'); track(`visual:${ok}`);
  };
  const ok = pick === puzzle.fake;
  return (
    <div>
      <PageHeader label="Game mode 06 · Visual Reality" title="YOUR EYES CAN BE FOOLED TOO." sub="WHICH IMAGE HAS BEEN MANIPULATED? One of these generated scenes has a region copied and pasted elsewhere (a copy-move edit). The patch gets smaller as you level up." accent="#FF515B">
        <div className="font-mono text-xs"><div className="label">Level</div><div className="text-2xl">{level + 1}/5</div></div>
      </PageHeader>
      <div className={`grid gap-4 ${count === 2 ? 'md:grid-cols-2' : count === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {puzzle.seeds.map((_, i) => <Candidate key={n + '-' + i} seed={puzzle.base} box={i === puzzle.fake ? puzzle.box : null} onPick={() => choose(i)} showBox={pick !== null && i === puzzle.fake}
          state={pick === null ? 'idle' : i === puzzle.fake ? (pick === i ? 'right' : 'truth') : pick === i ? 'wrong' : 'idle'} />)}
      </div>
      {pick !== null && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass mt-6 rounded-3xl p-6">
          <h2 className="font-display text-3xl font-bold" style={{ color: ok ? '#43E6A0' : '#FF515B' }}>{ok ? 'MANIPULATION FOUND.' : 'OH NO! YOU GOT FOOLED!'}</h2>
          <p className="mt-2 text-sm text-mute">Verified answer: image {puzzle.fake + 1}. The dashed box is the source and the red box is the pasted copy. Even when you know the trick, a small clone in a busy texture is hard to see. Real deepfakes add more: face swaps with soft hairlines, mismatched lighting and reflections, warped backgrounds, odd teeth and earrings. Modern generators fix many of these tells, which is why visual inspection alone isn't reliable and why tools like Neural Defend's NeuroVerify check media inside the workflow.</p>
          <button className="btn btn-primary mt-4" onClick={() => { setPick(null); setN((x) => x + 1); }}><Eye size={16} /> Next image set</button>
        </motion.div>
      )}
      <p className="mt-4 text-xs text-mute">All images are generated live in your browser, so no real photos of people are used. Accuracy: {player.stats.visualTotal ? Math.round((player.stats.visualCorrect / player.stats.visualTotal) * 100) : 0}%</p>
    </div>
  );
}
