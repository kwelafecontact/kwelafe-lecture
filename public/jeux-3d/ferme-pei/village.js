// Fictional roles; no timed obligations or loss of trust.
export const PROFILS = [
 ['Jardinage','Je cultive des brèdes et je partage mes graines.','bred'],
 ['Culture de la canne','La canne peut être pressée pour obtenir du jus.','canne'],
 ['Cuisine','Les produits du jardin inspirent mes recettes.','tomate'],
 ['Verger','Je prends soin des arbres fruitiers.','mang'],
 ['Artisanat','Je découvre les techniques de tressage du vacoa.','bois'],
 ['Transmission','Je partage les souvenirs et les gestes du jardin.','patate'],
 ['Élevage','Les animaux ont besoin d’eau et de soins.','oeuf'],
 ['Marché','Je choisis les produits disponibles à la ferme.','letchi'],
 ['Eau','Je fais attention aux réserves d’eau.','chouchou'],
 ['Biodiversité','J’observe les fleurs et leurs pollinisateurs.','miel'],
 ['Jardin fleuri','Mon jardin créole est toujours fleuri : anthuriums, roses et hibiscus.','bred'],
 ['Jardin fleuri','J’arrose mes fleurs tous les matins, il faut les chouchouter.','chouchou'],
 ['Jardin fleuri','Un vieux jardin créole se transmet de gramoun en gramoun.','patate'],
 ['Jardin fleuri','Les roses de mon jardin sentent bon la Réunion d’autrefois.','tomate']
];
const valid = i => Number.isInteger(i)&&i>=0&&i<PROFILS.length;
export function relation(s,i){if(!valid(i))return null;if(!s.village||typeof s.village!=='object'||Array.isArray(s.village))s.village={};let r=s.village[i];if(!r||typeof r!=='object'||Array.isArray(r))r={};r.rencontre=r.rencontre===true;r.livraisons=Number.isSafeInteger(r.livraisons)?Math.max(0,Math.min(9999,r.livraisons)):0;s.village[i]=r;return r;}
export function rencontrer(s,i){const r=relation(s,i);if(!r||r.rencontre)return false;r.rencontre=true;return true;}
export function livraison(s,i){const r=relation(s,i);if(!r)return false;r.livraisons=Math.min(9999,r.livraisons+1);return true;}
export function confiance(r){return Math.min(5,Number(r.rencontre)+r.livraisons);}
export function preference(i,pool){const id=PROFILS[i]?.[2];return pool.includes(id)?id:null;}
export function avancer(p,dt,largeur,orage=false){dt=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));if(p.pause>0){p.pause=Math.max(0,p.pause-dt);return;}const cible=orage?p.abri:p.destination;const dx=cible-p.x;if(Math.abs(dx)<2){if(!orage){p.destination=p.destination===p.abri?p.autre:p.abri;p.pause=2+p.id%4;}return;}p.dir=Math.sign(dx);p.x=Math.max(60,Math.min(largeur-60,p.x+p.dir*Math.min(Math.abs(dx),p.v*dt)));p.ph+=dt*7;}
