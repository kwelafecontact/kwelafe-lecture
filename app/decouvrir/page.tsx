import Link from "next/link";
import NavBas from "@/components/NavBas";
import Videotheque from "@/components/Videotheque";
import CarteIle from "@/components/CarteIle";
import Ico from "@/components/Ico";
import { Communes, Frise, Kone, Portraits } from "@/components/DecouvrirRubriques";
import { listeVideos } from "@/lib/videos";
import { RUBRIQUES } from "@/lib/decouvrir";
import { contexte } from "@/lib/contexte";
import { accesEnfants } from "@/lib/acces-enfants";
import { config } from "@/lib/config";

export const metadata = { title: "Découvrir La Réunion · Kwélafé" };

// Les vidéos et la carte restent ouvertes à tous (règle YouTube pour les vidéos).
// Les autres rubriques font partie de l'abonnement, avec les mêmes exceptions que le Coin des enfants.
export default async function Decouvrir({ searchParams }: { searchParams: Promise<{ enfants?: string; r?: string }> }) {
  const sp = await searchParams;
  const enfants = sp.enfants === "1";
  const rub = RUBRIQUES.find((x) => x.id === sp.r) || RUBRIQUES[0];
  const { session, abonne } = await contexte({ ouvert: true });
  const acces = accesEnfants(session, abonne);
  const ouvert = rub.libre || acces;
  const videos = rub.id === "videos" ? await listeVideos(enfants) : [];
  const lien = (id: string) => `/decouvrir?r=${id}${enfants ? "&enfants=1" : ""}`;

  return (
    <>
      <main className="page">
        <Link href={enfants ? "/nouveau/enfants" : "/nouveau/ile"} className="retour"><span aria-hidden="true">←</span> {enfants ? "Le Coin des enfants" : "L'île"}</Link>
        <header className="hero-decouvrir">
          <div>
            <div className="eyebrow">{enfants ? "Coin des enfants" : "Comprendre et aimer l'île"}</div>
            <h1>Découvrir La Réunion</h1>
            <p>Des vidéos, la carte de l'île, son histoire en dates, ses 24 communes, des choses étonnantes à savoir et les personnes qui l'ont marquée.</p>
          </div>
        </header>

        <nav className="dc-rubriques" aria-label="Rubriques">
          {RUBRIQUES.map((x) => {
            const ferme = !x.libre && !acces;
            return (
              <Link key={x.id} href={lien(x.id)} className={`dc-rub ${x.id === rub.id ? "sel" : ""} ${ferme ? "ferme" : ""}`} style={{ ["--c" as any]: x.couleur }} aria-current={x.id === rub.id ? "page" : undefined} scroll={false}>
                <span className="dc-rub-ico"><Ico n={ferme ? "cadenas" : x.ico} t={30} /></span>
                <b>{x.nom}</b>
                <small>{x.sous}</small>
              </Link>
            );
          })}
        </nav>

        {!ouvert ? (
          <section className="section dc-verrou">
            <Ico n="cadenas" t={48} />
            <h2>{rub.nom} n'est pas encore ouvert à tous</h2>
            <p>Les vidéos et la carte sont ouvertes à tous. L'histoire de l'île, ses 24 communes, les « Ou té koné ? » et les portraits s'ouvriront bientôt.</p>
            <a className="btn" href="/decouvrir">Voir ce qui est ouvert</a>
          </section>
        ) : rub.id === "videos" ? <Videotheque videos={videos} enfants={enfants} />
          : rub.id === "carte" ? <CarteIle />
          : rub.id === "histoire" ? <Frise />
          : rub.id === "communes" ? <Communes />
          : rub.id === "kone" ? <Kone />
          : <Portraits />}

        <section className="section dc-quiz">
          <Ico n="question" t={40} />
          <div><b>Tu crois tout savoir sur l'île ?</b><span>Teste-toi avec le quiz Réunion.</span></div>
          <Link className="btn" href="/jeux/quiz">Jouer au quiz</Link>
        </section>
      </main>
      <NavBas />
    </>
  );
}
