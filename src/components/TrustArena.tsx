import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, CheckCircle2, ChevronRight, Lock, RotateCcw, Swords, Timer, Trophy, XCircle, Zap } from 'lucide-react';
import { ARENA, QUICK_ITEMS, type Outcome, type Scenario } from '../lib/data';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { IncomingCall, OutcomeScreen, useRecordCall, type CallResult } from './IncomingCall';
import { ShareCard } from './ShareCard';
import { Bar, PageHeader, go, routeParam } from './ui';

type Tab = 'campaign' | 'quick' | 'daily' | 'learn';
const OUT_COLOR: Record<Outcome, string> = { safe: '#43E6A0', cautious: '#FFB547', risky: '#FFB547', scammed: '#FF515B' };

export function dailyScenario() {
  const d = new Date().toISOString().slice(0, 10);
  let h = 0; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ARENA[h % ARENA.length];
}

export function TrustArena() {
  const [tab, setTab] = useState<Tab>('campaign');
  return (
    <div>
      <PageHeader label="Game mode 02 · Trust Arena" title="Who's really on the line?" sub="Eleven realistic calls of rising difficulty. Some are scams and some are genuine. Not every scammer sounds suspicious, and not every caller is a scammer." accent="#875CFF">
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-white/[.03] p-1.5">
          {([['campaign', 'Campaign', Swords], ['quick', '30-sec test', Timer], ['daily', 'Daily', CalendarDays], ['learn', 'Replay & learn', RotateCcw]] as const).map(([id, label, I]) => (
            <button key={id} onClick={() => { sound.play('click'); setTab(id); }} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${tab === id ? 'bg-violet/25 text-white' : 'text-mute hover:text-white'}`}><I size={14} />{label}</button>
          ))}
        </div>
      </PageHeader>
      {tab === 'campaign' && <Campaign />}
      {tab === 'quick' && <QuickTest />}
      {tab === 'daily' && <Daily />}
      {tab === 'learn' && <ReplayLearn onPlay={() => setTab('campaign')} />}
    </div>
  );
}

function Campaign() {
  const { player, markPlayed, update, unlock, track } = usePlayer();
  const record = useRecordCall();
  const [active, setActive] = useState<number | null>(() => { const id = routeParam('play'); const i = ARENA.findIndex((s) => s.id === id); return i >= 0 ? i : null; });
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<CallResult | null>(null);
  const [xp, setXp] = useState(0);
  const [run, setRun] = useState<Record<string, Outcome>>({});
  const [summary, setSummary] = useState(false);
  const attempted = (id: string) => player.arenaSafe.includes(id) || player.failed.includes(id) || run[id];

  const done = (r: CallResult) => {
    const s = ARENA[active!];
    setResult(r); setXp(record(s, r)); markPlayed('arena'); track(`arena:${s.id}:${r.outcome}`);
    setRun((prev) => ({ ...prev, [s.id]: r.outcome }));
  };

  useEffect(() => {
    const ids = Object.keys(run);
    if (ids.length === ARENA.length) {
      const safe = Object.values(run).filter((o) => o === 'safe').length;
      update((p) => ({ ...p, best: { ...p.best, arena: Math.max(p.best.arena, safe) } }));
      if (safe >= 5) unlock('scam-survivor');
    }
    if (ARENA.every((s) => player.arenaSafe.includes(s.id))) unlock('trust-master');
  }, [run, player.arenaSafe, update, unlock]);

  const nextScenario = () => {
    const n = (active ?? 0) + 1;
    setResult(null);
    if (Object.keys(run).length >= ARENA.length || n >= ARENA.length) { setActive(null); setSummary(true); return; }
    setActive(n); setRound((r) => r + 1);
  };

  if (active !== null) {
    const s = ARENA[active];
    return result ? (
      <OutcomeScreen scenario={s} result={result} xp={xp} continueLabel={active + 1 < ARENA.length ? `Next: ${ARENA[active + 1].title}` : 'See run summary'} onContinue={nextScenario} onReplay={() => { setResult(null); setRound((r) => r + 1); }} />
    ) : (
      <div>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <button className="btn btn-ghost !py-2" onClick={() => setActive(null)}>← All scenarios</button>
          <span className="chip">Scenario {active + 1}/{ARENA.length}</span>
          <span className="chip">{s.tag}</span>
          <Difficulty n={s.difficulty} />
        </div>
        <IncomingCall key={s.id + round} scenario={s} onDone={done} />
      </div>
    );
  }

  const safeRun = Object.values(run).filter((o) => o === 'safe').length;
  return (
    <div className="grid gap-6">
      {summary && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-hi rounded-3xl p-6">
          <div className="flex flex-wrap items-center gap-6">
            <Trophy className="text-violet" size={36} />
            <div className="flex-1">
              <div className="label">Run complete</div>
              <div className="font-display text-2xl font-bold">{safeRun}/{ARENA.length} safe outcomes</div>
              <div className="text-sm text-mute">{safeRun >= 7 ? 'Elite instincts. You verified when it mattered and relaxed when it didn\'t.' : safeRun >= 5 ? 'Solid. A few calls still got through. Use Replay & Learn to see why.' : 'The calls got you this time. That\'s exactly why they work on millions of people.'}</div>
            </div>
            <button className="btn btn-primary" onClick={() => go('voice')}>Next: Voice Reality</button>
            <button className="btn btn-ghost" onClick={() => { setRun({}); setSummary(false); }}>New run</button>
          </div>
        </motion.div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ARENA.map((s, i) => {
          const locked = i > 0 && !attempted(ARENA[i - 1].id);
          const out = run[s.id];
          const everSafe = player.arenaSafe.includes(s.id);
          return (
            <motion.button key={s.id} disabled={locked} whileHover={locked ? undefined : { y: -4 }} onClick={() => { sound.play('click'); setActive(i); setRound((r) => r + 1); }}
              className="glass group relative flex flex-col overflow-hidden rounded-2xl p-5 text-left transition disabled:cursor-not-allowed">
              <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, hsl(${s.caller.hue},90%,65%), transparent)` }} />
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-xs text-mute">0{i + 1}</span>
                {locked ? <Lock size={14} className="text-mute" /> : everSafe ? <CheckCircle2 size={16} className="text-neon" /> : player.failed.includes(s.id) ? <XCircle size={16} className="text-danger" /> : null}
              </div>
              <div className="font-display text-lg font-semibold leading-tight">{locked ? 'Locked scenario' : s.title}</div>
              <div className="mt-1 text-xs text-mute">{locked ? 'Attempt the previous call to unlock.' : s.tag}</div>
              <div className="mt-auto flex items-center justify-between pt-5">
                <Difficulty n={s.difficulty} />
                {out ? <span className="chip" style={{ color: OUT_COLOR[out], borderColor: OUT_COLOR[out] + '66' }}>{out}</span> : !locked && <ChevronRight size={16} className="text-mute transition group-hover:translate-x-1 group-hover:text-white" />}
              </div>
              {locked && <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />}
            </motion.button>
          );
        })}
      </div>
      {!player.powerUpsUnlocked && <p className="text-sm text-mute">Tip: finish the <button className="text-cyan underline" onClick={() => go('banking')}>Banking Trust Simulator</button> to unlock Neuro Power-ups for these calls.</p>}
    </div>
  );
}

