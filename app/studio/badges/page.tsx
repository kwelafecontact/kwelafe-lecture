import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { config } from "@/lib/config";
import { accesStudio } from "@/lib/studio-acces";
import { bilanStudio } from "@/lib/studio-profil";
import { BADGES } from "@/lib/studio-badges";
import Visuel from "@/components/studio/Visuel";
import FeteBadges from "@/components/studio/FeteBadges";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mes badges · Kwélafé Studio" };

export default async function PageBadges() {
  if (!config.studio) notFound();
  const { session, acces } = await accesStudio();
  if (!session || !acces) redirect("/studio");
  const b = await bilanStudio(session.cid);
  const noms = Object.fromEntries(BADGES.map((x) => [x.id, x.nom]));
  return (
    <main className="page arcade sp-page">
      <Link href="/studio/profil" className="lien">← Mon profil</Link>
      <FeteBadges debloques={b.badges} noms={noms} />
      <header className="entete-editorial"><div className="eyebrow">Kwélafé Studio</div><h1>Mes badges</h1><p>{b.badges.length} sur {BADGES.length}. Ils ne se perdent jamais.</p></header>
      <ul className="sp-grille">
        {BADGES.map((x) => {
          const ok = b.badges.includes(x.id);
          const [a, c] = x.progres(b.stats);
          return (
            <li key={x.id} className={ok ? "sp-carte debloque" : "sp-carte"}>
              <Visuel nom={x.visuel} alt={ok ? x.nom : ""} verrouille={!ok} />
              <h2>{x.nom}</h2>
              <p>{x.description}</p>
              <p className="sp-cond"><b>{ok ? "Débloqué" : "Verrouillé"}</b> · {x.condition}</p>
              {!ok && <div className="sp-barre" role="progressbar" aria-valuemin={0} aria-valuemax={c} aria-valuenow={a} aria-label={`${x.nom} : ${a} sur ${c}`}><i style={{ width: `${Math.round((100 * a) / c)}%` }} /></div>}
              {!ok && <small>{a} / {c}</small>}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
