import * as T from './lib/kwworld-marcheur/three-kw.js';
// Oiseaux de La Réunion modelés à l'échelle réelle les uns par rapport aux autres.
// Les mesures (en cm) viennent du cœur KwFX (VOL.OISEAUX) ; 1 cm réel = KM_CM km dans le jeu, pour toutes les espèces.
export const KM_CM=.000092;
const k=KM_CM;
const P0=[[-16,.5,.5,0],[-12,1.5,1.4,0],[-6,2.7,2.6,.1],[0,3.4,3.3,.2],[5,3.2,3.1,.3],[8,2.4,2.5,.5],[11,2.1,2.2,.7],[14,1.95,2.05,.8],[16.5,1.4,1.5,.6],[18.3,.5,.5,.2]];
const L0=34.3;
const rgb=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function geo(pos,col,idx){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;}
function loft(secs,cotes,colFn){const pos=[],col=[],idx=[],z0=secs[0][0],z1=secs[secs.length-1][0];
 secs.forEach(([z,rx,ry,y0])=>{for(let i=0;i<cotes;i++){const a=i/cotes*Math.PI*2;pos.push(Math.cos(a)*rx*k,(y0||0)*k+Math.sin(a)*ry*k,z*k);const c=colFn((z-z0)/(z1-z0),Math.sin(a));col.push(c[0],c[1],c[2]);}});
 for(let s=0;s<secs.length-1;s++)for(let i=0;i<cotes;i++){const a=s*cotes+i,b=s*cotes+(i+1)%cotes,c2=(s+1)*cotes+i,d=(s+1)*cotes+(i+1)%cotes;idx.push(a,c2,b,b,c2,d);}
 const n0=pos.length/3,nf=secs.length-1;pos.push(0,(secs[0][3]||0)*k,z0*k);col.push(...colFn(0,0));pos.push(0,(secs[nf][3]||0)*k,z1*k+.0001);col.push(...colFn(1,0));
 for(let i=0;i<cotes;i++){idx.push(n0,i,(i+1)%cotes);idx.push(n0+1,nf*cotes+(i+1)%cotes,nf*cotes+i);}
 return geo(pos,col,idx);}
