import Link from "next/link";
import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Ico from "@/components/Ico";
import CarteJour from "@/components/CarteJour";
import MiniQuizJour from "@/components/MiniQuizJour";
import Partager from "@/components/Partager";
import { Couverture } from "@/components/CarteLivre";
import { contexte } from "@/lib/contexte";
import { config } from "@/lib/config";
import { PRIX } from "@/lib/decouverte";
import { sansDoublon } from "@/lib/formats";
import { zordiTous } from "@/lib/zordi";
import { sourceDessin } from "@/lib/coloriages";
import { activiteSemaine, coloriageSemaine, ficheSemaine, quizDuJour, rangDuJour } from "@/lib/gratuit";
import { extraitLivre } from "@/lib/decouverte";
import { UNIVERS } from "@/lib/config";
import { bandeauNoelVisible } from "@/lib/noel";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Gratuit chaque jour · Kwélafé",
  description: "Une sirandane, un mot créole, un lieu à deviner, un quiz, un coloriage : du contenu offert chaque jour, sans compte et sans carte bancaire.",
};

// Ce qui est ouvert à tout le monde dans l'app, sans abonnement. Cette liste doit rester
// exacte : une promesse fausse coûte plus cher qu'une porte fermée.
const OUVERT: { href: string; ico: string; titre: string; sous: string }[] = [
  { href: "/jeux/mots-fleches", ico: "grille", titre: "Mo fléshé", sous: "Huit grilles de mots fléchés en créole" },
  { href: "/jeux/quiz", ico: "de", titre: "Quiz péi", sous: "Des centaines de questions, six thèmes" },
  { href: "/enfants/coloriage", ico: "palette", titre: "Les coloriages", sous: "Treize dessins de l'île à remplir" },
  { href: "/enfants/apprendre", ico: "feuille", titre: "Les fiches de l'île", sous: "Le volcan, les animaux, les objets lontan" },
  { href: "/jeux#ecole", ico: "jeux", titre: "Les neuf jeux de l'École", sous: "Chaîne alimentaire, vrai ou faux, plantes péi" },
  { href: "/decouvrir", ico: "videos", titre: "Les vidéos et la carte", sous: "Documentaires et carte de La Réunion" },
];

