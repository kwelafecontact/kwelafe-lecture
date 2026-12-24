// Les clients qui marchent dans le marché couvert de Mamoudzou (modèles et chemins : outils/carte-mayotte/marcheurs.py, rangés dans passants.png).
// creerFoule : le calcul seul, en mètres dans le repère de la halle (x est, y nord), sans three.js : il se teste sous Node. creerPassants : le dessin.
// Chacun tient sa droite, s'arrête devant un étal, repart, laisse passer, s'écarte du marcheur et fait demi-tour s'il reste bloqué. Personnes inventées, trajets imaginés.
// La marche se calcule sur la carte graphique : jambes, bras et bas de robe tournent autour de leur articulation. Le pas suit la distance parcourue, jamais le temps : le pied posé ne glisse pas.
const TAU=Math.PI*2,borne=(v,a,b)=>v<a?a:v>b?b:v,ecart=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI};
export const tri=f=>Math.asin(.985*Math.sin(f))/1.3974;      // aller et retour presque régulier de la jambe : au sol, elle recule à la vitesse du corps
export const PAS={robe:.27,pantalon:.36,hanche:.83};           // angle de la jambe (radians) et hauteur de la hanche (mètres, pour une taille de 1)
export function creerFoule(P,o={}){
  let g=(o.graine||976)>>>0;const hasard=()=>{g=g+0x6D2B79F5|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const N=P.voies,A=P.passages.map(([a,b],n)=>{const x=N[b][0]-N[a][0],y=N[b][1]-N[a][1],l=Math.hypot(x,y);return{a,b,l,x:x/l,y:y/l,arr:P.arrets.filter(q=>q[0]===n).map(q=>({s:q[1],c:q[2],pris:null}))}});
  const VOI=N.map((_,n)=>A.map((e,k)=>e.a===n?[k,1]:e.b===n?[k,-1]:null).filter(Boolean)),VOIE=.34,VUE=5,G=[],DEB=o.debout||[];
  // un point de la ligne suivie : passage e dans le sens d, à s mètres du départ, décalé de q vers la droite
  const lieu=(e,d,s,q)=>{const E=A[e],n=N[d>0?E.a:E.b],x=E.x*d,y=E.y*d;return[n[0]+x*s+y*q,n[1]+y*s-x*q]};
  const suite=(e,d)=>{const E=A[e],n=d>0?E.b:E.a,V=VOI[n].filter(v=>v[0]!==e);return V.length?V[Math.floor(hasard()*V.length)]:[e,-d]};
  function entrer(w,e,d,s){w.e=e;w.d=d;w.s=s;w.suiv=suite(e,d);if(w.arr){w.arr.pris=null;w.arr=null}
    envie(w,.8)}
  // l'envie de s'arrêter plus loin, à sa droite, devant un étal que personne ne regarde déjà
  function envie(w,p){if(hasard()>p)return;const E=A[w.e],L=E.arr.filter(q=>!q.pris&&q.c*w.d>0&&(w.d>0?q.s:E.l-q.s)>w.s+2);if(L.length){w.arr=L[Math.floor(hasard()*L.length)];w.arr.pris=w}}
  const total=A.reduce((a,e)=>a+e.l,0);
  P.qui.forEach((q,i)=>{const w={i,q,o:VOIE,v:0,k:0,ph:hasard()*TAU,vmax:.62+.26*hasard(),t:0,bloc:0,cote:hasard()<.5?1:-1,pat:2.4+2*hasard(),arr:null,arret:false,vu:1,robe:/c[024]/.test(q),taille:o.taille&&o.taille[q]||1};
    for(let n=0;n<200;n++){let r=(i+hasard())/P.qui.length*total,e=0;if(n>40)r=hasard()*total;while(r>A[e].l&&e<A.length-1){r-=A[e].l;e++}const d=hasard()<.5?1:-1,p=lieu(e,d,r,VOIE);if(G.some(v=>Math.hypot(v.x-p[0],v.y-p[1])<1.3))continue;w.x=p[0];w.y=p[1];w.a=Math.atan2(A[e].y*d,A[e].x*d);entrer(w,e,d,r);break}G.push(w)});
  // une image : dt en secondes ; j : le marcheur [x, y], ou rien
  function un(dt,j){for(const w of G){const E=A[w.e],long=E.l;
      if(w.arret){if(j&&Math.hypot(j[0]-w.x,j[1]-w.y)<.8)w.t=Math.min(w.t,.5);w.t-=dt;const c=Math.atan2(-E.x*w.d,E.y*w.d)+w.biais,r=ecart(c-w.a);w.a+=borne(r,-2.2*dt,2.2*dt);w.v=0;w.k+=((Math.abs(r)>.25?.3:0)-w.k)*Math.min(1,dt*6);if(Math.abs(r)>.25)w.ph+=dt*4;if(w.t<0){w.arret=false;w.arr.pris=null;w.arr=null;envie(w,.5)}continue}
      const sA=w.arr?(w.d>0?w.arr.s:long-w.arr.s):1e9;
      // ce qu'il y a devant : on suit, on s'écarte, on attend
      const hx=Math.cos(w.a),hy=Math.sin(w.a);let v=w.vmax,dev=0,gene=false,presse=false;
      const voir=(x,y,vx,vy,R,moi)=>{const u=x-w.x,z=y-w.y,f=u*hx+z*hy,c=u*hy-z*hx;if(f<-.15||f>(moi?VUE:1.9)||Math.abs(c)>R)return;const meme=vx*hx+vy*hy>.15;if(meme&&!moi)v=Math.min(v,Math.max(0,(vx*hx+vy*hy)*borne((f-.6)/.4,0,1.2)));else{dev+=(Math.abs(c)<.06?w.cote:c>0?-1:1)*(R-Math.abs(c))*borne(((moi?VUE:1.9)-f)/.9,0,1);if(moi)presse=true;if(Math.abs(c)<R-.12)v=Math.min(v,w.vmax*borne((f-(moi?.75:.55))/.7,0,1))}if(f<1)gene=true};
      for(const q of G)if(q!==w)voir(q.x,q.y,Math.cos(q.a)*q.v,Math.sin(q.a)*q.v,.54);if(j)voir(j[0],j[1],0,0,.70,true);
      for(const q of DEB){const u=q[0]-w.x,z=q[1]-w.y,f=u*hx+z*hy,c=u*hy-z*hx;if(f>-.2&&f<1.3&&Math.abs(c)<.60)dev+=(c>0?-1:1)*(.60-Math.abs(c))}      // ceux qui restent debout
      const but=sA-w.s<1.5&&sA<1e8?VOIE+(.92-VOIE)*borne((w.s-sA+1.5)/1.1,0,1):borne(VOIE+dev,-.45,.43);const lat=presse?1.5:.7;w.o+=borne(but-w.o,-lat*dt,lat*dt);   // le marcheur trotte : on le voit venir de loin et on se range vite
      // viser un point 80 cm plus loin sur la ligne, ou sur la suivante : les coins s'arrondissent
      const s=w.s+.8;let p;if(s<=long||w.suiv[0]===w.e)p=lieu(w.e,w.d,Math.max(s,Math.min(s,long)+.3),w.o);      // au fond d'une impasse on va au bout, puis on se retourne
        else p=lieu(w.suiv[0],w.suiv[1],s-long,w.o);
      const c=Math.atan2(p[1]-w.y,p[0]-w.x),r=ecart(c-w.a);w.a+=borne(r,-2.6*dt,2.6*dt);v*=Math.max(0,Math.cos(r))**1.5;if(sA<1e8)v=Math.min(v,.12+Math.max(0,sA-w.s)*.9);w.v+=borne(v-w.v,-2.4*dt,1.2*dt);if(w.v<.02&&v<.02)w.v=0;
      let nx=w.x+Math.cos(w.a)*w.v*dt,ny=w.y+Math.sin(w.a)*w.v*dt;
      // jamais plus près que l'épaisseur d'une personne
      const serre=(x,y,m)=>{const d0=Math.hypot(x-w.x,y-w.y);return d0<m+.3&&Math.hypot(x-nx,y-ny)<Math.min(m,d0)};
      if(G.some(q=>q!==w&&serre(q.x,q.y,.50))||j&&serre(j[0],j[1],.62)){nx=w.x;ny=w.y;w.v=0;gene=true}
      const fait=Math.hypot(nx-w.x,ny-w.y);w.x=nx;w.y=ny;
      const Am=(w.robe?PAS.robe:PAS.pantalon),k=w.v>.03?.45+.55*Math.min(1,w.v/w.vmax):0;w.k+=(k-w.k)*Math.min(1,dt*5);w.ph=(w.ph+fait/(.68*PAS.hanche*w.taille*Am*Math.max(.35,w.k)))%TAU;
      const n=N[w.d>0?E.a:E.b];w.s=(w.x-n[0])*E.x*w.d+(w.y-n[1])*E.y*w.d;
      if(sA<1e8&&w.s>sA-.06){w.arret=true;w.t=5+11*hasard();w.biais=(hasard()-.5)*.7;continue}
      if(w.s>long-.35){const[e,d]=w.suiv,F=A[e],m=N[d>0?F.a:F.b];entrer(w,e,d,(w.x-m[0])*F.x*d+(w.y-m[1])*F.y*d);continue}
      if(gene&&w.v<.08){w.bloc+=dt;if(w.bloc>1.1&&w.bloc-dt<=1.1)w.cote=-w.cote;if(w.bloc>w.pat){w.bloc=0;w.o=-w.o;entrer(w,w.e,-w.d,long-w.s)}}else w.bloc=Math.max(0,w.bloc-dt*2)}}
  return{G,A,N,pas(dt,j){for(let t=Math.min(dt,.5);t>1e-6;t-=.05)un(Math.min(t,.05),j)},pres:(x,y,m)=>G.some(w=>Math.abs(w.x-x)<m&&Math.abs(w.y-y)<m)};
}
// ---------- le dessin : six personnes, deux finesses, une seule matière
const TETE=`attribute vec4 aM;attribute vec2 aN;attribute vec3 aI;varying float vVu;
void kwRot(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);vec2 q=p.yz-c;p.yz=c+vec2(q.x*k-q.y*s,q.x*s+q.y*k);n.yz=vec2(n.y*k-n.z*s,n.y*s+n.z*k);}
float kwTri(float f){return asin(.985*sin(f))/1.3974;}
void kwPas(inout vec3 p,inout vec3 n){float c=aM.x,k=aI.y,f=aI.x+((c>3.5&&c<5.5)||(c>7.5&&c<9.5)?3.14159265:0.),t=kwTri(f);bool bout=mod(c,2.)>.5;
  if(c>1.5&&c<5.5){float a=aM.w*k*t,b=aM.w*k*max(0.,cos(f))*(aM.w<.3?1.3:2.4)+.03;if(bout){kwRot(p,n,vec2(.055,0.),(a-b)*.9*smoothstep(.13,.06,p.y));kwRot(p,n,aN,b);}kwRot(p,n,aM.yz,-a);}
  else if(c>5.5&&c<9.5){float a=-aM.w*k*t;if(bout)kwRot(p,n,aN,-aM.w*k*(.55-.45*t));kwRot(p,n,aM.yz,-a);}
  else if(c>9.5){float h=max(0.,aM.y-p.y),s=clamp(p.x/.15,-1.,1.);s*=1.5-.5*s*s;p.z+=s*h*sin(aM.w*k*t)-.05*h*k;}
  if(c>.5&&c<1.5||c>5.5&&c<9.5){float a=.07*k*kwTri(aI.x),s=sin(a),q=cos(a);p.xz=vec2(p.x*q+p.z*s,p.z*q-p.x*s);n.xz=vec2(n.x*q+n.z*s,n.z*q-n.x*s);}}
`;
const CODE={hanches:0,buste:1,tete:1,chale:1,cuisse_g:2,jambe_g:3,cuisse_d:4,jambe_d:5,bras_g:6,avant_g:7,bras_d:8,avant_d:9,salouva:10};
export async function creerPassants({T,debout,mergeGeometries,GENRE,mat,gl,gr,paquet,fichier='passants.png'}){
  const B=await paquet(fichier),t=4+B.getUint32(0,true),D=JSON.parse(new TextDecoder().decode(new Uint8Array(B.buffer,B.byteOffset+4,t-4))),lire=id=>new Uint8Array(B.buffer,B.byteOffset+t+D[id][0],D[id][1]).slice();
  const P=JSON.parse(new TextDecoder().decode(lire('plan'))),sc=(await gl.parseAsync(lire('gens').buffer,'')).scene,M={},taille={};sc.updateMatrixWorld(true);
  // la matière est celle des étals ; on y ajoute la marche, et l'effacement de qui passe entre la caméra et le marcheur
  const avant=mat.onBeforeCompile;mat.onBeforeCompile=s=>{avant(s);s.vertexShader=TETE+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(normal),kwQ=aP;kwPas(kwQ,objectNormal);vVu=aI.z;').replace('#include <begin_vertex>','vec3 transformed=kwQ*.001;');
    s.fragmentShader='varying float vVu;\n'+s.fragmentShader.replace('#include <color_fragment>','if(vVu<.98){vec2 q=floor(mod(gl_FragCoord.xy,4.));float e=mod(q.x*5.+q.y*7.+floor(q.y*.5)*2.,16.);if((e+.5)/16.>vVu)discard;}\n#include <color_fragment>')};
  for(const r of sc.children){const u=r.userData;if(!u.nom)continue;const m=u.taille,H=.83*m,A=[],piv={};taille[u.nom.slice(2)]=m;r.traverse(o=>{if(o.isMesh||o.userData.piece){let q=o;while(q&&!q.userData.piece)q=q.parent;if(q)piv[q.userData.piece]=q.getWorldPosition(new T.Vector3())}});
    r.traverse(o=>{if(!o.isMesh)return;let q=o;while(!q.userData.piece)q=q.parent;let n=q.userData.piece;if(n==='cabas')n='avant_'+(q.getWorldPosition(new T.Vector3()).x>0?'g':'d');let c=CODE[n];if(u.robe&&n==='hanches')c=10;const d=/_d$/.test(n)?'d':'g',G=o.geometry.clone().applyMatrix4(o.matrixWorld),p=G.attributes.position,N=G.attributes.normal,k=p.count;
      const v=c>1&&c<6||c===10?[H,0,u.robe?PAS.robe:PAS.pantalon]:c>5&&c<10?[piv['bras_'+d].y,piv['bras_'+d].z,u.fixe===d?.03:u.robe?.24:.42]:[0,0,0];if(c>5&&c<10&&!u.fixe&&piv.cabas&&piv.cabas.x>0===(d==='g'))v[2]*=.4;const w=c===3||c===5?piv['jambe_'+d]:c===7||c===9?piv['avant_'+d]:null,W=new Float32Array(k*3),F=new Float32Array(k*4),C=new Float32Array(k*3),X=new Float32Array(k*4),Y=new Float32Array(k*2),b=o.material.color,e=GENRE[o.material.name[0]]||0;
      for(let i=0;i<k;i++){W.set([p.getX(i)/1000,p.getY(i)/1000,p.getZ(i)/1000],i*3);F.set([N.getX(i),N.getY(i),N.getZ(i),e],i*4);C.set([b.r,b.g,b.b],i*3);X.set([c,...v],i*4);if(w)Y.set([w.y,w.z],i*2)}
      const h=new T.BufferGeometry();h.setAttribute('aP',p);h.setAttribute('aG',new T.BufferAttribute(F,4));h.setAttribute('position',new T.BufferAttribute(W,3));h.setAttribute('normal',N);h.setAttribute('color',new T.BufferAttribute(C,3));h.setAttribute('aM',new T.BufferAttribute(X,4));h.setAttribute('aN',new T.BufferAttribute(Y,2));h.setIndex(G.index);A.push(h)});
    const n=P.qui.filter(q=>q===u.nom.slice(2)).length,geo=mergeGeometries(A),I=new T.InstancedBufferAttribute(new Float32Array(n*3),3);I.setUsage(T.DynamicDrawUsage);geo.setAttribute('aI',I);const q=new T.InstancedMesh(geo,mat,n);q.instanceMatrix.setUsage(T.DynamicDrawUsage);q.count=0;q.frustumCulled=false;q.receiveShadow=true;gr.add(q);M[u.nom]={q,I}}
  const F=creerFoule(P,{taille,debout:debout(P.ote)}),X=new T.Matrix4(),oeil=new T.Vector3(),V=new T.Vector3();let tA=null;for(const n in M)M[n].q.onBeforeRender=(_,__,c)=>oeil.copy(c.position);
  // x, z : l'endroit regardé, dans le repère de la halle (km) ; pieton : c'est le marcheur
  function maj(x,z,h,t,pieton){const dt=tA===null?0:borne(t-tA,0,.25);tA=t;const j=pieton?[x*1000,-z*1000]:null;if(dt)F.pas(dt,j);for(const n in M)M[n].q.count=0;
    const cx=(oeil.x-gr.position.x)*1000,cy=-(oeil.z-gr.position.z)*1000;
    for(const w of F.G){const d=Math.hypot(w.x/1000-x,-w.y/1000-z,h>.012?h:0);if(d>.09)continue;
      if(j){const ux=cx-j[0],uy=cy-j[1],l=ux*ux+uy*uy||1,f=borne(((w.x-j[0])*ux+(w.y-j[1])*uy)/l,0,1),e=Math.hypot(j[0]+ux*f-w.x,j[1]+uy*f-w.y),v=f>.12&&e<.55||Math.hypot(cx-w.x,cy-w.y)<.7?.16:1;w.vu+=borne(v-w.vu,-dt*5,dt*3)}else w.vu=1;
      const m=M[(d<.015?'m_':'n_')+w.q],i=m.q.count++,Am=(w.robe?PAS.robe:PAS.pantalon)*w.k,c=Math.atan2(Math.cos(w.a),-Math.sin(w.a)),b=-.012*w.k*Math.cos(w.ph);
      X.makeRotationY(c).setPosition((w.x+Math.cos(c)*b)/1000,-PAS.hanche*w.taille*(1-Math.cos(Am*tri(w.ph)))/1000,-(w.y+Math.sin(c)*b)/1000);m.q.setMatrixAt(i,X);m.I.setXYZ(i,w.ph,w.k,w.vu)}
    for(const n in M){const m=M[n];m.q.visible=m.q.count>0;if(m.q.count){m.q.instanceMatrix.needsUpdate=true;m.I.needsUpdate=true}}}
  return{F,P,M,maj,pres:(x,y)=>F.pres(x,y,.27),compte(){let n=0;for(const k in M)n+=M[k].q.count*M[k].q.geometry.index.count/3;return Math.round(n)}};
}
