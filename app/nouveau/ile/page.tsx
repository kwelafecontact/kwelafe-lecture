import { RUBRIQUES } from "@/lib/decouvrir";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene } from "@/components/v2/Scene";
import { contexte } from "@/lib/contexte";
import { retourSur } from "@/lib/v2/retour";

export const dynamic = "force-dynamic";
export const metadata = { title: "L'île · Kwélafé" };

const IMAGES: Record<string, string> = {
  videos: "/kwelafe/portes/porte-videos.webp",
  carte: "/kwelafe/lieux-photos/sud.webp",
  histoire: "/kwelafe/lieux-photos/est.webp",
  communes: "/kwelafe/lieux-photos/nord.webp",
  kone: "/kwelafe/lieux-photos/volcan.webp",
  portraits: "/kwelafe/lieux-photos/salazie.webp",
};

/** Le portail de l'île : on entre à La Réunion, puis on choisit sa rubrique. */
export default async function PortailIle({ searchParams }: { searchParams: Promise<{ retour?: string }> }) {
  await contexte();
  const retour = retourSur((await searchParams).retour, "/nouveau");
  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/est.webp" ton="brume" surtitre="COMPRENDRE ET AIMER L'ÎLE"
        titre="Découvre La Réunion" sous="Sa carte, son histoire, ses 24 communes." retour={retour} />
      <main className="v2-ile-portail">
        <div className="v2-scenes v2-anime">
          {RUBRIQUES.map((r, i) => (
            <Scene key={r.id} href={`/decouvrir?r=${r.id}${retour === "/nouveau/enfants" ? "&enfants=1" : ""}`} nom={r.nom} image={IMAGES[r.id] || "/kwelafe/portes/porte-lire.webp"}
              couleur={r.couleur} chargement={i < 2 ? "eager" : "lazy"} />
          ))}
        </div>
      </main>
      <BarreBasse ici={retour === "/nouveau/enfants" ? "/nouveau/enfants" : "/nouveau/ile"} />
    </>
  );
}
