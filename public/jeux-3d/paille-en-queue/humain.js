// Humain (10 déc. 2026) : un bouton transforme le papangue en petit personnage qui marche sur l'île.
// Aucun moteur modifié : le personnage pilote la même position E (x, z, y, cap) que l'oiseau, la forêt, l'habitat et la faune le suivent donc.
// Unité du monde : 1 u = 1 km, donc 1,7 m = 0,0017.
export function creerHumain({T,scene,solKm,limites,interdit=()=>false}){
  const H=.0017,g=new T.Group();g.visible=false;scene.add(g);
  const M=(c,r=.8)=>new T.MeshStandardMaterial({color:c,roughness:r});
  const peau=M('#c98a5a'),tshirt=M('#c8322b'),short=M('#2b4a6b'),cheveux=M('#2a1d16'),chaussure=M('#f2efe6');
  const boite=(w,h,d,mat,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m;};
  // corps
  const torse=boite(.00046,.0006,.00026,tshirt,0,H*.62,0);g.add(torse);
  const tete=new T.Mesh(new T.SphereGeometry(.00017,12,10),peau);tete.position.set(0,H*.89,0);g.add(tete);
  const calot=new T.Mesh(new T.SphereGeometry(.00018,12,8,0,Math.PI*2,0,Math.PI*.5),cheveux);calot.position.set(0,H*.89+.00002,0);g.add(calot);
  const visiere=boite(.0002,.00002,.00016,tshirt,0,H*.89+.00003,.00018);g.add(visiere);
  // jambes et bras pivotent à la hanche et à l'épaule
  const membre=(mat,l,w,x,y,bas)=>{const p=new T.Group();p.position.set(x,y,0);const m=boite(w,l,w,mat,0,-l/2,0);p.add(m);if(bas){const pied=boite(w*1.1,.00004,w*1.9,bas,0,-l,.00004);p.add(pied);}g.add(p);return p;};
  const jG=membre(short,H*.46,.00019,-.00013,H*.34,chaussure),jD=membre(short,H*.46,.00019,.00013,H*.34,chaussure);
  const bG=membre(peau,H*.34,.00014,-.00031,H*.8),bD=membre(peau,H*.34,.00014,.00031,H*.8);
  const ombre=new T.Mesh(new T.CircleGeometry(.00025,14),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));ombre.rotation.x=-Math.PI/2;ombre.position.y=.00001;g.add(ombre);
  const HM={actif:false,mesh:g,pas:0,vit:0,y:0,cap:0};
  const VITESSE=.0065;   // 6,5 m/s : un petit trot, pour que traverser l'île reste possible
  HM.activer=E=>{HM.actif=true;HM.cap=E.cap;HM.vit=0;const gr=Math.max(0,solKm(E.x,E.z));E.x=E.x;E.z=E.z;HM.y=gr;E.y=gr;E.pose=false;E.vit=.22;E.tangage=0;E.roulis=0;g.visible=true;g.position.set(E.x,gr,E.z);};
  HM.desactiver=E=>{HM.actif=false;g.visible=false;E.cap=HM.cap;E.y=Math.max(0,solKm(E.x,E.z))+.03;E.vit=.22;};
  // ent.vire : -1..1 (gauche/droite), ent.monte : -1..1 (haut = avancer)
  HM.avancer=(E,ent,dt)=>{
    HM.cap+=ent.vire*dt*2.2;
    const v=ent.monte;const cible=Math.max(-.45,v)*VITESSE;HM.vit+=(cible-HM.vit)*Math.min(1,dt*7);
    const dx=Math.sin(HM.cap)*HM.vit*dt,dz=Math.cos(HM.cap)*HM.vit*dt;
    const ok=(x,z)=>solKm(x,z)>.0004&&!interdit(x,z)&&Math.abs(x)<limites.x&&Math.abs(z)<limites.z;
    const y0=solKm(E.x,E.z),nx=E.x+dx,nz=E.z+dz;
    const pente=(solKm(nx,nz)-y0)/Math.max(1e-6,Math.hypot(dx,dz));   // trop raide : on glisse, on ne monte pas un mur
    if(ok(nx,nz)&&pente<1.4){E.x=nx;E.z=nz;}
    else if(ok(nx,E.z)&&(solKm(nx,E.z)-y0)/Math.max(1e-6,Math.abs(dx))<1.4)E.x=nx;
    else if(ok(E.x,nz)&&(solKm(E.x,nz)-y0)/Math.max(1e-6,Math.abs(dz))<1.4)E.z=nz;
    else HM.vit*=.4;
    const gr=Math.max(0,solKm(E.x,E.z));HM.y+=(gr-HM.y)*Math.min(1,dt*14);E.y=HM.y;E.cap=HM.cap;
    HM.pas+=Math.abs(HM.vit)*dt*1400;E.distance=(E.distance||0)+Math.abs(HM.vit)*dt*.25;
  };
  HM.maj=()=>{if(!HM.actif)return;const k=Math.min(1,Math.abs(HM.vit)/VITESSE),s=Math.sin(HM.pas*.5)*.8*k;
    jG.rotation.x=s;jD.rotation.x=-s;bG.rotation.x=-s*.9;bD.rotation.x=s*.9;g.position.set(HM.ex,HM.y,HM.ez);g.rotation.y=HM.cap;torse.position.y=H*.62+Math.abs(Math.sin(HM.pas*.5))*.00004*k;};
  HM.suivre=E=>{HM.ex=E.x;HM.ez=E.z;};
  return HM;
}
