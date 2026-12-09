// Flore en 3D à base du nombre d'or (8 déc. 2026) : les plantes qui n'avaient qu'un billboard reçoivent un vrai volume, généré ici en JavaScript.
// Règles communes, toutes tirées de φ = 1,618 : tronc = 1/φ² de la hauteur, houppier = 1/φ de sa hauteur en rayon, branches et folioles réduites de 1/φ à chaque niveau,
// feuilles, pétales et fleurons posés à l'angle d'or (137,508°), nombres de feuilles et de pétales pris dans la suite de Fibonacci (5, 8, 13, 21, 34).
// On construit à la hauteur réelle en mètres (colonne 5 de flore-data.js) pour garder les bonnes proportions, puis on ramène à la hauteur 1 comme les modèles Blender. `?phi=0` pour couper et garder les billboards.
export const PHI=(1+Math.sqrt(5))/2, ANGLE_OR=Math.PI*2/(PHI*PHI); // 137,508°
export const FIB=[1,2,3,5,8,13,21,34,55];
const DEG=Math.PI/180;
const lin=h=>{const r=(h>>16&255)/255,g=(h>>8&255)/255,b=(h&255)/255;return [Math.pow(r,2.2),Math.pow(g,2.2),Math.pow(b,2.2)];};

// ---------- Constructeur de maillage ----------
class Maillage{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[];}
  v(x,y,z,nx,ny,nz,c){const l=Math.hypot(nx,ny,nz)||1;this.p.push(x,y,z);this.n.push(nx/l,ny/l,nz/l);this.c.push(c[0],c[1],c[2]);return this.p.length/3-1;}
  tri(a,b,c){this.i.push(a,b,c);}
  // tronc / branche conique
  tube(p0,p1,r0,r1,col,n=6){
    const ax=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],L=Math.hypot(...ax)||1,a=[ax[0]/L,ax[1]/L,ax[2]/L];
    let u=Math.abs(a[1])<.9?[0,1,0]:[1,0,0];
    let s=[u[1]*a[2]-u[2]*a[1],u[2]*a[0]-u[0]*a[2],u[0]*a[1]-u[1]*a[0]];const ls=Math.hypot(...s);s=s.map(x=>x/ls);
    const t=[a[1]*s[2]-a[2]*s[1],a[2]*s[0]-a[0]*s[2],a[0]*s[1]-a[1]*s[0]];
    const b0=this.p.length/3;
    for(let k=0;k<n;k++){const an=k/n*Math.PI*2,cx=Math.cos(an),sx=Math.sin(an);
      const d=[s[0]*cx+t[0]*sx,s[1]*cx+t[1]*sx,s[2]*cx+t[2]*sx];
      const sh=.88+.12*Math.cos(an*2);const cc=[col[0]*sh,col[1]*sh,col[2]*sh];
      this.v(p0[0]+d[0]*r0,p0[1]+d[1]*r0,p0[2]+d[2]*r0,d[0],d[1],d[2],cc);
      this.v(p1[0]+d[0]*r1,p1[1]+d[1]*r1,p1[2]+d[2]*r1,d[0],d[1],d[2],cc);}
    for(let k=0;k<n;k++){const a0=b0+k*2,a1=b0+((k+1)%n)*2;this.tri(a0,a1,a0+1);this.tri(a1,a1+1,a0+1);}
  }
  // houppier, fruit, fleuron : icosphère déformée
  blob(c,rx,ry,rz,col,rng,jit=.14,niv=1,haut=.22){
    const G=niv?ICO1:ICO0,b0=this.p.length/3;
    for(let k=0;k<G.v.length;k+=3){const ux=G.v[k],uy=G.v[k+1],uz=G.v[k+2];const j=1+(rng()-.5)*2*jit;
      const sh=1+haut*uy;this.v(c[0]+ux*rx*j,c[1]+uy*ry*j,c[2]+uz*rz*j,ux/rx,uy/ry,uz/rz,[Math.min(1,col[0]*sh),Math.min(1,col[1]*sh),Math.min(1,col[2]*sh)]);}
    for(const t of G.i)this.i.push(b0+t);
  }
  // feuille en lame courbe : base, direction, longueur, largeur, affaissement (0 dressée … 1 tombante)
  feuille(base,dir,len,w,aff,col,col2,segs=4,forme=0){
    const dl=Math.hypot(...dir)||1,d=[dir[0]/dl,dir[1]/dl,dir[2]/dl];
    let sx=[-d[2],0,d[0]];let ls=Math.hypot(...sx);if(ls<1e-4){sx=[1,0,0];ls=1;}sx=sx.map(x=>x/ls);
    const b0=this.p.length/3;
    for(let k=0;k<=segs;k++){const t=k/segs;
      const px=base[0]+d[0]*len*t,py=base[1]+d[1]*len*t-aff*len*t*t*.9,pz=base[2]+d[2]*len*t;
      const ww=forme===1?w*Math.sin(Math.PI*Math.min(1,t*1.15))*(1-.2*t):forme===2?w*(1-t*.9):w*Math.sin(Math.PI*Math.pow(t,.72));
      const cc=col2?[col[0]+(col2[0]-col[0])*t,col[1]+(col2[1]-col[1])*t,col[2]+(col2[2]-col[2])*t]:col;
      // normale : perpendiculaire à la lame, tournée vers le haut
      const tx=d[0],ty=d[1]-aff*1.8*t,tz=d[2];
      let nx=ty*sx[2]-tz*sx[1],ny=tz*sx[0]-tx*sx[2],nz=tx*sx[1]-ty*sx[0];if(ny<0){nx=-nx;ny=-ny;nz=-nz;}
      this.v(px-sx[0]*ww,py,pz-sx[2]*ww,nx,ny,nz,cc);this.v(px+sx[0]*ww,py,pz+sx[2]*ww,nx,ny,nz,cc);}
    for(let k=0;k<segs;k++){const a=b0+k*2;this.tri(a,a+1,a+2);this.tri(a+1,a+3,a+2);}
  }
  // pétale ou foliole (quad plat) : même principe, plus court
  petale(base,dir,len,w,col,col2){this.feuille(base,dir,len,w,0,col,col2,2,1);}
  fini(H){
    // hauteur exacte demandée : on remet le modèle à l'échelle réelle, sol à y = 0
    let mn=1e9,mx=-1e9;for(let k=1;k<this.p.length;k+=3){mn=Math.min(mn,this.p[k]);mx=Math.max(mx,this.p[k]);}
    const f=H/Math.max(1e-4,mx-mn);
    const pos=new Float32Array(this.p.length);for(let k=0;k<pos.length;k+=3){pos[k]=this.p[k]*f;pos[k+1]=(this.p[k+1]-mn)*f;pos[k+2]=this.p[k+2]*f;}
    return {pos,nor:new Float32Array(this.n),col:new Float32Array(this.c),idx:new Uint16Array(this.i)};
  }
}
// icosphère (niveau 0 : 20 faces, niveau 1 : 80 faces)
function icosphere(niv){
  const t=PHI;let v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(a=>{const l=Math.hypot(...a);return a.map(x=>x/l);});
  let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let s=0;s<niv;s++){const cache=new Map(),nf=[];
    const mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(cache.has(k))return cache.get(k);const m=[(v[a][0]+v[b][0])/2,(v[a][1]+v[b][1])/2,(v[a][2]+v[b][2])/2],l=Math.hypot(...m);v.push(m.map(x=>x/l));cache.set(k,v.length-1);return v.length-1;};
    for(const [a,b,c] of f){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);nf.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]);}
    f=nf;}
  return {v:v.flat(),i:f.flat()};
}
const ICO0=icosphere(0),ICO1=icosphere(1);