export function creerEspece(S){
 const f=S.Lb/L0,w=f*(S.trapu||1);
 const secs=P0.map(([z,rx,ry,y0])=>[z*f,rx*w,ry*w,y0*f]);
 const zmin=secs[0][0],zmax=secs[secs.length-1][0];
 const cDos=rgb(S.dos),cVentre=rgb(S.ventre),cTete=rgb(S.tete),cGorge=rgb(S.gorge||S.tete),cPoitrine=rgb(S.poitrine||S.ventre);
 const matVC=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});
 const mat=(h,r=.7)=>new T.MeshStandardMaterial({color:h,roughness:r});
 const matQ=new T.MeshStandardMaterial({color:S.queueC,roughness:.85,side:T.DoubleSide});
 const colCorps=(t,sa)=>{let c=cDos;const bas=sm(.15,-.55,sa);c=mix(c,cVentre,bas);c=mix(c,cPoitrine,bas*sm(.45,.7,t)*(1-sm(.74,.8,t)));const tete=sm(.66,.76,t);c=mix(c,mix(cTete,cGorge,bas),tete);return c;};
 const bird=new T.Group(),corps=new T.Group();bird.add(corps);
 corps.add(new T.Mesh(loft(secs,12,colCorps),matVC));
 // tête : bec, œil, anneau, sourcil, huppe
 const tz=zmax-4.5*f,ty=(.8)*f,hr=1.95*w;
 const bl=S.bec.l,bec=new T.Mesh(new T.ConeGeometry(S.bec.r*k,bl*k,7),mat(S.bec.c,.5));bec.rotation.x=Math.PI/2+(S.bec.courbe||.05);bec.position.set(0,(ty-.2*f)*k,(zmax-.3*f+bl/2)*k);corps.add(bec);
 if(S.bec.crochet){const h=new T.Mesh(new T.SphereGeometry(S.bec.r*.9*k,6,5),mat(S.bec.c,.5));h.position.set(0,(ty-.55*f)*k,(zmax-.3*f+bl)*k);corps.add(h);}
 for(const c of [1,-1]){
  const oeil=new T.Mesh(new T.SphereGeometry(.55*Math.max(.7,f)*k*(S.oeilR||1),8,6),mat(S.oeil||'#101214',.3));oeil.position.set(c*(hr*.88)*k,(ty+.35*f)*k,(tz+2*f)*k);corps.add(oeil);
  if(S.anneau){const a=new T.Mesh(new T.SphereGeometry(.95*Math.max(.8,f)*k*(S.anneauR||1),10,7),mat(S.anneau,.6));a.scale.set(.45,1,1);a.position.set(c*(hr*.84)*k,(ty+.35*f)*k,(tz+2*f)*k);corps.add(a);}
  if(S.sourcil){const a=new T.Mesh(new T.SphereGeometry(1*k,6,5),mat(S.sourcil,.8));a.scale.set(.3*Math.max(.8,f),.35*Math.max(.8,f),3.4*f);a.position.set(c*(hr*.8)*k,(ty+1.1*f)*k,(tz+1.6*f)*k);corps.add(a);}
  if(S.masque){const a=new T.Mesh(new T.SphereGeometry(1*k,8,6),mat(S.masque,.7));a.scale.set(.3,1.05,3.6*f);a.position.set(c*(hr-.1)*k,(ty+.15)*k,(tz+1*f)*k);corps.add(a);}
 }
 if(S.huppe){const h=new T.Mesh(new T.ConeGeometry(1.1*w*k,S.huppe*k,6),mat(S.tete,.8));h.position.set(0,(ty+hr*.9+S.huppe*.35)*k,(tz-1.2*f)*k);h.rotation.x=-.5;corps.add(h);}
 // queue : éventail court, ou longues plumes centrales
 {const q=S.queueL,qw=S.queueW,pos=[0,0,0],idx=[];const pts=[[-.6*w,0],[-qw/2,-q*.85],[0,-q],[qw/2,-q*.85],[.6*w,0]];pts.forEach(([x,z])=>pos.push(x*k,0,(zmin+z)*k));pos[2]=zmin*k+.00005;for(let i=1;i<pts.length;i++)idx.push(0,i,i+1);
  corps.add(new T.Mesh(geo(pos,null,idx),matQ));}
 const rub=[];
 if(S.rubans){for(const [x,lg] of [[.5,S.rubans.l],[-.5,S.rubans.l*.92]]){const N=12,pos=[],idx=[];for(let i=0;i<=N;i++){const t=i/N,wd=(S.rubans.w*Math.pow(1-t,.5)+.05)*k,z=-t*lg*k,y=-1.6*t*t*k;pos.push(-wd,y,z,wd,y,z);}
   for(let i=0;i<N;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
   const p=new T.Group();p.position.set(x*k,0,(zmin-.3)*k);p.add(new T.Mesh(geo(pos,null,idx),new T.MeshStandardMaterial({color:S.rubans.c,roughness:.8,side:T.DoubleSide})));corps.add(p);rub.push(p);}}
 // pattes : repliées en vol, tendues quand l'oiseau est posé
 const pattes=[];const hauteurPattes=S.patte;
 for(const c of [1,-1]){const hip=new T.Group();hip.position.set(c*1.4*w*k,-2.4*w*k,(-1.5*f)*k);
  const jambe=new T.Mesh(new T.CylinderGeometry(.28*Math.max(.7,f)*k,.22*Math.max(.7,f)*k,S.patte*k,5),mat(S.patteC,.7));jambe.position.y=-S.patte/2*k;hip.add(jambe);
  const pied=new T.Mesh(new T.BoxGeometry(.9*Math.max(.8,f)*k,.2*k,Math.max(1.6,S.patte*.35)*k),mat(S.patteC,.7));pied.position.set(0,-S.patte*k,(Math.max(1.6,S.patte*.35)*.35)*k);hip.add(pied);
  hip.rotation.x=-1.45;corps.add(hip);pattes.push(hip);}
 // ailes : lentille mince, deux surfaces, pointe plus ou moins fine
 const L=S.aile,CH=S.corde,BA=S.balayage,epx=2.4*w+.5,epy=1*f,epz=1.5*f;
 const leZ=u=>epz+.12*CH+.28*CH-BA*Math.pow(u,1.7);
 const chord=u=>CH*(1-S.pointe*Math.pow(u,1.5));
 const cTop=rgb(S.ailes),cUnder=rgb(S.dessous),cPrim=rgb(S.prim);
 function aileGeo(cote,u0,u1,dessus){const NU=Math.max(3,Math.round(22*(u1-u0))),NS=6,pos=[],col=[],idx=[],x0=u0*L;
  for(let i=0;i<=NU;i++){const u=u0+(u1-u0)*i/NU;for(let j=0;j<=NS;j++){const s=j/NS,z=leZ(u)-chord(u)*s,ep=(.11*CH*(1-u)+.15)*.5*4*s*(1-s),y=(dessus?1:-1)*ep+(dessus?.04:-.04);
    pos.push(cote*(u*L-x0)*k,y*k,z*k);
    let c=dessus?cTop:cUnder;
    const pr=sm(S.primU-.06,S.primU+.06,u+(s-.5)*.1);
    c=mix(c,cPrim,pr*(dessus?1:S.primDessous));
    if(S.bord&&s>.85)c=mix(c,cPrim,.5);
    col.push(c[0],c[1],c[2]);}}
  for(let i=0;i<NU;i++)for(let j=0;j<NS;j++){const a=i*(NS+1)+j,b=a+1,c2=a+NS+1,d=c2+1;if((cote>0)===dessus)idx.push(a,b,c2,b,d,c2);else idx.push(a,c2,b,b,c2,d);}
  return geo(pos,col,idx);}
 function aile(cote){const g=new T.Group();g.position.set(cote*epx*k,epy*k,0);const ub=S.coude;
  g.add(new T.Mesh(aileGeo(cote,0,ub,true),matVC),new T.Mesh(aileGeo(cote,0,ub,false),matVC));
  const hand=new T.Group();hand.position.set(cote*ub*L*k,0,0);g.add(hand);
  hand.add(new T.Mesh(aileGeo(cote,ub,1,true),matVC),new T.Mesh(aileGeo(cote,ub,1,false),matVC));
  g.userData.hand=hand;return g;}
 const aG=aile(1),aD=aile(-1);corps.add(aG,aD);
 corps.userData.pailles=rub;
 // pose : 0 = en vol, 1 = posé (ailes repliées le long du corps, pattes tendues)
 function pose(v){for(const [a,c] of [[aG,1],[aD,-1]]){a.rotation.y=c*1.42*v;a.userData.hand.rotation.y=c*.28*v;a.userData.hand.rotation.z=-c*.25*v;if(v>.01)a.rotation.z=-c*.45*v;}
  pattes.forEach(h=>{h.rotation.x=-1.45*(1-v);});}
 return {bird,corps,aileG:aG,aileD:aD,pose,pattes,hauteurSol:(S.patte+2.4*w+.5)*k,especeId:S.id};
}

