// IncomingCall — the dialogue engine shared by the Banking Simulator,
// Trust Arena and Daily Challenge. Handles ringing, live dialogue,
// decision timers and Neuro Power-ups, then reports an outcome.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Clock, Lock, Phone, PhoneOff, Radar, ScanLine, Shield, ShieldCheck, Voicemail, Wifi, XCircle } from 'lucide-react';
import { POWER_UPS, type Choice, type Outcome, type PowerUpId, type Scenario } from '../lib/data';
import { sound, speech } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { CALL_AUDIO } from '../lib/neuralVoices';
import { customVoices } from '../lib/customVoices';
import { Bar, HoloAvatar, SimBadge, Waveform, useTyped, type Emotion } from './ui';

export type CallResult = { outcome: Outcome; feedback: string; path: string[]; savedByLock?: boolean; timedOut?: boolean; usedPowerUps: PowerUpId[] };

const PU_ICON: Record<PowerUpId, typeof Shield> = { scan: ScanLine, shield: Shield, check: ShieldCheck, trace: Radar, lock: Lock };

export function PowerUpIcon({ id, size = 18 }: { id: PowerUpId; size?: number }) {
  const I = PU_ICON[id]; return <I size={size} />;
}

export function IncomingCall({ scenario, onDone, powerUps = true, protectedMode = false }: { scenario: Scenario; onDone: (r: CallResult) => void; powerUps?: boolean; protectedMode?: boolean }) {
  const { player, usePowerUp, award } = usePlayer();
  const [phase, setPhase] = useState<'ringing' | 'voicemail' | 'live'>('ringing');
  const [nodeId, setNodeId] = useState(scenario.start);
  const [transcript, setTranscript] = useState<{ who: 'caller' | 'you'; text: string }[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [lineDone, setLineDone] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const [lockArmed, setLockArmed] = useState(false);
  const [panel, setPanel] = useState<null | 'scan' | 'shield' | 'trace'>(null);
  const [intercept, setIntercept] = useState<Choice | null>(null);
  const [used, setUsed] = useState<PowerUpId[]>([]);
  const path = useRef<string[]>([]);
  const [detect, setDetect] = useState<'idle' | 'scanning' | 'alert'>('idle');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopVoice = () => { audioRef.current?.pause(); audioRef.current = null; speech.stop(); };
  const finished = useRef(false);
  const node = scenario.nodes[nodeId];
  const typed = useTyped(phase !== 'ringing' ? node.line : '', 16);

  // ringing
  useEffect(() => {
    if (phase === 'ringing') { sound.duckAmbient(true); sound.startRing(); }
    else sound.stopRing();
    return () => sound.stopRing();
  }, [phase]);
  useEffect(() => () => { stopVoice(); sound.duckAmbient(false); }, []);

  // call clock
  useEffect(() => {
    if (phase !== 'live') return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // speak each line; the decision timer starts once the line is delivered
  useEffect(() => {
    if (phase === 'ringing') return;
    setLineDone(false); setTimeLeft(null); setHighlight((h) => h && false);
    setTranscript((t) => [...t, { who: 'caller', text: node.line }]);
    let typedDone = false, spoken = !speech.enabled;
    const maybeDone = () => { if (typedDone && spoken) setLineDone(true); };
    const tId = setTimeout(() => { typedDone = true; maybeDone(); }, (node.line.length / 2) * 16 + 300);
    const endVoice = () => { setSpeaking(false); spoken = true; maybeDone(); };
    const clip = customVoices.get(`${scenario.id}:${nodeId}`) ?? CALL_AUDIO[`${scenario.id}:${nodeId}`];
    if (clip && speech.enabled) {
      const el = new Audio(clip); el.volume = speech.volume; audioRef.current = el;
      el.onplay = () => setSpeaking(true); el.onended = endVoice; el.onerror = endVoice;
      el.play().catch(endVoice);
    } else {
      speech.speak(node.line, scenario.caller.voice, { onStart: () => setSpeaking(true), onEnd: endVoice });
    }
    if (!speech.enabled) { setSpeaking(true); setTimeout(() => setSpeaking(false), Math.min(6000, node.line.length * 32)); }
    return () => { clearTimeout(tId); audioRef.current?.pause(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId, phase === 'ringing']);

  useEffect(() => { if (lineDone && node.timer) setTimeLeft(node.timer); }, [lineDone, node.timer]);
  useEffect(() => {
    if (!protectedMode || phase === 'ringing') return;
    setDetect('scanning'); sound.play('scan');
    const id = setTimeout(() => { setDetect('alert'); sound.play(scenario.synthetic ? 'alarm' : 'success'); setHighlight(true); }, 2600);
    return () => clearTimeout(id);
  }, [protectedMode, phase, nodeId, scenario.synthetic]);

  const finish = useCallback((r: Omit<CallResult, 'path' | 'usedPowerUps'>) => {
    if (finished.current) return; finished.current = true;
    stopVoice(); sound.duckAmbient(false);
    setTimeout(() => onDone({ ...r, path: path.current, usedPowerUps: used }), 450);
  }, [onDone, used]);

  // decision countdown
  useEffect(() => {
    if (timeLeft === null || paused || intercept) return;
    if (timeLeft <= 0) {
      finish({ outcome: 'risky', timedOut: true, feedback: 'You froze while the caller kept up the pressure, and that\'s exactly what pressure is for. You never have to answer in the moment. Hang up and verify.' });
      return;
    }
    if (timeLeft <= 5) sound.play('tick');
    const id = setTimeout(() => setTimeLeft((t) => (t === null ? t : t - 1)), 1000);
    return () => clearTimeout(id);
  }, [timeLeft, paused, intercept, finish]);

  const choose = (c: Choice) => {
    sound.play('click'); stopVoice();
    path.current.push(c.label);
    setTranscript((t) => [...t, { who: 'you', text: c.label }]);
    setPanel(null); setPaused(false);
    if (c.next) { setNodeId(c.next); return; }
    if (c.transfer && lockArmed) { setIntercept(c); sound.play('alarm'); return; }
    finish({ outcome: c.outcome ?? 'risky', feedback: c.feedback ?? '' });
  };

  const activate = (id: PowerUpId) => {
    if (!usePowerUp(id)) return;
    setUsed((u) => [...u, id]);
    award(POWER_UPS[id].xp, `Used ${POWER_UPS[id].name}`);
    if (id === 'scan') { sound.play('scan'); setPanel('scan'); }
    if (id === 'shield') { sound.play('shield'); setPaused(true); setPanel('shield'); }
    if (id === 'check') { sound.play('success'); setHighlight(true); }
    if (id === 'trace') { sound.play('scan'); setPanel('trace'); }
    if (id === 'lock') { sound.play('shield'); setLockArmed(true); }
  };

  const emotion: Emotion = scenario.id === 'family' ? 'worried' : scenario.id === 'authority' ? 'stern' : 'neutral';
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const c = scenario.caller;

  if (phase === 'ringing') {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center">
        <p className="mb-6 max-w-md text-center text-sm text-mute">{scenario.context}</p>
        <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="glass-hi relative w-full overflow-hidden rounded-[36px] px-6 pb-8 pt-10 text-center">
          <div className="label mb-1 flex items-center justify-center gap-2 text-cyan"><Wifi size={12} /> Incoming call</div>
          {protectedMode && <div className="mx-auto mt-2 inline-flex items-center gap-1.5 border-2 border-black bg-neon px-2 py-1 font-display text-xs font-bold text-black"><ShieldCheck size={12} /> NeuroCall protection ON (simulation)</div>}
          <div className="relative mx-auto my-6 flex h-44 w-44 items-center justify-center">
            <span className="ring-pulse absolute inset-6 rounded-full border border-cyan/50" />
            <span className="ring-pulse absolute inset-6 rounded-full border border-violet/50" style={{ animationDelay: '.6s' }} />
            <div className="overflow-hidden rounded-[22px]"><HoloAvatar hue={c.hue} seed={c.voice.seed ?? 0} size={112} longHair={c.voice.gender === 'f'} /></div>
          </div>
          <div className="font-display text-2xl font-bold">{c.displayAs ?? c.name}</div>
          <div className="mt-1 font-mono text-xs text-mute">{c.number}</div>
          <div className="mt-10 flex items-center justify-around">
            <button onClick={() => { sound.play('click'); setPhase('voicemail'); }} className="group flex flex-col items-center gap-2" aria-label="Decline call">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-danger text-white shadow-[0_0_30px_rgba(255,81,91,.5)] transition group-hover:scale-105"><PhoneOff /></span>
              <span className="text-xs text-mute">Decline</span>
            </button>
            <button onClick={() => { sound.play('click'); setPhase('live'); }} className="group flex flex-col items-center gap-2" aria-label="Answer call">
              <span className="flex h-16 w-16 animate-bounce items-center justify-center rounded-full bg-neon text-black shadow-[0_0_30px_rgba(67,230,160,.55)] transition group-hover:scale-105"><Phone /></span>
              <span className="text-xs text-mute">Answer</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      {/* caller card */}
      <div className="glass relative overflow-hidden rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="chip" style={{ color: phase === 'voicemail' ? '#FFCF8A' : '#43E6A0', borderColor: phase === 'voicemail' ? 'rgba(255,181,71,.4)' : 'rgba(67,230,160,.4)' }}>
            {phase === 'voicemail' ? <><Voicemail size={11} /> Voicemail</> : <><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon" /> Live · {mmss}</>}
          </span>
          {lockArmed && <span className="chip" style={{ color: '#FF8D94', borderColor: 'rgba(255,81,91,.4)' }}><Lock size={11} /> Trust Lock armed</span>}
        </div>
        <div className="flex justify-center"><HoloAvatar hue={c.hue} seed={c.voice.seed ?? 0} speaking={speaking} emotion={emotion} size={200} longHair={c.voice.gender === 'f'} label={`${c.name}, ${c.role}`} /></div>
        <div className="mt-4 text-center">
          <div className="font-display text-xl font-bold">{c.name}</div>
          <div className="text-sm text-mute">{c.role}</div>
          <div className="mt-1 font-mono text-[11px] text-mute/70">{c.number}</div>
        </div>
        <div className="mt-4"><Waveform active={speaking} color={`hsl(${c.hue},90%,65%)`} seed={c.hue} /></div>
        <p className="mt-3 text-center text-[11px] leading-relaxed text-mute/70">{customVoices.keys().some((k) => k.startsWith(scenario.id + ':')) ? 'This caller uses a voice recorded in Voice Studio.' : 'Every caller voice here is AI-generated with an open-source neural voice model. If it sounds real, that\'s exactly the point.'}</p>
      </div>

      {/* dialogue */}
      <div className="flex min-w-0 flex-col gap-4">
        {protectedMode && detect !== 'idle' && <NeuroCallAlert state={detect} synthetic={!!scenario.synthetic} />}
        <div className="glass max-h-[260px] overflow-y-auto rounded-3xl p-5">
          {transcript.slice(0, -1).map((m, i) => (
            <div key={i} className={`mb-3 flex ${m.who === 'you' ? 'justify-end' : ''}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.who === 'you' ? 'bg-violet/20 text-violet-100' : 'bg-white/5 text-white/70'}`}>{m.text}</div>
            </div>
          ))}
          <div className="flex">
            <div className="max-w-[95%] rounded-2xl border border-white/10 bg-white/[.06] px-4 py-3 text-[15px] leading-relaxed">
              <span className="label mb-1 block" style={{ color: `hsl(${c.hue},90%,70%)` }}>{c.name}</span>
              {typed}<span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-cyan" style={{ opacity: typed.length < node.line.length ? 1 : 0 }} />
            </div>
          </div>
        </div>

        {/* timer */}
        <div className="flex items-center gap-3">
          <Clock size={14} className={timeLeft !== null && timeLeft <= 5 ? 'text-danger' : 'text-mute'} />
          <div className="flex-1"><Bar pct={timeLeft === null || !node.timer ? 1 : timeLeft / node.timer} color={timeLeft !== null && timeLeft <= 5 ? '#FF515B' : '#875CFF'} h={4} /></div>
          <span className={`w-16 text-right font-mono text-xs ${timeLeft !== null && timeLeft <= 5 ? 'text-danger' : 'text-mute'}`}>{paused ? 'PAUSED' : timeLeft === null ? 'LISTEN' : `${timeLeft}s`}</span>
        </div>

        {/* power-up panels */}
        <AnimatePresence>{panel && <PowerPanel key={panel} kind={panel} scenario={scenario} onClose={() => { setPanel(null); setPaused(false); }} />}</AnimatePresence>

        {/* choices */}
        <div className="grid gap-2.5">
          {node.choices.map((ch, i) => (
            <motion.button key={nodeId + i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: lineDone ? 1 : 0.35, y: 0 }} transition={{ delay: i * 0.06 }}
              disabled={!lineDone || !!intercept} onClick={() => choose(ch)} className="choice"
              style={highlight && ch.verify ? { borderColor: 'rgba(67,230,160,.7)', boxShadow: '0 0 24px rgba(67,230,160,.25)', background: 'rgba(67,230,160,.08)' } : undefined}>
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/5 font-mono text-xs text-cyan">{String.fromCharCode(65 + i)}</span>
              <span className="text-sm leading-relaxed">{ch.label}</span>
              {highlight && ch.verify && <ShieldCheck size={16} className="ml-auto mt-0.5 shrink-0 text-neon" />}
            </motion.button>
          ))}
        </div>

        {/* power-up dock — big, tappable, playful */}
        {powerUps && player.powerUpsUnlocked && (
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet/10 via-transparent to-cyan/10 p-4">
            <div className="mb-3 flex items-center justify-between"><span className="font-display text-sm font-bold tracking-[0.2em]">⚡ POWER-UPS</span><SimBadge text="Game mechanic" /></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {(Object.keys(POWER_UPS) as PowerUpId[]).map((id, i) => {
                const pu = POWER_UPS[id]; const n = player.powerUps[id];
                const disabled = n <= 0 || (id === 'lock' && lockArmed) || !!intercept;
                return (
                  <motion.button key={id} disabled={disabled} onClick={() => activate(id)} title={pu.desc}
                    initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.05, type: 'spring' }}
                    whileHover={disabled ? undefined : { scale: 1.06, rotate: i % 2 ? 2 : -2 }} whileTap={disabled ? undefined : { scale: 0.92 }}
                    className="relative flex min-h-[118px] flex-col items-center justify-center gap-2 rounded-2xl p-3 text-center disabled:opacity-30"
                    style={{ background: `linear-gradient(160deg, ${pu.color}33, ${pu.color}0a)`, border: `1.5px solid ${pu.color}88`, boxShadow: disabled ? undefined : `0 8px 30px -10px ${pu.color}` }}>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: pu.color, color: '#050505' }}><PowerUpIcon id={id} size={26} /></span>
                    <span className="font-display text-sm font-bold leading-tight">{pu.name}</span>
                    <span className="text-[11px] leading-tight text-white/60">{pu.short}</span>
                    <span className="absolute right-2 top-2 flex gap-0.5">{Array.from({ length: pu.charges }).map((_, k) => <span key={k} className="h-2 w-2 rounded-full" style={{ background: k < n ? pu.color : 'rgba(255,255,255,.15)' }} />)}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}
        <button className="self-start text-xs text-mute underline-offset-4 hover:text-white hover:underline" onClick={() => { path.current.push('Hung up'); finish(scenario.legit
          ? { outcome: 'cautious', feedback: 'Hanging up is always allowed. This call happened to be genuine, so follow up through an official channel so you don\'t miss something real.' }
          : { outcome: 'safe', feedback: 'Hanging up is always allowed. Then verify through a channel you control: the number on your card, a saved contact or the official app.' }); }}>
          <PhoneOff size={12} className="mr-1 inline" /> Hang up now
        </button>
      </div>

      {/* Trust Lock intercept */}
      <AnimatePresence>
        {intercept && (
          <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="glass-hi max-w-md rounded-3xl border-danger/50 p-7 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger/15 text-danger glow-danger"><Lock size={30} /></div>
              <div className="label mb-2 text-danger">Trust Lock engaged</div>
              <h3 className="font-display text-2xl font-bold">High-risk action held</h3>
              <p className="mt-3 text-sm text-mute">You were about to: <span className="text-white">"{intercept.label}"</span>. This would hand over money or a code. Verify the caller through a channel you control first?</p>
              <div className="mt-6 grid gap-2">
                <button className="btn btn-safe" onClick={() => { sound.play('success'); path.current.push('Trust Lock → cancelled and verified'); setIntercept(null); finish({ outcome: 'safe', savedByLock: true, feedback: 'Trust Lock gave you a pause, and you used it. In real life, payment holds, cooling-off periods and second approvers do the same job.' }); }}>Cancel and verify independently</button>
                <button className="btn btn-danger" onClick={() => { const ch = intercept; setIntercept(null); finish({ outcome: ch.outcome ?? 'scammed', feedback: ch.feedback ?? '' }); }}>Release anyway</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PowerPanel({ kind, scenario, onClose }: { kind: 'scan' | 'shield' | 'trace'; scenario: Scenario; onClose: () => void }) {
  const [done, setDone] = useState(false);
  useEffect(() => { const id = setTimeout(() => setDone(true), kind === 'shield' ? 300 : 2200); return () => clearTimeout(id); }, [kind]);
  const color = kind === 'scan' ? '#36D9FF' : kind === 'shield' ? '#875CFF' : '#FFB547';
  const score = useMemo(() => (scenario.synthetic ? 82 + Math.floor(Math.random() * 12) : 6 + Math.floor(Math.random() * 10)), [scenario.synthetic]);
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <div className="relative overflow-hidden rounded-2xl border p-4" style={{ borderColor: color + '55', background: color + '0d' }}>
        {!done && <div className="scan-line" />}
        <div className="mb-2 flex items-center justify-between">
          <span className="label" style={{ color }}>{kind === 'scan' ? 'Neuro Scan · authenticity report' : kind === 'shield' ? 'Voice Shield · timer frozen' : 'Call Trace'}</span>
          <button onClick={onClose} className="text-xs text-mute hover:text-white">Close ✕</button>
        </div>
        {kind === 'scan' && (!done ? <p className="font-mono text-xs text-mute">Analysing spectral texture · prosody · breath patterns…</p> : (
          <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
            <div className="font-display text-4xl font-bold" style={{ color: scenario.synthetic ? '#FF515B' : '#43E6A0' }}>{score}%</div>
            <div>
              <div className="font-semibold">{scenario.synthetic ? 'Synthetic speech indicators: HIGH' : 'Synthetic speech indicators: LOW'}</div>
              <div className="text-xs text-mute">{scenario.synthetic ? 'WARNING: SUSPICIOUS VOICE DETECTED. Treat this caller as unverified.' : 'No strong synthetic markers, but a real voice still doesn\'t prove who is asking. Watch what they request.'}</div>
              <div className="mt-2"><SimBadge text="Simulated result from the game script, not a real detection" /></div>
            </div>
          </div>
        ))}
        {kind === 'shield' && (
          <ul className="grid gap-1.5 text-sm">
            {scenario.redFlags.map((f) => <li key={f} className="flex gap-2"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-danger" />{f}</li>)}
          </ul>
        )}
        {kind === 'trace' && (!done ? <p className="font-mono text-xs text-mute">Resolving carrier → routing hops → registration…</p> : (
          <div className="font-mono text-xs leading-relaxed">
            <div className="text-mute">DISPLAYED: <span className="text-white">{scenario.caller.displayAs ?? scenario.caller.name} · {scenario.caller.number}</span></div>
            <div className="mt-1 text-[#FFCF8A]">→ {scenario.trace}</div>
            <div className="mt-2"><SimBadge text="Fictional trace" /></div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ---------- Outcome screen ----------
export function OutcomeScreen({ scenario, result, xp, onContinue, onReplay, continueLabel = 'Continue' }: { scenario: Scenario; result: CallResult; xp: number; onContinue: () => void; onReplay: () => void; continueLabel?: string }) {
  const [protect, setProtect] = useState(false);
  const o = result.outcome;
  const scammed = o === 'scammed';
  const good = o === 'safe';
  useEffect(() => { sound.play(scammed ? 'fail' : good ? 'success' : 'notify'); if (scammed) setTimeout(() => sound.play('alarm'), 600); }, [scammed, good]);
  const title = scammed ? 'YOU HAVE BEEN SCAMMED!' : good ? (scenario.legit ? 'TRUST VERIFIED.' : 'THREAT IDENTIFIED.') : o === 'cautious' ? 'OVER-CAUTIOUS.' : 'IDENTITY COULD NOT BE VERIFIED.';
  const color = scammed ? '#FF515B' : good ? '#43E6A0' : '#FFB547';
  if (protect) return <ProtectedReplay scenario={scenario} onExit={() => setProtect(false)} />;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative">
      {scammed && <motion.div className="pointer-events-none fixed inset-0 z-[60]" initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 1.4 }} style={{ background: 'radial-gradient(circle, rgba(255,81,91,.5), rgba(255,81,91,.1))' }} />}
      <div className={`glass relative overflow-hidden rounded-3xl p-6 md:p-10 ${scammed ? 'shake' : ''}`} style={{ borderColor: color + '55' }}>
        <div className="absolute inset-x-0 top-0 h-1" style={{ background: color, boxShadow: `0 0 30px ${color}` }} />
        <div className="grid gap-8 md:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-3">
            <HoloAvatar hue={scammed ? 0 : good ? 150 : 40} seed={2} emotion={scammed ? 'shocked' : good ? 'happy' : 'worried'} size={150} label="You" />
            <span className="label">You</span>
          </div>
          <div>
            <div className="mb-2 flex items-center gap-2" style={{ color }}>
              {scammed ? <XCircle size={18} /> : good ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
              <span className="label" style={{ color }}>{scenario.title} · outcome</span>
            </div>
            <h2 className={`font-display text-3xl font-bold md:text-5xl ${scammed ? 'glitch' : ''}`} data-text={title} style={{ color }}>{title}</h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/85">{result.feedback}</p>
            {result.savedByLock && <p className="mt-2 text-sm text-neon">Trust Lock turned a loss into a save.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="chip" style={{ color: '#CFC2FF' }}>+{xp} XP</span>
              {result.usedPowerUps.map((p, i) => <span key={i} className="chip">{POWER_UPS[p].name}</span>)}
              {result.timedOut && <span className="chip" style={{ color: '#FFCF8A' }}>Timed out</span>}
            </div>
          </div>
        </div>

        {scammed && <TransactionSim />}
        {(scammed || o === 'risky') && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.4 }} className="mt-6 flex flex-wrap items-center gap-4 border-[3px] border-black bg-neon/15 p-5" style={{ boxShadow: 'inset 3px 3px 0 rgba(67,230,160,.35), 0 5px 0 #000' }}>
            <span className="flex h-14 w-14 items-center justify-center border-[3px] border-black bg-neon"><ShieldCheck size={28} color="#000" /></span>
            <div className="min-w-0 flex-1">
              <div className="font-display text-xl font-bold">What if Neural Defend had been listening?</div>
              <p className="text-sm text-mute">Replay this exact call with a NeuroCall-style AI-voice detector running, and see the warning you would have had.</p>
            </div>
            <button className="btn btn-primary" onClick={() => { sound.play('shield'); setProtect(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><ShieldCheck size={16} /> Replay with NeuroCall</button>
          </motion.div>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[.02] p-5">
            <div className="label mb-3">Risk assessment · red flags in this call</div>
            <ul className="grid gap-2 text-sm">{scenario.redFlags.map((f) => <li key={f} className="flex gap-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" style={{ color: scenario.legit ? '#43E6A0' : '#FF515B' }} />{f}</li>)}</ul>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[.02] p-5">
            <div className="label mb-3">Your decision path</div>
            <ol className="grid gap-2 text-sm">{result.path.map((p, i) => <li key={i} className="flex gap-2"><span className="font-mono text-cyan">{i + 1}.</span><span className="text-white/80">{p}</span></li>)}</ol>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-cyan/20 bg-cyan/[.04] p-5">
          <div className="label mb-2 text-cyan">The lesson</div>
          <p className="text-sm leading-relaxed text-white/85">{scenario.lesson}</p>
        </div>
        <div className="mt-4 border-[3px] border-black bg-violet/10 p-5">
          <div className="font-display text-sm font-bold text-violet">HOW NEURAL DEFEND HELPS</div>
          <p className="mt-1 text-sm text-white/85"><b>NeuroCall</b> brings real-time protection against AI-generated calls and voice cloning into customer-call workflows{scenario.id === 'ceo' ? ', and the upcoming NeuroMeeting targets the same risk in live video meetings' : scenario.id === 'celebinvest' || scenario.id === 'superstar' ? ', while NeuroVerify checks images and video for AI manipulation' : ''}. <a href="https://neuraldefend.com/" target="_blank" rel="noreferrer" className="text-cyan underline">Learn more ↗</a></p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={onContinue}>{continueLabel}</button>
          <button className="btn btn-ghost" onClick={onReplay}>Replay and try another choice</button>
        </div>
      </div>
    </motion.div>
  );
}

function TransactionSim() {
  const START = 184250;
  const debits = [{ to: 'UPI · quickpay.8812@ybl', amt: 48000 }, { to: 'IMPS · A/C XXXX0912', amt: 65000 }, { to: 'Card · intl merchant', amt: 39990 }];
  const [shown, setShown] = useState(0);
  useEffect(() => { if (shown >= debits.length) return; const id = setTimeout(() => { setShown((s) => s + 1); sound.play('notify'); }, 700); return () => clearTimeout(id); }, [shown, debits.length]);
  const bal = START - debits.slice(0, shown).reduce((a, d) => a + d.amt, 0);
  return (
    <div className="mt-8 rounded-2xl border border-danger/30 bg-danger/[.05] p-5">
      <div className="mb-3 flex items-center justify-between"><span className="label text-danger">Transaction simulation</span><SimBadge text="Fictional account" /></div>
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div className="grid gap-2">
          {debits.slice(0, shown).map((d, i) => (
            <motion.div key={i} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center justify-between rounded-xl bg-black/30 px-4 py-2.5 font-mono text-sm">
              <span className="text-white/70">{d.to}</span><span className="text-danger">− ₹{d.amt.toLocaleString('en-IN')}</span>
            </motion.div>
          ))}
        </div>
        <div className="text-right">
          <div className="label">Balance</div>
          <div className="font-display text-3xl font-bold tabular-nums" style={{ color: bal < 50000 ? '#FF515B' : '#fff' }}>₹{bal.toLocaleString('en-IN')}</div>
        </div>
      </div>
    </div>
  );
}

// ---------- scoring helpers ----------
export function xpFor(o: Outcome, difficulty: number) {
  return o === 'safe' ? 30 + difficulty * 10 : o === 'cautious' ? 12 : 5;
}

export function useRecordCall() {
  const { award, unlock, update } = usePlayer();
  return useCallback((s: Scenario, r: CallResult) => {
    const xp = xpFor(r.outcome, s.difficulty);
    award(xp, `${s.title}: ${r.outcome === 'safe' ? 'safe' : r.outcome}`);
    update((p) => ({
      ...p,
      stats: {
        ...p.stats,
        scamsIdentified: p.stats.scamsIdentified + (r.outcome === 'safe' && !s.legit ? 1 : 0),
        scamsFallen: p.stats.scamsFallen + (r.outcome === 'scammed' ? 1 : 0),
      },
      arenaSafe: r.outcome === 'safe' && !p.arenaSafe.includes(s.id) ? [...p.arenaSafe, s.id] : p.arenaSafe,
      failed: r.outcome !== 'safe' ? Array.from(new Set([...p.failed, s.id])) : p.failed.filter((f) => f !== s.id),
    }));
    if (r.outcome === 'safe') unlock('first-line');
    return xp;
  }, [award, unlock, update]);
}


// Simulated NeuroCall-style alert. Illustrative only: not Neural Defend's real UI or a live detection.
function NeuroCallAlert({ state, synthetic }: { state: 'scanning' | 'alert'; synthetic: boolean }) {
  const danger = state === 'alert' && synthetic;
  const color = state === 'scanning' ? '#36D9FF' : danger ? '#FF515B' : '#43E6A0';
  return (
    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className={`relative overflow-hidden border-[3px] border-black p-4 ${danger ? 'shake' : ''}`} style={{ background: color + '22', boxShadow: `inset 3px 3px 0 ${color}66, 0 5px 0 #000` }}>
      {state === 'scanning' && <div className="scan-line" />}
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center border-[3px] border-black" style={{ background: color }}>{danger ? <AlertTriangle size={22} color="#000" /> : <ShieldCheck size={22} color="#000" />}</span>
        <div className="min-w-0">
          <div className="font-display text-xs font-bold tracking-wider" style={{ color }}>NEUROCALL · NEURAL DEFEND (SIMULATED)</div>
          <div className="font-display text-lg font-bold leading-tight">{state === 'scanning' ? 'Analysing caller voice in real time…' : danger ? 'WARNING: AI-GENERATED VOICE DETECTED' : 'No AI-voice indicators found'}</div>
          {state === 'alert' && <div className="mt-1 text-sm text-white/80">{danger ? 'This caller\'s voice shows signs of synthesis. Do not share codes, money or details. Hang up and verify on a number you trust.' : 'The voice seems human, but still watch what they ask for. Never share codes or send money on a call.'}</div>}
        </div>
      </div>
    </motion.div>
  );
}

function ProtectedReplay({ scenario, onExit }: { scenario: Scenario; onExit: () => void }) {
  const { award } = usePlayer();
  const [res, setRes] = useState<CallResult | null>(null);
  if (!res) return (
    <div>
      <div className="mb-5 border-[3px] border-black bg-neon/15 p-4"><div className="font-display text-xl font-bold">Same scam. This time, Neural Defend is on your side.</div><p className="text-sm text-mute">The call rings again with a NeuroCall-style shield running. Watch what happens. (Simulation, scripted for the game.)</p></div>
      <IncomingCall scenario={scenario} protectedMode powerUps={false} onDone={(r) => { setRes(r); award(r.outcome === 'safe' ? 25 : 5, 'Protected replay with NeuroCall'); }} />
    </div>
  );
  const safe = res.outcome === 'safe';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-hi p-6 md:p-10">
      <div className="font-display text-sm font-bold text-neon">PROTECTED REPLAY · {safe ? 'SCAM BLOCKED' : 'ALERT IGNORED'}</div>
      <h2 className="mt-2 font-display text-3xl font-bold md:text-5xl">{safe ? 'The alert stopped the scam.' : 'Even with a warning, the pressure got through.'}</h2>
      <p className="mt-3 max-w-3xl text-white/85">{safe ? 'Last time this voice took your money. This time, an AI-voice alert gave you a reason to pause and verify. That pause is the whole defence.' : 'Detection gives you a warning. The habit of hanging up and verifying still has to be yours.'}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[{ t: 'Real-time voice protection', d: 'NeuroCall is Neural Defend\'s live voice instrument: real-time protection against AI-generated calls and voice-cloning risk.' },
          { t: 'Built on ARCAS', d: 'It runs on Neural Defend\'s in-house ARCAS audio models (Arcas 290M and 90M), which the company reports tie for first among 28 systems on the Podonos benchmark.' },
          { t: 'Inside the workflows that matter', d: 'Neural Defend positions its "trust layer" for customer calls, hiring, onboarding, insurance and refund claims. Those are the places where a cloned voice costs real money.' }].map((x) => (
          <div key={x.t} className="glass p-5"><div className="font-display text-lg font-bold">{x.t}</div><p className="mt-2 text-sm text-mute">{x.d}</p></div>
        ))}
      </div>
      <div className="mt-5 glass p-5">
        <div className="font-display font-bold">The rest of the Neural Defend toolkit</div>
        <ul className="mt-2 grid gap-1.5 text-sm text-mute md:grid-cols-2">
          <li><b className="text-white">NeuroVerify:</b> API image and video detection for KYC and onboarding.</li>
          <li><b className="text-white">NeuroDetect:</b> forensic investigation of suspicious media.</li>
          <li><b className="text-white">NeuroMeeting</b> (coming soon): live meeting protection and live-person verification.</li>
          <li><b className="text-white">ARCAS:</b> proprietary foundation models for audio (290M, 90M) and images (1B).</li>
        </ul>
      </div>
      <p className="mt-4 text-[11px] text-mute/70">The alert in this replay is a game simulation inspired by NeuroCall, not the real product interface or a live detection. Product details are summarised from neuraldefend.com.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a className="btn btn-primary" href="https://neuraldefend.com/" target="_blank" rel="noreferrer">Discover NeuroCall at Neural Defend ↗</a>
        <button className="btn btn-ghost" onClick={onExit}>Back to my result</button>
      </div>
    </motion.div>
  );
}
