// Voice Reality — blind A/B test with verified ground truth.
// Duel mode: a host records a genuine human line (stays on-device), the browser
// synthesises the same line. A challenger picks the synthetic one.
// Studio mode: drop licensed, labelled pairs into /voice/manifest.json.
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { englishVoices, sound, speech } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { PageHeader, SimBadge, Waveform } from './ui';
import { HUMAN_CLIPS } from '../lib/voicePack';
import { AI_CLIPS } from '../lib/neuralVoices';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Reality Master'];
const LINES = [
  'Hi, it\'s me. Can you call me back when you get this? It\'s kind of urgent.',
  'Your package is waiting at the front desk. Pick it up before six.',
  'I\'m stuck at the airport and my card isn\'t working. Can you help me out?',
  'Please approve the payment before the meeting. I\'ll explain later.',
  'Hey, don\'t forget dinner at eight tonight. Mom is cooking.',
];
type Pair = { level: number; real: string; synthetic: string; credit?: string };
type Src = { kind: 'audio'; url: string } | { kind: 'tts'; text: string; level: number; female?: boolean };

const FEMALE = /female|woman|samantha|victoria|karen|moira|tessa|zira|aria|jenny|libby|sonia|natasha|serena|fiona|ava|allison|susan|emma|michelle/i;
function ttsFor(level: number, female = false) {
  const all = englishVoices();
  const fem = all.filter((v) => FEMALE.test(v.name) && !/\bmale\b/i.test(v.name));
  const vs = female && fem.length ? fem : all;
  const natural = vs.filter((v) => /natural|neural|online|google|premium|enhanced/i.test(v.name));
  const robotic = vs.filter((v) => !natural.includes(v));
  if (level <= 1) return { voice: robotic[0] ?? vs[0], pitch: level === 0 ? 1.5 : 1.25, rate: level === 0 ? 1.35 : 1.15 };
  return { voice: (natural.length ? natural : vs)[level % Math.max(1, (natural.length ? natural : vs).length)], pitch: 1, rate: level >= 4 ? 1 : 1.05 };
}

