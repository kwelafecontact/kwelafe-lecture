import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { formatDe, groupes, sansDoublon } from "@/lib/formats";
import { extraitLivre } from "@/lib/decouverte";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS } from "@/lib/v2/scenes";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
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
  const extraits = recents.filter((l) => extraitLivre(l.slug) > 0);
  const offert = extraits[0];
  const interactifs = sansDoublon(livres.filter((l) => formatDe(l) === "interactif"), acces)
    .sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 4);
  const groupeLivre = groupes(livres);
  const dejaPresentes = new Set([offert, ...interactifs].filter((l) => l !== undefined).map((l) => groupeLivre.get(l.id)));
  const nouveautes = recents.filter((l) => !dejaPresentes.has(groupeLivre.get(l.id))).slice(0, 4);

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
      <HeroSection photo="/kwelafe/lieux-photos/salazie.webp" ton="brume" surtitre="LA BIBLIOTHÈQUE PÉI"
        titre="Des histoires qui sentent l'île" sous="Dans la brume de Salazie, un livre t'attend." retour="/nouveau" />
      <main className="v2-lecture">
        <nav className="lire-puces" aria-label="Aller à">
          <a href="#v2-lire-offert" style={{ ["--c" as never]: "#d9921b" }}>Offert</a>
          <a href="#v2-livres-interactifs" style={{ ["--c" as never]: "#1f8a5b" }}>Interactifs</a>
          <a href="#v2-livres-recents" style={{ ["--c" as never]: "#b84a36" }}>Nouveautés</a>
          <a href="#v2-rayons" style={{ ["--c" as never]: "#365a9a" }}>Par envie</a>
        </nav>

        <section className="v2-lecture-decouverte" aria-labelledby="v2-lire-offert">
          <div className="v2-lecture-decouverte-texte">
            <span className="v2-lecture-eyebrow">Pour commencer · offert</span>
            <h2 id="v2-lire-offert">{offert ? titreLivreAffiche(offert) : "Entrez dans nos histoires péi"}</h2>
            <p>{offert
              ? `Lisez les ${extraitLivre(offert.slug)} premières pages, sans abonnement.`
              : "Découvrez nos livres et leurs premières pages offertes."}</p>
            <Link href={offert ? `/lire/${offert.slug}` : "/gratuit"} className="v2-lecture-action">
              {offert ? "Lire l’extrait" : "Découvrir les extraits"}<IcoV2 n="fleche" t={16} c="currentColor" />
            </Link>
            {offert && <Link href="/gratuit" className="v2-lecture-lien">Voir tous les extraits</Link>}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="v2-lecture-decouverte-image"
            src={offert ? (urlCouverture(offert.couverture) || "/kwelafe/portes/porte-lire.webp") : "/kwelafe/portes/porte-lire.webp"}
            alt={offert ? `Couverture : ${titreLivreAffiche(offert)}` : "Illustration d’un livre ouvert"}
            width={220} height={300} loading="eager" />
        </section>

      {livre && encours && (
        <section className="v2-lecture-reprise" aria-label="Reprendre ma lecture">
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
        </section>
      )}

      {interactifs.length > 0 && (
        <section className="v2-lecture-interactifs" aria-labelledby="v2-livres-interactifs">
          <div className="v2-lecture-section-tete">
            <div>
              <span className="v2-lecture-interactifs-sur">À explorer</span>
              <h2 id="v2-livres-interactifs">Livres interactifs</h2>
            </div>
            <Link href="/catalogue?vue=recherche&format=interactif">Voir tous les livres <span aria-hidden="true">→</span></Link>
          </div>
          <p>Des histoires à lire, écouter et parcourir à votre rythme.</p>
          <div className="v2-lecture-livres">
            {interactifs.map((l) => (
              <Link key={l.id} href={`/nouveau/livre/${l.slug}`} className="v2-lecture-livre">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={150} height={210} loading="lazy" />
                <strong>{titreLivreAffiche(l)}</strong>
                <small>Explorer le livre interactif</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      {nouveautes.length > 0 && (
        <section className="v2-lecture-nouveautes" aria-labelledby="v2-livres-recents">
          <div className="v2-lecture-section-tete">
            <h2 id="v2-livres-recents">À découvrir</h2>
            <Link href="/catalogue">Tous les livres <span aria-hidden="true">→</span></Link>
          </div>
          <div className="v2-lecture-livres">
            {nouveautes.map((l) => (
              <Link key={l.id} href={`/nouveau/livre/${l.slug}`} className="v2-lecture-livre">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={150} height={210} loading="lazy" />
                <strong>{titreLivreAffiche(l)}</strong>
                <small>{extraitLivre(l.slug) > 0 ? `${extraitLivre(l.slug)} pages offertes` : "Découvrir le livre"}</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      {recents.length > 0 && <section className="v2-lecture-rayons" aria-labelledby="v2-rayons">
        <h2 id="v2-rayons">Explorer par envie</h2>
        <div className="v2-anime">{RAYONS.map((r) => <Rayon key={r.nom} {...r} />)}</div>
      </section>}

      <nav className="v2-lecture-liens" aria-label="Accès rapides Lecture">
        <Link href="/gratuit">Tous les contenus offerts <span aria-hidden="true">→</span></Link>
        <Link href="/mes-livres-hors-ligne">Mes lectures <span aria-hidden="true">→</span></Link>
      </nav>
      </main>

      <BarreBasse ici="/nouveau/lecture" />
    </>
  );
}
