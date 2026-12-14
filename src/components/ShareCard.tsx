// Shareable results card — rendered to a canvas so it can be downloaded
// as a PNG or passed to the native share sheet.
import { useEffect, useRef, useState } from 'react';
import { Copy, Download, Share2 } from 'lucide-react';
import { rankFor } from '../lib/data';
import { usePlayer } from '../lib/store';

export function ShareCard({ headline = 'I COMPLETED THE TRUST PROTOCOL.', stat }: { headline?: string; stat?: string }) {
  const { player, notify, track } = usePlayer();
  const ref = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState('');
  const acc = player.stats.voiceTotal ? Math.round((player.stats.voiceCorrect / player.stats.voiceTotal) * 100) : null;
  const line = stat ?? (acc !== null ? `My AI Voice Detection Score: ${acc}%` : `Scams identified: ${player.stats.scamsIdentified}`);
  const rank = rankFor(player.xp).rank.name;
  const gameUrl = typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';

  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!;
    const W = 1200, H = 630; c.width = W; c.height = H;
    const draw = () => {
      ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(950, 120, 20, 950, 120, 700); g.addColorStop(0, 'rgba(135,92,255,.45)'); g.addColorStop(1, 'rgba(135,92,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const g2 = ctx.createRadialGradient(150, 600, 10, 150, 600, 500); g2.addColorStop(0, 'rgba(54,217,255,.25)'); g2.addColorStop(1, 'rgba(54,217,255,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(135,92,255,.08)'; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      // waveform
      for (let i = 0; i < 70; i++) { const h = Math.abs(Math.sin(i * 0.4) * Math.sin(i * 0.13)) * 140 + 8; ctx.fillStyle = `rgba(54,217,255,${0.25 + h / 300})`; ctx.fillRect(640 + i * 8, 330 - h / 2, 4, h); }
      ctx.fillStyle = '#36D9FF'; ctx.font = '600 22px "JetBrains Mono", monospace'; ctx.fillText('THE TRUST PROTOCOL', 72, 96);
      ctx.fillStyle = '#fff'; ctx.font = '700 54px "Space Grotesk", sans-serif';
      wrap(ctx, headline, 72, 190, 620, 62);
      ctx.fillStyle = '#CFC2FF'; ctx.font = '600 34px "Space Grotesk", sans-serif'; ctx.fillText(line, 72, 380);
      ctx.fillStyle = '#A0A4AE'; ctx.font = '400 26px Inter, sans-serif'; ctx.fillText(`Rank: ${rank}  ·  ${player.xp} XP  ·  ${player.achievements.length}/7 badges`, 72, 430);
      ctx.fillStyle = '#43E6A0'; ctx.font = '600 22px "JetBrains Mono", monospace'; ctx.fillText('CAN YOU TELL WHAT\'S REAL?', 72, 540);
      ctx.fillStyle = '#A0A4AE'; ctx.font = '400 20px Inter, sans-serif'; ctx.fillText('Inspired by Neural Defend · neuraldefend.com', 72, 575);
      setUrl(c.toDataURL('image/png'));
    };
    if (document.fonts?.ready) document.fonts.ready.then(draw); else draw();
  }, [headline, line, rank, player.xp, player.achievements.length]);

  const text = `${headline}\n${line}\nCan you tell a cloned voice from a real one? ${gameUrl}`;
  const share = async () => {
    track('share');
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], 'trust-protocol-result.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
      if (navigator.share) { await navigator.share({ text }); return; }
    } catch { /* user cancelled */ return; }
    await navigator.clipboard?.writeText(text); notify('Copied to clipboard', 'Paste it anywhere to share.');
  };

  return (
    <div className="glass rounded-3xl p-5">
      <div className="label mb-3">Shareable results card</div>
      <canvas ref={ref} className="w-full rounded-2xl border border-white/10" style={{ aspectRatio: '1200/630' }} />
      <div className="mt-4 flex flex-wrap gap-2">
        <a className="btn btn-ghost !py-2" href={url} download="trust-protocol-result.png" onClick={() => track('share:download')}><Download size={14} /> Download PNG</a>
        <button className="btn btn-ghost !py-2" onClick={share}><Share2 size={14} /> Share</button>
        <button className="btn btn-ghost !py-2" onClick={async () => { await navigator.clipboard?.writeText(text); notify('Copied to clipboard'); }}><Copy size={14} /> Copy text</button>
      </div>
    </div>
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' '); let line = '';
  for (const w of words) { const t = line + w + ' '; if (ctx.measureText(t).width > max && line) { ctx.fillText(line, x, y); line = w + ' '; y += lh; } else line = t; }
  ctx.fillText(line, x, y);
}
