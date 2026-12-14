import { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import { AVATAR_HUES, DEMO_FRIENDS, DEMO_PLAYERS, rankFor } from '../lib/data';
import { usePlayer } from '../lib/store';
import { HoloAvatar, PageHeader } from './ui';

export function Leaderboard() {
  const { player } = usePlayer();
  const [tab, setTab] = useState<'global' | 'weekly' | 'friends'>('global');
  const acc = player.stats.voiceTotal ? Math.round((player.stats.voiceCorrect / player.stats.voiceTotal) * 100) : 0;
  const weeklyMe = player.activity.filter((a) => Date.now() - a.t < 7 * 864e5).reduce((s, a) => s + a.xp, 0);
  const me = { name: player.name + ' (you)', xp: player.xp, acc, avatar: player.avatar, weekly: weeklyMe, me: true };
  let rows = [...DEMO_PLAYERS.map((p) => ({ ...p, me: false })), me];
  if (tab === 'friends') rows = rows.filter((r) => r.me || DEMO_FRIENDS.includes(r.name));
  const key = tab === 'weekly' ? 'weekly' : 'xp';
  rows.sort((a, b) => b[key] - a[key]);
  return (
    <div>
      <PageHeader label="Leaderboard" title="Hall of Defenders" sub="Other players shown here are DEMO accounts. A real global board needs accounts and a backend; your own score is real and saved on this device." accent="#FFB547">
        <div className="flex gap-1.5 rounded-2xl border border-white/10 p-1.5">{(['global', 'weekly', 'friends'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize ${tab === t ? 'bg-violet/25' : 'text-mute'}`}>{t}</button>)}</div>
      </PageHeader>
      <div className="glass overflow-hidden rounded-3xl">
        <div className="grid grid-cols-[50px_1fr_90px_70px] gap-2 border-b border-white/10 px-5 py-3 label md:grid-cols-[60px_1fr_160px_100px_100px]"><span>#</span><span>Player</span><span className="hidden md:block">Rank</span><span>Acc.</span><span className="text-right">{tab === 'weekly' ? 'Week XP' : 'XP'}</span></div>
        {rows.map((r, i) => (
          <motion.div layout key={r.name} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
            className="grid grid-cols-[50px_1fr_90px_70px] items-center gap-2 border-b border-white/5 px-5 py-3 md:grid-cols-[60px_1fr_160px_100px_100px]" style={r.me ? { background: 'rgba(135,92,255,.14)' } : undefined}>
            <span className="font-display text-lg font-bold" style={{ color: i === 0 ? '#FFB547' : i < 3 ? '#CFC2FF' : '#A0A4AE' }}>{i === 0 ? <Crown size={18} /> : i + 1}</span>
            <span className="flex min-w-0 items-center gap-3"><span className="shrink-0 overflow-hidden rounded-lg"><HoloAvatar hue={AVATAR_HUES[r.avatar % 6]} seed={r.avatar} size={34} /></span><span className="truncate font-medium">{r.name}</span>{!r.me && <span className="chip hidden !py-0 sm:inline-flex">demo</span>}</span>
            <span className="hidden text-sm text-mute md:block">{rankFor(r.xp).rank.name}</span>
            <span className="font-mono text-sm">{r.acc}%</span>
            <span className="text-right font-mono text-sm">{(r[key] as number).toLocaleString()}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
