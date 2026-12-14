// CALL RUSH — arcade mode. Move with WASD/arrows, SPACE to grab a ringing phone,
// decide scam vs genuine before the ring runs out, dodge voice-clone bots,
// grab NeuroCall shields. Original pixel art, all drawn procedurally.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, ShieldCheck } from 'lucide-react';
import { QUICK_ITEMS } from '../lib/data';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { go } from './ui';

const W = 960, H = 576, T = 48, GAME_TIME = 120;
type Item = (typeof QUICK_ITEMS)[number];
type Rect = { x: number; y: number; w: number; h: number; kind: string; label?: string; color?: string };
type NPC = { name: string; x: number; y: number; tx: number; ty: number; pal: string[]; frame: number; call: null | { t: number; max: number; item: Item }; cool: number };
type Bot = { x: number; y: number; vx: number; vy: number; alive: number };
type Pick = { x: number; y: number; kind: 'shield' | 'boost'; t: number };
type Part = { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number };
type Float = { x: number; y: number; text: string; c: string; life: number };

// ---------- world ----------
const BUILDINGS: Rect[] = [
  { x: 1 * T, y: 1 * T, w: 4 * T, h: 3 * T, kind: 'b', label: 'HOME', color: '#c46a4a' },
  { x: 12 * T, y: 1 * T, w: 4 * T, h: 3 * T, kind: 'b', label: 'BANK', color: '#4a7ac4' },
  { x: 1 * T, y: 8 * T, w: 4 * T, h: 3 * T, kind: 'b', label: 'OFFICE', color: '#8a6ac4' },
  { x: 12 * T, y: 8 * T, w: 3 * T, h: 3 * T, kind: 'b', label: 'CAFE', color: '#c4a24a' },
  { x: 17 * T, y: 7 * T, w: 2 * T, h: 4 * T, kind: 'b', label: 'ND HQ', color: '#2e9e5b' },
  { x: 6 * T, y: 1 * T, w: 1 * T, h: 1 * T, kind: 't' }, { x: 17 * T, y: 1 * T, w: 1 * T, h: 1 * T, kind: 't' },
  { x: 6 * T, y: 10 * T, w: 1 * T, h: 1 * T, kind: 't' }, { x: 15 * T + 24, y: 2 * T, w: 1 * T, h: 1 * T, kind: 't' },
];
const solid = (x: number, y: number, r = 12) => x < r || y < r + 8 || x > W - r || y > H - r || BUILDINGS.some((b) => x + r > b.x + 4 && x - r < b.x + b.w - 4 && y + r > b.y + 10 && y - r < b.y + b.h - 2);
const randFree = () => { for (let i = 0; i < 200; i++) { const x = 40 + Math.random() * (W - 80), y = 50 + Math.random() * (H - 90); if (!solid(x, y, 18)) return { x, y }; } return { x: W / 2, y: H / 2 }; };

const PERSON = ['..HHHH..', '.HHHHHH.', '.HSSSSH.', '.SESSES.', '.SSSSSS.', '..SSSS..', '.CCCCCC.', 'CCCCCCCC', 'SCCCCCCS', '.CCCCCC.'];
const LEGS = [['.LL..LL.', '.FF..FF.'], ['..LLLL..', '.FF..FF.'], ['.LL..LL.', 'FF....FF']];
const BOT = ['..DDDD..', '.DDDDDD.', 'DDRDDRDD', 'DDDDDDDD', '.PPPPPP.', 'PPPPPPPP', 'PPPPPPPP', 'PPPPPPPP'];
const PHONE = ['XXXX', 'XGGX', 'XGGX', 'XGGX', 'XWWX', 'XXXX'];

function sprite(ctx: CanvasRenderingContext2D, rows: string[], pal: Record<string, string>, x: number, y: number, s: number) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = pal[row[i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x + i * s), Math.round(y + j * s), s, s); } } });
}
function drawPerson(ctx: CanvasRenderingContext2D, x: number, y: number, pal: string[], frame: number, flash = false) {
  const p = { H: pal[0], S: pal[1], E: '#111', C: flash ? '#fff' : pal[2], L: '#2a2d38', F: '#111' };
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 10, y + 14, 20, 5);
  sprite(ctx, [...PERSON, ...LEGS[frame % 3]], p, x - 12, y - 22, 3);
}

