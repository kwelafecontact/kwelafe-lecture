"use client";
// « Mon île, pas à pas » : le chemin d'apprentissage des enfants (lib/parcours-ile.ts).
// Une étape = les cartes à feuilleter, un jeu « qu'est-ce que c'est ? », un petit quiz, puis 1 à 3 étoiles.
// Pas de cœurs, pas de punition : on peut toujours réessayer. Progrès gardés sur l'appareil, par profil.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ETAPES, devinettes, type Etape, type Devinette } from "@/lib/parcours-ile";
import type { Question } from "@/lib/savoirs-enfants";
import { useModeActivite } from "@/lib/mode-activite";
import { lireReglages } from "@/lib/reglages";
import { fx, preparerFx } from "@/lib/kwfx";
import BarriereParentale from "./BarriereParentale";
import Ico from "./Ico";
import { PRIX } from "@/lib/decouverte";
import { config } from "@/lib/config";

type Progres = { e: Record<string, number>; serie: { dernier: string; n: number } };
type P = { id: string; nom: string; avatar: string | null };
type Phase = "chemin" | "cartes" | "jeu" | "quiz" | "fin";

const aujourdhui = () => new Date().toLocaleDateString("sv-SE");
const hier = () => new Date(Date.now() - 86400000).toLocaleDateString("sv-SE");
const VIDE: Progres = { e: {}, serie: { dernier: "", n: 0 } };
const BRAVO = ["Bravo !", "Super !", "Gayar !", "Trop fort !", "Bien joué !"];
const OFFSETS = [0, 46, 76, 46, 0, -46, -76, -46];

