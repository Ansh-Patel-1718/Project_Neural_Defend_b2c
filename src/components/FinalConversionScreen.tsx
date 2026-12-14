// "The technology behind digital trust" — verified facts only, attributed.
import { Award, BadgeCheck, ExternalLink, FlaskConical, Handshake, Landmark } from 'lucide-react';
import { CREDIBILITY, ND_SOURCE_DATE, ND_URL, PRODUCTS } from '../lib/data';
import { usePlayer } from '../lib/store';
import { PageHeader, go } from './ui';

export function FinalConversionScreen() {
  const { track } = usePlayer();
  return (
    <div>
      <PageHeader label="Powered by Neural Defend" title="THE TECHNOLOGY BEHIND DIGITAL TRUST." sub={`Every fact on this page is taken from neuraldefend.com (checked ${ND_SOURCE_DATE}). Performance figures are the company's own published claims.`} accent="#875CFF">
        <a href={ND_URL} target="_blank" rel="noreferrer" onClick={() => track('cta:tech')} className="btn btn-primary">Visit neuraldefend.com <ExternalLink size={14} /></a>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.map((p) => (
          <div key={p.id} className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between"><span className="font-display text-2xl font-bold">{p.name}</span><span className="chip" style={{ color: p.status === 'Coming soon' ? '#FFCF8A' : '#43E6A0' }}>{p.status}</span></div>
            <div className="mt-1 text-sm text-cyan">{p.kind}</div>
            <p className="mt-3 text-sm text-white/85">{p.what}</p>
            <div className="mt-4 grid gap-2 text-xs"><div><span className="label">Problem · </span><span className="text-mute">{p.problem}</span></div><div><span className="label">In the game · </span><span className="text-mute">{p.game}</span></div></div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Block icon={FlaskConical} title="Published performance claims">{CREDIBILITY.benchmarks.map((b) => <li key={b.k}><b className="text-white">{b.k}:</b> {b.v}</li>)}<li className="text-mute/70">{CREDIBILITY.research}</li></Block>
        <Block icon={BadgeCheck} title="Certifications listed">{CREDIBILITY.certifications.map((c) => <li key={c.name}><b className="text-white">{c.name}</b>, {c.area}</li>)}</Block>
        <Block icon={Award} title="Awards and recognition">{CREDIBILITY.awards.map((a) => <li key={a.title}><b className="text-white">{a.title}</b>, {a.by}</li>)}</Block>
        <Block icon={Handshake} title='Customers ("Built with teams shaping digital trust")'><li className="flex flex-wrap gap-2">{CREDIBILITY.customers.map((c) => <span key={c} className="chip !text-white">{c}</span>)}</li><li className="text-mute/70">Shown as text names. Official logos should only be added with the company's brand assets.</li></Block>
        <Block icon={Landmark} title="Backers and programmes (not customers)"><li className="flex flex-wrap gap-2">{CREDIBILITY.backers.map((c) => <span key={c} className="chip">{c}</span>)}</li><li className="text-mute/70">Neural Defend lists these as investment, accelerator or infrastructure support, and states they are not customer relationships.</li></Block>
      </div>
      <div className="mt-8 flex gap-3"><button className="btn btn-primary" onClick={() => go('reveal')}>Watch the finale</button><button className="btn btn-ghost" onClick={() => go('lobby')}>Back to lobby</button></div>
    </div>
  );
}
function Block({ icon: I, title, children }: { icon: typeof Award; title: string; children: React.ReactNode }) {
  return <div className="glass rounded-3xl p-6"><div className="mb-3 flex items-center gap-2"><I size={18} className="text-violet" /><span className="font-display font-semibold">{title}</span></div><ul className="grid gap-2 text-sm text-mute">{children}</ul></div>;
}
