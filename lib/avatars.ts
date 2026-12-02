// Avatars péi : aucun visage réel, aucune donnée personnelle.
// Deux sortes, depuis le 2/12/2026 :
//  - les avatars illustrés (public/pictos/avatars/avatar-<id>.webp), découpés de sa planche de
//    médaillons, qui portent `illu` ;
//  - les premiers avatars dessinés au trait (public/avatars/<id>.svg), gardés tant qu'ils n'ont
//    pas tous leur version illustrée, pour ne pas casser le choix déjà fait par quelqu'un.
export type Avatar = { id: string; nom: string; illu?: boolean };

export const AVATARS: Avatar[] = [
  // Illustrés
  { id: "paille-en-queue", nom: "Paille-en-queue", illu: true },
  { id: "tangue", nom: "Tangue", illu: true },
  { id: "tortue", nom: "Tortue", illu: true },
  { id: "papangue", nom: "Papangue", illu: true },
  { id: "papillon", nom: "Papillon", illu: true },
  // Au trait, en attendant leur illustration
  { id: "cameleon", nom: "Endormi" },
  { id: "gecko-vert", nom: "Gecko vert" },
  { id: "baleine", nom: "Baleine" },
  { id: "dauphin", nom: "Dauphin" },
  { id: "zoizo-blan", nom: "Zoizo blan" },
  { id: "letchi", nom: "Letchi" },
  { id: "ananas", nom: "Ananas" },
];

/** L'image à afficher pour un avatar : l'illustration si elle existe, sinon le dessin au trait. */
export function imageAvatar(id: string): string {
  const a = AVATARS.find((x) => x.id === id);
  return a?.illu ? `/pictos/avatars/avatar-${id}.webp` : `/avatars/${id}.svg`;
}
