import Link from "next/link";
import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Ico from "@/components/Ico";
import MotsFleches from "@/components/MotsFleches";
import { GRILLES, grilleFlechee, grilleSuivante } from "@/lib/jeux/mots-fleches";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mo fléshé · Mots fléchés en créole · Kwélafé" };

export default async function PageMotsFleches({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  // Pas de session demandée : la grille est gardée sur l'appareil. En demander une à un visiteur neuf faisait tourner la page en boucle.
  const { g } = await searchParams;
  const grille = grilleFlechee(g);

  return (
    <>
      <main className="page">
        <header className="ce-entete bd-mots">
          <Ico n="grille" t={56} />
          <div>
            <div className="eyebrow">Jeux péi · Mots et créole</div>
            <h1>Mo fléshé</h1>
            <p>Les définitions sont en français, les réponses en créole. Chaque mot trouvé t'apprend un mot.</p>
          </div>
        </header>

        <nav className="mf-grilles" aria-label="Choisir une grille">
          {GRILLES.map((x) => (
            <Link key={x.id} href={`/jeux/mots-fleches?g=${x.id}`} className={`mf-onglet${x.id === grille.id ? " sel" : ""}`}>
              {x.nom}
            </Link>
          ))}
        </nav>

        <MotsFleches grille={grille} suivante={grilleSuivante(grille.id)} />

        <p className="texte-doux" style={{ marginTop: 18, fontSize: 14 }}>
          Les mots viennent de « OTÉ ! Les zarlor de la langue créole réunionnaise ». Comme dans tous les mots fléchés, les accents ne s'écrivent pas dans la grille.
        </p>
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
