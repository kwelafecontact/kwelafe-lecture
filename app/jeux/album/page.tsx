import { redirect } from "next/navigation";
import NavBas from "@/components/NavBas";
import AlbumPei from "@/components/AlbumPei";
import { lireSession } from "@/lib/session";
import { etatLetchis } from "@/lib/letchis";
import { cartesObtenues, THEMES, PRIX_CARTE, BONUS_THEME } from "@/lib/album";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon album péi · Kwélafé" };

export default async function PageAlbum() {
  const session = await lireSession();
  if (!session) redirect("/");
  const etat = await etatLetchis(session);
  const obtenues = await cartesObtenues(session);
  return (
    <>
      <main className="page">
        <AlbumPei themes={THEMES} obtenuesDepart={obtenues} soldeDepart={etat.actif ? etat.solde : 0} prix={PRIX_CARTE} bonusTheme={BONUS_THEME} />
      </main>
      <NavBas />
    </>
  );
}
