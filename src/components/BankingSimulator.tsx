import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Fingerprint, PhoneCall, ShieldAlert, Sparkles, Waves } from 'lucide-react';
import { BANKING, POWER_UPS, type PowerUpId } from '../lib/data';
import { usePlayer } from '../lib/store';
import { IncomingCall, OutcomeScreen, PowerUpIcon, useRecordCall, type CallResult } from './IncomingCall';
import { Modal, PageHeader, go } from './ui';

const LESSONS = [
  { icon: Waves, title: 'How voice cloning enables impersonation', body: 'Modern voice models can copy a person\'s tone and accent from a short sample. In a 2023 survey, McAfee researchers reported that three seconds of audio was enough for a clone. Attackers pair a cloned or simply professional-sounding voice with a script and a spoofed caller ID.' },
  { icon: Fingerprint, title: 'A familiar voice is not proof of identity', body: 'A voice used to work like a signature. It can no longer be trusted alone. Treat "it sounded exactly like them" as a reason to verify, not a reason to trust.' },
  { icon: PhoneCall, title: 'Verify independently, every time', body: 'Hang up and call back on a number you already trust: the one on your card, a saved contact or the official app. The caller can\'t follow you onto a channel you chose.' },
  { icon: ShieldAlert, title: 'Respond safely to financial requests', body: 'Never share OTPs, PINs, card numbers or passwords, and never install apps or approve prompts because a caller asked you to. A real bank will be fine with you calling back.' },
];

export function BankingSimulator() {
  const { player, markPlayed, update, track } = usePlayer();
  const record = useRecordCall();
  const [stage, setStage] = useState<'intro' | 'call' | 'result'>('intro');
  const [result, setResult] = useState<CallResult | null>(null);
  const [xp, setXp] = useState(0);
  const [round, setRound] = useState(0);
  const [unlockOpen, setUnlockOpen] = useState(false);

  const done = (r: CallResult) => {
    setResult(r); setXp(record(BANKING, r)); setStage('result'); markPlayed('banking'); track(`banking:${r.outcome}`);
  };
  const next = () => {
    if (!player.powerUpsUnlocked) { update((p) => ({ ...p, powerUpsUnlocked: true })); setUnlockOpen(true); }
    else go('arena');
  };

  return (
    <div>
      <PageHeader label="Game mode 01 · Banking Trust Simulator" title="Your money. Your identity. Your decision." sub="An AI-powered impersonation call is about to reach you. Nothing you choose here touches real data. Every number, code and account is fictional." accent="#36D9FF" />

      {stage === 'intro' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass relative overflow-hidden rounded-3xl p-8 md:p-12">
          <div className="grid-bg absolute inset-0 opacity-60" />
          <div className="relative grid items-center gap-10 md:grid-cols-2">
            <div>
              <div className="label mb-4 text-cyan">Briefing</div>
              <h2 className="font-display text-3xl font-bold leading-tight md:text-4xl">A caller claiming to be your bank says your money is at risk.</h2>
              <p className="mt-4 text-mute">They sound calm, professional and completely believable. You have seconds to decide. Every choice changes the story.</p>
              <ul className="mt-6 grid gap-2 text-sm text-white/80">
                <li>• Turn sound on (top bar) to hear the caller.</li>
                <li>• Decisions are timed, just like real pressure.</li>
                <li>• We never ask for real banking details. Don't type any anywhere.</li>
              </ul>
              <button className="btn btn-primary mt-8" onClick={() => setStage('call')}><PhoneCall size={16} /> Start the scenario</button>
            </div>
            <div className="relative mx-auto">
              <motion.div className="floaty glass-hi w-64 rounded-[32px] p-5 text-center">
                <div className="label text-cyan">Incoming call</div>
                <div className="mt-4 font-display text-2xl font-bold">Meridian Bank</div>
                <div className="mt-1 font-mono text-xs text-mute">+91 22 4000 1180</div>
                <div className="mt-6 flex justify-center gap-10"><span className="h-12 w-12 rounded-full bg-danger/80" /><span className="h-12 w-12 animate-pulse rounded-full bg-neon/80" /></div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}

      {stage === 'call' && <IncomingCall key={round} scenario={BANKING} onDone={done} />}

      {stage === 'result' && result && (
        <div className="grid gap-6">
          <OutcomeScreen scenario={BANKING} result={result} xp={xp} continueLabel={player.powerUpsUnlocked ? 'Enter the Trust Arena' : 'Unlock Neuro Power-ups'} onContinue={next} onReplay={() => { setRound((r) => r + 1); setStage('call'); }} />
          <div className="grid gap-4 md:grid-cols-2">
            {LESSONS.map((l) => (
              <div key={l.title} className="glass rounded-2xl p-5">
                <l.icon className="mb-3 text-cyan" size={20} />
                <div className="font-display font-semibold">{l.title}</div>
                <p className="mt-2 text-sm leading-relaxed text-mute">{l.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={unlockOpen} onClose={() => { setUnlockOpen(false); go('arena'); }} title="Neuro Power-ups unlocked" wide>
        <p className="mb-5 text-sm text-mute">Five protective abilities are now available in every call. Each has limited charges that refill daily. They're game mechanics inspired by protective habits and Neural Defend's mission, not real product functions.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(POWER_UPS) as PowerUpId[]).map((id, i) => (
            <motion.div key={id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }} className="flex gap-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: POWER_UPS[id].color + '22', color: POWER_UPS[id].color }}><PowerUpIcon id={id} /></span>
              <div><div className="text-sm font-semibold">{POWER_UPS[id].name} <span className="font-mono text-[10px] text-mute">×{POWER_UPS[id].charges}</span></div><div className="text-xs text-mute">{POWER_UPS[id].short}</div></div>
            </motion.div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => { setUnlockOpen(false); go('arena'); }}>Enter the Trust Arena <ArrowRight size={16} /></button>
          <button className="btn btn-ghost" onClick={() => { setUnlockOpen(false); go('powerups'); }}><Sparkles size={16} /> Explore power-ups</button>
        </div>
      </Modal>
    </div>
  );
}
