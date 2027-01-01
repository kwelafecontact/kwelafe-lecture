// Le plan proche de la caméra, aussi loin qu'on peut sans rien couper (1er janvier 2027, bâtiments qui scintillaient au loin, signalé par KWélafé).
// La finesse de la profondeur au loin dépend presque uniquement de lui : à 35 cm du nez, à 6 km on ne distinguait plus 6 m, et le terrain repassait
// à travers les maisons. On l'avance donc dès que le sol, les murs et le sujet le permettent (?proche=0 : les valeurs d'avant). Distances en km.
const AVANT=typeof location!=='undefined'&&/[?&]proche=0/.test(location.search);
const TOUR=[[1,0],[.7,.7],[0,1],[-.7,.7],[-1,0],[-.7,-.7],[0,-1],[.7,-.7]];
// base : la valeur sûre tout contre un mur ; sujet : distance de l'œil à ce que l'on suit ; maxi : au plus
export function planProche({ville,sol,cam,base,sujet,maxi=.0024}){
  if(AVANT)return base;const p=cam.position;let n=Math.min(maxi,sujet*.32,Math.max(0,p.y-Math.max(sol(p.x,p.z),0))*.8);
  if(n<=base)return base;
  // quelque chose tout autour (mur, grille, poteau, toit, tronc) : on revient à la valeur sûre
  for(const r of[n*1.9,n]){for(const[c,s]of TOUR){const x=p.x+c*r,z=p.z+s*r;if(ville.toitEn(x,z)>p.y-n||ville.bute(x,z)&&p.y-sol(x,z)<.004)return base}}
  return n}
