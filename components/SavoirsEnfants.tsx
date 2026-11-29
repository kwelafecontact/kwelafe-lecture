"use client";
// Coin des enfants : cartes documentaires avec photo (lib/cartes-docs.ts) et petites fiches (lib/savoirs-enfants.ts).
// Chaque thème se lit carte par carte, puis se termine par un petit quiz.
import { useEffect, useState } from "react";
import { SAVOIRS, type Savoir } from "@/lib/savoirs-enfants";
import { DOCS } from "@/lib/cartes-docs";
import { fx, preparerFx } from "@/lib/kwfx";
import BoutonEcouter from "./BoutonEcouter";
import Ico from "./Ico";
import { useModeActivite } from "@/lib/mode-activite";

export default function SavoirsEnfants() {
  const [s, setS] = useState<Savoir | null>(null);
  const [i, setI] = useState(0);
  const [quiz, setQuiz] = useState(false);
  useEffect(() => { preparerFx({ theme: "reunion", public: "enfant" }); }, []);
  useModeActivite(!!s);

  const ouvrir = (x: Savoir) => { setS(x); setI(0); setQuiz(false); };

  if (!s) return (
    <>
      <section className="doc-section">
        <h2 className="doc-titre-section">Les cartes documentaires</h2>
        <p className="doc-sous">Des vraies photos et des infos vérifiées pour tout connaître sur l'île.</p>
        <div className="doc-grille">
          {DOCS.map((x) => {
            const p = x.fiches[0]?.photo;
            return (
              <button key={x.id} className="doc-theme" style={{ ["--c" as any]: x.couleur }} onClick={() => ouvrir(x)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p && <img src={p.src} alt="" loading="lazy" />}
                <span className="doc-theme-texte">
                  <b>{x.titre}</b>
                  <small>{x.fiches.length} cartes · un petit quiz</small>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="doc-section">
        <h2 className="doc-titre-section">Les petites fiches</h2>
        <div className="sv-grille">
          {SAVOIRS.map((x) => (
            <button key={x.id} style={{ ["--c" as any]: x.couleur }} onClick={() => ouvrir(x)}>
              <span>{x.emoji}</span><b>{x.titre}</b><small>{x.intro}</small>
            </button>
          ))}
        </div>
      </section>
    </>
  );

  const retour = <button className="col-retour doc-retour" onClick={() => setS(null)}>← Thèmes</button>;
  if (quiz) return <div className="doc-quiz" style={{ ["--c" as any]: s.couleur }}><div className="doc-haut">{retour}<span>{s.titre}</span></div><Quiz s={s} onFin={() => setS(null)} /></div>;

  const f = s.fiches[i];
  const der = i >= s.fiches.length - 1;
  const nav = (
    <div className="fz-nav">
      <button className="ce-gros secondaire" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Carte précédente">←</button>
      {!der
        ? <button className="ce-gros" onClick={() => setI(i + 1)} aria-label="Carte suivante">→</button>
        : <button className="ce-gros" onClick={() => setQuiz(true)}><Ico n="question" t={22} /> Le petit quiz</button>}
    </div>
  );

  // Carte documentaire avec photo
  if (f.photo) return (
    <div className="doc-lecture" style={{ ["--c" as any]: s.couleur }}>
      <div className="doc-haut">
        {retour}
        <span className="doc-nom">{s.titre}</span>
        <span className="doc-points" aria-label={`Carte ${i + 1} sur ${s.fiches.length}`}>
          {s.fiches.map((_, k) => <i key={k} className={k === i ? "on" : k < i ? "vu" : ""} />)}
        </span>
      </div>
      <article className="doc-carte">
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.photo.src} alt={f.titre} />
          <figcaption>Photo : {f.photo.auteur} · {f.photo.licence} · <a href={f.photo.page} target="_blank" rel="noopener noreferrer">source</a></figcaption>
        </figure>
        <div className="doc-corps">
          <h2>{f.titre}</h2>
          <p>{f.texte}</p>
          {f.savais && <div className="doc-savais"><Ico n="etoile" t={22} /><span>{f.savais}</span></div>}
          <BoutonEcouter texte={`${f.titre}. ${f.texte}`} />
        </div>
      </article>
      {nav}
    </div>
  );

  // Petite fiche à emoji
  return (
    <div className="sv-fiche" style={{ ["--c" as any]: s.couleur }}>
      <div className="sv-haut">{retour}<span>{s.emoji} {s.titre}</span><span>{i + 1} / {s.fiches.length}</span></div>
      <div className="sv-carte">
        <div className="sv-emoji">{f.illu ? <img src={f.illu} alt="" loading="lazy" /> : f.emoji}</div>
        <h2>{f.titre}</h2>
        <p>{f.texte}</p>
        <BoutonEcouter texte={`${f.titre}. ${f.texte}`} />
      </div>
      {nav}
    </div>
  );
}

function Quiz({ s, onFin }: { s: Savoir; onFin: () => void }) {
  const [n, setN] = useState(0);
  const [rates, setRates] = useState<number[]>([]);
  const [ok, setOk] = useState(false);
  const [score, setScore] = useState(0);
  if (n >= s.quiz.length) return (
    <div className="sv-carte" style={{ ["--c" as any]: s.couleur }}>
      <div className="doc-etoiles">{Array.from({ length: Math.max(1, score) }).map((_, k) => <Ico key={k} n="etoile" t={44} />)}</div>
      <h2>Bravo, tu as fini !</h2><p>{score} bonne{score > 1 ? "s" : ""} réponse{score > 1 ? "s" : ""} du premier coup sur {s.quiz.length}.</p>
      <button className="ce-gros" onClick={onFin}>Choisir un autre thème</button>
    </div>
  );
  const q = s.quiz[n];
  return (
    <div className="sv-carte" style={{ ["--c" as any]: s.couleur }}>
      <div className="sv-haut"><span><Ico n="question" t={20} /> Question {n + 1} / {s.quiz.length}</span></div>
      <h2>{q.q}</h2>
      <div className="ce-choix">
        {q.choix.map((c, k) => (
          <button key={k} className={`ce-rep ${ok && k === q.ok ? "ok" : ""}`} disabled={ok || rates.includes(k)}
            onClick={(e) => { if (k === q.ok) { fx("bonne", e.currentTarget); setOk(true); if (!rates.length) setScore(score + 1); } else { fx("presque", e.currentTarget); setRates([...rates, k]); } }}>{c}</button>
        ))}
      </div>
      {ok && <button className="ce-gros" onClick={() => { const m = n + 1; setN(m); setOk(false); setRates([]); if (m >= s.quiz.length) fx("victoire"); }}>Suivant →</button>}
    </div>
  );
}
