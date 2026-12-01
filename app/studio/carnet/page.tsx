import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { config } from "@/lib/config";
import { accesStudio } from "@/lib/studio-acces";
import { partiesParJeu } from "@/lib/activite";
import { COLLECTIONS, FICHES, reste, visuelFiche } from "@/lib/studio-carnet-donnees";
import { JEUX_STUDIO } from "@/lib/studio";
import { jeuStudio } from "@/lib/studio-jeu";
import Visuel from "@/components/studio/Visuel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon carnet de l'île · Kwélafé Studio" };

export default async function PageCarnet() {
  if (!config.studio) notFound();
  const { session, acces } = await accesStudio();
  if (!session || !acces) redirect("/studio");
  const parJeu = await partiesParJeu(session.cid);
  const total = JEUX_STUDIO.reduce((a, j) => a + (parJeu[j.replace("3d:", "")] || 0), 0);
  const nomJeu = (id: string) => (id === "*" ? "n'importe quel jeu" : jeuStudio(id, true)?.titre || id);
  const faites = FICHES.filter((f) => reste(f, parJeu, total) === 0).length;
  return (
    <main className="page arcade sp-page">
      <Link href="/studio/profil" className="lien">← Mon profil</Link>
      <header className="entete-editorial"><div className="eyebrow">Kwélafé Studio</div><h1>Mon carnet de l'île</h1><p>{faites} fiches découvertes sur {FICHES.length}. Chaque jeu en débloque au fil des parties.</p></header>
      {COLLECTIONS.map((c) => {
        const fs = FICHES.filter((f) => f.collection === c.id);
        const n = fs.filter((f) => reste(f, parJeu, total) === 0).length;
        return (
          <section key={c.id} className="sp-bloc" aria-labelledby={`c-${c.id}`}>
            <h2 id={`c-${c.id}`}>{c.titre} <small>{n} / {fs.length}</small></h2>
            <p className="texte-doux">{c.phrase}</p>
            <ul className="sp-fiches">
              {fs.map((f) => {
                const r = reste(f, parJeu, total);
                return r === 0 ? (
                  <li key={f.id} className="sp-fiche">
                    <Visuel nom={visuelFiche(f)} alt="" taille={64} />
                    <div><h3>{f.titre}</h3><p>{f.texte}</p>
                      {f.sources.length > 0 && <small>Sources : {f.sources.join(" ; ")}</small>}
                      {f.aVerifier && f.sources.length === 0 && <small>Fiche en cours de vérification.</small>}
                    </div>
                  </li>
                ) : (
                  <li key={f.id} className="sp-fiche verrou">
                    <Visuel nom={visuelFiche(f)} taille={64} verrouille />
                    <div><h3>Fiche à découvrir</h3><p>Joue encore {r} partie{r > 1 ? "s" : ""} à {nomJeu(f.jeu)}.</p></div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
