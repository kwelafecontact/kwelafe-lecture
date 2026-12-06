import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { sansDoublon } from "@/lib/formats";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import { Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lecture · Kwélafé" };

/** Les rayons éditoriaux : un nom sur sa vague, puis les couvertures. */
const RAYONS: { nom: string; univers: string[]; couleur: string; href: string }[] = [
  { nom: "Histoires de La Réunion", univers: ["patrimoine", "horreur"], couleur: COULEURS.ocre, href: "/univers/patrimoine" },
  { nom: "Créole et langue", univers: ["creole"], couleur: COULEURS.prune, href: "/univers/creole" },
  { nom: "Nature et saveurs", univers: ["biodiversite", "cuisine"], couleur: COULEURS.vert, href: "/univers/biodiversite" },
  { nom: "Pour les enfants", univers: ["jeunesse"], couleur: COULEURS.vegetal, href: "/age" },
];

export default async function PortailLecture() {
  const { livres, acces, progs } = await contexte();
  const visibles = sansDoublon(livres, acces);
  const encours = progs.find((p) => !p.termine);
  const livre = encours ? visibles.find((l) => l.id === encours.livre_id) : undefined;
  const recents = [...visibles].sort((a, b) => b.cree_le.localeCompare(a.cree_le));

  const Rayon = ({ nom, univers, couleur, href }: (typeof RAYONS)[number]) => {
    const liste = visibles.filter((l) => l.univers && univers.includes(l.univers)).slice(0, 5);
    if (!liste.length) return null;
    return (
      <Link href={href} className="v2-rayon" aria-label={nom}>
        <span className="v2-rayon-nom" style={{ ["--c" as never]: couleur }}>
          <b>{nom}</b>
        </span>
        <span className="v2-rayon-livres">
          {liste.map((l) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={l.id} src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={110} height={96} loading="lazy" />
          ))}
        </span>
        <span className="v2-rayon-fleche" aria-hidden="true"><IcoV2 n="fleche" t={13} c="#18432d" /></span>
      </Link>
    );
  };

  return (
    <>
      <Entete titre="Lecture" />

      <div className="v2-bandeau v2-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kwelafe/bandeaux/bandeau-enfants.webp" alt="" width={820} height={132} />
        <div className="v2-hero-texte"><span>NOTRE BIBLIOTHÈQUE</span><strong>Des histoires péi à emporter partout.</strong></div>
      </div>

      {livre && encours && (
        <div className="v2-reprise">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlCouverture(livre.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={104} height={82} />
          <div className="v2-reprise-corps">
            <div style={{ display: "flex", gap: 9 }}>
              <div><h2 style={{ fontSize: 18 }}>Reprendre ma lecture</h2><small>{titreLivreAffiche(livre)}</small></div>
            </div>
            <div className="v2-jauge"><i><b style={{ width: `${Math.max(2, Math.min(100, encours.pourcentage))}%` }} /></i><span>{Math.round(encours.pourcentage)} %</span></div>
            <Link href={`/lire/${livre.slug}`} className="v2-bouton" style={{ marginTop: 10 }}>Lire<IcoV2 n="fleche" t={13} c="#fff" /></Link>
          </div>
        </div>
      )}

      {recents.length > 0 && (
        <Link href={`/nouveau/livre/${recents[0].slug}`} className="v2-bande haute" style={{ ["--c" as never]: COULEURS.vert, marginTop: 14 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlCouverture(recents[0].couverture) || "/kwelafe/bandeaux/bandeau-enfants.webp"} alt=""
            width={820} height={96} style={{ objectPosition: "50% 30%" }} />
          <span className="v2-nom"><b>Le dernier arrivé</b><small>{titreLivreAffiche(recents[0])}</small></span>
          <span className="v2-fleche" aria-hidden="true"><IcoV2 n="fleche" t={13} c="#18432d" /></span>
        </Link>
      )}

      <section className="v2-section">
        <div className="v2-section-tete"><h2>Les rayons</h2><i /></div>
      </section>
      <div className="v2-anime">
        {RAYONS.map((r) => <Rayon key={r.nom} {...r} />)}
      </div>

      <Bande href="/gratuit" nom="Extraits offerts" sous="Les premières pages de neuf livres, sans compte"
        image="/kwelafe/bandeaux/bandeau-decouvrir.webp" couleur={COULEURS.brun} />
      <Bande href="/mes-livres-hors-ligne" nom="Mes lectures" sous="Ce que j'ai commencé, fini, gardé"
        image="/kwelafe/portes/porte-lire.webp" couleur={COULEURS.indigo} picto />

      <BarreBasse ici="/nouveau/lecture" />
    </>
  );
}
