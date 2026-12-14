import { AnimatePresence, motion } from 'framer-motion';
import { Award, Sparkles, Zap } from 'lucide-react';
import { ACHIEVEMENTS, type AchievementId } from '../lib/data';
import { usePlayer } from '../lib/store';

export function AchievementSystem() {
  const { toasts, levelUp, clearLevelUp } = usePlayer();
  return (
    <>
      <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-72 flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} initial={{ x: 80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 80, opacity: 0 }} className="glass-hi flex items-center gap-3 rounded-2xl p-3" style={t.color ? { borderColor: t.color + '88' } : undefined}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: (t.color ?? '#875CFF') + '22', color: t.color ?? '#CFC2FF' }}>{t.kind === 'achievement' ? <Award size={18} /> : t.kind === 'xp' ? <Zap size={18} /> : <Sparkles size={18} />}</span>
              <div className="min-w-0"><div className="font-display text-sm font-bold">{t.title}</div>{t.sub && <div className="truncate text-xs text-mute">{t.sub}</div>}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {levelUp && (
          <motion.div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={clearLevelUp}>
            <motion.div initial={{ scale: 0.6, rotate: -4 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }} className="text-center">
              <div className="label text-cyan">Level up</div>
              <div className="my-3 font-display text-6xl font-bold text-grad md:text-7xl">{levelUp}</div>
              <p className="text-mute">New rank unlocked. Tap to continue.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function BadgeGrid({ owned }: { owned: AchievementId[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {(Object.keys(ACHIEVEMENTS) as AchievementId[]).map((id) => {
        const a = ACHIEVEMENTS[id]; const has = owned.includes(id);
        return (
          <div key={id} title={a.desc} className="flex flex-col items-center rounded-2xl border border-white/10 p-3 text-center" style={{ opacity: has ? 1 : 0.4, background: has ? a.color + '10' : undefined }}>
            <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: has ? a.color + '25' : 'rgba(255,255,255,.04)', color: has ? a.color : '#A0A4AE', boxShadow: has ? `0 0 20px ${a.color}55` : undefined }}><Award size={22} /></span>
            <div className="text-xs font-semibold leading-tight">{a.name}</div>
            <div className="mt-1 text-[10px] leading-tight text-mute">{a.desc}</div>
          </div>
        );
      })}
    </div>
  );
}
