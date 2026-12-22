// Bassins de La Réunion (8 déc. 2026) : vasques d'eau turquoise animée (reflets sur le fond, écume au bord) entourées de rochers de basalte.
// Les positions viennent de KwFX_HYDRO.BASSINS (lieux réels) ; ici, seulement le dessin. ?bassins=0 pour revenir à l'ancienne vasque plate.
import * as T from './lib/kwworld-marcheur/three-kw.js';

// Hauteur de chute (m) de chaque bassin qui reçoit une cascade ; les bassins de mer n'en ont pas.
const CHUTES={malheur:25,aigrettes:15,cormoran:20,'bleu-eperon':9,'la-paix':22,'la-mer':12,boeuf:10,nicole:14,grondin:9,pilon:13,cadet:16,'marie-louise':16,orage:26,maniquet:36,salazes:20,'bleu-cilaos':16,'bleu-sainte-anne':7,'grand-etang':32};
const rnd2=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const EXAG=1.35*1.5/1000;   // 1 m de chute = 3 mm de jeu : bien visible du ciel

export function creerBassins({scene,solKm,lieux,small,naturel}){
  const VS='varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const FS=['precision mediump float;varying vec2 vP;uniform float uT,uNuit,uPh,uSel;uniform vec3 uImp;',
   'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
   'void main(){float r=length(vP),a=atan(vP.y,vP.x);',
   ' float R=.80+.06*sin(a*3.+uPh)+.04*sin(a*5.-uPh*1.7)+.025*sin(a*9.+uPh*2.3);',
   ' float d=clamp(1.-r/R,0.,1.);',
   naturel?' vec3 bord=vec3(.40,.64,.55),prof=vec3(.025,.235,.215);':' vec3 bord=vec3(.42,.90,.84),prof=vec3(.01,.28,.42);',   // KwFX Paysages : vert d\'eau douce, plus de turquoise de lagon
   ' vec3 c=mix(bord,prof,smoothstep(.0,.62,d));',
   ' vec2 q=vP*7.;float k=sin(q.x+uT*1.1+sin(q.y*1.3+uT*.7))+sin(q.y*1.7-uT*.9+sin(q.x*1.1))+sin((q.x+q.y)*.9+uT*.6);',
   ' float cau=pow(max(0.,k*.33+.5),5.)*(.35+.65*smoothstep(.0,.5,d));',
   naturel?' c+=vec3(.42,.55,.44)*cau*.30;':' c+=vec3(.55,.95,.9)*cau*.55;',
   ' float vag=smoothstep(.04,.0,abs(r-R*.95-.01*sin(uT*1.4+a*6.)))*.4;',
   ' float mouss=smoothstep(.1,.0,d);',
   ' c=mix(c,vec3(.94,1.,.98),clamp(vag+mouss*.16,0.,1.));',
   ' float sp=step(.985,h(floor(vP*34.)+floor(uT*2.)))*smoothstep(.1,.4,d)*.8;c+=vec3(sp);',
   ' c*=1.-.62*uNuit;c=mix(c,c*vec3(1.25,1.2,.9),uSel);',
   ' float di=length(vP-uImp.xy),st=uImp.z;float imp=smoothstep(.34,.0,di)*st*(.65+.35*sin(di*46.-uT*7.+h(floor(vP*20.))*2.));',
   ' c+=vec3(.5,.7,.72)*(sin(di*34.-uT*5.)*.5+.5)*smoothstep(.85,.1,di)*st*.12;c=mix(c,vec3(.97,1.,1.),clamp(imp,0.,1.)*.92);',
   ' float al=smoothstep(R,R-.05,r)*.94;if(al<.01)discard;gl_FragColor=vec4(c,al);}'].join('\n');
  const mats=[],groupe=new T.Group();groupe.name='bassins';scene.add(groupe);
  const sorties=[];
  const rochers=[];
  lieux.forEach((b,bi)=>{
    const r=b.r,N=small?10:16,ys=[solKm(b.x,b.z)];
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2;ys.push(solKm(b.x+Math.cos(a)*r*.8,b.z+Math.sin(a)*r*.8));}
    ys.sort((p,q)=>p-q);let y=b.y!==undefined?b.y:Math.max(0,ys[Math.floor(ys.length*.5)])+.0007;
    // Eau jamais perchée (12 déc. 2026) : dans une gorge l'eau suivait la médiane du sol autour et flottait de 4 à 17 m au-dessus du bord le plus bas. Elle se cale sur le point le plus bas des anneaux de 0,8, 1,5 et 2 rayons (jamais sous le niveau de la mer). ?eau=ancien pour l'ancien calcul.
    if(b.riv&&!b.cuvette&&!/[?&]eau=ancien\b/.test(location.search)){let lo=1e9;for(const f of [.8,1.5,2])for(let k=0;k<16;k++){const a=k/16*Math.PI*2;lo=Math.min(lo,solKm(b.x+Math.cos(a)*r*f,b.z+Math.sin(a)*r*f));}lo=Math.min(lo,ys[0]);y=Math.min(y,Math.max(0,lo)+.0004);b.y=y;}
    const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,uniforms:{uT:{value:0},uNuit:{value:0},uPh:{value:bi*1.7},uSel:{value:0},uImp:{value:new T.Vector3(9,9,0)}},polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
    const g=new T.CircleGeometry(1,40),me=new T.Mesh(g,m);me.rotation.x=-Math.PI/2;me.position.set(b.x,y,b.z);me.renderOrder=3;me.name='bassin-'+b.id;
    me.scale.setScalar(r/.8);   // le bord de l'eau est à 0,8 du disque : il tombe pile au rayon de la vasque
    groupe.add(me);mats.push(m);sorties.push({id:b.id,x:b.x,z:b.z,y,r});
    // rochers de basalte sur le bord (graine fixe : toujours les mêmes)
    let s=(bi+1)*2654435761>>>0;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
    for(let k=0;k<N;k++){if(b.riv)break;   // dans une gorge, les parois sont déjà la roche : pas d'anneau de rochers posé au niveau du sol, au-dessus de l'eau
      const a=k/N*Math.PI*2+rnd()*.35,rr=r*(.98+rnd()*.28),x=b.x+Math.cos(a)*rr,z=b.z+Math.sin(a)*rr,gy=b.surf?b.surf(x,z):solKm(x,z);
      if(gy<=0&&y<=.001&&rnd()<.5)continue;const sz=r*(.07+rnd()*.1);rochers.push([x,Math.max(gy,y-.0006)+sz*.25,z,sz,rnd()*6.28,.7+rnd()*.5,.78+rnd()*.5]);}
  });

  // ---------- chutes : paroi de basalte + rideau d'eau + embruns, au-dessus de chaque bassin concerné ----------
  const FV='varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const FF=['precision mediump float;varying vec2 vU;uniform float uT,uNuit,uPh;',
   'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
   'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
   'void main(){float x=vU.x,y=vU.y;float e=smoothstep(0.,.14,x)*smoothstep(1.,.86,x);',
   ' float s1=step(.55,h(vec2(floor(x*26.),floor(y*7.+uT*3.1+uPh))));float s2=step(.45,h(vec2(floor(x*47.)+9.,floor(y*11.+uT*4.3+uPh*2.))));',
   ' float fil=clamp(s1*.8+s2*.55+.25,0.,1.);float bas=smoothstep(.45,1.,1.-y);',
   naturel?' float X=x*4.+(vn(vec2(x*2.5+uPh,y*1.3))-.5)*1.3,f2=smoothstep(.36,.66,vn(vec2(X*1.1+uPh,y*.9))*.5+vn(vec2(X*2.8,y*2.+uT*.5))*.3+vn(vec2(X*7.,y*5.+uT*2.))*.2),f3=vn(vec2(X*5.,y*7.+uT*3.))*.5+vn(vec2(X*13.,y*15.+uT*6.))*.5;fil=clamp(f2*(.45+.55*f3)*1.25,0.,1.);':'',
   ' vec3 c=mix(vec3(.5,.78,.9),vec3(.95,1.,1.),fil*.8+bas*.15);c*=1.-.55*uNuit;',
   ' float al=e*(.28+.5*fil)*(.8+.2*smoothstep(0.,.1,y));if(al<.02)discard;gl_FragColor=vec4(c,al);}'].join('\n');
  const brumeC=document.createElement('canvas');brumeC.width=brumeC.height=64;{const c=brumeC.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.4)');g.addColorStop(.5,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);}
  const brumeTex=new T.CanvasTexture(brumeC);
  const chutes=[];
  if(!/[?&]chutes=0\b/.test(location.search))lieux.forEach((b,bi)=>{
    const hM=b.chuteM||CHUTES[b.id];if(!hM)return;const so=sorties[bi];if(!so)return;const r=b.r,H=Math.min(hM*EXAG,r*2.1),y0=so.y;
    // le côté d'où l'eau tombe : le plus haut terrain autour du bassin
    let best=-1e9,ang=0;for(let k=0;k<16;k++){const a=k/16*Math.PI*2,g=solKm(b.x+Math.cos(a)*r*1.8,b.z+Math.sin(a)*r*1.8);if(g>best){best=g;ang=a;}}
    let ux=Math.cos(ang),uz=Math.sin(ang);
    // Paroi dans l'axe de la rivière (12 déc. 2026) : pour un bassin dans le lit d'une rivière, la chute est du côté d'où l'eau arrive (amont), pas sur la berge la plus haute ; avant, la paroi était posée à côté du cours d'eau. ?paroi=ancien pour l'ancien côté.
    if(b.amont&&!/[?&]paroi=ancien\b/.test(location.search)){ux=b.amont[0];uz=b.amont[1];}
    so.dir=b.dir=[ux,uz];const w=r*(.55+Math.min(.3,hM/90));
    // paroi de basalte (face tournée vers le bassin), moussue en haut
    const prof=r*.7,bx=new T.BoxGeometry(r*2.7,H+.008,prof,18,14,3),pos=bx.attributes.position,col=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){const X=pos.getX(i),Y=pos.getY(i),Z=pos.getZ(i);
      const face=Z<-prof*.4?1:0,nz=Math.sin(X*41.+Y*27.)*Math.cos(Y*33.-X*19.)*(face?r*.07:r*.03)+Math.sin(X*13.+Y*9.)*(face?r*.05:0);
      pos.setZ(i,Z+nz);const t=(Y+(H+.008)/2)/(H+.008),mous=Math.max(0,(t-.86)/.14),hum=1-t;
      const strie=(Math.sin(X*70.+Math.sin(Y*9.)*3.)+1)/2,v=.2+.16*strie+.05*Math.sin(Y*40.);if(naturel){   // KwFX Paysages (22 déc. 2026) : plus de mur rectangulaire brun ; un ressaut de basalte gris, arrondi sur les côtés, tapissé de mousse loin de l'eau
        const u=Math.min(1,Math.abs(X)/(r*1.35)),bosse=.5+.5*Math.sin(X*31.+bi*2.3)*Math.sin(X*11.+1.7),ch=1-Math.pow(u,2.2)*(.62+.3*bosse),h2=H+.008;pos.setY(i,-h2/2+t*h2*ch+(t>.9?(bosse-.5)*r*.10:0));pos.setZ(i,Z+nz+Math.pow(u,2)*prof*.55);
        const mo=Math.max(0,Math.min(1,(u-.28)*1.9+(bosse-.5)*.7+(t>.88?.7:0))),g0=.10+.15*strie;col[i*3]=g0*.92*(1-mo)+.10*mo;col[i*3+1]=g0*(1-mo)+(.20+.08*strie)*mo;col[i*3+2]=g0*1.10*(1-mo)+.055*mo;}
      else{col[i*3]=(v*1.08)*(1-mous)+.2*mous;col[i*3+1]=v*(1-mous)+.4*mous+.03*hum;col[i*3+2]=(v*.92)*(1-mous)+.11*mous+.06*hum;}}
    bx.setAttribute('color',new T.BufferAttribute(col,3));bx.computeVertexNormals();
    const paroi=new T.Mesh(bx,new T.MeshLambertMaterial({vertexColors:true}));
    paroi.rotation.y=Math.atan2(ux,uz);paroi.position.set(b.x+ux*(r*1.0+prof/2),y0-.004+(H+.008)/2,b.z+uz*(r*1.0+prof/2));paroi.name='chute-paroi-'+b.id;groupe.add(paroi);
    // volume plein de la paroi pour les collisions (l'oiseau et le marcheur ne la traversent plus) : centre, demi-largeur, demi-profondeur, dessus
    b.paroi={cx:b.x+ux*(r*1.0+prof/2),cz:b.z+uz*(r*1.0+prof/2),hx:naturel?r*.95:r*1.35,hz:prof/2,top:y0-.004+H+.008,bot:y0-.004};
    for(let k=0;k<9;k++){const lat=(k/8-.5)*r*2.7+(rnd2(bi*13+k)-.5)*r*.2,ht=k%3===0?H+.004:(k%3===1?H*.55:.004),al=r*(1.0+rnd2(bi*7+k)*.28),sz=r*(.16+rnd2(bi*5+k)*.14);
      rochers.push([b.x+ux*al-uz*lat,y0+ht+sz*.1,b.z+uz*al+ux*lat,sz,rnd2(k+bi)*6.28,.8+rnd2(k)*.5,.8+rnd2(k+3)*.5]);}
    // rideau d'eau : bande courbe qui s'écarte de la paroi en tombant
    const seg=14,P=[],U=[],I=[];for(let i=0;i<=seg;i++){const t=i/seg,al=r*(1.0-.30*t*t),y=y0+H*(1-t)+(t===1?.002:0),wi=w*(.85+.25*t);
      const cx=b.x+ux*al,cz=b.z+uz*al,sx=-uz*wi,sz=ux*wi;P.push(cx+sx,y,cz+sz,cx-sx,y,cz-sz);U.push(0,t,1,t);if(i){const a=(i-1)*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const gf=new T.BufferGeometry();gf.setAttribute('position',new T.Float32BufferAttribute(P,3));gf.setAttribute('uv',new T.Float32BufferAttribute(U,2));gf.setIndex(I);gf.computeBoundingSphere();
    const mf=new T.ShaderMaterial({vertexShader:FV,fragmentShader:FF,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uT:{value:0},uNuit:{value:0},uPh:{value:bi*3.3}}});
    const rid=new T.Mesh(gf,mf);rid.renderOrder=4;rid.frustumCulled=false;rid.name='chute-eau-'+b.id;groupe.add(rid);mats.push(mf);
    // point d'impact dans le repère du bassin (x -> x, y -> -z), force selon la hauteur
    const sc=r/.8,ix=b.x+ux*r*.70,iz=b.z+uz*r*.70;
    mats[bi].uniforms.uImp.value.set((ix-b.x)/sc,-(iz-b.z)/sc,Math.min(1,.55+hM/50));
    // embruns : bouffées blanches qui montent depuis l'impact
    const NP=small?10:18,pp=new Float32Array(NP*3),cc=new Float32Array(NP*3),ph=new Float32Array(NP),sd=new Float32Array(NP*2);
    for(let k=0;k<NP;k++){ph[k]=Math.random();sd[k*2]=Math.random()-.5;sd[k*2+1]=Math.random()-.5;}
    const gp=new T.BufferGeometry();gp.setAttribute('position',new T.BufferAttribute(pp,3));gp.setAttribute('color',new T.BufferAttribute(cc,3));
    const pts=new T.Points(gp,new T.PointsMaterial({map:brumeTex,size:r*(small?1.8:1.5),sizeAttenuation:true,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));pts.frustumCulled=false;pts.renderOrder=5;groupe.add(pts);
    chutes.push({pts,pp,cc,ph,sd,NP,ix,iz,y:y0,r,H,lat:[-uz,ux]});
  });
  if(rochers.length){
    // Rochers de basalte variés (10 déc. 2026) : quatre formes irrégulières (blocs anguleux, galets arrondis, dalles, éclats), chacune déformée par un bruit fixe,
    // plus une teinte de roche qui varie (basalte sombre, gris, brun-roux). Avant : une seule forme répétée, très visible de près.
    const forme=(base,graine,amp,ap)=>{const g=base.toNonIndexed?base.toNonIndexed():base,p=g.attributes.position,h=(x,y,z)=>{const v=Math.sin(x*12.9898+y*78.233+z*37.719+graine*4.1)*43758.5453;return v-Math.floor(v);};
      for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),n=h(Math.round(x*50)/50,Math.round(y*50)/50,Math.round(z*50)/50)-.5,f=1+n*amp;p.setXYZ(k,x*f,y*f*ap,z*f);}
      g.computeVertexNormals();return g;};
    const FORMES=[forme(new T.IcosahedronGeometry(1,1),1,.55,.85),forme(new T.IcosahedronGeometry(1,2),2,.25,.8),forme(new T.DodecahedronGeometry(1,0),3,.5,.55),forme(new T.OctahedronGeometry(1,1),4,.6,.7)];
    const mat=new T.MeshLambertMaterial({color:0xffffff,flatShading:true});
    const M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(),P=new T.Vector3(),C=new T.Color();
    const TEINTES=[[.15,.15,.15],[.2,.2,.19],[.24,.2,.17],[.17,.18,.2]];
    FORMES.forEach((geo,f)=>{const liste=rochers.filter((o,i)=>i%4===f);if(!liste.length)return;
      const im=new T.InstancedMesh(geo,mat,liste.length);
      liste.forEach((o,i)=>{Q.setFromEuler(new T.Euler(o[4]*.4,o[4],o[4]*.3));S.set(o[3]*o[5],o[3]*(f===2?.5:.7),o[3]*o[6]);P.set(o[0],o[1],o[2]);M.compose(P,Q,S);im.setMatrixAt(i,M);
        const t=TEINTES[(i*7+f)%4],k=.85+.3*((i*37)%11)/11;C.setRGB(t[0]*k,t[1]*k,t[2]*k);im.setColorAt(i,C);});
      im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;im.name='bassins-rochers';groupe.add(im);});
  }
  // ---------- poissons des bassins (10 déc. 2026) : carpes dorées, carpes argentées et tilapias grisés tournent sous la surface de chaque vasque ; plus de bancs en mer. ?poissons=0 pour couper ----------
  const FPB=small?6:12,NF=sorties.length*FPB;let FI=null;const fz=[];
  if(!/[?&]poissons=0\b/.test(location.search)&&NF){
   // corps fuselé (nez en +z), dos sombre, ventre clair, nageoire dorsale et queue fourchue, le tout en triangles à plat
   const V=[],Cl=[],tri=(a,b,c,ca,cb,cc)=>{V.push(...a,...b,...c);Cl.push(...ca,...cb,...cc);};
   const nez=[0,0,.5],dos=[0,.09,.08],vent=[0,-.07,.06],gD=[.085,0,.1],gG=[-.085,0,.1],bq=[0,.01,-.3],qh=[0,.12,-.5],qb=[0,-.1,-.5],ad=[0,.17,-.02],ad2=[0,.12,-.2];
   const cD=[.16,.16,.15],cV=[1,1,.95],cF=[.75,.7,.65];
   tri(nez,dos,gD,cD,cD,[.5,.5,.5]);tri(nez,gG,dos,cD,[.5,.5,.5],cD);tri(nez,gD,vent,cV,[.8,.8,.8],cV);tri(nez,vent,gG,cV,cV,[.8,.8,.8]);
   tri(dos,bq,gD,cD,cD,[.5,.5,.5]);tri(dos,gG,bq,cD,[.5,.5,.5],cD);tri(vent,gD,bq,cV,[.8,.8,.8],cV);tri(vent,bq,gG,cV,cV,[.8,.8,.8]);
   tri(bq,qh,[0,0,-.4],cF,cF,cF);tri(bq,[0,0,-.4],qb,cF,cF,cF);tri(dos,ad,ad2,cF,cF,cF);tri(dos,ad2,bq,cF,cF,cD);
   const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(V,3));fg.setAttribute('color',new T.Float32BufferAttribute(Cl,3));
   const fm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide,fog:true});
   FI=new T.InstancedMesh(fg,fm,NF);FI.frustumCulled=false;FI.renderOrder=4;FI.name='bassins-poissons';groupe.add(FI);
   const ESP=[[1.0,.62,.18],[.92,.93,.9],[.55,.6,.52],[1.0,.45,.12],[.85,.78,.5]];
   const Cc=new T.Color();let n=0;
   sorties.forEach((so,bi)=>{for(let k=0;k<FPB;k++,n++){const u=rnd2(bi*31+k*7.3),v=rnd2(bi*17+k*3.1+5),w=rnd2(bi*5+k*11.7+2);
     fz.push({so,rho:so.r*(.14+.58*u),w:(.16+.34*v)*(w<.5?-1:1)/(.5+u),ph:rnd2(bi+k*2.2)*6.28,L:so.r*(.14+.1*v)*(k%4===0?1.4:1),pr:.3+.5*rnd2(k*9+bi),osc:rnd2(k*4+bi*8)*6.28});
     const e=ESP[(bi+k)%ESP.length],b=.8+.35*w;Cc.setRGB(e[0]*b,e[1]*b,e[2]*b);FI.setColorAt(n,Cc);}});
   FI.instanceColor.needsUpdate=true;
  }
  const FO=new T.Object3D();
  function majPoissons(t){if(!FI)return;let n=0;
   for(const f of fz){const so=f.so,a=f.ph+t*f.w,r=f.rho*(1+.08*Math.sin(t*.7+f.osc)),x=so.x+Math.cos(a)*r,z=so.z+Math.sin(a)*r,sg=f.w>0?1:-1,dx=-Math.sin(a)*sg,dz=Math.cos(a)*sg;
    FO.position.set(x,so.y-.0004-so.r*.04*f.pr,z);FO.rotation.set(0,Math.atan2(dx,dz),Math.sin(t*3+f.osc)*.06);FO.scale.set(f.L,f.L,f.L);FO.updateMatrix();FI.setMatrixAt(n++,FO.matrix);}
   FI.instanceMatrix.needsUpdate=true;}
  return {liste:sorties,
    maj(t,nuit){majPoissons(t);for(const m of mats){m.uniforms.uT.value=t;m.uniforms.uNuit.value=nuit||0;}
      for(const c of chutes){for(let k=0;k<c.NP;k++){const u=(t*.45+c.ph[k])%1,a=Math.sin(u*Math.PI);
        c.pp[k*3]=c.ix+c.lat[0]*c.sd[k*2]*c.r*1.1+(u-.5)*c.r*.2;c.pp[k*3+1]=c.y+.004+u*Math.min(c.H*.5,c.r*1.4);c.pp[k*3+2]=c.iz+c.lat[1]*c.sd[k*2]*c.r*1.1+c.sd[k*2+1]*c.r*.4;
        const v=a*.12*(1-.6*(nuit||0));c.cc[k*3]=c.cc[k*3+1]=c.cc[k*3+2]=v;}
        c.pts.geometry.attributes.position.needsUpdate=true;c.pts.geometry.attributes.color.needsUpdate=true;}},
    chutes:()=>chutes.length,
    nombre:()=>mats.length};
}
