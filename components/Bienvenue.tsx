"use client";
import { useEffect, useState } from "react";
import Icone from "./Icones";
import Ico from "./Ico";

// Premier lancement : trois écrans de bienvenue, puis une invitation discrète à installer l'app.
// Refaits le 2/12/2026 pour dire d'abord POURQUOI Kwélafé existe, et seulement ensuite ce que
// l'app contient. On peut les revoir à tout moment avec /?presentation=1.
const ECRANS: { img: string; sur: string; titre: string; texte: string; points?: string[]; devise?: boolean }[] = [
  {
    img: "/visuels/jeux-famille.webp?v=4",
    sur: "Pourquoi Kwélafé existe",
    titre: "Les mots s'en vont sans bruit",
    texte: "Il y a des mots que nos gramoun disaient tous les jours et que nos enfants n'entendent plus. Des objets de la kaz, des devinettes du soir, des façons de nommer les plantes et le temps qu'il fait. Rien ne s'efface d'un coup : ça part doucement, une génération après l'autre.",
  },
  {
    img: "/visuels/accueil-reunion.webp",
    sur: "Une maison d'édition réunionnaise",
    titre: "Toute La Réunion dans une bibliothèque",
    texte: "Le créole réunionnais est la langue régionale la plus parlée de France. Elle mérite une bibliothèque à elle. Ici, les livres, les mots du jour, les sirandanes et les jeux viennent tous du même endroit : notre île.",
    points: [
      "Tout est écrit ici, à La Réunion.",
      "Rien n'est inventé : les mots et les devinettes sortent de nos livres.",
      "Pas de publicité, et rien qui soit choisi par une machine.",
    ],
  },
  {
    img: "/visuels/coin-enfants.webp?v=2",
    sur: "Pour les enfants, et pour vous",
    titre: "Transmettre en s'amusant",
    texte: "Un Coin des enfants avec des histoires, des coloriages et le créole en jeu. Une part est offerte chaque jour, sans compte et sans carte bancaire. L'abonnement, lui, fait vivre la maison et permet de publier le livre suivant.",
    devise: true,
  },
];

type Evt = Event & { prompt: () => Promise<void> };

export default function Bienvenue() {
  const [etape, setEtape] = useState(-1);
  const [installer, setInstaller] = useState(false);
  const [evt, setEvt] = useState<Evt | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    try {
      const revoir = new URLSearchParams(window.location.search).get("presentation") === "1";
      const vu = revoir ? null : localStorage.getItem("kw-bienvenue");
      const visites = Number(localStorage.getItem("kw-visites") || 0) + 1;
      localStorage.setItem("kw-visites", String(visites));
      if (!vu) setEtape(0);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
      const refuse = localStorage.getItem("kw-installer-non");
      if (vu && !standalone && !refuse && visites >= 2) setInstaller(true);
    } catch {}
    const ua = navigator.userAgent;
    setIos(/iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const f = (e: Event) => { e.preventDefault(); setEvt(e as Evt); };
    window.addEventListener("beforeinstallprompt", f);
    return () => window.removeEventListener("beforeinstallprompt", f);
  }, []);

  function finir() { try { localStorage.setItem("kw-bienvenue", "1"); } catch {} setEtape(-1); }

  if (etape >= 0) {
    const e = ECRANS[etape];
    const der = etape === ECRANS.length - 1;
    return (
      <div className="bienvenue-fond" role="dialog" aria-modal="true" aria-label="Bienvenue dans Kwélafé Lecture">
        <div className="bienvenue-carte">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={e.img} alt="" />
          <div className="eyebrow">{e.sur}</div>
          <h2>{e.titre}</h2>
          <p>{e.texte}</p>
          {e.points && (
            <ul className="bienvenue-promesses">
              {e.points.map((x) => <li key={x}><Ico n="coche" t={17} /> <span>{x}</span></li>)}
            </ul>
          )}
          {e.devise && <p className="bienvenue-devise">« Préserver aujourd'hui ce que nous voulons transmettre demain. »</p>}
          <div className="bienvenue-points">{ECRANS.map((_, k) => <i key={k} className={k === etape ? "on" : ""} />)}</div>
          <div className="bienvenue-actions">
            <button className="app-lien" onClick={finir}>Passer</button>
            <button className="btn" onClick={() => (der ? finir() : setEtape(etape + 1))}>{der ? "C'est parti" : "Suivant"} <Icone nom="flecheD" taille={18} /></button>
          </div>
        </div>
      </div>
    );
  }

  if (installer) {
    return (
      <div className="bandeau-installer" role="status">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icone-192.png?v=2" alt="" />
        <div><b>Installer Kwélafé sur votre écran d'accueil</b>{ios ? <>Dans Safari : bouton Partager <Icone nom="partager" taille={14} /> puis « Sur l'écran d'accueil ».</> : "Ouverture en plein écran, comme une vraie application."}</div>
        {evt && <button className="btn" onClick={async () => { await evt.prompt(); setInstaller(false); }}>Installer</button>}
        <button className="fermer" aria-label="Plus tard" onClick={() => { try { localStorage.setItem("kw-installer-non", "1"); } catch {} setInstaller(false); }}><Icone nom="fermer" taille={18} /></button>
      </div>
    );
  }
  return null;
}
