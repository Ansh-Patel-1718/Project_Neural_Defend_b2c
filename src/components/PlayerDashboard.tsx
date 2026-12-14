import { ACHIEVEMENTS, AVATAR_HUES, MODE_LABEL, rankFor, RANKS, type ModeId } from '../lib/data';
import { usePlayer } from '../lib/store';
import { BadgeGrid } from './AchievementSystem';
import { ShareCard } from './ShareCard';
import { Bar, HoloAvatar, PageHeader, go } from './ui';

export function PlayerDashboard() {
  const { player, update, reset } = usePlayer();
  const r = rankFor(player.xp); const s = player.stats;
  const acc = s.voiceTotal ? Math.round((s.voiceCorrect / s.voiceTotal) * 100) : 0;
  const stats = [
    ['Total XP', player.xp], ['Games played', Object.values(player.played).reduce((a, b) => a + (b ?? 0), 0)], ['Voice accuracy', `${acc}%`], ['Scams identified', s.scamsIdentified],
    ['Times scammed', s.scamsFallen], ['Cases solved', s.forensicsSolved], ['Best arena run', `${player.best.arena}/11`], ['30-sec best', player.best.quick],
  ];
  return (
    <div>
      <PageHeader label="Player dashboard" title="Your trust profile" accent="#43E6A0" />
      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <div className="glass rounded-3xl p-6">
          <div className="flex justify-center"><HoloAvatar hue={AVATAR_HUES[player.avatar]} seed={player.avatar} size={150} emotion="happy" /></div>
          <div className="mt-3 flex justify-center gap-1.5">{AVATAR_HUES.map((h, i) => <button key={i} aria-label={`Avatar ${i + 1}`} onClick={() => update((p) => ({ ...p, avatar: i }))} className="h-6 w-6 rounded-full border-2" style={{ background: `hsl(${h},70%,55%)`, borderColor: player.avatar === i ? '#fff' : 'transparent' }} />)}</div>
          <label className="label mt-5 block">Username (stored only on this device)</label>
          <input maxLength={18} value={player.name} onChange={(e) => update((p) => ({ ...p, name: e.target.value.replace(/[^\w .-]/g, '') }))} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 font-display outline-none focus:border-cyan" />
          <div className="mt-5 label">Rank {r.index + 1}/{RANKS.length}</div>
          <div className="font-display text-2xl font-bold text-grad">{r.rank.name}</div>
          <div className="mt-2"><Bar pct={r.pct} /></div>
          <div className="mt-1 font-mono text-xs text-mute">{r.next ? `${r.next.xp - player.xp} XP to ${r.next.name}` : 'Max rank reached'}</div>
          <button className="btn btn-ghost mt-6 w-full !py-2 text-xs" onClick={() => { if (confirm('Reset all progress on this device?')) reset(); }}>Reset progress</button>
        </div>
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([k, v]) => <div key={k} className="glass rounded-2xl p-4"><div className="label">{k}</div><div className="mt-1 font-display text-2xl font-bold">{v}</div></div>)}</div>
          <div className="glass rounded-3xl p-5"><div className="label mb-3">Achievements · {player.achievements.length}/{Object.keys(ACHIEVEMENTS).length}</div><BadgeGrid owned={player.achievements} /></div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="glass rounded-3xl p-5">
              <div className="label mb-3">Completed modes</div>
              {(Object.keys(MODE_LABEL) as ModeId[]).map((m) => <div key={m} className="flex justify-between border-b border-white/5 py-2 text-sm last:border-0"><span>{MODE_LABEL[m]}</span><span className="font-mono text-xs" style={{ color: player.played[m] ? '#43E6A0' : '#A0A4AE' }}>{player.played[m] ? `✓ ×${player.played[m]}` : 'not yet'}</span></div>)}
            </div>
            <div className="glass rounded-3xl p-5">
              <div className="label mb-3">Recent activity</div>
              {player.activity.length === 0 && <p className="text-sm text-mute">Nothing yet. <button className="text-cyan underline" onClick={() => go('banking')}>Take your first call</button>.</p>}
              {player.activity.slice(0, 9).map((a) => <div key={a.t + a.text} className="flex justify-between gap-3 border-b border-white/5 py-2 text-sm last:border-0"><span className="truncate text-white/80">{a.text}</span><span className="shrink-0 font-mono text-xs text-violet">+{a.xp}</span></div>)}
            </div>
          </div>
          <ShareCard />
        </div>
      </div>
    </div>
  );
}