function makeWorld() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  for (let y = 0; y < H; y += 12) for (let x = 0; x < W; x += 12) { g.fillStyle = (x * 7 + y * 13) % 5 ? '#3e8e47' : '#378040'; g.fillRect(x, y, 12, 12); }
  for (let i = 0; i < 260; i++) { g.fillStyle = Math.random() > 0.5 ? '#4fa458' : '#2f7438'; g.fillRect(Math.floor(Math.random() * 80) * 12, Math.floor(Math.random() * 48) * 12, 6, 6); }
  g.fillStyle = '#4a4a55'; g.fillRect(0, 5 * T, W, 2 * T); g.fillRect(9 * T, 0, 2 * T, H);
  g.fillStyle = '#5a5a66'; for (let x = 0; x < W; x += 12) { g.fillRect(x, 5 * T, 6, 6); g.fillRect(x + 6, 7 * T - 6, 6, 6); }
  g.fillStyle = '#e8d36a'; for (let x = 0; x < W; x += 48) if (x < 9 * T - 20 || x > 11 * T) g.fillRect(x + 8, 6 * T - 3, 24, 6);
  for (let y = 0; y < H; y += 48) if (y < 5 * T - 20 || y > 7 * T) g.fillRect(10 * T - 3, y + 8, 6, 24);
  for (const b of BUILDINGS) {
    if (b.kind === 't') {
      g.fillStyle = '#5a3d26'; g.fillRect(b.x + 18, b.y + 26, 12, 22);
      g.fillStyle = '#256b2f'; g.fillRect(b.x + 4, b.y + 2, 40, 28); g.fillStyle = '#2f7d39'; g.fillRect(b.x + 10, b.y - 4, 28, 12); g.fillRect(b.x + 8, b.y + 8, 12, 12);
      continue;
    }
    g.fillStyle = '#000'; g.fillRect(b.x - 3, b.y + 7, b.w + 6, b.h - 4);
    g.fillStyle = b.color!; g.fillRect(b.x, b.y + 22, b.w, b.h - 22);
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = b.y + 34; yy < b.y + b.h; yy += 12) g.fillRect(b.x, yy, b.w, 2);
    g.fillStyle = '#2a2d38'; g.fillRect(b.x - 6, b.y + 4, b.w + 12, 22); g.fillStyle = '#3a3c48'; g.fillRect(b.x - 6, b.y + 4, b.w + 12, 6);
    g.fillStyle = '#9fe3ff'; for (let wx = b.x + 12; wx < b.x + b.w - 20; wx += 30) { g.fillRect(wx, b.y + 40, 16, 14); g.fillStyle = '#000'; g.fillRect(wx + 7, b.y + 40, 2, 14); g.fillStyle = '#9fe3ff'; }
    g.fillStyle = '#3a2416'; g.fillRect(b.x + b.w / 2 - 10, b.y + b.h - 30, 20, 30);
    g.fillStyle = '#fff'; g.font = 'bold 13px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.fillText(b.label!, b.x + b.w / 2, b.y + 20);
  }
  return c;
}

const NPC_DEF: [string, string[]][] = [['Mom', ['#2b1d14', '#d9a27c', '#c4333c']], ['Grandpa', ['#d8d8d8', '#c99272', '#4a7ac4']], ['Sister', ['#1b1410', '#e8b896', '#875CFF']], ['Coworker', ['#4a3222', '#8d5a3c', '#e8d36a']]];

