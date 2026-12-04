import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { listerAvis, TYPES_AVIS } from "@/lib/studio-avis";
import FormAvis from "@/components/studio/FormAvis";

export const metadata = { title: "Ton avis · Kwélafé Studio" };
export const dynamic = "force-dynamic";

export default async function PageAvis() {
  if (!config.studio) notFound();
  const session = await lireSession();
  const avis = session?.admin ? await listerAvis().catch(() => []) : [];
  return (
    <main className="page avis-page">
      <Link href="/studio" className="lien">← Retour aux jeux</Link>
      <h1>Laisse ton avis</h1>
      <p className="texte-doux">Une idée, un problème, un jeu que tu aimerais voir arriver ? Écris-nous : on lit tout, et ça nous aide à améliorer Studio.</p>
      <FormAvis />
      {session?.admin && (
        <section aria-label="Avis reçus">
          <h2>Avis reçus ({avis.length})</h2>
          <div className="avis-liste">
            {avis.length === 0 && <p className="texte-doux">Aucun avis pour le moment.</p>}
            {avis.map((a) => (
              <article key={a.id}>
                <small>
                  {new Date(a.cree_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Indian/Reunion" })}
                  {" · "}{TYPES_AVIS.find((t) => t.id === a.type)?.titre ?? a.type}
                  {a.note ? ` · ${"★".repeat(a.note)}` : ""}
                  {a.contact ? ` · ${a.contact}` : ""}
                </small>
                {a.message}
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