export default async function PageGratuit() {
  const { livres, acces, abonne } = await contexte({ ouvert: true });
  const jours = zordiTous();
  const quiz = quizDuJour();
  const dessin = coloriageSemaine();
  const fiche = ficheSemaine();
  const activite = activiteSemaine();

  // L'extrait offert du jour. Seuls les livres qui ont vraiment des pages ouvertes entrent dans
  // le tirage : on ne met pas en avant un livre qui renverrait vers une porte fermée.
  const ouverts = sansDoublon(livres, acces).filter((l) => extraitLivre(l.slug) > 0);
  const extrait = ouverts.length > 0 ? ouverts[rangDuJour(ouverts.length)] : null;
  const rayon = extrait ? UNIVERS.find((u) => u.id === extrait.univers) : undefined;
  const pages = extrait ? extraitLivre(extrait.slug) : 0;

  return (
    <>
      <main className="page page-gratuit">
        <header className="gr-entete">
          <div>
            <div className="eyebrow">Sans compte et sans carte bancaire</div>
            <h1>Gratuit chaque jour.</h1>
            <p>
              Une sirandane, un mot créole, un lieu à deviner, une chose étonnante sur l'île et cinq questions :
              c'est offert, tous les jours, à tout le monde. Revenez demain, ce ne sera plus le même.
            </p>
          </div>
          <Ico n="fete" t={64} className="gr-entete-ico" />
        </header>

        <section className="section">
          <div className="bloc-editorial petit">
            <div className="eyebrow">Aujourd'hui</div>
            <h2>Les quatre rendez-vous du jour</h2>
            <p className="texte-doux">Tirés des livres Kwélafé. Partagez-les à qui vous voulez.</p>
          </div>
          <div className="gr-cartes">{jours.map((z) => <CarteJour key={z.type} z={z} />)}</div>
        </section>

        {quiz.length > 0 && (
          <section className="section">
            <div className="bloc-editorial petit">
              <div className="eyebrow"><Ico n="de" t={15} /> Le mini-quiz du jour</div>
              <h2>Cinq questions, cinq thèmes</h2>
            </div>
            <MiniQuizJour questions={quiz} />
          </section>
        )}

        {extrait && (
          <section className="section">
            <div className="bloc-editorial petit">
              <div className="eyebrow">{rayon ? rayon.nom : "La bibliothèque"}</div>
              <h2>L'extrait offert du jour</h2>
            </div>
            <div className="gr-extrait">
              <Couverture livre={extrait} />
              <div>
                <h3>{extrait.titre}</h3>
                {extrait.resume && <p>{extrait.resume}</p>}
                <p className="gr-promesse"><Ico n="coche" t={15} /> Les {pages} premières pages sont offertes, sans compte et sans carte bancaire.</p>
                <Link className="btn" href={`/lire/${extrait.slug}`}>Lire maintenant</Link>
              </div>
            </div>
          </section>
        )}

        <section className="section gr-deux">
          <div className="gr-bloc gr-coloriage">
            <div className="eyebrow"><Ico n="palette" t={15} /> Le coloriage de la semaine</div>
            <h3>{dessin.titre}</h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dessin.vignette || sourceDessin(dessin)} alt={dessin.titre} loading="lazy" />
            {dessin.legende && <p>{dessin.legende}</p>}
            <Link className="btn" href={`/enfants/coloriage?d=${dessin.id}`}>Le colorier</Link>
          </div>

          <div className="gr-bloc gr-activite">
            <div className="eyebrow"><Ico n="famille" t={15} /> L'activité en famille</div>
            <h3>{activite.titre}</h3>
            <p>{activite.texte}</p>
            <div className="gr-activite-bas">
              {activite.lien && <Link className="lien" href={activite.lien.href}>{activite.lien.nom} ›</Link>}
              <Partager texte={`Activité en famille · ${activite.titre}\n${activite.texte}`} />
            </div>
          </div>
        </section>

        <section className="section">
          <div className="bloc-editorial petit">
            <div className="eyebrow"><Ico n="feuille" t={15} /> La fiche de la semaine</div>
            <h2>{fiche.titre}</h2>
            <p className="texte-doux">{fiche.intro}</p>
          </div>
          <div className="gr-fiche">
            {fiche.fiches.slice(0, 4).map((f) => (
              <div key={f.titre} className="gr-fiche-item">
                {f.illu
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={f.illu} alt="" width={48} height={48} loading="lazy" />
                  : <span className="gr-fiche-emoji" aria-hidden="true">{f.emoji}</span>}
                <div><b>{f.titre}</b><p>{f.texte}</p></div>
              </div>
            ))}
          </div>
          <Link className="btn secondaire gr-suite" href="/enfants/apprendre">Les six fiches en entier, et le quiz</Link>
        </section>

        <section className="section">
          <div className="bloc-editorial petit">
            <div className="eyebrow">Toujours ouvert</div>
            <h2>Ce qui ne demande pas d'abonnement</h2>
          </div>
          <nav className="gr-ouvert" aria-label="Contenus ouverts à tous">
            {bandeauNoelVisible() && (
              <Link href="/noel" className="gr-ouvert-carte">
                <span className="gr-ouvert-ico"><Ico n="lampion" t={26} /></span>
                <b>Kalandriyé Kwélafé</b>
                <small>Une case par jour jusqu'au 24 décembre</small>
              </Link>
            )}
            {OUVERT.map((o) => (
              <Link key={o.href + o.titre} href={o.href} className="gr-ouvert-carte">
                <span className="gr-ouvert-ico"><Ico n={o.ico} t={26} /></span>
                <b>{o.titre}</b>
                <small>{o.sous}</small>
              </Link>
            ))}
          </nav>
        </section>

        {!abonne && (
          <section className="section panneau panneau-couleur gr-abo">
            <h2>Et pour tout le reste ?</h2>
            <p>
              Toute la bibliothèque, tous les jeux, les fiches pédagogiques, la progression gardée,
              les profils de la famille : vos 7 premiers jours sont offerts, puis {PRIX.mois} par mois
              ({PRIX.anParMois} par mois avec l'abonnement annuel). Annulable quand vous voulez.
            </p>
            <a className="btn" href={config.abonnementUrl}>Commencer mes 7 jours</a>
          </section>
        )}

        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
