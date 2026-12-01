import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { config } from "@/lib/config";
import { accesStudio } from "@/lib/studio-acces";
import { etatDefis } from "@/lib/studio-defis";
import BlocDefis from "@/components/studio/BlocDefis";

export const dynamic = "force-dynamic";
export const metadata = { title: "Défis Kwélafé · Kwélafé Studio" };

export default async function PageDefis() {
  if (!config.studio) notFound();
  const { session, acces } = await accesStudio();
  if (!session || !acces) redirect("/studio");
  const e = await etatDefis(session.cid);
  return (
    <main className="page arcade sp-page">
      <Link href="/studio" className="lien">← Retour aux jeux</Link>
      <header className="entete-editorial"><div className="eyebrow">Kwélafé Studio</div><h1>Défis Kwélafé</h1>
        <p>{e.reussisAuTotal} défi{e.reussisAuTotal > 1 ? "s" : ""} réussi{e.reussisAuTotal > 1 ? "s" : ""} au total. Tu joues quand tu veux : rien ne se perd si tu ne viens pas un jour.</p></header>
      <BlocDefis titre="Défis du jour" aide="De nouveaux défis arrivent chaque jour." defis={e.jour} />
      <BlocDefis titre="Défis de la semaine" aide="Une semaine entière pour les réussir, à ton rythme." defis={e.semaine} />
    </main>
  );
}