export function VoiceReality() {
  const { player, award, update, unlock, markPlayed, track } = usePlayer();
  const [level, setLevel] = useState(0);
  const [studio, setStudio] = useState<Pair[]>([]);
  const [mode, setMode] = useState<'real' | 'duel' | 'studio'>('real');
  const [clipIdx, setClipIdx] = useState(0);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [humanUrl, setHumanUrl] = useState('');
  const [micErr, setMicErr] = useState('');
  const [round, setRound] = useState<{ a: Src; b: Src; synth: 'A' | 'B' } | null>(null);
  const [playing, setPlaying] = useState<'A' | 'B' | null>(null);
  const [paused, setPaused] = useState(false);
  const [vol, setVol] = useState(0.9);
  const [pick, setPick] = useState<'A' | 'B' | null>(null);
  const [streak, setStreak] = useState(0);
  const [line, setLine] = useState(LINES[0]);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => { fetch('voice/manifest.json').then((r) => r.ok ? r.json() : []).then((d: Pair[]) => Array.isArray(d) && setStudio(d)).catch(() => {}); }, []);
  useEffect(() => () => { audio.current?.pause(); speech.stop(); }, []);

  const startRec = async () => {
    setMicErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream); const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => { setHumanUrl(URL.createObjectURL(new Blob(chunks, { type: r.mimeType }))); stream.getTracks().forEach((t) => t.stop()); };
      r.start(); setRec(r); sound.play('click');
    } catch { setMicErr('Microphone unavailable or permission denied. You can still use Studio mode.'); }
  };
  const stopRec = () => { rec?.stop(); setRec(null); };

  const realRound = () => {
    const pool = HUMAN_CLIPS.filter((c) => c.level === level); const list = pool.length ? pool : HUMAN_CLIPS;
    const clip = list[clipIdx % list.length]; setClipIdx((i) => i + 1);
    const synthFirst = Math.random() < 0.5;
    const real: Src = { kind: 'audio', url: clip.src }; const fake: Src = level >= 1 && AI_CLIPS[clip.id] ? { kind: 'audio', url: AI_CLIPS[clip.id] } : { kind: 'tts', text: clip.text, level, female: true };
    setRound(synthFirst ? { a: fake, b: real, synth: 'A' } : { a: real, b: fake, synth: 'B' }); setPick(null); setPlaying(null);
  };
  const newRound = (p?: Pair) => {
    const synthFirst = Math.random() < 0.5;
    const real: Src = p ? { kind: 'audio', url: p.real } : { kind: 'audio', url: humanUrl };
    const fake: Src = p ? { kind: 'audio', url: p.synthetic } : { kind: 'tts', text: line, level };
    setRound(synthFirst ? { a: fake, b: real, synth: 'A' } : { a: real, b: fake, synth: 'B' });
    setPick(null); setPlaying(null);
  };

  const stopAll = () => { audio.current?.pause(); speech.stop(); setPlaying(null); setPaused(false); };
  const play = (which: 'A' | 'B', after?: () => void) => {
    if (!round) return;
    if (playing === which && !paused) { audio.current?.pause(); speech.pause(); setPaused(true); return; }
    if (playing === which && paused) { audio.current?.play(); speech.resume(); setPaused(false); return; }
    stopAll();
    const src = which === 'A' ? round.a : round.b;
    setPlaying(which);
    const end = () => { setPlaying(null); after?.(); };
    if (src.kind === 'audio') { const el = new Audio(src.url); el.volume = vol; el.onended = end; audio.current = el; void el.play(); }
    else { const t = ttsFor(src.level, src.female); speech.volume = vol; speech.speakWith(src.text, t.voice, t.pitch, t.rate, { onEnd: end }); }
  };
  const compare = () => play('A', () => setTimeout(() => play('B'), 400));

  const answer = (w: 'A' | 'B') => {
    if (!round || pick) return; stopAll(); setPick(w);
    const ok = w === round.synth; sound.play(ok ? 'success' : 'fail');
    const ns = ok ? streak + 1 : 0; setStreak(ns);
    award(ok ? 20 + level * 10 : 5, ok ? 'Voice Reality: spotted the synthetic voice' : 'Voice Reality: fooled');
    update((p) => {
      const vc = p.stats.voiceCorrect + (ok ? 1 : 0);
      if (vc >= 3) setTimeout(() => unlock('voice-detective'), 0);
      return { ...p, stats: { ...p.stats, voiceCorrect: vc, voiceTotal: p.stats.voiceTotal + 1 }, best: { ...p.best, voiceStreak: Math.max(p.best.voiceStreak, ns) } };
    });
    markPlayed('voice'); track(`voice:${ok}`);
  };

  const acc = player.stats.voiceTotal ? Math.round((player.stats.voiceCorrect / player.stats.voiceTotal) * 100) : 0;
  const Card = ({ w }: { w: 'A' | 'B' }) => {
    const revealed = !!pick; const isSynth = round?.synth === w;
    return (
      <div className="glass rounded-3xl p-5" style={revealed ? { borderColor: isSynth ? '#FF515B88' : '#43E6A088' } : undefined}>
        <div className="mb-3 flex items-center justify-between"><span className="font-display text-xl font-bold">Audio {w}</span>{revealed && <span className="chip" style={{ color: isSynth ? '#FF515B' : '#43E6A0' }}>{isSynth ? 'AI-generated' : 'Genuine human'}</span>}</div>
        <Waveform active={playing === w && !paused} color={revealed ? (isSynth ? '#FF515B' : '#43E6A0') : '#36D9FF'} seed={w === 'A' ? 3 : 7} />
        <div className="mt-4 flex gap-2">
          <button className="btn btn-ghost flex-1 !py-2" onClick={() => play(w)}>{playing === w && !paused ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Play</>}</button>
          <button className="btn btn-ghost !py-2" onClick={() => { stopAll(); setTimeout(() => play(w), 50); }} aria-label="Replay"><RotateCcw size={14} /></button>
          <button className="btn btn-danger !py-2" disabled={!!pick} onClick={() => answer(w)}>This one is AI</button>
        </div>
      </div>
    );
  };

  return (
    <div>
      <PageHeader label="Game mode 03 · Voice Reality" title="CAN YOUR EARS DETECT THE LIE?" sub="Two recordings of the same line. One is a genuine human, one is synthetic. Every answer is checked against a known label, never guessed." accent="#36D9FF">
        <div className="flex gap-4 font-mono text-xs"><div><div className="label">Accuracy</div><div className="text-2xl text-white">{acc}%</div></div><div><div className="label">Streak</div><div className="text-2xl text-white">{streak}</div></div><div><div className="label">Best</div><div className="text-2xl text-white">{player.best.voiceStreak}</div></div></div>
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {LEVELS.map((l, i) => <button key={l} onClick={() => setLevel(i)} className={`chip !py-1.5 ${level === i ? '!border-cyan !text-white' : ''}`}>{l}</button>)}
        <span className="ml-auto flex items-center gap-2 text-xs text-mute"><Volume2 size={14} /><input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => { setVol(+e.target.value); if (audio.current) audio.current.volume = +e.target.value; }} /></span>
      </div>
      <div className="mb-5 flex gap-2">
        <button className={`btn !py-2 ${mode === 'real' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setMode('real'); setRound(null); }}>Real voice lab</button>
        <button className={`btn !py-2 ${mode === 'duel' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setMode('duel'); setRound(null); }}>Duel mode (record a human)</button>
        <button className={`btn !py-2 ${mode === 'studio' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setMode('studio'); setRound(null); }}>Studio pack {studio.length ? `(${studio.length})` : ''}</button>
      </div>

      {!round && mode === 'real' && (
        <div className="glass rounded-3xl p-6 md:p-8">
          <div className="label mb-2 text-cyan">Real human vs AI</div>
          <h2 className="font-display text-2xl font-bold">One clip is a real woman reading aloud. The other is an AI reading the same words.</h2>
          <p className="mt-2 text-sm text-mute">The human clips are genuine recordings from the public-domain LJ Speech dataset. From Intermediate up, the AI clip comes from a modern neural voice model (Kokoro, open source) and is genuinely hard to tell apart. Beginner uses your device's basic voice. Use headphones.</p>
          <button className="btn btn-primary mt-5" onClick={realRound}><Play size={16} /> Start round ({LEVELS[level]})</button>
          <p className="mt-4 text-[11px] text-mute/70">Human audio: LJ Speech Dataset (public domain), LibriVox readings by Linda Johnson.</p>
        </div>
      )}
      {!round && mode === 'duel' && (
        <div className="glass rounded-3xl p-6 md:p-8">
          <div className="label mb-2 text-cyan">Step 1 · Host records the genuine voice</div>
          <p className="text-sm text-mute">Pick a line and read it aloud. The recording stays in this browser and is never uploaded. Then hand the device to a friend for Step 2.</p>
          <div className="mt-4 grid gap-2">{LINES.map((l) => <button key={l} onClick={() => setLine(l)} className="choice" style={line === l ? { borderColor: '#36D9FF' } : undefined}><span className="text-sm">"{l}"</span></button>)}</div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!rec ? <button className="btn btn-danger" onClick={startRec}><Mic size={16} /> {humanUrl ? 'Re-record' : 'Record'}</button> : <button className="btn btn-danger animate-pulse" onClick={stopRec}><Square size={16} /> Stop recording</button>}
            {humanUrl && <audio src={humanUrl} controls className="h-10" />}
            <button className="btn btn-primary" disabled={!humanUrl} onClick={() => newRound()}>Step 2 · Start blind test ({LEVELS[level]})</button>
          </div>
          {micErr && <p className="mt-3 text-sm text-danger">{micErr}</p>}
          <p className="mt-4 text-xs text-mute">Difficulty changes the synthetic voice: Beginner uses a robotic, sped-up voice, and Reality Master uses the most natural voice your device offers.</p>
        </div>
      )}
      {!round && mode === 'studio' && (
        <div className="glass rounded-3xl p-6">
          {studio.length ? (<><p className="mb-4 text-sm text-mute">{studio.length} licensed, labelled pairs loaded.</p><button className="btn btn-primary" onClick={() => newRound(studio.filter((p) => p.level === level)[0] ?? studio[Math.floor(Math.random() * studio.length)])}>Start a studio round</button></>) : (
            <div className="text-sm text-mute"><p className="mb-2 text-white">No studio pack installed yet.</p><p>To add curated recordings, place licensed or original audio next to the site and list them in <code className="font-mono text-cyan">voice/manifest.json</code>:</p><pre className="mt-3 overflow-x-auto rounded-xl bg-black/40 p-3 font-mono text-xs">{`[{ "level": 2, "real": "voice/real-01.mp3", "synthetic": "voice/ai-01.mp3", "credit": "Recorded with consent" }]`}</pre><p className="mt-2">Labels come only from this file, never from guessing.</p></div>
          )}
        </div>
      )}

      {round && (
        <div className="grid gap-5">
          <div className="grid gap-5 md:grid-cols-2"><Card w="A" /><Card w="B" /></div>
          <div className="flex flex-wrap gap-3"><button className="btn btn-ghost" onClick={compare}>▶ Compare A then B</button>{pick && <button className="btn btn-primary" onClick={() => mode === 'real' ? realRound() : mode === 'duel' ? setRound(null) : newRound(studio[Math.floor(Math.random() * studio.length)])}>Next round</button>}</div>
          {pick && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
              <h2 className="font-display text-4xl font-bold" style={{ color: pick === round.synth ? '#43E6A0' : '#FF515B' }}>{pick === round.synth ? 'YOU GOT IT!' : 'YOU WERE FOOLED!'}</h2>
              <p className="mt-2 text-sm text-mute">Verified ground truth: Audio {round.synth} was synthetic. On a phone line, compression strips away the small artifacts that give synthetic voices away, while modern models copy breathing, pauses and accent. A good ear helps, but it isn't a reliable defence, and no human or game can catch every AI voice. That's why verification habits, and detection technology like Neural Defend's NeuroCall, matter.</p>
              <div className="mt-3"><SimBadge text="Detection here is by you, not by a model" /></div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
