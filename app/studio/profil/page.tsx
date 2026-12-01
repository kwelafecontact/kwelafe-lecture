import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { config } from "@/lib/config";
import { accesStudio } from "@/lib/studio-acces";
import { lireProfil, bilanStudio } from "@/lib/studio-profil";
import { COLLECTIONS, FICHES } from "@/lib/studio-carnet-donnees";
import { BADGES } from "@/lib/studio-badges";
import ProfilStudio from "@/components/studio/ProfilStudio";
import FeteBadges from "@/components/studio/FeteBadges";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon profil · Kwélafé Studio" };

export default async function PageProfil() {
  if (!config.studio) notFound();
  const { session, acces } = await accesStudio();
  if (!session || !acces) redirect("/studio");
  const profil = await lireProfil(session.cid);
  const b = await bilanStudio(session.cid);
  const noms = Object.fromEntries(BADGES.map((x) => [x.id, x.nom]));
  return (
    <main className="page arcade sp-page">
      <Link href="/studio" className="lien">← Retour aux jeux</Link>
      <FeteBadges debloques={b.badges} noms={noms} />
      <header className="entete-editorial"><div className="eyebrow">Kwélafé Studio</div><h1>Mon profil</h1></header>
      <ProfilStudio pseudo={profil?.pseudo || session.prenom || ""} avatar={profil?.avatar || "paille-en-queue"} />

      <section className="sp-bloc" aria-label="Ma progression">
        <h2>Niveau {b.niveau}</h2>
        <div className="sp-barre" role="progressbar" aria-valuemin={0} aria-valuemax={b.pointsNiveau[1]} aria-valuenow={b.pointsNiveau[0]} aria-label="Avancée vers le niveau suivant">
          <i style={{ width: `${Math.min(100, Math.round((100 * b.pointsNiveau[0]) / Math.max(1, b.pointsNiveau[1])))}%` }} />
        </div>
        <ul className="sp-chiffres">
          <li><b>{b.etoiles}</b><span>étoiles gagnées</span></li>
          <li><b>{b.parties}</b><span>parties jouées</span></li>
          <li><b>{b.jeuxJoues}</b><span>jeux essayés</span></li>
          <li><b>{b.badges.length} / {BADGES.length}</b><span>badges</span></li>
          <li><b>{b.fiches.length} / {FICHES.length}</b><span>fiches du carnet</span></li>
          <li><b>{b.progression} %</b><span>progression globale</span></li>
        </ul>
        <div className="sp-liens"><Link className="arcade-lien" href="/studio/badges">Mes badges</Link><Link className="arcade-lien" href="/studio/carnet">Mon carnet de l'île</Link></div>
      </section>

      <section className="sp-bloc" aria-label="Découvertes par collection">
        <h2>Mes découvertes</h2>
        <ul className="sp-liste">
          {b.collections.map((c) => <li key={c.id}><span>{COLLECTIONS.find((x) => x.id === c.id)?.titre}</span><b>{c.faites} / {c.total}</b></li>)}
        </ul>
      </section>

      <section className="sp-bloc" aria-label="Meilleurs scores">
        <h2>Mes meilleurs scores</h2>
        {b.meilleurs.length === 0 ? <p className="texte-doux">Joue une partie pour voir tes scores ici.</p> : (
          <ul className="sp-liste">{b.meilleurs.map((m) => <li key={m.jeu}><span>{m.titre}</span><b>{m.record}</b></li>)}</ul>
        )}
      </section>
    </main>
  );
}
