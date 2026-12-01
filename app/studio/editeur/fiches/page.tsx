import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { EditeurFiches } from "@/components/studio/EditeurStudio";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fiches du carnet · Éditeur Studio", robots: { index: false } };

export default async function Page() {
  if (!config.studio || !(await lireSession())?.admin) notFound();
  return (
    <main className="page arcade sp-page">
      <Link href="/studio/editeur" className="lien">← Outils de création</Link>
      <header className="entete-editorial"><div className="eyebrow">Éditeur</div><h1>Fiches du carnet</h1><p>Écris des fiches pour le carnet de l'île. Une fiche validée a au moins une source.</p></header>
      <EditeurFiches />
    </main>
  );
}
