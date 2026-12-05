// Progression locale (localStorage), tolérante aux navigateurs qui refusent l'écriture.
const KEY = "kfp.v1";
const DEFAUT = {
  reglages: { sons: true, effets: "auto", mouvement: "auto", fps30: false },
  meilleur: { decouverte: 0, defi: 0 },
  vagueMax: 0,
  decouverts: [],      // identifiants de fruits reconnus
  session: null,       // partie à reprendre après rechargement
};
let mem = null;
export function charger() {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(KEY);
    const o = raw ? JSON.parse(raw) : {};
    mem = { ...DEFAUT, ...o, reglages: { ...DEFAUT.reglages, ...(o.reglages || {}) }, meilleur: { ...DEFAUT.meilleur, ...(o.meilleur || {}) } };
  } catch { mem = structuredClone(DEFAUT); }
  return mem;
}
export function sauver() {
  try { localStorage.setItem(KEY, JSON.stringify(mem || DEFAUT)); } catch { /* quota ou mode privé : on continue en mémoire */ }
}
export function effacerSession() { charger().session = null; sauver(); }
