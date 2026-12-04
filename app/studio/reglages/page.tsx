import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import PageReglages from "@/components/PageReglages";
import ReglagesStudioPlus from "@/components/studio/ReglagesStudioPlus";
import { JEUX_STUDIO } from "@/lib/studio";
import { jeuStudio } from "@/lib/studio-jeu";

export const metadata = { title: "Réglages · Kwélafé Studio" };

// Pages et jeux 2D gardés sur l'appareil pour jouer sans connexion (les jeux 3D n'y sont pas).
const PAGES_HL = ["/studio", "/studio/profil", "/studio/badges", "/studio/carnet", "/studio/defis", "/studio/famille", "/studio/reglages", "/studio/avis"];

export default async function ReglagesStudio() {
  if (!config.studio) notFound();
  const session = await lireSession();
  const jeux2D = JEUX_STUDIO.filter((id) => !id.startsWith("3d:") && jeuStudio(id) && !jeuStudio(id)!.verrouille).map((id) => `/jeux/${id}`);
  return (
    <main className="page">
      <Link href="/studio" className="lien">← Retour aux jeux</Link>
      <PageReglages studio />
      <section className="rg-bloc"><h2>Compte</h2>
        {session
          ? <><p className="texte-doux">{session.admin ? "Connecté en mode éditeur." : "Connecté avec ton compte Kwélafé."}</p><a className="rg-lien" href="/auth/logout">Se déconnecter</a></>
          : <><a className="rg-lien" href="/auth/login">Se connecter avec mon compte</a><a className="rg-lien" href="/admin-studio">Entrer avec le code éditeur</a></>}
      </section>
      <ReglagesStudioPlus urls={[...PAGES_HL, ...jeux2D]} />
    </main>
  );
}
