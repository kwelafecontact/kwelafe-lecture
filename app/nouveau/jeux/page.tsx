import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { retourSur } from "@/lib/v2/retour";
import { CATEGORIES_ESPACE, cartesDe, nouveautes, encoreDesJeux } from "@/lib/jeux/espace";
import { SCENE_JEUX, SCENE_DEFAUT, COULEURS, dernierJeu } from "@/lib/v2/scenes";
import { fiche } from "@/lib/jeux/catalogue";
import { jeu3d } from "@/lib/jeux/jeux3d";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene, Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jeux · Kwélafé" };

export default async function PortailJeux({ searchParams }: { searchParams: Promise<{ retour?: string }> }) {
  const { session } = await contexte();
  const retour = retourSur((await searchParams).retour, "/nouveau");
  const admin = !!session.admin;
  const neufs = nouveautes(admin, 4);
  const encore = encoreDesJeux(admin);
  const total = CATEGORIES_ESPACE.reduce((n, c) => n + cartesDe(c, admin).length, 0) + encore.length;

  // La reprise : le dernier jeu auquel on a vraiment joué, sinon le plus récemment mis en ligne.
  const dernier = await dernierJeu(session.cid, admin);
  const repris = dernier ? (jeu3d(dernier.jeu) ? { ...jeu3d(dernier.jeu)!, troisD: true } : fiche(dernier.jeu) ? { ...fiche(dernier.jeu)!, troisD: false } : null) : null;
  const vedette = repris
    ? { titre: repris.titre, image: (repris as { image?: string }).image || "/kwelafe/bandeaux/bandeau-jeux.webp", href: repris.troisD ? `/jeux/3d/${dernier!.jeu}` : `/jeux/${dernier!.jeu}`, sous: "Vous y avez joué en dernier", verbe: "Reprendre" }
    : neufs[0]
      ? { titre: neufs[0].titre, image: neufs[0].image || "/kwelafe/bandeaux/bandeau-jeux.webp", href: neufs[0].href, sous: "Le dernier jeu mis en ligne", verbe: "Jouer" }
      : null;

  const url = (process.env.STUDIO_URL || "https://kwelafe-studio.kwelafe-contact.workers.dev") + "/studio";
  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/volcan.webp" ton="braise" surtitre="LE PLAISIR DE JOUER"
        titre="Kwélafé Studio" sous="Touche l'écran : le volcan s'éveille." retour={retour}
        avatar={undefined} />
      <iframe className="v2-studio-cadre" src={url} title="Kwélafé Studio" allow="fullscreen; autoplay; accelerometer; gyroscope" />
      <BarreBasse ici={retour === "/nouveau/enfants" ? "/nouveau/enfants" : "/nouveau/jeux"} />
    </>
  );
}
