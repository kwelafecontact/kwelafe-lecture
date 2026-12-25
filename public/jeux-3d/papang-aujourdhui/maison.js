// Rue de Paris, lot 15 : on entre dans la maison de Boisvilliers (n° 39). Plan et meubles qui arrêtent : donnees/boisvilliers.json,
// écrit par outils/papang-aujourdhui/monuments9.py. L'intérieur est IMAGINÉ (aucun plan ni relevé trouvé).
// Repère de la maison : u vers la droite, v vers le fond, en mètres ; deux niveaux, un escalier qui les relie.
export function creerMaison(P){
  const c=Math.cos(P.r),s=Math.sin(P.r),E=P.esc,[F0,F1]=P.F;
  const loc=(x,z)=>{const a=(x-P.x)*1000,b=(z-P.z)*1000;return[a*c-b*s,-(a*s+b*c)]};
  const monde=(u,v)=>[P.x+(u*c-v*s)/1000,P.z+(-u*s-v*c)/1000];
  const M={niv:0,plan:P,loc,monde};
  const pres=(x,z)=>Math.abs(x-P.x)<.03&&Math.abs(z-P.z)<.03;
  const enEsc=(u,v)=>u>E.x0-.02&&u<E.x1&&v>=E.y0&&v<=E.y1;
  const NM=20,haut=v=>Math.min(NM,Math.floor((E.y1-v)/(E.y1-E.y0)*NM+1e-6)+1)/NM; // les vingt marches dessinées : on pose le pied dessus, une pente droite l'enfonçait de 18 cm
  const dans=(u,v)=>{let d=false;const Q=P.contour;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const[a,b]=Q[i],[e,f]=Q[j];if(b>v!==f>v&&u<(e-a)*(v-b)/(f-b)+a)d=!d}return d};
  // à l'abri des murs : la maison et le pas de la porte ; là, ce sont les murs du plan qui arrêtent, pas le volume du toit
  M.zone=(x,z)=>{if(!pres(x,z))return false;const[u,v]=loc(x,z);return dans(u,v)||Math.abs(u)<1.7&&v>-.8&&v<.4};
  M.dedans=(x,z)=>{if(!pres(x,z))return false;const[u,v]=loc(x,z);return dans(u,v)};
  M.sol=(x,z)=>{if(!pres(x,z))return null;const[u,v]=loc(x,z);let h=null;
    if(dans(u,v))h=enEsc(u,v)?F0+haut(v)*(F1-F0):P.F[M.niv];
    else if(v<=0&&v>-.38&&Math.abs(u)<1.45)h=.53;else if(v<=0&&v>-.72&&Math.abs(u)<1.75)h=.34;
    return h===null?null:P.y+h/1000};
  M.bute=(x,z)=>{if(!pres(x,z))return false;const[u,v]=loc(x,z);for(const [a,b,e,f] of P.bute[M.niv])if(u>a&&u<e&&v>b&&v<f)return true;return false};
  // le niveau suit le marcheur : on ne change d'étage que par l'escalier
  M.suivre=(x,z)=>{if(!pres(x,z)){M.niv=0;return}const[u,v]=loc(x,z);if(!dans(u,v))M.niv=0;else if(enEsc(u,v))M.niv=haut(v)>.5?1:0};
  const PIECES=[[-3.65,3.65,0,1.75,'la varangue','la galerie de l’étage'],[-1.5,1.5,1.75,17.3,'le couloir','le palier'],[-7.75,-5.7,1.75,5.7,'le bureau','le boudoir'],
    [-5.7,-1.5,1.75,9,'le salon','la grande chambre'],[-5.7,-1.5,9,17.3,'l’office','la chambre des enfants'],[1.5,7,1.75,11,'la salle à manger','la seconde chambre'],[1.5,4.8,11,17.3,'le petit salon','le cabinet de toilette']];
  M.piece=(x,z)=>{const[u,v]=loc(x,z),p=PIECES.find(q=>u>=q[0]&&u<q[1]&&v>=q[2]&&v<q[3]);return p?p[4+M.niv]:''};
  return M;
}
// la matière du dedans : pas de soleil à travers le toit, une lumière douce cuite dans les couleurs selon l'orientation de chaque face
export function meubler(T,scene,geo,P){
  const g=geo.clone(),n=g.attributes.normal,k=g.attributes.color,q=g.attributes.position,col=new Float32Array(k.count*3),c=Math.cos(P.r),s=Math.sin(P.r),[F0,F1]=P.F;
  for(let i=0;i<k.count;i++){const ny=n.getY(i),nx=n.getX(i),nz=n.getZ(i),y=q.getY(i)*1000,h=y-(y>F1-.05?F1:F0);
    const l=(.93+.13*ny+.09*(nx*c-nz*s)+.05*(-nx*s-nz*c))*(Math.abs(ny)<.5?.86+.14*Math.min(1,Math.max(0,h)/1.1):1);
    col[i*3]=k.getX(i)*l*1.02;col[i*3+1]=k.getY(i)*l;col[i*3+2]=k.getZ(i)*l*.96}
  g.setAttribute('color',new T.BufferAttribute(col,3));
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),o=new T.Mesh(g,mat);o.position.set(P.x,P.y,P.z);o.rotation.y=P.r;o.visible=false;scene.add(o);
  return{o,nuit:nu=>mat.color.setRGB(1-.25*nu,1-.4*nu,1-.58*nu),voir:(x,z,h)=>{o.visible=Math.hypot(x-P.x,z-P.z,h)<.09}};
}
