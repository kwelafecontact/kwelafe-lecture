// Les voix déjà prêtes, livrées avec l'app : des MP3 rangés dans public/voix-pretes, sous la
// même clé que le studio (série/ligne/langue). Elles servent quand personne n'a encore
// enregistré la ligne au micro : une prise faite au studio passe toujours devant.
// Ces fichiers sont aussi réutilisables ailleurs (jeux, vidéos) : /voix-pretes/<clé>.mp3
import PRETES from "./voix-pretes.json";

export type VoixPrete = { duree: number; taille: number };
const TABLE = PRETES as Record<string, VoixPrete>;

export const voixPrete = (cle: string): VoixPrete | undefined => TABLE[cle];
export const cheminVoixPrete = (cle: string) => `/voix-pretes/${cle}.mp3`;

export function voixPretes(serie?: string | null): { cle: string; duree: number; taille: number }[] {
  return Object.entries(TABLE)
    .filter(([cle]) => !serie || cle.startsWith(`${serie}/`))
    .map(([cle, v]) => ({ cle, duree: v.duree, taille: v.taille }));
}
