// Catalogue des extras payants des jeux Kwélafé. Fichier pur (aucun accès base) : il se teste seul.
//
// RÈGLES (décision du 5/12/2026 : « tous les jeux sont gratuits, on ajoute un système d'ajout payant »)
//  1. Le jeu de base est gratuit, en entier, pour tout le monde. Un extra ne retire jamais rien au jeu.
//  2. Un extra AJOUTE du contenu ou de l'apparence : niveaux en plus, décors, contenus éducatifs en plus,
//     cosmétiques, ateliers. Jamais d'avantage de score, de vies, de temps ou de vitesse (pas de « pay to win »).
//  3. Les letchis ne s'achètent pas et un extra n'en donne pas (ils se gagnent uniquement en jouant).
//  4. Un seul paiement par extra, pour toujours. Pas de minuteur, pas de « dernière chance », pas de
//     message qui culpabilise. L'enfant ne peut pas acheter seul : question de contrôle parental.
//  5. Un extra n'apparaît dans un jeu que lorsque son contenu existe vraiment (etat « pret »).
//     Les idées sont rangées avec l'état « projet » : visibles seulement des administrateurs.
//  6. Le prix affiché ici doit être le prix du produit Shopify (la boutique reste la source de vérité).

export type TypeExtra = "niveaux" | "decor" | "contenu" | "cosmetique" | "atelier";
export const TYPES_EXTRA: Record<TypeExtra, string> = {
  niveaux: "Niveaux en plus",
  decor: "Décors",
  contenu: "Contenu éducatif en plus",
  cosmetique: "Apparence",
  atelier: "Atelier",
};

export type Extra = {
  /** Identifiant stable, jamais réutilisé : « <jeu>-<nom> ». */
  id: string;
  /** Clés de jeu concernées : « 3d:koup-koup » pour un jeu 3D, « fusion-pei » pour un jeu 2D. */
  jeux: string[];
  titre: string;
  /** Une ou deux phrases pour l'enfant ET pour le parent : ce qu'il y a dedans, rien d'autre. */
  description: string;
  type: TypeExtra;
  /** Prix affiché, identique à celui de la boutique Shopify. */
  prix: string;
  /** Référence (SKU) de la variante Shopify : elle commence par « KWX- ». */
  sku: string;
  /** Adresse de la fiche produit sur la boutique : /products/<handle>. */
  handle: string;
  /** « pret » : le contenu existe, l'extra est en vente. « projet » : idée, visible des administrateurs seulement. */
  etat: "pret" | "projet";
};

/**
 * Extras en vente. VIDE volontairement le 5/12/2026 : le système est en place, mais aucun contenu
 * payant n'est encore créé. On n'affiche et on ne vend rien qui n'existe pas. Les idées jeu par jeu
 * sont dans docs/AUDIT_EXTRAS.md. Pour ouvrir un extra : l'ajouter ici avec etat « pret », créer le
 * produit Shopify avec le même SKU, et brancher le contenu dans le jeu avec KwExtras.possede(id).
 */
export const EXTRAS: Extra[] = [];

const INTERDIT = /\b(letchis?|jetons?|vies? (en plus|supplémentaires?|illimitées?)|boost|accélér\w*|double(r)? (tes|vos|le|les)|score)\b/i;

/** Contrôle des règles ci-dessus. Renvoie la liste des problèmes (vide si tout est bon). */
export function verifierCatalogue(liste: Extra[], jeuxConnus?: Set<string>): string[] {
  const erreurs: string[] = [];
  const ids = new Set<string>();
  const skus = new Set<string>();
  for (const e of liste) {
    const ou = `extra « ${e.id} »`;
    if (!/^[a-z0-9-]+$/.test(e.id)) erreurs.push(`${ou} : identifiant invalide`);
    if (ids.has(e.id)) erreurs.push(`${ou} : identifiant en double`);
    ids.add(e.id);
    if (!e.sku.startsWith("KWX-")) erreurs.push(`${ou} : le SKU doit commencer par KWX-`);
    if (skus.has(e.sku)) erreurs.push(`${ou} : SKU en double`);
    skus.add(e.sku);
    if (!(e.type in TYPES_EXTRA)) erreurs.push(`${ou} : type inconnu (${e.type})`);
    if (!e.jeux.length) erreurs.push(`${ou} : aucun jeu`);
    if (jeuxConnus) for (const j of e.jeux) if (!jeuxConnus.has(j)) erreurs.push(`${ou} : jeu inconnu « ${j} »`);
    if (!/^\d+,\d{2} €$/.test(e.prix)) erreurs.push(`${ou} : prix au format « 1,99 € » attendu`);
    if (!e.handle || /[\s/]/.test(e.handle)) erreurs.push(`${ou} : handle Shopify invalide`);
    if (e.description.trim().length < 20) erreurs.push(`${ou} : description trop courte`);
    if (INTERDIT.test(e.titre) || INTERDIT.test(e.description)) erreurs.push(`${ou} : le texte parle d'un avantage de jeu (letchis, vies, score, boost…) : interdit par la règle 2 ou 3`);
  }
  return erreurs;
}

/** Les extras d'un jeu. Les administrateurs voient aussi les projets, pour les essayer. */
export function extrasDuJeu(jeu: string, voirProjets = false, liste: Extra[] = EXTRAS): Extra[] {
  return liste.filter((e) => e.jeux.includes(jeu) && (e.etat === "pret" || voirProjets));
}

export const extraParSku = (sku: string, liste: Extra[] = EXTRAS) => liste.find((e) => e.sku === sku);
