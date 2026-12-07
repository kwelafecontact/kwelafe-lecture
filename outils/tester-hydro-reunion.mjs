// Tests de KwFX_HYDRO (hydrographie réelle) : node outils/tester-hydro-reunion.mjs
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const H=require('../public/jeux-3d/commun/kwelafe-fx-hydro-reunion.js');
let ok=0,ko=0;const t=(n,c)=>{if(c){ok++;}else{ko++;console.log('ECHEC',n);}};
const all=[...H.RIVIERES,...H.CHUTES,...H.BASSINS];
t('lieux présents',H.RIVIERES.length>=9&&H.CHUTES.length>=7&&H.BASSINS.length>=6);
t('coordonnées dans La Réunion',all.every(l=>l.lat<-20.8&&l.lat>-21.45&&l.lon>55.2&&l.lon<55.9));
t('identifiants uniques',new Set(all.map(l=>l.id)).size===all.length);
t('chaque lieu a une source',all.every(l=>typeof l.src==='string'&&l.src.startsWith('http')));
t('Grand Galet 45 m',H.CHUTES.find(c=>c.id==='grand-galet').haut===45);
t('hauteur inconnue = null, jamais inventée',H.CHUTES.filter(c=>c.haut===null).length>=2);
const conv=(lat,lon)=>[(lon-55.5)*111*Math.cos(21*Math.PI/180),(lat+21)*111];
const trace=[[0,0],[1,0],[2,0]];
t('plusProche',H.plusProche(trace,1.2,0.5).i===1);
const e=H.ecarts([{id:'a',nom:'a',lat:-21,lon:55.5}],trace,conv);t('ecarts',e.length===1&&e[0].distKm<1e-9);
const b=H.bilan([{distKm:.1},{distKm:2}],.5);t('bilan',b.conformes===1&&b.hors.length===1&&b.maxKm===2);
t('bilan: NaN est hors tolérance',H.bilan([{distKm:NaN}],1).hors.length===1);
const a1=H.ancrer({lat:-21,lon:55.5},[[0.2,0.1]],conv,1);t('ancrage proche',a1.ancre&&a1.x===0.2);
const a2=H.ancrer({lat:-21,lon:55.5},[[5,5]],conv,1);t('pas d\'ancrage lointain',!a2.ancre&&a2.x===0);
t('Trou Noir converti en WGS84',Math.abs(H.CHUTES.find(c=>c.id==='trou-noir').lat+21.332)<.001);
t('Biberon 250 m',H.CHUTES.find(c=>c.id==='biberon').haut===250);
// cours réels et traceur
t('13 cours + affluent',H.COURS.length>=13&&new Set(H.COURS.map(c=>c.id)).size===H.COURS.length);
t('points des cours dans La Réunion',H.COURS.every(c=>c.pts.length>=2&&c.pts.every(q=>q[0]<-20.8&&q[0]>-21.45&&q[1]>55.2&&q[1]<55.9)));
{const land=(x,y)=>Math.max(-50,(300-x)*4+Math.abs(y-100)*6),geo=(lat,lon)=>[lon,lat];
 const r=H.tracer(land,400,200,(la,lo)=>[lo,la],[{id:'x',nom:'x',q:1,pts:[[100,10],[100,280]]}],{});
 t('traceur : un cours produit un tracé',r.length===1&&r[0].pts.length>=4);
 t('traceur : le tracé descend vers l\'embouchure',r[0].pts[0][2]>=r[0].pts[r[0].pts.length-1][2]);
 t('traceur : le débit croît vers l\'aval',r[0].pts[0][3]<=r[0].pts[r[0].pts.length-1][3]);}
console.log(`hydro-réunion : ${ok} réussis, ${ko} échecs`);process.exit(ko?1:0);
