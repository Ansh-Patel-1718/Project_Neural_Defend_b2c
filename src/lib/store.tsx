// Player state: XP, rank, achievements, stats, settings.
// Persisted to localStorage. TODO(backend): swap persist()/load() for
// Supabase (auth + a players table) to enable the real global leaderboard.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ACHIEVEMENTS, POWER_UPS, rankFor, type AchievementId, type ModeId, type PowerUpId } from './data';
import { sound, speech } from './sound';

const KEY = 'trust-protocol.v1';

export type Settings = { sound: boolean; volume: number; music: boolean; voice: boolean; reducedMotion: boolean };
export type Player = {
  name: string; avatar: number; xp: number;
  played: Partial<Record<ModeId, number>>;
  stats: { voiceCorrect: number; voiceTotal: number; scamsIdentified: number; scamsFallen: number; forensicsSolved: number; visualCorrect: number; visualTotal: number; quickBest: number };
  best: { arena: number; voiceStreak: number; quick: number; visualLevel: number; rush?: number };
  arenaSafe: string[];      // scenario ids ever completed safely
  failed: string[];         // scenario ids ever failed (for Replay & Learn)
  achievements: AchievementId[];
  activity: { t: number; text: string; xp: number }[];
  powerUps: Record<PowerUpId, number>;
  powerUpsUnlocked: boolean;
  daily: { date: string; done: boolean };
  revealSeen: boolean;
  settings: Settings;
  consent: 'unset' | 'granted' | 'denied';
  events: { t: number; e: string }[];
};

const fullCharges = () => Object.fromEntries(Object.entries(POWER_UPS).map(([k, v]) => [k, v.charges])) as Record<PowerUpId, number>;
const today = () => new Date().toISOString().slice(0, 10);

const fresh = (): Player => ({
  name: 'Agent ' + Math.floor(1000 + Math.random() * 9000), avatar: 0, xp: 0, played: {},
  stats: { voiceCorrect: 0, voiceTotal: 0, scamsIdentified: 0, scamsFallen: 0, forensicsSolved: 0, visualCorrect: 0, visualTotal: 0, quickBest: 0 },
  best: { arena: 0, voiceStreak: 0, quick: 0, visualLevel: 0 },
  arenaSafe: [], failed: [], achievements: [], activity: [],
  powerUps: fullCharges(), powerUpsUnlocked: false,
  daily: { date: '', done: false }, revealSeen: false,
  settings: { sound: false, volume: 0.7, music: true, voice: true, reducedMotion: false },
  consent: 'unset', events: [],
});

function load(): Player {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const p = { ...fresh(), ...JSON.parse(raw) } as Player;
    p.settings.sound = false; // never auto-start audio on a new visit
    // daily refill of power-up charges
    if (p.daily.date !== today()) { p.daily = { date: today(), done: false }; p.powerUps = fullCharges(); }
    return p;
  } catch { return fresh(); }
}

type Toast = { id: number; kind: 'xp' | 'achievement' | 'info'; title: string; sub?: string; color?: string };

type Ctx = {
  player: Player;
  award: (xp: number, text: string) => void;
  unlock: (id: AchievementId) => void;
  markPlayed: (m: ModeId) => void;
  update: (fn: (p: Player) => Player) => void;
  usePowerUp: (id: PowerUpId) => boolean;
  setSettings: (s: Partial<Settings>) => void;
  track: (e: string) => void;
  toasts: Toast[];
  levelUp: string | null;
  clearLevelUp: () => void;
  reset: () => void;
  notify: (title: string, sub?: string) => void;
};

const PlayerCtx = createContext<Ctx | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<Player>(load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [levelUp, setLevelUp] = useState<string | null>(null);
  const idRef = useRef(1);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(player)); } catch { /* storage full or blocked */ } }, [player]);
  useEffect(() => {
    const s = player.settings;
    sound.configure({ enabled: s.sound, volume: s.volume, music: s.music });
    speech.enabled = s.sound && s.voice;
    speech.volume = s.volume;
    document.documentElement.classList.toggle('reduce-motion', s.reducedMotion);
  }, [player.settings]);

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = idRef.current++;
    setToasts((ts) => [...ts.slice(-3), { ...t, id }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3600);
  }, []);

  const award = useCallback((xp: number, text: string) => {
    setPlayer((p) => {
      const before = rankFor(p.xp).index; const after = rankFor(p.xp + xp);
      if (after.index > before) { setTimeout(() => { setLevelUp(after.rank.name); sound.play('levelup'); }, 500); }
      return { ...p, xp: p.xp + xp, activity: [{ t: Date.now(), text, xp }, ...p.activity].slice(0, 30) };
    });
    if (xp > 0) pushToast({ kind: 'xp', title: `+${xp} XP`, sub: text });
  }, [pushToast]);

  const unlock = useCallback((id: AchievementId) => {
    setPlayer((p) => {
      if (p.achievements.includes(id)) return p;
      const a = ACHIEVEMENTS[id];
      setTimeout(() => { sound.play('achievement'); pushToast({ kind: 'achievement', title: a.name, sub: `Achievement unlocked · +${a.xp} XP`, color: a.color }); }, 350);
      const before = rankFor(p.xp).index; const after = rankFor(p.xp + a.xp);
      if (after.index > before) setTimeout(() => { setLevelUp(after.rank.name); sound.play('levelup'); }, 1400);
      return { ...p, xp: p.xp + a.xp, achievements: [...p.achievements, id], activity: [{ t: Date.now(), text: `Unlocked "${a.name}"`, xp: a.xp }, ...p.activity].slice(0, 30) };
    });
  }, [pushToast]);

  const markPlayed = useCallback((m: ModeId) => setPlayer((p) => ({ ...p, played: { ...p.played, [m]: (p.played[m] ?? 0) + 1 } })), []);
  const update = useCallback((fn: (p: Player) => Player) => setPlayer(fn), []);
  const usePowerUp = useCallback((id: PowerUpId) => {
    if (player.powerUps[id] <= 0) return false;
    setPlayer((p) => ({ ...p, powerUps: { ...p.powerUps, [id]: Math.max(0, p.powerUps[id] - 1) } }));
    return true;
  }, [player.powerUps]);
  const setSettings = useCallback((s: Partial<Settings>) => setPlayer((p) => ({ ...p, settings: { ...p.settings, ...s } })), []);
  // Consent-gated, local-only analytics. TODO(backend): forward to an analytics endpoint after consent.
  const track = useCallback((e: string) => setPlayer((p) => (p.consent === 'granted' ? { ...p, events: [...p.events, { t: Date.now(), e }].slice(-200) } : p)), []);
  const reset = useCallback(() => { localStorage.removeItem(KEY); setPlayer({ ...fresh(), consent: player.consent }); }, [player.consent]);
  const notify = useCallback((title: string, sub?: string) => pushToast({ kind: 'info', title, sub }), [pushToast]);

  const value = useMemo(() => ({ player, award, unlock, markPlayed, update, usePowerUp, setSettings, track, toasts, levelUp, clearLevelUp: () => setLevelUp(null), reset, notify }),
    [player, award, unlock, markPlayed, update, usePowerUp, setSettings, track, toasts, levelUp, reset, notify]);
  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}

export function usePlayer() {
  const c = useContext(PlayerCtx);
  if (!c) throw new Error('usePlayer outside provider');
  return c;
}

// Neural Defender: five distinct modes played.
export function modesPlayed(p: Player) {
  return (['rush', 'banking', 'arena', 'voice', 'forensics', 'visual', 'observatory', 'quick'] as ModeId[]).filter((m) => (p.played[m] ?? 0) > 0).length;
}
