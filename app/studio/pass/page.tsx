import Link from "next/link";
import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { peutAcheter } from "@/lib/extras";
import { aLePass } from "@/lib/pass-studio";
import { JEUX_DU_PASS, PASS } from "@/lib/studio-prix";
import { jeuStudio, type JeuStudio } from "@/lib/studio-jeu";
import { afficheV3 } from "@/lib/studio-v3";
import AfficheV3 from "@/components/studio/AfficheV3";
import AchatPass from "@/components/studio/AchatPass";

export const dynamic = "force-dynamic";
export const metadata = { title: "Le Pass · Kwélafé Studio" };

/** Le Pass Studio : tous les grands jeux avec un seul paiement. Vente fermée : visible de l'éditeur seulement (?apercu=1). */
export default async function PagePass({ searchParams }: { searchParams: Promise<{ apercu?: string }> }) {
  if (!config.studio) redirect("/jeux");
  const session = await lireSession();
  const apercu = !!session?.admin && (await searchParams).apercu === "1";
  if (!config.studioVente && !apercu) redirect("/studio");
  const possede = !apercu && (await aLePass(session));
  const jeux = JEUX_DU_PASS.map((id) => jeuStudio(`3d:${id}`)).filter((j): j is JeuStudio => !!j && !j.verrouille);
  return (
    <main className="sv3 sv3-pass">
      <section className="sv3-pass-haut">
        <div>
          <h1>{possede ? "Ton Pass est ouvert" : `${jeux.length} grands jeux, un seul paiement`}</h1>
          <p className="prix">{possede ? "Tous les grands jeux sont à toi." : <><b>{PASS.prix}</b> une seule fois. Pas d&apos;abonnement.</>}</p>
          {possede && <Link className="sv3-go" href="/studio">Choisir un jeu</Link>}
        </div>
        {!possede && <AchatPass prix={PASS.prix} connecte={!!session && peutAcheter(session)} apercu={apercu} />}
      </section>
      <section className="sv3-pan">
        <h2>Dans le Pass</h2>
        <div className="sv3-grille">{jeux.map((j) => <AfficheV3 key={j.id} id={j.id} titre={j.titre} carte={afficheV3(j.id, "c") || j.image} suffixe={apercu ? "?apercu=1" : ""} />)}</div>
      </section>
    </main>
  );
}
