// La Réunion vue de près : autour du marcheur, les vraies données de l'IGN, carré par carré (pres/, fabriqués par outils/carte-reunion/pres.py).
// Relevé : la photo aérienne, la place et la hauteur des arbres, les champs de canne, l'emprise, la hauteur et la couleur du toit des maisons.
// Imaginé : l'espèce des arbres, les façades, la forme des toits et le grain du sol. 1 unité = 1 km.
const NI=17,NJ=16,N=1024;
const hasard=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)};
const doux=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
// Options pour un autre jeu (Papang) : exclu(x,z) là où le jeu a déjà mieux, trous (rectangles [x0,z0,x1,z1], 40 au plus) où le sol s'efface,
// routes (et leurs largeurs) à laisser libres, herbe: true pour semer aussi l'herbe.
export async function creerPres({T,sc,sol,WK,HK,reserve,matieres,base='pres/',exclu=()=>false,trous=[],routes=null,largeurs=[],herbe=false,photos=null,souffle=null,cretes=false,sombre={value:0}}){
  const rangs=(await(await fetch(base+'index.json')).json()).carres,liste=new Set(Object.keys(rangs)),SX=WK/NI,SZ=HK/NJ;
  const carres=new Map(),G=new T.Group();G.visible=false;sc.add(G);
  // les carrés sont rangés par blocs de quatre ; on garde les derniers lus
  const blocs=new Map();function bloc(n){let b=blocs.get(n);if(!b){b=fetch(base+n+'.wav').then(r=>{if(!r.ok)throw new Error(r.status+' '+n);return r.arrayBuffer()});b.catch(()=>blocs.delete(n));blocs.set(n,b);if(blocs.size>5)blocs.delete(blocs.keys().next().value)}return b}
  const image=async(b,brut)=>{try{return await createImageBitmap(b,brut?{colorSpaceConversion:'none',premultiplyAlpha:'none'}:{})}catch(e){return createImageBitmap(b)}};
  const pixels=(im)=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,im.width,im.height).data};
  // les données d'un carré, un octet par point : classes, cimes et leur place, bâtiments. « KwP2 » (outils/carte-reunion/serrer_pres.py) les range sans perte dans un quart de moins ; un PNG gris se lit encore.
  const gris=async(b,type)=>{const im=await image(new Blob([b],{type}),true),p=pixels(im),o=new Uint8Array(im.width*im.height);for(let k=0;k<o.length;k++)o[k]=p[k*4];im.close&&im.close();return o};
  async function deplier(b){
    if(b[0]!==75||b[1]!==119||b[2]!==80||b[3]!==50)return gris(b,'image/png');
    const v=new DataView(b.buffer,b.byteOffset,20),S=[];let q=20;for(let i=0;i<4;i++){const n=v.getUint32(4+i*4,true);S.push(b.subarray(q,q+n));q+=n}
    const[C,H,B]=await Promise.all([gris(S[0],'image/webp'),gris(S[1],'image/webp'),gris(S[3],'image/webp')]),W=new DataView(B.buffer),nb=W.getUint32(0,true),nc=W.getUint32(4,true),PL=[0,2,32,34],pk=S[2];
    const o=new Uint8Array(1536*1024+4+nb*5+nc*4);o.set(C);for(let k=0,z=0,w=1048576;k<262144;k++){const h=H[k];if(h){o[w]=h;o[w+512]=PL[pk[z>>2]>>(z&3)*2&3];z++}if(++w%1024===512)w+=512}
    const E=8,X=E+5*nb,Y=X+2*nc,ec=(Q,i)=>{const e=B[Q+i]|B[Q+nc+i]<<8;return e>>>1^-(e&1)};let w=1572864,i=0,px=0,py=0;new DataView(o.buffer).setUint32(w,nb,true);w+=4;
    for(let b=0;b<nb;b++){const n=B[E+b];for(let c=0;c<5;c++)o[w++]=B[E+c*nb+b];for(let k=0,x=px,y=py;k<n;k++,i++){x=x+ec(X,i)&65535;y=y+ec(Y,i)&65535;if(!k){px=x;py=y}o[w++]=x;o[w++]=x>>8;o[w++]=y;o[w++]=y>>8}}
    return o}
  async function lire(i,j){const[nb_,d,l1,l2]=rangs[i+'_'+j],buf=await bloc(nb_),[o,ph]=await Promise.all([deplier(new Uint8Array(buf,d,l1)),image(new Blob([new Uint8Array(buf,d+l1,l2)],{type:'image/webp'}))]);
    const C={i,j,x0:(i/NI-.5)*WK,z0:(j/NJ-.5)*HK,o,ph,bat:[],grille:new Map()};
    let q=(N+512)*N;const nb=o[q]|o[q+1]<<8|o[q+2]<<16|o[q+3]<<24;q+=4;
    for(let b=0;b<nb;b++){const n=o[q],h=o[q+1]/4,coul=[o[q+2],o[q+3],o[q+4]];q+=5;const P=new Float64Array(n*2);let mx=0,mz=0,a=1e9,c=-1e9,d=1e9,e=-1e9;
      for(let k=0;k<n;k++){const x=C.x0+(o[q]|o[q+1]<<8)/65535*SX,z=C.z0+(o[q+2]|o[q+3]<<8)/65535*SZ;q+=4;P[k*2]=x;P[k*2+1]=z;mx+=x/n;mz+=z/n;a=Math.min(a,x);c=Math.max(c,x);d=Math.min(d,z);e=Math.max(e,z)}
      const B={P,n,h,coul,mx,mz,boite:[a,d,c,e]};C.bat.push(B);for(let u=Math.floor(a/.05);u<=Math.floor(c/.05);u++)for(let v=Math.floor(d/.05);v<=Math.floor(e/.05);v++){const k=u+','+v;(C.grille.get(k)||C.grille.set(k,[]).get(k)).push(B)}}
    return C}
  const nom=(x,z)=>{const i=Math.floor((x/WK+.5)*NI),j=Math.floor((z/HK+.5)*NJ);return[i,j,i+'_'+j]};
  const carre=(x,z)=>{const c=carres.get(nom(x,z)[2]);return c&&c.pret?c:null};
  // charge les carrés à moins de r de (x, z) ; vrai quand tous ceux qui existent sont là
  function charger(x,z,r=.5){let tout=true;for(const[dx,dz]of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]]){const[i,j,k]=nom(x+dx,z+dz);if(!liste.has(k))continue;let c=carres.get(k);
      if(!c){carres.set(k,c={pret:false,t:0});lire(i,j).then(C=>{Object.assign(c,C,{pret:true});change=true}).catch(e=>{console.warn('carré',k,e);carres.delete(k)})}
      c.t=performance.now();if(!c.pret)tout=false}
    if(carres.size>6){const L=[...carres].filter(e=>e[1].pret).sort((a,b)=>a[1].t-b[1].t);for(let k=0;k<L.length-4;k++)carres.delete(L[k][0])}
    return tout}
  const volcan=(x,z)=>x/WK>.17&&z/HK>.08;
  const classe=(x,z)=>{const c=carre(x,z);if(!c)return-1;const v=c.o[Math.min(N-1,(z-c.z0)/SZ*N|0)*N+Math.min(N-1,(x-c.x0)/SX*N|0)];if(volcan(x,z)&&sol(x,z)>1.9&&v<3)return 9; // au sommet du volcan, c'est de la roche et des scories, même quand la photo tire sur le vert
    return v===9&&!volcan(x,z)?3:v}; // hors du massif du volcan, le très sombre est de l'ombre sous les arbres
  const dansPoly=(B,x,z)=>{let r=false;const P=B.P;for(let i=0,j=B.n-1;i<B.n;j=i++){const xi=P[i*2],zi=P[i*2+1],xj=P[j*2],zj=P[j*2+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)r=!r}return r};
  const maison=(x,z,marge=0)=>{const c=carre(x,z);if(!c)return false;const L=c.grille.get(Math.floor(x/.05)+','+Math.floor(z/.05));if(!L)return false;
    for(const B of L){if(exclu(B.mx,B.mz))continue;const b=B.boite;if(x<b[0]-marge||x>b[2]+marge||z<b[1]-marge||z>b[3]+marge)continue;if(dansPoly(B,x,z)||(marge&&(dansPoly(B,x+marge,z)||dansPoly(B,x-marge,z)||dansPoly(B,x,z+marge)||dansPoly(B,x,z-marge))))return B}return false};

  // les chaussées rangées par carrés de 200 m : ni herbe, ni arbre, ni canne dessus
  let VOIES=null;function surVoie(x,z){if(!routes)return false;if(!VOIES){VOIES=new Map();for(let ci=0;ci<routes.length;ci++)for(const w of routes[ci])for(let i=0;i+3<w.length;i+=2){const s=[(w[i]-.5)*WK,(w[i+1]-.5)*HK,(w[i+2]-.5)*WK,(w[i+3]-.5)*HK,largeurs[ci][0]/2+.0009];
      for(let a=Math.floor(Math.min(s[0],s[2])/.05);a<=Math.floor(Math.max(s[0],s[2])/.05);a++)for(let b=Math.floor(Math.min(s[1],s[3])/.05);b<=Math.floor(Math.max(s[1],s[3])/.05);b++){const k=a+','+b;(VOIES.get(k)||VOIES.set(k,[]).get(k)).push(s)}}}
    const i=Math.floor(x/.05),j=Math.floor(z/.05);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const[ax,az,bx,bz,l]of VOIES.get((i+a)+','+(j+b))||[]){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-ax-dx*t,z-az-dz*t)<l)return true}return false}
  // ---------- le sol : la photo aérienne, puis le grain des matières de l'île selon ce qu'il y a là
  const NOMS=['herbe','terre-rouge','gratons','litiere','beton'],tex=[],moy=[];
  // photos : (nom) -> canevas de 256 points d'un sol photographié (KwFX Sols, labo « Voirie péi ») ; sans lui, les matières dessinées de KwFX Textures
  const PHOTO={herbe:'gazon','terre-rouge':'terre-rouge',gratons:'gratons',litiere:'litiere',beton:'beton'};
  for(const n of NOMS){const cv=(photos&&photos(PHOTO[n]))||matieres.versCanvas(matieres.generer(n,{taille:256}));const g=cv.getContext('2d');const d=g.getImageData(0,0,256,256).data;let r=0,v=0,b=0;for(let k=0;k<d.length;k+=4){r+=d[k];v+=d[k+1];b+=d[k+2]}moy.push((r*.3+v*.59+b*.11)/65536/255);const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;tex.push(t)}
  const lum={value:1},NR=Math.max(6,Math.min(40,trous.length)),ici={value:new T.Vector2()},rects={value:Array.from({length:NR},(_,i)=>new T.Vector4(...(trous[i]||[1e9,1e9,1e9,1e9])))};
  //           herbe, terre, roche, litière (le reste : béton)
  const POIDS={0:[0,1,0,0],1:[1,0,0,0],2:[.6,0,0,.4],3:[.25,0,0,.75],4:[0,.55,0,.45],5:[.3,.7,0,0],6:[0,0,0,0],7:[0,0,0,0],8:[0,1,0,0],9:[0,0,1,0],10:[0,.4,0,.6]};
  /* en montagne, une arête du relief passe entre deux points de la nappe et perce la photo : on relève les deux points de ce qui dépasse (29 déc. 2026, aéronefs) */
  function enjamber(p,n,X,Z,e,haut){const Y=new Float32Array(p.count),A=new Float32Array(p.count);for(let k=0;k<p.count;k++)Y[k]=p.getY(k);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=X+p.getX(k),z=Z+p.getZ(k);for(const[a,b]of[[1,0],[0,1],[1,1],[-1,1]]){if(i+a>=n||i+a<0||j+b>=n)continue;const q=k+a+b*n;for(const f of[.25,.5,.75]){const d=sol(x+a*e*f,z+b*e*f)+haut*.00001-(Y[k]*(1-f)+Y[q]*f);if(d>A[k])A[k]=d;if(d>A[q])A[q]=d}}}for(let k=0;k<p.count;k++)p.setY(k,Y[k]+A[k])}
  function nappe(taille,pas,res,grain,haut){const n=Math.round(taille/pas)+1,g=new T.PlaneGeometry(taille/1000,taille/1000,n-1,n-1);g.rotateX(-Math.PI/2);
    const cv=document.createElement('canvas');cv.width=cv.height=res;const cx=cv.getContext('2d'),tO=new T.CanvasTexture(cv);tO.anisotropy=8;
    const P=new Uint8Array(128*128*4),tP=new T.DataTexture(P,128,128);tP.magFilter=tP.minFilter=T.LinearFilter;tP.flipY=false;
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      uniforms:{ici,rects,trou:{value:grain?0:105},tO:{value:tO},tP:{value:tP},tH:{value:tex[0]},tT:{value:tex[1]},tR:{value:tex[2]},tL:{value:tex[3]},tB:{value:tex[4]},sombre,moy:{value:moy},lum,demi:{value:taille/2000},grain:{value:grain},o:{value:new T.Vector2()}},
      vertexShader:'uniform vec2 o,ici;uniform float demi;varying vec2 vQ,vM,vW;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vQ=position.xz/(2.*demi)+.5;vM=(w.xz-o)*1000.;vW=w.xz;vD=distance(w.xz,ici)*1000.;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`uniform sampler2D tO,tP,tH,tT,tR,tL,tB;uniform float sombre,moy[5],lum,grain,trou;uniform vec4 rects[${NR}];varying vec2 vQ,vM,vW;varying float vD;
        float l(vec3 c){return dot(c,vec3(.3,.59,.11));}
        vec3 mat5(vec4 w,float reste,vec2 q){return texture2D(tH,q).rgb/moy[0]*w.r+texture2D(tT,q).rgb/moy[1]*w.g+texture2D(tR,q).rgb/moy[2]*w.b+texture2D(tL,q).rgb/moy[3]*w.a+texture2D(tB,q).rgb/moy[4]*reste;}
        void main(){for(int i=0;i<${NR};i++){vec4 r=rects[i];if(vW.x>r.x&&vW.y>r.y&&vW.x<r.z&&vW.y<r.w)discard;}vec2 q=vec2(vQ.x,1.-vQ.y);vec3 c=texture2D(tO,q).rgb;vec4 w=texture2D(tP,vQ);float reste=max(0.,1.-w.r-w.g-w.b-w.a);
          // les ombres de la photo aérienne sont bleues et bouchées : on les relève
          float ombre=1.-smoothstep(.12,.45,l(c));c.b=mix(c.b,min(c.b,c.g*.85),ombre);c=mix(c,pow(c,vec3(.62))*.95,ombre);
          // photo prise à l'ombre d'un rempart (option sombre, 0 sinon) : un vert de sous-bois à la place du noir
          c=mix(c,mix(vec3(.33,.37,.19),vec3(.43,.41,.35),w.b)*(.75+l(c)),sombre*(1.-smoothstep(.18,.55,l(c))));
          if(grain>0.){vec3 m1=mat5(w,reste,vM/2.3),m2=mat5(w,reste,vM.yx/11.7+.37),m3=mat5(w,reste,vM/.62);float d=length(vQ-.5)*2.;
            float detail=mix(1.,l(m1),.75)*mix(1.,l(m2),.45)*mix(1.,l(m3),.35*(1.-smoothstep(.0,.3,d)));
            float bosse=clamp((l(mat5(w,reste,vM/2.3+vec2(.012,.008)))-l(m1))*.55,-.22,.22);
            vec3 teinte=m1/max(.05,l(m1));c=mix(c,l(c)*teinte,grain*(.42*(w.r+w.a)+.14*(w.g+w.b)));
            // sous les arbres la photo montre les cimes, pas le sol : on y met la litière
            c=mix(c,l(m1)*.22*vec3(.95,.9,.62),.75*grain*(1.-.82*sombre)*smoothstep(.45,.75,w.a))*mix(1.,detail*(1.-bosse),grain);}
          float a=1.-smoothstep(.72,1.,max(abs(vQ.x-.5),abs(vQ.y-.5))*2.);if(trou>0.)a*=smoothstep(trou-25.,trou,vD)*(1.-sombre); // le sol moyen s'efface sous le sol proche, sinon il passe par-dessus le marcheur
          gl_FragColor=vec4(c*lum,a);}`});
    g.attributes.position.garde=true; // ce sol est remodelé à chaque pas : la mémoire de Papang (memoire.js) ne doit pas effacer ses points
    const me=new T.Mesh(g,m);me.renderOrder=haut;me.frustumCulled=false;G.add(me);
    let cx0=1e9,cz0=1e9;
    return{taille,poser(x,z,force){const t=taille/1000,sn=pas*4/1000,X=Math.round(x/sn)*sn,Z=Math.round(z/sn)*sn;if(!force&&X===cx0&&Z===cz0)return;cx0=X;cz0=Z;
        const p=g.attributes.position;me.position.set(X,0,Z);for(let k=0;k<p.count;k++)p.setY(k,sol(X+p.getX(k),Z+p.getZ(k))+haut*.00001);if(cretes)enjamber(p,n,X,Z,pas/1000,haut);p.needsUpdate=true;
        const x0=X-t/2,z0=Z-t/2;cx.clearRect(0,0,res,res);for(const C of carres.values()){if(!C.pret)continue;const k=C.ph.width;cx.drawImage(C.ph,(C.x0-x0)/t*res,(C.z0-z0)/t*res,SX/t*res*(1+1/k),SZ/t*res*(1+1/k))}tO.needsUpdate=true;
        for(let v=0;v<128;v++)for(let u=0;u<128;u++){const c=classe(x0+(u+.5)/128*t,z0+(v+.5)/128*t),w=POIDS[c]||[0,0,0,0],q=(v*128+u)*4;P[q]=w[0]*255;P[q+1]=w[1]*255;P[q+2]=w[2]*255;P[q+3]=w[3]*255}tP.needsUpdate=true;
        m.uniforms.o.value.set(Math.floor(X/.0713)*.0713,Math.floor(Z/.0713)*.0713)}}}
  const loin=nappe(1500,15,512,0,1),pres=nappe(240,2.5,256,1,2);
  // la couleur de la photo à un endroit (pour l'herbe)
  let echant=null;
  function couleur(x,z){const c=carre(x,z);if(!c)return null;if(!c.pix){c.pix=pixels(c.ph);c.l=c.ph.width}const u=Math.min(c.l-1,(x-c.x0)/SX*c.l|0),v=Math.min(c.l-1,(z-c.z0)/SZ*c.l|0),k=(v*c.l+u)*4;return[c.pix[k]/255,c.pix[k+1]/255,c.pix[k+2]/255]}

  // ---------- les maisons : emprise, hauteur et couleur du toit relevées ; façades et pente imaginées
  const MURS=['#f2ede0','#efe2bf','#e9cfa4','#dfe6e8','#c9dde3','#efd3c4','#e6e2d8','#f4f4f0','#d9e3c8','#f1e0a0'].map(c=>new T.Color(c));
  const mM=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mM.onBeforeCompile=s=>{s.vertexShader='attribute vec3 aF;varying vec3 vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=aF;');
    s.fragmentShader='varying vec3 vF;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(vF.z>.5&&vF.z<1.5){float L=vF.x,y=vF.y;float et=floor(y/2.9),fy=y-et*2.9,co=floor(L/2.6),fx=fract(L/2.6)*2.6;float r=fract(sin(co*12.9+et*78.2)*43758.5);
        float porte=step(et,.5)*step(r,.18);float y0=mix(.95,.02,porte);float verre=step(.5,fx)*step(fx,mix(1.75,1.5,porte))*step(y0,fy)*step(fy,2.15);
        verre*=step(0.,y);porte*=step(0.,y);float cadre=step(0.,y)*step(.4,fx)*step(fx,mix(1.85,1.6,porte))*step(y0-.1,fy)*step(fy,2.25)*(1.-verre);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),cadre);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.035,.055,.075),vec3(.13,.07,.03),porte)*(1.+.35*step(1.12,fx)*(1.-porte)),verre);
        diffuseColor.rgb*=.72+.28*smoothstep(0.,.7,y);}
      else if(vF.z>1.5){float o=abs(fract(vF.x/.22)-.5)*2.;diffuseColor.rgb*=.84+.24*o;}`)};
  let geo=null,meB=new T.Mesh(new T.BufferGeometry(),mM);meB.frustumCulled=false;G.add(meB);let nMaisons=0;
  function maisons(x,z){const P=[],C=[],F=[],c=new T.Color();nMaisons=0;const R=.32;
    const tri=(a,b,d,co,fa,fb,fd)=>{for(const[p,f]of[[a,fa],[b,fb],[d,fd]]){P.push(p[0]-x,p[1],p[2]-z);C.push(co.r,co.g,co.b);F.push(f[0],f[1],f[2])}};
    for(const K of carres.values()){if(!K.pret)continue;for(const B of K.bat){if(Math.abs(B.mx-x)>R||Math.abs(B.mz-z)>R||Math.hypot(B.mx-x,B.mz-z)>R||exclu(B.mx,B.mz))continue;nMaisons++;
      const n=B.n,Q=B.P,h=B.h/1000;let bas=1e9,haut=-1e9;for(let i=0;i<n;i++){const y=sol(Q[i*2],Q[i*2+1]);bas=Math.min(bas,y);haut=Math.max(haut,y)}
      const petit=Math.min(B.boite[2]-B.boite[0],B.boite[3]-B.boite[1]),toit=n<=8?Math.min(.0018,petit*.24):0,mur=Math.max(.0022,h-toit*.6),ym=haut+mur,se=Math.floor(hasard(Math.round(B.mx*1e4),Math.round(B.mz*1e4),2)*MURS.length);
      const cm=MURS[se],ct=c.setRGB(B.coul[0]/255,B.coul[1]/255,B.coul[2]/255,T.SRGBColorSpace).clone();let L=0;
      for(let i=0;i<n;i++){const j=(i+1)%n,a=[Q[i*2],bas-.0005,Q[i*2+1]],b=[Q[j*2],bas-.0005,Q[j*2+1]],l=Math.hypot(b[0]-a[0],b[2]-a[2])*1000,a2=[a[0],ym,a[2]],b2=[b[0],ym,b[2]],v0=-(haut-bas+.0005)*1000,v1=mur*1000;
        tri(a,b,b2,cm,[L,v0,1],[L+l,v0,1],[L+l,v1,1]);tri(a,b2,a2,cm,[L,v0,1],[L+l,v1,1],[L,v1,1]);
        const s=[B.mx,ym+toit,B.mz];tri(a2,b2,s,ct,[L,0,2],[L+l,0,2],[L+l/2,3,2]);L+=l}}}
    geo&&geo.dispose();geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setAttribute('aF',new T.Float32BufferAttribute(F,3));geo.computeVertexNormals();meB.geometry=geo;meB.position.set(x,0,z)}

  // ---------- les arbres et la canne, à leur place
  const TYPES={bas:['filao','cocotier','filao','badamier','cocotier'],pentes:['manguier','letchi','tan-rouge','badamier','manguier','tan-rouge'],moyen:['tan-rouge','petit-mahot','fanjan','tamarin-des-hauts','tan-rouge'],haut:['tamarin-des-hauts','fanjan','tamarin-des-hauts','petit-mahot'],sommet:['branle-vert']};
  /* le souffle d'un rotor couche l'herbe et secoue les branches (29 déc. 2026, aéronefs) : souffle = { ou: { value: Vector4(x, z, portée en km, force) }, t: { value: s } } ; sans cette option, rien ne change */
  const VENT='uniform vec4 kwSou;uniform float kwSt;vec3 kwPousse(vec3 b,float h){vec2 d=b.xz-kwSou.xy;float l=length(d);float f=kwSou.w*(1.-smoothstep(kwSou.z*.15,kwSou.z,l));float o=.6+.4*sin(kwSt*13.+b.x*9100.+b.z*7300.)+.25*sin(kwSt*23.+b.z*15100.);return vec3(d.x,0.,d.y)/max(l,1e-6)*f*o*h;}\n';
  function remuer(f){const m=f.matiere;m.uniforms.kwSou=souffle.ou;m.uniforms.kwSt=souffle.t;m.vertexShader=VENT+m.vertexShader.replace('vU = vec2(','w += kwPousse(b, position.y * position.y * c * .22); vU = vec2(');m.needsUpdate=true}
  let foret=null,cannes=null,troncs=new Map(),nArbres=0,nCannes=0;
  reserve&&Promise.all([reserve.foret(11000),reserve.foret(6000)]).then(([a,b])=>{foret=a;cannes=b;if(souffle)[a,b].forEach(remuer);G.add(a.objet,b.objet);change=true}).catch(e=>console.warn(e));
  const connu=(n)=>foret.noms.includes(n),taillePlante=n=>window.KwReserveCatalogue.loin.plantes[n].haut;
  function arbres(x,z){const P=[];troncs=new Map();const R=.42;
    for(const C of carres.values()){if(!C.pret)continue;const cx=SX/512,cz=SZ/512,a=Math.max(0,Math.floor((x-R-C.x0)/cx)),b=Math.min(511,Math.ceil((x+R-C.x0)/cx)),c=Math.max(0,Math.floor((z-R-C.z0)/cz)),d=Math.min(511,Math.ceil((z+R-C.z0)/cz));
      for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const h=C.o[(N+j)*N+i]/4;if(!h)continue;const pl=C.o[(N+j)*N+512+i],X=C.x0+(i+((pl>>4)+1)/4)*cx,Z=C.z0+(j+((pl&15)+1)/4)*cz,dist=Math.hypot(X-x,Z-z);if(dist>R||dist<.0065||exclu(X,Z)||surVoie(X,Z))continue;
        const y=sol(X,Z),alt=y*1000,u=hasard(C.i*512+i,C.j*512+j,4),t=alt<60?'bas':alt<650?'pentes':alt<1300?'moyen':alt<2000?'haut':'sommet';
        let n=TYPES[t][u*TYPES[t].length|0];if(!connu(n))n=foret.noms[0];const k=Math.max(.22,Math.min(1.7,h/taillePlante(n)));
        P.push([dist,[X-x,y,Z-z,n,k,u*6.28]]);if(h>4){const c2=Math.floor(X/.02)+','+Math.floor(Z/.02);(troncs.get(c2)||troncs.set(c2,[]).get(c2)).push([X,Z,h,k])}}}
    P.sort((a,b)=>a[0]-b[0]);nArbres=foret.poser(P.map(p=>p[1]),.001);foret.objet.position.set(x,0,z);
    // la canne : une touffe tous les 1,5 m dans les champs déclarés, à moins de 60 m
    const Q=[],pc=.0015,i0=Math.round(x/pc),j0=Math.round(z/pc),n=40;
    if(connu('canne-a-sucre'))for(let i=i0-n;i<=i0+n;i++)for(let j=j0-n;j<=j0+n;j++){const X=(i+(hasard(i,j,21)-.5)*.5)*pc,Z=(j+(hasard(i,j,22)-.5)*.4)*pc,d=Math.hypot(X-x,Z-z);if(d>n*pc||classe(X,Z)!==4||d<.0022||maison(X,Z)||exclu(X,Z)||surVoie(X,Z))continue;
      Q.push([d,[X-x,sol(X,Z),Z-z,'canne-a-sucre',(2+.8*hasard(i,j,23))/taillePlante('canne-a-sucre'),hasard(i,j,24)*6.28]])}
    Q.sort((a,b)=>a[0]-b[0]);nCannes=cannes.poser(Q.map(p=>p[1]),.001);cannes.objet.position.set(x,0,z)}
  // ---------- l'herbe sous les pieds (pour les jeux qui n'en sèment pas eux-mêmes)
  let touffes=null,hx=1e9,hz=1e9;
  if(herbe){const P=[],C=[],N_=[],al=k=>{const v=Math.sin(k*91.7+3.1)*43758.5453;return v-Math.floor(v)};
    for(let b=0;b<11;b++){const a=al(b)*6.28,r=al(b+20)*.16,h=.16+.24*al(b+40),l=.014,bx=Math.cos(a)*r,bz=Math.sin(a)*r,px=Math.cos(a+1.57)*l,pz=Math.sin(a+1.57)*l,cx=Math.cos(a)*h*.35,cz=Math.sin(a)*h*.35;
      P.push(bx-px,0,bz-pz,bx+px,0,bz+pz,bx+cx*.35+px*.7,h*.6,bz+cz*.35+pz*.7,bx-px,0,bz-pz,bx+cx*.35+px*.7,h*.6,bz+cz*.35+pz*.7,bx+cx*.35-px*.7,h*.6,bz+cz*.35-pz*.7,bx+cx*.35-px*.7,h*.6,bz+cz*.35-pz*.7,bx+cx*.35+px*.7,h*.6,bz+cz*.35+pz*.7,bx+cx,h,bz+cz);
      for(const v of[.45,.45,.85,.45,.85,.85,.85,.85,1.15])C.push(v,v,v)}
    for(let i=0;i<P.length/3;i++)N_.push(0,1,0);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('normal',new T.Float32BufferAttribute(N_,3));
    touffes=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),6561);if(souffle)touffes.material.onBeforeCompile=s=>{s.uniforms.kwSou=souffle.ou;s.uniforms.kwSt=souffle.t;s.vertexShader=VENT+s.vertexShader.replace('#include <project_vertex>','vec4 kwM=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 kwP=kwPousse(kwM.xyz,transformed.y*transformed.y*.0022);vec4 mvPosition=viewMatrix*(modelMatrix*instanceMatrix*vec4(transformed,1.)+vec4(kwP.x,-length(kwP)*.45,kwP.z,0.));gl_Position=projectionMatrix*mvPosition;')};touffes.frustumCulled=false;touffes.count=0;G.add(touffes)}
  const mt=new T.Matrix4(),qt=new T.Quaternion(),axe=new T.Vector3(0,1,0),vp=new T.Vector3(),vs=new T.Vector3(),tc=new T.Color();
  function semer(x,z){let n=0;const pm=.00055,i0=Math.round(x/pm),j0=Math.round(z/pm),R=40;
    for(let i=i0-R;i<=i0+R;i++)for(let j=j0-R;j<=j0+R;j++){const X=(i+hasard(i,j,11)-.5)*pm,Z=(j+hasard(i,j,12)-.5)*pm,d=Math.hypot(i-i0,j-j0)/R;if(d>1||hasard(i,j,13)<d*.55)continue;const c=classe(X,Z);if(c!==1&&c!==2&&!((c===3||c===0)&&hasard(i,j,17)<.3))continue;
      const ph=couleur(X,Z),h=sol(X,Z);if(!ph||ph[1]<ph[0]*.96||h<.0025||maison(X,Z)||exclu(X,Z)||surVoie(X,Z))continue;const k=(.55+.75*hasard(i,j,14))*(1-.55*d*d)*.001,t=hasard(i,j,16);
      qt.setFromAxisAngle(axe,hasard(i,j,15)*6.28);mt.compose(vp.set(X-x,h,Z-z),qt,vs.set(k,k,k));touffes.setMatrixAt(n,mt);touffes.setColorAt(n,tc.setRGB(Math.min(.5,ph[0]*(.85+.3*t)),Math.min(.62,ph[1]*(1+.3*t)+.04),Math.min(.3,ph[2]*.75),T.SRGBColorSpace));n++}
    touffes.count=n;touffes.position.set(x,0,z);touffes.instanceMatrix.needsUpdate=true;if(touffes.instanceColor)touffes.instanceColor.needsUpdate=true}
  let change=true,ax=1e9,az=1e9,fx=1e9,fz=1e9;
  return{
    charger,classe,couleur,maison,
    pret:(x,z)=>!!carre(x,z),
    gene:(x,z)=>{if(maison(x,z,.0004))return true;const i=Math.floor(x/.02),j=Math.floor(z/.02);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of troncs.get((i+a)+','+(j+b))||[])if(Math.hypot(x-t[0],z-t[1])<.0007)return true;return false},
    /* le sommet (km) des arbres autour d'un point, pour ce qui vole bas (29 déc. 2026, aéronefs) ; 0 s'il n'y en a pas ou si le carré n'est pas lu */
    cime:(x,z,r=.0032)=>{let m=0;const i=Math.floor(x/.02),j=Math.floor(z/.02);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of troncs.get((i+a)+','+(j+b))||[])if(Math.hypot(x-t[0],z-t[1])<r)m=Math.max(m,sol(t[0],t[1])+t[2]*.00092);return m},
    rafraichir(){change=true},
    // à appeler à chaque image : ne refait que ce qui doit l'être. Rend vrai quand il vient de changer quelque chose
    maj(x,z,jour){G.visible=true;lum.value=jour;ici.value.set(x,z);if(foret){foret.matiere.uniforms.L.value.setScalar(jour);cannes.matiere.uniforms.L.value.setScalar(jour)}charger(x,z,.75);if(!carre(x,z))return false;let fait=false;
      const c=change;change=false;loin.poser(x,z,c);pres.poser(x,z,c);
      if(c||Math.hypot(x-ax,z-az)>.03){ax=x;az=z;maisons(x,z);fait=true}
      if(foret&&(c||Math.hypot(x-fx,z-fz)>.012)){fx=x;fz=z;arbres(x,z);fait=true}
      if(touffes&&(c||Math.hypot(x-hx,z-hz)>.004)){hx=x;hz=z;semer(x,z)}
      return fait},
    finir(){G.visible=false;ax=fx=hx=1e9},
    deplier,etat:()=>({carres:[...carres].filter(e=>e[1].pret).map(e=>e[0]),maisons:nMaisons,arbres:nArbres,cannes:nCannes,ici:null})};
}
