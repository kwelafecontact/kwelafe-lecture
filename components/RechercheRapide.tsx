"use client";
// Barre de recherche visible en haut de l'accueil et de la page des livres.
// Elle cherche d'un coup dans les titres et les résumés des livres, et dans les grands espaces de l'app.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Ico from "./Ico";

export type LivreRecherche = { slug: string; titre: string; resume?: string | null; univers?: string | null };
export type JeuRecherche = { href: string; titre: string; accroche?: string };

export const ESPACES = [
  { href: "/enfants", nom: "Coin des enfants", sous: "Jeux, coloriages et histoires", mots: "enfants marmay jeux coloriages colorier histoires bebe petits" },
  { href: "/apprendre", nom: "Apprendre le créole", sous: "Leçons ti pa ti pa", mots: "creole kreol apprendre lecons mots phrases vocabulaire traduire" },
  { href: "/jeux", nom: "Jeux péi", sous: "Mini-jeux, quiz et 3D", mots: "jeux jeu pei bichik koup kann jus quiz 2048 memory" },
  { href: "/decouvrir", nom: "Découvrir La Réunion", sous: "Vidéos et documentaires", mots: "decouvrir videos video documentaires volcan cirques cases lontan" },
  { href: "/livres", nom: "Mes lectures", sous: "Reprendre où j'en suis", mots: "mes lectures en cours reprendre favoris finis telecharger hors connexion" },
  { href: "/univers", nom: "Thèmes et âges", sous: "Choisir par thème ou par âge", mots: "themes theme ages age univers categories classer" },
  { href: "/noel", nom: "Kalandriyé Kwélafé", sous: "Le calendrier de décembre", mots: "noel kalandriye calendrier avent decembre cases sirandanes" },
  { href: "/compte", nom: "Mon compte", sous: "Abonnement et factures", mots: "compte abonnement abonne facture resilier annuler essai paiement" },
  { href: "/reglages", nom: "Réglages", sous: "Confort de lecture", mots: "reglages parametres taille texte lecture confort notifications" },
];

const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function RechercheRapide({ livres, jeux = [], autoFocus = false }: { livres: LivreRecherche[]; jeux?: JeuRecherche[]; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const router = useRouter();
  const t = normal(q.trim());

  const resultats = useMemo(() => {
    if (t.length < 2) return { livres: [] as LivreRecherche[], jeux: [] as JeuRecherche[], espaces: [] as typeof ESPACES, total: 0 };
    const trouves = livres.filter((l) => normal(`${l.titre} ${l.resume || ""}`).includes(t));
    // Les titres qui commencent par ce qui est tapé passent devant.
    trouves.sort((a, b) => Number(normal(b.titre).startsWith(t)) - Number(normal(a.titre).startsWith(t)));
    const jx = jeux.filter((j) => normal(`${j.titre} ${j.accroche || ""}`).includes(t));
    const espaces = ESPACES.filter((e) => normal(`${e.nom} ${e.mots}`).includes(t));
    return { livres: trouves, jeux: jx, espaces, total: trouves.length + jx.length + espaces.length };
  }, [t, livres, jeux]);

  function valider(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setOuvert(false);
    router.push(`/recherche?q=${encodeURIComponent(q.trim())}`);
  }

  const montrer = ouvert && t.length >= 2;

  return (
    <form className="rech-rapide" onSubmit={valider} role="search">
      <div className="rr-champ">
        <span className="rr-loupe" aria-hidden="true"><Ico n="loupe" t={20} /></span>
        <input
          type="search"
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOuvert(true); }}
          onFocus={() => setOuvert(true)}
          onBlur={() => setTimeout(() => setOuvert(false), 150)}
          onKeyDown={(e) => { if (e.key === "Escape") setOuvert(false); }}
          placeholder="Chercher un livre, un jeu, un mot"
          aria-label="Chercher un livre, un jeu, un mot"
        />
        {q && <button type="button" className="rr-vider" onClick={() => { setQ(""); setOuvert(false); }} aria-label="Effacer">×</button>}
      </div>

      {montrer && (
        <div className="rr-panneau">
          {resultats.total === 0 ? (
            <p className="rr-rien">Rien trouvé pour « {q.trim()} ». Essayez un mot plus court, par exemple « créole » ou « volcan ».</p>
          ) : (
            <>
              {resultats.livres.slice(0, 6).map((l) => (
                <Link key={l.slug} className="rr-ligne" href={`/livre/${l.slug}`}>
                  <span className="rr-ico" aria-hidden="true"><Ico n="livres" t={17} /></span>
                  <span><b>{l.titre}</b><small>Livre</small></span>
                </Link>
              ))}
              {resultats.jeux.slice(0, 3).map((j) => (
                <Link key={j.href} className="rr-ligne" href={j.href}>
                  <span className="rr-ico" aria-hidden="true"><Ico n="jeux" t={17} /></span>
                  <span><b>{j.titre}</b><small>Jeu</small></span>
                </Link>
              ))}
              {resultats.espaces.slice(0, 3).map((e) => (
                <Link key={e.href} className="rr-ligne" href={e.href}>
                  <span className="rr-ico" aria-hidden="true"><Ico n="grille" t={16} /></span>
                  <span><b>{e.nom}</b><small>{e.sous}</small></span>
                </Link>
              ))}
              {resultats.total > 6 && (
                <Link className="rr-tout" href={`/recherche?q=${encodeURIComponent(q.trim())}`}>
                  Voir les {resultats.total} résultats ›
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </form>
  );
}
