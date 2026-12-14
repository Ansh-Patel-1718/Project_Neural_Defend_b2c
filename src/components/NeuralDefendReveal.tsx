import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { ND_URL, PRODUCTS } from '../lib/data';
import { sound } from '../lib/sound';
import { modesPlayed, usePlayer } from '../lib/store';
import { Particles, go } from './ui';

const LINES = ['YOU EXPERIENCED THE THREAT.', 'YOU DISCOVERED THE TRUTH.', 'NOW IMAGINE HAVING TECHNOLOGY THAT HELPS PROTECT YOU.'];

export function NeuralDefendReveal() {
  const { player, unlock, update, track } = usePlayer();
  const [step, setStep] = useState(0);
  useEffect(() => {
    sound.duckAmbient(true); setTimeout(() => sound.play('reveal'), 600);
    const ts = [1200, 3600, 6000, 9000].map((t, i) => setTimeout(() => setStep(i + 1), t));
    update((p) => ({ ...p, revealSeen: true })); track('reveal');
    return () => { ts.forEach(clearTimeout); sound.duckAmbient(false); };
  }, [update, track]);
  useEffect(() => { if (step >= 4 && modesPlayed(player) >= 5) unlock('neural-defender'); }, [step, player, unlock]);
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-black">
      <AnimatePresence mode="wait">
        {step < 4 ? (
          <motion.div key="seq" exit={{ opacity: 0 }} className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
            <motion.svg viewBox="0 0 100 120" className="mb-10 h-28 w-28" initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ duration: 2 }}>
              <motion.path d="M50 5 L90 20 V55 C90 85 70 105 50 115 C30 105 10 85 10 55 V20 Z" fill="none" stroke="#875CFF" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 3 }} style={{ filter: 'drop-shadow(0 0 10px #875CFF)' }} />
              <motion.path d="M28 60 H40 L46 44 L54 76 L60 60 H72" fill="none" stroke="#36D9FF" strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.5, duration: 2 }} />
            </motion.svg>
            {LINES.map((l, i) => <motion.p key={l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: step > i ? 1 : 0, y: step > i ? 0 : 10 }} transition={{ duration: 1.2 }} className="mb-4 font-display text-xl tracking-[0.15em] text-white/90 md:text-3xl">{l}</motion.p>)}
            <button className="mt-10 text-xs text-mute underline" onClick={() => setStep(4)}>Skip</button>
          </motion.div>
        ) : (
          <motion.div key="final" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.5 }} className="relative min-h-screen px-6 py-16">
            <Particles density={50} />
            <div className="relative mx-auto max-w-5xl text-center">
              <div className="mb-6 inline-flex items-center gap-3"><svg viewBox="0 0 100 120" className="h-10 w-10"><path d="M50 5 L90 20 V55 C90 85 70 105 50 115 C30 105 10 85 10 55 V20 Z" fill="#875CFF33" stroke="#875CFF" strokeWidth="4" /><path d="M28 60 H40 L46 44 L54 76 L60 60 H72" fill="none" stroke="#36D9FF" strokeWidth="5" /></svg><span className="font-display text-2xl font-bold tracking-[0.2em]">NEURAL DEFEND</span></div>
              <h1 className="font-display text-4xl font-bold md:text-7xl"><span className="text-grad">TRUST SHOULD NEVER BE A GUESS.</span></h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-mute">AI is changing the way we communicate. Neural Defend is building technology to help detect manipulated media and strengthen digital trust.</p>
              <div className="mt-12 grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-5">
                {PRODUCTS.map((p, i) => (
                  <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.15 }} className="glass rounded-2xl p-4">
                    <div className="flex items-center justify-between"><span className="font-display font-bold">{p.name}</span><span className="chip !px-1.5 !py-0" style={{ color: p.status === 'Coming soon' ? '#FFCF8A' : '#43E6A0' }}>{p.status}</span></div>
                    <div className="mt-1 text-[11px] text-cyan">{p.kind}</div>
                    <p className="mt-2 text-xs leading-relaxed text-mute">{p.what}</p>
                  </motion.div>
                ))}
              </div>
              <a href={ND_URL} target="_blank" rel="noreferrer" onClick={() => track('cta:discover')} className="btn btn-primary mt-12 !px-8 !py-4 text-base">DISCOVER NEURAL DEFEND <ExternalLink size={18} /></a>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button className="btn btn-ghost" onClick={() => go('banking')}>Play again</button>
                <button className="btn btn-ghost" onClick={() => go('dashboard')}>View my score</button>
                <button className="btn btn-ghost" onClick={() => go('technology')}>Explore technology</button>
              </div>
              <p className="mt-10 text-[11px] text-mute/70">A fan-made concept experience. Product details are summarised from neuraldefend.com.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
