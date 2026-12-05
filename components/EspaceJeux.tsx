import Link from "next/link";
import Ico from "@/components/Ico";
import Medaillon from "@/components/Medaillon";
import Carrousel from "@/components/Carrousel";
import PanneauLetchis from "@/components/PanneauLetchis";
import JeuxHorsLigne from "@/components/JeuxHorsLigne";
import { config } from "@/lib/config";
import {
  CATEGORIES_ESPACE, cartesDe, encoreDesJeux, nouveautes, urlsHorsLigne,
  type CarteJeuEspace, type CategorieEspace,
} from "@/lib/jeux/espace";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";

const ICO_ECOLE: Record<string, string> = {
  "mots-creoles": "bulles", paires: "cartes", sirandanes: "question", "qui-mange-qui": "gecko",
  chaine: "chaine", "vrai-faux": "coche", plantes: "feuille", volcan: "volcan", tisanerie: "kaz",
};

/** Une carte de jeu : sa capture d'écran si elle existe, sinon sa vignette, sinon son dessin. */
function CarteJeu({ c }: { c: CarteJeuEspace }) {
  return (
    <Link href={c.href} className="jeu-carte" aria-label={`${c.titre} : ${c.accroche}`}>
      <div className="jeu-visuel" style={{ background: c.fond }} aria-hidden>
        {c.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="jeu-photo" src={c.image} alt="" width={720} height={480} loading="lazy" />
        ) : c.vignette ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/jeux/fruits/${c.vignette}.webp`} alt="" width={120} height={120} loading="lazy" />
        ) : (
          <Ico n="jeux" t={72} className="jeu-ico" />
        )}
      </div>
      <div className="jeu-infos">
        <h3>{c.titre}{c.chantier && <span className="jeu-chantier">en chantier</span>}</h3>
        <p className="texte-doux">{c.accroche}</p>
        <span className="jeu-etiquette">Jouer</span>
      </div>
    </Link>
  );
}

function Rangee({ libelle, cartes }: { libelle: string; cartes: CarteJeuEspace[] }) {
  return (
    <Carrousel libelle={libelle}>
      <div className="jeux-rangee">{cartes.map((c) => <CarteJeu key={c.ref} c={c} />)}</div>
    </Carrousel>
  );
}

function Categorie({ cat, admin }: { cat: CategorieEspace; admin: boolean }) {
  const cartes = cartesDe(cat, admin);
  if (!cartes.length && !cat.liens?.length) return null;
  return (
    <section id={cat.id} className="section">
      <div className="bloc-editorial petit"><div className="eyebrow">{cat.sous}</div><h2>{cat.titre}</h2></div>
      {cat.liens && cat.liens.length > 0 && (
        <div className="jeux-liens">
          {cat.liens.map((l) => (
            <Link key={l.href} href={l.href} className="jeu-lien">
              <Ico n={l.ico} t={34} /><b>{l.titre}</b><small>{l.txt}</small>
            </Link>
          ))}
        </div>
      )}
      {cartes.length > 0 && <Rangee libelle={cat.titre} cartes={cartes} />}
    </section>
  );
}

/** L'ESPACE JEUX DE L'APP KWÉLAFÉ, tous les jeux réunis (fusion du 5 décembre 2026).
 *  Plus de séparation entre les jeux « éducatifs » et les jeux de Studio : tout est ici,
 *  rangé par catégorie, et un jeu tout neuf apparaît dans « Encore des jeux ». */
export default function EspaceJeux({ admin, eleve }: { admin: boolean; eleve?: boolean }) {
  const neufs = nouveautes(admin);
  const encore = encoreDesJeux(admin);
  const total = CATEGORIES_ESPACE.reduce((n, c) => n + cartesDe(c, admin).length, 0) + encore.length;

  return (
    <>
      <header className="entete entete-jeux">
        <div>
          <div className="sur-titre">Tous les jeux au même endroit</div>
          <h1>Jeux péi</h1>
          <p className="texte-doux">{total} jeux de La Réunion, les quiz et les jeux de l&apos;École compris. Tout est offert.</p>
        </div>
      </header>

      <nav className="portes-jeux" aria-label="Catégories de jeux">
        {CATEGORIES_ESPACE.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="porte-jeu" style={{ background: c.couleur }}>
            <Medaillon illu={c.illu} ico={c.ico} t={46} /><b>{c.titre}</b><small>{c.sous}</small>
          </a>
        ))}
        <a href="#ecole" className="porte-jeu" style={{ background: "linear-gradient(135deg,#ffd98a,#e08a00)" }}>
          <Medaillon illu="icon-jeux-educatifs" t={46} /><b>Jeux éducatifs</b><small>Les jeux de l&apos;École</small>
        </a>
      </nav>

      <PanneauLetchis />

      <div className="jeux-liens">
        <Link href="/jeux/album" className="jeu-lien">
          <Ico n="cartes" t={34} /><b>Mon album péi</b><small>Les cartes gagnées avec tes letchis.</small>
        </Link>
        {!eleve && (
          <Link href="/jeux/tour-ile" className="jeu-lien">
            <Ico n="carte" t={34} /><b>Mon tour de l&apos;île</b><small>Les 24 communes à ouvrir une à une.</small>
          </Link>
        )}
      </div>

      {neufs.length > 0 && (
        <section className="section">
          <div className="bloc-editorial petit"><div className="eyebrow">Les derniers arrivés</div><h2>Nouveau</h2></div>
          <Rangee libelle="Nouveau" cartes={neufs} />
        </section>
      )}

      <JeuxHorsLigne urls={urlsHorsLigne()} />

      {CATEGORIES_ESPACE.map((cat) => <Categorie key={cat.id} cat={cat} admin={admin} />)}

      <section id="ecole" className="section enf-apprendre">
        <div className="eyebrow"><Ico n="ecole" t={16} />Les jeux de l&apos;École</div>
        <h2>Neuf jeux pour apprendre.</h2>
        <p>Tirés de nos livres, utilisés en classe, ouverts à tout le monde et offerts.</p>
        <div className="enf-jeux">
          {JEUX_ECOLE.map((j) => (
            <Link key={j.id} href={`/ecole/jeux/${j.id}`} style={{ ["--c" as never]: j.couleur }}>
              <Medaillon illu={j.illu} ico={ICO_ECOLE[j.id] || "jeux"} t={56} className="ej-ico" /><b>{j.titre}</b><small>{j.desc}</small>
            </Link>
          ))}
        </div>
      </section>

      {encore.length > 0 && (
        <section id="encore" className="section">
          <div className="bloc-editorial petit"><div className="eyebrow">Pas encore rangés</div><h2>Encore des jeux</h2></div>
          <Rangee libelle="Encore des jeux" cartes={encore} />
        </section>
      )}

      <Link href="/enfants" className="encart-enfants">
        <div>
          <div className="eyebrow">Pour les plus petits</div>
          <h2>Le Coin des enfants</h2>
          <p>Coloriages, puzzles, premiers mots en créole, fabrique à zistoir : un espace rien que pour eux, plus simple et plus doux.</p>
        </div>
        <Ico n="enfants" t={54} className="ee-emoji" />
      </Link>

      <a href={config.studioAbonnementUrl} className="encart-studio">
        <div>
          <div className="eyebrow">Kwélafé Studio</div>
          <h2>Les jeux sont offerts. Vous pouvez les soutenir.</h2>
          <p>Chaque jeu est dessiné, programmé et testé ici, à La Réunion. Un coup de pouce mensuel paye les voix, les images et le temps passé, et garde tous les jeux gratuits pour les familles de l&apos;île.</p>
        </div>
        <Ico n="coeur" t={54} className="ee-emoji" />
      </a>
    </>
  );
}
