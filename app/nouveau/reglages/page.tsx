import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import PageReglages from "@/components/PageReglages";

export const metadata = { title: "Réglages · Kwélafé" };

/** Les réglages dans l'habillage de l'app V3 (mêmes réglages que /reglages). */
export default function ReglagesV3() {
  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/salazie.webp" ton="brume" surtitre="MON APP"
        titre="Réglages" sous="Le texte, les couleurs, les sons : l'app à ton goût." retour="/nouveau" />
      <main className="page kw-reglages-v3">
        <PageReglages />
      </main>
      <BarreBasse ici="/nouveau" />
    </>
  );
}