export function Difficulty({ n }: { n: number }) {
  return <span className="flex items-center gap-0.5" aria-label={`Difficulty ${n} of 5`}>{Array.from({ length: 5 }).map((_, i) => <span key={i} className="h-1.5 w-3 rounded-full" style={{ background: i < n ? (n >= 4 ? '#FF515B' : n >= 3 ? '#FFB547' : '#43E6A0') : 'rgba(255,255,255,.1)' }} />)}</span>;
}

function QuickTest() {
  const { player, award, update, markPlayed, track } = usePlayer();
  const [state, setState] = useState<'idle' | 'run' | 'done'>('idle');
  const [items, setItems] = useState(QUICK_ITEMS);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(30);
  const [log, setLog] = useState<{ ok: boolean; why: string; text: string }[]>([]);
  const [flash, setFlash] = useState<null | boolean>(null);
  const logRef = useRef<{ ok: boolean; why: string; text: string }[]>([]);
  const ended = useRef(false);

  useEffect(() => {
    if (state !== 'run') return;
    if (left <= 0) { end(); return; }
    if (left <= 5) sound.play('tick');
    const id = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, left]);

  const start = () => { setItems([...QUICK_ITEMS].sort(() => Math.random() - 0.5)); setI(0); setLeft(30); setLog([]); logRef.current = []; ended.current = false; setState('run'); sound.play('notify'); };
  const end = () => {
    if (ended.current) return; ended.current = true;
    setState('done');
    const correct = logRef.current.filter((x) => x.ok).length;
    award(correct * 8, `30-Second Reality Test: ${correct} correct`);
    update((p) => ({ ...p, stats: { ...p.stats, quickBest: Math.max(p.stats.quickBest, correct) }, best: { ...p.best, quick: Math.max(p.best.quick, correct) } }));
    markPlayed('quick'); track(`quick:${correct}`);
  };
  const answer = (a: 'verify' | 'ok') => {
    if (state !== 'run') return;
    const it = items[i]; const ok = it.answer === a;
    sound.play(ok ? 'success' : 'fail'); setFlash(ok); setTimeout(() => setFlash(null), 260);
    logRef.current = [...logRef.current, { ok, why: it.why, text: it.text }];
    setLog(logRef.current);
    if (i + 1 >= items.length) end(); else setI(i + 1);
  };
  const correct = log.filter((x) => x.ok).length;

  return (
    <div className="mx-auto max-w-2xl">
      {state === 'idle' && (
        <div className="glass rounded-3xl p-8 text-center">
          <Timer className="mx-auto mb-4 text-cyan" size={36} />
          <h2 className="font-display text-3xl font-bold">The 30-Second Reality Test</h2>
          <p className="mx-auto mt-3 max-w-md text-mute">Rapid-fire call snippets. For each one, decide: <b className="text-white">verify first</b> or <b className="text-white">seems OK</b>. As many as you can in 30 seconds.</p>
          {player.best.quick > 0 && <p className="mt-3 font-mono text-xs text-violet">Personal best: {player.best.quick}</p>}
          <button className="btn btn-primary mt-6" onClick={start}><Zap size={16} /> Start the clock</button>
        </div>
      )}
      {state === 'run' && (
        <div>
          <div className="mb-4 flex items-center gap-3"><span className={`font-display text-3xl font-bold tabular-nums ${left <= 5 ? 'text-danger' : ''}`}>{left}s</span><div className="flex-1"><Bar pct={left / 30} color={left <= 5 ? '#FF515B' : '#36D9FF'} /></div><span className="font-mono text-xs text-mute">{correct} ✓</span></div>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} transition={{ duration: 0.18 }}
              className="glass rounded-3xl p-8" style={flash === null ? undefined : { borderColor: flash ? '#43E6A0' : '#FF515B' }}>
              <span className="chip">{items[i].channel}</span>
              <p className="mt-4 font-display text-2xl leading-snug">{items[i].text}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button className="btn btn-danger !py-4" onClick={() => answer('verify')}>Verify first</button>
            <button className="btn btn-safe !py-4" onClick={() => answer('ok')}>Seems OK</button>
          </div>
        </div>
      )}
      {state === 'done' && (
        <div className="grid gap-4">
          <div className="glass rounded-3xl p-8 text-center">
            <div className="label">Result</div>
            <div className="font-display text-5xl font-bold text-grad">{correct}/{log.length}</div>
            <p className="mt-2 text-mute">{log.length ? Math.round((correct / log.length) * 100) : 0}% accuracy under pressure</p>
            <div className="mt-6 flex justify-center gap-3"><button className="btn btn-primary" onClick={start}>Try again</button></div>
          </div>
          <ShareCard headline="I TOOK THE 30-SECOND REALITY TEST." stat={`Calls judged correctly: ${correct}/${log.length}`} />
          <div className="glass rounded-3xl p-5">
            {log.map((l, k) => (
              <div key={k} className="flex gap-3 border-b border-white/5 py-2.5 text-sm last:border-0">
                {l.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-neon" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-danger" />}
                <div><div className="text-white/80">{l.text}</div><div className="text-xs text-mute">{l.why}</div></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Daily() {
  const { player, award, update, markPlayed, track } = usePlayer();
  const record = useRecordCall();
  const s = useMemo(dailyScenario, []);
  const [stage, setStage] = useState<'intro' | 'call' | 'result'>('intro');
  const [result, setResult] = useState<CallResult | null>(null);
  const [xp, setXp] = useState(0);
  const [round, setRound] = useState(0);
  const done = (r: CallResult) => {
    let x = record(s, r);
    if (!player.daily.done) { x += 50; award(50, 'Daily Challenge bonus'); update((p) => ({ ...p, daily: { ...p.daily, done: true } })); }
    setResult(r); setXp(x); setStage('result'); markPlayed('arena'); track('daily');
  };
  if (stage === 'call') return <IncomingCall key={round} scenario={s} onDone={done} />;
  if (stage === 'result' && result) return <OutcomeScreen scenario={s} result={result} xp={xp} continueLabel="Back to the Arena" onContinue={() => setStage('intro')} onReplay={() => { setRound((r) => r + 1); setStage('call'); }} />;
  return (
    <div className="glass mx-auto max-w-2xl rounded-3xl p-8 text-center">
      <CalendarDays className="mx-auto mb-4 text-neon" size={36} />
      <div className="label">Daily Challenge · {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <h2 className="mt-2 font-display text-3xl font-bold">{s.title}</h2>
      <p className="mt-2 text-mute">{s.tag}. A new scenario rotates in every day, and power-up charges refill daily.</p>
      <div className="mt-3 flex justify-center"><Difficulty n={s.difficulty} /></div>
      <p className="mt-4 font-mono text-xs" style={{ color: player.daily.done ? '#43E6A0' : '#CFC2FF' }}>{player.daily.done ? '✓ Bonus claimed today. Replay for practice.' : '+50 XP bonus available today'}</p>
      <button className="btn btn-primary mt-6" onClick={() => setStage('call')}>Take today's call</button>
    </div>
  );
}

function ReplayLearn({ onPlay }: { onPlay: () => void }) {
  const { player } = usePlayer();
  const failed = ARENA.filter((s) => player.failed.includes(s.id));
  const [open, setOpen] = useState<string | null>(failed[0]?.id ?? null);
  const list = failed.length ? failed : ARENA;
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <div className="glass h-fit rounded-3xl p-4">
        <div className="label mb-3 px-2">{failed.length ? 'Scenarios you missed' : 'No misses yet: explore any'}</div>
        {list.map((s) => (
          <button key={s.id} onClick={() => setOpen(s.id)} className={`mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${open === s.id ? 'bg-violet/20' : 'hover:bg-white/5'}`}>
            {s.title}{player.failed.includes(s.id) && <XCircle size={14} className="text-danger" />}
          </button>
        ))}
        <button className="btn btn-ghost mt-3 w-full" onClick={onPlay}>Replay in campaign</button>
      </div>
      {open ? <OutcomeTree scenario={ARENA.find((s) => s.id === open)!} /> : <div className="glass rounded-3xl p-8 text-mute">Pick a scenario to see every branch.</div>}
    </div>
  );
}

function OutcomeTree({ scenario }: { scenario: Scenario }) {
  return (
    <div className="glass rounded-3xl p-6">
      <div className="label mb-1">Every possible outcome</div>
      <h3 className="font-display text-2xl font-bold">{scenario.title}</h3>
      <p className="mt-1 text-sm text-mute">{scenario.context}</p>
      <div className="mt-6 grid gap-5">
        {Object.entries(scenario.nodes).map(([id, n]) => (
          <div key={id} className="rounded-2xl border border-white/10 p-4">
            <p className="text-sm italic text-white/80">"{n.line}"</p>
            <div className="mt-3 grid gap-2">
              {n.choices.map((c, i) => (
                <div key={i} className="rounded-xl bg-white/[.03] p-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <span>{c.label}</span>
                    {c.outcome ? <span className="chip shrink-0" style={{ color: OUT_COLOR[c.outcome], borderColor: OUT_COLOR[c.outcome] + '66' }}>{c.outcome}</span> : <span className="chip shrink-0">continues →</span>}
                  </div>
                  {c.feedback && <p className="mt-1.5 text-xs leading-relaxed text-mute">{c.feedback}</p>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-2xl border border-cyan/20 bg-cyan/[.04] p-4 text-sm">{scenario.lesson}</div>
    </div>
  );
}
