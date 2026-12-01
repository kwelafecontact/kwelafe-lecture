// Prix ludiques, plancher historique et journal commercial borné.
const entier = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
export function compte(s) {
 const e=s.economie && typeof s.economie==='object' && !Array.isArray(s.economie)?s.economie:{};
 for(const k of ['ventes','livraisons','unites']) e[k]=entier(e[k]);
 e.journal=Array.isArray(e.journal)?e.journal.filter(x=>x && ['marche','commande'].includes(x.type)&&Number.isSafeInteger(x.gain)&&x.gain>0).slice(-20):[];
 s.economie=e; return e;
}
export function tarif(item, vedette=false, fete=1, demande=false){
 if(!item||!Number.isFinite(item.prix)||item.prix<=0)return 0;
 return Math.max(item.prix,Math.round(item.prix*(vedette?1.5:demande?1.15:1)*Math.max(1,Number.isFinite(fete)?fete:1)));
}
export function demande(s,id){return (Array.isArray(s.commandes)?s.commandes:[]).some(c=>c?.lignes?.some(l=>l.id===id));}
export function enregistrer(s,type,gain,n=0){if(!['marche','commande'].includes(type)||!entier(gain))return false;const e=compte(s);const k=type==='marche'?'ventes':'livraisons';e[k]+=gain;if(type==='marche')e.unites+=entier(n);e.journal.push({type,gain});e.journal=e.journal.slice(-20);return true;}
export function quantite(n,stock){return Math.min(entier(n),entier(stock));}
export function margeRecette(r,items){if(!r||!items[r.sort])return null;let cout=0;for(const [id,n] of Object.entries(r.ent||{})){if(!items[id])return null;cout+=items[id].prix*n;}return items[r.sort].prix*(r.n||1)-cout;}
