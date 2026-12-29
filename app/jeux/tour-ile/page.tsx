import { jeuStudio } from "@/lib/studio-jeu";
import Link from "next/link";
import { redirect } from "next/navigation";
import NavBas from "@/components/NavBas";
import { lireSession } from "@/lib/session";
import { bilanTour, COMMUNES, seuilCommune } from "@/lib/objectifs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon tour de l'île · Kwélafé" };

const REGIONS = ["Est", "Nord", "Ouest", "Sud"];

// « Mon tour de l'île » : les étoiles gagnées dans les objectifs de niveau débloquent les 24 communes, une par une.
export default async function PageTourIle() {
  const session = await lireSession();
  if (!session) redirect("/");
  if (session.eleve) redirect("/studio");
  const b = await bilanTour(session.cid);
  return (
    <>
      <main className="page tour-ile">
        <header className="tour-tete">
          <p className="sur-titre">Jeux péi</p>
          <h1>Mon tour de l&apos;île</h1>
          <p>
            {b.debloquees} commune{b.debloquees > 1 ? "s" : ""} sur {b.total} · {b.etoiles} ★ gagnée{b.etoiles > 1 ? "s" : ""}
            {b.prochaine ? ` · encore ${b.prochaine.manque} ★ pour ${b.prochaine.nom}` : " · tu as fait tout le tour, bravo !"}
          </p>
          <div className="tour-barre" aria-hidden><i style={{ width: `${(b.debloquees / b.total) * 100}%` }} /></div>
        </header>

        <section className="tour-jeux" aria-label="Où gagner des étoiles">
          <h2>Gagne des étoiles</h2>
          <p className="tour-aide">Chaque partie a un objectif. Une étoile suffit pour passer au niveau suivant, trois étoiles rapportent le plus de letchis. Chaque commune débloquée offre 15 letchis.</p>
          <div className="tour-jeux-liste">
            {b.parJeu.filter((j) => jeuStudio(j.jeu) && !jeuStudio(j.jeu)!.verrouille).map((j) => (
              <Link key={j.jeu} href={j.lien} className="tour-jeu">
                <b>{j.nom}</b>
                <span>{j.etoiles} ★</span>
                <small>{j.detail}</small>
              </Link>
            ))}
          </div>
        </section>

        {REGIONS.map((r) => (
          <section key={r} className="tour-region" aria-label={`Communes de la région ${r}`}>
            <h2>{r === "Est" ? "L'Est" : r === "Ouest" ? "L'Ouest" : `Le ${r}`}</h2>
            <div className="tour-grille">
              {COMMUNES.map((c, i) => ({ c, i })).filter(({ c }) => c.region === r).map(({ c, i }) => {
                const ok = b.etoiles >= seuilCommune(i);
                return (
                  <article key={c.id} className={"tour-commune" + (ok ? " ok" : "")}>
                    <span className="tour-num">{i + 1}</span>
                    <h3>{ok ? c.nom : "?"}</h3>
                    <p>{ok ? c.fait : `${seuilCommune(i)} ★ pour la découvrir`}</p>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </main>
      <NavBas />
    </>
  );
}