function graine(s){let x=(s*2654435761)>>>0||1;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const sombre=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];

// ---------- Familles ----------
// Arbre à houppier rond : tronc 1/φ² de la hauteur, houppier de rayon (hauteur du houppier)/φ, blobs de feuillage sur une spirale d'or.
function arbre(H,o,m,rng){
  const tf=o.tf??1/(PHI*PHI),tr=lin(o.tr),lf=lin(o.lf),lf2=lin(o.lf2??o.lf);
  const hT=H*tf,hC=H-hT,R=(o.w??1/PHI)*hC*(o.large??1);           // rayon du houppier = hauteur du houppier / φ
  const r0=H*(o.th??.042);
  const nb=o.nb??(H>6?21:13),nbr=o.br??8;
  const cy=hT+hC*.5;
  m.tube([0,0,0],[0,hT*1.02,0],r0,r0/PHI,tr,7);
  const ctr=[0,0,0];
  const pts=[];
  for(let i=0;i<nb;i++){
    const u=(i+.5)/nb,an=i*ANGLE_OR,rr=R*Math.sqrt(u)*.82,y=cy+hC*.5*Math.sqrt(Math.max(0,1-Math.pow(rr/(R*1.02),2)))*(o.dome??.8)-hC*.22+(rng()-.5)*hC*.08;
    pts.push([Math.cos(an)*rr,Math.max(hT*.9,y),Math.sin(an)*rr,u]);
  }
  // branches : de la tête du tronc vers les 8 premiers blobs, section divisée par φ
  for(let i=0;i<Math.min(nbr,pts.length);i++){const q=pts[(i*3)%pts.length];m.tube([0,hT*.92,0],[q[0]*.8,q[1]-hC*.08,q[2]*.8],r0/PHI,r0/(PHI*PHI*PHI),tr,5);}
  const bs=R*(o.bs??.46);
  for(const q of pts){m.blob([q[0],q[1],q[2]],bs,bs*(o.aplat??.78),bs,mix(lf,lf2,q[3]),rng);}
  m.blob([0,hT+hC*.62,0],bs*1.05,bs*.9,bs*1.05,lf,rng);
  if(o.fl){const fl=lin(o.fl),nf=o.nfl??21;for(let i=0;i<nf;i++){const an=i*ANGLE_OR,e=Math.acos(1-(i+.5)/nf*.9),rr=R*1.04;
    m.blob([Math.sin(e)*Math.cos(an)*rr,cy+Math.cos(e)*hC*.46,Math.sin(e)*Math.sin(an)*rr],bs*.2,bs*.14,bs*.2,fl,rng,.1,0,.1);}}
  if(o.fr){const fr=lin(o.fr);for(let i=0;i<(o.nfr??8);i++){const an=i*ANGLE_OR+.5,rr=R*.7;m.blob([Math.cos(an)*rr,cy-hC*.18,Math.sin(an)*rr],bs*.22,bs*.26,bs*.22,fr,rng,.08,0,.15);}}
  if(o.racines){const nr=o.racines;for(let i=0;i<nr;i++){const an=i*ANGLE_OR,rr=R*(.35+.5*((i*PHI)%1));m.tube([Math.cos(an)*rr,cy-hC*.12,Math.sin(an)*rr],[Math.cos(an)*rr*1.05,0,Math.sin(an)*rr*1.05],r0*.28,r0*.55,tr,4);}}
}
// Conifère ou arbre étagé : cônes empilés dont le rayon baisse de 1/φ tous les deux étages.
function conifere(H,o,m,rng){
  const tr=lin(o.tr),lf=lin(o.lf),lf2=lin(o.lf2??o.lf),nt=o.nt??8;
  const Rm=H*(o.w??.2),h0=H*(o.tf??.382*.4);
  m.tube([0,0,0],[0,H*.9,0],H*.018,H*.006,tr,6);
  for(let i=0;i<nt;i++){const u=i/nt,y0=h0+(H-h0)*u,hh=(H-h0)/nt*PHI*(o.hauteurEtage??1.15);
    const r=Rm*Math.pow(1/PHI,u*2.2)*(1-u*.35)*(o.plat?1.3:1);
    if(o.plat){m.blob([0,y0+hh*.15,0],r,hh*.22,r,mix(lf,lf2,u),rng,.12);}
    else{m.tube([0,y0,0],[0,y0+hh,0],r,r*.06,mix(lf,lf2,u*(i%2?.4:1)),9);}}
}
// Palmier : tronc légèrement penché, palmes en nombre de Fibonacci, posées à l'angle d'or, longues de H/φ³… à H/φ².
function palmier(H,o,m,rng){
  const tr=lin(o.tr),lf=lin(o.lf),lf2=lin(o.lf2??o.lf);
  const hT=H*(o.tf??.88),r0=H*(o.th??.028),bul=o.bul??0,pen=o.pen??.05;
  const seg=6;let prev=[0,0,0];
  for(let k=1;k<=seg;k++){const t=k/seg,rad=r0*(1-.38*t)*(1+bul*Math.sin(Math.PI*Math.min(1,t*1.1)*.9)),p=[pen*H*t*t,hT*t,0];
    const rp=r0*(1-.38*(k-1)/seg)*(1+bul*Math.sin(Math.PI*Math.min(1,(k-1)/seg*1.1)*.9));
    m.tube(prev,p,rp,rad,sombre(tr,.9+.1*(k%2)),7);prev=p;}
  const top=prev,n=o.n??13,L=H*(o.fl??.3);
  for(let i=0;i<n;i++){
    const an=i*ANGLE_OR,lev=.55-.7*(i/n)+(rng()-.5)*.12;     // les palmes jeunes sont dressées, les vieilles retombent
    const dir=[Math.cos(an)*Math.cos(lev),Math.sin(lev)+.35,Math.sin(an)*Math.cos(lev)];
    if(o.eventail){ // palme palmée : pétiole puis lame en éventail
      const dl=Math.hypot(...dir),d=dir.map(x=>x/dl),ext=[top[0]+d[0]*L*.55,top[1]+d[1]*L*.55-L*.1,top[2]+d[2]*L*.55];
      m.tube(top,ext,r0*.18,r0*.1,tr,3);
      for(let b=0;b<8;b++){const a2=(b/7-.5)*PHI*1.05,dd=[d[0]*Math.cos(a2)-d[2]*Math.sin(a2),d[1]*.6,d[0]*Math.sin(a2)+d[2]*Math.cos(a2)];
        m.feuille(ext,dd,L*.5,L*.07,.25,lf,lf2,3,2);}
    }else if(o.pinnee??true){
      const dl=Math.hypot(...dir),d=dir.map(x=>x/dl),aff=.7+.3*(i/n);
      m.feuille(top,d,L,L*.035,aff,tr,lf,4,2);                // rachis
      const nf=o.folioles??8,sx=[-d[2],0,d[0]],ls=Math.hypot(...sx)||1;
      for(let f=1;f<=nf;f++){const t=f/(nf+1),px=top[0]+d[0]*L*t,py=top[1]+d[1]*L*t-aff*L*t*t*.9,pz=top[2]+d[2]*L*t,lg=L*.32*Math.sin(Math.PI*Math.pow(t,.8))*(1/PHI+.2);
        for(const sgn of [-1,1])m.petale([px,py,pz],[sx[0]/ls*sgn*.9+d[0]*.25,-.45,sx[2]/ls*sgn*.9+d[2]*.25],lg,L*.018,lf,lf2);}
    }else m.feuille(top,dir,L,L*.16,.8,lf,lf2,4,1);
  }
  if(o.regime){const rg=lin(o.regime);for(let i=0;i<5;i++)m.blob([top[0]+Math.cos(i*ANGLE_OR)*r0*1.6,top[1]-r0*1.6*(1+i*.3),top[2]+Math.sin(i*ANGLE_OR)*r0*1.6],r0*.7,r0*.9,r0*.7,rg,rng,.1,0);}
}
// Fougère arborescente : stipe sombre et 21 frondes finement divisées.
// Fougère arborescente (fanjan, 9 déc. 2026) : stipe fibreux sombre à anneaux (cicatrices des anciennes frondes), 21 frondes arquées (nombre de Fibonacci, angle d'or),
// chacune faite d'un rachis qui monte puis retombe et de 13 paires de pennes (la plus grande au milieu, plus courte vers la pointe), crosses enroulées au centre, frondes mortes brunes qui pendent.
function fougere(H,o,m,rng){
  const tr=lin(o.tr),tr2=sombre(tr,.62),lf=lin(o.lf),lf2=lin(o.lf2??o.lf),mort=lin(0x7a6542),jeune=lin(0xa6c868);
  const hT=H*.66,r0=H*.034,seg=8,pen=.05;let prev=[0,0,0];
  for(let k=1;k<=seg;k++){const t=k/seg,p=[pen*H*t*t,hT*t,0],ra=r0*(1-.3*t)*(k===1?1.12:1),rp=r0*(1-.3*(k-1)/seg)*(k===1?1.12:1);
    m.tube(prev,p,rp,ra,k%2?tr:tr2,7);prev=p;}
  const top=prev,n=21,L=H*.46,nP=13;
  const rachis=(i,an,el0,L0,grav,col)=>{
    const pts=[top],hx=Math.cos(an),hz=Math.sin(an);let dx=hx*Math.cos(el0),dy=Math.sin(el0),dz=hz*Math.cos(el0),q=top;
    for(let k=1;k<=8;k++){dy-=grav/8;const dl=Math.hypot(dx,dy,dz);q=[q[0]+dx/dl*L0/8,q[1]+dy/dl*L0/8,q[2]+dz/dl*L0/8];pts.push(q);}
    return pts;};
  for(let i=0;i<n;i++){
    const an=i*ANGLE_OR,u=i/n,el0=1.15-1.0*u+(rng()-.5)*.12,L0=L*(.72+.28*(1-Math.abs(u-.45)))*(0.92+rng()*.16),grav=.5+1.5*u;
    const pts=rachis(i,an,el0,L0,grav);
    for(let k=0;k<8;k++)m.tube(pts[k],pts[k+1],H*.011*(1-k/10),H*.011*(1-(k+1)/10),sombre(lf,.7),3);
    for(let k=2;k<=8;k++){
      const a=pts[k-1],b=pts[k],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],tl=Math.hypot(...t)||1,tt=[t[0]/tl,t[1]/tl,t[2]/tl];
      const sx=[-tt[2],0,tt[0]],sl=Math.hypot(...sx)||1,s=[sx[0]/sl,0,sx[2]/sl],f=(k-1)/8;
      const lg=L0*.3*Math.sin(Math.PI*Math.pow(f,.7))*(.55+.45*(1-f))+L0*.04,w=lg*.24;
      for(const sg of [-1,1])for(const frac of [.35,.8]){
        const base=[a[0]+t[0]*frac,a[1]+t[1]*frac,a[2]+t[2]*frac];
        m.feuille(base,[s[0]*sg*.95+tt[0]*.4,.2-.1*u,s[2]*sg*.95+tt[2]*.4],lg,w,.3+.25*u,mix(lf,lf2,f*.8+rng()*.2),mix(lf,lf2,.3),2,1);}
    }
    m.feuille(pts[8],[pts[8][0]-pts[7][0],pts[8][1]-pts[7][1]+.01,pts[8][2]-pts[7][2]],L0*.09,L0*.03,.4,lf2,lf2,2,1);
  }
  // frondes mortes brunes qui pendent sous la couronne
  for(let i=0;i<5;i++){const an=i*ANGLE_OR*1.7+.4,pts=rachis(i,an,.05,L*.55,1.7);
    for(let k=0;k<8;k++)m.tube([pts[k][0],pts[k][1]-H*.01,pts[k][2]],[pts[k+1][0],pts[k+1][1]-H*.01,pts[k+1][2]],H*.006,H*.004,mort,3);}
  // crosses : jeunes frondes enroulées au centre
  for(let c=0;c<3;c++){const an=c*ANGLE_OR*2,pts=[];for(let k=0;k<=7;k++){const t=k/7,a2=t*4.4;pts.push([top[0]+Math.cos(an)*(.03+.07*t)*H*.6,top[1]+H*.1*t+Math.sin(a2)*H*.016,top[2]+Math.sin(an)*(.03+.07*t)*H*.6+Math.cos(a2)*H*.014*(1-t)]);}
    for(let k=0;k<7;k++)m.tube(pts[k],pts[k+1],H*.009*(1-k/10),H*.008*(1-(k+1)/10),jeune,3);}
}
// Cryptomeria du Japon (9 déc. 2026) : cône étroit et dense, branches par spirale d'or (55 touffes, nombre de Fibonacci) qui montent et retombent, sans étages réguliers ;
// chaque touffe de feuillage a une branche, et une touffe pendante en dessous ; flèche fine au sommet ; tronc brun rouge fibreux.
function cryptomeria(H,o,m,rng){
  const tr=lin(o.tr),lf=lin(o.lf),lf2=lin(o.lf2??o.lf),nT=55;
  m.tube([0,0,0],[H*.01,H*.55,0],H*.034,H*.017,tr,7);m.tube([H*.01,H*.55,0],[0,H*.97,H*.005],H*.017,H*.004,tr,5);
  for(let i=0;i<nT;i++){
    const u=(i+.5)/nT,an=i*ANGLE_OR,y=H*(.1+.84*u),cone=H*.2*Math.pow(1-u,.85)+H*.012,rr=cone*(.62+.38*rng());
    const x=Math.cos(an)*rr,z=Math.sin(an)*rr,dr=H*(.02+.012*(1-u)),sz=H*(.062*(1-u*.55)+.02),c=mix(sombre(lf,.75+.2*(1-u)),lf2,Math.min(1,u*.7+rng()*.35));
    m.tube([0,y+H*.012,0],[x*.82,y-dr*.4,z*.82],H*.007*(1-u*.5)+H*.002,H*.003,tr,4);
    m.blob([x,y-dr,z],sz*1.25,sz*.62,sz*1.25,c,rng,.2,1,.28);
    if(i%2===0&&u<.88)m.blob([x*1.12,y-dr-sz*.95,z*1.12],sz*.55,sz*.8,sz*.55,sombre(c,.88),rng,.2,0,.2);
  }
  m.blob([0,H*.95,0],H*.025,H*.05,H*.025,lf2,rng,.15,0,.2);
}
// Bananier, arbre du voyageur : pseudo-tronc et grandes feuilles ; en éventail dans un seul plan pour le voyageur.
function bananier(H,o,m,rng){
  const tr=lin(o.tr),lf=lin(o.lf),lf2=lin(o.lf2??o.lf),hT=H*(o.tf??.5),r0=H*(o.th??.045);
  m.tube([0,0,0],[0,hT,0],r0,r0/PHI,tr,7);
  const n=o.n??8,L=H*(o.fl??.62);
  for(let i=0;i<n;i++){
    if(o.eventail){const a=(i/(n-1)-.5)*PHI*1.15;m.feuille([0,hT*.9,0],[Math.sin(a)*.5,1.0,Math.cos(a)*.18*0],L,L*.2,.45,lf,lf2,5,1);
      m.tube([0,hT*.9,0],[Math.sin(a)*L*.5*.3,hT*.9+L*.3,0],r0*.25,r0*.18,tr,3);}
    else{const an=i*ANGLE_OR,e=.9-.65*(i/n);m.feuille([0,hT*.95,0],[Math.cos(an)*Math.cos(e),Math.sin(e),Math.sin(an)*Math.cos(e)],L,L*.17,.7,lf,lf2,5,1);}
  }
  if(o.fruit){const fc=lin(o.fruit);for(let i=0;i<13;i++){const an=i*ANGLE_OR;m.blob([Math.cos(an)*r0*1.8,hT*.8-i*r0*.15,Math.sin(an)*r0*1.8],r0*.28,r0*.55,r0*.28,fc,rng,.08,0);}}
}
// Touffe d'herbe ou de canne : lames posées à l'angle d'or (34 lames), dressées au centre, plus penchées au bord.
function touffe(H,o,m,rng){
  const lf=lin(o.lf),lf2=lin(o.lf2??o.lf),n=o.n??21,nt=o.tiges??0,tr=lin(o.tr??o.lf);
  for(let i=0;i<nt;i++){const an=i*ANGLE_OR,rr=H*.05*Math.sqrt(i+.5),h=H*(.82+.18*rng());
    const nodes=FIB[3+(i%2)];let prev=[Math.cos(an)*rr,0,Math.sin(an)*rr];
    for(let k=1;k<=nodes;k++){const t=k/nodes,p=[Math.cos(an)*rr*(1+t*.6),h*t*.92,Math.sin(an)*rr*(1+t*.6)];m.tube(prev,p,H*.012*(1-.4*t),H*.012*(1-.4*t)*.95,k%2?tr:sombre(tr,.8),5);prev=p;}
    for(let f=0;f<(o.fpt??3);f++){const a2=an+f*ANGLE_OR;m.feuille([prev[0],prev[1]-H*.1*f,prev[2]],[Math.cos(a2)*.9,.55,Math.sin(a2)*.9],H*.34,H*.022,.55,lf,lf2,4,2);}}
  for(let i=0;i<n;i++){const an=i*ANGLE_OR,u=(i+.5)/n,tilt=.18+.62*u,len=H*(o.lm??.62)*(.7+.3*rng()),rr=H*.03*Math.sqrt(i);
    m.feuille([Math.cos(an)*rr,0,Math.sin(an)*rr],[Math.cos(an)*tilt,1,Math.sin(an)*tilt],len,H*(o.lw??.022),.28+.3*u,lf,lf2,4,2);}
  if(o.epi){const e=lin(o.epi);for(let i=0;i<5;i++){const an=i*ANGLE_OR;m.tube([Math.cos(an)*H*.03,0,Math.sin(an)*H*.03],[Math.cos(an)*H*.07,H*.92,Math.sin(an)*H*.07],H*.006,H*.004,lf,3);m.blob([Math.cos(an)*H*.07,H*.94,Math.sin(an)*H*.07],H*.02,H*.07,H*.02,e,rng,.1,0);}}
}
// Bambou : chaumes à nœuds espacés selon Fibonacci et touffes de feuilles en haut.
function bambou(H,o,m,rng){
  const tr=lin(o.tr),lf=lin(o.lf),n=o.n??13;
  for(let i=0;i<n;i++){const an=i*ANGLE_OR,rr=H*.07*Math.sqrt(i+.4),h=H*(.78+.22*rng()),lean=.05+.12*rng(),nodes=FIB[Math.min(6,5+(i%2))];
    let prev=[Math.cos(an)*rr,0,Math.sin(an)*rr];
    for(let k=1;k<=nodes;k++){const t=k/nodes,p=[Math.cos(an)*(rr+lean*h*t*t),h*t,Math.sin(an)*(rr+lean*h*t*t)],r=H*(o.th??.011)*(1-.55*t);
      m.tube(prev,p,r,r*.98,k%2?tr:sombre(tr,.82),5);m.tube([prev[0],prev[1]+(p[1]-prev[1])*.96,prev[2]],p,r*1.25,r*1.25,sombre(tr,.6),5);prev=p;}
    for(let f=0;f<8;f++){const a2=f*ANGLE_OR;m.feuille([prev[0],prev[1]-H*.03*(f%3),prev[2]],[Math.cos(a2)*.8,.35,Math.sin(a2)*.8],H*.17,H*.014,.5,lf,sombre(lf,.7),3,2);}}
}
// Buisson : blobs de feuillage sur une spirale d'or, fleurs ou fruits par fleurons posés sur la surface (13, 21 ou 34).
function buisson(H,o,m,rng){
  const tr=lin(o.tr??0x5a4630),lf=lin(o.lf),lf2=lin(o.lf2??o.lf),nb=o.nb??13,R=H*(o.w??.4),bs=R*(o.bs??.55);
  for(let i=0;i<Math.min(5,Math.ceil(nb/3));i++){const an=i*ANGLE_OR;m.tube([0,0,0],[Math.cos(an)*R*.4,H*.3,Math.sin(an)*R*.4],H*.012,H*.007,tr,4);}
  for(let i=0;i<nb;i++){const u=(i+.5)/nb,an=i*ANGLE_OR,rr=R*Math.sqrt(u)*.85,y=H*(.3+.42*Math.sqrt(Math.max(0,1-Math.pow(rr/(R*1.02),2))));
    m.blob([Math.cos(an)*rr,Math.max(bs*.7,y-H*.1),Math.sin(an)*rr],bs*1.15,bs*.95,bs*1.15,mix(lf,lf2,u),rng);}
  if(o.fl){const fl=lin(o.fl),fl2=lin(o.fl2??o.fl),nf=o.nfl??21,s=H*(o.fs??.07);
    for(let i=0;i<nf;i++){const an=i*ANGLE_OR,e=Math.acos(1-(i+.5)/nf*.95),rr=R*1.02,cx=Math.sin(e)*Math.cos(an)*rr,cz=Math.sin(e)*Math.sin(an)*rr,cy=H*.5+Math.cos(e)*H*.36,c=mix(fl,fl2,(i%5)/4);
      if(o.cone){m.tube([cx,cy,cz],[cx*1.25,cy-s*1.1,cz*1.25],s*.22,s*.7,c,5);}else m.blob([cx,cy,cz],s,s*.8,s,c,rng,.12,0,.1);}}
}
// Plante basse à rosette de feuilles (8 ou 13) et hampe fleurie : tête en disque, en épi, en ombelle ou en trompette.
function fleur(H,o,m,rng){
  const lf=lin(o.lf),lf2=lin(o.lf2??o.lf),fl=lin(o.fl??0xe84a5f),fl2=lin(o.fl2??o.fl??0xf6d8a8),n=o.n??8,type=o.tete??'disque';
  const hh=H*(o.hampe??.85);
  for(let i=0;i<n;i++){const an=i*ANGLE_OR,tilt=o.dress?(.25+.3*i/n):(.8+.4*i/n);m.feuille([0,H*.02,0],[Math.cos(an)*tilt,o.dress?1.2:.55,Math.sin(an)*tilt],H*(o.lm??.5),H*(o.lw??.12),o.aff??.45,lf,lf2,4,1);}
  if(type==='rampant'){return;}
  const top=[Math.sin(.12)*hh*.4,hh,0];m.tube([0,0,0],top,H*.016,H*.01,lf,4);
  if(type==='disque'){const nP=o.petales??13,R=H*(o.R??.13);
    for(let i=0;i<nP;i++){const an=i/nP*Math.PI*2;m.petale([top[0],top[1],top[2]],[Math.cos(an),.25,Math.sin(an)],R,R*.28,fl,fl2);}
    m.blob([top[0],top[1]+R*.04,top[2]],R*.5,R*.18,R*.5,lin(o.cc??0x6b4a1c),rng,.06,1,.3);
  }else if(type==='epi'){const nF=o.fleurons??13,L=H*(o.L??.3);
    for(let i=0;i<nF;i++){const u=i/nF,an=i*ANGLE_OR,y=hh*.62+L*u,r=H*.07*(1-u*.7);
      if(o.trompette)m.tube([Math.cos(an)*H*.018,y,Math.sin(an)*H*.018],[Math.cos(an)*r*1.4,y+r*.5,Math.sin(an)*r*1.4],r*.15,r*.6,mix(fl,fl2,u),5);
      else m.blob([Math.cos(an)*r*.7,y,Math.sin(an)*r*.7],r*.55,r*.5,r*.55,mix(fl,fl2,u),rng,.1,0);}
    m.tube([0,hh*.2,0],[0,hh*.62+L,0],H*.012,H*.006,lf,4);
  }else if(type==='ombelle'){const nF=o.fleurons??21,R=H*.16;
    for(let i=0;i<nF;i++){const an=i*ANGLE_OR,rr=R*Math.sqrt((i+.5)/nF);m.blob([top[0]+Math.cos(an)*rr,top[1]+R*.15*Math.cos(rr/R*1.2),top[2]+Math.sin(an)*rr],R*.2,R*.2,R*.2,mix(fl,fl2,(i%3)/2),rng,.1,0);}
  }else if(type==='spathe'){ // anthurium : spathe en cœur et spadice
    m.feuille([top[0],top[1],top[2]],[0,1,.25],H*.34,H*.2,.2,fl,fl2,3,1);m.tube([top[0],top[1]+H*.04,top[2]],[top[0],top[1]+H*.22,top[2]+H*.05],H*.02,H*.012,lin(0xf6e7a0),5);
  }else if(type==='bractees'){ // héliconia : bractées en bateau, une tous les 137,5°
    for(let i=0;i<8;i++){const an=i*ANGLE_OR,y=top[1]-H*.05*i;m.tube([Math.cos(an)*H*.03,y,Math.sin(an)*H*.03],[Math.cos(an)*H*.1,y-H*.08,Math.sin(an)*H*.1],H*.03,H*.008,mix(fl,fl2,i/8),5);}
  }
}
// Plante qui court au sol (patate douce) : feuilles en cœur sur un disque de Vogel.
function rampant(H,o,m,rng){const lf=lin(o.lf),lf2=lin(o.lf2??o.lf),n=21,R=.5;
  for(let i=0;i<n;i++){const an=i*ANGLE_OR,rr=R*Math.sqrt((i+.5)/n);m.feuille([Math.cos(an)*rr,H*.15*rng(),Math.sin(an)*rr],[Math.cos(an),.25,Math.sin(an)],R*.38,R*.2,.1,lf,lf2,3,1);}
  m.blob([0,H*.1,0],R*.2,H*.1,R*.2,lf,rng,.2,0);}
