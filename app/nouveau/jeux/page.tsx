import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { CATEGORIES_ESPACE, cartesDe, nouveautes, encoreDesJeux } from "@/lib/jeux/espace";
import { SCENE_JEUX, SCENE_DEFAUT, COULEURS, dernierJeu } from "@/lib/v2/scenes";
import { fiche } from "@/lib/jeux/catalogue";
import { jeu3d } from "@/lib/jeux/jeux3d";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene, Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";
import Trait from "@/components/v2/Trait";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jeux · Kwélafé" };

export default async function PortailJeux() {
  const { session } = await contexte();
  const admin = !!session.admin;
  const neufs = nouveautes(admin, 4);
  const encore = encoreDesJeux(admin);
  const total = CATEGORIES_ESPACE.reduce((n, c) => n + cartesDe(c, admin).length, 0) + encore.length;

  // La reprise : le dernier jeu auquel on a vraiment joué, sinon le plus récemment mis en ligne.
  const dernier = await dernierJeu(session.cid);
  const repris = dernier ? (jeu3d(dernier.jeu) ? { ...jeu3d(dernier.jeu)!, troisD: true } : fiche(dernier.jeu) ? { ...fiche(dernier.jeu)!, troisD: false } : null) : null;
  const vedette = repris
    ? { titre: repris.titre, image: (repris as { image?: string }).image || "/kwelafe/bandeaux/bandeau-jeux.webp", href: repris.troisD ? `/jeux/3d/${dernier!.jeu}` : `/jeux/${dernier!.jeu}`, sous: "Vous y avez joué en dernier", verbe: "Reprendre" }
    : neufs[0]
      ? { titre: neufs[0].titre, image: neufs[0].image || "/kwelafe/bandeaux/bandeau-jeux.webp", href: neufs[0].href, sous: "Le dernier jeu mis en ligne", verbe: "Jouer" }
      : null;

  return (
    <>
      <Entete titre="Jeux" />

      <div className="v2-bandeau">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kwelafe/bandeaux/bandeau-jeux.webp" alt="" width={820} height={132} />
      </div>

      {vedette && (
        <div className="v2-reprise">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={vedette.image} alt="" width={104} height={82} />
          <div className="v2-reprise-corps">
            <div style={{ display: "flex", gap: 9 }}>
              <span className="v2-barre-or" />
              <div><h2>{vedette.titre}</h2><small>{vedette.sous}</small></div>
            </div>
            <Link href={vedette.href} className="v2-bouton" style={{ marginTop: 10 }}>
              {vedette.verbe}<IcoV2 n="fleche" t={13} c="#fff" />
            </Link>
          </div>
        </div>
      )}

      <p style={{ textAlign: "center", fontSize: 13, color: "var(--v2-doux)", margin: "14px 24px 0" }}>
        {total} jeux de La Réunion, les quiz et les jeux de l&apos;École compris. Tout est offert.
      </p>

      <div className="v2-scenes v2-anime">
        {CATEGORIES_ESPACE.map((c) => {
          const vu = cartesDe(c, admin);
          if (!vu.length && !c.liens?.length) return null;
          const s = SCENE_JEUX[c.id] || SCENE_DEFAUT;
          return <Scene key={c.id} href={`/nouveau/jeux/${c.id}`} nom={c.titre} image={s.image} couleur={s.couleur} />;
        })}
      </div>

      <Bande href="/nouveau/apprendre" nom="Jeux éducatifs" sous="Les neuf jeux de l'École, offerts"
        image="/studio/jeux/mariaz-la-vanille-v2-2.webp" couleur={COULEURS.vert} />
      <Bande href="/nouveau/enfants" nom="Le Coin des enfants" sous="Plus simple, plus doux, sans prix"
        image="/visuels/coin-enfants.webp" couleur={COULEURS.vegetal} />

      {neufs.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Les derniers arrivés</h2><i /></div>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {neufs.map((j) => (
              <Scene key={j.ref} href={`/nouveau/jeu/${j.troisD ? "3d-" : ""}${j.id}`} nom={j.titre}
                image={j.image || SCENE_DEFAUT.image} couleur={COULEURS.ocre} trait={38} />
            ))}
          </div>
        </section>
      )}

      {encore.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Encore des jeux</h2><i /></div>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {encore.slice(0, 8).map((j) => (
              <Scene key={j.ref} href={`/nouveau/jeu/${j.troisD ? "3d-" : ""}${j.id}`} nom={j.titre}
                image={j.image || SCENE_DEFAUT.image} couleur={COULEURS.indigo} trait={38} />
            ))}
          </div>
        </section>
      )}

      <div style={{ textAlign: "center", margin: "22px 0 10px" }}><Trait l={120} h={9} /></div>
      <BarreBasse ici="/nouveau/jeux" />
    </>
  );
}
