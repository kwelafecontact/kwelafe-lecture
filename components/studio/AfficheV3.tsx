import Link from "next/link";

/** L'affiche d'un jeu : sa vraie image et son nom. */
export default function AfficheV3({ id, titre, carte, gros, lien }: { id: string; lien?: string; titre: string; carte: string | null; gros?: boolean }) {
  return (
    <Link href={lien || `/studio/jeu/${id}`} className={`sv3-aff${gros ? " gros" : ""}`}>
      <span className="cadre">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {carte && <img src={carte} alt="" loading="lazy" />}
      </span>
      <span className="nom">{titre}</span>
    </Link>
  );
}
