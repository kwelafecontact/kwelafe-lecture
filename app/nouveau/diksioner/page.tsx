import { mots } from "@/lib/apprendre";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import Diksioner from "@/components/v2/Diksioner";

export const metadata = { title: "Mon diksionèr · Kwélafé" };

export default function PageDiksioner() {
  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/mafate.webp" ton="brume" surtitre="LA LANGUE DE L'ÎLE"
        titre="Mon diksionèr" sous="Kréol ⇄ français, même sans réseau." retour="/nouveau/apprendre" />
      <main className="v2-apprendre">
        <Diksioner mots={mots()} />
      </main>
      <BarreBasse ici="/nouveau/apprendre" />
    </>
  );
}
