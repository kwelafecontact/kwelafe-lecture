// Les rues de l'île Maurice vues de près : trottoirs en relief, bordures, caniveaux, garde-corps, poteaux et fils, façades de ville.
// Méthode du labo « Voirie péi » (KwFX_VOIRIE) : ses matières (enrobé, dalle, pavage), ses niveaux de confiance, et rien d'inventé sans le dire.
// Relevé : tracé, largeur et classe des rues, contour et hauteur des bâtiments. D'après photos libres (outils/carte-maurice/rue-references.json) :
// les formes et les couleurs (niveau C). Imaginé : quelle maison a quelle façade, et la place exacte des marquages, des poteaux et des garde-corps.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export const TR=1.6,ROUTE=.00016,HAUT=.0003; // largeur du trottoir (m), dessus de la chaussée et du trottoir (km)
export const BAIE=[2.5,3.7]; // travée des façades 11 (créole) et 12 (béton commerçant)
export const VOLETS=[[.035,.19,.12],[.25,.05,.035],[.07,.16,.25],[.50,.49,.45]],RIDEAUX=[[.42,.43,.44],[.55,.55,.53],[.05,.14,.29],[.36,.05,.04],[.09,.24,.14]];
const VIEUX=[[-5.46,-4.46,1.5,.46],[15.67,23.13,.9,.5],[1.0,9.4,1.1,.3]]; // Port-Louis, Mahébourg, Curepipe : centre, rayon (km), part de façades créoles
const v3=a=>'vec3('+a.map(v=>v.toFixed(3)).join(',')+')';
const choix=(L,i)=>{let s=v3(L[L.length-1]);for(let k=L.length-2;k>=0;k--)s=`(${i}<${k}.5?${v3(L[k])}:${s})`;return s};
// façades peintes de loin, calées sur les pièces posées de près
export const FACADES=`else if(st>10.5){float cre=1.-step(11.5,st),H=max(2.,vB.w*.4),nf=max(1.,mod(vB.z,128.)),fh=H/nf,row=floor(clamp(m.y/fh,0.,nf-.01)),fy=m.y-row*fh,s=fh/3.,bw=cre>.5?${BAIE[0]}:${BAIE[1]},co=floor(m.x/bw+.001),fx=(m.x/bw-co-.5)*bw,w=px*.6+.01;vec3 c=mur;float sa=h1(floor(m*vec2(1.7,.9))+sd*40.);
      if(cre>.5){float hw=row<.5?.65:.56,ht=(row<.5?2.4:2.25)*s,iv=mod(vB.y,4.);vec3 vo=${choix(VOLETS,'iv')};if(row<.5&&sd>.35){float jo=max(smoothstep(.44,.49,abs(fract(m.x/.62+.5*step(1.,mod(m.y/.31,2.)))-.5)),smoothstep(.42,.48,abs(fract(m.y/.31)-.5)))*det;c=vec3(.30,.285,.25)*(.86+.2*h1(floor(m/vec2(.62,.31))))*(1.-.22*jo);}
        float la=mix(1.,.78+.28*abs(fract(fy*13.)-.5)*2.,det);c=mix(c,vec3(.62,.60,.55),bd(fx,-hw-.13,hw+.13,w)*bd(fy,0.,ht+.13,w));c=mix(c,vo*la*(1.-.6*det*(1.-smoothstep(.01,.03,abs(fx)))),bd(fx,-hw,hw,w)*bd(fy,.04,ht,w));}
      else if(row<.5){float ir=mod(co*3.+vB.y,5.);vec3 cr=${choix(RIDEAUX,'ir')};float la=mix(1.,.72+.34*abs(fract(fy*11.8)-.5)*2.,1.-smoothstep(.03,.07,px));c=mix(c,cr*la,bd(fx,-1.5,1.5,w)*bd(fy,0.,2.55*s,w));c=mix(c,cr*.85,bd(fx,-1.59,1.59,w)*bd(fy,2.55*s,2.87*s,w));}
      else{float k=step(2.5,mod(co+floor(vB.y/9.),4.));vec3 cl=mur*.55*(1.-.72*(1.-max(smoothstep(.36,.42,abs(fract(fx/.208)-.5)),smoothstep(.36,.42,abs(fract(fy/.214)-.5))))*det-.30*(1.-det));vec3 vi=mix(vec3(.022,.034,.045),kHor*.28,.35*smoothstep(.9,2.3,fy/s));vi=mix(vi,vec3(.55),det*(1.-smoothstep(.015,.035,abs(fract(fx/.58+.5)-.5)*.58)));float lu=step(.6,h1(vec2(co+sd*9.,row)));kwEm=vec3(1.,.70,.36)*lu*uNuit*1.1*bd(fx,-1.45,1.45,w)*bd(fy,.95*s,2.25*s,w)*(1.-k);c=mix(c,vi,bd(fx,-1.45,1.45,w)*bd(fy,.95*s,2.25*s,w)*(1.-k));c=mix(c,cl,bd(fx,-.63,.63,w)*bd(fy,.45*s,2.8*s,w)*k);c=mix(c,min(vec3(1.),mur*1.1),bd(fy,-.1,.14,w));}
      c*=.965+.02*sa*det;{float cx=m.x*1.1,ci=floor(cx),cf=smoothstep(0.,1.,cx-ci),co2=mix(h1(vec2(ci,sd*7.)),h1(vec2(ci+1.,sd*7.)),cf);c*=1.-.24*smoothstep(.55,.95,co2)*smoothstep(H-2.4,H,m.y)*det;}c*=mix(.62,1.,smoothstep(-.4,1.3,m.y));diffuseColor.rgb=mix(mix(mur,vec3(.2),.2),c,1.-smoothstep(1.2,3.4,px));}`;
