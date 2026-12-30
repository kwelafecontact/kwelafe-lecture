import Link from "next/link";

/** L'affiche d'un jeu : sa vraie image et son nom. « etiquette » : Gratuit ou Pass, quand la vente est ouverte. */
export default function AfficheV3({ id, titre, carte, gros, lien, etiquette, suffixe = "" }: { id: string; lien?: string; titre: string; carte: string | null; gros?: boolean; etiquette?: "Gratuit" | "Pass"; suffixe?: string }) {
  return (
    <Link href={lien || `/studio/jeu/${id}${suffixe}`} className={`sv3-aff${gros ? " gros" : ""}`}>
      <span className="cadre">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {carte && <img src={carte} alt="" loading="lazy" />}
        {etiquette && <span className={`etq${etiquette === "Pass" ? " pass" : ""}`}>{etiquette}</span>}
      </span>
      <span className="nom">{titre}</span>
    </Link>
  );
}