// Liane sur tuteur (vanillier, grenadille) : hélice de feuilles à l'angle d'or autour d'un tuteur.
function liane(H,o,m,rng){const tr=lin(o.tr??0x6b5a3c),lf=lin(o.lf),lf2=lin(o.lf2??o.lf);
  m.tube([0,0,0],[0,H,0],H*.014,H*.01,tr,4);
  const n=FIB[7];for(let i=0;i<n;i++){const u=(i+.5)/n,an=i*ANGLE_OR,y=H*(.1+.85*u);m.feuille([0,y,0],[Math.cos(an),.15,Math.sin(an)],H*.22*(1-.35*u),H*.07,.35,lf,lf2,3,1);}
  if(o.fl){const fl=lin(o.fl);for(let i=0;i<8;i++){const an=i*ANGLE_OR+1,y=H*(.2+.1*i);m.blob([Math.cos(an)*H*.18,y,Math.sin(an)*H*.18],H*.035,H*.045,H*.035,fl,rng,.1,0);}}
  if(o.fruit){const fr=lin(o.fruit);for(let i=0;i<5;i++){const an=i*ANGLE_OR+.3,y=H*(.25+.12*i);m.blob([Math.cos(an)*H*.16,y,Math.sin(an)*H*.16],H*.05,H*.06,H*.05,fr,rng,.08,0);}}}
