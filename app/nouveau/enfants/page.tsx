import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { motDuJour } from "@/lib/v2/mot-du-jour";
import { urlCouverture } from "@/lib/cf";
import { sansDoublon } from "@/lib/formats";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS } from "@/lib/v2/scenes";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import { Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coin des enfants · Kwélafé" };

const ETAPES = [
  { n: 1, nom: "Mes zistoir", consigne: "Écoute et lis des histoires", href: "/enfants/zistoir", image: "/kwelafe/portes/porte-zistoir.webp", couleur: "#295c48", x: 26, y: 40 },
  { n: 2, nom: "Mes jeux", consigne: "Joue et gagne des étoiles", href: "/nouveau/jeux?retour=/nouveau/enfants", image: "/kwelafe/portes/porte-puzzle.webp", couleur: "#0c7169", x: 40, y: 83 },
  { n: 3, nom: "Découvre l'île", consigne: "Suis le chemin, île pas à pas", href: "/nouveau/ile?retour=/nouveau/enfants", image: "/kwelafe/lieux-photos/volcan.webp", couleur: "#b84d2e", x: 77, y: 77 },
  { n: 4, nom: "Livres jeunesse", consigne: "Choisis un livre pour toi", href: "/univers/jeunesse?retour=/nouveau/enfants", image: "/kwelafe/portes/porte-lire.webp", couleur: "#6949a0", x: 64, y: 28 },
];

export default async function PortailEnfants() {
  const { livres, acces } = await contexte();
  const mot = motDuJour();
  const jeunesse = sansDoublon(livres, acces).filter((l) => l.univers === "jeunesse").slice(0, 10);
  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/ouest.webp" ton="brume" surtitre="LE COIN DES ENFANTS"
        titre="Lire, jouer, grandir ensemble" sous="Quatre étapes pour explorer l'île." retour="/nouveau" droite={
          <Link href="/parents" className="v2-rond" aria-label="Espace parents, protégé">
            <IcoV2 n="cadenas" t={17} c="#18432d" />
          </Link>
        } />

      <div className="v2-enfants-fond">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ce-mascotte-salue" src="/apprendre/mascotte/salue.webp" alt="" width={86} height={86} />
      <p className="ce-consigne"><b>Suis le chemin !</b> Touche un numéro sur la carte, ou une grande carte en dessous.</p>

      {/* La carte : quatre étapes, un chemin */}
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

      {/* Les quatre portails */}
      <div className="ce-portails">
        {ETAPES.map((e) => (
          <Link key={e.n} href={e.href} className="ce-portail" style={{ ["--c" as never]: e.couleur }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.image} alt="" width={120} height={120} loading="lazy" />
            <span className="ce-portail-texte"><i>Étape {e.n}</i><b>{e.nom}</b><small>{e.consigne}</small></span>
            <span className="ce-portail-fleche" aria-hidden="true"><IcoV2 n="fleche" t={18} c="#fff" /></span>
          </Link>
        ))}
      </div>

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

      <div className="ce-motjour">
        <span aria-hidden="true">🎨</span>
        <div><b>LE MOT DU JOUR</b>
        <p><strong>« {mot.kr} »</strong> : {mot.fr}. Dis-le autour de toi aujourd&apos;hui !</p></div>
      </div>

      <div className="ce-aussi">
        <Link href="/enfants/coloriage" style={{ ["--c" as never]: COULEURS.prune }}>Mes coloriages</Link>
        <Link href="/nouveau/enfants/creole" style={{ ["--c" as never]: COULEURS.ocre }}>Mes mots créoles</Link>
      </div>

      </div>

      <Bande href="/enfants" nom="Le rendez-vous du mercredi" sous="Un livre, un jeu, une activité, qui changent chaque semaine"
        image="/visuels/coin-enfants.webp" couleur={COULEURS.prune} haute />
      <Bande href="/enfants/ecouter" nom="Les mots à écouter" sous="Touche un mot, entends-le en créole"
        image="/kwelafe/portes/porte-creole.webp" couleur={COULEURS.vegetal} picto haute />

      <BarreBasse ici="/nouveau/enfants" />
    </>
  );
}
