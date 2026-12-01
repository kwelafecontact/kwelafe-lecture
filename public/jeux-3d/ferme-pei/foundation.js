// Schéma historique v1 conservé. Aucune modification KwFX.
const objet = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const parse = x => { try { const s = JSON.parse(x); return objet(s) && s.v === 1 ? s : null; } catch { return null; } };
export function lireSauvegarde(storage, key) { try { return parse(storage.getItem(key)) || parse(storage.getItem(key + '_precedente')); } catch { return null; } }
export function ecrireSauvegarde(storage, key, state) {
  try { const ancien = storage.getItem(key); const texte = JSON.stringify(state); if (!parse(texte)) return false;
    if (parse(ancien)) { try { storage.setItem(key + '_precedente', ancien); } catch {} }
    storage.setItem(key, texte); return true;
  } catch { return false; }
}
export function normaliser(s, base, cultures, items) {
  function fusion(a,b) { if (Array.isArray(a)) return Array.isArray(b) ? b : a; if (objet(a)) { const r = objet(b) ? {...b} : {}; for (const k of Object.keys(a)) r[k] = fusion(a[k],r[k]); return r; } if (typeof a === 'number') return Number.isFinite(b) && b >= 0 ? b : a; if (a === null) return b ?? a; return typeof a === typeof b ? b : a; }
  const r = fusion(base,s); r.mode = base.mode; r.v = 1;
  r.parcelles = Array.from({length:base.parcelles.length},(_,i)=>{const p=r.parcelles[i]; return objet(p) && (p.c === null || Object.hasOwn(cultures,p.c)) && Number.isFinite(p.t0) && p.t0 >= 0 ? p : {c:null,t0:0};});
  r.stock = objet(s.stock) ? Object.fromEntries(Object.entries(s.stock).filter(([k,v])=>Object.hasOwn(items,k)&&Number.isFinite(v)&&v>=0).map(([k,v])=>[k,Math.floor(v)])) : {...base.stock};
  return r;
}
