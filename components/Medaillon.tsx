// Les médaillons illustrés des jeux et des catégories (public/pictos/jeux).
// Ils remplacent les emojis sur les cartes de jeux, les cartes de quiz et les onglets.
// Quand un sujet n'a pas encore son médaillon, on garde le pictogramme dessiné d'avant.
import Ico from "@/components/Ico";

export default function Medaillon({ illu, ico, t = 64, className = "" }: {
  illu?: string; ico?: string; t?: number; className?: string;
}) {
  if (illu) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/pictos/jeux/${illu}.webp`} alt="" width={t} height={t} loading="lazy"
        className={`medaillon ${className}`} style={{ width: t, height: t }} />
    );
  }
  return <Ico n={ico || "jeux"} t={t} className={className} />;
}
