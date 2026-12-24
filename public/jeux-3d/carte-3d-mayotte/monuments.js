// Les monuments de Mayotte, modelés dans Blender (outils/carte-mayotte/monuments.py) : la mosquée de Tsingoni, avec ses deux mausolées, les trois quais de la barge et deux barges.
// Ils remplacent les bâtiments simples de leur emprise. Longueurs des modèles en mètres ; x et -z du modèle = est et nord du bâtiment. Repris de jeux/carte-3d-maurice/monuments.js, en plus court.
// Le minaret de 1994, œuvre protégée d'un architecte, n'est pas reproduit : une tour simple tient sa place, à la bonne hauteur. La salle de prière est fermée et n'est pas montrée.
// Les quais se comptent depuis la mer (mer:1) ; sols : ce sur quoi on marche, [contour, z, pente est, pente nord] ; un mur tourné ajoute son centre et son angle.
// Le marché couvert (outils/carte-mayotte/marche.py) : le vrai bâtiment de 2009 est l'œuvre d'un architecte, il n'est pas reproduit ; notre halle a sa place, sa taille et sa hauteur. Box, étals, fruits et gens sont des modèles répétés, posés d'après marche-plan.json.
// Les voiles tendues de la gare de Mamoudzou (cabinet AMA, 2014) ne sont pas reproduites : des abris courants tiennent leur place.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {creerPassants} from './passants.js';
const GENRE={c:9,f:1,b:2,l:3,t:4,d:5,s:6,h:7,g:8,o:0};
// centre [est, nord] en EPSG:4471, angle du modèle, emprise vidée de ses bâtiments et de ses arbres, murs [x0,x1,y0,y1,haut], pose : où prendre le niveau du sol
function cale(a,b,l,za,zb){const x=b[0]-a[0],y=b[1]-a[1],L=Math.hypot(x,y),u=x/L,v=y/L,h=l/2,g=(zb-za)/L;return[[[a[0]+v*h,a[1]-u*h],[b[0]+v*h,b[1]-u*h],[b[0]-v*h,b[1]+u*h],[a[0]-v*h,a[1]+u*h]],za-g*(a[0]*u+a[1]*v),g*u,g*v]}
export const MONU=[
  {id:'tsingoni',nom:'La mosquée de Tsingoni',e:511569.9,n:8586105.2,r:.105,vide:[[-28.6,6.5,-13.4,17.6],[-5.6,-.2,17,23],[2.8,9.4,6,11.6]],
   murs:[[-4.6,5.9,-6.6,6.1,3.6],[.4,2.2,6,7.3,2.6],[-5.1,3.7,-13,-6.6,3],[-28.1,-4.8,-9.7,17.1,7.4],[-5.1,-.7,18,22.4,18],[3.2,6.2,7.9,10.9,2.6],[5.8,8.9,8,11.1,2.6]],pose:[-4,8,-6,16,.06]},
  {id:'mamoudzou',nom:'La gare maritime de Mamoudzou',e:525254,n:8587365,r:0,mer:1,nue:1,zone:[-58,22,-50,40],vide:[[-53.5,-23,2,37],[-49.5,-25,-36,3.5]],
   murs:[[-12.6,12.6,-5.4,5.4,8.75,-35.9,-20.6,-1.165],[-46.6,-39.4,-7,-.2,5.9],[-3.05,3.05,-1.25,1.25,5.5,-26.6,-14.4,-1.165],[-3.05,3.05,-1.25,1.25,5.5,-23.9,-20.6,-1.165],[-28.5,-22.3,9.5,12.1,5.5],[-3.05,3.05,-1.25,1.25,5.6,-29.5,28.4,.12]],
   sols:[cale([-14,1.2],[22,1.2],11.4,3.53,-.97),cale([-13,-38.6],[14,-38.6],17,3.12,-.68),[[[-16.5,-30],[-11.6,-30],[-11.6,-4.6],[-16.5,-4.6]],3.18,0,0],[[[-16.5,7],[-7.2,7],[-7.2,23],[-16.5,23]],3.25,0,0],[[[-13.5,23],[15,23.4],[15,29.2],[-13.5,29.6]],3,0,0],[[[9.2,29],[15,29],[15,35],[9.2,35]],3,0,0]]},
  {id:'issoufali',nom:'Le quai Issoufali, à Dzaoudzi',e:527984,n:8586970,r:0,mer:1,zone:[-16,112,-72,28],vide:[[-11.5,9,-28,-7]],
   murs:[[-3.05,3.05,-1.25,1.25,6.5,3.6,-12.6,-1.25],[-3.05,3.05,-1.25,1.25,6.6,5.7,-20.8,-1.25]],
   sols:[cale([-7.6,2.4],[10,21.5],24.6,3.57,-1.23),[[[9,-13],[33.8,-4.9],[37,-16],[27,-19.4],[17,-20]],3.67,0,0],[[[27,-19.4],[40,-69.5],[31,-71],[17,-20]],3.67,0,0],cale([27.6,-26.2],[48.4,-21.9],1.4,3.7,.66),cale([48,-22],[108,-10],4.2,.62,.62)]},
  {id:'ballou',nom:'Le quai Ballou, à Dzaoudzi',e:527602,n:8586837,r:0,mer:1,zone:[-78,18,-18,136],vide:[],murs:[],
   sols:[cale([12,14.5],[-11,-14.5],11,3.37,-1.18),[[[-50.4,19.6],[-46.4,6],[-11.4,18.4],[-4,34.4]],3.25,0,0],[[[-11.4,18.4],[-9.6,14],[3.4,18.6],[3,30],[-4,34.4]],3.25,0,0],[[[-7.4,34.8],[-2.4,34.2],[9.4,132],[4.4,132.6]],3.25,0,0],[[[-7.4,34.8],[-5,33],[3,29],[-2.4,34.2]],3.25,0,0],cale([-46.6,12.6],[-62.8,8.3],1.4,3.25,.72),cale([-72.8,29],[-61.2,-2.2],4.8,.68,.68)]},
  {id:'marche',nom:'Le marché couvert de Mamoudzou',e:525259,n:8587497,r:0,mer:1,halle:1,zone:[-34,60,-57,50],vide:[[-31,59,-55.5,-21.5],[-20,59,-21.5,-7],[-9,59,-7,9],[3,59,9,27],[14,59,27,47.5]],murs:[],sols:[]}];
