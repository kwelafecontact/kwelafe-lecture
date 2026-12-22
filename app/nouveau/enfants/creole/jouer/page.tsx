import { redirect } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { THEMES_ENFANTS } from "@/lib/creole-enfants";
import Link from "next/link";
import NavBas from "@/components/NavBas";
import CreoleEnfant from "@/components/CreoleEnfant";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon créole pas à pas · Kwélafé" };

/** Une étape du chemin : on joue directement le thème choisi. Ouvert à tous, l'app est offerte. */
export default async function JouerEtape({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  const { theme } = await searchParams;
  await contexte({ suite: "/nouveau/enfants/creole" });
  if (!THEMES_ENFANTS.some((t) => t.id === theme)) redirect("/nouveau/enfants/creole");
  return (
    <>
      <main className="page page-creole-enfant">
        <Link href="/nouveau/enfants/creole" className="retour"><span aria-hidden="true">←</span> Le chemin</Link>
        <CreoleEnfant themeDepart={theme} />
      </main>
      <NavBas />
    </>
  );
}
