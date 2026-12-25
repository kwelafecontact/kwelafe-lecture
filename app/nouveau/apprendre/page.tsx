import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { etatLetchis } from "@/lib/letchis";
import { unites } from "@/lib/apprendre";
import { ETAPES_ILE } from "@/lib/v2/parcours-ile";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import ApprendreV3 from "@/components/v2/ApprendreV3";
import Jetons from "@/components/v2/Jetons";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Apprendre | Kwélafé" };

export default async function PortailApprendre() {
  const { session } = await contexte();
  const liste = unites();
  const portefeuille = await etatLetchis(session).catch(() => ({ actif: false as const }));

  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/cilaos.webp" ton="brume" surtitre="APPRENDRE LE PÉI"
        titre="Un peu de péi, chaque jour" sous="Deux chemins : la langue, et l'île." retour="/nouveau"
        droite={<Jetons solde={portefeuille.actif ? portefeuille.solde : 0} serieServeur={portefeuille.actif ? portefeuille.serie : 0} />} />
      <main className="v2-apprendre">
        <ApprendreV3 unites={liste} etapes={ETAPES_ILE} />

        <section className="v2-apprendre-section" aria-labelledby="titre-ecole">
          <div className="v2-section-intro"><h2 id="titre-ecole">Les jeux de l&apos;École</h2><p>Des jeux tirés de nos livres, ouverts à tout le monde.</p></div>
          <div className="v2-ecole-grille">
            {JEUX_ECOLE.map((j) => (
              <Link key={j.id} href={`/ecole/jeux/${j.id}`} className="v2-ecole-jeu">
                <span>{j.titre}</span><IcoV2 n="fleche" t={14} c="#18432d" />
              </Link>
            ))}
          </div>
        </section>

        <Link href="/nouveau/diksioner" className="v2-enfants-passerelle">
          <div><small>KRÉOL ⇄ FRANÇAIS</small><strong>Mon diksionèr</strong><span>Cherche un mot, même sans réseau.</span></div>
          <IcoV2 n="fleche" t={18} c="#18432d" />
        </Link>

        <Link href="/nouveau/creole" className="v2-enfants-passerelle">
          <div><small>LA LANGUE DE L&apos;ÎLE</small><strong>Le portail du créole</strong><span>Des mots à écouter, des livres à lire.</span></div>
          <IcoV2 n="fleche" t={18} c="#18432d" />
        </Link>

        <Link href="/nouveau/enfants" className="v2-enfants-passerelle">
          <div><small>À PARTAGER EN FAMILLE</small><strong>Le Coin des enfants</strong><span>Des histoires et des premiers mots en douceur.</span></div>
          <IcoV2 n="fleche" t={18} c="#18432d" />
        </Link>
      </main>
      <BarreBasse ici="/nouveau/apprendre" />
    </>
  );
}
