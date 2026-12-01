import { CULTURES, ENCLOS, ATELIERS, SOURCES, ITEMS, nbParcelles } from './donnees.js';
import { sol, humidite } from './agriculture.js';
import { compte } from './economy.js';
import { PROFILS } from './village.js';
import { GUIDES } from './workshops.js';
const n = v => Number.isFinite(v) ? Math.max(0,v) : 0;
export function bilan(s, now) {
 const parcelles=s.parcelles.slice(0,nbParcelles(s.niv));
 const plantes=parcelles.filter(p=>CULTURES[p.c]);
 const murs=plantes.filter(p=>!p.mal && now-p.t0>=CULTURES[p.c].temps*1000);
 const animaux=Object.keys(ENCLOS).filter(id=>ENCLOS[id].niv<=s.niv && s.enclos[id]?.bati!==false);
 const ateliers=Object.keys(ATELIERS).filter(id=>ATELIERS[id].niv<=s.niv);
 const sources=Object.keys(SOURCES).filter(id=>SOURCES[id].niv<=s.niv);
 const stock=Object.values(s.stock).reduce((a,b)=>a+n(b),0);
 const commandes=(s.commandes||[]).map((c,i)=>({c,i})).filter(({c})=>c&&Array.isArray(c.lignes)).map(({c,i})=>({i,manque:c.lignes.filter(l=>ITEMS[l.id]).map(l=>({id:l.id,n:Math.max(0,n(l.n)-n(s.stock[l.id]))})).filter(l=>l.n>0)}));
 const besoin={};for(const c of commandes)for(const l of c.manque)besoin[l.id]=Math.max(besoin[l.id]||0,l.n);
 const recettes=[];for(const id of ateliers)for(const r of ATELIERS[id].recettes)if(besoin[r.sort] && (s.ateliers[id]?.file?.length||0)<3 && Object.entries(r.ent).every(([k,q])=>n(s.stock[k])>=q)) recettes.push({id,recette:r.id,produit:r.sort});
 const e=compte(s);
 return {cultivees:plantes.length,mures:murs.length,libres:parcelles.filter(p=>!p.c).length,malades:plantes.filter(p=>p.mal).length,
 fertilite:parcelles.length?Math.round(parcelles.reduce((a,p)=>a+sol(p).fertilite,0)/parcelles.length):0,
 humides:plantes.filter(p=>humidite(p,s.meteo.etat,s.eau?.irrig,now)==='Humide').length,
 animauxPrets:animaux.filter(id=>s.enclos[id]?.etat==='pret').length, ateliersPrets:ateliers.reduce((a,id)=>a+(s.ateliers[id]?.pret?.length||0),0),
 sourcesPretes:sources.filter(id=>Number.isFinite(s.sources[id]?.t0)&&now-s.sources[id].t0>=SOURCES[id].temps*1000).length,
 stock, eau:n(s.eau?.seaux), meteo:s.meteo.etat, commandesPretes:commandes.filter(c=>!c.manque.length).length, besoin, recettes,
 rencontres:PROFILS.filter((_,i)=>s.village?.[i]?.rencontre===true).length,
 decouvertes:Object.entries(GUIDES).filter(([id,g])=>n(s.ateliersDecouverts?.[id])>g.etapes.length).length,
 recettesBrutes:e.ventes+e.livraisons};
}
// Répare uniquement les entrées invalides des files, sans modifier les recettes valides.
export function verifierFiles(s){let retirees=0;for(const [id,d] of Object.entries(ATELIERS)){const a=s.ateliers[id];if(!a)continue;const file=Array.isArray(a.file)?a.file:[];a.file=file.filter(f=>f&&d.recettes.some(r=>r.id===f.r)&&(f.t0==null||Number.isFinite(f.t0)&&f.t0>=0));retirees+=file.length-a.file.length;a.pret=(Array.isArray(a.pret)?a.pret:[]).filter(k=>d.recettes.some(r=>r.sort===k));}return retirees;}
export function priorites(b,capacite){const a=[];if(b.commandesPretes)a.push('commandes');if(b.stock>=capacite)a.push('stock');if(b.mures+b.animauxPrets+b.ateliersPrets+b.sourcesPretes>0&&b.stock<capacite)a.push('collecte');if(b.eau===0)a.push('eau');if(b.recettes.length)a.push('atelier');if(b.libres)a.push('culture');return a;}
