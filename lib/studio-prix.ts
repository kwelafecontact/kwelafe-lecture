// Le Pass Studio (décision de KWélafé, 30/12/2026) : une partie des jeux est gratuite, les plus gros jeux s'ouvrent
// avec un seul paiement de 2,99 €, une fois pour toutes. Remplace « 0,99 € par jeu » (28/12/2026).
// Fichier pur, sans accès base : il se teste seul. Les droits sont dans lib/pass-studio.ts.
//
// LA VENTE EST FERMÉE tant que STUDIO_VENTE ne vaut pas « 1 » (wrangler.studio.jsonc) : tous les jeux restent offerts.
import { JEUX_STUDIO_OUVERTS } from "./jeux/publies";

export const PASS = {
  prix: "2,99 €",
  /** Référence (SKU) de la variante Shopify « Pass Kwélafé Studio ». */
  sku: "KWJ-PASS",
  /** Numéro de cette variante, pour aller droit au paiement. */
  variante: "68494325514577",
};

/** Grands jeux gratuits quand même, pour faire goûter. */
const OFFERTS_3D = new Set(["3d:mariaz-la-vanille-v2", "3d:plas-pei"]);

/** Les jeux du Pass : tous les jeux 3D ouverts dans Studio, sauf ceux qui sont offerts. Les jeux 2D sont gratuits.
 *  Un jeu 3D qui ouvre rejoint le Pass tout seul, y compris pour ceux qui l'ont déjà acheté. */
export const JEUX_DU_PASS: string[] = [...JEUX_STUDIO_OUVERTS].filter((c) => c.startsWith("3d:") && !OFFERTS_3D.has(c)).map((c) => c.slice(3));
const DANS_LE_PASS = new Set(JEUX_DU_PASS);
export const jeuDuPass = (id: string) => DANS_LE_PASS.has(id.replace("3d:", ""));
