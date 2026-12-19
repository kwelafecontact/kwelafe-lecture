import Link from "next/link";
import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Carrousel from "@/components/Carrousel";
import QuiJoue from "@/components/QuiJoue";
import { Couverture } from "@/components/CarteLivre";
import { contexte } from "@/lib/contexte";
import { config } from "@/lib/config";
import { PRIX } from "@/lib/decouverte";
import { accesEnfants } from "@/lib/acces-enfants";
import { sansDoublon } from "@/lib/formats";
import { publicsDe } from "@/lib/organisation";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";
import { tirage, joursAvantMercredi } from "@/lib/rdv-mercredi";
import Ico from "@/components/Ico";
import Medaillon from "@/components/Medaillon";

const ICO_ECOLE: Record<string, string> = {
  "mots-creoles": "bulles", paires: "cartes", sirandanes: "question", "qui-mange-qui": "gecko",
  chaine: "chaine", "vrai-faux": "coche", plantes: "feuille", volcan: "volcan", tisanerie: "kaz",
};

type Porte = { href: string; c: string; img?: string; ico?: string; nom: string; txt: string; abo?: boolean };

// Le Coin est rangé en quatre grands gestes, comme dans les meilleures applis jeunesse :
// un enfant qui ne lit pas encore reconnaît le geste avant de reconnaître le mot.
const ZONES: { id: string; verbe: string; phrase: string; c: string; portes: Porte[] }[] = [
  {
    id: "ecouter", verbe: "Écouter", phrase: "Des mots et des histoires avec nos vraies voix.", c: "#1f6fb2",
    portes: [
      { href: "/enfants/ecouter", c: "#1f6fb2", ico: "tambour", nom: "Les mots à écouter", txt: "Touche un mot, entends-le en créole puis en français." },
      { href: "/enfants/creole", c: "#0f7c99", img: "/kwelafe/portes/porte-creole.webp", nom: "Mon premier créole", txt: "Les premiers mots, par thème, avec les images.", abo: true },
    ],
  },
  {
    id: "lire", verbe: "Lire", phrase: "Les livres Kwélafé, rangés par âge.", c: "#f2b705",
    portes: [
      { href: "/age", c: "#f2b705", img: "/kwelafe/portes/porte-lire.webp", nom: "Tous les livres", txt: "Pour les tout-petits, pour les 6-11 ans." },
    ],
  },
  {
    id: "jouer", verbe: "Jouer", phrase: "Des jeux péi, tous offerts.", c: "#2e9d4f",
    portes: [
      { href: "/jeux", c: "#2e9d4f", img: "/kwelafe/portes/porte-jouer.webp", nom: "Les jeux péi", txt: "Quiz, sirandanes, mots et jardin péi." },
      { href: "/jeux/famille", c: "#d6332a", img: "/kwelafe/portes/porte-famille.webp", nom: "En famille", txt: "À deux sur le même écran, ou tous ensemble." },
      { href: "/jeux/3d/pourquoi-enfants", c: "#e8a200", img: "/jeux-3d/pourquoi-enfants/vignette.webp", nom: "Poukwé ?", txt: "Les pourquoi des enfants, avec le paille-en-queue." },
      { href: "/jeux/3d/memory-faune-pei", c: "#3a8a6a", img: "/kwelafe/portes/porte-memory-faune.webp", nom: "Memory faune péi", txt: "Retrouve les paires de 37 bêtes de La Réunion." },
      { href: "/enfants/puzzle", c: "#9d4edd", img: "/kwelafe/portes/porte-puzzle.webp", nom: "Puzzles péi", txt: "Recompose les paysages de l'île." },
      { href: "/decouvrir?enfants=1", c: "#0f7c99", img: "/kwelafe/portes/porte-videos.webp", nom: "Vidéos", txt: "De courtes vidéos sur La Réunion." },
    ],
  },
  {
    id: "creer", verbe: "Créer", phrase: "Fabriquer quelque chose à soi.", c: "#f08a24",
    portes: [
      { href: "/enfants/coloriage", c: "#f08a24", img: "/kwelafe/portes/porte-colorier.webp", nom: "Coloriages péi", txt: "Choisis une couleur, touche le dessin." },
      { href: "/enfants/zistoir", c: "#7a2e8f", img: "/kwelafe/portes/porte-zistoir.webp", nom: "Fabrique à zistoir", txt: "Ton héros, ton lieu, ton objet : ton histoire.", abo: true },
    ],
  },
  {
    id: "apprendre", verbe: "Apprendre", phrase: "Comprendre son île, pas à pas.", c: "#1f8a7a",
    portes: [
      { href: "/enfants/mon-ile", c: "#1f8a7a", img: "/kwelafe/portes/porte-apprendre.webp", nom: "Mon île, pas à pas", txt: "Un chemin d'étapes, comme un jeu." },
    ],
  },
];