// Ananas : rosette de feuilles dures (21) et fruit en spirale de Fibonacci.
function ananas(H,o,m,rng){const lf=lin(o.lf),lf2=lin(o.lf2??o.lf),fc=lin(o.fr??0xd8962a);
  for(let i=0;i<21;i++){const an=i*ANGLE_OR,t=.45+.5*(i/21);m.feuille([0,H*.05,0],[Math.cos(an)*t,.9,Math.sin(an)*t],H*.6,H*.06,.35,lf,lf2,4,2);}
  m.tube([0,0,0],[0,H*.5,0],H*.03,H*.025,lf,5);m.blob([0,H*.62,0],H*.14,H*.2,H*.14,fc,rng,.04,1,.15);
  for(let i=0;i<8;i++){const an=i*ANGLE_OR;m.feuille([0,H*.78,0],[Math.cos(an)*.5,1,Math.sin(an)*.5],H*.2,H*.025,.15,lf,lf2,2,2);}}
// Orchidée : feuilles larges à la base, hampe arquée et fleurs à 5 pétales sur l'angle d'or.
function orchidee(H,o,m,rng){const lf=lin(o.lf),fl=lin(o.fl??0xd464b4),fl2=lin(o.fl2??0xf6d8f0);
  for(let i=0;i<5;i++){const an=i*ANGLE_OR;m.feuille([0,H*.03,0],[Math.cos(an)*.7,.55,Math.sin(an)*.7],H*.5,H*.12,.5,lf,sombre(lf,.8),4,1);}
  let prev=[0,H*.12,0];for(let k=1;k<=5;k++){const t=k/5,p=[H*.2*t,H*(.1+.9*Math.sin(t*Math.PI*.55)),0];m.tube(prev,p,H*.01,H*.008,lf,3);prev=p;}
  for(let f=0;f<5;f++){const t=.45+f*.11,c=[H*.2*t+.0,H*(.1+.9*Math.sin(t*Math.PI*.55)),H*.02*(f%2?1:-1)];
    for(let p=0;p<5;p++){const a=p/5*Math.PI*2;m.petale(c,[Math.cos(a)*.6,.35+.0,Math.sin(a)*.6+(p===0?.3:0)],H*.11,H*.045,fl,fl2);}m.blob(c,H*.02,H*.02,H*.02,lin(0xf2d16b),rng,.05,0);}}

