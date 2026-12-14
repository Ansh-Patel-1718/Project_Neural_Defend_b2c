// Voice Studio: record or upload your team's voice for any caller line.
import { useEffect, useRef, useState } from 'react';
import { Download, Mic, Play, Square, Trash2, Upload, Wand2 } from 'lucide-react';
import { ARENA, BANKING } from '../lib/data';
import { customVoices } from '../lib/customVoices';
import { CALL_AUDIO } from '../lib/neuralVoices';
import { sound } from '../lib/sound';
import { usePlayer } from '../lib/store';
import { PageHeader, go } from './ui';

const SCENARIOS = [BANKING, ...ARENA];

export function VoiceStudio() {
  const { notify } = usePlayer();
  const [, force] = useState(0);
  const [sel, setSel] = useState(SCENARIOS[0].id);
  const [recKey, setRecKey] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  useEffect(() => customVoices.subscribe(() => force((n) => n + 1)), []);
  const sc = SCENARIOS.find((s) => s.id === sel)!;

  const playUrl = (url?: string) => { if (!url) return; audio.current?.pause(); const a = new Audio(url); audio.current = a; void a.play(); };
  const start = async (key: string) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const r = new MediaRecorder(stream); const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => { stream.getTracks().forEach((t) => t.stop()); await customVoices.set(key, new Blob(chunks, { type: r.mimeType })); sound.play('success'); notify('Recording saved', 'This line now plays your voice in the game.'); };
      r.start(); recRef.current = r; setRecKey(key);
    } catch { notify('Microphone blocked', 'Allow mic access in your browser, or upload an audio file instead.'); }
  };
  const stop = () => { recRef.current?.stop(); recRef.current = null; setRecKey(null); };
  const upload = async (key: string, f?: File) => { if (!f) return; if (!f.type.startsWith('audio')) { notify('Not an audio file'); return; } await customVoices.set(key, f); notify('Audio uploaded'); };
  const exportPack = async () => { const b = await customVoices.exportPack(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'trust-protocol-voice-pack.json'; a.click(); };
  const count = (id: string) => customVoices.keys().filter((k) => k.startsWith(id + ':')).length;

  return (
    <div>
      <PageHeader label="Voice Studio" title="Put your team's voices in the game." sub="Record (or upload) any caller line. The game plays your recording instead of the AI voice. Recordings stay on this device. Export a voice pack to move them to another computer." accent="#FFB547">
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost !py-2" onClick={exportPack} disabled={!customVoices.keys().length}><Download size={14} /> Export pack</button>
          <button className="btn btn-ghost !py-2" onClick={() => importRef.current?.click()}><Upload size={14} /> Import pack</button>
          <input ref={importRef} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { notify(`Imported ${await customVoices.importPack(f)} recordings`); } catch { notify('That file is not a voice pack'); } } e.target.value = ''; }} />
        </div>
      </PageHeader>
      <p className="mb-5 border-2 border-black bg-[#FFB547]/15 p-3 text-sm text-[#FFCF8A]">Only record voices of people who've agreed to it. Your own and your teammates' are perfect. Tip: act it out. Panic, urgency and a confident tone are what make scam calls work.</p>
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <div className="glass h-fit p-3">
          {SCENARIOS.map((s) => (
            <button key={s.id} onClick={() => setSel(s.id)} className={`mb-1 flex w-full items-center justify-between px-3 py-2.5 text-left text-sm ${sel === s.id ? 'bg-[#FFB547]/20 text-white' : 'text-mute hover:bg-white/5'}`}>
              <span>{s.title}</span>{count(s.id) > 0 && <span className="font-mono text-xs text-neon">{count(s.id)} 🎙</span>}
            </button>
          ))}
        </div>
        <div className="grid gap-4">
          <div className="glass p-5"><div className="label">Caller</div><div className="font-display text-2xl font-bold">{sc.caller.name}</div><div className="text-sm text-mute">{sc.caller.role}</div></div>
          {Object.entries(sc.nodes).map(([nid, n], i) => {
            const key = `${sc.id}:${nid}`; const mine = customVoices.get(key); const rec = recKey === key;
            return (
              <div key={key} className="glass p-5">
                <div className="mb-2 flex items-center justify-between"><span className="label">Line {i + 1}</span>{mine ? <span className="chip !text-neon">🎙 your voice</span> : <span className="chip">AI voice</span>}</div>
                <p className="font-display text-lg leading-relaxed">"{n.line}"</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {!rec ? <button className="btn btn-danger !py-2" disabled={!!recKey} onClick={() => start(key)}><Mic size={14} /> {mine ? 'Re-record' : 'Record'}</button>
                    : <button className="btn btn-danger animate-pulse !py-2" onClick={stop}><Square size={14} /> Stop & save</button>}
                  <label className="btn btn-ghost cursor-pointer !py-2"><Upload size={14} /> Upload<input type="file" accept="audio/*" hidden onChange={(e) => { void upload(key, e.target.files?.[0]); e.target.value = ''; }} /></label>
                  {mine && <button className="btn btn-safe !py-2" onClick={() => playUrl(mine)}><Play size={14} /> Play mine</button>}
                  <button className="btn btn-ghost !py-2" onClick={() => playUrl(CALL_AUDIO[key])}><Wand2 size={14} /> Hear AI version</button>
                  {mine && <button className="btn btn-ghost !py-2" onClick={() => customVoices.remove(key)} aria-label="Delete recording"><Trash2 size={14} /></button>}
                </div>
              </div>
            );
          })}
          <button className="btn btn-primary self-start" onClick={() => go(sc.id === 'banking' ? 'banking' : 'arena', sc.id === 'banking' ? '' : `play=${sc.id}`)}>▶ Test this call in the game</button>
        </div>
      </div>
    </div>
  );
}
