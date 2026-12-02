"use client";
// La présentation du projet, montrée une seule fois par appareil à l'ouverture de l'app.
// On explique d'abord pourquoi Kwélafé existe, ensuite ce que la maison promet. Jamais
// deux fois : personne n'aime qu'on lui barre la route. On peut la revoir avec ?presentation=1.
import { useEffect, useState } from "react";
import Link from "next/link";
import Ico from "./Ico";

const CLE = "kw-presentation-vue";

export default function Presentation() {
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    let forcee = false;
    try { forcee = new URLSearchParams(window.location.search).get("presentation") === "1"; } catch {}
    if (forcee) { setOuvert(true); return; }
    try { if (!localStorage.getItem(CLE)) setOuvert(true); } catch {}
  }, []);

  function fermer() {
    try { localStorage.setItem(CLE, new Date().toISOString().slice(0, 10)); } catch {}
    setOuvert(false);
  }

  if (!ouvert) return null;

  return (
    <div className="pres-voile" role="dialog" aria-modal="true" aria-label="Bienvenue chez Kwélafé" onClick={fermer}>
      <div className="pres-panneau" onClick={(e) => e.stopPropagation()}>
        <div className="pres-liseré" aria-hidden />

        <div className="pres-corps">
          <div className="pres-haut">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-kw-rond.webp" alt="" width={56} height={56} />
            <div>
              <div className="eyebrow">Une maison d'édition réunionnaise</div>
              <h2>Bonjour, et bienvenue.</h2>
            </div>
          </div>

          <p>
            Il y a des mots que nos gramoun disaient tous les jours et que nos enfants n'entendent
            plus. Des objets de la kaz, des devinettes du soir, des façons de nommer les plantes et
            le temps qu'il fait. Rien ne s'efface d'un coup. Ça s'en va doucement, une génération
            après l'autre, sans que personne ne s'en aperçoive.
          </p>

          <p>
            Kwélafé est né de là. Tout ce que vous trouverez ici parle d'une seule chose : La
            Réunion. Sa langue, ses kaz, ses plantes, ses croyances, ses saveurs, ses histoires.
            Les livres, les mots du jour, les sirandanes et les jeux viennent tous du même endroit.
          </p>

          <p className="pres-fort">
            Le créole réunionnais est la langue régionale la plus parlée de France.
            Elle mérite une bibliothèque à elle.
          </p>

          <ul className="pres-promesses">
            <li><Ico n="coche" t={18} /> <span>Tout est écrit ici, à La Réunion.</span></li>
            <li><Ico n="coche" t={18} /> <span>Rien n'est inventé : les mots, les devinettes et les proverbes sortent de nos livres.</span></li>
            <li><Ico n="coche" t={18} /> <span>Pas de publicité, et rien qui soit choisi par une machine.</span></li>
            <li><Ico n="coche" t={18} /> <span>Une part est offerte chaque jour, sans compte et sans carte bancaire.</span></li>
          </ul>

          <p className="pres-fin">
            L'abonnement, lui, fait vivre la maison et permet de publier le livre suivant.
            C'est aussi simple que ça.
          </p>

          <div className="pres-boutons">
            <button type="button" className="btn" onClick={fermer}>Entrer dans la bibliothèque</button>
            <Link className="btn secondaire" href="/gratuit" onClick={fermer}>Voir ce qui est offert</Link>
          </div>

          <p className="pres-devise">« Préserver aujourd'hui ce que nous voulons transmettre demain. »</p>
        </div>
      </div>
    </div>
  );
}
