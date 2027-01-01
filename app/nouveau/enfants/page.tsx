import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { sansDoublon } from "@/lib/formats";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS } from "@/lib/v2/scenes";
import "./enfants.css";
import BarreBasse from "@/components/v2/BarreBasse";
import { Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coin des enfants · Kwélafé" };

const ETAPES = [
  { n: 1, nom: "Mes zistoir", consigne: "Écoute et lis des histoires", href: "/enfants/zistoir", image: "/kwelafe/portes/porte-zistoir.webp", couleur: "#295c48", x: 26, y: 40 },
  { n: 2, nom: "Découvre l'île", consigne: "Suis le chemin, île pas à pas", href: "/nouveau/ile?retour=/nouveau/enfants", image: "/kwelafe/lieux-photos/volcan.webp", couleur: "#b84d2e", x: 77, y: 77 },
  { n: 3, nom: "Livres jeunesse", consigne: "Choisis un livre pour toi", href: "/univers/jeunesse?retour=/nouveau/enfants", image: "/kwelafe/portes/porte-lire.webp", couleur: "#6949a0", x: 64, y: 28 },
];


type Carte = { href: string; nom: string; sous: string; img?: string; illu?: string };
const P = "/kwelafe/portes/";
const SECTIONS: { id: string; titre: string; phrase: string; c: string; cartes: Carte[] }[] = [
  { id: "creer", titre: "Je crée", phrase: "Des couleurs, des histoires, des paysages.", c: "#f0620f", cartes: [
    { href: "/enfants/coloriage", nom: "Mes coloriages", sous: "Choisis une couleur, touche le dessin.", img: P + "porte-colorier.webp" },
    { href: "/enfants/zistoir", nom: "Ma zistoir", sous: "Ton héros, ton lieu, ton objet.", img: P + "porte-zistoir.webp" },
    { href: "/enfants/puzzle", nom: "Mes puzzles péi", sous: "Recompose les paysages de l'île.", img: P + "porte-puzzle.webp" },
  ] },
  { id: "ecouter", titre: "J'écoute", phrase: "Des mots créoles et des histoires.", c: "#1a7fd0", cartes: [
    { href: "/enfants/ecouter", nom: "Les mots à écouter", sous: "Touche un mot, entends-le.", img: P + "porte-creole.webp" },
    { href: "/nouveau/enfants/creole", nom: "Mes mots créoles", sous: "Apprends tes premiers mots.", img: P + "porte-apprendre.webp" },
    { href: "/enfants/zistoir", nom: "Les zistoir", sous: "Écoute et lis des histoires.", img: P + "porte-lire.webp" },
  ] },
  { id: "jouer", titre: "Je joue", phrase: "Des jeux pour rire et pour apprendre.", c: "#1fa653", cartes: [
    ...JEUX_ECOLE.slice(0, 5).map((j) => ({ href: `/ecole/jeux/${j.id}`, nom: j.titre, sous: j.desc.replace(/\s*\([^)]*\)\s*$/, ""), illu: j.illu })),
    { href: "/decouvrir?enfants=1", nom: "Les vidéos", sous: "De courtes vidéos sur l'île.", img: P + "porte-videos.webp" },
  ] },
  { id: "moi", titre: "Mon coin à moi", phrase: "Tout ce que j'ai commencé.", c: "#c98a00", cartes: [
    { href: "/enfants/coloriage", nom: "Mes dessins gardés", sous: "Retrouve tes coloriages.", img: P + "porte-colorier.webp" },
    { href: "/enfants/mon-ile", nom: "Mon île, pas à pas", sous: "Continue ton chemin.", img: P + "porte-apprendre.webp" },
    { href: "/nouveau/mon-espace", nom: "Mes livres", sous: "Reprends ta lecture.", img: P + "porte-lire.webp" },
  ] },
];

