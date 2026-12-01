// Emplacements des visuels futurs de Kwélafé Studio (PNG produits à part, jamais générés ici).
// Ajouter un nom dans cette liste quand le fichier est déposé dans public/studio/visuels/ :
// tant qu'il n'y est pas, l'écran affiche un repli neutre (aucune image manquante demandée).
export const VISUELS_PRETS = new Set<string>([
  "avatar-paille-en-queue.png",
  "avatar-tangue.png",
  "avatar-cameleon.png",
  "avatar-gecko-vert.png",
  "avatar-tortue.png",
  "avatar-papangue.png",
  "avatar-baleine.png",
  "avatar-dauphin.png",
  "avatar-zoizo-blan.png",
  "avatar-papillon.png",
  "avatar-letchi.png",
  "avatar-ananas.png",
]);
export const urlVisuel = (nom: string) => (VISUELS_PRETS.has(nom) ? `/studio/visuels/${nom}` : null);

/** Avatars : nom du PNG futur pour chaque avatar existant (le SVG actuel sert de repli). */
export const AVATAR_PNG: Record<string, string> = {
  "paille-en-queue": "avatar-paille-en-queue.png",
  "tangue": "avatar-tangue.png",
  "cameleon": "avatar-cameleon.png",
  "gecko-vert": "avatar-gecko-vert.png",
  "tortue": "avatar-tortue.png",
  "papangue": "avatar-papangue.png",
  "baleine": "avatar-baleine.png",
  "dauphin": "avatar-dauphin.png",
  "zoizo-blan": "avatar-zoizo-blan.png",
  "papillon": "avatar-papillon.png",
  "letchi": "avatar-letchi.png",
  "ananas": "avatar-ananas.png",
};
export const urlAvatar = (id: string) => (AVATAR_PNG[id] && urlVisuel(AVATAR_PNG[id])) || `/avatars/${id}.svg`;
