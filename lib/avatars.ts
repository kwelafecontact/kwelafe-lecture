// Avatars péi : aucun visage réel, aucune donnée personnelle.
// Les douze médaillons viennent de sa planche du 2/12/2026, découpés en PNG à fond
// transparent (public/pictos/avatars/avatar-<id>.png, servis en webp 256 px).
// Le champ `illu` reste pour qu'un avatar ajouté plus tard puisse repartir du dessin au
// trait de public/avatars/<id>.svg tant que son illustration n'existe pas.
export type Avatar = { id: string; nom: string; illu?: boolean };

export const AVATARS: Avatar[] = [
  { id: "paille-en-queue", nom: "Paille-en-queue", illu: true },
  { id: "tangue", nom: "Tangue", illu: true },
  { id: "cameleon", nom: "Endormi", illu: true },
  { id: "gecko-vert", nom: "Gecko vert", illu: true },
  { id: "tortue", nom: "Tortue", illu: true },
  { id: "papangue", nom: "Papangue", illu: true },
  { id: "baleine", nom: "Baleine", illu: true },
  { id: "dauphin", nom: "Dauphin", illu: true },
  { id: "zoizo-blan", nom: "Zoizo blan", illu: true },
  { id: "papillon", nom: "Papillon", illu: true },
  { id: "letchi", nom: "Letchi", illu: true },
  { id: "ananas", nom: "Ananas", illu: true },
];

/** L'image à afficher pour un avatar : l'illustration si elle existe, sinon le dessin au trait. */
export function imageAvatar(id: string): string {
  const a = AVATARS.find((x) => x.id === id);
  return a?.illu ? `/pictos/avatars/avatar-${id}.webp` : `/avatars/${id}.svg`;
}
