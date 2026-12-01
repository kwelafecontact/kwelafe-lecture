import { sol, humidite } from './agriculture.js';
import { nbParcelles } from './donnees.js';
const eligible = new Set(['frez','letchi','giraumon','kristofin']);
const entier = v => Number.isSafeInteger(v)&&v>=0?v:0;
export function carnet(s){const a=s.ecologie;return s.ecologie={compost:entier(a?.compost),pollinisations:entier(a?.pollinisations)};}
export function bonusPollinisation(s,p,pos){if(!eligible.has(p.c)||p.mal||!pos)return 0;return Number((s.constructions||[]).some(o=>o.type==='jardin'&&Math.hypot(o.x-pos.x,o.y-pos.y)<=240));}
export function peutComposter(s,p){return !!p.c&&!p.fum&&sol(p).fertilite<100&&entier(s.stock?.foin)>=1&&entier(s.stock?.fumier)>=1;}
export function composter(s,p){if(!peutComposter(s,p))return false;for(const k of ['foin','fumier']){s.stock[k]--;if(!s.stock[k])delete s.stock[k];}const a=sol(p);a.fertilite=Math.min(100,a.fertilite+20);p.agri=a;p.fum=1;carnet(s).compost++;return true;}
export function enregistrerPollinisation(s,n){if(n===1)carnet(s).pollinisations++;}
export function bilan(s,now,position){const parcelles=s.parcelles.slice(0,nbParcelles(s.niv));const actives=parcelles.filter(p=>p.c);const jardins=(s.constructions||[]).filter(o=>o.type==='jardin').length;const fert=parcelles.length?Math.round(parcelles.reduce((a,p)=>a+sol(p).fertilite,0)/parcelles.length):0;const humides=actives.filter(p=>humidite(p,s.meteo.etat,s.eau.irrig,now)==='Humide').length;const paillis=actives.filter(p=>p.paille>now).length;const couvertes=parcelles.reduce((a,p,i)=>a+bonusPollinisation(s,p,position(i)),0);return {jardins,fert,humides,paillis,couvertes,actives:actives.length,...carnet(s)};}
