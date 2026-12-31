// Le jour et l'heure dans Papang (31 déc. 2026) : une horloge, la semaine, les jours fériés de La Réunion, et ce qu'ils changent dans la rue.
// Calcul seul, sans image, testé sous Node (tests/papang-calendrier.test.cjs). Le jeu lit : l'heure, la date, la part de véhicules, leur allure, la part de passants, et la lumière d'après la hauteur du soleil.
// Relevé : jours fériés (dont le 20 décembre, abolition de l'esclavage à La Réunion) ; heures des bouchons de Saint-Denis, 7 h à 9 h et 16 h 30 à 18 h, et retour du dimanche de 17 h à 20 h (guide du Routard, La Réunion).
// Repère, à relire : les parts de véhicules et de passants, heure par heure.
const JOUR=864e5,JOURS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],COURT=['Dim.','Lun.','Mar.','Mer.','Jeu.','Ven.','Sam.'],MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const FIXES={'1-1':'Jour de l’an','5-1':'Fête du Travail','5-8':'Victoire de 1945','7-14':'Fête nationale','8-15':'Assomption','11-1':'Toussaint','11-11':'Armistice de 1918','12-20':'20 décembre, fèt kaf','12-25':'Noël'};
/** Pâques, calcul grégorien de Meeus : numéro du jour depuis 1970 */
export function paques(a){const b=a%19,c=a/100|0,d=a%100,e=c>>2,f=c%4,g=(c+8)/25|0,h=(c-g+1)/3|0,i=(19*b+c-e-h+15)%30,k=d>>2,l=d%4,m=(32+2*f+2*k-i-l)%7,n=(b+11*i+22*m)/451|0,p=i+m-7*n+114;return Date.UTC(a,(p/31|0)-1,p%31+1)/JOUR}
/** n : jours depuis le 1er janvier 1970 ; rend le nom du jour férié, ou '' */
export function ferie(n){const d=new Date(n*JOUR),p=n-paques(d.getUTCFullYear());return p===1?'Lundi de Pâques':p===39?'Ascension':p===50?'Lundi de Pentecôte':FIXES[(d.getUTCMonth()+1)+'-'+d.getUTCDate()]||''}
export function jour(n){const d=new Date(n*JOUR),s=d.getUTCDay(),f=ferie(n);return{n,s,nom:JOURS[s],court:COURT[s],ferie:f,repos:s===0||!!f,genre:s===0||f?'dimanche':s===6?'samedi':'semaine',texte:JOURS[s]+' '+(d.getUTCDate()===1?'1er':d.getUTCDate())+' '+MOIS[d.getUTCMonth()]+' '+d.getUTCFullYear()}}
export const numero=(a,m,j)=>Date.UTC(a,m-1,j)/JOUR;
export const texteHeure=h=>{let m=Math.floor((h%24)*60+1e-6);m-=m%5;return(m/60|0)+' h '+String(m%60).padStart(2,'0')};
// [heure, part des véhicules, allure, part des passants]
const RYTHMES={
  semaine:[[0,.10,1,.12],[5,.16,1,.12],[6.3,.60,.95,.6],[7,1,.55,.9],[8.9,1,.58,1],[9.6,.72,.92,.85],[12,.84,.88,1],[14,.70,.95,.8],[16,.86,.85,.95],[16.5,1,.52,1],[18,1,.55,.9],[19,.62,.9,.6],[21,.34,1,.35],[23,.16,1,.18],[24,.10,1,.12]],
  samedi:[[0,.18,1,.18],[5.5,.12,1,.12],[7.5,.5,.95,.65],[10,.86,.75,1],[12,.88,.75,1],[14.5,.7,.92,.75],[17.5,.75,.85,.85],[20,.52,1,.65],[22.5,.34,1,.4],[24,.2,1,.2]],
  dimanche:[[0,.16,1,.15],[6,.10,1,.10],[8,.22,1,.3],[9.5,.36,1,.45],[12,.28,1,.28],[14.5,.28,1,.32],[16.2,.5,.92,.6],[17,.94,.55,.75],[19.8,.92,.6,.6],[20.6,.45,.95,.4],[22.5,.2,1,.2],[24,.12,1,.12]]};
