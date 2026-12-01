// Ce qui pousse pendant ton absence : dans certains jeux, une récolte mûrit en temps réel
// (20 heures après la dernière). À la partie suivante, elle rapporte des letchis.
// Rien ne pourrit et rien ne se perd : la récolte attend le joueur aussi longtemps qu'il faut.
import { executer, premier } from "./cf";

const DELAI_H = 20;
const POUSSES: Record<string, { mur: string; pousse: string; gain: number }> = {
  "ferme-pei": { mur: "Ta fèrm a produit pendant ton absence", pousse: "Ta fèrm travaille", gain: 6 },
  "koup-kann-v2": { mur: "Ta canne a mûri pendant ton absence", pousse: "Ta canne pousse au champ", gain: 8 },
  "mariaz-la-vanille-v2": { mur: "Tes gousses de vanille ont fini de sécher", pousse: "Tes gousses sèchent au soleil", gain: 8 },
  "zardin-pei": { mur: "Ton zardin a donné pendant ton absence", pousse: "Ton zardin pousse", gain: 6 },
};
export const JEUX_POUSSES = new Set(Object.keys(POUSSES));

let tablePrete = false;
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS pousses_jeux (client_id TEXT NOT NULL, jeu TEXT NOT NULL, depuis TEXT NOT NULL, PRIMARY KEY (client_id, jeu))`);
  tablePrete = true;
}

function vue(jeu: string, depuis: string | null) {
  const p = POUSSES[jeu];
  const reste = depuis ? DELAI_H * 3600e3 - (Date.now() - Date.parse(depuis)) : 0;
  const pret = reste <= 0;
  return { pret, texte: pret ? p.mur : p.pousse, gain: p.gain, heures: pret ? 0 : Math.max(1, Math.ceil(reste / 3600e3)) };
}

export async function etatPousse(cid: string, jeu: string) {
  if (!JEUX_POUSSES.has(jeu)) return null;
  await preparer();
  const r = await premier<{ depuis: string }>("SELECT depuis FROM pousses_jeux WHERE client_id = ? AND jeu = ?", cid, jeu);
  return vue(jeu, r?.depuis || null);
}

/** À la fin d'une partie : si la récolte est mûre, on la ramasse (letchis) et une nouvelle pousse commence. */
export async function recolterPousse(cid: string, jeu: string) {
  const e = await etatPousse(cid, jeu);
  if (!e || !e.pret) return e ? { ...e, gain: 0 } : null;
  const maintenant = new Date().toISOString();
  await executer(`INSERT INTO pousses_jeux (client_id, jeu, depuis) VALUES (?, ?, ?) ON CONFLICT(client_id, jeu) DO UPDATE SET depuis = excluded.depuis`, cid, jeu, maintenant);
  return { ...vue(jeu, maintenant), gain: e.gain, recolte: e.texte };
}
