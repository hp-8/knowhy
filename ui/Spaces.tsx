import { useState } from "react";
import { api, type Space } from "./api";
import { Arrow, Plus } from "./icons";

const initials = (name: string) =>
  name.split(/[\s&/-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

/** Rail column of space icons (Slack-style). The current one is lit; + adds a space. */
export const SpaceRail = ({ spaces, current, locked, onSwitch }: { spaces: Space[]; current: string; locked: boolean; onSwitch: (id: string) => void }) => (
  <nav className="spaces" aria-label="Spaces">
    <h2 className="rail-label">Spaces</h2>
    {spaces.map((s) => (
      <button key={s.id} className="space" title={s.name} aria-current={s.id === current ? "true" : undefined} disabled={locked}
        onClick={() => s.id !== current && onSwitch(s.id)}>
        <span className="chip">{initials(s.name)}</span><span className="name">{s.name}</span>
      </button>
    ))}
    <a className="space add" href={locked ? undefined : "#/spaces/new"} title={locked ? "Finish setup first" : "New space"} aria-disabled={locked}>
      <span className="chip"><Plus /></span><span className="name">New space</span>
    </a>
  </nav>
);

/** One short form: name and what this space's reels are about. Brand and voice start from the current space. */
export const NewSpace = ({ onCreated }: { onCreated: (s: Space) => void }) => {
  const [f, setF] = useState({ name: "", niche: "", audience: "", followCta: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try { onCreated(await api.createSpace(f)); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <main className="page">
      <header className="pagehead">
        <h1 className="title">New space</h1>
        <p className="lede">A space keeps one topic's reels together. Scripts in it follow its niche and remember its earlier reels.</p>
      </header>
      <form className="card space-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="sn">Name</label>
          <input id="sn" className="input" placeholder="Jewelry & gemstones" value={f.name} onChange={set("name")} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="sc">What these reels explain</label>
          <textarea id="sc" className="input" rows={2} placeholder="How gemstones are graded, why some cost more, and how to spot a fake, for people buying their first piece." value={f.niche} onChange={set("niche")} />
        </div>
        <div className="field">
          <label htmlFor="sa">Who's watching and what they already know</label>
          <textarea id="sa" className="input" rows={2} placeholder="Start from things they've seen in a shop window, then the gem science." value={f.audience} onChange={set("audience")} />
        </div>
        <div className="field">
          <label htmlFor="sf">Sign-off line</label>
          <input id="sf" className="input" placeholder="Follow for more gems, explained simply." value={f.followCta} onChange={set("followCta")} />
          <span className="hint">Colours, font and voice start from your current space. Change them in Settings.</span>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <div className="foot">
          <a className="btn btn-text" href="#/">Cancel</a>
          <button className="btn btn-grad" disabled={busy || !f.name.trim() || !f.niche.trim()}>Create space<Arrow /></button>
        </div>
      </form>
    </main>
  );
};
