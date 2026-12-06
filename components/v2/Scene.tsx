import Link from "next/link";
import IcoV2 from "./IcoV2";

export type SceneProps = {
  href: string;
  nom: string;
  /** La couleur de la vague : une par portail. */
  couleur: string;
  /** L'illustration peinte. */
  image: string;
  /** Pictogramme détouré posé sur un aplat, au lieu d'une illustration pleine. */
  picto?: boolean;
  /** Scène haute, pour les entrées principales du Coin des enfants. */
  haute?: boolean;
  /** Chargement immédiat pour les scènes visibles dès l'arrivée sur une page. */
  chargement?: "eager" | "lazy";
};

/** LA SCÈNE : une illustration barrée d'une vague de couleur qui porte son nom.
 *  C'est ce qui remplace la petite carte. */
export function Scene({ href, nom, couleur, image, picto, haute, chargement = "lazy" }: SceneProps) {
  return (
    <Link href={href} className={`v2-scene${haute ? " haute" : ""}${picto ? " picto" : ""}`}
      style={{ ["--c" as never]: couleur }} aria-label={nom}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" width={180} height={haute ? 142 : 108} loading={chargement} decoding="async" />
      <span className="v2-vague" aria-hidden="true" />
      <span className="v2-nom"><b>{nom}</b></span>
    </Link>
  );
}

/** LA BANDE : pleine largeur, pour une entrée seule qui mérite d'être vue. */
export function Bande({ href, nom, sous, couleur, image, picto, haute, externe, chargement }: {
  href: string; nom: string; sous?: string; couleur: string; image: string;
  picto?: boolean; haute?: boolean; externe?: boolean; chargement?: "eager" | "lazy";
}) {
  const dedans = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" width={358} height={haute ? 96 : 84} loading={chargement ?? "lazy"} decoding="async" />
      <span className="v2-nom"><b>{nom}</b>{sous && <small>{sous}</small>}</span>
      <span className="v2-fleche" aria-hidden="true"><IcoV2 n="fleche" t={13} c="#18432d" /></span>
    </>
  );
  const classe = `v2-bande${haute ? " haute" : ""}${picto ? " picto" : ""}`;
  const style = { ["--c" as never]: couleur };
  return externe
    ? <a href={href} className={classe} style={style} aria-label={nom}>{dedans}</a>
    : <Link href={href} className={classe} style={style} aria-label={nom}>{dedans}</Link>;
}
