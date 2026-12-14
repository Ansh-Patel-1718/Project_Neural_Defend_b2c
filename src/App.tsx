import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { AchievementSystem } from './components/AchievementSystem';
import { BankingSimulator } from './components/BankingSimulator';
import { DigitalForensics } from './components/DigitalForensics';
import { FinalConversionScreen } from './components/FinalConversionScreen';
import { GameLobby } from './components/GameLobby';
import { GameNavigation } from './components/GameNavigation';
import { Leaderboard } from './components/Leaderboard';
import { NeuralDefendReveal } from './components/NeuralDefendReveal';
import { NeuroPowerUps } from './components/NeuroPowerUps';
import { PlayerDashboard } from './components/PlayerDashboard';
import { RealityObservatory } from './components/RealityObservatory';
import { TrustArena } from './components/TrustArena';
import { Modal, go, useRoute } from './components/ui';
import { VisualReality } from './components/VisualReality';
import { VoiceReality } from './components/VoiceReality';
import { VoiceStudio } from './components/VoiceStudio';
import { CallRush } from './components/CallRush';
import { ND_URL } from './lib/data';
import { modesPlayed, usePlayer } from './lib/store';

export default function App() {
  const route = useRoute();
  const { player, setSettings, update } = usePlayer();
  const [how, setHow] = useState(false);
  const [settings, setSettingsOpen] = useState(false);
  const [about, setAbout] = useState(false);
  const s = player.settings;
  const finaleReady = modesPlayed(player) >= 3 && !player.revealSeen && route !== 'reveal';

  const page = {
    lobby: <GameLobby onHow={() => setHow(true)} />, banking: <BankingSimulator />, arena: <TrustArena />, voice: <VoiceReality />, powerups: <NeuroPowerUps />,
    forensics: <DigitalForensics />, visual: <VisualReality />, observatory: <RealityObservatory />, dashboard: <PlayerDashboard />, leaderboard: <Leaderboard />,
    technology: <FinalConversionScreen />, reveal: <NeuralDefendReveal />, studio: <VoiceStudio />, rush: <CallRush />,
  }[route];

  return (
    <div className="relative min-h-screen">
      <GameNavigation route={route} onHow={() => setHow(true)} onSettings={() => setSettingsOpen(true)} onAbout={() => setAbout(true)} />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
        <AnimatePresence mode="wait">
          <motion.div key={route} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>{page}</motion.div>
        </AnimatePresence>
        {finaleReady && (
          <div className="glass-hi mt-10 flex flex-wrap items-center gap-4 rounded-3xl p-5">
            <div className="flex-1"><div className="label text-cyan">Finale unlocked</div><div className="font-display text-lg font-bold">You've seen the threat. Ready for the truth?</div></div>
            <button className="btn btn-primary" onClick={() => go('reveal')}>Enter the finale</button>
          </div>
        )}
      </main>
      <footer className="border-t border-white/5 px-4 py-8 text-center text-xs text-mute md:px-8">
        <p>THE TRUST PROTOCOL · a concept cybersecurity-awareness experience designed and built by <span className="text-white">Vansh</span>, inspired by <a className="text-cyan hover:underline" href={ND_URL} target="_blank" rel="noreferrer">Neural Defend</a>.</p>
        <p className="mt-1 text-mute/70">Not an official Neural Defend product. All scenarios, people, banks and case files are fictional. Simulated results are labelled. No personal or financial data is collected; progress stays in your browser.</p>
      </footer>
      <AchievementSystem />

      <Modal open={how} onClose={() => setHow(false)} title="How to play" wide>
        <ol className="grid gap-3 text-sm text-white/85">
          <li><b>1. Turn on sound</b> (speaker icon) to hear callers. They use your browser's synthetic voice.</li>
          <li><b>2. Answer calls</b> in the Banking Simulator and Trust Arena. Pick responses before the timer runs out.</li>
          <li><b>3. Use Neuro Power-ups</b> (unlocked after your first call): scan voices, freeze the timer, reveal the safe path, trace numbers or lock transactions.</li>
          <li><b>4. Test your senses</b> in Voice Reality and Visual Reality. Every answer is checked against a known label.</li>
          <li><b>5. Investigate</b> fictional case files in Digital Forensics.</li>
          <li><b>6. Earn XP and badges</b>, climb six ranks, take the daily challenge, and share your result.</li>
        </ol>
        <p className="mt-4 rounded-xl bg-white/[.04] p-3 text-xs text-mute">Golden rule: a familiar voice is not proof. Hang up and verify on a channel you control.</p>
      </Modal>

      <Modal open={settings} onClose={() => setSettingsOpen(false)} title="Settings">
        <div className="grid gap-4 text-sm">
          {([['sound', 'Sound effects and audio'], ['music', 'Suspense background audio'], ['voice', 'Character voices (speech synthesis)'], ['reducedMotion', 'Reduce motion']] as const).map(([k, l]) => (
            <label key={k} className="flex items-center justify-between"><span>{l}</span><input type="checkbox" checked={s[k]} onChange={(e) => setSettings({ [k]: e.target.checked })} className="h-4 w-4 accent-violet" /></label>
          ))}
          <label className="grid gap-2"><span>Volume: {Math.round(s.volume * 100)}%</span><input type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => setSettings({ volume: +e.target.value })} /></label>
          <label className="flex items-center justify-between"><span>Anonymous gameplay analytics (stored locally)</span><input type="checkbox" checked={player.consent === 'granted'} onChange={(e) => update((p) => ({ ...p, consent: e.target.checked ? 'granted' : 'denied' }))} className="h-4 w-4 accent-violet" /></label>
        </div>
      </Modal>

      <Modal open={about} onClose={() => setAbout(false)} title="About Neural Defend">
        <p className="text-sm text-white/85">Neural Defend builds technology to detect AI-generated and manipulated image, video, audio and document evidence before it enters high-risk business workflows. Its product line includes NeuroCall, NeuroVerify, NeuroDetect and NeuroMeeting (coming soon), built on its proprietary ARCAS foundation models.</p>
        <div className="mt-5 flex gap-3"><button className="btn btn-primary" onClick={() => { setAbout(false); go('technology'); }}>Explore technology</button><a className="btn btn-ghost" href={ND_URL} target="_blank" rel="noreferrer">neuraldefend.com</a></div>
      </Modal>

      {player.consent === 'unset' && (
        <div className="glass-hi fixed bottom-4 left-4 z-[85] max-w-sm rounded-2xl p-4 text-sm">
          <p>Can we record anonymous gameplay events (like "mode finished") on this device to improve the game? No personal data, and nothing is sent anywhere.</p>
          <div className="mt-3 flex gap-2"><button className="btn btn-ghost !py-2" onClick={() => update((p) => ({ ...p, consent: 'denied' }))}>Decline</button><button className="btn btn-ghost !py-2" onClick={() => update((p) => ({ ...p, consent: 'granted' }))}>Allow</button></div>
        </div>
      )}
    </div>
  );
}
