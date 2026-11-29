import Link from "next/link";
import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Carrousel from "@/components/Carrousel";
import { Couverture } from "@/components/CarteLivre";
import { contexte } from "@/lib/contexte";
import { config } from "@/lib/config";
import { PRIX } from "@/lib/decouverte";
import { accesEnfants } from "@/lib/acces-enfants";
import { sansDoublon } from "@/lib/formats";
import { publicsDe } from "@/lib/organisation";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";
import Ico from "@/components/Ico";

const ICO_ECOLE: Record<string, string> = {
  "mots-creoles": "bulles", paires: "cartes", sirandanes: "question", "qui-mange-qui": "gecko",
  chaine: "chaine", "vrai-faux": "coche", plantes: "feuille", volcan: "volcan", tisanerie: "kaz",
};

// Les neuf portes du Coin des enfants, avec leur illustration.
const PORTES = [
  { href: "#lire", c: "#f2b705", img: "/kwelafe/portes/porte-lire.webp", nom: "Lire" },
  { href: "/enfants/zistoir", c: "#7a2e8f", img: "/kwelafe/portes/porte-zistoir.webp", nom: "Zistoir" },
  { href: "#jouer", c: "#2e9d4f", img: "/kwelafe/portes/porte-jouer.webp", nom: "Jouer" },
  { href: "/jeux/famille", c: "#d6332a", img: "/kwelafe/portes/porte-famille.webp", nom: "En famille" },
  { href: "/enfants/creole", c: "#1f6fb2", img: "/kwelafe/portes/porte-creole.webp", nom: "Créole" },
  { href: "/enfants/mon-ile", c: "#1f8a7a", img: "/kwelafe/portes/porte-apprendre.webp", nom: "Apprendre", libre: true },
  { href: "/enfants/coloriage", c: "#f08a24", img: "/kwelafe/portes/porte-colorier.webp", nom: "Colorier" },
  { href: "/enfants/puzzle", c: "#9d4edd", img: "/kwelafe/portes/porte-puzzle.webp", nom: "Puzzle" },
  { href: "/decouvrir?enfants=1", c: "#0f7c99", img: "/kwelafe/portes/porte-videos.webp", nom: "Vidéos" },
] as const;

export const dynamic = "force-dynamic";
export const metadata = { title: "Coin des enfants · Kwélafé" };

export default async function CoinEnfants() {
  const { session, livres, acces, abonne } = await contexte();
  const ouvert = accesEnfants(session, abonne);
  const pourEnfants = sansDoublon(livres, acces).filter((l) => l.univers !== "horreur" && publicsDe(l).some((p) => p === "tout-petits" || p === "enfants"));
  const petits = pourEnfants.filter((l) => publicsDe(l).includes("tout-petits"));
  const grands = pourEnfants.filter((l) => !publicsDe(l).includes("tout-petits"));
  const Rayon = ({ ico, titre, liste }: { ico: string; titre: string; liste: typeof pourEnfants }) => liste.length ? (
    <section className="section">
      <h2 className="enf-titre"><Ico n={ico} t={24} />{titre}</h2>
      <Carrousel libelle={titre}>
        {liste.map((l) => <Link key={l.id} href={`/livre/${l.slug}`} className="car-livre"><Couverture livre={l} verrouille={!acces.get(l.id)} /><span>{l.titre}</span></Link>)}
      </Carrousel>
    </section>
  ) : null;

  return (
    <>
      <main className="page page-enfants">
        <header className="hero-enfants">
          <div className="eyebrow">Coin des enfants</div>
          <h1>Grandir avec son île.</h1>
          <p>Des activités simples, joyeuses et éducatives pour apprendre et transmettre en famille.</p>
        </header>

        <nav className="enf-portes">
          {PORTES.map((p) => {
            const libre = ouvert || p.href.startsWith("#") || !!(p as { libre?: boolean }).libre;
            const dedans = (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt="" width={72} height={72} />
                {p.nom}
                {!libre && <span className="porte-cadenas" aria-hidden><Ico n="cadenas" t={14} /></span>}
                {!ouvert && (p as { libre?: boolean }).libre && <span className="porte-offert">Gratuit</span>}
              </>
            );
            return libre
              ? <Link key={p.href} href={p.href} style={{ ["--c" as any]: p.c }}>{dedans}</Link>
              : <span key={p.href} className="porte-fermee" style={{ ["--c" as any]: p.c }}>{dedans}</span>;
          })}
        </nav>

        {!ouvert && (
          <section className="panneau panneau-couleur enf-abo">
            <h2>Essayez gratuitement</h2>
            <p style={{ margin: "8px 0 16px" }}>La porte « Apprendre » est ouverte à tout le monde : votre enfant commence « Mon île, pas à pas » tout de suite, sans rien payer. Les coloriages, les puzzles, la fabrique à zistoir et les autres jeux s'ouvrent avec l'abonnement, à partir de {PRIX.anParMois} par mois.</p>
            <div className="enf-abo-boutons">
              <Link className="btn" href="/enfants/mon-ile">Commencer gratuitement</Link>
              <a className="btn secondaire" href={config.abonnementUrl}>Voir l'abonnement</a>
            </div>
          </section>
        )}

        <div id="lire" />
        <Rayon ico="bebe" titre="Pour les tout-petits" liste={petits} />
        <Rayon ico="enfant" titre="Pour les 6-11 ans" liste={grands} />

        <section className="section enf-apprendre" id="jouer">
          <div className="eyebrow">Apprendre autrement</div>
          <h2>La curiosité commence ici.</h2>
          <p>Des fiches, des jeux et des découvertes adaptés aux enfants.</p>
          <div className="enf-jeux">
            {JEUX_ECOLE.map((j) => (
              ouvert ? (
                <Link key={j.id} href={`/ecole/jeux/${j.id}`} style={{ ["--c" as any]: j.couleur }}>
                  <Ico n={ICO_ECOLE[j.id] || "jeux"} t={40} className="ej-ico" /><b>{j.titre}</b><small>{j.desc}</small>
                </Link>
              ) : (
                <span key={j.id} className="porte-fermee" style={{ ["--c" as any]: j.couleur }}>
                  <Ico n={ICO_ECOLE[j.id] || "jeux"} t={40} className="ej-ico" /><b>{j.titre}</b><small>{j.desc}</small>
                  <span className="porte-cadenas" aria-hidden><Ico n="cadenas" t={14} /></span>
                </span>
              )
            ))}
          </div>
        </section>
        <div style={{ textAlign: "center" }}><Link className="lien-parents" href="/parents"><Ico n="parents" t={18} />Espace parents</Link></div>
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
