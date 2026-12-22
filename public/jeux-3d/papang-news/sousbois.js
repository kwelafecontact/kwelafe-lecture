// Sous-bois et clairières de « Paille-en-queue » (10 déc. 2026) : fougères, rochers moussus, souches, troncs tombés et touffes de mousse au pied des arbres.
// Tout est instancié (5 appels de dessin), fabriqué par le code (aucune image), et ne vit qu'autour de l'oiseau.
// Disposition : spirale de l'angle d'or (137,5°) autour de chaque arbre, et dans les clairières (zones sans arbre) ; aucune règle au hasard visible.
// HONNÊTETÉ : ce sont des silhouettes génériques teintées, pas des portraits botaniques ; mesuré dans Chromium (rendu logiciel) seulement, pas sur iPhone/iPad.
// `?sousbois=0` pour couper.
const GOLD=Math.PI*(3-Math.sqrt(5)),PHI=(1+Math.sqrt(5))/2;

export function creerSousBois({T,scene,plants,grid,cell,FLORE,small,W,H,KM,kwGeoGround,land,nu}){
  if(/[?&]sousbois=0\b/.test(location.search))return {tick(){},nombre:()=>0,actif:false};
  const RAY=small?2:3.2, PAS=.05;
  const CAP={fougere:small?420:900,rocher:small?120:260,souche:small?60:140,tronc:small?60:140,mousse:small?160:380};
  // ---------- hasard stable : une graine par arbre ----------
  const hash=(i,g)=>{let h=Math.imul(i+1,374761393)^Math.imul(g+7,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
  const bruit=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s);};
  // ---------- fabrication des formes (hauteur et rayon d'environ 1) ----------
  const fusion=parts=>{const pos=[],col=[];for(const p of parts){for(let i=0;i<p.pos.length;i++){pos.push(p.pos[i]);col.push(p.col[i]);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;};
  const C=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
  const mel=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  // triangles non indexés à partir d'un maillage en grille (anneaux x segments)
  function grille(anneaux,ns,coul,ferme){const pos=[],col=[];const nr=anneaux.length;
    for(let i=0;i<nr-1;i++)for(let j=0;j<ns;j++){const j2=(j+1)%ns;
      const a=anneaux[i][j],b=anneaux[i][j2],c=anneaux[i+1][j2],d=anneaux[i+1][j];
      for(const q of [a,b,c,a,c,d]){pos.push(q[0],q[1],q[2]);const k=coul(q,i/(nr-1));col.push(k[0],k[1],k[2]);}}
    return {pos,col};}
  // fougère : rosette de frondes arquées, bord dentelé comme des folioles
  function fougere(){const parts=[],nF=11,vert0=C('#27522a'),vert1=C('#5ea347'),vert2=C('#8fc45a');
    for(let f=0;f<nF;f++){const an=f*GOLD,pit=.55+.35*((f*PHI)%1),L=.75+.4*((f*PHI*PHI)%1),teinte=(f*PHI)%1;
      const nseg=7,pos=[],col=[];const pts=[],lar=[];
      for(let s=0;s<=nseg;s++){const t=s/nseg,ang=pit*(1-t)+(-.35)*t*1.4;const r=L*t;const x=Math.cos(an)*r*Math.cos(ang*.6),z=Math.sin(an)*r*Math.cos(ang*.6);
        const y=.08+Math.sin(Math.min(1,t*1.15)*Math.PI*.55)*L*.55*pit-t*t*L*.35;
        pts.push([x,Math.max(.03,y),z]);lar.push(.16*L*Math.sin(Math.PI*Math.min(1,t*.95+.05))*(s%2?1:.55));}
      const px=-Math.sin(an),pz=Math.cos(an);
      for(let s=0;s<nseg;s++){const A=pts[s],B=pts[s+1],wa=lar[s],wb=lar[s+1];
        const a1=[A[0]+px*wa,A[1],A[2]+pz*wa],a2=[A[0]-px*wa,A[1],A[2]-pz*wa],b1=[B[0]+px*wb,B[1],B[2]+pz*wb],b2=[B[0]-px*wb,B[1],B[2]-pz*wb];
        const k0=mel(mel(vert0,vert1,s/nseg),vert2,teinte*.35*(s/nseg)),k1=mel(mel(vert0,vert1,(s+1)/nseg),vert2,teinte*.35*((s+1)/nseg));
        for(const [q,k] of [[a1,k0],[a2,k0],[b2,k1],[a1,k0],[b2,k1],[b1,k1]]){pos.push(q[0],q[1],q[2]);col.push(k[0],k[1],k[2]);}}
      parts.push({pos,col});}
    return fusion(parts);}
  // rocher moussu : icosaèdre déformé, aplati, mousse sur le dessus
  function rocher(){const g0=new T.IcosahedronGeometry(1,1),p=g0.attributes.position,pos=[],col=[];
    const base=C('#6d6c64'),sombre=C('#4d4d47'),mousse=C('#4f7d3a'),mousse2=C('#6fa244');
    const dep=(x,y,z)=>{const r=.78+.42*bruit(Math.round(x*5),Math.round(y*5),Math.round(z*5));return [x*r,y*r*.62,z*r];};
    for(let i=0;i<p.count;i+=3){const v=[0,1,2].map(k=>dep(p.getX(i+k),p.getY(i+k),p.getZ(i+k)));
      const n=[(v[1][1]-v[0][1])*(v[2][2]-v[0][2])-(v[1][2]-v[0][2])*(v[2][1]-v[0][1])];
      for(const q of v){pos.push(q[0],Math.max(-.12,q[1]),q[2]);const h=Math.max(0,Math.min(1,(q[1]+.1)/.55)),m=Math.max(0,Math.min(1,(h-.18)*2.2+(bruit(q[0]*9,q[2]*9,1)-.5)*.5));
        const k=mel(mel(sombre,base,(q[1]+.7)),mel(mousse,mousse2,bruit(q[0]*7,q[1]*7,q[2]*7)),m);col.push(k[0],k[1],k[2]);}}
    return fusion([{pos,col}]);}
  // souche : base évasée de racines, dessus coupé clair, mousse sur le côté
  function souche(){const ns=9,rings=[],prof=[[0,1.32],[.12,1.05],[.5,.97],[.95,.9],[1,.82]];
    for(const [y,r] of prof){const ring=[];for(let j=0;j<ns;j++){const a=j/ns*Math.PI*2,rr=r*(1+.16*(bruit(j,y*10,3)-.5)+(y<.15?.18*(j%2):0));ring.push([Math.cos(a)*rr,y*(y>.9?(.94+.1*bruit(j,2,2)):1),Math.sin(a)*rr]);}rings.push(ring);}
    const ecorce=C('#5a4535'),ecorce2=C('#7a6350'),mousse=C('#4c7a3b'),coupe=C('#b79a6c');
    const flancs=grille(rings,ns,(q,t)=>{const m=Math.max(0,Math.min(1,(bruit(Math.round(q[0]*4),1,Math.round(q[2]*4))-.45)*3));return mel(mel(ecorce,ecorce2,t),mousse,m*.8*(1-t*.2));},false);
    const top=rings[rings.length-1],pos=flancs.pos,col=flancs.col;
    for(let j=0;j<ns;j++){const a=top[j],b=top[(j+1)%ns];for(const q of [[0,.97,0],a,b]){pos.push(q[0],q[1],q[2]);const k=mel(coupe,C('#8a7452'),Math.hypot(q[0],q[2]));col.push(k[0],k[1],k[2]);}}
    return fusion([{pos,col}]);}
  // tronc tombé : long tube un peu courbe, deux moignons, mousse dessus
  function tronc(){const ns=7,nr=10,rings=[];
    for(let i=0;i<nr;i++){const t=i/(nr-1),r=.11*(1.15-.35*t)*(1+.1*Math.sin(i*2.3)),cx=(t-.5)*2.2,cy=.07+r*.7+.05*Math.sin(t*3.1),cz=.12*Math.sin(t*2.4);
      const ring=[];for(let j=0;j<ns;j++){const a=j/ns*Math.PI*2;ring.push([cx+0*Math.cos(a),cy+Math.sin(a)*r,cz+Math.cos(a)*r]);}rings.push(ring);}
    const ec=C('#6b5b4b'),ec2=C('#4a3c30'),mousse=C('#52803c'),coupe=C('#a88e62');
    const g=grille(rings,ns,(q,t)=>{const dessus=Math.max(0,Math.min(1,(q[1]-.1)*7)),m=dessus*(.55+.45*bruit(Math.round(q[0]*6),1,Math.round(q[2]*6)));return mel(mel(ec2,ec,.5+.5*bruit(Math.round(q[0]*8),2,3)),mousse,m);},false);
    const pos=g.pos,col=g.col;
    for(const idx of [0,nr-1]){const ring=rings[idx],c=[ring[0][0],(ring[0][1]+ring[3][1])/2,ring[0][2]];for(let j=0;j<ns;j++){const a=ring[j],b=ring[(j+1)%ns];for(const q of idx?[c,b,a]:[c,a,b]){pos.push(q[0],q[1],q[2]);col.push(coupe[0],coupe[1],coupe[2]);}}}
    for(const [t,s] of [[.3,1],[.68,-1]]){const x=(t-.5)*2.2,y0=.14,z0=.1*Math.sin(t*2.4)+s*.06;const a=[x-.03,y0,z0],b=[x+.03,y0,z0],c=[x,y0+.2,z0+s*.22];for(const q of [a,b,c]){pos.push(q[0],q[1],q[2]);col.push(ec[0],ec[1],ec[2]);}}
    return fusion([{pos,col}]);}
  // touffe de mousse : bosses vertes serrées
  function mousse(){const parts=[],vert=C('#3f7a35'),clair=C('#7dae4a');
    for(let b=0;b<6;b++){const g0=new T.IcosahedronGeometry(1,1),p=g0.attributes.position,pos=[],col=[];const an=b*GOLD,r=b?.55*Math.sqrt(b/5):0,sc=b?.42+.2*((b*PHI)%1):.7;
      for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),yy=Math.max(-.05,y)*.55;pos.push(Math.cos(an)*r+x*sc,yy*sc,Math.sin(an)*r+z*sc);const k=mel(vert,clair,Math.max(0,Math.min(1,y*.6+.4+(bruit(x*6,y*6,z*6)-.5)*.4)));col.push(k[0],k[1],k[2]);}
      parts.push({pos,col});}
    return fusion(parts);}
  const FORMES={fougere:fougere(),rocher:rocher(),souche:souche(),tronc:tronc(),mousse:mousse()};
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const IM={},nb={};
  for(const k in FORMES){const m=new T.InstancedMesh(FORMES[k],mat,CAP[k]);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.renderOrder=1;scene.add(m);IM[k]=m;nb[k]=0;}
  // ---------- placement autour de chaque arbre : spirale d'or ----------
  const cache=new Map();
  const sol=(x,z)=>{const px=x/KM+W/2,py=z/KM+H/2;return Math.max(0,kwGeoGround(px,py))-.0006;};
  const alt=(x,z)=>land(x/KM+W/2,z/KM+H/2);
  const est=id=>{const f=FLORE[plants[id].k];return f[5]>=4;};
  function itemsArbre(id){
    let L=cache.get(id);if(L)return L;
    if(nu&&nu(plants[id].x,plants[id].z)){L=[];cache.set(id,L);return L;}   // pas de fougères ni de mousse sur les laves nues
    const p=plants[id],rc=p.h*.3,a=alt(p.x,p.z),humide=Math.max(0,Math.min(1,(a-350)/700)),r0=hash(id,1);
    const n=(small?2:3)+Math.floor(hash(id,2)*(small?2:4)),rot=r0*6.2832;L=[];
    for(let j=0;j<n;j++){
      const ang=rot+j*GOLD,rad=rc*(.3+1.15*Math.sqrt((j+.5)/n)),x=p.x+Math.cos(ang)*rad,z=p.z+Math.sin(ang)*rad,u=hash(id,10+j);
      // fougères plus nombreuses en altitude, bois mort et rochers plus bas
      const wF=.38+.35*humide,wR=.16,wS=.07+.04*(1-humide),wT=.1+.05*(1-humide),wM=.14;let t,tot=wF+wR+wS+wT+wM,q=u*tot;
      if((q-=wF)<0)t='fougere';else if((q-=wR)<0)t='rocher';else if((q-=wS)<0)t='souche';else if((q-=wT)<0)t='tronc';else t='mousse';
      const e=p.h*({fougere:.15,rocher:.1,souche:.045,tronc:.2,mousse:.05}[t])*(.75+.5*hash(id,30+j));
      L.push({t,x,y:sol(x,z),z,s:e,ry:hash(id,50+j)*6.2832,inc:(hash(id,70+j)-.5)*.25});}
    cache.set(id,L);if(cache.size>6000){const k=cache.keys().next().value;cache.delete(k);}return L;}
  // clairières : cases de 0,24 sans arbre autour -> mousse, rochers et fougères en spirale d'or
  const CL=.24;
  function itemsClairiere(i,j){const k='c'+i+','+j;let L=cache.get(k);if(L)return L;L=[];
    const cx=(i+.5)*CL,cz=(j+.5)*CL;
    const gi=Math.floor(cx/cell),gj=Math.floor(cz/cell),RR=Math.ceil(.1/cell);let libre=true,proche=false;
    for(let a=-RR;a<=RR&&libre;a++)for(let b=-RR;b<=RR;b++){const l=grid.get((gi+a)+','+(gj+b));if(!l)continue;for(const id of l){const p=plants[id];if(p.ex||!est(id))continue;const d=Math.hypot(p.x-cx,p.z-cz);if(d<.1){libre=false;break;}if(d<.3)proche=true;}if(!libre)break;}
    if(!libre||!proche){cache.set(k,L);return L;}   // seulement les vraies trouées de forêt, pas les prairies lointaines
    const px=cx/KM+W/2,py=cz/KM+H/2,a=land(px,py);if(a<30||a>2300||(nu&&nu(cx,cz))){cache.set(k,L);return L;}
    const n=7,rot=hash(i*131+j,3)*6.2832;
    for(let m=0;m<n;m++){const ang=rot+m*GOLD,rad=CL*.46*Math.sqrt((m+.5)/n),x=cx+Math.cos(ang)*rad,z=cz+Math.sin(ang)*rad,u=hash(i*131+j,5+m);
      const t=m===0?'rocher':m<3?'mousse':u<.15?'souche':u<.3?'tronc':'fougere';
      const e=.016*({fougere:1.2,rocher:1.1,souche:.5,tronc:1.6,mousse:.5}[t])*(.8+.5*hash(i*131+j,20+m));
      L.push({t,x,y:sol(x,z),z,s:e,ry:hash(i*131+j,40+m)*6.2832,inc:(hash(i*131+j,60+m)-.5)*.2});}
    cache.set(k,L);return L;}
  // ---------- mise à jour autour de l'oiseau ----------
  const m4=new T.Matrix4(),q=new T.Quaternion(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0),qi=new T.Quaternion(),xx=new T.Vector3(1,0,0);
  let lx=1e9,lz=1e9,total=0;
  function ajouter(it,cx,cz){
    const d=Math.hypot(it.x-cx,it.z-cz);if(d>RAY)return;const k=it.t;if(nb[k]>=CAP[k])return;
    const f=Math.max(0,Math.min(1,(RAY-d)/(RAY*.18)));if(f<=.02)return;
    q.setFromAxisAngle(yy,it.ry);qi.setFromAxisAngle(xx,it.inc);q.multiply(qi);
    const s=it.s*f;sc.set(s,s*(k==='fougere'?1:1),s);ps.set(it.x,it.y,it.z);m4.compose(ps,q,sc);IM[k].setMatrixAt(nb[k]++,m4);total++;}
  function maj(cam){
    const cx=cam.position.x,cz=cam.position.z;if(Math.hypot(cx-lx,cz-lz)<PAS)return;lx=cx;lz=cz;
    for(const k in nb)nb[k]=0;total=0;
    const gi0=Math.floor(cx/cell),gj0=Math.floor(cz/cell),nc=Math.ceil(RAY/cell);
    const cand=[];
    for(let a=-nc;a<=nc;a++)for(let b=-nc;b<=nc;b++){const l=grid.get((gi0+a)+','+(gj0+b));if(!l)continue;
      for(const id of l){const p=plants[id];if(p.ex||!est(id))continue;const d=Math.hypot(p.x-cx,p.z-cz);if(d<RAY)cand.push([d,id]);}}
    cand.sort((u,v)=>u[0]-v[0]);
    for(const [,id] of cand){for(const it of itemsArbre(id))ajouter(it,cx,cz);}
    const ci0=Math.floor(cx/CL),cj0=Math.floor(cz/CL),cn=Math.ceil(RAY/CL);
    for(let i=-cn;i<=cn;i++)for(let j=-cn;j<=cn;j++){for(const it of itemsClairiere(ci0+i,cj0+j))ajouter(it,cx,cz);}
    for(const k in IM){IM[k].count=nb[k];IM[k].instanceMatrix.needsUpdate=true;}
  }
  return {tick:maj,nombre:()=>total,actif:true,meshes:IM,stats:()=>({...nb})};
}
