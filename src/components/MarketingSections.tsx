// Marketing layer for the lobby: hook → proof → product → CTA.
import { motion } from 'framer-motion';
import { ArrowUpRight, Ear, Play, ShieldCheck, Sparkles } from 'lucide-react';
import { CREDIBILITY, ND_URL, PRODUCTS, REAL_STATS } from '../lib/data';
import { usePlayer } from '../lib/store';
import { go } from './ui';

const fade = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.6 } };

export function MarketingSections() {
  const { track } = usePlayer();
  const stats = [REAL_STATS[5], REAL_STATS[2], REAL_STATS[4], REAL_STATS[0]];
  return (
    <div className="mt-20 grid gap-20">
      {/* hook */}
      <motion.section {...fade} className="text-center">
        <div className="label mb-4 text-danger">The threat is already here</div>
        <h2 className="mx-auto max-w-4xl font-display text-4xl font-bold leading-tight md:text-6xl">Three seconds of your voice. <span className="text-grad-danger">That's all it takes.</span></h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <motion.a key={s.value} href={s.url} target="_blank" rel="noreferrer" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="glass rounded-3xl p-6 text-left transition hover:-translate-y-1">
              <div className="font-display text-5xl font-bold text-grad">{s.value}</div>
              <p className="mt-3 text-sm text-white/80">{s.label}</p>
              <p className="mt-3 text-[10px] text-mute">{s.src}</p>
            </motion.a>
          ))}
        </div>
      </motion.section>

      {/* how it works */}
      <motion.section {...fade}>
        <div className="grid gap-4 md:grid-cols-3">
          {[{ i: Ear, t: 'Experience the scam', d: 'Take calls from cloned family members, fake banks, CEOs and even AI "celebrities". Feel the pressure first-hand.', c: '#FF515B' },
            { i: Sparkles, t: 'Discover the truth', d: 'Real human voices versus AI. Manipulated images. Forensic case files. Find out how good your senses really are.', c: '#36D9FF' },
            { i: ShieldCheck, t: 'Get protected', d: 'Learn the habits that beat deepfakes, and see the technology built to catch what humans can\'t.', c: '#43E6A0' }].map((x, k) => (
            <div key={x.t} className="glass relative overflow-hidden rounded-3xl p-7">
              <span className="absolute right-5 top-4 font-display text-6xl font-bold text-white/[.04]">0{k + 1}</span>
              <x.i size={28} style={{ color: x.c }} />
              <h3 className="mt-5 font-display text-2xl font-bold">{x.t}</h3>
              <p className="mt-2 text-mute">{x.d}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* product */}
      <motion.section {...fade} className="glass-hi relative overflow-hidden rounded-[32px] p-8 md:p-12">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet/30 blur-3xl" />
        <div className="relative grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div>
            <div className="label mb-3 text-violet">Powered by Neural Defend</div>
            <h2 className="font-display text-4xl font-bold leading-tight">Your ears can be fooled. <span className="text-grad">Detection technology is built not to be.</span></h2>
            <p className="mt-4 text-mute">Neural Defend detects AI-generated and manipulated audio, image, video and document evidence before it enters high-risk workflows, from customer calls to digital onboarding.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={ND_URL} target="_blank" rel="noreferrer" onClick={() => track('cta:lobby-product')} className="btn btn-primary">Discover Neural Defend <ArrowUpRight size={16} /></a>
              <button className="btn btn-ghost" onClick={() => go('technology')}>See the technology</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {PRODUCTS.map((p) => (
              <div key={p.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <div className="flex items-center justify-between"><span className="font-display text-lg font-bold">{p.name}</span><span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: p.status === 'Coming soon' ? '#FFCF8A' : '#43E6A0' }}>● {p.status}</span></div>
                <p className="mt-1 text-xs text-mute">{p.what}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* proof marquee */}
      <section className="overflow-hidden">
        <div className="label mb-5 text-center">Recognition listed by Neural Defend</div>
        <div className="marquee flex w-max gap-4">
          {[...CREDIBILITY.awards, ...CREDIBILITY.awards].map((a, i) => (
            <div key={i} className="glass shrink-0 rounded-2xl px-5 py-3"><div className="text-sm font-semibold">{a.title}</div><div className="text-xs text-mute">{a.by}</div></div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">{CREDIBILITY.certifications.map((c) => <span key={c.name} className="chip !text-white">{c.name}</span>)}</div>
      </section>

      {/* final CTA */}
      <motion.section {...fade} className="relative overflow-hidden rounded-[32px] p-10 text-center md:p-16" style={{ background: 'linear-gradient(135deg, #875CFF 0%, #4a2fd1 45%, #0e5f7a 100%)' }}>
        <div className="grid-bg absolute inset-0 opacity-30" />
        <h2 className="relative mx-auto max-w-3xl font-display text-4xl font-bold leading-tight md:text-6xl">Think you can't be fooled? Prove it.</h2>
        <p className="relative mx-auto mt-4 max-w-xl text-white/80">Five minutes. Real voices. Real tricks. Share your score and challenge your friends.</p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <button className="btn !bg-white !px-8 !py-4 !text-black" onClick={() => go('voice')}><Play size={16} fill="currentColor" /> Take the voice test</button>
          <a href={ND_URL} target="_blank" rel="noreferrer" onClick={() => track('cta:lobby-final')} className="btn border border-white/40 !px-8 !py-4 text-white">neuraldefend.com <ArrowUpRight size={16} /></a>
        </div>
      </motion.section>
    </div>
  );
}
