// Travail en tranches (15 déc. 2026) : une reconstruction longue (flore, décor) est découpée sur plusieurs images au lieu de bloquer une image entière.
// fabrique(x,z) est une fonction génératrice qui prépare tout dans des tampons, rend la main (yield) régulièrement, puis valide d'un seul coup à la fin.
export function tranche(fabrique){let g=null,att=null,pret=false;
 const api={
  demander(x,z){if(!pret){pret=true;for(const _ of fabrique(x,z));return;}if(g)att=[x,z];else g=fabrique(x,z);},
  avancer(ms){if(!g)return;const t0=performance.now();for(;;){if(g.next().done){g=att?fabrique(att[0],att[1]):null;att=null;if(!g)return;}if(performance.now()-t0>=ms)return;}},
  finir(){while(g)api.avancer(1e9);},
  actif:()=>!!g};
 return api;}
