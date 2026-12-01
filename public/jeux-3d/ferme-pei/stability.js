// Répare uniquement les commandes invalides; les commandes valides restent intactes.
export function reparerCommandes(s, items, habitants) {
  const entier = n => Number.isSafeInteger(n) && n > 0;
  const montant = n => Number.isSafeInteger(n) && n >= 0;
  s.commandes = (Array.isArray(s.commandes) ? s.commandes : []).slice(0,6).map(c => {
    if (!c || !Number.isInteger(c.v) || c.v < 0 || c.v >= habitants || !montant(c.coins) || !montant(c.xp) || !Array.isArray(c.lignes) || !c.lignes.length) return null;
    const vus = new Set();
    for (const l of c.lignes) { if (!l || !Object.hasOwn(items,l.id) || !entier(l.n) || vus.has(l.id)) return null; vus.add(l.id); }
    return c;
  });
  s.attente = (Array.isArray(s.attente) ? s.attente : []).slice(0,6).map(n => Number.isFinite(n) && n >= 0 ? n : 0);
  return s;
}
