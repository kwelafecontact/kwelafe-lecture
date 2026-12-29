"use client";
// L'habillage commun de Kwélafé Studio : en-tête avec Retour, barre du bas. Jaune, bleu nuit et blanc partout.
// Dans un jeu en plein écran : seulement le bouton « ‹ Jeux », qui ramène à l'accueil de Studio.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { enPleinJeu, ongletStudio, retourStudio } from "@/lib/studio-nav";

const D = {
  jouer: "M7 4.5v15l12-7.5z",
  reglages: "M4 7h9M19 7h1M4 17h1M11 17h9",
  espace: "M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-7 8a7 7 0 0 1 14 0",
};
const Ico = ({ d, cercles }: { d: string; cercles?: boolean }) => (
  <svg className="sv3-ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />{cercles && <><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></>}
  </svg>
);

function RetourJeu({ chemin }: { chemin: string }) {
  // Si le jeu montre déjà son propre bouton de retour, on n'en ajoute pas un second par-dessus.
  const [propre, setPropre] = useState(false);
  useEffect(() => {
    setPropre(false);
    const re = /^[\s‹←<«]*(jeux|retour|retour aux jeux|menu|quitter|accueil)\s*$/i;
    const t = setInterval(() => {
      try {
        const d = document.querySelector("iframe")?.contentDocument ?? document;
        setPropre(Array.from(d.querySelectorAll("button,a,[role=button]")).some((e) => {
          if (e.classList.contains("retour-jeu")) return false;
          const r = e.getBoundingClientRect();
          if (!(r.width > 0 && r.left < 160 && r.top < 120 && re.test((e.textContent || "").trim() || e.getAttribute("aria-label") || ""))) return false;
          // Un bouton recouvert par le menu d'ouverture du jeu ne compte pas : on ne peut pas le toucher.
          if (d === document) return true;
          const dessus = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!dessus && e.contains(dessus);
        }));
      } catch { /* cadre pas prêt */ }
    }, 1000);
    return () => clearInterval(t);
  }, [chemin]);
  return propre ? null : <Link href="/studio" className="retour-jeu" aria-label="Retour à l'accueil de Studio">‹ Jeux</Link>;
}

export default function HabillageStudio() {
  const chemin = usePathname();
  if (enPleinJeu(chemin)) return <RetourJeu chemin={chemin} />;
  if (/^\/(bienvenue|auth)/.test(chemin)) return null;
  const onglet = ongletStudio(chemin);
  const onglets = [
    { id: "jouer", href: "/studio", nom: "Jouer", ico: <Ico d={D.jouer} /> },
    { id: "espace", href: "/studio/profil", nom: "Mon espace", ico: <Ico d={D.espace} /> },
    { id: "reglages", href: "/studio/reglages", nom: "Réglages", ico: <Ico d={D.reglages} cercles /> },
  ];
  return (
    <>
      {chemin !== "/studio" && (
        <header className="sv3-haut">
          <Link href={retourStudio(chemin)} className="sv3-retour"><Ico d="M15 5l-7 7 7 7" />Retour</Link>
          <Link href="/studio" className="sv3-marque" aria-label="Kwélafé Studio, accueil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/studio/v3/logo.webp" alt="" /><b>Kwélafé Studio</b>
          </Link>
        </header>
      )}
      <nav className="sv3-nav" aria-label="Principal">
        {onglets.map((o) => <Link key={o.id} href={o.href} aria-current={o.id === onglet ? "page" : undefined}>{o.ico}{o.nom}</Link>)}
      </nav>
    </>
  );
}
