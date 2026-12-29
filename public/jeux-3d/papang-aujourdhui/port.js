// Port de Sainte-Marie, Mapérine (29 déc. 2026) : digues, bassins, quais et pontons, sans bateau. ?port=0 pour revoir l'avant.
// Relief d'un point par mètre et blocs posés d'après le laser (outils/papang-aujourdhui/port/sol_port.py, donnees/port-sm.png) ; ouvrages modelés dans Blender (port_sm.py), rangés dans modeles.png.
// Repère du fichier : mètres autour de o, x vers l'est, y vers le nord. Le jeu compte en kilomètres, z vers le sud.
const PRES=.32,CASE=120; // km : au-delà, blocs simplifiés ; m : côté d'un paquet de blocs
export async function lirePort(base,paquet){
  if(/[?&]port=0/.test(location.search))return null;
  let v;try{v=await paquet(base+'port-sm.png')}catch(e){console.warn('port',e);return null}
  const nt=v.getUint32(0,true),B=v.buffer,o=v.byteOffset+4,J=JSON.parse(new TextDecoder().decode(new Uint8Array(B,o,nt))),{n,m,x0,y0}=J.nappe,N=n*m,lo=new Uint8Array(B,o+nt,N),hi=new Uint8Array(B,o+nt+N,N);let p=4+nt+2*N;
  const H=new Float32Array(N).fill(NaN),SOUS=new Uint8Array(N);for(let j=0;j<m;j++){let s=0;for(let i=0;i<n;i++){const k=j*n+i,d=lo[k]|hi[k]<<8;s=(s+d)&65535;if(s){H[k]=((s&8191)-1)/200-3;SOUS[k]=s>>13}}} // SOUS : 1, sous un sol modelé, rien n'est dessiné ; 2, la nappe passe 15 cm dessous
  const MA=[];for(let i=0;i<J.mailles;i++,p+=8)MA.push([v.getInt16(p,true),v.getInt16(p+2,true),v.getInt16(p+4,true),v.getInt16(p+6,true)]);
  const BL=[];for(let i=0;i<J.blocs;i++,p+=12)BL.push([v.getInt16(p,true)/50,v.getInt16(p+2,true)/50,v.getInt16(p+4,true)/100,v.getUint8(p+6)/50,v.getUint8(p+7)/128*Math.PI,(v.getUint8(p+8)-128)/80,(v.getUint8(p+9)-128)/80,v.getUint8(p+10),v.getUint8(p+11)/255]);
  const [ox,oz]=J.o,loc=(x,z)=>[(x-ox)*1000,(oz-z)*1000],hors=(a,b)=>a<x0||b>y0||a>x0+n-1||b<y0-m+1;
  const haut=(a,b)=>{if(hors(a,b))return NaN;const u=a-x0,w=y0-b,i=Math.min(n-2,u|0),j=Math.min(m-2,w|0),k=j*n+i,s=u-i,t=w-j,A=H[k],D=H[k+1],C=H[k+n],E=H[k+n+1];return s+t<=1?A+s*(D-A)+t*(C-A):E+(1-s)*(C-E)+(1-t)*(D-E)};
  const boite=q=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<q.length;i+=2){a=Math.min(a,q[i]);c=Math.max(c,q[i]);b=Math.min(b,q[i+1]);d=Math.max(d,q[i+1])}return[a,b,c,d]};
  const dans=(P,a,b)=>{const B=P.b;if(a<B[0]||b<B[1]||a>B[2]||b>B[3])return false;const q=P.q;let r=false;for(let i=0,j=q.length-2;i<q.length;j=i,i+=2)if((q[i+1]>b)!==(q[j+1]>b)&&a<(q[j]-q[i])*(b-q[i+1])/(q[j+1]-q[i+1])+q[i])r=!r;return r};
  const MAR=J.marche.map(([q,z,ax,ay])=>({q,b:boite(q),z,ax,ay})),CO=J.corps.map(([q,z0,z1])=>({q,b:boite(q),z0,z1})),PL=J.plats.map(q=>({q,b:boite(q)}));
  // blocs par cases de 4 m : on ne les traverse pas, et rien ne pousse dessus
  const GB=new Map();BL.forEach(b=>{const k=Math.floor(b[0]/4)*4096+Math.floor(b[1]/4);let l=GB.get(k);if(!l)GB.set(k,l=[]);l.push(b)});
  const presBloc=(a,b,f,cubes)=>{const i=Math.floor(a/4),j=Math.floor(b/4);for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++)for(const q of GB.get((i+u)*4096+j+w)||[])if((!cubes||q[7]<3)&&Math.abs(q[0]-a)<q[3]*f&&Math.abs(q[1]-b)<q[3]*f)return true;return false};
  const etageM=(a,b,y)=>{let h=-9;for(const P of MAR)if(dans(P,a,b)){const z=P.z+P.ax*a+P.ay*b;if(z<=y+.45&&z>h)h=z}return h};
  let yj=0;const G=new Set();
  const port={J,o:J.o,bassin:(x,z)=>{const[a,b]=loc(x,z);return a>-138&&a<140&&b>-122&&b<80},
    // relief du jeu : ses points passent sous la nappe ; la mer et la terre sont remises à leur place
    corriger(FH,MER,VX){for(const[i,j,h,t]of MA){const k=j*VX+i;FH[k]=h/1e5;MER[k]=t;G.add(k)}},
    garde:k=>G.has(k),
    // places d'amarrage, pour poser des bateaux plus tard : x et z en km du jeu, cap de la proue (radians, comme E.cap), longueur et largeur en mètres. L'eau : LAMER.hauteur(x,z)
    places:()=>J.places.map(([a,b,c,l,w,n])=>({x:ox+a/1000,z:oz-b/1000,cap:Math.PI-c*Math.PI/180,l,w,ponton:n})),
    sol(x,z){const[a,b]=loc(x,z),h=haut(a,b);return h===h&&h>.4?(h+.05)/1000:-1},
    // les rues de la carte ne sont plus dessinées dans le port : quais, parkings et chemins des digues y sont modelés
    couvre(x,z){const[a,b]=loc(x,z),h=haut(a,b);return h===h},
    vide(x,z){const[a,b]=loc(x,z);if(hors(a,b))return false;const h=haut(a,b);if(h!==h)return a>-150&&a<140&&b<130&&b>-126&&!(b<-60&&b<-62-(a+60)*.33);return h<1.1||PL.some(q=>dans(q,a,b))||CO.some(q=>dans(q,a,b))||presBloc(a,b,1.1,true)||MAR.some(q=>dans(q,a,b))},
    // plusieurs niveaux : le marcheur garde celui où il est
    etage(x,z,y){yj=y*1000;const[a,b]=loc(x,z);if(hors(a,b))return 0;const h=etageM(a,b,yj);return h>-9?h/1000:0},
    bute(x,z){const[a,b]=loc(x,z);if(hors(a,b))return false;for(const q of CO)if(yj>q.z0-.3&&yj<q.z1-.25&&dans(q,a,b))return true;const e=etageM(a,b,yj);if(e>-9)return false;const h=haut(a,b);
      if(yj<3&&(h!==h?a>-137&&a<126&&b<78&&b>-118:h<.62))return true;return h===h&&h>yj-3&&presBloc(a,b,.52,true)},
    // une nappe par dalle, avec la photo et le grain du sol de la dalle
    poser(T,d,{X0,Z0,LX,LZ,DX,DZ}){const s=d.pas<4?1:3;if(d.port&&d.portS===s)return;const iA=Math.max(0,Math.ceil((d.x-ox)*1000-x0)),iB=Math.min(n-1,Math.ceil((d.x+LX-ox)*1000-x0)),jA=Math.max(0,Math.ceil(y0-(oz-d.z)*1000)),jB=Math.min(m-1,Math.ceil(y0-(oz-d.z-LZ)*1000));if(iA>=iB||jA>=jB)return;
      const P=[],Q=[],U=[],E=[],I=[],R=new Int32Array(N).fill(-1),som=(i,j)=>{const k=j*n+i;if(R[k]>=0)return R[k];const h=H[k],x=ox+(x0+i)/1000-d.x,z=oz-(y0-j)/1000-d.z,g=(a,b)=>{const y=i+a<0||j+b<0||i+a>=n||j+b>=m?NaN:H[k+a+b*n];return y===y?y:h},nx=(g(-s,0)-g(s,0))/(2*s),nz=(g(0,-s)-g(0,s))/(2*s),l=Math.hypot(nx,1,nz);P.push(x,(h-(SOUS[k]&2?.15:0))/1000,z);Q.push(nx/l,1/l,nz/l);U.push(x/LX,z/LZ);E.push((d.i+x/LX)/DX,(d.j+z/LZ)/DZ);return R[k]=P.length/3-1};
      for(let j=jA-jA%s;j<jB&&j+s<m;j+=s)for(let i=iA-iA%s;i<iB&&i+s<n;i+=s){const k=j*n+i;if(H[k]!==H[k]||H[k+s]!==H[k+s]||H[k+s*n]!==H[k+s*n]||H[k+s*n+s]!==H[k+s*n+s])continue;if(SOUS[k]&SOUS[k+s]&SOUS[k+s*n]&SOUS[k+s*n+s]&1)continue;const a=som(i,j),b=som(i+s,j),c=som(i,j+s),e=som(i+s,j+s);I.push(a,c,b,c,e,b)}
      if(!I.length)return;const F=new T.BufferGeometry(),f=(t,c)=>new T.BufferAttribute(new Float32Array(t),c);F.setAttribute('position',f(P,3));F.setAttribute('normal',f(Q,3));F.setAttribute('aA',f(new Array(P.length/3).fill(1),1));F.userData.pr=f(U,2);F.userData.en=f(E,2);F.userData.pr.garde=F.userData.en.garde=true;F.setAttribute('uv',F.userData.en);F.setIndex(I);F.computeBoundingSphere();
      if(d.port){d.port.geometry.dispose();d.port.geometry=F}else{d.port=new T.Mesh(F,d.sol.material);d.port.receiveShadow=true;d.port.name='port';d.sol.add(d.port)}d.portS=s},
    habiller(d,photo,mat){if(d.port){d.port.geometry.setAttribute('uv',photo?d.port.geometry.userData.pr:d.port.geometry.userData.en);d.port.material=mat}},
    // blocs des digues : un paquet par case de 120 m, une forme par paquet, tournée et teintée bloc par bloc
    blocs(T,sc,MOD,mat){const C=new Map(),L=[];for(const b of BL){const g=b[7]<3?0:1,k=g+'_'+Math.floor(b[0]/CASE)+'_'+Math.floor(b[1]/CASE);let l=C.get(k);if(!l)C.set(k,l=[]);l.push(b)}
      const o=new T.Object3D(),c=new T.Color();let f=0;o.rotation.order='YXZ';
      for(const l of C.values()){const g=l[0][7]<3?'cube-':'roche-',w=f++%3,cx=l.reduce((s,b)=>s+b[0],0)/l.length,cy=l.reduce((s,b)=>s+b[1],0)/l.length,M=['','-loin'].map((s,q)=>{const G=MOD['rue-port-'+g+w+s];if(!G)return null;const i=new T.InstancedMesh(G,mat,l.length);l.forEach((b,k)=>{o.position.set((b[0]-cx)/1000,b[2]/1000,(cy-b[1])/1000);o.rotation.set(b[5],b[4],b[6]);o.scale.setScalar(b[3]);o.updateMatrix();i.setMatrixAt(k,o.matrix);const t=.80+.36*b[8];i.setColorAt(k,c.setRGB(t,t*.99,t*(.94+.05*b[8])))});i.position.set(ox+cx/1000,0,oz-cy/1000);i.castShadow=!q;i.receiveShadow=true;i.computeBoundingSphere();i.visible=!!q;i.name='port-blocs';sc.add(i);return i});if(M[0]&&M[1])L.push([M,i=>i,cx,cy])}
      port.maj=(x,z,h)=>{const[a,b]=loc(x,z);for(const[M,,u,w]of L){const p=Math.hypot(u-a,w-b,h*1000)<PRES*1000;if(M[0].visible!==p){M[0].visible=p;M[1].visible=!p}}};return L.length}};
  return port;
}
