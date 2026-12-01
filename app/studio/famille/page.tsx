import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { config } from "@/lib/config";
import { accesStudio } from "@/lib/studio-acces";
import FamilleStudio from "@/components/studio/FamilleStudio";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jouer en famille · Kwélafé Studio" };

export default async function PageFamille() {
  if (!config.studio) notFound();
  const { session, acces } = await accesStudio();
  if (!session || !acces) redirect("/studio");
  return (
    <main className="page arcade sp-page">
      <Link href="/studio" className="lien">← Retour aux jeux</Link>
      <header className="entete-editorial"><div className="eyebrow">Kwélafé Studio</div><h1>Jouer en famille</h1>
        <p>Un quiz à deux sur le même écran, avec des questions tirées des livres Kwélafé. Pas de discussion, pas de contact avec des inconnus : tout reste dans la famille.</p></header>
      <FamilleStudio />
    </main>
  );
}
