import { useState } from 'react';
import { HelpCircle, Info, Menu, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { rankFor } from '../lib/data';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { Bar, go, type Route } from './ui';

export const NAV: { r: Route; label: string }[] = [
  { r: 'rush', label: '🎮 Call Rush' }, { r: 'banking', label: 'Banking' }, { r: 'arena', label: 'Arena' }, { r: 'voice', label: 'Voice' }, { r: 'forensics', label: 'Forensics' },
  { r: 'visual', label: 'Visual' }, { r: 'observatory', label: 'Observatory' }, { r: 'powerups', label: 'Power-ups' }, { r: 'studio', label: '🎙 Studio' }, { r: 'leaderboard', label: 'Ranks' }, { r: 'technology', label: 'Tech' },
];

export function GameNavigation({ route, onHow, onSettings, onAbout }: { route: Route; onHow: () => void; onSettings: () => void; onAbout: () => void }) {
  const { player, setSettings } = usePlayer();
  const [open, setOpen] = useState(false);
  const r = rankFor(player.xp);
  const toggleSound = () => { const on = !player.settings.sound; setSettings({ sound: on }); if (on) setTimeout(() => sound.play('success'), 50); };
  return (
    <header className="sticky top-0 z-50 border-b border-white/[.06] bg-void/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:px-8">
        <button onClick={() => go('lobby')} className="flex items-center gap-2" aria-label="Lobby">
          <svg viewBox="0 0 32 32" className="h-7 w-7"><path d="M16 2 4 7v8c0 7 5 13 12 15 7-2 12-8 12-15V7z" fill="#875CFF33" stroke="#875CFF" /><path d="M10 16h3l2-5 3 10 2-5h2" stroke="#36D9FF" strokeWidth="2" fill="none" /></svg>
          <span className="hidden whitespace-nowrap font-display text-sm font-bold tracking-[0.14em] sm:block">TRUST PROTOCOL</span>
        </button>
        <nav className="ml-4 hidden items-center gap-0.5 xl:flex">{NAV.map((n) => <button key={n.r} onClick={() => go(n.r)} className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition ${route === n.r ? 'bg-white/[.08] text-white' : 'text-mute hover:text-white'}`}>{n.label}</button>)}</nav>
        <div className="ml-auto flex items-center gap-1.5">
          <a href="https://neuraldefend.com/" target="_blank" rel="noreferrer" className="hidden whitespace-nowrap rounded-xl bg-gradient-to-r from-violet to-cyan px-3 py-2 text-xs font-bold text-black 2xl:block">Neural Defend ↗</a>
          <button onClick={() => go('dashboard')} className="hidden w-36 rounded-xl border border-white/10 px-3 py-1.5 text-left md:block" aria-label="Dashboard">
            <div className="flex justify-between font-mono text-[10px]"><span className="text-violet">{r.rank.name}</span><span className="text-mute">{player.xp} XP</span></div>
            <div className="mt-1"><Bar pct={r.pct} h={3} /></div>
          </button>
          <button onClick={toggleSound} className={`rounded-xl border p-2 transition ${player.settings.sound ? 'border-neon/40 text-neon' : 'border-white/10 text-mute'}`} aria-label={player.settings.sound ? 'Sound on' : 'Sound off'} title="Sound">{player.settings.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <button onClick={onHow} className="rounded-xl border border-white/10 p-2 text-mute hover:text-white" aria-label="How to play"><HelpCircle size={16} /></button>
          <button onClick={onSettings} className="rounded-xl border border-white/10 p-2 text-mute hover:text-white" aria-label="Settings"><Settings size={16} /></button>
          <button onClick={onAbout} className="hidden rounded-xl border border-white/10 p-2 text-mute hover:text-white sm:block" aria-label="About Neural Defend"><Info size={16} /></button>
          <button onClick={() => setOpen(!open)} className="rounded-xl border border-white/10 p-2 xl:hidden" aria-label="Menu">{open ? <X size={16} /> : <Menu size={16} />}</button>
        </div>
      </div>
      {open && <nav className="grid grid-cols-2 gap-1 border-t border-white/5 p-3 xl:hidden">{[{ r: 'lobby' as Route, label: 'Lobby' }, ...NAV, { r: 'dashboard' as Route, label: 'Dashboard' }].map((n) => <button key={n.r} onClick={() => { go(n.r); setOpen(false); }} className={`rounded-lg px-3 py-2.5 text-left text-sm ${route === n.r ? 'bg-white/10' : 'text-mute'}`}>{n.label}</button>)}</nav>}
    </header>
  );
}
