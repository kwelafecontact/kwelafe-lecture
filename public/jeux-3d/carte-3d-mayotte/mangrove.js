// La mangrove de Mayotte : de vrais palétuviers (modèles : outils/carte-mayotte/mangrove.py, mangrove.glb) sur les mailles « mangrove » de la BD TOPO.
// semer : le calcul seul, sans three.js, il se teste sous Node. creerMangrove : le dessin et les troncs qui arrêtent le marcheur.
// La zone relevée est réelle ; la place de chaque arbre, son espèce et sa taille sont supposées. L'ordre des espèces de la mer vers la terre
// suit UICN France, « Les mangroves de Mayotte », 2017 : Sonneratia au front, Rhizophora et Bruguiera au centre, Ceriops et Avicennia côté terre.
export const ESPECES=['sonneratia','rhizophora','bruguiera','ceriops','avicennia'];
// par zone : arbres pour 100 m², puis [espèce, part] ; hauteur de chaque espèce en mètres ; rayon (m) que le marcheur ne traverse pas
export const ZONES={front:{n:3,l:[['sonneratia',.85],['avicennia',.15]]},centre:{n:6,l:[['rhizophora',.7],['bruguiera',.2],['ceriops',.1]]},arriere:{n:5,l:[['ceriops',.6],['avicennia',.4]]}};
export const TAILLE={sonneratia:[3,8],rhizophora:[2.5,9],bruguiera:[3,9],ceriops:[2,4],avicennia:[3,5]};
export const MODELE={sonneratia:5.88,rhizophora:6.91,bruguiera:7.67,ceriops:3.59,avicennia:4.76}; // hauteur du modèle
export const TRONC={sonneratia:.55,rhizophora:1.1,bruguiera:.65,ceriops:.55,avicennia:.4};
const OR=.6180339887498949,frac=v=>v-Math.floor(v),hash=(a,b)=>frac(Math.sin(a*127.1+b*311.7)*43758.5453);
export function zoneDe(x,z,alt,lu){
  for(const d of[.012,.026,.040])for(let k=0;k<8;k++){const a=k*Math.PI/4;if(alt(x+Math.cos(a)*d,z+Math.sin(a)*d)<.0001)return'front'}
  for(const d of[.012,.024,.032])for(let k=0;k<8;k++){const a=k*Math.PI/4,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(lu(X,Z)!==6&&alt(X,Z)>.0008)return'arriere'}
  return'centre'}
// une dalle de 500 m : mailles de 10 m, coin (x0, z0) en km ; lu(X,Z) : occupation du sol ; haut(a,b) : hauteur relevée (m) ; libre(X,Z) : ni maison ni rue
export function semer({x0,z0,cle=0,lu,alt,haut,libre}){
  const L=[];
  for(let b=0;b<50;b++)for(let a=0;a<50;a++){
    const cx=x0+(a+.5)*.01,cz=z0+(b+.5)*.01;if(lu(cx,cz)!==6)continue;
    const Z=ZONES[zoneDe(cx,cz,alt,lu)],g=hash(a+cle*.013,b+cle*.071),n=Math.floor(Z.n+hash(b+.3,a+cle*.19));
    for(let i=0;i<n;i++){
      const x=x0+(a+frac(g+(i+.5)/n))*.01,z=z0+(b+frac(g*7+i*OR))*.01;
      if(alt(x,z)<-.0006||libre&&!libre(x,z))continue;
      let r=hash(x*913.7,z*417.3),e=Z.l[0][0];for(const[nom,p]of Z.l){e=nom;if((r-=p)<=0)break}
      const[mi,ma]=TAILLE[e],h=haut?haut(a,b):0,r2=hash(x*577.1,z*991.9);
      const taille=h>=mi&&(e==='rhizophora'||e==='bruguiera')?Math.min(ma,h*(.85+.3*r2)):mi+(Math.min(ma,e==='rhizophora'||e==='bruguiera'?5:ma)-mi)*r2;
      L.push({x,z,e,k:taille/MODELE[e],a:hash(z*311.3,x*71.7)*6.2832,t:.86+.28*hash(x*13.1,z*17.9)})}}
  return L}
// le sol d'une dalle : sommets tous les 5 m là où il y a de la mangrove ; a = part de mangrove autour du sommet (le bord se fond)
export function nappe({x0,z0,lu}){
  const n=101,A=new Float32Array(n*n),est=(i,j)=>lu(x0+i*.005,z0+j*.005)===6?1:0,I=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)A[j*n+i]=(est(i-.5,j-.5)+est(i+.5,j-.5)+est(i-.5,j+.5)+est(i+.5,j+.5))/4;
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;if(A[a]+A[a+1]+A[a+n]+A[a+n+1]>0)I.push(a,a+n,a+1,a+1,a+n,a+n+1)}
  return{n,A,I}}
