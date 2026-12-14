// Digital Forensics — fictional case files with flaggable indicators.
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FileAudio, FileImage, FileVideo, Flag, Gavel } from 'lucide-react';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { PageHeader, SimBadge, go, rng } from './ui';

type Ind = { id: string; label: string; detail: string; suspicious: boolean };
type Evidence = { id: string; name: string; type: 'audio' | 'image' | 'video'; seam?: number; meta: [string, string][]; indicators: Ind[] };
type Case = { id: string; title: string; brief: string; verdict: 'manipulated' | 'authentic'; evidence: Evidence[]; timeline: [string, string, boolean][]; report: string };

const CASES: Case[] = [
  { id: 'voicemail', title: 'The Boardroom Voicemail', verdict: 'manipulated', brief: 'Finance received a voicemail from "CEO Vikram Rao" approving an urgent ₹1.5 crore transfer. Was it really him?',
    evidence: [
      { id: 'vm', name: 'voicemail_0214.m4a', type: 'audio', seam: 0.58, meta: [['Duration', '00:00:21.4'], ['Encoder', 'Lavf60.3 (re-encoded)'], ['Created', '02:14:09 local'], ['Channel', 'Mono 16 kHz'], ['Caller ID', '+91 98XX XX4412']],
        indicators: [
          { id: 'a1', label: 'Abrupt change in room tone at 0:12', detail: 'The background noise floor drops to digital silence, a sign of a splice or generated segment.', suspicious: true },
          { id: 'a2', label: 'No breaths across 21 seconds of speech', detail: 'Natural speech has audible breaths. Their absence is typical of some synthesis pipelines.', suspicious: true },
          { id: 'a3', label: 'Mono 16 kHz audio', detail: 'Normal for phone voicemail. Not suspicious on its own.', suspicious: false },
        ] },
    ],
    timeline: [['01:30', 'CEO boards flight SQ-423 (calendar)', true], ['02:14', 'Voicemail left from an unlisted number', true], ['09:02', 'Finance opens voicemail', false], ['09:10', 'Transfer request raised', false]],
    report: 'Manipulated. The voicemail was left while the CEO was airborne, from a number outside the directory. The audio shows a room-tone discontinuity and no breathing, both consistent with synthetic or stitched speech. Recommend blocking the transfer and escalating.' },
  { id: 'claim', title: 'The Insurance Claim Photo', verdict: 'manipulated', brief: 'A motor claim includes a photo of severe bumper damage. The adjuster thinks the damage looks too clean.',
    evidence: [
      { id: 'ph', name: 'IMG_4471.jpg', type: 'image', meta: [['Camera', 'Phone model X12'], ['Software', 'PhotoStudio Pro 5.1'], ['Captured (EXIF)', '14 Mar, 10:02'], ['Modified', '19 Mar, 23:47'], ['GPS', 'Absent']],
        indicators: [
          { id: 'b1', label: 'Editing software in metadata', detail: 'The file was saved by an image editor after capture.', suspicious: true },
          { id: 'b2', label: 'Repeated texture pattern on the bumper', detail: 'Identical scratch clusters appear twice, a copy-move signature.', suspicious: true },
          { id: 'b3', label: 'JPEG compression artifacts', detail: 'Present in almost every phone photo. Not evidence by itself.', suspicious: false },
        ] },
    ],
    timeline: [['14 Mar', 'Photo captured (EXIF)', false], ['18 Mar', 'Claim filed: "accident on 17 Mar"', true], ['19 Mar', 'Photo modified in editor', true]],
    report: 'Manipulated. The capture date is before the claimed accident, the file was modified after the claim was filed, and the damage texture shows a copy-move duplication. Refer to the special investigations unit.' },
  { id: 'clip', title: 'The Viral Statement Clip', verdict: 'authentic', brief: 'A 40-second clip of a city official announcing a water shutdown is going viral, and people say it\'s a deepfake.',
    evidence: [
      { id: 'vd', name: 'press_briefing.mp4', type: 'video', meta: [['Resolution', '1280×720, 30 fps'], ['Encoder', 'Platform re-upload (H.264)'], ['Source', 'Official city channel, livestream archive'], ['Lip-sync offset', '< 40 ms throughout']],
        indicators: [
          { id: 'c1', label: 'Heavy compression blocks on fast motion', detail: 'Caused by social-platform re-encoding. Common, and not proof of manipulation.', suspicious: false },
          { id: 'c2', label: 'Lip-sync consistent for the full clip', detail: 'No drift between mouth movement and audio.', suspicious: false },
          { id: 'c3', label: 'Matches the official livestream archive', detail: 'Frame-for-frame match with the city\'s own upload.', suspicious: false },
        ] },
    ],
    timeline: [['11:00', 'Official livestream begins', false], ['11:14', 'Statement delivered on stream', false], ['12:30', 'Clip re-uploaded and goes viral', false]],
    report: 'Authentic. The clip matches the official archive, lip-sync is stable, and the artifacts come from re-compression. Not every suspicious-looking video is fake. Calling real media fake is its own kind of harm.' },
];

