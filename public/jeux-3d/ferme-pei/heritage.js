// Carnet culturel facultatif, sans récompense monétaire ni échéance.
export const FICHES=Object.freeze({
 maloya:{titre:'Le maloya',categorie:'Musique',habitant:5,texte:'Le maloya associe musique, chant et danse. Lié à l’histoire de l’esclavage et à la mémoire des ancêtres, il est inscrit au patrimoine culturel immatériel de l’humanité depuis 2009.',question:'En quelle année le maloya a-t-il été inscrit par l’UNESCO ?',choix:['1848','2009','2020'],bonne:1,source:'UNESCO — Le Maloya',url:'https://ich.unesco.org/fr/RL/le-maloya-00249'},
 liberte:{titre:'Le 20 décembre',categorie:'Mémoire',habitant:5,texte:'Le 20 décembre 1848 marque l’abolition de l’esclavage à La Réunion. Cette date invite à se souvenir des personnes réduites en esclavage et à défendre la liberté et la dignité humaine.',question:'Que commémore le 20 décembre à La Réunion ?',choix:['La fin des récoltes','Le début de l’hiver','L’abolition de l’esclavage'],bonne:2,source:'Préfecture de La Réunion — 174e anniversaire',url:'https://www.reunion.gouv.fr/Actualites/Discours-du-prefet-de-La-Reunion/174eme-anniversaire-de-l-abolition-de-l-esclavage-a-La-Reunion'},
 vacoa:{titre:'Le tressage du vacoa',categorie:'Artisanat',habitant:4,texte:'Le tressage du vacoa est un savoir-faire pratiqué à La Réunion. Les feuilles servent à fabriquer différents objets artisanaux, notamment des paniers.',question:'Quel matériau est utilisé dans ce savoir-faire ?',choix:['Les feuilles du vacoa','Le sucre','Les grains de café'],bonne:0,source:'Île de La Réunion Tourisme — Association Vacoa Tradition',url:'https://www.reunion.fr/offres/association-vacoa-tradition-bras-panon-fr-5364452/'}
});
const valide=id=>Object.hasOwn(FICHES,id);
export function carnet(s){const ancien=s.patrimoineCulturel;const r={};if(ancien&&typeof ancien==='object'&&!Array.isArray(ancien))for(const id of Object.keys(FICHES))if(ancien[id]===true)r[id]=true;s.patrimoineCulturel=r;return r;}
export function repondre(s,id,index){if(!valide(id)||index!==FICHES[id].bonne)return false;const r=carnet(s);if(r[id])return false;r[id]=true;return true;}
export function bilan(s){return {acquis:Object.keys(carnet(s)).length,total:Object.keys(FICHES).length};}
export function pourHabitant(i){return Object.keys(FICHES).filter(id=>FICHES[id].habitant===i);}
export function dateReunion(t=Date.now()){const d=new Date(t+4*3600000);return {mois:d.getUTCMonth()+1,jour:d.getUTCDate()};}
export function memoireDuJour(t=Date.now()){const d=dateReunion(t);return d.mois===12&&d.jour===20?'liberte':null;}
