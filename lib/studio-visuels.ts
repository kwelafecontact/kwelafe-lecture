// Emplacements des visuels futurs de Kwélafé Studio (PNG produits à part, jamais générés ici).
// Ajouter un nom dans cette liste quand le fichier est déposé dans public/studio/visuels/ :
// tant qu'il n'y est pas, l'écran affiche un repli neutre (aucune image manquante demandée).
export const VISUELS_PRETS = new Set<string>([]);
export const urlVisuel = (nom: string) => (VISUELS_PRETS.has(nom) ? `/studio/visuels/${nom}` : null);

/** Avatars : nom du PNG futur pour chaque avatar existant (le SVG actuel sert de repli). */
export const AVATAR_PNG: Record<string, string> = {
  tangue: "avatar-tang.png", papillon: "avatar-papillon.png", ananas: "avatar-pomme.png",
  "paille-en-queue": "avatar-paille-en-queue.png", tortue: "avatar-tortue.png", papangue: "avatar-papang.png",
};
export const urlAvatar = (id: string) => (AVATAR_PNG[id] && urlVisuel(AVATAR_PNG[id])) || `/avatars/${id}.svg`;
