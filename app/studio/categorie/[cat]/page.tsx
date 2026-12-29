import { notFound, redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";
import { CATEGORIES_STUDIO, PAGES_JEUX_STUDIO } from "@/lib/studio";
import { jeuStudio, type JeuStudio } from "@/lib/studio-jeu";
import { afficheV3 } from "@/lib/studio-v3";
import AfficheV3 from "@/components/studio/AfficheV3";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const c = CATEGORIES_STUDIO.find((x) => x.id === cat);
  return { title: c ? `${c.titre} · Kwélafé Studio` : "Jeux · Kwélafé Studio" };
}

export default async function CategorieStudio({ params }: { params: Promise<{ cat: string }> }) {
  if (!config.studio) redirect("/jeux");
  const { cat } = await params;
  const c = CATEGORIES_STUDIO.find((x) => x.id === cat);
  if (!c) notFound();
  const admin = !!(await lireSession())?.admin;
  const jeux = c.jeux.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j && !j.verrouille);
  const pages = PAGES_JEUX_STUDIO.filter((p) => p.rayon === c.id);
  return (
    <main className="sv3">
      <section className="sv3-pan">
        <h1>{c.titre}</h1>
        <p className="sv3-texte">{c.accroche}</p>
        {jeux.length + pages.length === 0 && <p className="sv3-texte">Les jeux de ce rayon arrivent bientôt.</p>}
        <div className="sv3-grille">{pages.map((p) => <AfficheV3 key={p.id} id={p.id} titre={p.titre} carte={p.image} lien={p.lien} />)}{jeux.map((j) => <AfficheV3 key={j.id} id={j.id} titre={j.titre} carte={afficheV3(j.id, "c") || j.image} />)}</div>
      </section>
    </main>
  );
}
