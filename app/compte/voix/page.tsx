import Link from "next/link";
import { redirect } from "next/navigation";
import StudioVoix from "@/components/StudioVoix";
import { sessionAdmin } from "@/lib/admin";
import { tous } from "@/lib/cf";
import { series } from "@/lib/voix";
import { voixPretes } from "@/lib/voix-pretes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Studio des voix · Kwélafé" };

export default async function PageVoix() {
  if (!(await sessionAdmin())) redirect("/");
  const lignes = await tous<{ cle: string; duree: number; taille: number }>(
    "SELECT cle, duree, taille FROM voix").catch(() => []);
  const faits: Record<string, { duree: number; taille: number }> = {};
  // Les voix prêtes d'abord, les prises du studio par-dessus.
  for (const v of voixPretes()) faits[v.cle] = { duree: v.duree, taille: v.taille };
  for (const l of lignes) faits[l.cle] = { duree: l.duree, taille: l.taille };

  const total = Object.keys(faits).length;
  const poids = Object.values(faits).reduce((s, l) => s + (l.taille || 0), 0);

  return (
    <main className="page page-admin">
      <header className="entete bandeau bandeau-admin">
        <div>
          <div className="sur-titre">Mon compte</div>
          <h1>Studio des voix</h1>
        </div>
        <Link className="btn secondaire" href="/compte">Retour à mon compte</Link>
      </header>

      <section className="section">
        <div className="st-intro">
          <p>Choisissez une série, une langue, et lisez à voix haute. La prise est coupée au bon
          endroit, mise au bon volume et rangée toute seule. Le créole se lit en graphie de
          l'Académie de La Réunion : lisez comme vous parlez, pas comme c'est écrit.</p>
          <p className="texte-doux">Pour un bon son : une pièce fermée, loin de la route et du
          frigo, le téléphone ou le casque à une main de la bouche, et une seconde de silence avant
          de commencer. Le studio s'arrête tout seul quand vous vous taisez.</p>
          <p className="texte-doux">{total} enregistrement{total > 1 ? "s" : ""} rangé{total > 1 ? "s" : ""}
          {poids > 0 && ` (${(poids / 1024 / 1024).toFixed(1)} Mo)`}.</p>
        </div>
        <StudioVoix series={series()} faits={faits} />
      </section>
    </main>
  );
}