export async function creerRue({sc,air,sol,petit,bru,aniso,DAL,cle,toitEn,MO,W2,H2,LX,LZ,urls={}}){
  const charge=u=>new Promise((ok,ko)=>new T.TextureLoader().load(u,ok,undefined,ko)),[gl,im]=await Promise.all([new GLTFLoader().loadAsync(urls.pieces||'rue.glb'),charge(urls.matieres||'rue-matieres.jpg')]);
  const MAT=[0,1,2].map(k=>{const c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(im.image,k*512,0,512,512,0,0,512,512);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t});im.dispose();
  const uM={uEn:{value:MAT[0]},uPa:{value:MAT[1]},uDa:{value:MAT[2]},uBr:{value:bru}};
  // ---------- les pièces de Blender : une seule matière, la couleur de la façade ne teinte que ce qui se peint
  const PI={};gl.scene.updateMatrixWorld(true);gl.scene.traverse(o=>{if(!o.isMesh)return;const g=new T.BufferGeometry(),q=o.geometry;g.setAttribute('position',q.attributes.position);g.setAttribute('normal',q.attributes.normal);g.setAttribute('aC',q.attributes.color);g.setIndex(q.index);PI[o.name]=g});
  const mPi=air(new T.MeshLambertMaterial({side:T.DoubleSide}),'piece',{tete:'attribute vec4 aC;attribute vec3 iT;varying vec3 vCp;\n',corps:'vCp=mix(aC.rgb,aC.rgb*iT,aC.a);'},{tete:'varying vec3 vCp;\n',couleur:'diffuseColor.rgb=vCp;'});
  const lot=(nom,n)=>{const b=PI[nom],g=new T.BufferGeometry();for(const a of['position','normal','aC'])g.setAttribute(a,b.attributes[a]);g.setIndex(b.index);g.setAttribute('iT',new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3));const m=new T.InstancedMesh(g,mPi,n);m.name='rue-'+nom;return m};
  // ---------- les rues rangées par cases de 50 m
  const SEG=new Map(),VU=new Set();
  function ranger(x,z){const gi=Math.floor((x+W2)/LX),gj=Math.floor((z+H2)/LZ);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=cle(gi+a,gj+b);if(VU.has(k))continue;const d=DAL.get(k);if(!d||!d.car||!d.car.arb)continue;VU.add(k);
      for(const r of d.ru)for(let i=1;i<r.X.length;i++){const u0=Math.floor(Math.min(r.X[i],r.X[i-1])*20),u1=Math.floor(Math.max(r.X[i],r.X[i-1])*20),v0=Math.floor(Math.min(r.Z[i],r.Z[i-1])*20),v1=Math.floor(Math.max(r.Z[i],r.Z[i-1])*20);for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){const c=u*4096+v;let L=SEG.get(c);if(!L)SEG.set(c,L=[]);L.push(r,i)}}}}
  function chaque(x,z,max,f){const u0=Math.floor((x-max)*20),u1=Math.floor((x+max)*20),v0=Math.floor((z-max)*20),v1=Math.floor((z+max)*20);for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){const L=SEG.get(u*4096+v);if(L)for(let q=0;q<L.length;q+=2){const r=L[q],i=L[q+1],ax=r.X[i-1],az=r.Z[i-1],dx=r.X[i]-ax,dz=r.Z[i]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),X=ax+dx*t,Z=az+dz*t,D=Math.hypot(X-x,Z-z);if(D<max&&f(r,D,X,Z))return true}}return false}
  const pave=r=>(r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0025;
  // les données ne disent pas toujours s'il y a un trottoir : dans les centres serrés on le suppose, comme sur les photos (niveau C)
  function ville(d,r){if(r.t!==0||r.f&4||r.im>5||r.w<.0025)return;const m=r.X.length>>1;if(r.im<=4&&d.bat.length>230||d.bat.length>300||VIEUX.some(q=>Math.hypot(q[0]-r.X[m],q[1]-r.Z[m])<q[2]*.8)&&d.bat.length>15)r.f|=4}
  const surChaussee=(x,z,moi,m=0)=>chaque(x,z,.012,(r,D)=>r!==moi&&r.t<5&&D<r.w/2+m);
  function surface(x,z){ranger(x,z);let h=0;chaque(x,z,.012,(r,D,X,Z)=>{if(r.t>4)return;if(D<r.w/2){h=ROUTE;return true}if(pave(r)&&D<r.w/2+TR/1000+(toitEn(x+(x-X)/D*.0032,z+(z-Z)/D*.0032)>0?.003:0))h=HAUT});return h}
  // ---------- quelle façade ? 11 : créole à balcon de fer ; 12 : béton commerçant, étages au-dessus du trottoir
  function decider(d){if(d.dec)return;d.dec=true;ranger(d.x+.25,d.z+.25);const L=d.bat,serre=L.length>330;
    L.forEach((b,ib)=>{const fl=b.fl&&b.h/b.fl<4.4&&b.h/b.fl>2.3?b.fl:b.h<4.2?1:Math.max(1,Math.round(b.h/3.15)),aire=Math.abs(b.S),x=d.x+(b.bb[0]+b.bb[2])/2000,z=d.z+(b.bb[1]+b.bb[3])/2000;
      if([3,4,5,6,9].includes(b.us)||!(b.us===1||b.rue)||aire<34||aire>1500||b.h>34||MO.emprise(x,z))return;
      const e=b.a[0],m=e.length/2,sg=b.S>0?1:-1,F=[];
      for(let i=0;i<m;i++){const j=(i+1)%m,ax=e[i*2],az=e[i*2+1],bx=e[j*2],bz=e[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D<3.4)continue;const nx=(bz-az)/D*sg,nz=-(bx-ax)/D*sg,X=d.x+(ax+bx)/2000,Z=d.z+(az+bz)/2000;let ok=0;
        chaque(X,Z,.016,(r,q,Qx,Qz)=>{if(r.t>4||r.im>5||q>r.w/2+.0055)return;if(((Qx-X)*nx+(Qz-Z)*nz)>q*.78)ok=Math.max(ok,Math.max(.1,q-r.w/2)*1000)});if(!ok)continue;
        let av=Math.min(1.15,ok-.25);for(const f of[.06,.5,.94])for(const g of[.5,1.3,2.4]){const px=d.x+(ax+(bx-ax)*f+nx*g)/1000,pz=d.z+(az+(bz-az)*f+nz*g)/1000;if(toitEn(px,pz)>0)av=Math.min(av,g<1?-1:0)}if(av<0)continue;{const y=Math.max(sol(d.x+ax/1000,d.z+az/1000),sol(d.x+bx/1000,d.z+bz/1000))*1000;if(b.y+b.h/fl-.3-y<2.75)av=0}F.push({i,D,ax,az,tx:(bx-ax)/D,tz:(bz-az)/D,nx,nz,av:av<.5?0:av})}
      if(!F.length)return;const h=hash(ib*2.7+1,d.k),v=VIEUX.find(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]);
      let k=0;if(v&&fl===2&&b.h>4.8&&b.h<9.2&&aire<480&&h<v[3])k=11;else if((b.us===1||serre||v)&&fl<=11&&h<(b.us===1?.92:.62))k=12;if(!k)return;
      b.k=k;b.kf=fl;b.fa=F;b.se=Math.floor(hash(ib+d.k*7.3,b.bb[0])*255);
      if(k===11){b.rk=2;const TT=Math.min(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1]);b.re=clamp(TT*.2,.8,2.6);const g=b.se%5;b.c=g<2?[126,60,46]:g<4?[142,140,136]:[96,88,80]}else{b.rk=0;b.re=0}})}
  // ---------- les pièces d'une dalle, en km : pièce -> [x,y,z,cap,sx,sy,sz,r,g,b]
  function pieces(d){if(d.pie)return d.pie;const O=d.pie={},met=(n,x,y,z,a,sx=1,sy=1,sz=1,c=[1,1,1])=>{(O[n]||(O[n]=[])).push(x,y,z,a,sx,sy,sz,c[0],c[1],c[2])};
    for(const b of d.bat){if(!b.k)continue;const fh=b.h/b.kf,s=fh/3,se=b.se,bw=BAIE[b.k-11];
      for(const A of b.fa){const cap=Math.atan2(A.nx,A.nz),P=(u,y,g)=>[d.x+(A.ax+A.tx*u+A.nx*g)/1000,(b.y+y)/1000,d.z+(A.az+A.tz*u+A.nz*g)/1000],nb=Math.max(1,Math.round(A.D/bw)),pas=A.D/nb,ex=pas/bw;
        for(let q=0;q<nb;q++){const u=(q+.5)*pas,co=se%6+q;
          if(b.k===11){const vo=VOLETS[se%4];met('porte-pierre',...P(u,0,.02),cap,ex,s,1,vo);met('porte-etage',...P(u,fh,.02),cap,ex,s,1,vo)}
          else for(let f=0;f<b.kf;f++){if(!f){met('rideau',...P(u,0,.02),cap,ex,s,1,RIDEAUX[(co*3+se)%5]);continue}const kl=(co+Math.floor(se/9))%4===3,g=A.av+.02;if(kl)met('claustra',...P(u,f*fh+.45*s,g),cap,1,s,1,[1,1,1]);else met('fenetre-bande',...P(u,f*fh,g),cap,ex,s,1);if(!kl&&hash(q*3+f,se)<.22)met('clim',...P(u+pas*.36,f*fh+.18*s,g),cap)}}
        if(b.k===11&&A.av){const fer=[[.10,.24,.19],[.62,.62,.58],[.30,.31,.30],[.13,.10,.08]][(se>>2)%4],n=Math.max(1,Math.round(A.D/1.25)),l=A.D/n;for(let q=0;q<n;q++)met('balcon-fer',...P((q+.5)*l,fh,A.av-.05),cap,l/1.25,1,1,fer);for(const u of[.03,A.D-.03])met('balcon-fer',...P(u,fh,A.av/2),cap+Math.PI/2,A.av/1.25,1,1,fer);
          for(let q=0;q<=nb;q++){const u=clamp(q*pas,.06,A.D-.06);met('console',...P(u,fh-.12,.01),cap,1,1,A.av/1.16,fer);met('poteau',...P(u,fh,A.av-.05),cap,1,Math.max(.5,b.h-fh-.36),1,fer)}
          if(b.re>1.3&&se%3===0)for(let q=0;q<Math.min(3,Math.floor(A.D/5));q++)met('lucarne',...P(A.D*(q+.5)/Math.max(1,Math.min(3,Math.floor(A.D/5))),b.h-.05,-.9),cap,1,1,.8,VOLETS[se%4])}}
      if(b.k===12&&se%6===0){const e=b.a[0],cx=(b.bb[0]+b.bb[2])/2,cz=(b.bb[1]+b.bb[3])/2;for(let i=0;i<e.length;i+=2){const l=Math.hypot(cx-e[i],cz-e[i+1])||1;met('fers',d.x+(e[i]+(cx-e[i])/l*.45)/1000,(b.y+b.h)/1000,d.z+(e[i+1]+(cz-e[i+1])/l*.45)/1000,i)}}}
    if(d.cli)for(let q=0;q<d.cli.length;q+=4)met('clim',d.cli[q],d.cli[q+1],d.cli[q+2],d.cli[q+3]);
    // garde-corps le long des trottoirs des grandes rues, près des carrefours
    for(const r of d.ru){if(!pave(r)||r.im>3||r.w<.006||r.L<.03||hash(r.X[0]*91,r.Z[0]*37)>.62)continue;const pts=q=>{let i=1;while(i<r.S.length-1&&r.S[i]<q)i++;const f=(q-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),dx=r.X[i]-r.X[i-1],dz=r.Z[i]-r.Z[i-1],l=Math.hypot(dx,dz)||1;return[r.X[i-1]+dx*f,r.Z[i-1]+dz*f,-dz/l,dx/l]};
      for(const bout of[0,1]){if(!(r.f>>(3+bout)&1))continue;for(let q=0;q<6;q++){const a=.0098+q*.002;if(a>r.L-.012)break;const[x,z,nx,nz]=pts(bout?r.L-a:a);for(const c of[-1,1]){const o=r.w/2+.00027,X=x+nx*o*c,Z=z+nz*o*c;if(surChaussee(X,Z,r,.0002)||toitEn(X,Z)>0)continue;met('garde-corps',X,sol(X,Z)+HAUT,Z,Math.atan2(nx*c,nz*c))}}}}
    for(const n in O)O[n]=new Float32Array(O[n]);return O}
  // un seul lot par pièce autour du marcheur, rempli de nouveau quand il a avancé
  const RF=petit?.075:.125,NMAX=petit?900:2600,LOTS={};for(const n in PI)if(!n.startsWith('poteau-')){const m=lot(n,NMAX);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=!['clim','fers','fenetre-bande'].includes(n);m.receiveShadow=true;sc.add(m);LOTS[n]=m}
  const M4=new T.Matrix4(),Q4=new T.Quaternion(),AY=new T.Vector3(0,1,0),a3=new T.Vector3(),b3=new T.Vector3(),PF={x:1e9,z:1e9,n:-1};
  function remplir(x,z,h,D){const on=h<.16;let n=0;for(const d of D)if(d.pie)n++;if(!on){if(PF.n>=0){for(const k in LOTS)LOTS[k].visible=false;PF.n=-1}return}if(PF.n===n&&Math.hypot(PF.x-x,PF.z-z)<.012)return;PF.x=x;PF.z=z;PF.n=n;const C={};for(const k in LOTS)C[k]=0;
    for(const d of D){if(!d.pie)continue;for(const k in d.pie){const L=d.pie[k],m=LOTS[k],t=m.geometry.attributes.iT;for(let q=0;q<L.length&&C[k]<NMAX;q+=10){if(Math.hypot(L[q]-x,L[q+2]-z)>RF)continue;const c=C[k]++;Q4.setFromAxisAngle(AY,L[q+3]);M4.compose(a3.set(L[q],L[q+1],L[q+2]),Q4,b3.set(L[q+4]*.001,L[q+5]*.001,L[q+6]*.001));m.setMatrixAt(c,M4);t.setXYZ(c,L[q+7],L[q+8],L[q+9])}}}
    for(const k in LOTS){const m=LOTS[k];m.count=C[k];m.visible=C[k]>0;m.instanceMatrix.needsUpdate=true;m.geometry.attributes.iT.needsUpdate=true}}
  // ---------- trottoirs en relief
  const mTr=air(new T.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-10,side:T.DoubleSide}),'trottoir',{tete:'attribute vec4 aR;varying vec4 vR;\n',corps:'vR=aR;'},{tete:'varying vec4 vR;uniform sampler2D uBr,uDa,uPa;\n',couleur:`
    {float x=vR.x,s=vR.y,k=vR.z,g=vR.w;vec2 fw=max(fwidth(vec2(x,s)),vec2(1e-4));float pr=1.-smoothstep(.01,.06,max(fw.x,fw.y)),n=texture2D(uBr,vec2(x,s)*.31).r,n2=texture2D(uBr,vec2(x,s)*.05).g;vec3 da=texture2D(uDa,vec2(x,s)*.5).rgb;da*=da;
     vec3 t=g<.34?vec3(1.,.985,.95):g<.7?vec3(.80,.79,.77):vec3(.92,.84,.78);float pas=g<.34?1.5:g<.7?.75:1.2;vec2 q=vec2((x-.17)/(g<.7?1.43:.72),s/pas+(g<.34?0.:.5*step(1.,mod((x-.17)/.72,2.))));float id=fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5),j=max(1.-smoothstep(.006,.014+fw.y,abs(fract(q.y+.5)-.5)*pas),g>.7?1.-smoothstep(.006,.014+fw.x,abs(fract(q.x+.5)-.5)*.72):0.);
     vec3 c=da*t*.78*(.84+.22*id+.16*(n-.5));c*=1.-.62*j*pr;c=mix(c,c*vec3(.72,.70,.66),smoothstep(.58,.78,n2));
     float bo=1.-smoothstep(.165,.172+fw.x,x);vec3 b=da*vec3(.62,.61,.59)*(.8+.4*fract(sin(floor(s)*91.7)*437.5));b*=1.-.6*(1.-smoothstep(.008,.02+fw.y,abs(fract(s+.5)-.5)))*pr;c=mix(c,b,k>.5?1.:bo);if(k>.5)c*=.80;if(k>1.5)c*=.8;
     if(k>2.5){float ax=abs(x),f=1.-smoothstep(.02,.03+fw.x,abs(ax-.7175)),gr=1.-smoothstep(.02,.03+fw.x,abs(ax-.665));c=da*.74*(.9+.2*(n-.5));c*=1.-.45*(1.-smoothstep(.008,.02+fw.y,abs(fract(s/4.+.5)-.5)*4.))*pr;c=mix(c,vec3(.03),gr);c=mix(c,vec3(.36,.37,.39),f);c*=1.-.25*smoothstep(1.55,1.7,ax);}
     diffuseColor.rgb=c;}`});mTr.userData.u=uM;
  function trottoirs(d){ranger(d.x+.25,d.z+.25);const P=[],N=[],R=[],I=[],ox=d.x,oz=d.z;let n=0;const w=TR/1000,vu=(x,z)=>!surChaussee(x,z,null,-.00005)&&toitEn(x,z)<0&&!MO.emprise(x,z);
    const v=(x,y,z,nx,ny,nz,a,b,k,g)=>{P.push(x-ox,y,z-oz);N.push(nx*127,ny*127,nz*127);R.push(a,b,k,g);return n++},quad=(a,b,c,e)=>I.push(a,b,c,b,e,c);
    for(const r of d.ru){if(!pave(r))continue;const g=hash(r.X[0]*53,r.Z[0]*29);
      // points tous les 2 m, resserrés près des bouts
      const S=[];for(let q=0;q<r.L;q+=(q<.012||q>r.L-.014)?.0006:.0025)S.push(q);S.push(r.L);for(const q of r.S)S.push(q);S.sort((a,b)=>a-b);const C=[];let i=1;for(let q=0;q<S.length;q++){if(q&&S[q]-S[q-1]<.0002)continue;while(i<r.S.length-1&&r.S[i]<S[q])i++;const f=clamp((S[q]-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),0,1);C.push([r.X[i-1]+(r.X[i]-r.X[i-1])*f,r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f,S[q]])}
      for(let q=0;q<C.length;q++){const a=C[Math.max(0,q-1)],b=C[Math.min(C.length-1,q+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;C[q].push(-(b[1]-a[1])/l,(b[0]-a[0])/l)}
      for(const c of[-1,1]){let av=null;const o=r.w/2;for(const[x,z,s,nx0,nz0]of C){const nx=nx0*c,nz=nz0*c,m=[x+nx*(o+w*.4),z+nz*(o+w*.4)];if(!vu(m[0],m[1])){if(av)av=bout(av);continue}
          let wi=w;for(let e=.0008;e<=.0046;e+=.00035)if(toitEn(x+nx*(o+e),z+nz*(o+e))>0){wi=e+.0002;break}wi=av&&wi<w&&av.w>w?av.w:wi;const X=x+nx*o,Z=z+nz*o,Xe=x+nx*(o+wi),Ze=z+nz*(o+wi),TL=wi*1000,y=sol(X,Z),ye=Math.max(sol(Xe,Ze),y-.0002)+HAUT,yh=y+HAUT,sm=s*1000,q=[v(X,y+ROUTE-.00012,Z,-nx,0,-nz,0,sm,1,g),v(X,yh,Z,-nx,0,-nz,.14,sm,1,g),v(X,yh,Z,0,1,0,0,sm,0,g),v(Xe,ye,Ze,0,1,0,TL,sm,0,g),v(Xe,ye,Ze,nx,0,nz,.2,sm,2,g),v(Xe,ye-.0006,Ze,nx,0,nz,.8,sm,2,g)];
          if(!av)joue(q,X,Z,Xe,Ze,y,yh,ye,g);else for(const e of[0,2,4])quad(av[e],av[e+1],q[e],q[e+1]);av=q;av.w=wi;av.f=[X,Z,Xe,Ze,y,yh,ye,g]}if(av)bout(av)}}
    function joue(q,X,Z,Xe,Ze,y,yh,ye,g){const a=v(X,y,Z,0,0,1,0,0,1,g),b=v(Xe,ye-HAUT,Ze,0,0,1,0,1.6,1,g),c=v(X,yh,Z,0,0,1,.14,0,1,g),e=v(Xe,ye,Ze,0,0,1,.14,1.6,1,g);quad(a,b,c,e)}
    function bout(q){joue(q,...q.f);return null}
    if(!n)return null;const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),3,true));G.setAttribute('aR',new T.Float32BufferAttribute(R,4));G.setIndex(I);G.computeBoundingSphere();const M=new T.Mesh(G,mTr);M.position.set(d.x,0,d.z);M.receiveShadow=true;M.renderOrder=0;return M}
  // la voie du métro au ras de la rue (tracé relevé ; dalle et rails au profil courant d'un tramway, niveau C)
  function metro(L){const P=[],N=[],R=[],I=[];let n=0;const hw=.0017;for(const[X,Z]of L){let s=0;for(let i=0;i<X.length;i++){if(i)s+=Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1])*1000;const a=Math.max(0,i-1),b=Math.min(X.length-1,i+1),l=Math.hypot(X[b]-X[a],Z[b]-Z[a])||1,nx=-(Z[b]-Z[a])/l,nz=(X[b]-X[a])/l;for(const u of[-1,-.33,.33,1]){const x=X[i]+nx*hw*u,z=Z[i]+nz*hw*u;P.push(x,sol(x,z)+.00021,z);N.push(0,127,0);R.push(hw*u*1000,s,3,.1);n++}if(i)for(let k=0;k<3;k++){const p=n-8+k;I.push(p,p+1,p+4,p+1,p+5,p+4)}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),3,true));g.setAttribute('aR',new T.Float32BufferAttribute(R,4));g.setIndex(I);const m=mTr.clone();m.onBeforeCompile=mTr.onBeforeCompile;m.customProgramCacheKey=mTr.customProgramCacheKey;m.polygonOffsetFactor=-6;m.polygonOffsetUnits=-12;const M=new T.Mesh(g,m);M.frustumCulled=false;M.receiveShadow=true;M.renderOrder=3;M.visible=false;sc.add(M);return M}
  // ---------- poteaux et fils
  const mFil=new T.LineBasicMaterial({color:0x14161a,transparent:true,opacity:.72});
  function poteaux(L){ // [x,y,z,cap,rue]
    const G=new T.Group(),B=[[],[]];for(const p of L)B[hash(p[4].X[0]*71,p[4].Z[0]*13)<.55?0:1].push(p);
    B.forEach((A,k)=>{if(!A.length)return;const m=lot(k?'poteau-beton':'poteau-bois',A.length);A.forEach((p,q)=>{Q4.setFromAxisAngle(AY,p[3]);M4.compose(a3.set(p[0],p[1],p[2]),Q4,b3.set(.001,.001,.001));m.setMatrixAt(q,M4)});m.castShadow=true;m.computeBoundingSphere();G.add(m)});return G}
  function fils(L,bas){ // des portées entre voisins d'une même rue, puis d'une rue à la suivante
    const V=[],pt=(p,e,y)=>[p[0]+Math.cos(p[3])*e,p[1]+y,p[2]-Math.sin(p[3])*e];
    const portee=(a,b,H)=>{const l=Math.hypot(a[0]-b[0],a[2]-b[2]);if(l>.052||l<.006)return;const di=Math.cos(a[3]-b[3])<0?-1:1;for(const[e,y,f]of H){const A=pt(a,e,y),B=pt(b,e*di,y),fl=f*l*l/.0016;let p=A;for(let k=1;k<=7;k++){const t=k/7,q=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t-fl*4*t*(1-t),A[2]+(B[2]-A[2])*t];V.push(...p,...q);p=q}}};
    const H=bas?[[0,.0072,.0006]]:[[-.00068,.00845,.0006],[.00005,.00845,.00055],[.00068,.00845,.0006],[0,.0071,.0008]],R=new Map();for(const p of L){let q=R.get(p[4]);if(!q)R.set(p[4],q=[]);q.push(p)}
    for(const q of R.values())for(let i=1;i<q.length;i++)portee(q[i-1],q[i],H);
    if(!bas){const E=[];for(const q of R.values()){E.push(q[0]);if(q.length>1)E.push(q[q.length-1])}const li=new Set();E.forEach((p,i)=>{let m=.046,o=-1;E.forEach((q,j)=>{if(q[4]===p[4])return;const l=Math.hypot(q[0]-p[0],q[2]-p[2]);if(l<m){m=l;o=j}});if(o<0)return;const c=Math.min(i,o)+'_'+Math.max(i,o);if(li.has(c))return;li.add(c);portee(p,E[o],H)})}
    if(!V.length)return null;const g=new T.BufferGeometry(),o=[V[0],0,V[2]];for(let i=0;i<V.length;i+=3){V[i]-=o[0];V[i+2]-=o[2]}g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.computeBoundingSphere();const l=new T.LineSegments(g,mFil);l.position.set(o[0],0,o[2]);return l}
  // marquages : 1 axe pointillé, 2 voie rapide, 4 ville (doubles lignes jaunes), 8 places de stationnement
  const signe=r=>((r.t<=3&&r.im<=4?1:0)*((r.f&3)===0&&r.t===0?1:0))+(r.t>=1&&r.t<=3?2:0)+(pave(r)&&r.im<=4&&r.t===0?4:0)+(pave(r)&&r.im<=3&&r.t===0&&r.w>=.0088?8:0);
  // damiers jaunes : là où se croisent au moins trois grandes rues de ville
  function damiers(d){const M=new Map(),O=[];for(const r of d.ru){if(r.t!==0||!(r.f&4)||r.im>4||r.w<.006)continue;for(const e of[0,1]){const i=e?r.X.length-1:0,j=e?i-1:1,c=Math.round(r.X[i]*4e2)+','+Math.round(r.Z[i]*4e2);let q=M.get(c);if(!q)M.set(c,q=[]);const l=Math.hypot(r.X[j]-r.X[i],r.Z[j]-r.Z[i])||1;q.push([r,(r.X[j]-r.X[i])/l,(r.Z[j]-r.Z[i])/l,r.X[i],r.Z[i]])}}
    for(const q of M.values()){if(q.length<3)continue;q.sort((a,b)=>b[0].w-a[0].w);const a=q[0],b=q.find(e=>Math.abs(e[1]*a[1]+e[2]*a[2])<.6);if(!b||hash(a[3]*31,a[4]*17)>.7)continue;O.push({x:a[3],z:a[4],tx:a[1],tz:a[2],la:a[0].w/2-.0004,lo:b[0].w/2+.0003})}return O}
  return{PI,uM,ville,surface,decider,pieces,remplir,trottoirs,metro,poteaux,fils,signe,damiers,LOTS,etat:()=>Object.fromEntries(Object.entries(LOTS).map(([k,m])=>[k,m.count]))};
}
