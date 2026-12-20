import { contexte } from "@/lib/contexte";
import { sansDoublon } from "@/lib/formats";
import { COULEURS } from "@/lib/v2/scenes";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene } from "@/components/v2/Scene";
import { urlCouverture } from "@/lib/cf";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Créole · Kwélafé" };

/** Le portail du créole : une entrée dans la langue, puis les chemins pour l'apprendre. */
export default async function PortailCreole() {
  const { livres, acces } = await contexte();
  const duCreole = sansDoublon(livres, acces).filter((l) => l.univers === "creole")
    .sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 6);

  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/mafate.webp" ton="brume" surtitre="LA LANGUE DE L'ÎLE"
        titre="Parle créole, doucement" sous="Des mots à écouter, des livres à lire." retour="/nouveau" />
      <main className="v2-creole">
        <div className="v2-scenes v2-anime">
          <Scene href="/nouveau/apprendre" nom="Apprendre pas à pas" image="/kwelafe/portes/porte-creole.webp" couleur={COULEURS.prune} picto chargement="eager" />
          <Scene href="/enfants/creole" nom="Mes mots créoles" image="/kwelafe/portes/porte-creole.webp" couleur={COULEURS.ocre} picto chargement="eager" />
          <Scene href="/univers/creole" nom="Tous les livres de créole" image="/kwelafe/portes/porte-lire.webp" couleur={COULEURS.vert} picto />
        </div>
        {duCreole.length > 0 && (
          <section className="v2-creole-livres" aria-label="Livres de créole">
            <h2>À lire en créole</h2>
            <div className="v2-creole-rang">
              {duCreole.map((l) => (
                <Link key={l.id} href={`/lire/${l.slug}`} className="v2-couv" aria-label={titreLivreAffiche(l)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={110} height={178} loading="lazy" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <BarreBasse ici="/nouveau/creole" />
    </>
  );
}
