import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { EditeurQuiz } from "@/components/studio/EditeurStudio";

export const dynamic = "force-dynamic";
export const metadata = { title: "Questions · Éditeur Studio", robots: { index: false } };

export default async function Page() {
  if (!config.studio || !(await lireSession())?.admin) notFound();
  return (
    <main className="page arcade sp-page">
      <Link href="/studio/editeur" className="lien">← Outils de création</Link>
      <header className="entete-editorial"><div className="eyebrow">Éditeur</div><h1>Questions</h1><p>Écris des questions à quatre réponses. Une question validée a une source.</p></header>
      <EditeurQuiz />
    </main>
  );
}
