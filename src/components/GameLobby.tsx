import { motion } from 'framer-motion';
import { Eye, Landmark, Microscope, Phone, Play, Radar, Swords, Trophy, Waves } from 'lucide-react';
import { MODE_LABEL, rankFor } from '../lib/data';
import { usePlayer } from '../lib/store';
import { MarketingSections } from './MarketingSections';
import { PixelHero } from './PixelHero';
import { go, type Route } from './ui';

const MODES: { r: Route; n: string; label: string; icon: typeof Phone; color: string; desc: string }[] = [
  { r: 'banking', n: '01', label: 'Banking Trust Simulator', icon: Landmark, color: '#36D9FF', desc: 'A "bank" calls. Your money is on the line.' },
  { r: 'arena', n: '02', label: 'Trust Arena', icon: Swords, color: '#875CFF', desc: 'Eleven calls, including cloned celebrities.' },
  { r: 'voice', n: '03', label: 'Voice Reality', icon: Waves, color: '#36D9FF', desc: 'Human or AI? Trust your ears.' },
  { r: 'forensics', n: '04', label: 'Digital Forensics', icon: Microscope, color: '#43E6A0', desc: 'Investigate. Flag. Deliver a verdict.' },
  { r: 'visual', n: '05', label: 'Visual Reality', icon: Eye, color: '#FF515B', desc: 'Find the manipulated image.' },
  { r: 'observatory', n: '06', label: 'Reality Observatory', icon: Radar, color: '#875CFF', desc: 'The threat landscape, visualised.' },
  { r: 'leaderboard', n: '07', label: 'Leaderboard', icon: Trophy, color: '#FFB547', desc: 'Climb the Hall of Defenders.' },
];

export function GameLobby({ onHow }: { onHow: () => void }) {
  const { player } = usePlayer();
  const r = rankFor(player.xp);
  return (
    <div className="relative">
      <PixelHero onHow={onHow} />

      <div className="glass mb-8 flex flex-wrap items-center gap-6 rounded-2xl p-4">
        <div><div className="label">Agent</div><div className="font-display font-bold">{player.name}</div></div>
        <div><div className="label">Rank</div><div className="font-display font-bold text-violet">{r.rank.name}</div></div>
        <div><div className="label">XP</div><div className="font-display font-bold">{player.xp}</div></div>
        <div><div className="label">Badges</div><div className="font-display font-bold">{player.achievements.length}/7</div></div>
        <button className="btn btn-ghost ml-auto !py-2" onClick={() => go('dashboard')}>My dashboard</button>
      </div>

      <div className="mb-4 flex items-end justify-between"><h2 className="font-display text-2xl font-bold">Choose your mission</h2><span className="label">Play in any order</span></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.button whileHover={{ y: -4 }} onClick={() => go('rush')} className="glass-hi group relative overflow-hidden rounded-3xl p-6 text-left sm:col-span-2 lg:row-span-2">
          <div className="grid-bg absolute inset-0 opacity-50" />
          <div className="relative flex h-full flex-col">
            <span className="chip self-start !text-neon">New · arcade</span>
            <div className="mt-auto pt-16 font-display text-3xl font-bold md:text-5xl">🎮 CALL RUSH</div>
            <p className="mt-2 max-w-sm text-mute">Run around town with WASD, grab ringing phones, block scams, dodge voice-clone bots and power up with NeuroCall shields.</p>
            <span className="btn btn-primary mt-6 self-start"><Play size={16} fill="currentColor" /> Play now</span>
          </div>
        </motion.button>
        {MODES.map((m) => (
          <motion.button key={m.r} whileHover={{ y: -4 }} onClick={() => go(m.r)} className="glass group relative overflow-hidden rounded-3xl p-5 text-left">
            <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20 blur-2xl transition group-hover:opacity-50" style={{ background: m.color }} />
            <div className="flex items-center justify-between"><m.icon size={22} style={{ color: m.color }} /><span className="font-mono text-xs text-mute">{m.n}</span></div>
            <div className="mt-6 font-display text-lg font-semibold">{m.label}</div>
            <p className="mt-1 text-sm text-mute">{m.desc}</p>
            {player.played[m.r as keyof typeof MODE_LABEL] ? <span className="mt-3 inline-block font-mono text-[10px] text-neon">✓ played</span> : null}
          </motion.button>
        ))}
      </div>
      <MarketingSections />
    </div>
  );
}
