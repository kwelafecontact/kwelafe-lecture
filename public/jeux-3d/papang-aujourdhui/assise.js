// L'assise des bâtiments (30 déc. 2026, demande de KWélafé : fenêtres à moitié dans la terre, maisons enfoncées).
// L'IGN donne le sol le plus bas sous une maison ; dans une pente, le relief du jeu (un point tous les 6 m) recouvrait donc
// le mur du haut, ses portes et ses fenêtres. Ici : une maison trop enterrée remonte, ses murs descendent toujours jusqu'au sol,
// et chaque mur connaît la hauteur du terrain à son pied pour n'ouvrir ses portes et fenêtres qu'au-dessus. ?assise=0 rend l'avant.
const borne=(v,a,b)=>v<a?a:v>b?b:v;
export const ACTIF=typeof location==='undefined'||new URLSearchParams(location.search).get('assise')!=='0';
export const NU_=-99; // « terrain inconnu » : aucune ouverture n'est touchée
/* de combien (m) remonter un bâtiment haut de H dont le terrain, au pied des murs, va de bas à haut au-dessus de sa base */
export function levee(H,bas,haut){return Math.max(0,Math.min(bas,8),Math.min(4.5,haut-(H-Math.min(1.9,H*.65))))} // jamais plus de 4,50 m : au-delà (bord de falaise, grand hangar), le bâtiment reste adossé à la pente
/* pose tous les bâtiments d'une ville ; solNu(x,z) en km. b.y change, b.pied dit jusqu'où les murs descendent */
export function asseoir({BAT,DX,X0,Z0,LX,LZ,solNu}){const o={n:0,leves:0,max:0,pied:0};if(!ACTIF)return o;
  BAT.forEach((L,k)=>{const wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ;for(const b of L){if(b.cache||b.absent||b.nu||!b.a[0]||b.a[0].length<6)continue;const G=[];
    for(const e of b.a)for(let i=0,m=e.length/2;i<m;i++){const j=(i+1)%m,dx=e[j*2]-e[i*2],dz=e[j*2+1]-e[i*2+1],c=Math.max(1,Math.ceil(Math.hypot(dx,dz)/2.5));for(let q=0;q<c;q++)G.push(solNu(wx+(e[i*2]+dx*q/c)/1000,wz+(e[i*2+1]+dz*q/c)/1000)*1000-b.y)}
    G.sort((p,q)=>p-q);const bas=G[0],haut=G[G.length>20?Math.floor(G.length*.92):G.length-1],l=levee(b.h,bas,haut);o.n++;
    if(l>.05){b.y+=l;b.leve=l;o.leves++;o.max=Math.max(o.max,l)}const p=Math.max(1.2,l-bas+.35);if(p>1.2)o.pied++;b.pied=p}});return o}
/* terrain au pied d'un mur, [début, fin] en mètres au-dessus de y0 : la droite passe au-dessus de toutes les bosses */
export function piedMur(sol,ax,az,bx,bz,D){if(!ACTIF)return null;const c=Math.max(1,Math.ceil(D/2.5)),g=[];for(let q=0;q<=c;q++)g.push(sol(ax+(bx-ax)*q/c,az+(bz-az)*q/c));
  let a=g[0],b=g[c],e=0;for(let q=1;q<c;q++)e=Math.max(e,g[q]-(a+(b-a)*q/c));a+=e;b+=e;return D>63?[Math.max(a,b),Math.max(a,b)]:[a,b]}
export const coder=(g,D)=>g?[borne(Math.round((g[0]+2)*20),0,255),borne(Math.round((g[1]+2)*20),0,255),Math.min(255,Math.round(D*4)),128]:[0,0,0,0];
/* place d'une fenêtre [bas, hauteur] quand le terrain est à g : relevée au-dessus du sol, ou null s'il n'en resterait presque rien */
export function ouverture(z,h,g){const b=Math.max(z,g+.2),r=z+h-b;return r<(b>z?.55:0)?null:[b,r]}
export const seuil=g=>g===NU_||(g>-.5&&g<.25); // une porte veut le sol devant elle
export const GLSL=`float kwT(float u){return vT.a>.4&&vT.a<.6?mix(vT.r,vT.g,clamp(u/max(.25,vT.b*63.75),0.,1.))*12.75-2.:-99.;}\n`;
