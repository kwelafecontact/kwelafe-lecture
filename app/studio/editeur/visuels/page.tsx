import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { BibliothequeVisuels } from "@/components/studio/EditeurStudio";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bibliothèque de visuels · Éditeur Studio", robots: { index: false } };

export default async function Page() {
  if (!config.studio || !(await lireSession())?.admin) notFound();
  return (
    <main className="page arcade sp-page">
      <Link href="/studio/editeur" className="lien">← Outils de création</Link>
      <header className="entete-editorial"><div className="eyebrow">Éditeur</div><h1>Bibliothèque de visuels</h1><p>Les emplacements des futurs visuels PNG, avec leur nom de fichier.</p></header>
      <BibliothequeVisuels />
    </main>
  );
}