// les coins du marché : [x0, x1, y0, y1, nom] ; places imaginées
const COINS=[[27.4,46.4,33.7,40.2,'poisson et viande'],[-10,50,8.6,41,'fruits et épices'],[-24,50,-48,8.6,'tissus et bazar']];
// les murs du marché, dans l'ordre inverse des aiguilles (MURS dans marche.py)
const MURS_HALLE=[[-23.6,-48],[50,-48],[50,41],[22.35,41],[-23.6,-23.7]];
export async function creerMonuments({sc,gl,air,paquet,sol,fichier='monuments.png'}){
  const B=await paquet(fichier),t=4+B.getUint32(0,true),D=JSON.parse(new TextDecoder().decode(new Uint8Array(B.buffer,B.byteOffset+4,t-4)));
  const faire=(o,cle='monu')=>air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...o}),cle,{tete:'attribute vec3 aP;attribute vec4 aG;varying vec3 vP;flat varying vec4 vG;\n',corps:'vP=aP;vG=aG;'},{tete:`varying vec3 vP;flat varying vec4 vG;
    float hm(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*7.13);}
    float bm(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hm(i),hm(i+vec2(1,0)),f.x),mix(hm(i+vec2(0,1)),hm(i+vec2(1,1)),f.x),f.y);}\n`,couleur:`
    {float g=floor(vG.w+.5);vec3 n=normalize(vG.xyz);bool plat=abs(n.y)>.6;vec2 q=plat?vP.xz:vec2(vP.x*n.z-vP.z*n.x,vP.y);vec2 w=max(fwidth(q),vec2(1e-4));float px=max(w.x,w.y);vec3 c=diffuseColor.rgb;
    float b1=bm(q*.35),b2=bm(q*2.3);
    if(g>8.5){vec2 u=(plat?vP.xz:abs(n.x)>abs(n.z)?vP.zy:vP.xy)/.155;float l=1.-smoothstep(.10,.42,max(length(dFdx(u)),length(dFdy(u))));vec2 i=floor(u),f=fract(u)-.5;f+=(vec2(hm(i+3.),hm(i+9.))-.5)*.34;float s=hm(i),r=length(f),a=atan(f.y,f.x)+s*6.3,k=step(3.,mod(i.x+i.y*2.,5.))>.5?0.:1.;
      vec3 d=s<.4?vec3(.86,.80,.66):s<.7?c*.30:mix(c,vec3(.80,.52,.06),.75);float p=smoothstep(.03,-.03,r-.27*(.72+.28*cos(5.*a)))*k,co=smoothstep(.02,-.02,r-.07);c=mix(c,mix(d,vec3(.70,.36,.05),co),p*l*.9);c*=mix(1.,.94+.06*sin(vP.y*900.),l)*(.90+.16*b1);}
    else if(g>.5&&g<2.5||g>4.5&&g<5.5){float f=g<1.5?1.:0.,h=g>4.5?.62:f>.5?.46:.40,l=g>4.5?.95:f>.5?1.05:.92,ra=floor(q.y/h),de=hm(vec2(ra,3.))*.8,x=q.x/l+de+ra*.5,bl=floor(x),s=hm(vec2(bl,ra)+7.);
      float jx=min(fract(x),1.-fract(x))*l,jy=min(fract(q.y/h),1.-fract(q.y/h))*h,e=f>.5?.016:.010,j=max(1.-smoothstep(e,e+w.x*1.2,jx),1.-smoothstep(e,e+w.y*1.2,jy));
      float loin=1.-smoothstep(.10,.45,px);c*=mix(1.,.80+.42*s,loin)*(.84+.30*b1)*(.93+.14*b2);
      if(f>.5&&!plat){float co=bm(vec2(q.x*1.3,q.y*.12)),bl2=smoothstep(.70,.86,bm(vec2(q.x*.9+5.,q.y*.28)))*smoothstep(.35,.7,b1);c*=1.-.45*smoothstep(.45,.85,co);c=mix(c,vec3(.50,.49,.46),bl2*.55);c=mix(c,vec3(.56,.55,.52),j*loin*.80);c+=vec3(.035)*(1.-loin);}
      else if(g>4.5)c*=1.-.42*j*loin;
      else{c=mix(c,c*1.5+.02,j*loin*.38);c*=1.-.34*smoothstep(.55,.9,bm(vec2(q.x*1.1,q.y*.10)));}}
    else if(g>2.5&&g<3.5){float y=fract(q.y/.115),k=1.-smoothstep(.03,.10,w.y);c*=mix(.80,.50+.62*y,k);}
    else if(g>3.5&&g<4.5){float k=1.-smoothstep(.03,.10,px);vec2 r=vec2(vP.x,vP.z);float o=.5+.5*sin((abs(vG.x)>abs(vG.z)?r.y:r.x)*41.);c*=mix(1.,.76+.28*o,k)*(.86+.22*b1);}
    else if(g>7.5){float l=1.-smoothstep(.02,.10,px);c*=(.84+.24*b1)*(.92+.16*b2);c*=1.+(hm(floor(q*34.))-.5)*.45*l;}
    else if(g>6.5){float l=1.-smoothstep(.03,.14,px);c=mix(c,vec3(.34,.33,.13),smoothstep(.45,.85,bm(q*.09))*.5);c*=(.74+.44*b1)*(.84+.32*b2);c*=1.+(hm(floor(q*vec2(26.,19.)))-.5)*.5*l;}
    else if(g>5.5){float co=bm(vec2(q.x*1.7,q.y*.16));c*=(.93+.10*b1)*(.965+.07*b2);if(!plat)c*=1.-.13*smoothstep(.55,.95,co)*smoothstep(.3,.7,b1);}
    diffuseColor.rgb=c;}`});
  const mat=faire({}),L=[];
  // un modèle à répéter : points en km, couleur du point ou de la matière
  function moule(racine){const A=[];racine.updateMatrixWorld(true);const inv=racine.matrixWorld.clone().invert();racine.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.clone();q.applyMatrix4(inv.clone().multiply(o.matrixWorld));const P=q.attributes.position,N=q.attributes.normal,K=q.attributes.color,n=P.count,W=new Float32Array(n*3),M=new Float32Array(n*3),V=new Float32Array(n*3),G=new Float32Array(n*4),C=new Float32Array(n*3),k=GENRE[o.material.name[0]]||0,c=o.material.color;
      for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),e=N.getZ(i);W.set([x/1000,y/1000,z/1000],i*3);M.set([x,y,z],i*3);V.set([a,b,e],i*3);G.set([a,b,e,k],i*4);C.set(K?[K.getX(i),K.getY(i),K.getZ(i)]:[c.r,c.g,c.b],i*3)}
      const h=new T.BufferGeometry();h.setAttribute('aP',new T.BufferAttribute(M,3));h.setAttribute('aG',new T.BufferAttribute(G,4));h.setAttribute('position',new T.BufferAttribute(W,3));h.setAttribute('normal',new T.BufferAttribute(V,3));h.setAttribute('color',new T.BufferAttribute(C,3));h.setIndex(q.index);A.push(h)});return mergeGeometries(A)}
  const lire=id=>new Uint8Array(B.buffer,B.byteOffset+t+D[id][0],D[id][1]).slice();
  const PLAN=D['marche-plan']?JSON.parse(new TextDecoder().decode(lire('marche-plan'))):null;let etals=null,passants=null;
  if(PLAN){const m=MONU.find(m=>m.halle),z=PLAN.z;m.sols=[[PLAN.sol,z,0,0]];m.murs=[...PLAN.pleins.map(([x,y,l,a])=>[-l/2-.2,l/2+.2,-.55,.55,z+3.1,x,y,a]),...PLAN.blocs.map(([a,b,c,d,h,x,y,r])=>[b-a<.3?a-.45:a,b-a<.3?b+.45:b,d-c<.3?c-.45:c,d-c<.3?d+.45:d,z+h,...(x===undefined?[]:[x,y,r])]),...PLAN.pot.map(([x,y])=>[x-.2,x+.2,y-.2,y+.2,z+4])];m.gens=PLAN.gens.map(g=>[g[1],g[2]])}
  // box, étals, tas et gens : en détail près de l'œil, à grands traits plus loin, rien au-delà
  async function garnir(m,gr){const g=await gl.parseAsync(lire('marche-etals').buffer,''),MO={};for(const o of g.scene.children)MO[o.userData.name||o.name]=o;
    const F=[['pose',34,250,n=>'b_'+n,n=>/etal|comptoir|ferme/.test(n)?'b_'+n:'b_loin'],['tas',10,60,n=>'t_'+n,n=>'l_'+n],['gens',14,75,n=>'t_'+n,n=>'l_'+n]],I={};
    const mesh=(n,max)=>{if(I[n]){I[n].max+=max;return}I[n]={max,n:0}};for(const[c,,,a,b]of F)for(const p of PLAN[c]){mesh(a(p[0]),1);if(b(p[0])!==a(p[0]))mesh(b(p[0]),1)}
    for(const n in I){if(!MO[n]){console.warn('modèle absent',n);delete I[n];continue}const q=new T.InstancedMesh(moule(MO[n]),mat,I[n].max);q.count=0;q.frustumCulled=false;q.receiveShadow=true;q.castShadow=false;gr.add(q);I[n].q=q}
    const P=[];const X=new T.Matrix4();for(const[c,d1,d2,a,b]of F)for(const p of PLAN[c])P.push({x:p[1]/1000,z:-p[2]/1000,d1:d1/1000,d2:d2/1000,a:a(p[0]),b:b(p[0]),M:new T.Matrix4().makeRotationY(p[3]).setPosition(p[1]/1000,0,-p[2]/1000)});
    // le dessus des étals : les cagettes posent dessus
    for(const p of P)if(/^t_/.test(p.a)&&/^l_/.test(p.b)&&!/_[vc]\d$/.test(p.a))p.M.elements[13]=.00086;
    let ax=1e9,az=1e9;
    return{gr,maj(x,z,h){const u=x-m.ox,w=z-m.oz;gr.visible=Math.hypot(u,w,h)<.26;if(!gr.visible||Math.hypot(u-ax,w-az)<.0008)return;ax=u;az=w;for(const n in I)I[n].n=0;for(const p of P){const d=Math.hypot(p.x-u,p.z-w,h>.012?h:0);if(d>p.d2)continue;const i=I[d<p.d1?p.a:p.b];if(i)i.q.setMatrixAt(i.n++,p.M)}for(const n in I){const i=I[n];i.q.count=i.n;i.q.visible=i.n>0;if(i.n)i.q.instanceMatrix.needsUpdate=true}},compte(){let t=0;for(const n in I)t+=I[n].q.count*I[n].q.geometry.index.count/3;return Math.round(t)}}}
  const barges={};
  for(const m of [...MONU,{id:'barge-grande',e:511000,n:8587000,r:0,barge:1},{id:'barge-petite',e:511000,n:8587000,r:0,barge:1}]){const d=D[m.id];if(!d)continue;const g=await gl.parseAsync(new Uint8Array(B.buffer,B.byteOffset+t+d[0],d[1]).slice().buffer,''),A=[];g.scene.updateMatrixWorld(true);
    const cs=Math.cos(m.r),sn=Math.sin(m.r),ox=m.e/1000-511,oz=8587-m.n/1000;
    const vers=(x,y)=>[ox+(x*cs-y*sn)/1000,oz+(-x*sn-y*cs)/1000],de=(X,Z)=>{const a=(X-ox)*1000,b=(Z-oz)*1000;return[a*cs-b*sn,-(a*sn+b*cs)]};
    const H=[];g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.clone();q.applyMatrix4(o.matrixWorld);const P=q.attributes.position,N=q.attributes.normal,n=P.count,G=new Float32Array(n*4),C=new Float32Array(n*3),W=new Float32Array(n*3),V=new Float32Array(n*3),k=GENRE[o.material.name[0]]||0,c=o.material.color;
      for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),e=N.getZ(i),[X,Z]=vers(x,-z);W[i*3]=X-ox;W[i*3+1]=y/1000;W[i*3+2]=Z-oz;V[i*3]=a*cs+e*sn;V[i*3+1]=b;V[i*3+2]=-a*sn+e*cs;G.set([a,b,e,k],i*4);C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}
      const h=new T.BufferGeometry();h.setAttribute('aP',P);h.setAttribute('aG',new T.BufferAttribute(G,4));h.setAttribute('position',new T.BufferAttribute(W,3));h.setAttribute('normal',new T.BufferAttribute(V,3));h.setAttribute('color',new T.BufferAttribute(C,3));h.setIndex(q.index);A.push(h)});
    const M=new T.Mesh(mergeGeometries(A),mat);if(m.barge){M.castShadow=M.receiveShadow=true;M.visible=false;sc.add(M);barges[m.id]=M;continue}M.position.set(ox,0,oz);M.castShadow=M.receiveShadow=true;M.visible=false;sc.add(M);L.push({...m,ox,oz,y0:0,vers,de,mesh:M,cale:false})}
  // une partie des clients marche (passants.js) : ils quittent leur place d'avant ; s'ils ne se chargent pas, tout le monde reste debout
  if(PLAN){const m=L.find(m=>m.halle),gr=new T.Group();gr.position.set(m.ox,PLAN.z/1000,m.oz);gr.visible=false;sc.add(gr);const debout=o=>PLAN.gens.filter((_,k)=>!o.includes(k));
    creerPassants({T,mergeGeometries,GENRE,mat:faire({},'passant'),gl,gr,paquet,debout:o=>debout(o).map(g=>[g[1],g[2]])}).then(p=>{passants=p;PLAN.gens=debout(p.P.ote);m.gens=PLAN.gens.map(g=>[g[1],g[2]])}).catch(e=>console.warn('passants',e)).then(()=>garnir(m,gr)).then(e=>{etals=e}).catch(e=>console.warn('étals',e))}
  // le relief fin arrive avec le carré de 5 km : le niveau du monument se relit à ce moment-là
  function caler(){for(const m of L){if(m.mer)continue;const[a,b,c,e,h]=m.pose;let y=-1e9;for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){const[X,Z]=m.vers(a+(b-a)*i/12,c+(e-c)*j/12);y=Math.max(y,sol(X,Z))}m.y0=y+h/1000;m.mesh.position.y=m.y0}}
  caler();
  const dans=(R,p,d=0)=>R.some(r=>p[0]>r[0]-d&&p[0]<r[1]+d&&p[1]>r[2]-d&&p[1]<r[3]+d),pres=(X,Z)=>L.filter(m=>{const k=m.mer?.15:.06;return Math.abs(X-m.ox)<k&&Math.abs(Z-m.oz)<k});
  const mur=(r,p)=>{let x=p[0],y=p[1];if(r.length>5){const c=Math.cos(r[7]),s=Math.sin(r[7]),u=x-r[5],v=y-r[6];x=u*c+v*s;y=v*c-u*s}return x>r[0]&&x<r[1]&&y>r[2]&&y<r[3]};
  const bord=(P,x,y)=>{let d=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[j],[c,e]=P[i],l=Math.hypot(c-a,e-b),k=((c-a)*(y-b)-(e-b)*(x-a))/l;d=Math.min(d,k)}return d};
  for(const m of L)for(const S of m.sols||[]){let a=0;const P=S[0];for(let i=0,j=P.length-1;i<P.length;j=i++)a+=P[j][0]*P[i][1]-P[i][0]*P[j][1];if(a<0)P.reverse()}
  // un quai se monte et se descend sur 60 cm quand la terre est au même niveau ; au-dessus de l'eau, son bord reste franc
  // le pont des barges : on y monte par la rampe ; blocs de bord et voitures arrêtent le marcheur (mêmes calculs que amphidrome() dans monuments.py)
  const BA=[['barge-grande',67.1,13],['barge-petite',39.5,11]].filter(b=>barges[b[0]]).map(([id,l,W])=>{const H=l/2,F=H-2.9,C=F*.62,w=W/2,b=w*.5,B=C*.92,nb=Math.floor((2*B-1)/5.4),au=[];let n=0;for(let k=0;k<nb;k++)for(const x of[-b*.56,b*.56]){n++;if(n%7!==3)au.push([x,-B+3+k*(2*B-6)/Math.max(1,nb-1)])}return{m:barges[id],H,F,C,w,b,B,au}});
  const abord=(X,Z)=>{for(const o of BA){if(!o.m.visible||!o.m.parent)continue;const a=o.m.rotation.y,c=Math.cos(a),s=Math.sin(a),dx=(X-o.m.position.x)*1000,dz=(Z-o.m.position.z)*1000;if(Math.abs(dx)>40||Math.abs(dz)>40)continue;const x=dx*c-dz*s,y=-(dx*s+dz*c),v=Math.abs(y),q=o.w*.5;if(v>o.H-.05)continue;
    const l=v<o.C?o.w:v<o.F?o.w+(q-o.w)*(v-o.C)/(o.F-o.C):q*.96+.35;if(Math.abs(x)>l-.35)continue;return{o,x,y,z:v<o.F?1.55:1.55-.32*(v-o.F)/2.9}}return null};
  const cloison=(X,Z)=>{const p=abord(X,Z);if(!p)return-1;const{o,x,y}=p;if(Math.abs(y)<o.B&&Math.abs(x)>o.b)return 9;for(const c of o.au)if(Math.abs(x-c[0])<.92&&Math.abs(y-c[1])<2.15)return 3;return-1};
  const palier=(X,Z)=>{const bg=abord(X,Z);if(bg)return Math.max(sol(X,Z),bg.z/1000);const h0=sol(X,Z);let h=h0;for(const m of pres(X,Z)){if(!m.sols)continue;const[x,y]=m.de(X,Z);let k=0,z=-9;for(const[P,c,a,b]of m.sols){const d=bord(P,x,y);if(d>0){const q=c+a*x+b*y;z=Math.max(z,q);k=Math.max(k,d)}}
    if(z>-9){z/=1000;if(z>h0){const f=z-h0<.0009&&h0>.0006?Math.min(1,k/.6):1;h=Math.max(h,h0+(z-h0)*f)}}}return h};
  return{L,plan:PLAN,caler,palier,barges,abord,
    auQuai:(X,Z)=>pres(X,Z).some(m=>m.mer&&!m.halle&&dans([m.zone],m.de(X,Z))),
    surCale:(X,Z)=>pres(X,Z).some(m=>m.nue&&bord(m.sols[0][0],...m.de(X,Z))>0),
    retire:(X,Z)=>pres(X,Z).some(m=>dans(m.vide,m.de(X,Z))),
    emprise:(X,Z)=>pres(X,Z).some(m=>dans(m.vide,m.de(X,Z),1.5)||m.sols&&m.sols.some(S=>bord(S[0],...m.de(X,Z))>-1)),
    haut:(X,Z)=>{let h=cloison(X,Z);if(h>0)h/=1000;for(const m of pres(X,Z)){const p=m.de(X,Z);for(const r of m.murs)if(mur(r,p))h=Math.max(h,m.y0+r[4]/1000);}return h},
    // au marché, un étal ou une personne arrête le marcheur sans gêner la caméra
    // « Marcher ici » au-dessus du marché : on commence devant la porte de l'ouest
    entree:(X,Z)=>{const m=L.find(m=>m.halle);if(!m||Math.hypot(X-m.ox,Z-m.oz)>.06)return null;const P=m.vers(-33.5,-36.3);return{x:P[0],z:P[1],cap:Math.PI/2}},
    halle:(X,Z)=>pres(X,Z).some(m=>m.halle&&dans([[-31,59,-56,48]],m.de(X,Z))),
    bute:(X,Z)=>pres(X,Z).some(m=>{if(!m.gens)return false;const p=m.de(X,Z);return m.murs.some(r=>mur(r,p))||m.gens.some(g=>Math.abs(g[0]-p[0])<.3&&Math.abs(g[1]-p[1])<.3)||!!passants&&passants.pres(...p)}),
    // le bruit du marché : 1 entre les murs, 0,35 sous le préau, rien dehors
    abri:(X,Z)=>{const m=pres(X,Z).find(m=>m.halle);if(!m)return null;const[x,y]=m.de(X,Z);return bord(MURS_HALLE,x,y)>0?{k:1,x,y}:bord(m.sols[0][0],x,y)>0?{k:.35,x,y}:null},
    nom:(X,Z)=>{if(abord(X,Z))return'À bord de la barge';const m=pres(X,Z).find(m=>m.zone?dans([m.zone],m.de(X,Z)):dans(m.vide,m.de(X,Z),12));if(m&&m.halle){const p=m.de(X,Z),c=COINS.find(c=>dans([c],p));return c?'Marché : '+c[4]:m.nom}return m?m.nom:''},
    etals:()=>etals,passants:()=>passants,montrer:(x,z,h,v,t,pieton)=>{for(const m of L)m.mesh.visible=v&&Math.hypot(x-m.ox,z-m.oz,h)<7;if(etals){const g=etals.gr;if(v)etals.maj(x,z,h);else g.visible=false;if(passants&&g.visible)passants.maj(x-g.position.x,z-g.position.z,h,t,pieton)}}};
}