// les troncs, rangés par cases de 5 m
export function troncs(L){const G=new Map(),cle=(i,j)=>i*100003+j;for(const t of L){const k=cle(Math.floor(t.x/.005),Math.floor(t.z/.005));(G.get(k)||G.set(k,[]).get(k)).push(t)}
  return(x,z)=>{const i=Math.floor(x/.005),j=Math.floor(z/.005);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of G.get(cle(i+a,j+b))||[]){const r=TRONC[t.e]*Math.min(1,t.k)*.001;if((t.x-x)**2+(t.z-z)**2<r*r)return true}return false}}

export async function creerMangrove({T,sc,ren,gl,air,U,sol,petit,bru,lu,url='mangrove.glb',image='mangrove.webp'}){
  // l'atlas rendu dans Blender : feuilles nervurées, bouquets et écorces (le même pour de près, de loin et les photos du lointain)
  const tex=await new T.TextureLoader().loadAsync(image);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());
  const g3=await gl.loadAsync(url),GEO={};g3.scene.updateMatrixWorld(true);g3.scene.traverse(o=>{if(o.isMesh){const q=o.geometry.clone();q.applyMatrix4(o.matrixWorld);GEO[o.name]=q}});
  // ---------- de près : les modèles, deux finesses
  // à pied, les branches entre la caméra et le marcheur deviennent transparentes (sinon on ne le voit plus dans la mangrove)
  const uVu={value:new T.Vector4()},VOIR=`{if(uVu.w>.5){vec3 s=uVu.xyz-cameraPosition,p=vPw-cameraPosition;float h=clamp(dot(p,s)/dot(s,s),0.,1.),e=length(p-s*h),n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(h<.93&&e<.0014+.0010*n||length(p)<.0022+.0008*n)discard;}}`;
  const uR={value:0},RM=petit?.04:.072,RP=petit?.01:.017,NA=petit?14:36,NB=petit?190:640;   // de près, environ 25 000 triangles par arbre : on en montre peu
  const mat=air(new T.MeshLambertMaterial({vertexColors:true,map:tex,alphaTest:.42,alphaToCoverage:true,side:T.DoubleSide}),'mgv',{tete:'uniform float uT;\n',corps:'{vec3 kb=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.x+=sin(uT*1.2+kb.x*620.+kb.z*480.)*max(0.,position.y-1.2)*.009;}'},{tete:'uniform vec4 uVu;\n',couleur:VOIR+'{vec2 q=fwidth(vMapUv)*2048.;diffuseColor.a=clamp(diffuseColor.a*(1.+.3*max(0.,log2(max(q.x,q.y)))),0.,1.);}',emis:'totalEmissiveRadiance+=diffuseColor.rgb*kLum*.09;'});mat.userData.u={uVu};
  const mk=(nom,n)=>{const m=new T.InstancedMesh(GEO[nom],mat,n);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));sc.add(m);return m};
  const PL=ESPECES.map(e=>({e,p:mk(e+'-p',NA),m:mk(e+'-m',NB)}));
  // ---------- de loin : chaque espèce photographiée une fois, de côté et de dessus
  const C=256,atlas=new T.WebGLRenderTarget(C*ESPECES.length,C*2,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.SRGBColorSpace,samples:4}),boites=ESPECES.map(e=>{const q=GEO[e+'-p'];q.computeBoundingBox();const b=q.boundingBox;return{r:Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z),h:b.max.y}});
  {const s=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100),o=new T.Mesh(GEO[ESPECES[0]+'-p'],new T.MeshBasicMaterial({vertexColors:true,map:tex,alphaTest:.3,side:T.DoubleSide}));s.add(o);
    const cible=ren.getRenderTarget(),auto=ren.autoClear,coul=ren.getClearColor(new T.Color()),al=ren.getClearAlpha();ren.setClearColor(0x2c4a24,0);ren.autoClear=false;atlas.scissorTest=false;ren.setRenderTarget(atlas);ren.clear();
    ESPECES.forEach((e,i)=>{o.geometry=GEO[e+'-p'];const{r,h}=boites[i];for(const dessus of[0,1]){atlas.viewport.set(i*C,dessus*C,C,C);atlas.scissor.set(i*C,dessus*C,C,C);atlas.scissorTest=true;ren.setRenderTarget(atlas);
        cam.left=-r;cam.right=r;if(dessus){cam.top=r;cam.bottom=-r;cam.position.set(0,30,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0)}else{cam.top=h;cam.bottom=0;cam.position.set(0,0,30);cam.up.set(0,1,0);cam.lookAt(0,0,0)}cam.updateProjectionMatrix();ren.render(s,cam)}});
    atlas.scissorTest=false;atlas.viewport.set(0,0,atlas.width,atlas.height);ren.setRenderTarget(cible);ren.autoClear=auto;ren.setClearColor(coul,al);o.material.dispose()}
  const loin=i=>{const{r,h}=boites[i],P=[],N=[],UV=[],I=[],u0=i/ESPECES.length,du=1/ESPECES.length,quad=(p,v0)=>{const n=P.length/3;for(const q of p){P.push(...q);N.push(0,1,0)}UV.push(u0,v0,u0+du,v0,u0+du,v0+.5,u0,v0+.5);I.push(n,n+1,n+2,n,n+2,n+3)};
    quad([[-r,0,0],[r,0,0],[r,h,0],[-r,h,0]],0);quad([[0,0,r],[0,0,-r],[0,h,-r],[0,h,r]],0);quad([[-r,h*.68,r],[r,h*.68,r],[r,h*.68,-r],[-r,h*.68,-r]],.5);
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setAttribute('uv',new T.Float32BufferAttribute(UV,2));q.setIndex(I);return q},QUADS=ESPECES.map((_,i)=>loin(i));
  const mLoin=air(new T.MeshLambertMaterial({map:atlas.texture,alphaTest:.4,side:T.DoubleSide}),'mgvl',{tete:'uniform vec3 uJ;varying float vDj;\n',corps:'vDj=distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz,uJ.xz);'},{tete:'uniform float uR;varying float vDj;uniform vec4 uVu;\n',couleur:VOIR+`
    {if(vDj<uR)discard;vec2 q=fwidth(vMapUv)*vec2(${C*ESPECES.length}.,${C*2}.);diffuseColor.a=clamp(diffuseColor.a*(1.+.35*max(0.,log2(max(q.x,q.y)))),0.,1.);}`,emis:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*kLum*.06;'});mLoin.userData.u={uR,uVu};
  const M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),V=new T.Vector3(),S=new T.Vector3(),K=new T.Color();
  const poser=(m,n,t,ox,oz)=>{Q.setFromAxisAngle(Y,t.a);const s=t.k*.001;M.compose(V.set(t.x-ox,sol(t.x,t.z)-.0001,t.z-oz),Q,S.set(s,s,s));m.setMatrixAt(n,M);m.setColorAt(n,K.setRGB(t.t,t.t,t.t*.96))};
  // ---------- le sol : la vase, les débris et les flaques (vase.webp et vase-eau.webp, rendus dans Blender d'après des photos)
  const tl=new T.TextureLoader(),[tVase,tEau]=await Promise.all(['vase.webp','vase-eau.webp'].map(u=>tl.loadAsync(u)));
  for(const t of[tVase,tEau]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy())}tVase.colorSpace=T.SRGBColorSpace;
  const mVase=air(new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),'mgvs',
    {tete:'attribute float aM;varying float vM;\n',corps:'vM=aM;'},
    {tete:'varying float vM;uniform sampler2D uVa,uEa,uBr;\n',
     couleur:`float eau=0.;{vec2 p=vPw.xz*1000.,uv=p/4.;float g=texture2D(uBr,p/61.).r,h=texture2D(uBr,p.yx/17.).b;
       // la même tuile, deux fois, tournée : la répétition ne se voit plus
       vec3 c=texture2D(uVa,uv).rgb,c2=texture2D(uVa,mat2(.7986,-.6018,.6018,.7986)*uv+vec2(.37,.11)).rgb;c=mix(c,c2,smoothstep(.42,.58,texture2D(uBr,p/23.).g));
       c*=.82+.36*g;eau=smoothstep(.45,.72,texture2D(uEa,uv).r*.45+smoothstep(.54,.72,g*.55+h*.45));
       diffuseColor.rgb=mix(c,c*vec3(.34,.36,.30),eau);diffuseColor.a=smoothstep(.05,.75,vM+(h-.5)*.5)*(1.-smoothstep(.11,.17,distance(cameraPosition,vPw)));}`,
     fin:`{// l'eau renvoie le ciel et le soleil, la vase mouillée luit un peu
       vec2 p=vPw.xz*1000.;vec2 r=vec2(texture2D(uBr,p/3.1+uT*.021).r,texture2D(uBr,p.yx/2.3-uT*.017).b)-.5;
       vec3 n=normalize(vec3(r.x*.09,1.,r.y*.09)),v=normalize(cameraPosition-vPw),ref=reflect(-v,n);float fr=.04+.96*pow(1.-max(0.,dot(n,v)),5.);
       vec3 ciel=kwCiel(ref);float s=pow(max(0.,dot(ref,normalize(kSol))),240.);
       // sous les arbres, l'eau renvoie aussi le feuillage : des taches vertes dans le ciel
       float fe=smoothstep(.38,.62,texture2D(uBr,p/7.3+ref.xz*.21).r);ciel=mix(ciel*.82,vec3(.075,.13,.045)*(kLum*.6+kZen),.25+.6*fe);
       gl_FragColor.rgb=mix(gl_FragColor.rgb,ciel,eau*clamp(fr+.2,0.,1.))+kLum*s*(eau*1.6+.05);}`});
  mVase.userData.u={uVa:{value:tVase},uEa:{value:tEau},uBr:{value:bru}};
  function geoVase(ox,oz){const{n,A,I}=nappe({x0:ox,z0:oz,lu});if(!I.length)return null;const P=new Float32Array(n*n*3),N=new Float32Array(n*n*3);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=ox+i*.005,z=oz+j*.005;P[k*3]=i*.005;P[k*3+1]=A[k]?sol(x,z)+.00004:0;P[k*3+2]=j*.005;N[k*3+1]=1}
    // les sommets hors de la nappe prennent la hauteur du sol pour ne pas tirer les triangles du bord
    for(const k of I)if(!A[k]){const i=k%n,j=k/n|0;P[k*3+1]=sol(ox+i*.005,oz+j*.005)+.00004}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(P,3));q.setAttribute('normal',new T.BufferAttribute(N,3));q.setAttribute('aM',new T.BufferAttribute(A,1));q.setIndex(I);q.computeBoundingSphere();return q}
  const LOTS=new Set();
  function lot(L,ox,oz){if(!L.length)return null;const G=new T.Group();G.position.set(ox,0,oz);ESPECES.forEach((e,i)=>{const T_=L.filter(t=>t.e===e);if(!T_.length)return;const m=new T.InstancedMesh(QUADS[i],mLoin,T_.length);T_.forEach((t,n)=>poser(m,n,t,ox,oz));m.computeBoundingSphere();m.receiveShadow=true;G.add(m)});
    const gv=geoVase(ox,oz);let vase=null;if(gv){vase=new T.Mesh(gv,mVase);vase.receiveShadow=true;vase.renderOrder=-1;G.add(vase)}
    const o={G,L,vase,bute:troncs(L),x:ox,z:oz};sc.add(G);LOTS.add(o);sig='';return o}
  function ranger(o){if(!o||o===1)return;sc.remove(o.G);o.G.children.forEach(m=>m===o.vase?m.geometry.dispose():m.dispose());LOTS.delete(o);sig=''}
  // ---------- ce qui est près du regard
  let jx=1e9,jz=1e9,sig='';
  function proches(x,z,haut){const bas=haut<RM*1.6;const P=bas?[...LOTS].filter(o=>Math.hypot(Math.max(o.x-x,0,x-o.x-.5),Math.max(o.z-z,0,z-o.z-.5))<RM):[];
    const s=P.length?P.length+' '+P[0].x+' '+P[0].z:'';if(s===sig&&Math.hypot(x-jx,z-jz)<.0035)return;sig=s;jx=x;jz=z;
    const L=[];for(const o of P)for(const t of o.L){if(Math.abs(t.x-x)>RM||Math.abs(t.z-z)>RM)continue;const d=Math.hypot(t.x-x,t.z-z);if(d<RM)L.push({t,d})}
    L.sort((a,b)=>a.d-b.d);for(const p of PL)p.na=p.nb=0;let lim=P.length?RM:0;
    for(const{t,d}of L){const p=PL[ESPECES.indexOf(t.e)];if(d<RP&&p.na<NA)poser(p.p,p.na++,t,0,0);else if(p.nb<NB)poser(p.m,p.nb++,t,0,0);else{lim=d;break}}
    uR.value=lim;for(const p of PL)for(const[m,n]of[[p.p,p.na],[p.m,p.nb]]){m.count=n;m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}}
  const voir=(x,y,z)=>{if(x===undefined)uVu.value.w=0;else uVu.value.set(x,y,z,1)};
  return{lot,ranger,proches,voir,bute:(x,z)=>{for(const o of LOTS)if(x>=o.x-.002&&x<o.x+.502&&z>=o.z-.002&&z<o.z+.502&&o.bute(x,z))return true;return false},
    etat:()=>({lots:LOTS.size,vase:[...LOTS].filter(o=>o.vase).length,arbres:[...LOTS].reduce((a,o)=>a+o.L.length,0),pres:PL.reduce((a,p)=>a+(p.na||0),0),moyen:PL.reduce((a,p)=>a+(p.nb||0),0)})};
}
