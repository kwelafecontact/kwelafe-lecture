import Link from "next/link";
import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Carrousel from "@/components/Carrousel";
import JeuxHorsLigne from "@/components/JeuxHorsLigne";
import { contexte } from "@/lib/contexte";
import { config } from "@/lib/config";
import { CATALOGUE } from "@/lib/jeux/catalogue";
import { JEUX_3D } from "@/lib/jeux/jeux3d";
import { jeuGratuit } from "@/lib/jeux/gratuits";
import { jeuPublie } from "@/lib/jeux/publies";
import { ICO_JEU, FAMILLES_3D } from "@/lib/jeux/icones";
import Ico from "@/components/Ico";
import PanneauLetchis from "@/components/PanneauLetchis";
import EspaceJeuxLecture from "@/components/EspaceJeuxLecture";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jeux · Kwélafé" };

/** Visuel d'un jeu : sa capture si elle existe, sinon sa vignette, sinon son icône dessinée. */
function Visuel({ j }: { j: { id: string; fond?: string; image?: string; vignette?: string; emoji?: string } }) {
  return (
    <div className="jeu-visuel" style={{ background: j.fond }} aria-hidden>
      {j.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="jeu-photo" src={j.image} alt="" width={720} height={480} loading="lazy" />
      ) : j.vignette ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/jeux/fruits/${j.vignette}.webp`} alt="" width={120} height={120} />
      ) : (
        <Ico n={ICO_JEU[j.id] || "jeux"} t={76} className="jeu-ico" />
      )}
    </div>
  );
}

function CarteJeu({ j, lien, ouvert, offert }: {
  j: { id: string; titre: string; accroche: string; fond?: string; image?: string; vignette?: string; emoji?: string };
  lien: string; ouvert: boolean; offert?: boolean;
}) {
  const contenu = (
    <>
      <Visuel j={j} />
      {!ouvert && <span className="jeu-cadenas" aria-hidden><Ico n="cadenas" t={17} /></span>}
      <div className="jeu-infos">
        <h3>{j.titre}</h3>
        <p className="texte-doux">{j.accroche}</p>
        <span className={"jeu-etiquette" + (ouvert ? "" : " verrou")}>
          {ouvert ? (offert ? "Offert · Jouer" : "Jouer") : "Essayer 7 jours"}
        </span>
      </div>
    </>
  );
  return ouvert
    ? <Link href={lien} className="jeu-carte" aria-label={`${j.titre} : ${j.accroche}`}>{contenu}</Link>
    : <a href={config.abonnementUrl} className="jeu-carte inactive" aria-label={`${j.titre}, réservé aux abonnés. Essayer 7 jours`}>{contenu}</a>;
}

export default async function PageJeux() {
  const { session, abonne } = await contexte();
  const acces = abonne || session.admin || config.demo;

  // L'app de lecture garde seulement les jeux qui apprennent quelque chose : quiz, mots,
  // jardin, patrimoine et jeux de l'École. Les jeux d'arcade sont dans Kwélafé Studio.
  if (!config.studio) {
    return (
      <>
        <main className="page">
          <EspaceJeuxLecture acces={acces} admin={!!session.admin} />
          <LienSite />
        </main>
        <NavBas />
      </>
    );
  }

  // Seuls les jeux publiés sont montrés ; l'éditeur voit aussi ceux en chantier pour les tester
  const visible2D = CATALOGUE.filter((j) => session.admin || jeuPublie(j.id));
  const visible3D = JEUX_3D.filter((j) => session.admin || jeuPublie(j.id, true));
  const classes3D = FAMILLES_3D.map(([titre, sous, ids]) => ({
    titre, sous,
    jeux: ids.map((id) => visible3D.find((j) => j.id === id)).filter((j): j is (typeof JEUX_3D)[number] => !!j),
  }));
  const rangees3D = visible3D.filter((j) => !FAMILLES_3D.some(([, , ids]) => ids.includes(j.id)));

  return (
    <>
      <main className="page">
        <header className="entete entete-jeux">
          <div>
            <div className="sur-titre">Apprendre en s'amusant</div>
            <h1>Jeux péi</h1>
          </div>
        </header>

        <nav className="portes-jeux" aria-label="Types de jeux">
          <a href="#mini-jeux" className="porte-jeu" style={{ background: "linear-gradient(135deg,#ffb08a,#e8283a)" }}><Ico n="jeux" t={34} /><b>Mini-jeux</b><small>Fruits, mots, lieux</small></a>
          <Link href="/jeux/quiz" className="porte-jeu" style={{ background: "linear-gradient(135deg,#8fe0ff,#1e6ec8)" }}><Ico n="question" t={34} /><b>Quiz</b><small>Teste tes connaissances</small></Link>
          <Link href="/jeux/famille" className="porte-jeu" style={{ background: "linear-gradient(135deg,#bff0a8,#2f9a4a)" }}><Ico n="famille" t={34} /><b>En famille</b><small>Quiz et Dévine vite !</small></Link>
        </nav>

        <PanneauLetchis />

        <JeuxHorsLigne urls={visible2D.filter((j) => !j.troisD && (acces || jeuGratuit(j.id))).map((j) => `/jeux/${j.id}`)} />

        {!acces && (
          <section className="panneau panneau-couleur" style={{ marginBottom: 24, textAlign: "center" }}>
            <h2>Les jeux s'ouvrent avec l'abonnement</h2>
            <p style={{ margin: "8px 0 16px" }}>Ils sortent tous des livres Kwélafé : les fruits péi, les mots créoles, le volcan, la vanille. Essaie 7 jours gratuitement : tous les jeux, toute la bibliothèque et le Coin des enfants, et tu peux arrêter avant le premier paiement.</p>
            <div className="enf-abo-boutons">
              <a className="btn" href={config.abonnementUrl}>Essayer 7 jours</a>
              <Link className="btn secondaire" href="/">Lire les premières pages d'un livre</Link>
            </div>
          </section>
        )}

        {classes3D.map(({ titre, sous, jeux }) => jeux.length > 0 && (
          <section key={titre} className="section">
            <div className="bloc-editorial petit"><div className="eyebrow">En 3D · {sous}</div><h2>{titre}</h2></div>
            <Carrousel libelle={titre}><div className="jeux-rangee">
              {jeux.map((j) => (
                <CarteJeu key={j.id} j={j} lien={`/jeux/3d/${j.id}`} ouvert={acces || jeuGratuit(j.id, true)} offert={jeuGratuit(j.id, true)} />
              ))}
            </div></Carrousel>
          </section>
        ))}

        {([["fruits", "Fruits et légumes péi", "Reconnaître, trier, récolter"], ["reunion", "Jeux de La Réunion", "L'île, ses lieux et ses mots"], ["memoire", "Mémoire et transmission", "Ce que les gramoun nous ont laissé"]] as const).map(([serie, titre, sous], i) => {
          const jeux = visible2D.filter((j) => j.serie === serie);
          if (!jeux.length) return null;
          return (
            <section key={serie} id={i === 0 ? "mini-jeux" : undefined} className="section">
              <div className="bloc-editorial petit"><div className="eyebrow">{sous}</div><h2>{titre}</h2></div>
              <Carrousel libelle={titre}><div className="jeux-rangee">
                {jeux.map((j) => (
                  <CarteJeu key={j.id} j={j} lien={`/jeux/${j.id}`} ouvert={acces || jeuGratuit(j.id)} />
                ))}
              </div></Carrousel>
            </section>
          );
        })}

        {rangees3D.length > 0 && (
          <section className="section">
            <div className="bloc-editorial petit"><div className="eyebrow">En 3D</div><h2>Encore des jeux</h2></div>
            <Carrousel libelle="Encore des jeux"><div className="jeux-rangee">
              {rangees3D.map((j) => (
                <CarteJeu key={j.id} j={j} lien={`/jeux/3d/${j.id}`} ouvert={acces || jeuGratuit(j.id, true)} offert={jeuGratuit(j.id, true)} />
              ))}
            </div></Carrousel>
          </section>
        )}

        <Link href="/enfants" className="encart-enfants">
          <div><div className="eyebrow">Pour les plus petits</div><h2>Les jeux des enfants</h2><p>Coloriages, puzzles, premiers mots en créole, fabrique à zistoir : un espace rien que pour eux, plus simple et plus doux.</p></div>
          <Ico n="enfants" t={54} className="ee-emoji" />
        </Link>

        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