function EvidenceView({ e }: { e: Evidence }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!; const w = (c.width = 720), h = (c.height = 200); const r = rng(e.id.length * 97);
    ctx.fillStyle = '#0a0b10'; ctx.fillRect(0, 0, w, h);
    if (e.type === 'audio') {
      for (let x = 0; x < w; x += 2) { const t = x / w; const silent = Math.abs(t - (e.seam ?? 2)) < 0.03; const env = Math.abs(Math.sin(t * 40)) * 0.7 + 0.2; const a = silent ? 0.01 : (r() * env * 0.8 + 0.05); ctx.fillStyle = silent ? '#FF515B' : '#36D9FF'; ctx.fillRect(x, h / 2 - a * h / 2, 1.5, a * h); }
      ctx.strokeStyle = '#FF515B'; ctx.setLineDash([4, 4]); const sx = (e.seam ?? 0) * w; ctx.strokeRect(sx - 24, 6, 48, h - 12); ctx.fillStyle = '#FF515B'; ctx.font = '11px monospace'; ctx.fillText('0:12', sx - 12, 20);
    } else {
      const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, e.type === 'image' ? '#3a3f4f' : '#1f2a3a'); g.addColorStop(1, '#101116'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      if (e.type === 'image') { ctx.fillStyle = '#5b6170'; ctx.fillRect(120, 90, 480, 70); for (const ox of [200, 420]) for (let i = 0; i < 18; i++) { const q = rng(i + 3); ctx.fillStyle = '#c9ccd4'; ctx.fillRect(ox + q() * 80, 100 + q() * 50, 2 + q() * 10, 1.5); } ctx.strokeStyle = '#FFB547'; ctx.setLineDash([4, 4]); ctx.strokeRect(195, 95, 95, 60); ctx.strokeRect(415, 95, 95, 60); }
      else { for (let f = 0; f < 6; f++) { ctx.fillStyle = '#26324a'; ctx.fillRect(20 + f * 116, 30, 104, 140); ctx.fillStyle = '#d9a27c'; ctx.beginPath(); ctx.ellipse(72 + f * 116, 85, 22, 28, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#5a2622'; ctx.fillRect(64 + f * 116, 98, 16, 2 + (f % 3) * 3); ctx.fillStyle = '#A0A4AE'; ctx.font = '10px monospace'; ctx.fillText(`f${f * 30}`, 24 + f * 116, 164); } }
    }
  }, [e]);
  return <canvas ref={ref} className="w-full rounded-xl border border-white/10" />;
}

export function DigitalForensics() {
  const { award, unlock, update, markPlayed, track } = usePlayer();
  const [ci, setCi] = useState(0);
  const [flags, setFlags] = useState<string[]>([]);
  const [tab, setTab] = useState<'media' | 'meta' | 'timeline'>('media');
  const [verdict, setVerdict] = useState<null | 'manipulated' | 'authentic' | 'inconclusive'>(null);
  const k = CASES[ci]; const e = k.evidence[0];
  const toggle = (id: string) => { sound.play('click'); setFlags((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])); };
  const submit = (v: 'manipulated' | 'authentic' | 'inconclusive') => {
    setVerdict(v); const right = v === k.verdict;
    const correctFlags = e.indicators.filter((i) => i.suspicious === flags.includes(i.id)).length;
    sound.play(right ? 'success' : 'fail');
    award((right ? 60 : 10) + correctFlags * 5, `Forensics: ${k.title}`);
    if (right) { unlock('reality-guardian'); update((p) => ({ ...p, stats: { ...p.stats, forensicsSolved: p.stats.forensicsSolved + 1 } })); }
    markPlayed('forensics'); track(`forensics:${k.id}:${right}`);
  };
  const Icon = e.type === 'audio' ? FileAudio : e.type === 'image' ? FileImage : FileVideo;
  return (
    <div>
      <PageHeader label="Game mode 05 · Digital Forensics" title="Become a digital investigator." sub="Examine the evidence, flag what's suspicious (and only what's suspicious), then deliver a verdict. All case data is fictional." accent="#36D9FF"><SimBadge text="Fictional case files" /></PageHeader>
      <div className="grid gap-5 lg:grid-cols-[240px_1fr_300px]">
        <div className="glass h-fit rounded-3xl p-3">
          <div className="label mb-2 px-2">Case files</div>
          {CASES.map((c, i) => <button key={c.id} onClick={() => { setCi(i); setFlags([]); setVerdict(null); setTab('media'); }} className={`mb-1 w-full rounded-xl px-3 py-2.5 text-left text-sm ${ci === i ? 'bg-cyan/15 text-white' : 'text-mute hover:bg-white/5'}`}>#{String(i + 1).padStart(3, '0')} {c.title}</button>)}
        </div>
        <div className="glass scanlines relative min-w-0 rounded-3xl p-5">
          <p className="mb-4 text-sm text-white/80">{k.brief}</p>
          <div className="mb-3 flex items-center gap-2 font-mono text-xs text-cyan"><Icon size={14} />{e.name}</div>
          <div className="mb-3 flex gap-1">{(['media', 'meta', 'timeline'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`chip !py-1.5 ${tab === t ? '!border-cyan !text-white' : ''}`}>{t === 'media' ? (e.type === 'audio' ? 'Waveform' : e.type === 'image' ? 'Anomaly view' : 'Frames') : t === 'meta' ? 'Metadata' : 'Timeline'}</button>)}</div>
          {tab === 'media' && <EvidenceView e={e} />}
          {tab === 'meta' && <table className="w-full font-mono text-xs">{e.meta.map(([a, b]) => <tr key={a} className="border-b border-white/5"><td className="py-2 text-mute">{a}</td><td className="py-2 text-right">{b}</td></tr>)}</table>}
          {tab === 'timeline' && <ol className="relative ml-2 border-l border-white/10">{k.timeline.map(([t, ev, odd]) => <li key={t + ev} className="mb-3 ml-4"><span className="absolute -left-1.5 mt-1 h-3 w-3 rounded-full" style={{ background: verdict && odd ? '#FF515B' : '#36D9FF' }} /><span className="font-mono text-xs text-mute">{t}</span><div className="text-sm">{ev}</div></li>)}</ol>}
        </div>
        <div className="glass h-fit rounded-3xl p-4">
          <div className="label mb-3">Suspicion indicators</div>
          {e.indicators.map((i) => {
            const f = flags.includes(i.id); const judged = verdict !== null;
            return (
              <button key={i.id} disabled={judged} onClick={() => toggle(i.id)} className="mb-2 w-full rounded-xl border p-3 text-left text-sm transition" style={{ borderColor: judged ? (i.suspicious ? '#FF515B88' : '#43E6A088') : f ? '#FFB547' : 'rgba(255,255,255,.08)', background: f ? 'rgba(255,181,71,.08)' : undefined }}>
                <div className="flex items-start gap-2"><Flag size={14} className="mt-0.5 shrink-0" style={{ color: f ? '#FFB547' : '#A0A4AE' }} />{i.label}</div>
                {judged && <p className="mt-1.5 text-xs text-mute">{i.suspicious ? 'Real indicator: ' : 'Red herring: '}{i.detail}</p>}
              </button>
            );
          })}
          {!verdict ? (
            <div className="mt-4 grid gap-2"><div className="label">Submit conclusion</div>
              <button className="btn btn-danger !py-2" onClick={() => submit('manipulated')}><Gavel size={14} /> Manipulated</button>
              <button className="btn btn-safe !py-2" onClick={() => submit('authentic')}>Authentic</button>
              <button className="btn btn-ghost !py-2" onClick={() => submit('inconclusive')}>Inconclusive</button>
            </div>
          ) : null}
        </div>
      </div>
      {verdict && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-hi mt-6 rounded-3xl p-6">
          <div className="label mb-1">Forensic report · case #{String(ci + 1).padStart(3, '0')}</div>
          <h2 className="font-display text-3xl font-bold" style={{ color: verdict === k.verdict ? '#43E6A0' : '#FF515B' }}>{verdict === k.verdict ? 'VERDICT CONFIRMED.' : `INCORRECT: the evidence points to "${k.verdict}".`}</h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85">{k.report}</p>
          <p className="mt-4 text-sm text-mute">Professional investigators do this with purpose-built tools. Neural Defend's <b className="text-white">NeuroDetect</b> is its forensic investigation instrument for suspicious media. This workstation is a simplified, fictional illustration, not that product.</p>
          <div className="mt-4 flex gap-3">{ci + 1 < CASES.length && <button className="btn btn-primary" onClick={() => { setCi(ci + 1); setFlags([]); setVerdict(null); setTab('media'); }}>Next case</button>}<button className="btn btn-ghost" onClick={() => go('visual')}>Go to Visual Reality</button></div>
        </motion.div>
      )}
    </div>
  );
}
