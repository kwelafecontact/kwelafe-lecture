import * as T from './lib/kwworld-marcheur/three-kw.js';
// Phaéton à bec jaune (Phaethon lepturus), le « paille-en-queue » de La Réunion, modelé d'après ses proportions réelles.
// Toutes les mesures (en cm) viennent du cœur KwFX (VOL.OISEAU) ; 1 cm = KM_CM kilomètres dans le monde du jeu.
const KM_CM=.000092;
export function creerOiseauReel(OI){
 const k=KM_CM,c=new T.Color();
 const matCorps=new T.MeshStandardMaterial({color:'#fbfbf8',roughness:.8});
 const matVC=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
 const matNoir=new T.MeshStandardMaterial({color:'#14161a',roughness:.7});
 const matBec=new T.MeshStandardMaterial({color:'#f3a817',roughness:.5});
 const matBlancD=new T.MeshStandardMaterial({color:'#fbfbf8',roughness:.8,side:T.DoubleSide});
 const BL=[.985,.985,.965],NO=[.075,.08,.09],DESSOUS=[.93,.945,.95];
 function geo(pos,col,idx){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;}
 // corps : profil elliptique le long de l'axe z (avant = +z)
 function loft(secs,cotes){const pos=[],idx=[];secs.forEach(([z,rx,ry,y0])=>{for(let i=0;i<cotes;i++){const a=i/cotes*Math.PI*2;pos.push(Math.cos(a)*rx*k,(y0||0)*k+Math.sin(a)*ry*k,z*k);}});
  for(let s=0;s<secs.length-1;s++)for(let i=0;i<cotes;i++){const a=s*cotes+i,b=s*cotes+(i+1)%cotes,c2=(s+1)*cotes+i,d=(s+1)*cotes+(i+1)%cotes;idx.push(a,c2,b,b,c2,d);}
  const n0=pos.length/3;pos.push(0,(secs[0][3]||0)*k,secs[0][0]*k);const nf=secs.length-1;pos.push(0,(secs[nf][3]||0)*k,secs[nf][0]*k+.0001);
  for(let i=0;i<cotes;i++){idx.push(n0,i,(i+1)%cotes);idx.push(n0+1,nf*cotes+(i+1)%cotes,nf*cotes+i);}
  return geo(pos,null,idx);}
 // aile : deux surfaces (dessus / dessous) en lentille, bord d'attaque balayé vers l'arrière, vertex colors
 const L=OI.aile,CH=OI.corde;
 const leZ=u=>OI.epaule.z+4-OI.balayage*Math.pow(u,1.7);
 const chord=u=>CH*(1-.9*Math.pow(u,1.5));
 function aileGeo(cote,u0,u1,dessus){const NU=Math.max(3,Math.round(26*(u1-u0))),NS=7,pos=[],col=[],idx=[],x0=u0*L;
  for(let i=0;i<=NU;i++){const u=u0+(u1-u0)*i/NU;for(let j=0;j<=NS;j++){const s=j/NS,z=leZ(u)-chord(u)*s,ep=(1.1*(1-u)+.15)*.5*4*s*(1-s),y=(dessus?1:-1)*ep+(dessus?.04:-.04)+.9*u*u;
    pos.push(cote*(u*L-x0)*k,y*k,z*k);
    let cc=BL;
    if(dessus){
      const bar=Math.abs(u-(.40-.36*s))<.075&&s<.92;                       // barre noire diagonale de l'aile interne
      const prim=u>.74-.06*s;                                              // grandes primaires externes noires
      cc=(prim||bar)?NO:BL;
    }else{ cc=(u>.86&&s>.35)?NO:DESSOUS; }
    col.push(cc[0],cc[1],cc[2]);}}
  for(let i=0;i<NU;i++)for(let j=0;j<NS;j++){const a=i*(NS+1)+j,b=a+1,c2=a+NS+1,d=c2+1;if((cote>0)===dessus)idx.push(a,b,c2,b,d,c2);else idx.push(a,c2,b,b,c2,d);}
  return geo(pos,col,idx);}
 function aile(cote){const g=new T.Group();g.position.set(cote*OI.epaule.x*k,OI.epaule.y*k,0);
  const ub=OI.coude;
  g.add(new T.Mesh(aileGeo(cote,0,ub,true),matVC),new T.Mesh(aileGeo(cote,0,ub,false),matVC));
  const hand=new T.Group();hand.position.set(cote*ub*L*k,0,0);g.add(hand);
  hand.add(new T.Mesh(aileGeo(cote,ub,1,true),matVC),new T.Mesh(aileGeo(cote,ub,1,false),matVC));
  g.userData.hand=hand;return g;}
 // longues plumes centrales (rectrices) : rubans effilés, pivot à la base de la queue
 function paille(long,x){const N=14,pos=[],idx=[];for(let i=0;i<=N;i++){const t=i/N,w=(.55*Math.pow(1-t,.55)+.06)*k,z=-t*long*k,y=-2.2*t*t*k;pos.push(-w,y,z,w,y,z);}
  for(let i=0;i<N;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  const m=new T.Mesh(geo(pos,null,idx),matBlancD),p=new T.Group();p.position.set(x*k,0,OI.queue.z*k);p.add(m);return p;}
 const bird=new T.Group(),corps=new T.Group();bird.add(corps);
 // corps + tête (un seul profil lisse)
 const S=OI.profil;corps.add(new T.Mesh(loft(S,14),matCorps));
 // masque noir : trait fin du bec à la nuque, passant sur l'œil
 for(const cote of [1,-1]){const m=new T.Mesh(new T.SphereGeometry(1,10,6),matNoir);m.scale.set(.32*k,1.05*k,3.6*k);m.position.set(cote*(OI.tete.rx-.1)*k,(OI.tete.y+.15)*k,OI.tete.z*k);m.rotation.y=cote*.05;corps.add(m);}
 // bec jaune orangé, légèrement courbé, denté
 const bec=new T.Mesh(new T.ConeGeometry(.78*k,OI.bec*k,7),matBec);bec.rotation.x=Math.PI/2+.05;bec.scale.set(1,1,.85);bec.position.set(0,(OI.tete.y-.4)*k,(OI.tete.z+OI.tete.l/2+OI.bec/2-.4)*k);corps.add(bec);
 const bas=new T.Mesh(new T.ConeGeometry(.6*k,OI.bec*.8*k,6),matBec);bas.rotation.x=Math.PI/2-.03;bas.position.set(0,(OI.tete.y-1.1)*k,(OI.tete.z+OI.tete.l/2+OI.bec*.4-.2)*k);corps.add(bas);
 // queue courte + pattes noires repliées
 const q=OI.queue;
 {const pos=[0,0,0],idx=[];const pts=[[-1,-.5],[-q.l_x,-q.l],[0,-q.l-1.2],[q.l_x,-q.l],[1,-.5]];pts.forEach(([x,z])=>pos.push(x*k,0,(q.z+z)*k));pos[2]=q.z*k;for(let i=1;i<pts.length;i++)idx.push(0,i,i+1);
  const t=new T.Mesh(geo(pos,null,idx),matBlancD);corps.add(t);}
 const pieds=[];for(const cote of [1,-1]){const f=new T.Mesh(new T.SphereGeometry(1,6,5),matNoir);f.scale.set(.9*k,.35*k,2.1*k);f.position.set(cote*1.4*k,-3.5*k,-9.5*k);f.userData.z0=-9.5*k;corps.add(f);pieds.push(f);}
 const p1=paille(OI.paille,.5),p2=paille(OI.paille*.92,-.5);corps.add(p1,p2);corps.userData.pailles=[p1,p2];
 const aG=aile(1),aD=aile(-1);corps.add(aG,aD);
 function pose(v){for(const [w,c] of [[aG,1],[aD,-1]]){w.rotation.y=c*1.42*v;w.userData.hand.rotation.y=c*.28*v;w.userData.hand.rotation.z=-c*.25*v;if(v>.01)w.rotation.z=-c*.45*v;}}
 return {bird,corps,aileG:aG,aileD:aD,pose,pieds,hauteurSol:6*k};
}
