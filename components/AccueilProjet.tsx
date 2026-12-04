"use client";
// Fenêtre d'accueil : le projet Kwélafé, dédié à La Réunion et à sa culture.
// S'affiche une seule fois par appareil, sur les pages d'accueil (jamais dans un jeu ni dans le lecteur).
// Pour la revoir : ajouter ?accueil=1 à l'adresse.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const CLE_ANCIENNE = "kw-accueil-projet-v1";
const CLE_STUDIO = "kw-accueil-soutien-v2"; // Studio : nouvelle fenêtre (jeux gratuits + soutien), revue même par ceux qui avaient vu la première
const PAGES = ["/", "/studio", "/bienvenue"];

export type Palier = { prix: string; titre: string; url: string };

export default function AccueilProjet({ studio, paliers = [] }: { studio: boolean; paliers?: Palier[] }) {
  const CLE = studio ? CLE_STUDIO : CLE_ANCIENNE;
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!PAGES.includes(chemin)) { setOuvert(false); return; }
    try {
      const force = new URLSearchParams(window.location.search).get("accueil") === "1";
      if (force || !localStorage.getItem(CLE)) setOuvert(true);
    } catch { setOuvert(true); }
  }, [chemin, CLE]);

  useEffect(() => {
    if (!ouvert) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // preventScroll : sans lui, donner le focus au bouton fait défiler la carte jusqu'en bas
    // et la personne arrive au milieu du texte au lieu du début.
    bouton.current?.focus({ preventScroll: true });
    const touche = (e: KeyboardEvent) => { if (e.key === "Escape") fermer(); };
    window.addEventListener("keydown", touche);
    return () => { document.body.style.overflow = avant; window.removeEventListener("keydown", touche); };
  }, [ouvert]);

  const fermer = () => {
    try { localStorage.setItem(CLE, "1"); } catch {}
    setOuvert(false);
  };

  if (!ouvert) return null;
  return (
    <div className="accueil-projet" role="dialog" aria-modal="true" aria-labelledby="accueil-projet-titre" onClick={fermer}>
      <div className="accueil-projet-carte" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="accueil-projet-drapeau" src="/drapeau-reunion.webp" alt="Le drapeau de La Réunion" width={900} height={578} />
        <h2 id="accueil-projet-titre">Un projet né à La Réunion, pour La Réunion</h2>
        <p className="accueil-projet-intro">
          Chaque île a ses histoires. La nôtre a les contes que les gramoun racontaient sous la varangue, des mots de créole qu'on n'entend plus assez, des fruits, des fleurs et des oiseaux qu'on ne trouve nulle part ailleurs.
        </p>
        <p>
          Kwélafé est né d'une envie simple : que nos enfants et nos petits-enfants puissent {studio ? "jouer" : "lire, jouer et apprendre"} dans leur langue, avec leurs images, leur île.
        </p>
        <ul>
          <li><b>Nout' kiltir.</b> Du volcan au lagon, des cirques aux marchés, tout parle de La Réunion.</li>
          <li><b>Le créole à l'honneur.</b> Il est écrit avec soin, comme le recommande l'Académie de La Réunion.</li>
          <li><b>Une façon de transmettre.</b> On {studio ? "joue" : "lit et on joue"} en famille, et les petits apprennent sans s'en rendre compte.</li>
          {!studio && <li><b>Un abonnement qui soutient le projet.</b> Chaque abonné nous aide à créer de nouveaux livres et de nouveaux jeux et à faire vivre la culture réunionnaise, en toute indépendance.</li>}
</ul>
        {studio && (
          <div className="accueil-soutien">
            <h3>Les jeux sont gratuits. Soutiens le projet !</h3>
            <p>Nous sommes une petite équipe réunionnaise indépendante. Ton abonnement nous aide à terminer les jeux en préparation, à en créer de nouveaux et à améliorer ceux qui existent. Choisis le montant qui te convient, par mois, et arrête quand tu veux.</p>
            <div className="accueil-paliers">
              {paliers.map((p) => (
                <a key={p.prix} className="accueil-palier" href={p.url}>
                  <b>{p.prix} €</b>
                  <span>{p.titre}</span>
                </a>
              ))}
            </div>
          </div>
        )}
        <p className="accueil-projet-signature">Préserver aujourd'hui ce que nous voulons transmettre demain.</p>
        <button ref={bouton} type="button" className="accueil-projet-bouton" onClick={fermer}>
          {studio ? "Jouer gratuitement" : "Entrer"}
        </button>
        {studio && <p className="accueil-plus-tard">Tu pourras nous soutenir quand tu veux, depuis l&apos;accueil.</p>}
      </div>
    </div>
  );
}