// Fiches de forme et de couleur (cm). Les tailles totales sont celles de VOL.OISEAUX ; Lb = tête + corps, sans la queue.
export const SPECS={
 papangue:{id:'papangue',Lb:33,trapu:.9,queueL:22,queueW:12,aile:58,corde:19,balayage:10,coude:.5,pointe:.55,primU:.8,primDessous:1,bord:true,
  ailes:'#7d8187',dessous:'#f1efea',prim:'#1e2023',dos:'#6a6e74',ventre:'#efece5',tete:'#26272a',gorge:'#cfcfd0',queueC:'#8d9096',oeil:'#e7c93a',
  bec:{l:3.2,r:.9,c:'#1f2124',crochet:true,courbe:.35},patte:8.5,patteC:'#e6c13a'},
 petrel:{id:'petrel',Lb:28,trapu:1,queueL:10,queueW:8,aile:44,corde:8,balayage:13,coude:.45,pointe:.88,primU:.5,primDessous:.8,bord:true,
  ailes:'#2f3338',dessous:'#f2f3f3',prim:'#202327',dos:'#2f333a',ventre:'#f4f4f2',tete:'#2a2d33',gorge:'#f1f1ef',queueC:'#34383e',
  bec:{l:3,r:.9,c:'#1a1c1f',crochet:true},patte:3.5,patteC:'#e9a9a0'},
 merle:{id:'merle',Lb:15,trapu:1.05,queueL:7.5,queueW:5,aile:13,corde:7,balayage:3,coude:.5,pointe:.45,primU:.85,primDessous:.6,
  ailes:'#5a4a40',dessous:'#7b6b60',prim:'#3d3029',dos:'#6a5a4e',ventre:'#8a7b6f',tete:'#16161a',gorge:'#16161a',queueC:'#4a3c33',
  bec:{l:2,r:.55,c:'#e8672a'},huppe:1.8,patte:2.8,patteC:'#e8672a'},
 tectec:{id:'tectec',Lb:9,trapu:1.3,queueL:3.5,queueW:3.5,aile:7,corde:4,balayage:1.5,coude:.5,pointe:.4,primU:.85,primDessous:.3,
  ailes:'#4a3a32',dessous:'#d9cdb8',prim:'#2e2420',dos:'#463830',ventre:'#e7dcc6',poitrine:'#c97a4c',tete:'#1d1b1b',queueC:'#2e2623',sourcil:'#f4efe6',
  bec:{l:1.1,r:.3,c:'#1a1a1a'},patte:2,patteC:'#1a1a1a'},
 zoizo:{id:'zoizo',Lb:8,trapu:1.2,queueL:3.2,queueW:3,aile:5.5,corde:3.5,balayage:1,coude:.5,pointe:.4,primU:.85,primDessous:.3,
  ailes:'#8f958f',dessous:'#d6d3c8',prim:'#6e736e',dos:'#a7aca6',ventre:'#d9d6cb',tete:'#a7aca6',queueC:'#7d827d',anneau:'#fbfbf8',
  bec:{l:1,r:.28,c:'#3a3d3d'},patte:1.8,patteC:'#8a8f8c'},
 vierge:{id:'vierge',Lb:11,trapu:1,queueL:7,queueW:4,rubans:{l:14,w:.5,c:'#c4602a'},aile:11,corde:5.5,balayage:2,coude:.5,pointe:.45,primU:.85,primDessous:.3,
  ailes:'#b5592b',dessous:'#d98a5a',prim:'#8a431f',dos:'#c0602b',ventre:'#cf7a47',tete:'#1b2342',gorge:'#1b2342',queueC:'#b5592b',anneau:'#4fa6d8',
  bec:{l:1.7,r:.5,c:'#6a9fcb'},huppe:2,patte:1.8,patteC:'#7d8fa0'}
};