export function rythme(h,j){const L=RYTHMES[j.genre];let i=1;h=((h%24)+24)%24;while(i<L.length-1&&L[i][0]<h)i++;const a=L[i-1],b=L[i],t=Math.max(0,Math.min(1,(h-a[0])/(b[0]-a[0]))),q=k=>a[k]+(b[k]-a[k])*t,allure=q(2);return{vehicules:q(1),allure,passants:q(3),bouchon:allure<.7,grands:allure<.8?.75:0}}
/** ce que la rue vit, en une phrase, pour le panneau */
export function moment(h,j){const r=rythme(h,j);if(j.repos){const d=j.ferie&&j.s!==0?j.ferie+'. ':'';return d+(h<6?'La ville dort.':h<9?'Matin calme : peu de monde dans les rues.':h<17?'Les familles pique-niquent au Barachois, la ville est calme.':h<20.2?'Tout le monde rentre : ça bouchonne.':'La semaine reprend demain.')}
  return r.bouchon?(h<12?'L’heure des bouchons du matin.':'L’heure des bouchons du soir.'):h<5.5||h>=21.5?'La ville dort.':h<7?'La ville se réveille.':j.s===6?'Samedi : on fait les courses en ville.':h>=11.5&&h<13.5?'La pause de midi : du monde sur les trottoirs.':h<17?'La journée suit son cours.':'La soirée commence.'}
export const VITESSES=[['Arrêté',0],['Doucement',1/120],['Vite',1/20]]; // heures de jeu par seconde : 2 secondes la minute ; 3 minutes de jeu par seconde
/** l'horloge : n jour, h heure, v vitesse (rang dans VITESSES) */
export function creerHorloge({n,h=8.6,v=1}){const C={n,h,v:Math.max(0,Math.min(2,v|0)),
  avance(dt){const p=VITESSES[C.v][1];if(!p||!(dt>0))return false;C.h+=dt*p;while(C.h>=24){C.h-=24;C.n++}return true},
  regler(h){C.h=((h%24)+24)%24},
  jour:()=>jour(C.n),date:()=>new Date(C.n*JOUR),rythme:()=>rythme(C.h,jour(C.n)),
  /** le prochain jour de la semaine voulu (0 dimanche), aujourd'hui compris */
  prochain(s){while(new Date(C.n*JOUR).getUTCDay()!==s)C.n++;return C.n},
  texte:()=>jour(C.n).court+' '+texteHeure(C.h)};return C}
// ---------- la lumière : tout vient de la hauteur du soleil (sinus), pas de l'heure ; l'hiver, la nuit tombe donc plus tôt
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mel=(a,b,t)=>a+(b-a)*t;
export const SOIR=.187; // hauteur du soleil au « Soir » du jeu (18 h 06, le 23 décembre)
/** y : sinus de la hauteur ; matin : avant midi. nuit 0..1, soir 0..1 (lumière dorée), eclat 0..1 (le soleil s'éteint à l'horizon, la lune prend le relais), force : le crépuscule baisse, teinte ou null, moment 0..3 */
export function lumiereDe(y,matin){const nuit=y>=SOIR?.5*(1-ss(SOIR,.30,y)):mel(1,.5,ss(-.08,SOIR,y)),dore=(y>=SOIR?1-ss(SOIR,.42,y):ss(-.09,.03,y))*(matin?.6:1),eclat=y>-.005?ss(-.005,.07,y):ss(.005,.10,-y);
  const S=matin?[1.05,.91,.76]:[1.12,.84,.62],N=[.16,.21,.36],teinte=y>=.42?null:y>=SOIR?S.map(v=>mel(v,1,ss(SOIR,.42,y))):S.map((v,i)=>Math.exp(mel(Math.log(N[i]),Math.log(v),ss(-.12,SOIR,y))));
  return{nuit,soir:dore,eclat,force:mel(.3,1,ss(-.05,.13,y)),teinte,moment:y<-.02?3:y<.26&&!matin?2:-1}}
// ---------- le dimanche des familles (dimanche.js) : de 9 h à 17 h 30, sans pluie
export const familleLa=(h,j,pluie=0)=>j.repos&&h>=9&&h<17.5&&!(pluie>.3);
/** ce que fait la personne i d'une famille de n : on cause, on mange, puis dominos (0, 1), sieste (2, 3) et boules (les deux dernières) */
export function acteDimanche(i,n,h){if(h<10.2||h>=17)return'causer';const joue=n>=4&&i<2;if(h<11.9)return joue&&n>4||joue&&h>=10.6?'dominos':'causer';if(h<13.25)return'manger';if(joue)return'dominos';if(h<14.6)return i<4&&(n<=4?i===2:true)?'sieste':'causer';return i>=n-2?'boules':'causer'}
