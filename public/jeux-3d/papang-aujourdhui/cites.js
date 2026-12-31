// Une ville de plus dans l'île de Saint-Denis (29 décembre 2026) : sur ordinateur, on y vole sans recharger le jeu. Seule Saint-André pour l'instant (direct:1 dans villes.js).
// Mêmes données, même fiche et mêmes relevés que lorsqu'elle est ouverte seule (?ville=saint-andre) ; elle n'arrive que quand on s'en approche. Ses matières, ses sols photographiés
// et ses modèles communs sont ceux de Saint-Denis, déjà en mémoire (ville.partage). Tablette et téléphone n'en ouvrent qu'une à la fois. ?cites=0 la retire.
import * as T from 'three';
import {creerVille} from './ville.js';
import {VILLES,preparerVille} from './villes.js';
import {chargerRavines} from './ravines.js';
export const CITES=[],trousCites=[]; // trous : ce que la carte de l'île laisse à une ville, ses routes et ses rivières [x, z, demi-largeur, demi-profondeur]
export async function ouvrirCites(Q){if(Q.get('cites')==='0'||window.KW_VILLE)return; // dans un artefact, chaque ville a sa page
  for(const v of Object.values(VILLES))if(v.direct){const[A,V]=await Promise.all([preparerVille(v),fetch(v.base+'ville.json').then(r=>r.json())]),{X0,Z0,X1,Z1}=V.cadre,cx=(X0+X1)/2,cz=(Z0+Z1)/2;
    CITES.push({id:v.id,nom:v.nom,vi:v,A,X0,Z0,X1,Z1,cx,cz,arrivee:v.pied.slice(0,2),cap:v.pied[2],lieux:A.lieux||v.lieux,arrivees:A.arrivees||{},faits:v.faits,noms:V.quartiers.filter(q=>v.quartiers.test(q[0]))});trousCites.push([cx,cz,(X1-X0)/2-.06,(Z1-Z0)/2-.06])}}
export function creerCites({pc,ren,sc,ile,petit,tablette,ville,sports}){
  const L=CITES.map(c=>({...c,pret:false,attente:null,v:null})),A={...ville},eau0=ville.eau,etat={nuit:0,pluie:0};let ici=null;
  const loin=(c,x,z)=>Math.hypot(Math.max(c.X0-x,0,x-c.X1),Math.max(c.Z0-z,0,z-c.Z1));
  const en=(x,z)=>{for(const c of L)if(c.pret&&x>c.X0&&x<c.X1&&z>c.Z0&&z<c.Z1)return c;return null};
  async function construire(c,progres=()=>{}){const t0=performance.now(),base=c.vi.base,G=new T.Group();G.name='cite-'+c.id;sc.add(G);
    const v=await creerVille({pc,ren,sc:G,ile,petit,tablette,base,progres,sports:sports?sports.pour(c):null,cite:{id:c.id,...c.A},partage:ville.partage});
    v.interne.passages=c.vi.plein?await fetch(base+'passages.json').then(r=>r.json()).then(j=>j.passages).catch(()=>[]):[];
    v.nuit(etat.nuit);v.eau.pluie(etat.pluie);c.rv=c.vi.plein?await chargerRavines(v.V.cadre,base,{nappes:c.vi.nappes,chutes:c.vi.chutes}).then(r=>{if(r)r.monter({scene:G,ville:v});return r}).catch(e=>{console.warn('ravines',c.id,e);return null}):null;
    return Object.assign(c,{v,G,pret:true,ms:Math.round(performance.now()-t0)})}
  const preparer=(id,progres)=>{const c=L.find(v=>v.id===id);return c.attente||(c.attente=construire(c,progres).catch(e=>{console.error('ville',id,e);c.attente=null;c.panne=true;return null}))};
  ville.dans=(x,z)=>!!en(x,z)||A.dans(x,z);
  for(const n of['sol','toitEn','plafond','bute','terreA'])ville[n]=(x,z)=>{const c=en(x,z);return c?c.v[n](x,z):A[n](x,z)};
  for(const n of['rue','passerelle','gardeCorps','surPont'])ville[n]=(x,z,m)=>{const c=en(x,z);return c?c.v[n](x,z,m):A[n](x,z,m)};
  ville.sousTerre=(x,z,y,m)=>{const c=en(x,z),f=(c?c.v:A).sousTerre;if(!f)return null;const h=f(x,z,y,m);if(h!=null)ville.sousTerre.plafond=f.plafond;return h};ville.paroisSous=(x,z,m,y)=>{const f=((en(x,z)||{v:A}).v).paroisSous;return f?f(x,z,m,y):[]};
  ville.circuler=(dt,x,z,h)=>{const c=en(x,z);(c?c.v:A).circuler(dt,x,z,h)};
  ville.arbresProches=(x,z,h)=>{const c=en(x,z);(c?c.v:A).arbresProches(x,z,h)};
  ville.envoyer=()=>A.envoyer()||L.some(c=>c.pret&&c.v.envoyer());
  ville.dalles=(x,z,y,b,ex=x,ez=z,kx=ex,kz=ez)=>{const c=L.find(q=>q.pret&&loin(q,ex,ez)<4);if(c){const r=c.v.dalles(x,z,y,b,ex,ez,kx,kz);if(!b||r)return A.dalles(x,z,y,.1,ex,ez,kx,kz)||r}return A.dalles(x,z,y,b,ex,ez,kx,kz)};
  ville.nuit=n=>{etat.nuit=n;A.nuit(n);for(const c of L)if(c.pret)c.v.nuit(n)};
  if(eau0)ville.eau={...eau0,pluie(f){etat.pluie=f;eau0.pluie(f);for(const c of L)if(c.pret)c.v.eau.pluie(f)}};
  // à chaque image : la côte relevée suivie par la carte de l'île est celle de la ville où l'on est
  function maj(E,dt){const c=L.find(q=>q.pret&&loin(q,E.x,E.z)<2)||null;if(c!==ici){ici=c;(c?c.v:A).cote()}if(c&&c.rv&&c.rv.maj)c.rv.maj(dt)}
  return{oublier:null,L,en,loin,preparer,maj,proche:(x,z,r)=>L.find(c=>!c.pret&&!c.panne&&loin(c,x,z)<r)||null,actuelle:()=>ici};
}
