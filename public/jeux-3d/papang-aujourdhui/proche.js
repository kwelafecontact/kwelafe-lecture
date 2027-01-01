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

// Des changements d'angle sans à-coup pour le mode film (1er janvier 2027, demande de KWélafé).
// D'un plan à l'autre : départ et arrivée en douceur (vitesse et accélération nulles aux deux bouts), d'autant plus long que le tour est grand.
const tour=a=>Math.atan2(Math.sin(a),Math.cos(a)),doux=u=>u*u*u*(u*(u*6-15)+10);
// plans : [angle, recul, hauteur] ; tenue : secondes passées sur un plan une fois arrivé
export function travelling(plans,tenue=6){
  let n,u,T,t,pose,de,da,vers;const M={plan:0};
  const lire=(q,tt)=>{const s=doux(Math.min(1,q)),m=(a,b)=>a*Math.pow(b/a,s);return[de[0]+da*s+.1*Math.sin(tt*.13),m(de[1],vers[1]),m(de[2],vers[2])]};
  M.repartir=()=>{n=0;u=1;T=1;t=0;pose=0;de=vers=plans[0];da=0;M.plan=0};
  // rend [angle, recul, hauteur, angle dans une seconde et demie (pour voir venir les murs)]
  M.pas=dt=>{t+=dt;if(u<1)u=Math.min(1,u+dt/T);else if((pose+=dt)>tenue){de=vers;n=(n+1)%plans.length;vers=plans[n];da=tour(vers[0]-de[0]);
      T=Math.min(10,4+2.2*Math.abs(da)+1.1*Math.abs(Math.log(vers[1]/de[1])));u=0;pose=0;M.plan=n}
    const q=lire(u,t);q.push(lire(u+1.5/T,t+1.5)[0]);return q};
  M.repartir();return M}
// ressort sans rebond : o[k] rejoint le but sans jamais changer de vitesse d'un coup ; w : vivacité
export function ressort(o,k,but,w,dt){const v=o['v'+k]||0,x=o[k]-but,e=Math.exp(-w*dt),m=(v+w*x)*dt;o['v'+k]=(v-w*m)*e;return o[k]=but+(x+m)*e}
