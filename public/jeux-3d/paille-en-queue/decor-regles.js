// Règles du décor vivant de « Paille-en-queue » : où poussent cocotiers, filaos, bananiers, flamboyants et herbes.
// Fichier sans dépendance : il se teste seul (node outils/tester-decor.mjs). alt en mètres, pente = dénivelé / distance,
// vert = excès de vert du sol (g - moyenne de r et b), h = hasard 0..1. La canne à sucre n'en fait pas partie.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function reglesDecor(sd,h){
 if(!sd)return null;
 const {alt,pente,vert}=sd;
 if(alt<2||alt>2000||pente>1.2)return null;
 if(alt<30&&pente<.4&&h<.5)return h<.18?{type:'filao',dens:.5}:{type:'cocotier',dens:.3}; // sable et bord de mer : filaos (introduits en 1738) et cocotiers                                          // sable et bord de mer
 if(alt<320&&vert>-6&&vert<36&&pente<.6&&h>=.5&&h<.72)return {type:'flamboyant',dens:.4};              // bas et plutôt sec
 if(alt>=6&&alt<700&&vert>=16&&pente<.7&&h>=.72)return {type:'bananier',dens:clamp((vert-12)/22,0,1)*.7}; // bas et humide
 return null;
}
export function reglesHerbe(sd){
 if(!sd)return 0;
 const {alt,pente,vert}=sd;
 if(alt<3||alt>2200||pente>1.0||vert<6)return 0;
 return clamp((vert-4)/24,0,1)*(alt>1900?.5:1);
}
