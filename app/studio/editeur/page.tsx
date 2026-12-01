import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Outils de création · Kwélafé Studio", robots: { index: false } };

export default async function Editeur() {
  if (!config.studio || !(await lireSession())?.admin) notFound();
  return (
    <main className="page arcade sp-page">
      <Link href="/studio" className="lien">← Retour aux jeux</Link>
      <header className="entete-editorial"><div className="eyebrow">Éditeur</div><h1>Outils de création</h1>
        <p>Réservé à l'éditeur. Les contenus sont enregistrés en brouillon ou validés, puis exportés pour être relus et ajoutés au code : rien n'est publié automatiquement.</p></header>
      <nav className="sp-nav" aria-label="Outils">
        <Link href="/studio/editeur/quiz">Questions de quiz</Link>
        <Link href="/studio/editeur/fiches">Fiches du carnet</Link>
        <Link href="/studio/editeur/visuels">Bibliothèque de visuels</Link>
      </nav>
    </main>
  );
}