export function CallRush() {
  const { player, award, update, markPlayed, track } = usePlayer();
  const cvs = useRef<HTMLCanvasElement>(null);
  const keys = useRef<Record<string, boolean>>({});
  const G = useRef<ReturnType<typeof initState> | null>(null);
  const [screen, setScreen] = useState<'start' | 'play' | 'over'>('start');
  const [popup, setPopup] = useState<null | { npc: number; item: Item; shield: boolean }>(null);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState({ score: 0, hearts: 3, time: GAME_TIME, combo: 1, level: 1, shield: 0, saved: 0 });
  const [banner, setBanner] = useState<string | null>(null);
  const best = player.best.rush ?? 0;

  function initState() {
    return {
      p: { x: 10 * T, y: 6 * T, dir: 1, frame: 0, ft: 0, stun: 0, shield: 0, boost: 0, inv: 0 },
      npcs: NPC_DEF.map(([name, pal]) => { const s = randFree(); return { name, pal, x: s.x, y: s.y, tx: s.x, ty: s.y, frame: 0, call: null, cool: 2 } as NPC; }),
      bots: [] as Bot[], picks: [] as Pick[], parts: [] as Part[], floats: [] as Float[],
      score: 0, hearts: 3, time: GAME_TIME, combo: 1, level: 1, saved: 0, blocked: 0, lost: 0,
      spawn: 3, pickT: 8, shake: 0, world: makeWorld(), over: false, t: 0,
    };
  }

  const burst = (x: number, y: number, c: string, n = 18) => { const g = G.current!; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 180; g.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6 + Math.random() * 0.5, c, s: 3 + Math.random() * 4 }); } };
  const float = (x: number, y: number, text: string, c: string) => G.current!.floats.push({ x, y, text, c, life: 1.2 });

  const endGame = useCallback(() => {
    const g = G.current!; if (g.over) return; g.over = true;
    setScreen('over'); sound.play(g.hearts > 0 ? 'levelup' : 'fail');
    award(Math.round(g.score / 15) + g.blocked * 5, `Call Rush: ${g.score} points`);
    update((p) => ({ ...p, best: { ...p.best, rush: Math.max(p.best.rush ?? 0, g.score) }, stats: { ...p.stats, scamsIdentified: p.stats.scamsIdentified + g.blocked } }));
    markPlayed('rush'); track(`rush:${g.score}`);
  }, [award, update, markPlayed, track]);

  const resolve = (choice: 'verify' | 'ok') => {
    const g = G.current!; if (!popup) return;
    const n = g.npcs[popup.npc]; const item = popup.item; const right = item.answer === choice;
    if (right) {
      const pts = 100 * g.combo; g.score += pts; g.combo = Math.min(5, g.combo + 1); g.saved++;
      if (item.answer === 'verify') g.blocked++;
      float(n.x, n.y - 40, item.answer === 'verify' ? `SCAM BLOCKED +${pts}` : `SAFE CALL +${pts}`, '#43E6A0'); burst(n.x, n.y - 20, '#43E6A0', 26); sound.play('success');
    } else if (item.answer === 'verify') {
      g.hearts--; g.combo = 1; g.lost++; g.shake = 0.5; float(n.x, n.y - 40, `${n.name.toUpperCase()} GOT SCAMMED!`, '#FF515B'); burst(n.x, n.y - 20, '#FF515B', 30); sound.play('fail');
    } else { g.score = Math.max(0, g.score - 30); g.combo = 1; float(n.x, n.y - 40, 'THAT ONE WAS REAL -30', '#FFB547'); sound.play('notify'); }
    setBanner(`${right ? '✓' : '✗'} ${item.why}`); setTimeout(() => setBanner(null), 2600);
    n.call = null; n.cool = 3; setPopup(null);
    if (g.hearts <= 0) endGame();
  };

  // input
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (screen !== 'play') return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (popup) { if (k === 'j' || k === '1') resolve('verify'); if (k === 'k' || k === '2') resolve('ok'); return; }
      if (k === 'p' || k === 'escape') { setPaused((x) => !x); return; }
      keys.current[k] = true;
    };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  });

  // game loop
  useEffect(() => {
    if (screen !== 'play') return;
    const ctx = cvs.current!.getContext('2d')!; ctx.imageSmoothingEnabled = false;
    let raf = 0, last = performance.now(), hudT = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const g = G.current!;
      const frozen = !!popup || paused || g.over;
      if (!frozen) step(g, dt);
      draw(ctx, g);
      hudT += dt; if (hudT > 0.1) { hudT = 0; setHud({ score: g.score, hearts: g.hearts, time: Math.ceil(g.time), combo: g.combo, level: g.level, shield: g.p.shield, saved: g.saved }); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, popup, paused]);

  function step(g: NonNullable<typeof G.current>, dt: number) {
    g.t += dt; g.time -= dt; g.shake = Math.max(0, g.shake - dt);
    if (g.time <= 0) { g.time = 0; endGame(); return; }
    const lvl = 1 + Math.floor((GAME_TIME - g.time) / 30);
    if (lvl > g.level) { g.level = lvl; setBanner(`LEVEL ${lvl}: more calls, more clones!`); sound.play('levelup'); setTimeout(() => setBanner(null), 2200); }
    while (g.bots.length < g.level) { const s = randFree(); if (Math.hypot(s.x - g.p.x, s.y - g.p.y) > 250) g.bots.push({ x: s.x, y: s.y, vx: 0, vy: 0, alive: 1 }); }

    // player
    const p = g.p; const k = keys.current;
    let dx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
    let dy = (k['s'] || k['arrowdown'] ? 1 : 0) - (k['w'] || k['arrowup'] ? 1 : 0);
    if (dx && dy) { dx *= 0.707; dy *= 0.707; }
    p.stun = Math.max(0, p.stun - dt); p.shield = Math.max(0, p.shield - dt); p.boost = Math.max(0, p.boost - dt); p.inv = Math.max(0, p.inv - dt);
    const sp = p.stun > 0 ? 0 : (p.boost > 0 ? 300 : 210);
    const nx = p.x + dx * sp * dt, ny = p.y + dy * sp * dt;
    if (!solid(nx, p.y)) p.x = nx; if (!solid(p.x, ny)) p.y = ny;
    if (dx || dy) { p.ft += dt; if (p.ft > 0.12) { p.ft = 0; p.frame++; } if (dx) p.dir = dx; if (Math.random() < 0.3) g.parts.push({ x: p.x + (Math.random() - 0.5) * 10, y: p.y + 16, vx: 0, vy: -10, life: 0.3, c: 'rgba(255,255,255,.4)', s: 3 }); }

    // interact
    if (k[' '] || k['e']) {
      k[' '] = false; k['e'] = false;
      const i = g.npcs.findIndex((n) => n.call && Math.hypot(n.x - p.x, n.y - p.y) < 60);
      if (i >= 0) { sound.play('click'); setPopup({ npc: i, item: g.npcs[i].call!.item, shield: p.shield > 0 }); return; }
    }

    // npcs + calls
    g.spawn -= dt;
    if (g.spawn <= 0) {
      g.spawn = Math.max(1.6, 4.5 - g.level * 0.8) + Math.random() * 1.5;
      const free = g.npcs.filter((n) => !n.call && n.cool <= 0);
      if (free.length) { const n = free[Math.floor(Math.random() * free.length)]; const max = Math.max(7, 13 - g.level * 1.5); n.call = { t: max, max, item: QUICK_ITEMS[Math.floor(Math.random() * QUICK_ITEMS.length)] }; sound.play('ring'); }
    }
    for (const n of g.npcs) {
      n.cool -= dt;
      if (n.call) {
        n.call.t -= dt;
        if (n.call.t <= 0) {
          if (n.call.item.answer === 'verify') { g.hearts--; g.combo = 1; g.lost++; g.shake = 0.5; float(n.x, n.y - 40, `${n.name.toUpperCase()} GOT SCAMMED!`, '#FF515B'); burst(n.x, n.y, '#FF515B', 30); sound.play('fail'); if (g.hearts <= 0) { n.call = null; endGame(); return; } }
          else float(n.x, n.y - 40, 'missed call', '#A0A4AE');
          n.call = null; n.cool = 3;
        }
        continue;
      }
      const d = Math.hypot(n.tx - n.x, n.ty - n.y);
      if (d < 4) { if (Math.random() < 0.01) { const s = randFree(); n.tx = s.x; n.ty = s.y; } }
      else { const vx = ((n.tx - n.x) / d) * 60 * dt, vy = ((n.ty - n.y) / d) * 60 * dt; if (!solid(n.x + vx, n.y + vy)) { n.x += vx; n.y += vy; n.frame = Math.floor(g.t * 7); } else { const s = randFree(); n.tx = s.x; n.ty = s.y; } }
    }

    // bots
    for (const b of g.bots) {
      if (b.alive < 1) { b.alive += dt * 0.25; continue; }
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      const chase = d < 260; const flee = p.shield > 0 && d < 200;
      const spd = 70 + g.level * 14;
      if (chase || flee) { const s = flee ? -1 : 1; b.vx = ((p.x - b.x) / d) * spd * s; b.vy = ((p.y - b.y) / d) * spd * s; }
      else if (Math.random() < 0.02) { const a = Math.random() * 6.28; b.vx = Math.cos(a) * 50; b.vy = Math.sin(a) * 50; }
      const bx = b.x + b.vx * dt, by = b.y + b.vy * dt;
      if (!solid(bx, b.y, 10)) b.x = bx; else b.vx *= -1;
      if (!solid(b.x, by, 10)) b.y = by; else b.vy *= -1;
      if (d < 26) {
        if (p.shield > 0) { b.alive = 0; const s = randFree(); b.x = s.x; b.y = s.y; g.score += 50; float(p.x, p.y - 40, 'CLONE ZAPPED +50', '#36D9FF'); burst(p.x, p.y, '#36D9FF', 24); sound.play('shield'); }
        else if (p.inv <= 0) { g.hearts--; p.stun = 0.8; p.inv = 1.8; g.combo = 1; g.shake = 0.45; float(p.x, p.y - 40, 'VOICE CLONE GOT YOU! -1 ❤', '#FF515B'); burst(p.x, p.y, '#875CFF', 26); sound.play('alarm'); if (g.hearts <= 0) { endGame(); return; } p.x += ((p.x - b.x) / (d || 1)) * 30; if (solid(p.x, p.y)) { p.x = 10 * T; p.y = 6 * T; } }
      }
    }

    // pickups
    g.pickT -= dt;
    if (g.pickT <= 0) { g.pickT = 12 + Math.random() * 6; const s = randFree(); g.picks.push({ x: s.x, y: s.y, kind: Math.random() < 0.65 ? 'shield' : 'boost', t: 10 }); sound.play('notify'); }
    g.picks = g.picks.filter((pk) => {
      pk.t -= dt; if (pk.t <= 0) return false;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 30) {
        if (pk.kind === 'shield') { p.shield = 8; float(p.x, p.y - 44, 'NEUROCALL SHIELD!', '#43E6A0'); sound.play('shield'); setBanner('🛡 NeuroCall shield: AI voices are flagged for 8s and clones run away (simulated)'); setTimeout(() => setBanner(null), 2600); }
        else { p.boost = 5; float(p.x, p.y - 44, 'CHAI BOOST!', '#FFB547'); sound.play('success'); }
        burst(pk.x, pk.y, pk.kind === 'shield' ? '#43E6A0' : '#FFB547', 22); return false;
      }
      return true;
    });

    g.parts = g.parts.filter((q) => { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt; return q.life > 0; });
    g.floats = g.floats.filter((f) => { f.life -= dt; f.y -= 40 * dt; return f.life > 0; });
  }

  function draw(ctx: CanvasRenderingContext2D, g: NonNullable<typeof G.current>) {
    ctx.save();
    if (g.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * g.shake, (Math.random() - 0.5) * 14 * g.shake);
    ctx.drawImage(g.world, 0, 0);
    // pickups
    for (const pk of g.picks) {
      const bob = Math.sin(g.t * 5 + pk.x) * 4; const c = pk.kind === 'shield' ? '#43E6A0' : '#FFB547';
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(pk.x - 10, pk.y + 12, 20, 4);
      ctx.fillStyle = '#000'; ctx.fillRect(pk.x - 13, pk.y - 15 + bob, 26, 26); ctx.fillStyle = c; ctx.fillRect(pk.x - 10, pk.y - 12 + bob, 20, 20);
      ctx.fillStyle = '#000'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center'; ctx.fillText(pk.kind === 'shield' ? 'N' : '☕', pk.x, pk.y + 3 + bob);
      if (pk.t < 3 && Math.floor(g.t * 8) % 2) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(pk.x - 10, pk.y - 12 + bob, 20, 20); }
    }
    // entities sorted by y
    type D = { y: number; f: () => void };
    const list: D[] = [];
    g.npcs.forEach((n) => list.push({ y: n.y, f: () => {
      drawPerson(ctx, n.x, n.y, n.pal, n.call ? 0 : n.frame);
      ctx.fillStyle = '#fff'; ctx.font = '11px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText(n.name, n.x, n.y + 30);
      if (n.call) {
        const pct = n.call.t / n.call.max; const shake = Math.sin(g.t * 40) * 2; const near = Math.hypot(n.x - g.p.x, n.y - g.p.y) < 60;
        ctx.strokeStyle = pct > 0.5 ? '#43E6A0' : pct > 0.25 ? '#FFB547' : '#FF515B'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(n.x, n.y - 46, 17, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx.stroke();
        sprite(ctx, PHONE, { X: '#000', G: pct > 0.25 ? '#43E6A0' : '#FF515B', W: '#fff' }, n.x - 8 + shake, n.y - 58, 4);
        if (g.p.shield > 0 && n.call.item.answer === 'verify') { ctx.fillStyle = '#FF515B'; ctx.fillRect(n.x - 26, n.y - 80, 52, 14); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace'; ctx.fillText('AI VOICE', n.x, n.y - 69); }
        if (near) { ctx.fillStyle = '#000'; ctx.fillRect(n.x - 46, n.y - 98, 92, 18); ctx.fillStyle = '#FFB547'; ctx.font = 'bold 11px "Pixelify Sans", monospace'; ctx.fillText('SPACE: TAKE CALL', n.x, n.y - 85); }
      }
    } }));
    g.bots.forEach((b) => list.push({ y: b.y, f: () => {
      if (b.alive < 1) return;
      const fl = Math.floor(g.t * 10) % 2;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(b.x - 10, b.y + 12, 20, 5);
      if (Math.random() < 0.15) { ctx.fillStyle = 'rgba(54,217,255,.5)'; ctx.fillRect(b.x - 14 + Math.random() * 6, b.y - 20 + Math.random() * 30, 28, 3); }
      sprite(ctx, BOT, { D: '#1a1026', R: '#FF515B', P: fl ? '#6a3aa8' : '#875CFF' }, b.x - 12, b.y - 18 + Math.sin(g.t * 6 + b.x) * 2, 3);
      ctx.fillStyle = fl ? '#875CFF' : '#6a3aa8'; for (let i = 0; i < 4; i++) ctx.fillRect(b.x - 12 + i * 6 + (fl ? 3 : 0), b.y + 6, 3, 5);
    } }));
    const p = g.p;
    list.push({ y: p.y, f: () => {
      if (p.shield > 0) { ctx.strokeStyle = `rgba(67,230,160,${0.5 + Math.sin(g.t * 10) * 0.3})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y - 4, 30, 0, 6.28); ctx.stroke(); }
      if (p.inv > 0 && Math.floor(g.t * 12) % 2) return;
      drawPerson(ctx, p.x, p.y, ['#0e0e10', '#e8b896', '#36D9FF'], p.frame, p.stun > 0);
      ctx.fillStyle = '#36D9FF'; ctx.font = 'bold 12px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText('YOU', p.x, p.y + 30);
      ctx.fillStyle = '#FFB547'; ctx.beginPath(); ctx.moveTo(p.x - 5, p.y - 34); ctx.lineTo(p.x + 5, p.y - 34); ctx.lineTo(p.x, p.y - 28); ctx.fill();
      if (p.stun > 0) { ctx.fillStyle = '#fff'; ctx.font = '14px monospace'; ctx.fillText('✦', p.x - 10 + Math.sin(g.t * 10) * 8, p.y - 34); }
    } });
    list.sort((a, b) => a.y - b.y).forEach((d) => d.f());
    for (const q of g.parts) { ctx.globalAlpha = Math.min(1, q.life * 2); ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.s, q.s); }
    ctx.globalAlpha = 1;
    for (const f of g.floats) { ctx.globalAlpha = Math.min(1, f.life); ctx.font = 'bold 16px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(f.text, f.x + 2, f.y + 2); ctx.fillStyle = f.c; ctx.fillText(f.text, f.x, f.y); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  const start = () => { G.current = initState(); keys.current = {}; setPopup(null); setPaused(false); setScreen('play'); sound.play('notify'); };
  const hold = (k: string, v: boolean) => { keys.current[k] = v; };
  const g = G.current;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-display text-sm font-bold text-[#FFB547]">ARCADE MODE</div>
          <h1 className="font-display text-4xl font-bold md:text-5xl" style={{ textShadow: '3px 3px 0 #875CFF, 6px 6px 0 #000' }}>CALL RUSH</h1>
        </div>
        <div className="font-mono text-xs text-mute">Best: <span className="text-white">{Math.max(best, screen === 'over' && g ? g.score : 0)}</span></div>
      </div>

      <div className="relative mx-auto overflow-hidden border-4 border-black" style={{ maxWidth: W, boxShadow: '0 8px 0 #000' }}>
        {/* HUD */}
        {screen === 'play' && (
          <div className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center gap-2 bg-black/70 px-3 py-2 font-display text-sm md:gap-4 md:text-base">
            <span>{'❤️'.repeat(Math.max(0, hud.hearts))}{'🖤'.repeat(Math.max(0, 3 - hud.hearts))}</span>
            <span className="text-[#FFB547]">★ {hud.score}</span>
            <span className="text-neon">x{hud.combo}</span>
            <span className="text-cyan">LVL {hud.level}</span>
            {hud.shield > 0 && <span className="flex items-center gap-1 text-neon"><ShieldCheck size={14} />{Math.ceil(hud.shield)}s</span>}
            <span className={`ml-auto ${hud.time <= 10 ? 'animate-pulse text-danger' : ''}`}>⏱ {hud.time}s</span>
            <button onClick={() => setPaused((x) => !x)} className="border-2 border-white/30 p-1" aria-label="Pause">{paused ? <Play size={14} /> : <Pause size={14} />}</button>
          </div>
        )}
        <canvas ref={cvs} width={W} height={H} className="block w-full bg-[#3e8e47]" style={{ imageRendering: 'pixelated', aspectRatio: `${W}/${H}` }} />

        <AnimatePresence>
          {banner && screen === 'play' && (
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className="absolute inset-x-4 bottom-4 z-10 border-[3px] border-black bg-[#1d1a2e] px-4 py-2 text-center font-display text-sm md:text-base">{banner}</motion.div>
          )}
        </AnimatePresence>

        {/* call popup */}
        <AnimatePresence>
          {popup && g && (
            <motion.div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div initial={{ scale: 0.6, rotate: -3 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300 }} className="w-full max-w-lg border-4 border-black bg-[#17181f] p-5" style={{ boxShadow: 'inset 4px 4px 0 rgba(255,255,255,.08), 0 8px 0 #000' }}>
                <div className="flex items-center justify-between font-display text-sm"><span className="text-cyan">📞 {g.npcs[popup.npc].name.toUpperCase()}'S PHONE · {popup.item.channel}</span><span className="text-[#FFB547]">⏱ {Math.ceil(g.npcs[popup.npc].call?.t ?? 0)}s</span></div>
                <p className="mt-3 font-display text-xl leading-snug md:text-2xl">{popup.item.text}</p>
                {popup.shield && (
                  <div className={`mt-3 border-[3px] border-black px-3 py-2 font-display text-sm font-bold ${popup.item.answer === 'verify' ? 'bg-danger text-white' : 'bg-neon text-black'}`}>
                    🛡 NEUROCALL (SIMULATED): {popup.item.answer === 'verify' ? 'AI-GENERATED / HIGH-RISK CALL DETECTED' : 'NO AI-VOICE INDICATORS'}
                  </div>
                )}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button className="btn btn-danger !py-4" onClick={() => resolve('verify')}>🛡 Hang up and verify <span className="opacity-60">[J]</span></button>
                  <button className="btn btn-safe !py-4" onClick={() => resolve('ok')}>✅ It's fine <span className="opacity-60">[K]</span></button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {paused && screen === 'play' && !popup && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70"><div className="font-display text-5xl font-bold">PAUSED</div><button className="btn btn-primary mt-6" onClick={() => setPaused(false)}>Resume</button></div>
        )}

        {screen === 'start' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-[#1d1a2e]/95 to-black/95 p-4 text-center">
            <motion.div animate={{ rotate: [-6, 6, -6] }} transition={{ repeat: Infinity, duration: 0.3 }} className="text-6xl">📞</motion.div>
            <h2 className="mt-3 font-display text-4xl font-bold md:text-6xl" style={{ textShadow: '4px 4px 0 #875CFF' }}>CALL RUSH</h2>
            <p className="mt-3 max-w-xl text-white/80">Scammers are calling your whole neighbourhood. Run to every ringing phone and decide: <b className="text-danger">scam</b> or <b className="text-neon">genuine</b>? Dodge the purple voice-clone bots. One touch costs you a life. Grab <b className="text-neon">N</b> NeuroCall shields to flag AI voices.</p>
            <div className="mt-5 grid grid-cols-2 gap-2 font-mono text-xs text-mute md:grid-cols-4">
              <span className="border-2 border-white/15 px-2 py-1">WASD / arrows: run</span><span className="border-2 border-white/15 px-2 py-1">SPACE: take call</span><span className="border-2 border-white/15 px-2 py-1">J / K: decide</span><span className="border-2 border-white/15 px-2 py-1">P: pause</span>
            </div>
            <button className="btn btn-primary mt-6 !px-10 !py-4 text-lg" onClick={start}><Play size={18} fill="currentColor" /> PLAY</button>
            <p className="mt-3 text-xs text-mute">3 lives · 120 seconds · gets faster every 30s</p>
          </div>
        )}

        {screen === 'over' && g && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/85 p-4 text-center">
            <div className="font-display text-sm font-bold text-[#FFB547]">{g.hearts > 0 ? 'SHIFT COMPLETE!' : 'YOUR NEIGHBOURHOOD GOT SCAMMED'}</div>
            <div className="mt-2 font-display text-6xl font-bold" style={{ textShadow: '4px 4px 0 #875CFF' }}>{g.score}</div>
            <div className="mt-3 flex flex-wrap justify-center gap-3 font-display text-sm"><span className="border-2 border-black bg-neon/20 px-3 py-1">🛡 {g.blocked} scams blocked</span><span className="border-2 border-black bg-cyan/20 px-3 py-1">✓ {g.saved} calls handled</span><span className="border-2 border-black bg-danger/20 px-3 py-1">✗ {g.lost} people scammed</span></div>
            <p className="mt-4 max-w-md text-sm text-mute">In real life there's no shield pickup. Neural Defend's NeuroCall is built to give that kind of real-time warning on AI-generated calls.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button className="btn btn-ghost" onClick={start}>Play again</button>
              <a className="btn btn-ghost" href="https://neuraldefend.com/" target="_blank" rel="noreferrer">Meet NeuroCall ↗</a>
              <motion.button animate={{ scale: [1, 1.06, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} className="btn btn-primary !px-6 !py-4 text-base" onClick={() => go('banking')}>📞 That was a game. Now take a real scam call →</motion.button>
            </div>
          </div>
        )}
      </div>

      {/* touch controls */}
      {screen === 'play' && (
        <div className="mx-auto mt-4 flex max-w-[960px] items-center justify-between md:hidden">
          <div className="grid grid-cols-3 gap-1">
            {[['', ''], ['w', '▲'], ['', ''], ['a', '◀'], ['', ''], ['d', '▶'], ['', ''], ['s', '▼'], ['', '']].map(([k, l], i) => k ? (
              <button key={i} className="btn btn-ghost h-14 w-14 !p-0 text-xl" onPointerDown={() => hold(k, true)} onPointerUp={() => hold(k, false)} onPointerLeave={() => hold(k, false)}>{l}</button>
            ) : <span key={i} />)}
          </div>
          <button className="btn btn-primary h-20 w-20 !rounded-full !p-0 text-sm" onPointerDown={() => hold(' ', true)}>CALL</button>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-mute">Call snippets are fictional. The shield's "AI voice" flag is a game simulation inspired by NeuroCall.</p>
    </div>
  );
}
