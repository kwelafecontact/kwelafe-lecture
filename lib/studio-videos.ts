// Extraits vidéo des jeux de Kwélafé Studio (clips courts, sans son, enregistrés dans le jeu).
// Pour en ajouter un : déposer public/studio/jeux/<jeu>.mp4 (10 à 15 s, 720p, sans son), puis ajouter l'identifiant ici.
// La fiche du jeu l'affiche avec la capture « vedette » comme image d'attente ; visible aussi sans abonnement.
export const VIDEOS_PRETES = new Set<string>(["bouclier-volcan-v2"]);
export const urlVideo = (jeu: string) => (VIDEOS_PRETES.has(jeu) ? `/studio/jeux/${jeu}.mp4` : null);