export default function ParcoursIle({ ouvert = true }: { ouvert?: boolean }) {
  const [profils, setProfils] = useState<P[] | null>(null);
  const [joueur, setJoueur] = useState<{ id: string; nom: string } | null>(null);
  const [pause, setPause] = useState(false);
  const [prog, setProg] = useState<Progres>(VIDE);
  const [etape, setEtape] = useState<Etape | null>(null);
  const [phase, setPhase] = useState<Phase>("chemin");
  const [i, setI] = useState(0);
  const [rates, setRates] = useState(0);
  const [dernierGain, setDernierGain] = useState(0);
  useModeActivite(phase !== "chemin");

  useEffect(() => { preparerFx({ theme: "reunion", public: "enfant" }); }, []);
  useEffect(() => {
    fetch("/api/apprendre").then((r) => r.json()).then((d) => {
      const ps: P[] = d.connecte ? d.profils || [] : [];
      setProfils(ps);
      let deja: string | null = null;
      try { deja = sessionStorage.getItem("kw-app-profil"); } catch {}
      const trouve = ps.find((x) => x.id === deja);
      if (trouve) setJoueur({ id: trouve.id, nom: trouve.nom });
      else if (ps.length === 0) setJoueur({ id: "", nom: "" });
    }).catch(() => { setProfils([]); setJoueur({ id: "", nom: "" }); });
    const min = lireReglages().limiteEnfants;
    if (min > 0) { const t = setTimeout(() => setPause(true), min * 60000); return () => clearTimeout(t); }
  }, []);

  const cle = joueur ? `kw-pc2-${joueur.id || "local"}` : "";
  useEffect(() => {
    if (!cle) return;
    try { const v = localStorage.getItem(cle); setProg(v ? { ...VIDE, ...JSON.parse(v) } : VIDE); } catch { setProg(VIDE); }
  }, [cle]);
  const enregistrer = (p: Progres) => { setProg(p); try { localStorage.setItem(cle, JSON.stringify(p)); } catch {} };

  const total = ETAPES.length * 3;
  const etoiles = Object.values(prog.e).reduce((a, b) => a + b, 0);
  const serieActive = prog.serie.dernier === aujourdhui() || prog.serie.dernier === hier() ? prog.serie.n : 0;
  const premiereOuverte = ETAPES.findIndex((e) => !(prog.e[e.id] >= 1));

  // Le jeu et le quiz sont tirés une fois au début de l'étape
  const jeu = useMemo<Devinette[]>(() => (etape ? devinettes(etape.savoir, 3) : []), [etape]);

  const commencer = (e: Etape) => { setEtape(e); setPhase("cartes"); setI(0); setRates(0); };
  const finir = () => {
    if (!etape) return;
    const gain = rates <= 1 ? 3 : rates <= 3 ? 2 : 1;
    const e = { ...prog.e, [etape.id]: Math.max(prog.e[etape.id] || 0, gain) };
    const s = prog.serie.dernier === aujourdhui() ? prog.serie : { dernier: aujourdhui(), n: (prog.serie.dernier === hier() ? prog.serie.n : 0) + 1 };
    enregistrer({ e, serie: s }); setDernierGain(gain); setPhase("fin");
  };
  const retour = () => { setEtape(null); setPhase("chemin"); };

  if (pause) return (
    <div className="ce-pause">
      <Ico n="cloche" t={64} />
      <h2>C'est l'heure de la pause !</h2>
      <p>Va jouer dehors, boire un verre d'eau, ou raconte à quelqu'un ce que tu as appris sur ton île.</p>
      <BarriereParentale><button className="ce-gros" onClick={() => setPause(false)}>Un parent continue</button></BarriereParentale>
    </div>
  );
  if (profils === null) return null;
  if (!joueur) return (
    <div className="ce-accueil">
      <h2>Qui joue ?</h2>
      <div className="ce-themes">
        {profils.map((x) => <button key={x.id} style={{ ["--c" as any]: "#1f6fb2" }} onClick={() => { setJoueur({ id: x.id, nom: x.nom }); try { sessionStorage.setItem("kw-app-profil", x.id); } catch {} }}><span>{x.avatar || "🐢"}</span>{x.nom}</button>)}
        <button style={{ ["--c" as any]: "#7a2e8f" }} onClick={() => setJoueur({ id: "", nom: "" })}><span>⭐</span>Quelqu'un d'autre</button>
      </div>
    </div>
  );

  // ─── Le chemin ───
  if (!etape) return (
    <div className="pc">
      <div className="pc-stats">
        <span title="Jours de suite"><Ico n="feu" t={22} /><b>{serieActive}</b> jour{serieActive > 1 ? "s" : ""}</span>
        <span title="Étoiles"><Ico n="etoile" t={22} /><b>{etoiles}</b> / {total}</span>
        {joueur.nom && <span className="pc-qui">{joueur.nom} <button className="app-lien" onClick={() => { setJoueur(null); try { sessionStorage.removeItem("kw-app-profil"); } catch {} }}>changer</button></span>}
      </div>
      <ol className="pc-chemin">
        {ETAPES.map((e, k) => {
          const gagnees = prog.e[e.id] || 0;
          const ouverte = (ouvert || k === 0) && (k === 0 || (prog.e[ETAPES[k - 1].id] || 0) >= 1);
          const courante = k === premiereOuverte;
          const rond = (
            <>
              {e.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={e.image} alt="" loading="lazy" />
                : <Ico n={e.ico} t={44} />}
              {!ouverte && <span className="pc-cadenas"><Ico n="cadenas" t={22} /></span>}
              {gagnees >= 1 && <span className="pc-coche"><Ico n="coche" t={18} /></span>}
            </>
          );
          return (
            <li key={e.id} className={`pc-etape${courante ? " courante" : ""}${gagnees ? " faite" : ""}`}
                style={{ ["--o" as any]: OFFSETS[k % OFFSETS.length], ["--c" as any]: e.savoir.couleur }}>
              {courante && (
                <div className="pc-mascotte">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/apprendre/mascotte-detouree.webp" alt="" width={72} height={72} />
                  <span>{k === 0 ? "On commence !" : "C'est ici !"}</span>
                </div>
              )}
              {ouverte
                ? <button className="pc-rond" onClick={() => commencer(e)} aria-label={`${e.savoir.titre}${gagnees ? `, ${gagnees} étoile${gagnees > 1 ? "s" : ""}` : ""}`}>{rond}</button>
                : <span className="pc-rond ferme" aria-label={`${e.savoir.titre}, verrouillé`}>{rond}</span>}
              <div className="pc-nom"><b>{e.savoir.titre}</b>
                <span className="pc-etoiles" aria-hidden>{[1, 2, 3].map((n) => <Ico key={n} n="etoile" t={16} className={n <= gagnees ? "" : "vide"} />)}</span>
              </div>
            </li>
          );
        })}
        <li className="pc-fin"><Ico n="trophee" t={56} /><b>{etoiles >= total ? "Tu connais ton île sur le bout des doigts !" : "Au bout du chemin : ton île n'a plus de secret."}</b></li>
      </ol>
      {!ouvert && (
        <section className="panneau panneau-couleur pc-abo">
          <h2>La suite du chemin est dans l'abonnement</h2>
          <p>Les {ETAPES.length - 1} autres étapes, les coloriages, les puzzles et tous les jeux péi s'ouvrent avec l'abonnement Kwélafé, à partir de {PRIX.anParMois} par mois.</p>
          <a className="btn" href={config.abonnementUrl}>Voir l'abonnement</a>
        </section>
      )}
      <div className="pc-liens">
        <Link className="btn secondaire" href="/decouvrir?r=carte"><Ico n="carte" t={18} /> Voir la carte de l'île</Link>
        <Link className="btn secondaire" href="/enfants/apprendre"><Ico n="cartes" t={18} /> Toutes les cartes</Link>
      </div>
    </div>
  );

  const s = etape.savoir;
  const haut = (titre: string, pos?: string) => (
    <div className="doc-haut">
      <button className="col-retour doc-retour" onClick={retour}>← Le chemin</button>
      <span className="doc-nom">{titre}</span>
      {pos && <span className="doc-nom" style={{ marginLeft: "auto" }}>{pos}</span>}
    </div>
  );

  // ─── 1. Les cartes ───
  if (phase === "cartes") {
    const f = s.fiches[i];
    const der = i >= s.fiches.length - 1;
    const nav = (
      <div className="fz-nav">
        <button className="ce-gros secondaire" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Carte précédente">←</button>
        {!der
          ? <button className="ce-gros" onClick={() => setI(i + 1)} aria-label="Carte suivante">→</button>
          : <button className="ce-gros" onClick={() => { setPhase("jeu"); setI(0); }}><Ico n="jouer" t={22} /> Le jeu</button>}
      </div>
    );
    if (f.photo) return (
      <div className="doc-lecture" style={{ ["--c" as any]: s.couleur }}>
        <div className="doc-haut">
          <button className="col-retour doc-retour" onClick={retour}>← Le chemin</button>
          <span className="doc-nom">{s.titre}</span>
          <span className="doc-points" aria-label={`Carte ${i + 1} sur ${s.fiches.length}`}>{s.fiches.map((_, k) => <i key={k} className={k === i ? "on" : k < i ? "vu" : ""} />)}</span>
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
          </div>
        </article>
        {nav}
      </div>
    );
    return (
      <div className="sv-fiche" style={{ ["--c" as any]: s.couleur }}>
        <div className="sv-haut"><button className="col-retour doc-retour" onClick={retour}>← Le chemin</button><span>{s.titre}</span><span>{i + 1} / {s.fiches.length}</span></div>
        <div className="sv-carte"><div className="sv-emoji">{f.emoji}</div><h2>{f.titre}</h2><p>{f.texte}</p></div>
        {nav}
      </div>
    );
  }

  // ─── 2. Le jeu photo, 3. le quiz ───
  if (phase === "jeu" || phase === "quiz") {
    const liste: (Devinette | (Question & { image?: string }))[] = phase === "jeu" ? jeu : s.quiz;
    if (i >= liste.length) return <Fin />;
    return <Question key={`${phase}-${i}`} etape={etape} titre={phase === "jeu" ? "Le jeu" : "Le quiz"} n={i} total={liste.length}
      q={liste[i]} haut={haut} onRate={() => setRates((r) => r + 1)}
      onSuite={() => {
        if (i + 1 >= liste.length) { if (phase === "jeu") { setPhase("quiz"); setI(0); } else finir(); }
        else setI(i + 1);
      }} />;
  }

  // ─── 4. La fin ───
  const suivante = ETAPES[ETAPES.findIndex((e) => e.id === etape.id) + 1];
  return (
    <div className="sv-carte pc-bravo" style={{ ["--c" as any]: s.couleur }}>
      <FinFx />
      <div className="doc-etoiles">{[1, 2, 3].map((n) => <Ico key={n} n="etoile" t={56} className={n <= dernierGain ? "" : "vide"} />)}</div>
      <h2>{dernierGain === 3 ? "Parfait !" : dernierGain === 2 ? "Très bien !" : "Bravo, tu as fini !"}</h2>
      <p>Tu as terminé « {s.titre} ». {dernierGain < 3 ? "Tu peux rejouer pour gagner plus d'étoiles." : "Tu as gagné les trois étoiles."}</p>
      {suivante && <button className="ce-gros" onClick={() => commencer(suivante)}>Étape suivante : {suivante.savoir.titre} ➜</button>}
      <button className="ce-gros secondaire" onClick={retour}>Retour au chemin</button>
      <button className="ce-gros secondaire" onClick={() => commencer(etape)}>Rejouer cette étape</button>
    </div>
  );

  function Fin() { useEffect(() => { /* sécurité : ne devrait pas arriver */ finir(); }, []); return null; }
}

