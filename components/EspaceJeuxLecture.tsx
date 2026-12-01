import Link from "next/link";
import Ico from "@/components/Ico";
import Medaillon from "@/components/Medaillon";
import Carrousel from "@/components/Carrousel";
import { config } from "@/lib/config";
import { CATEGORIES_JEUX } from "@/lib/jeux/educatifs";
import { fiche } from "@/lib/jeux/catalogue";
import { jeu3d } from "@/lib/jeux/jeux3d";
import { jeuPublie } from "@/lib/jeux/publies";
import { jeuGratuit } from "@/lib/jeux/gratuits";
import { ICO_JEU } from "@/lib/jeux/icones";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";

const ICO_ECOLE: Record<string, string> = {
  "mots-creoles": "bulles", paires: "cartes", sirandanes: "question", "qui-mange-qui": "gecko",
  chaine: "chaine", "vrai-faux": "coche", plantes: "feuille", volcan: "volcan", tisanerie: "kaz",
};

type Carte = { href: string; titre: string; txt: string; ico: string; image?: string; fond?: string; vignette?: string; ouvert: boolean; admin?: boolean };

/** Une fiche de jeu, qu'elle vienne du catalogue 2D, des jeux 3D, ou d'une page à part. */
function carte(ref: string, acces: boolean, admin: boolean): Carte | null {
  const troisD = ref.startsWith("3d:");
  const id = troisD ? ref.slice(3) : ref;
  if (!admin && !jeuPublie(id, troisD)) return null;
  const j = troisD ? jeu3d(id) : fiche(id);
  if (!j) return null;
  return {
    href: troisD ? `/jeux/3d/${id}` : `/jeux/${id}`,
    titre: j.titre, txt: j.accroche, ico: ICO_JEU[id] || "jeux",
    image: j.image, fond: j.fond, vignette: troisD ? undefined : (j as { vignette?: string }).vignette,
    ouvert: acces || jeuGratuit(id, troisD),
    admin: !jeuPublie(id, troisD),
  };
}

function CarteJeu({ c }: { c: Carte }) {
  const dedans = (
    <>
      <div className="jeu-visuel" style={{ background: c.fond }} aria-hidden>
        {c.image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img className="jeu-photo" src={c.image} alt="" width={720} height={480} loading="lazy" />
          : c.vignette
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={`/jeux/fruits/${c.vignette}.webp`} alt="" width={120} height={120} loading="lazy" />
            : <Ico n={c.ico} t={72} className="jeu-ico" />}
      </div>
      {!c.ouvert && <span className="jeu-cadenas" aria-hidden><Ico n="cadenas" t={17} /></span>}
      <div className="jeu-infos">
        <h3>{c.titre}{c.admin && <span className="jeu-chantier">en chantier</span>}</h3>
        <p className="texte-doux">{c.txt}</p>
        <span className={"jeu-etiquette" + (c.ouvert ? "" : " verrou")}>{c.ouvert ? "Jouer" : "Essayer 7 jours"}</span>
      </div>
    </>
  );
  return c.ouvert
    ? <Link href={c.href} className="jeu-carte" aria-label={`${c.titre} : ${c.txt}`}>{dedans}</Link>
    : <a href={config.abonnementUrl} className="jeu-carte inactive" aria-label={`${c.titre}, réservé aux abonnés. Essayer 7 jours`}>{dedans}</a>;
}

/** L'espace Jeux de l'app de lecture : quiz, mots, jardin, patrimoine et jeux de l'École.
 *  Les jeux d'arcade sont dans Kwélafé Studio, avec son propre abonnement. */
export default function EspaceJeuxLecture({ acces, admin }: { acces: boolean; admin: boolean }) {
  return (
    <>
      <header className="entete entete-jeux">
        <div>
          <div className="sur-titre">Apprendre en s'amusant</div>
          <h1>Jeux péi</h1>
        </div>
      </header>

      <nav className="portes-jeux" aria-label="Types de jeux">
        {CATEGORIES_JEUX.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="porte-jeu" style={{ background: c.couleur }}>
            <Medaillon illu={c.illu} ico={c.ico} t={46} /><b>{c.titre}</b><small>{c.sous}</small>
          </a>
        ))}
        <a href="#ecole" className="porte-jeu" style={{ background: "linear-gradient(135deg,#ffd98a,#e08a00)" }}>
          <Medaillon illu="icon-jeux-educatifs" t={46} /><b>Jeux éducatifs</b><small>Les jeux de l'École</small>
        </a>
      </nav>

      {CATEGORIES_JEUX.map((cat) => {
        const cartes = (cat.jeux || []).map((r) => carte(r, acces, admin)).filter((c): c is Carte => !!c);
        if (!cartes.length && !cat.liens?.length) return null;
        return (
          <section key={cat.id} id={cat.id} className="section">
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
            {cartes.length > 0 && (
              <Carrousel libelle={cat.titre}><div className="jeux-rangee">
                {cartes.map((c) => <CarteJeu key={c.href} c={c} />)}
              </div></Carrousel>
            )}
          </section>
        );
      })}

      <section id="ecole" className="section enf-apprendre">
        <div className="eyebrow"><Ico n="ecole" t={16} />Les jeux de l'École</div>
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

      <a href={config.studioAbonnementUrl} className="encart-studio">
        <div>
          <div className="eyebrow">Kwélafé Studio</div>
          <h2>Les jeux d'arcade sont là-bas.</h2>
          <p>Fusion péi, 2048 péi, Bazar Krush, Ramasse les letchis, Koup Koup, le marché des jus, le volcan : tous les jeux pour jouer longtemps, dans leur propre application.</p>
        </div>
        <Ico n="jouer" t={54} className="ee-emoji" />
      </a>

      <Link href="/enfants" className="encart-enfants">
        <div><div className="eyebrow">Pour les plus petits</div><h2>Le Coin des enfants</h2><p>Coloriages, puzzles, premiers mots en créole, fabrique à zistoir : un espace rien que pour eux, plus simple et plus doux.</p></div>
        <Ico n="enfants" t={54} className="ee-emoji" />
      </Link>
    </>
  );
}
