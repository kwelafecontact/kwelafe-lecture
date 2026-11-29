"use client";
// Les rubriques de « Découvrir La Réunion » autour des vidéos : frise, communes, Ou té koné ?, portraits.
import { useMemo, useState } from "react";
import { COMMUNES, FRISE, KONE, PORTRAITS, THEMES_FRISE, type DateCle } from "@/lib/decouvrir";
import Ico from "./Ico";

export function Frise() {
  const [theme, setTheme] = useState<DateCle["theme"] | "tout">("tout");
  const liste = theme === "tout" ? FRISE : FRISE.filter((d) => d.theme === theme);
  return (
    <section className="section dc-bloc">
      <div className="bloc-editorial petit"><div className="eyebrow">L'histoire en dates</div><h2>De la naissance du volcan à aujourd'hui</h2></div>
      <div className="vt-themes" role="tablist">
        <button className={theme === "tout" ? "sel" : ""} onClick={() => setTheme("tout")}>Tout</button>
        {(Object.keys(THEMES_FRISE) as DateCle["theme"][]).map((k) => (
          <button key={k} className={theme === k ? "sel" : ""} style={{ ["--c" as any]: THEMES_FRISE[k].couleur }} onClick={() => setTheme(k)}>{THEMES_FRISE[k].nom}</button>
        ))}
      </div>
      <ol className="dc-frise">
        {liste.map((d) => (
          <li key={d.annee + d.titre} style={{ ["--c" as any]: THEMES_FRISE[d.theme].couleur }}>
            <span className="dc-point" aria-hidden />
            <div className="dc-date">{d.annee}</div>
            <div className="dc-carte">
              <span className="dc-tag">{THEMES_FRISE[d.theme].nom}</span>
              <h3>{d.titre}</h3>
              <p>{d.texte}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const ZONES = ["Nord", "Est", "Sud", "Ouest", "Cirques"] as const;
const COUL_ZONE: Record<string, string> = { Nord: "#1f6fb2", Est: "#2e9d4f", Sud: "#c8361d", Ouest: "#f08a24", Cirques: "#254b3d" };

export function Communes() {
  const [zone, setZone] = useState<string>("tout");
  const [ouverte, setOuverte] = useState<string | null>(null);
  const liste = zone === "tout" ? COMMUNES : COMMUNES.filter((c) => c.zone === zone);
  return (
    <section className="section dc-bloc">
      <div className="bloc-editorial petit"><div className="eyebrow">Les 24 communes</div><h2>Chaque commune a son trésor</h2><p className="texte-doux">Touche une commune pour voir ce qu'il faut y découvrir.</p></div>
      <div className="vt-themes" role="tablist">
        <button className={zone === "tout" ? "sel" : ""} onClick={() => setZone("tout")}>Les 24</button>
        {ZONES.map((z) => <button key={z} className={zone === z ? "sel" : ""} style={{ ["--c" as any]: COUL_ZONE[z] }} onClick={() => setZone(z)}>{z}</button>)}
      </div>
      <div className="dc-communes">
        {liste.map((c) => {
          const o = ouverte === c.nom;
          return (
            <button key={c.nom} className={`dc-commune ${o ? "ouverte" : ""}`} style={{ ["--c" as any]: COUL_ZONE[c.zone] }} onClick={() => setOuverte(o ? null : c.nom)} aria-expanded={o}>
              <span className="dc-zone">{c.zone}</span>
              <b>{c.nom}</b>
              <small>{c.mot}</small>
              {o && <ul>{c.tresors.map((t) => <li key={t}><Ico n="coche" t={16} /> {t}</li>)}</ul>}
              {!o && <span className="dc-plus">{c.tresors.length} trésor{c.tresors.length > 1 ? "s" : ""} à voir</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function Kone() {
  const [i, setI] = useState(0);
  const k = KONE[i];
  return (
    <section className="section dc-bloc">
      <div className="bloc-editorial petit"><div className="eyebrow">Ou té koné ?</div><h2>{KONE.length} choses à savoir sur l'île</h2></div>
      <div className="dc-kone-une">
        <div className="dc-kone-ico"><Ico n={k.ico} t={64} /></div>
        <div>
          <div className="dc-kone-num">{i + 1} / {KONE.length}</div>
          <h3>{k.titre}</h3>
          <p>{k.texte}</p>
          <div className="dc-kone-nav">
            <button className="bouton-texte" onClick={() => setI((i - 1 + KONE.length) % KONE.length)} aria-label="Précédent">←</button>
            <button className="btn" onClick={() => setI((i + 1) % KONE.length)}>Une autre !</button>
          </div>
        </div>
      </div>
      <div className="dc-kone-grille">
        {KONE.map((x, n) => (
          <button key={x.titre} className={`dc-kone ${n === i ? "sel" : ""}`} onClick={() => { setI(n); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            <Ico n={x.ico} t={30} /><span>{x.titre}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const COUL_DOMAINE = ["#c8361d", "#1f6fb2", "#2e9d4f", "#f08a24", "#254b3d", "#0f7c99", "#8a5a32"];

export function Portraits() {
  const domaines = useMemo(() => Array.from(new Set(PORTRAITS.map((p) => p.domaine))), []);
  const [d, setD] = useState("tout");
  const liste = d === "tout" ? PORTRAITS : PORTRAITS.filter((p) => p.domaine === d);
  const coul = (dom: string) => COUL_DOMAINE[domaines.indexOf(dom) % COUL_DOMAINE.length];
  return (
    <section className="section dc-bloc">
      <div className="bloc-editorial petit"><div className="eyebrow">Ils ont fait l'île</div><h2>Des femmes et des hommes à connaître</h2></div>
      <div className="vt-themes" role="tablist">
        <button className={d === "tout" ? "sel" : ""} onClick={() => setD("tout")}>Tous</button>
        {domaines.map((x) => <button key={x} className={d === x ? "sel" : ""} style={{ ["--c" as any]: coul(x) }} onClick={() => setD(x)}>{x}</button>)}
      </div>
      <div className="dc-portraits">
        {liste.map((p) => (
          <article key={p.nom} className="dc-portrait" style={{ ["--c" as any]: coul(p.domaine) }}>
            <div className="dc-medaillon" aria-hidden>{p.nom.split(" ").map((m) => m[0]).filter((c) => c && c === c.toUpperCase()).slice(0, 2).join("")}</div>
            <div>
              <span className="dc-tag">{p.domaine}</span>
              <h3>{p.nom}</h3>
              <div className="dc-meta">{p.dates} · {p.lieu}</div>
              <p>{p.texte}</p>
              {p.nuance && <p className="dc-nuance">{p.nuance}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
