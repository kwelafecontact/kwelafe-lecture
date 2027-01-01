// Habillage en volume des bâtiments autour du Petit Marché (30 % de la ville) : murs percés, renfoncements,
// fenêtres, volets, vitrines transparentes, balcons à barreaux. Les pièces viennent de Blender
// (outils/papang-aujourdhui/quartiers/kit3d.py). L'emplacement des ouvertures est placé par règle, pas relevé ;
// seule la couleur est mesurée sur les photos quand la façade a été vue.
import * as T from 'three';
import {ACTIF,NU_,ouverture,seuil} from './assise.js';
import {trous as porches} from './passages.js';
const VOLETS=[0x5f8fb8,0x3f7a5a,0x7a4a34,0xe8e4d8,0xa8443a,0x6c8a98,0xc9a060],GARDES=[0xe8e6de,0x3a3c42,0x6a4636,0xd8d4c4],TOILES=[0xb83c34,0x2f7a6c,0x35588a,0xd9a441,0xe6e0d0],ALU=[0x3a3e44,0xe6e4dc,0x5a6068];
// l'oeil du joueur (la caméra, posée par jeu.js) : les pièces d'un mur se trient d'après lui, pas d'après le centre du cercle
export const OEIL={p:null};
export async function creerKit({sc,air,U,donnees,BAT,DX,X0,Z0,LX,LZ,solNu,sol,toitEn,chaussee,decrire,petit,tablette,pc}){
  const D=await donnees,tete=JSON.parse(new TextDecoder().decode(new Uint8Array(D.buffer,D.byteOffset+4,D.getUint32(0,true))));let o=D.byteOffset+4+D.getUint32(0,true);
  const lire=(Type,n)=>{const v=new Type(D.buffer.slice(o,o+n*Type.BYTES_PER_ELEMENT));o+=Math.ceil(n*Type.BYTES_PER_ELEMENT/4)*4;return v};
  // rayon des murs en volume (31 déc. 2026) : 75 m partout auparavant, on voyait les façades changer en roulant
  const c=new T.Color(),RAYON=petit?.055:tablette?.095:pc?.17:.11,PLUS=Math.min(5,Math.max(1,(RAYON/(petit?.055:.075))**2)),uK=U.uKit;
  // tout ce qui est modelé n'existe que dans le cercle ; au-delà, le mur peint du jeu reprend exactement là
  const coupe='if(distance(vPw.xz,uKit.xy)>uKit.z)discard;';
  const mk=(cle,m)=>{m.userData.u={uKit:uK};return air(m,'kit'+cle,{},{tete:'uniform vec3 uKit;\n',couleur:coupe})};
  const mPeint=mk('p',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),mVerre=mk('v',new T.MeshPhongMaterial({color:0x7c93a8,transparent:true,opacity:.28,shininess:140,specular:0xffffff,side:T.DoubleSide,depthWrite:false}));
  const CAP={fenetre:1800,baie:1500,persiennes:1400,voletsFermes:700,porte:400,rideau:500,vitrineMode:350,vitrine:220,gardeFer:2200,gardeCreole:600,auvent:300,clim:250,dalle:2600};
  const PIECES={};
  for(const t of tete){const parts=[];
    for(const cle of['f','t','v']){const[n,ni]=t[cle],P=lire(Int16Array,n*3),C=lire(Uint8Array,n*3),I=lire(Uint16Array,ni);if(!ni)continue;
      const g=new T.BufferGeometry(),f=new Float32Array(n*3),col=new Float32Array(n*3);for(let i=0;i<n*3;i++)f[i]=P[i]/1000;
      for(let i=0;i<n*3;i+=3){c.setRGB(C[i]/255,C[i+1]/255,C[i+2]/255,T.SRGBColorSpace);col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}
      g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(I,1));g.computeVertexNormals();
      const im=new T.InstancedMesh(g,cle==='v'?mVerre:mPeint,Math.round((CAP[t.nom]||300)*PLUS));im.count=0;im.frustumCulled=false;im.name='kit-'+t.nom;if(cle==='t')im.setColorAt(0,c.set(0xffffff));sc.add(im);parts.push({im,teinte:cle==='t'})}
    PIECES[t.nom]={parts,n:0}}
  // grille des bâtiments par cases de 60 m
  const CASE=.06,GR=new Map();
  BAT.forEach((L,k)=>L.forEach((b,ib)=>{if(!b.kit)return;const x=X0+(k%DX)*LX+(b.bb[0]+b.bb[2])*.0005,z=Z0+(k/DX|0)*LZ+(b.bb[1]+b.bb[3])*.0005,q=Math.floor(x/CASE)*4096+Math.floor(z/CASE);let l=GR.get(q);if(!l)GR.set(q,l=[]);l.push({b,k,ib,x,z,r:Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])*.0005,v:null})}));
  const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
  // ---------- un bâtiment : ses murs percés (sommets) et ses pièces (matrices), calculés une seule fois
  function batir(e){
    const{b,k,ib}=e,{st,se,fl,mc,balc}=decrire(b,k,ib),ox=X0+(k%DX)*LX,oz=Z0+(k/DX|0)*LZ,pts=b.a[0],m=pts.length/2,sens=b.S>0?1:-1,y0=b.y,H=b.h,pente=b.rk>0&&b.re>.3,par=!pente&&H>5.5?.55:0,haut=H+par,fh=Math.min(3.6,H/fl),P=[],C=[],N=[],pieces=[];
    c.setRGB(mc[0]/255,mc[1]/255,mc[2]/255,T.SRGBColorSpace);const mur=[c.r,c.g,c.b];
    const volet=VOLETS[se%VOLETS.length],garde=GARDES[(se>>2)%GARDES.length],toile=TOILES[(se>>3)%TOILES.length],alu=ALU[(se>>1)%ALU.length];
    for(let i=0;i<m;i++){const j=(i+1)%m,ax=pts[i*2],az=pts[i*2+1],bx=pts[j*2],bz=pts[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D<.05)continue;
      const nx=(bz-az)/D*sens,nz=-(bx-ax)/D*sens;let tx=(bx-ax)/D,tz=(bz-az)/D,sx=ax,sz=az;
      if(tx*nz-tz*nx<0){tx=-tx;tz=-tz;sx=bx;sz=bz} // u croît vers la droite vu de la rue, comme dans Blender
      const monde=(u,d)=>[ox+(sx+tx*u+nx*d)*.001,oz+(sz+tz*u+nz*d)*.001];
      const dehors=[.2,.5,.8].every(f=>!(toitEn(...monde(D*f,.7))>0));let rue=false;if(dehors)for(const d of[2,4,6.5,9,12])if(chaussee(...monde(D/2,d))){rue=true;break}
      const trous=[],PO=b.passe?porches(b,sx,sz,sx+tx*D,sz+tz*D).map(t=>[t[0],t[1],Math.max(t[2]-y0,-(b.pied||1.2)),Math.min(t[3]-y0,haut)]):[];for(const t of PO)trous.push(t); // le porche d'un passage (passages.js) : ni fenêtre, ni volet, ni balcon devant
      const pris=(u,l,z,h)=>PO.some(t=>u+l/2>t[0]-.35&&u-l/2<t[1]+.35&&z<t[3]+.35&&z+h>t[2]);
      const piece=(nom,u,z,sxp=1,syp=1,col=0xffffff,d=nom==='persiennes'?-.2:0)=>{if(PO.length&&pris(u,nom==='auvent'?D:nom==='persiennes'||nom==='voletsFermes'?2.2:1.2,nom==='auvent'?z-.6:z,nom==='dalle'?.1:1))return;const[x,w]=monde(u,d);pieces.push([nom,x,y0+z,w,Math.atan2(-tz,tx),sxp,syp,col,nx,nz])};
      const te=(u,l)=>{if(!ACTIF||!solNu)return NU_;let g=-90;for(const q of[-l/2,0,l/2])g=Math.max(g,solNu(...monde(u+q,.05))*1000-y0);return g}; // terrain au pied du mur, au-dessus de la base
      const ouvrir=(nom,u,z,l,h,lp,hp,col)=>{if(PO.length&&pris(u,l,z,h))return;if(z>.3){const o=ouverture(z,h,te(u,l));if(!o)return;if(o[0]>z&&(nom==='baie'||nom==='voletsFermes'||nom==='fenetre')){z=o[0];h=o[1]}}else{const g=te(u,l);if(g>z){z+=g;h-=g}}trous.push([u-l/2,u+l/2,z,z+h]);piece(nom,u,z,l/lp,h/hp,col)};
      if(D>2.2&&H>2.3){
        // un voisin plus bas ne cache que les étages qu'il touche : au-dessus de son toit, le mur garde ses fenêtres (avant, il restait nu du haut en bas)
        const bw=(st===0?2.5:st===1?2.8:st===2?2.7:3.6)+hash(se,3)*.7,n=Math.max(1,Math.floor((D-.5)/bw)),pas=D/n;
        for(let f=0;f<Math.min(fl,9);f++){const base=f*fh;
          for(let q=0;q<n;q++){const u=(q+.5)*pas;if(!dehors){const t=toitEn(...monde(u,.7));if(t>0&&(f?base+.85:.3)<t*1000-y0)continue}const r0=hash(se+q*13.1+f*7.7,i+ib*.31),ok=f>0||seuil(te(u,1.2)),r=!ok&&r0<(n>2?.22:.34)?.5:r0,l=Math.min(pas-.45,2.4);if(l<.8)continue;
            if(f===0){
              if(rue&&ok&&(st===2||st===3||(st===1&&se%3<2)||(st===0&&se%7===0))&&l>1.3){
                if(r<.3)ouvrir('vitrineMode',u,.04,l,Math.min(2.5,fh-.45),2.4,2.5,alu);else if(r<.55)ouvrir('vitrine',u,.04,l,Math.min(2.5,fh-.45),2.4,2.5,alu);else if(r<.85)ouvrir('rideau',u,0,l,Math.min(2.4,fh-.35),1,2.4,[0xa8acb0,0x8a929c,0xc8c6be,0x74808c][(se+q)%4]);else ouvrir('porte',u,.02,1,2.2,1,2.2,volet)}
              else if(r<(n>2?.22:.34))ouvrir('porte',u,.02,.95,Math.min(2.2,fh-.3),1,2.2,volet);
              else if(r<.85){ouvrir('fenetre',u,.95,Math.min(1.05,l),Math.min(1.25,fh-1.3),1,1.3);if(st!==1&&pas>2.3&&te(u,l)<.7)piece(r<.6?'persiennes':'voletsFermes',u,.95,Math.min(1.05,l),Math.min(1.25,fh-1.3)/1.3,volet)}}
            else{const zf=base+.85,hw=Math.min(1.35,fh-1.15);if(hw<.7)continue;
              if(st===3){if(r<.55)ouvrir('baie',u,zf,Math.min(1.6,l),hw,1.6,1.4)}
              else if(st===1&&r<.7)ouvrir(balc&&rue?'baie':(r<.35?'baie':'fenetre'),u,balc&&rue&&te(u,l)<base-.3?base+.06:zf,Math.min(1.6,l),balc&&rue?Math.min(2.2,fh-.45):hw,r<.35||(balc&&rue)?1.6:1,r<.35||(balc&&rue)?1.4:1.3);
              else{const lf=Math.min(1.05,l),vf=(st===0||st===2)&&r>.72;if(vf)ouvrir('voletsFermes',u,zf,lf,hw,1,1.3,volet);else{ouvrir('fenetre',u,zf,lf,hw,1,1.3);if(st!==1&&pas>2.25&&te(u,l)<zf-.2)piece('persiennes',u,zf,lf,hw/1.3,volet)}}
              if(hash(q+f*3,se+i)<.07&&pas>2.7&&te(u,1)<zf-.4)piece('clim',u+pas*.36,zf-.1)}}
          // balcons filants sur la façade de la rue
          if(dehors&&f>0&&balc&&D>(rue?4:5.5)&&te(D/2,D-.3)<base-.3){const nb=Math.floor(D-.3),dec=(D-nb)/2;for(let q=0;q<nb;q++){piece('dalle',dec+q+.5,base,1,1,0xcfccc2);piece(se%5<2?'gardeCreole':'gardeFer',dec+q+.5,base,1,1,garde,.86)}}}
        if(rue&&fh>2.6&&te(D/2,D-.2)<.7&&((st===0&&se%4===1)||(st===2&&se%3<2)))piece('auvent',D/2,Math.min(fh+.05,2.95),D-.2,1,toile)}
      // ---------- le mur, découpé autour des ouvertures, avec ses quatre joues
      const som=(p,nn,col,kk)=>{P.push(p[0],p[1],p[2]);N.push(nn[0],nn[1],nn[2]);C.push(col[0]*kk,col[1]*kk,col[2]*kk)},quad=(pa,pb,pc,pd,nn,col,k4)=>{som(pa,nn,col,k4[0]);som(pb,nn,col,k4[1]);som(pc,nn,col,k4[2]);som(pa,nn,col,k4[0]);som(pc,nn,col,k4[2]);som(pd,nn,col,k4[3])}; // sans tableaux temporaires : 1,2 Go de déchets en 300 pas de marche avant
      const pt=(u,z,d)=>{const[x,w]=monde(u,d);return[x,y0+z,w]};
      const teinte=(u,z)=>(z<.7?Math.max(.6,.72+z*.3):1)*(.89+.14*hash(Math.round(u*.7)+se,Math.round(z*.9)+i))*(hash(Math.round(u*2.3)+i,Math.round(z*.35)+se)>.88?.84:1);
      const bande=(u0,u1,z0,z1)=>{const nu=Math.max(1,Math.ceil((u1-u0)/1.6)),nz2=Math.max(1,Math.ceil((z1-z0)/1.4));for(let a=0;a<nu;a++)for(let g=0;g<nz2;g++){const ua=u0+(u1-u0)*a/nu,ub=u0+(u1-u0)*(a+1)/nu,za=z0+(z1-z0)*g/nz2,zb=z0+(z1-z0)*(g+1)/nz2;quad(pt(ua,za,0),pt(ub,za,0),pt(ub,zb,0),pt(ua,zb,0),[nx,0,nz],mur,[teinte(ua,za),teinte(ub,za),teinte(ub,zb),teinte(ua,zb)])}};
      const zs=[-(b.pied||1.2),0,haut];for(const t of trous){zs.push(t[2],t[3])}const Z=[...new Set(zs.map(v=>Math.round(v*100)/100))].sort((p,q)=>p-q);
      for(let g=0;g+1<Z.length;g++){const za=Z[g],zb=Z[g+1],zm=(za+zb)/2,coup=trous.filter(t=>t[2]<zm&&t[3]>zm).sort((p,q)=>p[0]-q[0]);let u=0;for(const t of coup){if(t[0]>u+.01)bande(u,t[0],za,zb);u=Math.max(u,t[1])}if(D>u+.01)bande(u,D,za,zb)}
      // soubassement plus sombre, corniche en saillie et traînées sous les appuis : le mur vit un peu
      const sombre=mur.map(v=>v*.62),clair=mur.map(v=>Math.min(1,v*1.12)),un=[1,1,1,1];
      const saillie=(u0,u1,z0,z1,d,col)=>{quad(pt(u0,z0,d),pt(u1,z0,d),pt(u1,z1,d),pt(u0,z1,d),[nx,0,nz],col,un);quad(pt(u0,z1,d),pt(u1,z1,d),pt(u1,z1,0),pt(u0,z1,0),[0,1,0],col,un);quad(pt(u0,z0,0),pt(u1,z0,0),pt(u1,z0,d),pt(u0,z0,d),[0,-1,0],col,[.6,.6,.6,.6])};
      if(dehors&&D>1.2){let u=0;for(const t of trous.filter(t=>t[2]<.45).sort((p,q)=>p[0]-q[0])){if(t[0]>u+.05)saillie(u,t[0],-.3,.42,.025,sombre);u=Math.max(u,t[1])}if(D>u+.05)saillie(u,D,-.3,.42,.025,sombre);
        if(!par){saillie(0,D,haut-.16,haut,.14,clair)}else{saillie(0,D,H-.06,H+.08,.07,clair);saillie(0,D,haut-.08,haut+.02,.05,clair)}
        for(const[u0,u1,z0]of trous)if(z0>.6&&hash(u0+se,z0+i)<.55){const l=.25+hash(se,u0)*.55,a=u0+hash(z0,u1)*(u1-u0-.12);quad(pt(a,z0-.06-l,.004),pt(a+.1,z0-.06-l,.004),pt(a+.14,z0-.06,.004),pt(a-.02,z0-.06,.004),[nx,0,nz],mur,[1,1,.74,.74])}}
      for(const[u0,u1,z0,z1]of trous){const f=[1,1,1,1];quad(pt(u0,z0,0),pt(u0,z0,-.19),pt(u0,z1,-.19),pt(u0,z1,0),[tx,0,tz],mur,f.map(()=>.8));quad(pt(u1,z0,-.19),pt(u1,z0,0),pt(u1,z1,0),pt(u1,z1,-.19),[-tx,0,-tz],mur,f.map(()=>.8));quad(pt(u0,z1,0),pt(u0,z1,-.19),pt(u1,z1,-.19),pt(u1,z1,0),[0,-1,0],mur,f.map(()=>.6));quad(pt(u0,z0,-.19),pt(u0,z0,0),pt(u1,z0,0),pt(u1,z0,-.19),[0,1,0],mur,f.map(()=>.95))}}
    // altitudes en mètres comme celles du jeu (le sol vaut y0)
    const y=1/1000;for(let i=1;i<P.length;i+=3)P[i]*=y;for(const p of pieces)p[2]*=y;
    return{P:new Float32Array(P),C:new Float32Array(C),N:new Float32Array(N),pieces}}
  // une maille fixe par case de 60 m (31 déc. 2026) : avant, tous les murs étaient recopiés dans un seul tampon tous les 12 m, d'où des à-coups.
  // Une case n'est fabriquée qu'une fois, avant d'entrer dans le cercle, et la carte graphique ne dessine que celles que l'on voit.
  const CASES=new Map(),M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),S=new T.Vector3(),V=new T.Vector3();
  let px=1e9,pz=1e9,pr=0,pox=1e9,poz=1e9,change=true,actif=false;
  const loin=(l,x,z)=>{let d=1e9;for(const e of l){if(!e.b.absent)d=Math.min(d,Math.hypot(e.x-x,e.z-z)-e.r)}return d};
  function rendre(q){const k=CASES.get(q);if(!k)return;CASES.delete(q);if(k.m){sc.remove(k.m);k.m.geometry.dispose()}for(const e of k.l){e.v=null;e.pieces=null}change=true}
  function poserCase(q,l){const L=l.filter(e=>!e.b.absent&&e.v);let n=0;for(const e of L)n+=e.v.P.length;let m=null;
    if(n){const P=new Float32Array(n),N=new Int16Array(n),C=new Uint16Array(n);let i=0;for(const{v}of L){P.set(v.P,i);for(let a=0;a<v.P.length;a++){N[i+a]=Math.round(v.N[a]*32767);C[i+a]=Math.round(Math.min(1,v.C[a])*65535)}i+=v.P.length}
      const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(N,3,true));G.setAttribute('color',new T.BufferAttribute(C,3,true));G.computeBoundingSphere();
      m=new T.Mesh(G,mPeint);m.name='kit-murs';m.receiveShadow=true;sc.add(m)}
    for(const e of l){e.pieces=e.v?e.v.pieces:[];e.v=null}CASES.set(q,{m,l});change=true}
  function voirPieces(x,z,r,ox,oz){const L=[];for(const k of CASES.values())for(const e of k.l){if(e.b.absent)continue;const d=Math.hypot(e.x-x,e.z-z)-e.r;if(d<r+.012)L.push([d,e])}L.sort((p,q)=>p[0]-q[0]); // si une réserve est pleine, les plus loin manquent
    for(const p of Object.values(PIECES))p.n=0;
    for(const[,e]of L)for(const[nom,qx,qy,qz,a,sx,sy,col,nx,nz]of e.pieces||[]){const d=Math.hypot(qx-x,qz-z);if(d>r+.002||(Math.hypot(qx-ox,qz-oz)>.02&&(ox-qx)*nx+(oz-qz)*nz<-.008))continue; /* on n'enlève que les pièces des murs que la caméra ne peut pas voir */const p=PIECES[nom];if(!p||p.n>=p.parts[0].im.instanceMatrix.count)continue;
      M.compose(V.set(qx,qy,qz),Q.setFromAxisAngle(Y,a),S.set(.001*sx,.001*sy,.001));for(const w of p.parts){w.im.setMatrixAt(p.n,M);if(w.teinte)w.im.setColorAt(p.n,c.set(col))}p.n++}
    for(const p of Object.values(PIECES))for(const w of p.parts){w.im.count=p.n;w.im.visible=p.n>0;w.im.instanceMatrix.needsUpdate=true;if(w.im.instanceColor)w.im.instanceColor.needsUpdate=true}}
  function cacher(){actif=false;uK.value.z=0;for(const p of Object.values(PIECES))for(const w of p.parts)w.im.visible=false;for(const k of CASES.values())if(k.m)k.m.visible=false}
  function voir(x,z,alt,budget=0){
    if(alt>.09){if(actif)cacher();if(alt>.3&&CASES.size)for(const q of[...CASES.keys()])rendre(q);return}
    if(!actif){actif=true;change=true;for(const k of CASES.values())if(k.m)k.m.visible=true}
    for(const[q,k]of CASES)if(loin(k.l,x,z)>RAYON+.06)rendre(q);
    const F=[];for(let a=Math.floor((x-RAYON-.07)/CASE);a<=Math.floor((x+RAYON+.07)/CASE);a++)for(let g=Math.floor((z-RAYON-.07)/CASE);g<=Math.floor((z+RAYON+.07)/CASE);g++){const q=a*4096+g,l=GR.get(q);if(!l||CASES.has(q))continue;const d=loin(l,x,z);if(d<RAYON+.035)F.push([d,q,l])}
    F.sort((p,q)=>p[0]-q[0]);
    // quelques millisecondes de fabrication par image ; le cercle ne va jamais au-delà de la première case qui manque (le mur peint reste, sans trou)
    const t0=performance.now();let i=0;for(;i<F.length;i++){const[,q,l]=F[i];let fini=true;for(const e of l)if(!e.v&&!e.b.absent){if(budget&&performance.now()-t0>budget){fini=false;break}e.v=batir(e)}if(!fini)break;poserCase(q,l);if(budget&&performance.now()-t0>budget){i++;break}}
    const r=i<F.length?Math.max(0,Math.min(RAYON,F[i][0])):RAYON;uK.value.set(x,z,r);
    const ox=OEIL.p?OEIL.p.x:x,oz=OEIL.p?OEIL.p.z:z;
    if(change||Math.hypot(x-px,z-pz)>.012||Math.abs(r-pr)>.008||Math.hypot(ox-pox,oz-poz)>.008){voirPieces(x,z,r,ox,oz);px=x;pz=z;pr=r;pox=ox;poz=oz;change=false}}
  return{voir,revoir(){for(const q of[...CASES.keys()])rendre(q);change=true}}}
