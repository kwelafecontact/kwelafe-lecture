import Link from "next/link";
import IcoV2 from "./IcoV2";

const ENTREES: [string, string, string][] = [
  ["/nouveau", "Accueil", "maison"],
  ["/nouveau/lecture", "Lire", "livre"],
  ["/nouveau/jeux", "Jouer", "des"],
  ["/nouveau/apprendre", "Apprendre", "montagnes"],
  ["/nouveau/enfants", "Enfants", "oiseau"],
];

/** Les cinq entrées de la nouvelle navigation. Mon espace n'y est pas :
 *  il se trouve derrière l'avatar, en haut à droite de chaque écran. */
export default function BarreBasse({ ici }: { ici: string }) {
  return (
    <nav className="v2-barre" aria-label="Navigation principale">
      {ENTREES.map(([href, nom, ico]) => (
        <Link key={href} href={href} className={href === ici ? "actif" : undefined}
          aria-current={href === ici ? "page" : undefined}>
          <IcoV2 n={ico} t={23} />{nom}
        </Link>
      ))}
    </nav>
  );
}
