// Format historique v1, enveloppe export v1, sans dépendance ni modification KwFX.
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
export const MAX_BYTES = 1500000;
export const MODES = ['trankil','probleme'];
const number = x => Number.isFinite(x) && x >= 0;
function safeTree(x, depth=0) {
  if(depth>32) return false;
  if(typeof x==='number') return Number.isFinite(x);
  if(x===null || typeof x!=='object') return true;
  return Object.keys(x).every(k=>!['__proto__','constructor','prototype'].includes(k) && safeTree(x[k],depth+1));
}
export function valid(s, mode) {
  return object(s)&&s.v===1&&MODES.includes(s.mode)&&(!mode||s.mode===mode)&&number(s.coins)&&number(s.niv)&&s.niv>=1&&number(s.derniere)&&object(s.stock)&&Object.values(s.stock).every(number)&&Array.isArray(s.parcelles)&&s.parcelles.length>0&&s.parcelles.length<=1000&&s.parcelles.every(p=>object(p)&&(p.c===null||typeof p.c==='string')&&number(p.t0))&&['enclos','ateliers','sources','bateau','session','stats','evt','meteo'].every(k=>object(s[k]))&&['commandes','attente'].every(k=>Array.isArray(s[k]))&&safeTree(s);
}
export function checksum(t) { let h=2166136261; for(let i=0;i<t.length;i++){h=Math.imul(h^t.charCodeAt(i),16777619);}return (h>>>0).toString(16).padStart(8,'0'); }
export function exportSave(s){ const payload=JSON.stringify(s); return JSON.stringify({format:'ferme-pei',version:1,checksum:checksum(payload),payload}); }
export function decode(t,mode){try{if(typeof t!=='string'||t.length>MAX_BYTES)return null;let s=JSON.parse(t);if(s?.format==='ferme-pei'){if(s.version!==1||typeof s.payload!=='string'||checksum(s.payload)!==s.checksum)return null;s=JSON.parse(s.payload);}return valid(s,mode)?s:null;}catch{return null;}}
const primary = mode=>'fermepei_v1_'+mode;
const slots=mode=>Array.from({length:3},(_,i)=>'fp-secours-tour-'+mode+'-'+i);
export function candidates(storage,mode){const keys=[primary(mode),primary(mode)+'_precedente',...slots(mode),'fp-sauvegarde-secours-'+mode];return keys.map((key,i)=>{try{return {key,i,state:decode(storage.getItem(key),mode)};}catch{return {key,i,state:null};}});}
export function recover(storage,mode){const list=candidates(storage,mode);return list[0].state||list.slice(1).filter(x=>x.state).sort((a,b)=>b.state.derniere-a.state.derniere||a.i-b.i)[0]?.state||null;}
export function snapshot(storage,mode){try{return {ok:true,raw:storage.getItem(primary(mode))};}catch{return {ok:false,raw:null};}}
export function commit(storage,mode,state,baseline,{forceBackup=false,clock=Date.now()}={}){
  try{const before=snapshot(storage,mode);if(!before.ok)return {ok:false,reason:'storage'};if(!baseline?.ok||baseline.raw!==before.raw)return {ok:false,reason:'conflict'};
    if(!valid(state,mode))return {ok:false,reason:'invalid'};const text=JSON.stringify(state);if(text.length>MAX_BYTES)return {ok:false,reason:'size'};
    const old=decode(before.raw,mode);let backupOK=true;
    if(old){try{storage.setItem(primary(mode)+'_precedente',before.raw);}catch{backupOK=false;}
      if(forceBackup||Math.floor(old.derniere/60000)!==Math.floor(clock/60000)){try{const list=slots(mode).map(key=>({key,state:decode(storage.getItem(key),mode)}));list.sort((a,b)=>(a.state?.derniere??-1)-(b.state?.derniere??-1));storage.setItem(list[0].key,before.raw);}catch{backupOK=false;}}}
    if(forceBackup&&old&&!backupOK)return {ok:false,reason:'backup'};
    storage.setItem(primary(mode),text);return {ok:true,backupOK,baseline:{ok:true,raw:text}};
  }catch{return {ok:false,reason:'storage'};}
}
