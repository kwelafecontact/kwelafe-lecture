// Calendrier réunionnais : UTC+4 toute l'année. Probabilités ludiques, pas des prévisions réelles.
export function moisReunion(t=Date.now()){return new Date(t+4*3600000).getUTCMonth()+1;}
export function calendrier(m){if(!Number.isInteger(m)||m<1||m>12)throw new RangeError('mois');const ete=m>=11||m<=4;return {mois:m,ete,transition:[4,5,10,11].includes(m),nom:ete?'Été austral':'Hiver austral',conseil:ete?'Observe la pluie et les réserves d’eau.':'Observe les alizés et économise l’eau.'};}
export function poidsMeteo(m,probleme=false){const {ete}=calendrier(m);return {soleil:ete?34:42,nuages:20,pluie:ete?26:15,orage:probleme?(ete?7:3):0,vent:ete?5:12,canicule:ete?(probleme?7:0):0,secheresse:probleme?(ete?2:6):0};}
export function tirerMeteo(m,probleme=false,alea=Math.random){const poids=poidsMeteo(m,probleme);let r=Math.max(0,Math.min(0.999999999,alea()))*Object.values(poids).reduce((a,b)=>a+b,0);for(const [k,v] of Object.entries(poids)){if(r<v)return k;r-=v;}return 'soleil';}
export const MOIS=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
