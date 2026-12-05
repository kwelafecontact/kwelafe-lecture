import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { zordiDuJour } from "@/lib/zordi";
import { COULEURS } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene, Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";
import Trait from "@/components/v2/Trait";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kwélafé" };

const PORTAILS = [
  { href: "/nouveau/lecture", nom: "Lecture", image: "/kwelafe/portes/porte-lire.webp", couleur: COULEURS.vert },
  { href: "/nouveau/jeux", nom: "Jeux", image: "/kwelafe/portes/porte-jouer.webp", couleur: COULEURS.ocre },
  { href: "/nouveau/apprendre", nom: "Apprendre", image: "/kwelafe/portes/porte-apprendre.webp", couleur: COULEURS.prune },
  { href: "/nouveau/enfants", nom: "Enfants", image: "/kwelafe/portes/porte-famille.webp", couleur: COULEURS.vegetal },
];

export default async function AccueilV2() {
  const { session, livres, progs } = await contexte();
  const zordi = zordiDuJour();
  // Le livre en cours : la dernière progression qui n'est pas finie
  const encours = progs.find((p) => !p.termine);
  const livre = encours ? livres.find((l) => l.id === encours.livre_id) : undefined;

  return (
    <>
      <div className="v2-entete">
        <div className="v2-marque" style={{ marginLeft: 4 }}>
          <b style={{ fontSize: 30 }}>Kwélafé</b>
          <Trait l={92} h={8} />
        </div>
        <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
          <Link href="/nouveau/mon-espace" aria-label="Mon espace">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="v2-avatar" src="/pictos/avatars/avatar-paille-en-queue.webp" alt="" width={40} height={40} />
          </Link>
          <Link href="/reglages" className="v2-rond" aria-label="Réglages"><IcoV2 n="reglages" t={17} c="#18432d" /></Link>
        </div>
      </div>

      <div className="v2-bandeau" style={{ marginTop: 12 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/visuels/accueil-reunion.webp" alt="" width={820} height={210} style={{ height: 210 }} />
      </div>

      <section className="v2-section" style={{ marginTop: 0 }}>
        <div className="v2-section-tete">
          <span className="v2-barre-or" style={{ minHeight: 26 }} />
          <h2>Aujourd&apos;hui sur Kwélafé</h2><i />
        </div>
      </section>

      <Bande href="/gratuit" nom={zordi.titre} sous={zordi.eyebrow}
        image="/kwelafe/bandeaux/bandeau-decouvrir.webp" couleur={COULEURS.brun} />

      <div className="v2-scenes v2-anime" style={{ gap: 13 }}>
        {PORTAILS.map((p) => (
          <Scene key={p.href} href={p.href} nom={p.nom} image={p.image} couleur={p.couleur} picto haute />
        ))}
      </div>

      {livre && (
        <div className="v2-reprise" style={{ marginTop: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlCouverture(livre.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={104} height={82}
            style={{ objectFit: "cover" }} />
          <div className="v2-reprise-corps">
            <div style={{ display: "flex", gap: 9 }}>
              <span className="v2-barre-or" />
              <div><h2 style={{ fontSize: 18 }}>Reprendre ma lecture</h2><small>{livre.titre}</small></div>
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
          <IcoV2 n="etoile" t={17} c="#b26e12" />Ma progression
        </Link>
        <Link href="/nouveau/mon-espace" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>
          <IcoV2 n="marque" t={17} c="#b26e12" />Mes favoris
        </Link>
      </div>

      <div className="v2-liseré" style={{ margin: "22px 16px 0", borderRadius: 3, overflow: "hidden" }}>
        <i /><i /><i /><i />
      </div>
      <p style={{ textAlign: "center", fontSize: 12, color: "var(--v2-doux)", margin: "10px 24px 0" }}>
        Préserver aujourd&apos;hui ce que nous voulons transmettre demain.
      </p>
      <div style={{ height: 16 }} />
      {session.admin && <p style={{ textAlign: "center", fontSize: 11.5, color: "var(--v2-doux)", marginBottom: 10 }}>Nouvelle interface, en cours de montage</p>}
      <BarreBasse ici="/nouveau" />
    </>
  );
}
