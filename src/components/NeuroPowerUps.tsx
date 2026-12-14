import { useState } from 'react';
import { motion } from 'framer-motion';
import { POWER_UPS, type PowerUpId } from '../lib/data';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { PowerUpIcon } from './IncomingCall';
import { PageHeader, SimBadge, go } from './ui';

export function NeuroPowerUps() {
  const { player } = usePlayer();
  const [active, setActive] = useState<PowerUpId | null>(null);
  return (
    <div>
      <PageHeader label="Game mode 04 · Neuro Power-ups" title="Protective abilities" sub="Five abilities that change how calls play out. They're game mechanics: simulated, scripted and labelled as such. Each one maps to a real-world habit." accent="#43E6A0"><SimBadge text="Game mechanics, not product features" /></PageHeader>
      {!player.powerUpsUnlocked && <div className="glass mb-6 rounded-2xl p-4 text-sm">Locked. Finish the <button className="text-cyan underline" onClick={() => go('banking')}>Banking Trust Simulator</button> to unlock them.</div>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(POWER_UPS) as PowerUpId[]).map((id) => {
          const p = POWER_UPS[id]; const on = active === id;
          return (
            <motion.button key={id} whileHover={{ y: -4 }} onClick={() => { setActive(id); sound.play(id === 'scan' || id === 'trace' ? 'scan' : 'shield'); setTimeout(() => setActive(null), 1800); }} className="glass relative overflow-hidden rounded-3xl p-6 text-left">
              {on && <><div className="scan-line" /><motion.div className="absolute inset-0" initial={{ opacity: 0.6, scale: 0.5 }} animate={{ opacity: 0, scale: 2 }} transition={{ duration: 1.2 }} style={{ background: `radial-gradient(circle, ${p.color}55, transparent 60%)` }} /></>}
              <div className="mb-4 flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: p.color + '22', color: p.color, boxShadow: on ? `0 0 30px ${p.color}` : undefined }}><PowerUpIcon id={id} size={22} /></span>
                <span className="font-mono text-xs text-mute">{player.powerUps[id]}/{p.charges} charges · +{p.xp} XP</span>
              </div>
              <div className="font-display text-xl font-bold">{p.name}</div>
              <div className="mt-1 text-sm" style={{ color: p.color }}>{p.short}</div>
              <p className="mt-3 text-sm leading-relaxed text-mute">{p.desc}</p>
              <p className="mt-3 border-t border-white/5 pt-3 text-xs text-white/60">{p.inspired}</p>
              <p className="mt-3 text-[11px] text-mute/70">Tap to preview the activation</p>
            </motion.button>
          );
        })}
        <div className="glass rounded-3xl p-6 text-sm text-mute">
          <div className="label mb-2 text-white">How they change outcomes</div>
          <p>Voice Shield stops the clock, Reality Check reveals the safe path, and Trust Lock can turn a "scammed" ending into a save. Charges refill every day.</p>
          <button className="btn btn-primary mt-5" onClick={() => go('arena')}>Use them in the Trust Arena</button>
        </div>
      </div>
    </div>
  );
}