const FAM={arbre,conifere,cryptomeria,palmier,fougere,bananier,touffe,bambou,buisson,fleur,rampant,liane,ananas,orchidee};

// ---------- Une fiche par espèce (indice de flore-data.js) : famille et réglages d'après la botanique ----------
// tr : tronc, lf / lf2 : feuillage (base / bout), fl : fleurs, fr : fruits, w : largeur du houppier, tf : part du tronc.
export const FICHES={
  10:['cryptomeria',{tr:0x6a4634,lf:0x2f6b3a,lf2:0x5f9e4a}],                                                  // cryptomeria : cône par spirale d'or (remplace le modèle Blender à étages réguliers)
  5:['arbre',{tr:0x4a3b2c,lf:0x3f7d36,lf2:0x5da44a,w:.62,nb:21,bs:.5,th:.04}],                            // takamaka : large, dense
  6:['conifere',{tr:0x5a4a3a,lf:0x6f8f50,lf2:0x8fae6a,w:.12,nt:13,hauteurEtage:1.4}],                       // filao : fin, retombant
  8:['arbre',{tr:0x5b4a3b,lf:0x4a8a3e,lf2:0xb04a30,w:.55,nb:13,aplat:.5,bs:.55,tf:.5,fl:null}],             // badamier : étages
  9:['palmier',{tr:0x8a7a6a,lf:0x3f7a3a,lf2:0x5f9a4a,n:13,fl:.2,regime:0x5a2a6a,tf:.86,th:.014,bul:.5}],     // palmiste rouge : tronc fin gris-brun, base évasée, palmes de 2 à 3 m, fruits violacés (Wikipédia)
  11:['arbre',{tr:0x5a4a3c,lf:0x2f6a30,lf2:0x4f8a42,w:.5,nb:21,bs:.5,fr:0x8a8a30,nfr:5}],                    // jacquier
  12:['fougere',{tr:0x4a3a2c,lf:0x3f8a3c,lf2:0x7cc05a}],                                                    // fanjan
  13:['arbre',{tr:0x6a5a4a,lf:0x5a9a45,lf2:0x7fb65a,w:.55,nb:13,fl:0xf2e8d0,nfl:13}],                       // mahot
  16:['buisson',{lf:0x4e8a45,lf2:0x76a85a,w:.34,fl:0xf2f0e6,nfl:13,fs:.05}],                                 // bois de rempart
  17:['bambou',{tr:0x8a9a4a,lf:0x6aa24a,n:8,th:.012}],                                                      // calumet
  18:['arbre',{tr:0x6a5a4a,lf:0x4a8240,lf2:0x77a85a,w:.5,nb:21,fl:0xb890d8,nfl:21}],                         // Nuxia verticillata : fleurs mauves, tronc tortueux (Wikipédia)
  19:['arbre',{tr:0x6a5a48,lf:0x5a8a4e,lf2:0x86ac6e,w:.55,nb:13,tf:.34}],                                    // bois d'olive
  20:['buisson',{lf:0x58903f,lf2:0x82b45a,w:.4,fl:0xf4d03c,nfl:21,fs:.05}],                                  // mazambron marron
  21:['palmier',{tr:0x9a9890,lf:0x3f8a3a,lf2:0x68aa4a,n:21,eventail:true,fl:.34,tf:.72,pen:.02}],            // latanier rouge : palme en éventail
  22:['palmier',{tr:0x8a8a72,lf:0x3c7c38,lf2:0x5d9a48,n:13,fl:.3,tf:.88}],                                  // palmiste blanc
  23:['arbre',{tr:0x8a6a4a,lf:0x4a8a3e,lf2:0x6fa650,w:.55,nb:13,tf:.3,fl:0xfff4e6,nfl:13,fr:0xe8c84a,nfr:5}],// goyavier
  24:['arbre',{tr:0x5a4a3a,lf:0x2f6a32,lf2:0x4f8a46,w:.58,nb:21,bs:.5,fr:0x3a4a28,nfr:5}],                   // avocatier
  25:['arbre',{tr:0x8a8a82,lf:0x4f8a3e,lf2:0x76ac58,w:.5,nb:8,tf:.4,fl:0xfff0f0,nfl:13,aplat:.6}],           // frangipanier
  26:['bananier',{tr:0x5a8a45,lf:0x3f8a3a,lf2:0x6fb04f,eventail:true,n:9,tf:.46,fl:.62}],                    // arbre du voyageur
  27:['bananier',{tr:0x6a9a4a,lf:0x4a9a3e,lf2:0x7bc258,n:8,fruit:0xd8c43a}],                                  // bananier
  28:['touffe',{lf:0x6aa844,lf2:0x8cc45e,tr:0x7a5a8a,tiges:13,n:8,fpt:3,lm:.5,epi:null}],                    // canne à sucre
  29:['bambou',{tr:0x8aa848,lf:0x5fa044,n:13}],                                                              // bambou
  30:['ananas',{lf:0x5a9a50,lf2:0x8cba6a}],
  31:['buisson',{tr:0x8a5a4a,lf:0x4a8a3c,lf2:0x75a852,w:.3,nb:8,bs:.5}],                                      // manioc
  32:['touffe',{lf:0x3f8a3e,lf2:0x72b25a,n:13,lm:.55,lw:.06}],                                                // songe
  33:['buisson',{lf:0x7a9a60,lf2:0xa6c186,w:.45,nb:13,fl:0xe8a0c0,nfl:13,fs:.05}],                           // géranium rosat
  36:['fleur',{lf:0x3f7a3a,lf2:0x5a9a50,tete:'spathe',fl:0xd8283a,fl2:0xf26a5a,n:8,dress:true,lm:.7,lw:.16,hampe:.95}],// anthurium
  37:['buisson',{lf:0x3f7a38,lf2:0x65a050,w:.34,fl:0xf6f2e6,nfl:13,fs:.06,cone:true}],                        // longose
  39:['bananier',{tr:0x4a8a40,lf:0x3f7a38,lf2:0x65a050,n:8,tf:.35,fl:.5,fruit:0xf08a1c,th:.04}],             // oiseau de paradis
  40:['fleur',{lf:0x3f8a3a,lf2:0x65b04f,tete:'bractees',fl:0xd8283a,fl2:0xf0a028,n:8,dress:true,lm:.75,lw:.1,hampe:.85}],// héliconia
  41:['buisson',{lf:0x3f7a3a,lf2:0x5f9a4c,w:.34,fl:0xf26aa0,fl2:0xf8a8c0,nfl:21,cone:true,fs:.07}],         // rose de porcelaine
  42:['orchidee',{lf:0x3f7a3a,fl:0xd464b4,fl2:0xf6d8f0}],
  43:['buisson',{lf:0x4a8a40,lf2:0x72aa58,w:.42,fl:0x7a9ae0,fl2:0xd0a0e0,nfl:13,fs:.14,nb:13}],              // hortensia
  44:['liane',{tr:0x6a5a3c,lf:0x4a8a3e,lf2:0x72aa58,fl:0xf6d02c}],                                          // allamanda
  46:['buisson',{lf:0x4a8a3e,lf2:0x72aa58,w:.4,fl:0xe8503c,nfl:13,cone:true,fs:.08}],                         // bois de clochette
  47:['arbre',{tr:0x5a4a3c,lf:0x4a8240,lf2:0x77a85a,w:.5,nb:21,fl:0xf0e6d8,nfl:8}],                          // bois de nèfles
  48:['conifere',{tr:0x6a5a48,lf:0x3f7a3a,lf2:0x5f9a4a,w:.22,nt:8,plat:true}],                                // petit natte : étages plats
  49:['arbre',{tr:0x8a6a4a,lf:0x4f8a42,lf2:0x76ac5a,w:.5,nb:13}],                                            // change-écorce
  50:['arbre',{tr:0x5a4a3a,lf:0x4a8a3e,lf2:0x6fa650,w:.55,nb:13,tf:.32}],                                     // benjoin
  51:['arbre',{tr:0x5a4a3a,lf:0x2f6a30,lf2:0x4a8a42,w:.5,nb:21,tf:.34}],                                      // bois de pomme
  52:['arbre',{tr:0xc8c0a8,lf:0x6a8a60,lf2:0x8aaa7a,w:.26,nb:8,tf:.62,bs:.5,th:.026}],                       // eucalyptus : tronc clair, houppier haut
  53:['conifere',{tr:0x5a4a3a,lf:0x2f6a3a,lf2:0x4a8a50,w:.17,nt:13,plat:true}],                               // araucaria : étages plats
  54:['arbre',{tr:0x7a6a5a,lf:0x2f6a30,lf2:0x4a8a40,w:.78,nb:21,bs:.5,tf:.3,racines:13,th:.06}],              // banian : racines aériennes
  55:['arbre',{tr:0x5a4a3a,lf:0x4a8a3e,lf2:0x72aa58,w:.5,nb:13,fl:0xf6f0e0,nfl:13,fr:0xe05a6a,nfr:5}],        // jamrosat
  56:['arbre',{tr:0x6a5a4a,lf:0x4a823e,lf2:0x72a858,w:.5,nb:13,fr:0x4a2a58,nfr:8}],                           // jamblon
  57:['arbre',{tr:0x5a4a3a,lf:0x5a9a45,lf2:0x86bc62,w:.58,nb:21,aplat:.7}],                                   // tamarinier
  58:['arbre',{tr:0x6a4a38,lf:0x2f6a30,lf2:0x4a8a40,w:.52,nb:21,tf:.4}],                                      // acajou
  60:['arbre',{tr:0x6a5a48,lf:0x5a9a45,lf2:0x86bc62,w:.58,nb:13,fl:0xf6d02c,nfl:21,aplat:.6}],                // canéficier
  61:['palmier',{tr:0x8a9a6a,lf:0x4a9a3e,lf2:0x72b858,n:8,eventail:true,fl:.34,tf:.78,th:.03,pen:.03,regime:0xe8a83a}],// papayer
  62:['arbre',{tr:0x6a5a48,lf:0x4a8a3e,lf2:0x72a858,w:.5,nb:13,fr:0xe8a83a,nfr:8}],                           // bibassier
  63:['arbre',{tr:0x6a5a48,lf:0x2f7a32,lf2:0x4a9a44,w:.52,nb:13,fr:0xf08a1c,nfr:8,fl:0xfff8f0,nfl:8}],        // oranger
  64:['arbre',{tr:0x6a5a48,lf:0x3a8a34,lf2:0x5aa648,w:.5,nb:13,fr:0xf4dc3a,nfr:8}],                           // citronnier
  65:['arbre',{tr:0x5a4a3a,lf:0x2f6a30,lf2:0x4a8a40,w:.45,nb:13,fr:0x7a9a3a,nfr:5}],                          // corossol
  66:['arbre',{tr:0x6a5a48,lf:0x4a8a3e,lf2:0x72aa58,w:.5,nb:13,fr:0xe8c43a,nfr:8}],                           // carambolier
  67:['arbre',{tr:0x5a4a3a,lf:0x2f6a30,lf2:0x4a8a40,w:.52,nb:13,fr:0xc8a05a,nfr:13}],                         // longani
  68:['buisson',{lf:0x4a8a3e,lf2:0x72aa58,w:.4,fl:0xd8283a,nfl:13,nb:13,fs:.05}],                             // cerisier pays
  69:['arbre',{tr:0x6a5a48,lf:0x2f6a32,lf2:0x4a8a46,w:.56,nb:21,bs:.55,fr:0x8aa04a,nfr:5}],                   // arbre à pain
  70:['palmier',{tr:0xb0a894,lf:0x3f8a3a,lf2:0x68aa4a,n:13,fl:.22,tf:.8,th:.024,folioles:9}],                  // palmier royal : tronc lisse, gris clair
  71:['palmier',{tr:0xa09a86,lf:0x3f8a3a,lf2:0x68aa4a,n:8,fl:.38,tf:.8,bul:1.4,th:.04}],                      // palmier bouteille : renflement
  72:['palmier',{tr:0x8a7a5a,lf:0x6a9a58,lf2:0x8cb878,n:21,fl:.32,tf:.82,th:.03}],                            // dattier
  73:['arbre',{tr:0x7a5a42,lf:0x4a8a3e,lf2:0x72aa58,w:.4,nb:13}],                                            // cannelier
  74:['arbre',{tr:0x5a4a3a,lf:0x2f6a30,lf2:0x4a8a40,w:.28,nb:13,tf:.3,fl:0xd8283a,nfl:13}],                    // giroflier : houppier en cône
  75:['liane',{tr:0x6a5a3c,lf:0x4a8a3e,lf2:0x72aa58,fl:0xf6f0c0}],                                           // vanillier
  76:['fleur',{lf:0x4a8a3e,lf2:0x72aa58,tete:'epi',fleurons:8,fl:0xf8e0e8,fl2:0xe86a8a,n:5,dress:true,lm:.8,lw:.12,hampe:.8}],// curcuma
  77:['fleur',{lf:0x4a8a3e,lf2:0x72aa58,tete:'epi',fleurons:8,fl:0xd8c43a,fl2:0xa87a2a,n:8,dress:true,lm:.8,lw:.06,hampe:.75}],// gingembre
  78:['touffe',{lf:0x6aaa48,lf2:0x92c864,n:34,lm:.85,lw:.014}],                                              // citronnelle
  79:['touffe',{lf:0x6a9a4a,lf2:0x92b868,n:34,lm:.9,lw:.012}],                                               // vétiver
  80:['arbre',{tr:0x6a5a48,lf:0x3f7a38,lf2:0x65a04c,w:.42,nb:21,tf:.3,fl:0xe8d44a,nfl:21}],                   // ylang-ylang
  81:['buisson',{lf:0x3f8a38,lf2:0x65aa4c,w:.4,fl:0xd8283a,nfl:13,fs:.06,nb:8}],                              // piment
  82:['arbre',{tr:0x6a5a48,lf:0x2f6a30,lf2:0x4a8a40,w:.55,nb:13,tf:.25,fr:0xc8283a,nfr:13,th:.02}],           // caféier
  83:['buisson',{lf:0x3f7a38,lf2:0x5f9a4a,w:.5,nb:21,bs:.5}],                                                // théier
  85:['buisson',{lf:0x4a8a3e,lf2:0x72aa58,w:.4,fl:0xfff8f0,nfl:21,fs:.05}],                                   // jasmin
  86:['buisson',{lf:0x2f6a30,lf2:0x4a8a40,w:.38,fl:0xfffaf0,nfl:13,fs:.08}],                                  // gardénia
  87:['buisson',{lf:0x3f7a38,lf2:0x5f9a4a,w:.34,fl:0xe8283a,fl2:0xf26a8a,nfl:13,fs:.08,nb:8}],                // rosier
  88:['fleur',{lf:0x4a8a3e,lf2:0x3f7a38,tete:'ombelle',fleurons:13,fl:0xf26aa0,fl2:0xf8a8c0,n:8,lm:.5,lw:.18,hampe:.7,dress:true}],// bégonia
  89:['fleur',{lf:0x4a8a3e,lf2:0x72aa58,tete:'epi',fleurons:5,fl:0xd8283a,fl2:0xf0a028,n:8,dress:true,lm:.85,lw:.18,hampe:.9,trompette:true,L:.18}],// canna
  90:['buisson',{lf:0x3f7a38,lf2:0x5f9a4a,w:.4,fl:0xf08a1c,fl2:0xd8283a,nfl:34,fs:.05,nb:8}],                // lantana
  91:['buisson',{lf:0x3f7a38,lf2:0x5f9a4a,w:.34,fl:0xd8283a,nfl:13,fs:.14,nb:8}],                             // poinsettia
  92:['buisson',{lf:0x4a8a3e,lf2:0x72aa58,w:.42,fl:0xfff8f0,nfl:13,cone:true,fs:.12,nb:13}],                  // datura
  93:['fleur',{lf:0x3f8a3a,lf2:0x5aa648,tete:'ombelle',fleurons:21,fl:0x7a8ae0,fl2:0xa8b8f0,n:13,lm:.6,lw:.06,hampe:.95}],// agapanthe
  94:['fleur',{lf:0x3f8a3a,lf2:0x5aa648,tete:'epi',fleurons:5,trompette:true,fl:0xd8283a,fl2:0xf26a5a,n:5,dress:true,lm:.8,lw:.08,hampe:.9,L:.18}],// amaryllis
  95:['fleur',{lf:0x4a8a3e,lf2:0x72aa58,tete:'disque',petales:5,fl:0xf26aa0,fl2:0xf8a8c0,n:8,lm:.5,lw:.14,hampe:.6,R:.2}],// impatiens
  96:['buisson',{lf:0x4a8a3e,lf2:0x72aa58,w:.45,fl:0x8aaae8,nfl:21,fs:.05}],                                   // plumbago
  97:['fleur',{lf:0x4a8a3e,lf2:0x72aa58,tete:'disque',petales:21,fl:0xf08a1c,fl2:0xd8283a,n:8,lm:.55,lw:.1,R:.18,hampe:.85}],// zinnia
  98:['fleur',{lf:0x4a8a3e,lf2:0x72aa58,tete:'disque',petales:34,fl:0xf6c81c,fl2:0xe8a01c,n:8,dress:true,lm:.45,lw:.14,R:.22,hampe:.95,cc:0x4a3418}],// tournesol (34 pétales)
  99:['touffe',{lf:0x6aa844,lf2:0x8cc45e,tr:0x8ab04a,tiges:5,fpt:5,n:5,lm:.4}],                               // maïs
  100:['rampant',{lf:0x3f8a3a,lf2:0x72aa58}],                                                                 // patate douce
  101:['buisson',{lf:0x4a8a3e,lf2:0x72aa58,w:.4,fl:0xd8283a,nfl:8,fs:.08,nb:8}],                              // tomate
  102:['arbre',{tr:0x6a4a38,lf:0x2f6a30,lf2:0x4a8a40,w:.46,nb:21,tf:.34}],                                    // tan rouge
  103:['arbre',{tr:0x6a5a48,lf:0x3f7a38,lf2:0x65a04c,w:.5,nb:13,tf:.3}],                                      // mapou
  104:['arbre',{tr:0x6a5a48,lf:0x4a8240,lf2:0x77a85a,w:.5,nb:21,fl:0xe8d0f0,nfl:13}],                         // bois de couleurs des Bas
  105:['arbre',{tr:0x6a5a48,lf:0x5a8a4e,lf2:0x86ac6e,w:.5,nb:8,tf:.3}],                                       // gaulette
  106:['liane',{tr:0x6a5a3c,lf:0x4a8a3e,lf2:0x72aa58,fr:0x8ab04a}],                                           // chouchou
  107:['arbre',{tr:0x7a6a5a,lf:0x4a823e,lf2:0x72a858,w:.4,nb:21,tf:.45}],                                     // ravintsara
  108:['arbre',{tr:0x6a5a48,lf:0x2f6a30,lf2:0x4a8a40,w:.55,nb:13,tf:.3,fr:0x8ab04a,nfr:8}],                   // combava
  109:['arbre',{tr:0x7a5a42,lf:0x4a8a3e,lf2:0x72aa58,w:.5,nb:13,tf:.3,fr:0xd8283a,nfr:8,fl:0xe8503c,nfl:8}],  // grenadier
  110:['liane',{tr:0x6a5a3c,lf:0x4a8a3e,lf2:0x72aa58,fl:0xd8a0e8,fr:0xe8a83a}],                               // grenadille
  112:['fleur',{lf:0x4a8a3e,lf2:0x72aa58,tete:'disque',petales:8,fl:0xf26aa0,fl2:0xf8c8d8,n:8,lm:.6,lw:.03,dress:true,R:.12,hampe:.95,cc:0xf6c81c}],// cosmos
  113:['fleur',{lf:0x3f8a3a,lf2:0x5aa648,tete:'epi',fleurons:13,trompette:true,fl:0xd8283a,fl2:0xf26a5a,n:5,dress:true,lm:.7,lw:.05,hampe:.85,L:.4}],// glaïeul
  114:['fleur',{lf:0x3f8a3a,lf2:0x5aa648,tete:'epi',fleurons:5,trompette:true,fl:0xf08a1c,fl2:0xf6c81c,n:13,dress:true,lm:.8,lw:.05,hampe:.85,L:.2}],// hémérocalle
  115:['fleur',{lf:0x3f8a3a,lf2:0x5aa648,tete:'epi',fleurons:13,trompette:true,fl:0xfffaf0,fl2:0xf6f0e0,n:8,dress:true,lm:.7,lw:.05,hampe:.85,L:.4}],// tubéreuse
};

// indices déjà couverts par les modèles Blender (arbres3d-data.js et fleurs3d-data.js)
export const DEJA_3D=[0,1,2,3,4,10,34,35,45,111,84,7,59,38,15,14];
export const INDICES_PHI=Object.keys(FICHES).map(Number).filter(k=>!DEJA_3D.includes(k));
export const PHI_ACTIF=typeof location==='undefined'||!/[?&]phi=0\b/.test(location.search);

export function genererPhi(k,H){
  const f=FICHES[k];if(!f)return null;
  const m=new Maillage(),rng=graine(k*7919+13);
  FAM[f[0]](H,f[1],m,rng);
  return m.fini(1);   // les modèles du jeu sont à la hauteur 1 : l'échelle réelle vient de l'instance
}
// capacité d'instances selon la famille (moins de gros arbres, plus de petites plantes)
export function capacite(k,small){const fa=FICHES[k][0],g={arbre:16,conifere:12,palmier:16,fougere:20,bananier:20,touffe:30,bambou:16,buisson:24,fleur:40,rampant:30,liane:20,ananas:40,orchidee:40}[fa]||20;return small?Math.ceil(g*.55):g;}