export default async function PortailEnfants() {
  const { livres, acces } = await contexte();
  const jeunesse = sansDoublon(livres, acces).filter((l) => l.univers === "jeunesse").slice(0, 10);
  return (
    <div className="ce-monde">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap" />
      <i className="ce-soleil" aria-hidden="true" />
      <i className="ce-nuage ce-n1" aria-hidden="true" />
      <i className="ce-nuage ce-n2" aria-hidden="true" />
      <i className="ce-nuage ce-n3" aria-hidden="true" />

      <header className="ce-haut2">
        <Link href="/nouveau" className="ce-rond2" aria-label="Retour à l'accueil"><span style={{ display: "grid", transform: "scaleX(-1)" }}><IcoV2 n="fleche" t={22} c="#fff" /></span></Link>
        <span className="ce-marque">Kwélafé · Marmay</span>
        <Link href="/parents" className="ce-rond2" aria-label="Espace parents, protégé"><IcoV2 n="cadenas" t={20} c="#fff" /></Link>
      </header>

      <section className="ce-accueil2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ce-mascotte" src="/apprendre/mascotte-detouree.webp" alt="" width={150} height={135} />
        <div className="ce-bulle"><h1>Bonzour !</h1><p>Qu'est-ce qu'on fait aujourd'hui ?</p></div>
      </section>

      {/* Les trois grandes étapes, tout en haut : faciles à toucher */}
      <div className="ce-portails">
        {ETAPES.map((e) => (
          <Link key={e.n} href={e.href} className={`ce-portail ce-t${e.n}`}>
            <span className="ce-etoile" aria-hidden="true">{e.n}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.image} alt="" width={120} height={120} loading="lazy" />
            <span className="ce-portail-texte"><b>{e.nom}</b><small>{e.consigne}</small></span>
            <span className="ce-jouer" aria-hidden="true"><IcoV2 n="fleche" t={26} c="#fff" /></span>
          </Link>
        ))}
      </div>

      <h2 className="ce-titre-carte">Le chemin de l'île</h2>

      {/* La carte : trois étapes, un chemin */}
      <section className="ce-carte" aria-label="Le chemin des enfants">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kwelafe/carte-reunion.webp" alt="" width={1000} height={862} />
        <svg viewBox="0 0 100 86" preserveAspectRatio="none" aria-hidden="true">
          <path d="M26 36 C 30 62, 34 70, 40 72 S 66 74, 74 66 S 72 34, 64 24" fill="none" stroke="#fffdf3" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="0.1 3" />
        </svg>
        {ETAPES.map((e) => (
          <Link key={e.n} href={e.href} className="ce-pin" style={{ left: e.x + "%", top: e.y + "%", ["--c" as never]: e.couleur }} aria-label={`Étape ${e.n} : ${e.nom}`}>
            <b>{e.n}</b><span>{e.nom}</span>
          </Link>
        ))}
        <span className="ce-depart">Départ</span>
      </section>

      {jeunesse.length > 0 && (
        <main className="v2-lecture">
          <section className="lire-etagere" style={{ ["--c" as never]: COULEURS.vegetal }} aria-label="Les livres jeunesse">
            <div className="lire-etagere-tete"><h2>Les livres jeunesse</h2><Link href="/univers/jeunesse?retour=/nouveau/enfants">Tout voir <span aria-hidden="true">→</span></Link></div>
            <div className="lire-rang">
              {jeunesse.map((l) => (
                <Link key={l.id} href={`/nouveau/livre/${l.slug}?retour=/nouveau/enfants`} className="lire-couv" aria-label={titreLivreAffiche(l)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={140} height={210} loading="lazy" />
                  <span>{titreLivreAffiche(l)}</span>
                </Link>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* Les rayons du Coin : créer, écouter, jouer, mon coin */}
      {SECTIONS.map((z) => (
        <section key={z.id} id={z.id} className="ce-rayon" style={{ ["--c" as never]: z.c }} aria-label={z.titre}>
          <h2 className="ce-rayon-titre">{z.titre}<small>{z.phrase}</small></h2>
          <div className="ce-rayon-cartes">
            {z.cartes.map((k) => (
              <Link key={z.id + k.href + k.nom} href={k.href} className="ce-mini">
                {k.illu
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={`/pictos/jeux/${k.illu}.webp`} alt="" width={84} height={84} loading="lazy" />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={k.img} alt="" width={84} height={84} loading="lazy" />}
                <span><b>{k.nom}</b><small>{k.sous}</small></span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <div className="ce-aussi">
        <Link href="/enfants/coloriage" style={{ ["--c" as never]: COULEURS.prune }}>Mes coloriages</Link>
        <Link href="/nouveau/enfants/creole" style={{ ["--c" as never]: COULEURS.ocre }}>Mes mots créoles</Link>
      </div>

      <Bande href="/enfants" nom="Le rendez-vous du mercredi" sous="Un livre et une activité, qui changent chaque semaine"
        image="/visuels/coin-enfants.webp" couleur={COULEURS.prune} haute />
      <Bande href="/enfants/ecouter" nom="Les mots à écouter" sous="Touche un mot, entends-le en créole"
        image="/kwelafe/portes/porte-creole.webp" couleur={COULEURS.vegetal} picto haute />

      <BarreBasse ici="/nouveau/enfants" />
    </div>
  );
}
