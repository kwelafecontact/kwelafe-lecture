// Parcours facultatifs : aucune consommation, aucune récompense économique.
const parcours = (etapes, question, choix, bonne) => ({etapes,question,choix,bonne});
export const GUIDES = {
 moulin: parcours(['Préparer la canne','Presser les tiges','Recueillir le jus'], 'Que recueille le moulin ?', ['Du jus de canne','Des grains de café'],0),
 usine: parcours(['Broyer la canne','Extraire et clarifier le jus','Concentrer le jus','Cristalliser et séparer le sucre'], 'Quel résidu fibreux peut fournir de l’énergie ?', ['La bagasse','La vanille'],0),
 sechoir: parcours(['Échaudage','Étuvage','Séchage','Affinage'], 'Quelle étape suit le séchage ?', ['La plantation','L’affinage'],1),
 torrefaction: parcours(['Récolter les cerises','Préparer et sécher les grains','Décortiquer','Torréfier puis refroidir'], 'Que fait-on après la torréfaction ?', ['Refroidir les grains','Planter les grains chauds'],0),
 distillerie: parcours(['Préparer la matière végétale','Entraîner les composés aromatiques par la vapeur','Condenser la vapeur','Séparer l’huile et l’eau aromatique'], 'Que fait le condenseur ?', ['Il refroidit la vapeur','Il broie les feuilles'],0),
 pressoir: parcours(['Trier et laver les fruits','Préparer les fruits','Presser pour le jus ou cuire pour la confiture','Conditionner le produit'], 'Quel procédé produit le jus ?', ['Le pressage','La torréfaction'],0),
 vacoa: parcours(['Préparer les feuilles','Sécher les feuilles','Préparer les lanières','Tresser'], 'Quel geste forme le panier ?', ['Le tressage','La distillation'],0)
};
export function progression(state,id){ if(!Object.hasOwn(GUIDES,id)) return null; if(!state.ateliersDecouverts || typeof state.ateliersDecouverts!=='object' || Array.isArray(state.ateliersDecouverts)) state.ateliersDecouverts={}; const n=state.ateliersDecouverts[id]; return Number.isInteger(n)?Math.max(0,Math.min(GUIDES[id].etapes.length+1,n)):0; }
export function avancer(state,id){const n=progression(state,id);if(n===null||n>=GUIDES[id].etapes.length)return false;state.ateliersDecouverts[id]=n+1;return true;}
export function repondre(state,id,index){const n=progression(state,id);if(n===null||n!==GUIDES[id].etapes.length||index!==GUIDES[id].bonne)return false;state.ateliersDecouverts[id]=n+1;return true;}
export function phaseRecette(r,f,duree,maintenant){const e=r.etapes||['Préparation','Transformation','Finition'];const p=Number.isFinite(f.t0)&&duree>0?Math.max(0,Math.min(1,(maintenant-f.t0)/(duree*1000))):0;return {etape:e[Math.min(e.length-1,Math.floor(p*e.length))],progression:p};}
