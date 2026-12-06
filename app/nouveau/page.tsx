import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { zordiDuJour } from "@/lib/zordi";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS } from "@/lib/v2/scenes";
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
  const { livres, progs } = await contexte();
  const zordi = zordiDuJour();
  // Le livre en cours : la dernière progression qui n'est pas finie
  const encours = progs.find((p) => !p.termine);
  const livre = encours ? livres.find((l) => l.id === encours.livre_id) : undefined;

  return (
    <>
      <div className="v2-entete">
        <Link href="/nouveau" className="v2-marque" aria-label="Kwélafé, accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-kwelafe.webp" alt="Kwélafé Production" width={150} height={54} />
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
          <h1>Lire, jouer et apprendre le péi.</h1>
          <p>Une seule application pour découvrir nos histoires, nos jeux et notre culture.</p>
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

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 11, margin: "14px 16px 0" }}>
        <Link href="/nouveau/mon-espace" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>
          <IcoV2 n="etoile" t={17} c="#6949a0" />Ma progression
        </Link>
        <Link href="/nouveau/mon-espace" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>
          <IcoV2 n="marque" t={17} c="#187c9b" />Mes favoris
        </Link>
      </div>

      <p style={{ textAlign: "center", fontSize: 12, color: "var(--v2-doux)", margin: "10px 24px 0" }}>
        Préserver aujourd&apos;hui ce que nous voulons transmettre demain.
      </p>
      <div style={{ height: 16 }} />
      <BarreBasse ici="/nouveau" />
    </>
  );
}