export const dynamic = "force-dynamic";
export const metadata = { title: "Coin des enfants · Kwélafé" };

export default async function CoinEnfants() {
  const { session, livres, acces, abonne } = await contexte({ suite: "/enfants" });
  const ouvert = accesEnfants(session, abonne);
  const pourEnfants = sansDoublon(livres, acces).filter((l) => l.univers !== "horreur" && publicsDe(l).some((p) => p === "tout-petits" || p === "enfants"));
  const petits = pourEnfants.filter((l) => publicsDe(l).includes("tout-petits"));
  const grands = pourEnfants.filter((l) => !publicsDe(l).includes("tout-petits"));

  // Le rendez-vous du mercredi : un livre, un jeu, une activité, qui changent tout seuls.
  const libres = pourEnfants.filter((l) => acces.get(l.id));
  const [livreRdv] = tirage(libres.length ? libres : pourEnfants, 1);
  const [jeuRdv] = tirage(JEUX_ECOLE, 1, 2);
  const ACTIVITES = [
    { href: "/enfants/coloriage", nom: "Un coloriage", txt: "Sors tes couleurs." },
    { href: "/enfants/puzzle", nom: "Un puzzle", txt: "Recompose un paysage." },
    { href: "/enfants/mon-ile", nom: "Une étape de « Mon île »", txt: "Avance sur le chemin." },
    { href: "/jeux/famille", nom: "Un jeu en famille", txt: "Appelle quelqu'un." },
    { href: "/enfants/ecouter", nom: "Des mots à écouter", txt: "Écoute et répète." },
  ];
  const [activiteRdv] = tirage(ACTIVITES, 1, 5);
  const jours = joursAvantMercredi();

  const Rayon = ({ ico, titre, liste }: { ico: string; titre: string; liste: typeof pourEnfants }) => liste.length ? (
    <>
      <h3 className="enf-titre"><Ico n={ico} t={22} />{titre}</h3>
      <Carrousel libelle={titre}>
        {liste.map((l) => <Link key={l.id} href={`/livre/${l.slug}`} className="car-livre"><Couverture livre={l} verrouille={!acces.get(l.id)} /><span>{l.titre}</span></Link>)}
      </Carrousel>
    </>
  ) : null;

  const Portes = ({ portes }: { portes: Porte[] }) => (
    <div className="zone-portes">
      {portes.map((p) => {
        const libre = ouvert || !p.abo;
        const dedans = (
          <>
            {p.img
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={p.img} alt="" width={84} height={84} />
              : <span className="zp-ico" style={{ background: p.c }}><Ico n={p.ico || "jouer"} t={40} /></span>}
            <b>{p.nom}{!libre && <span className="porte-cadenas" aria-hidden><Ico n="cadenas" t={13} /></span>}</b>
            <small>{p.txt}</small>
          </>
        );
        return libre
          ? <Link key={p.href} href={p.href} style={{ ["--c" as never]: p.c }}>{dedans}</Link>
          : <span key={p.href} className="porte-fermee" style={{ ["--c" as never]: p.c }}>{dedans}</span>;
      })}
    </div>
  );

  return (
    <>
      <main className="page page-enfants">
        <header className="hero-enfants">
          <div className="eyebrow">Coin des enfants</div>
          <h1>Grandir avec son île.</h1>
          <p>Écouter, lire, jouer, créer, apprendre. Sans publicité, et tout choisi par nous.</p>
        </header>

        <QuiJoue />

        <section className="rdv-mercredi">
          <div className="rdv-tete">
            <div>
              <div className="eyebrow"><Ico n="fete" t={16} />Le rendez-vous du mercredi</div>
              <h2>Ce que nous avons choisi cette semaine.</h2>
            </div>
            <span className="rdv-jours">{jours === 0 ? "Nouveau aujourd'hui" : jours === 1 ? "Du nouveau demain" : `Du nouveau dans ${jours} jours`}</span>
          </div>
          <div className="rdv-cartes">
            {livreRdv && (
              <Link href={`/livre/${livreRdv.slug}`} className="rdv-carte">
                <Couverture livre={livreRdv} verrouille={!acces.get(livreRdv.id)} />
                <div><small>Le livre</small><b>{livreRdv.titre}</b></div>
              </Link>
            )}
            {jeuRdv && (
              <Link href={`/ecole/jeux/${jeuRdv.id}`} className="rdv-carte rdv-simple" style={{ ["--c" as never]: jeuRdv.couleur }}>
                <span className="rdv-ico" style={jeuRdv.illu ? { background: "none" } : undefined}><Medaillon illu={jeuRdv.illu} ico={ICO_ECOLE[jeuRdv.id] || "jeux"} t={jeuRdv.illu ? 58 : 38} /></span>
                <div><small>Le jeu</small><b>{jeuRdv.titre}</b></div>
              </Link>
            )}
            {activiteRdv && (
              <Link href={activiteRdv.href} className="rdv-carte rdv-simple" style={{ ["--c" as never]: "#f08a24" }}>
                <span className="rdv-ico"><Ico n="palette" t={38} /></span>
                <div><small>L'activité</small><b>{activiteRdv.nom}</b></div>
              </Link>
            )}
          </div>
        </section>

        {!ouvert && (
          <section className="panneau panneau-couleur enf-abo">
            <h2>Presque tout le Coin est déjà ouvert</h2>
            <p style={{ margin: "8px 0 16px" }}>Les coloriages, les puzzles, les jeux péi, les vidéos et le chemin « Mon île, pas à pas » sont offerts, sans rien payer et sans carte bancaire. Deux ateliers s'ouvrent avec l'abonnement, « Mon premier créole » et la Fabrique à zistoir, en même temps que toute la bibliothèque, à partir de {PRIX.anParMois} par mois.</p>
            <div className="enf-abo-boutons">
              <Link className="btn" href="/enfants/mon-ile">Commencer, c’est offert</Link>
              <a className="btn secondaire" href={config.abonnementUrl}>Voir l'abonnement</a>
            </div>
          </section>
        )}

        {ZONES.map((z) => (
          <section key={z.id} id={z.id} className="zone-enf" style={{ ["--c" as never]: z.c }}>
            <div className="zone-tete">
              <h2>{z.verbe}</h2>
              <p>{z.phrase}</p>
            </div>
            <Portes portes={z.portes} />
            {z.id === "lire" && (
              <div className="zone-rayons">
                <Rayon ico="bebe" titre="Pour les tout-petits" liste={petits} />
                <Rayon ico="enfant" titre="Pour les 6-11 ans" liste={grands} />
              </div>
            )}
            {z.id === "apprendre" && (
              <div className="enf-jeux">
                {JEUX_ECOLE.map((j) => (
                  <Link key={j.id} href={`/ecole/jeux/${j.id}`} style={{ ["--c" as never]: j.couleur }}>
                    <Medaillon illu={j.illu} ico={ICO_ECOLE[j.id] || "jeux"} t={56} className="ej-ico" /><b>{j.titre}</b><small>{j.desc}</small>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}

        <section className="enf-parents">
          <h2><Ico n="parents" t={22} />Pour les parents</h2>
          <p>Pas de publicité, pas de fil qui défile sans fin, et aucun contenu choisi par une machine : chaque livre, chaque jeu et chaque activité du Coin vient de nos propres livres. Vous pouvez créer un profil par enfant, régler une pause écran et suivre les progrès.</p>
          <div className="enf-parents-liens">
            <Link className="btn" href="/parents"><Ico n="parents" t={18} />Espace parents</Link>
            <Link className="btn secondaire" href="/reglages"><Ico n="horloge" t={18} />Régler la pause écran</Link>
          </div>
        </section>
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
