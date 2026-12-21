import { contexte } from "@/lib/contexte";
import { THEMES_ENFANTS } from "@/lib/creole-enfants";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import CheminCreole from "@/components/v2/CheminCreole";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon créole pas à pas · Kwélafé" };

export default async function CreolePasAPas() {
  await contexte();
  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/cilaos.webp" ton="brume" surtitre="LE COIN DES ENFANTS"
        titre="Mon créole pas à pas" sous="Six étapes pour parler péi." retour="/nouveau/enfants" />
      <main className="cc-page">
        <p className="ce-consigne"><b>Comment ça marche ?</b> Touche l&apos;étape qui brille. Regarde le dessin, lis le mot, choisis la bonne réponse. Tu gagnes des étoiles !</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cc-mascotte" src="/apprendre/mascotte-detouree.webp" alt="" width={84} height={84} />
        <CheminCreole etapes={THEMES_ENFANTS as unknown as { id: string; nom: string; emoji: string; couleur: string }[]} />
      </main>
      <BarreBasse ici="/nouveau/enfants" />
    </>
  );
}
