import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { config } from "@/lib/config";
import { accesStudio } from "@/lib/studio-acces";
import { bilanParent } from "@/lib/studio-parent";

export const dynamic = "force-dynamic";
export const metadata = { title: "Espace parent · Kwélafé Studio" };

export default async function PageParent() {
  if (!config.studio) notFound();
  const { session, acces } = await accesStudio();
  if (!session || !acces) redirect("/studio");
  const p = await bilanParent(session.cid);
  const max = Math.max(1, ...p.parJour.map((j) => j.parties));
  const jourCourt = (j: string) => new Date(j + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "short", timeZone: "UTC" });
  return (
    <main className="page arcade sp-page">
      <Link href="/studio/profil" className="lien">← Mon profil</Link>
      <header className="entete-editorial"><div className="eyebrow">Kwélafé Studio</div><h1>Espace parent</h1>
        <p>Ce que ce compte a joué et découvert. Aucun classement, aucune comparaison avec d'autres enfants. Le temps passé n'est pas mesuré : on compte les parties.</p></header>

      <section className="sp-bloc" aria-label="Cette semaine">
        <h2>Cette semaine</h2>
        <p>{p.partiesSemaine} partie{p.partiesSemaine > 1 ? "s" : ""} sur {p.joursJoues} jour{p.joursJoues > 1 ? "s" : ""}.</p>
        <ul className="sp-histo" aria-label="Parties par jour">
          {p.parJour.map((j) => (
            <li key={j.jour}><i style={{ height: `${Math.round((100 * j.parties) / max)}%` }} aria-hidden="true" /><b>{j.parties}</b><span>{jourCourt(j.jour)}</span></li>
          ))}
        </ul>
      </section>

      <section className="sp-bloc"><h2>Jeux utilisés</h2>
        {p.utilises.length === 0 ? <p className="texte-doux">Aucune partie pour le moment.</p> :
          <ul className="sp-liste">{p.utilises.map((j) => <li key={j.id}><span>{j.titre}</span><b>{j.parties} partie{j.parties > 1 ? "s" : ""}</b></li>)}</ul>}
      </section>

      <section className="sp-bloc"><h2>Progression par thème</h2>
        <ul className="sp-liste">{p.collections.map((c) => <li key={c.id}><span>{c.titre}</span><b>{c.faites} / {c.total}</b></li>)}</ul>
      </section>

      <section className="sp-bloc"><h2>Notions découvertes</h2>
        <p>{p.notions.length ? p.notions.join(", ") + "." : "Pas encore de notion découverte."}</p>
        <h2>Badges obtenus</h2>
        <p>{p.badges.length ? p.badges.join(", ") + "." : "Pas encore de badge."}</p>
        <p className="texte-doux">{p.defis} défi{p.defis > 1 ? "s" : ""} Kwélafé réussi{p.defis > 1 ? "s" : ""}.</p>
      </section>

      <section className="sp-bloc"><h2>Pour continuer</h2>
        {p.recos.length ? <ul className="sp-puces">{p.recos.map((r) => <li key={r}>{r}</li>)}</ul> : <p className="texte-doux">Tout est découvert pour le moment. Bravo !</p>}
        <Link className="arcade-lien" href="/studio/famille">Jouer en famille</Link>
      </section>
    </main>
  );
}