function FinFx() { useEffect(() => { fx("victoire"); }, []); return null; }

function Question({ etape, titre, n, total, q, haut, onSuite, onRate }: {
  etape: Etape; titre: string; n: number; total: number;
  q: Devinette | (Question & { image?: string }); haut: (t: string, pos?: string) => React.ReactNode;
  onSuite: () => void; onRate: () => void;
}) {
  const [rates, setRates] = useState<number[]>([]);
  const [ok, setOk] = useState(false);
  const texte = "question" in q ? q.question : q.q;
  const image = "image" in q ? q.image : undefined;
  const emoji = "emoji" in q ? q.emoji : undefined;
  return (
    <div className="sv-carte pc-question" style={{ ["--c" as any]: etape.savoir.couleur }}>
      {haut(`${titre} · ${etape.savoir.titre}`, `${n + 1} / ${total}`)}
      {image && /* eslint-disable-next-line @next/next/no-img-element */ <img className="pc-photo" src={image} alt="" />}
      {!image && emoji && <div className="sv-emoji">{emoji}</div>}
      <h2>{texte}</h2>
      <div className="ce-choix">
        {q.choix.map((c, k) => (
          <button key={k} className={`ce-rep ${ok && k === q.ok ? "ok" : rates.includes(k) ? "ko" : ""}`} disabled={ok || rates.includes(k)}
            onClick={(e) => {
              if (k === q.ok) { fx("bonne", e.currentTarget); setOk(true); }
              else { fx("presque", e.currentTarget); setRates([...rates, k]); if (!rates.length) onRate(); }
            }}>{c}</button>
        ))}
      </div>
      {!ok && rates.length > 0 && <div className="ce-retour-msg encore"><b>Presque ! Essaie encore.</b></div>}
      {ok && (
        <div className="ce-retour-msg bien">
          <b>{BRAVO[n % BRAVO.length]}</b>
          <button className="ce-gros" onClick={onSuite}>Suivant ➜</button>
        </div>
      )}
    </div>
  );
}
