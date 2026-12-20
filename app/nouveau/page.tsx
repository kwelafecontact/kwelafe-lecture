import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { zordiDuJour } from "@/lib/zordi";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS, SCENE_DEFAUT } from "@/lib/v2/scenes";
import { nouveautes } from "@/lib/jeux/espace";
import { sansDoublon } from "@/lib/formats";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene, Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kwélafé" };

const PORTAILS = [
  { href: "/nouveau/lecture", nom: "Lecture", image: "/kwelafe/portes/porte-lire.webp", couleur: COULEURS.vert },
  { href: "/nouveau/jeux", nom: "Jeux", image: "/kwelafe/portes/porte-jouer.webp", couleur: COULEURS.ocre },
  { href: "/nouveau/apprendre", nom: "Apprendre", image: "/kwelafe/portes/porte-apprendre.webp", couleur: COULEURS.prune },
  { href: "/nouveau/enfants", nom: "Enfants", image: "/kwelafe/portes/porte-famille.webp", couleur: COULEURS.vegetal },
];

export default async function AccueilV2() {
  const { livres, progs, favoris, session, acces } = await contexte();
  const neufs = nouveautes(!!session.admin, 3);
  const aLire = sansDoublon(livres, acces).sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 8);
  const commences = progs.length;
  const finis = progs.filter((p) => p.termine).length;
  const zordi = zordiDuJour();
  // Le livre en cours : la dernière progression qui n'est pas finie
  const encours = progs.find((p) => !p.termine);
  const livre = encours ? livres.find((l) => l.id === encours.livre_id) : undefined;

  return (
    <>
      <div className="v2-entete">
        <Link href="/nouveau" className="v2-marque" aria-label="Kwélafé, accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-kw-rond.png" alt="Kwélafé" width={60} height={60} />
        </Link>
        <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
          <Link href="/nouveau/mon-espace" aria-label="Mon espace">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="v2-avatar" src="/pictos/avatars/avatar-paille-en-queue.webp" alt="" width={40} height={40} />
          </Link>
          <Link href="/reglages" className="v2-rond" aria-label="Réglages"><IcoV2 n="reglages" t={17} c="#18432d" /></Link>
        </div>
      </div>

      <div className="v2-bandeau v2-hero v2-hero-accueil" style={{ marginTop: 12 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/visuels/accueil-reunion.webp" alt="" width={820} height={210} loading="eager" fetchPriority="high" decoding="async" style={{ height: 210 }} />
        <div className="v2-hero-texte">
          <span>LA RÉUNION, À PARTAGER</span>
          <h1>Explore La Réunion : lis, joue, découvre.</h1>
          <p>Une seule application pour découvrir nos histoires, nos jeux et notre culture.</p>
          <div className="v2-hero-actions">
            <Link href="/nouveau/lecture" className="v2-hero-bt v2-hero-bt-plein">Lire</Link>
            <Link href="/nouveau/jeux" className="v2-hero-bt">Jouer</Link>
          </div>
        </div>
      </div>

      <section className="v2-section" style={{ marginTop: 0 }}>
        <div className="v2-section-tete">
          <h2>Aujourd&apos;hui sur Kwélafé</h2><i />
        </div>
      </section>

      <Bande href="/gratuit" nom={zordi.titre} sous={zordi.eyebrow}
        image="/kwelafe/bandeaux/bandeau-decouvrir.webp" couleur={COULEURS.brun} chargement="eager" />

      <div className="v2-scenes v2-anime" style={{ gap: 13 }}>
        {PORTAILS.map((p) => (
          <Scene key={p.href} href={p.href} nom={p.nom} image={p.image} couleur={p.couleur} picto haute chargement="eager" />
        ))}
      </div>

      {livre && (
        <div className="v2-reprise" style={{ marginTop: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlCouverture(livre.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={104} height={82}
            style={{ objectFit: "cover" }} />
          <div className="v2-reprise-corps">
            <div style={{ display: "flex", gap: 9 }}>
              <div><h2 style={{ fontSize: 18 }}>Reprendre ma lecture</h2><small>{titreLivreAffiche(livre)}</small></div>
            </div>
            <div className="v2-jauge"><i><b style={{ width: `${Math.max(2, Math.min(100, encours!.pourcentage))}%` }} /></i><span>{Math.round(encours!.pourcentage)} %</span></div>
            <Link href={`/lire/${livre.slug}`} className="v2-bouton" style={{ marginTop: 10 }}>
              Lire<IcoV2 n="fleche" t={13} c="#fff" />
            </Link>
          </div>
        </div>
      )}

      {neufs.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Nouveau dans les jeux</h2><i /><Link href="/nouveau/jeux" className="v2-voir-tout">Tous les jeux</Link></div>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {neufs.map((j) => (
              <Scene key={j.ref} href={`/nouveau/jeu/${j.troisD ? "3d-" : ""}${j.id}`} nom={j.titre}
                image={j.image || SCENE_DEFAUT.image} couleur={COULEURS.ocre} />
            ))}
          </div>
        </section>
      )}

      {aLire.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>À lire en ce moment</h2><i /><Link href="/nouveau/lecture" className="v2-voir-tout">Toute la lecture</Link></div>
          <div className="v2-rangee-couv">
            {aLire.map((l) => (
              <Link key={l.id} href={`/nouveau/livre/${l.slug}`} aria-label={titreLivreAffiche(l)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={120} height={168} loading="lazy" />
                <span>{titreLivreAffiche(l)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Link href="/nouveau/mon-espace" className="v2-mon-espace" aria-label="Mon espace : ma progression et mes favoris">
        <div className="v2-mon-espace-tete"><b>Mon espace</b><span>Ma progression et mes favoris <IcoV2 n="fleche" t={13} c="#18432d" /></span></div>
        <div className="v2-stats">
          <div><strong>{commences}</strong><small>{commences > 1 ? "livres commencés" : "livre commencé"}</small></div>
          <div><strong>{finis}</strong><small>{finis > 1 ? "livres finis" : "livre fini"}</small></div>
          <div><strong>{favoris.size}</strong><small>{favoris.size > 1 ? "favoris" : "favori"}</small></div>
        </div>
      </Link>

      <footer className="v2-pied">
        <div className="v2-lisere-pied" aria-hidden="true"><i /><i /><i /><i /></div>
        <p className="v2-devise">Préserver aujourd&apos;hui ce que nous voulons transmettre demain.</p>
        <nav aria-label="Informations">
          <Link href="/cgu">Conditions</Link>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
          <a href="https://kwelafeproduction.com">kwelafeproduction.com</a>
        </nav>
      </footer>
      <BarreBasse ici="/nouveau" />
    </>
  );
}
