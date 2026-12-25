// Humain (10 déc. 2026) : un bouton transforme le papangue en petit personnage qui marche sur l'île.
// Aucun moteur modifié : le personnage pilote la même position E (x, z, y, cap) que l'oiseau, la forêt, l'habitat et la faune le suivent donc.
// Unité du monde : 1 u = 1 km, donc 1,7 m = 0,0017.
export function creerHumain({T,scene,solKm,limites,interdit=()=>false,obstacle=()=>false,marche=0}){
  // marche (km) : hauteur qu'on franchit d'un pas (bordure de trottoir, perron). La pente se juge sur une enjambée de 35 cm, pas sur l'avance d'une image :
  // à 120 images par seconde cette avance ne fait que 5 cm et une bordure de 14 cm passait pour un mur. 0 = comportement d'avant.
  const H=.00178,g=new T.Group();g.visible=false;scene.add(g);
  const M=(c,r=.85)=>new T.MeshStandardMaterial({color:c,roughness:r});
  const peau=M('#b97a4e',.7),peauClaire=M('#c68a5c',.7),tshirt=M('#c8322b'),short=M('#25476e'),cheveux=M('#1f150f',.9),chaussure=M('#f4f1e8'),semelle=M('#8f8a80'),blanc=M('#fbfbf6',.5),noir=M('#14110f',.4),casq=M('#c8322b');
  // modèle (10 déc. 2026) : proportions humaines, membres arrondis, articulations (genou, coude), visage, mains, casquette. Tout en formes de base, sans texture.
  const caps=(r,l,mat)=>{const m=new T.Mesh(T.CapsuleGeometry?new T.CapsuleGeometry(r,l,4,10):new T.CylinderGeometry(r,r,l+2*r,10),mat);return m;};
  const ell=(rx,ry,rz,mat,x,y,z)=>{const m=new T.Mesh(new T.SphereGeometry(1,14,10),mat);m.scale.set(rx,ry,rz);m.position.set(x,y,z);return m;};
  const L={cuisse:H*.245,tibia:H*.245,bras:H*.17,avbras:H*.15};
  const hanche=H*.5;
  // tronc
  const bassin=new T.Group();bassin.position.y=hanche;g.add(bassin);
  const ventre=new T.Mesh(new T.CylinderGeometry(H*.105,H*.095,H*.14,12),short);ventre.scale.z=.72;ventre.position.y=H*.02;bassin.add(ventre);
  const buste=new T.Group();buste.position.y=H*.08;bassin.add(buste);
  const torse=new T.Mesh(new T.CylinderGeometry(H*.125,H*.1,H*.27,14),tshirt);torse.scale.z=.62;torse.position.y=H*.135;buste.add(torse);
  const epaules=ell(H*.135,H*.05,H*.075,tshirt,0,H*.265,0);buste.add(epaules);
  const cou=new T.Mesh(new T.CylinderGeometry(H*.032,H*.036,H*.05,10),peau);cou.position.y=H*.31;buste.add(cou);
  // tête
  const tete=new T.Group();tete.position.y=H*.375;buste.add(tete);
  tete.add(ell(H*.062,H*.077,H*.068,peauClaire,0,0,0));
  tete.add(ell(H*.01,H*.014,H*.012,peau,0,-H*.005,H*.068));                               // nez
  [-1,1].forEach(k=>{tete.add(ell(H*.011,H*.013,H*.008,blanc,k*H*.026,H*.012,H*.057));tete.add(ell(H*.006,H*.008,H*.006,noir,k*H*.026,H*.012,H*.064));tete.add(ell(H*.012,H*.004,H*.006,cheveux,k*H*.027,H*.034,H*.058));tete.add(ell(H*.01,H*.016,H*.008,peau,k*H*.064,0,0));});
  tete.add(ell(H*.02,H*.005,H*.006,M('#7a3b2e'),0,-H*.035,H*.06));                       // bouche
  const cheveuxM=new T.Mesh(new T.SphereGeometry(1,14,10,0,Math.PI*2,0,Math.PI*.55),cheveux);cheveuxM.scale.set(H*.07,H*.08,H*.075);cheveuxM.position.set(0,H*.004,-H*.004);tete.add(cheveuxM);
  const calotte=new T.Mesh(new T.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI*.5),casq);calotte.scale.set(H*.072,H*.06,H*.077);calotte.position.set(0,H*.025,0);tete.add(calotte);
  const visiere=new T.Mesh(new T.CylinderGeometry(1,1,.5,14,1,false,-Math.PI*.42,Math.PI*.84),casq);visiere.scale.set(H*.066,H*.004,H*.07);visiere.position.set(0,H*.034,H*.052);visiere.rotation.x=.12;tete.add(visiere);
  // membres : pivot à l'épaule / à la hanche, second segment pivot au coude / au genou
  const bras=(k)=>{const ep=new T.Group();ep.position.set(k*H*.145,H*.255,0);buste.add(ep);
    const haut=caps(H*.034,L.bras,tshirt);haut.position.y=-L.bras/2;ep.add(haut);
    const coude=new T.Group();coude.position.y=-L.bras;ep.add(coude);
    const av=caps(H*.028,L.avbras,peau);av.position.y=-L.avbras/2;coude.add(av);
    coude.add(ell(H*.03,H*.036,H*.022,peau,0,-L.avbras-H*.02,0));                        // main
    return {ep,coude};};
  const jambe=(k)=>{const h=new T.Group();h.position.set(k*H*.065,0,0);bassin.add(h);h.position.y=-H*.0;
    const cu=caps(H*.05,L.cuisse,short);cu.position.y=-L.cuisse/2;h.add(cu);
    const genou=new T.Group();genou.position.y=-L.cuisse;h.add(genou);
    const ti=caps(H*.036,L.tibia,peau);ti.position.y=-L.tibia/2;genou.add(ti);
    const pied=ell(H*.04,H*.028,H*.085,chaussure,0,-L.tibia-H*.01,H*.03);genou.add(pied);
    const sem=ell(H*.042,H*.01,H*.088,semelle,0,-L.tibia-H*.028,H*.03);genou.add(sem);
    return {h,genou};};
  const bG=bras(-1),bD=bras(1),jG=jambe(-1),jD=jambe(1);
  const ombre=new T.Mesh(new T.CircleGeometry(.00028,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));ombre.rotation.x=-Math.PI/2;ombre.position.y=.00001;g.add(ombre);
  const HM={actif:false,mesh:g,pas:0,vit:0,y:0,cap:0};
  const VITESSE=.0065;   // 6,5 m/s : un petit trot, pour que traverser l'île reste possible
  HM.activer=E=>{HM.actif=true;HM.cap=E.cap;HM.vit=0;const gr=Math.max(0,solKm(E.x,E.z));E.x=E.x;E.z=E.z;HM.y=gr;E.y=gr;E.pose=false;E.vit=.22;E.tangage=0;E.roulis=0;g.visible=true;g.position.set(E.x,gr,E.z);};
  HM.desactiver=E=>{HM.actif=false;g.visible=false;E.cap=HM.cap;E.y=Math.max(0,solKm(E.x,E.z))+.03;E.vit=.22;};
  // ent.vire : -1..1 (gauche/droite), ent.monte : -1..1 (haut = avancer)
  HM.avancer=(E,ent,dt)=>{
    HM.cap+=ent.vire*dt*2.2;
    const v=ent.monte;const cible=Math.max(-.45,v)*VITESSE;HM.vit+=(cible-HM.vit)*Math.min(1,dt*7);
    const dx=Math.sin(HM.cap)*HM.vit*dt,dz=Math.cos(HM.cap)*HM.vit*dt;
    const libre=obstacle(E.x,E.z); // déjà dans un obstacle (kaz, tronc) : on peut en sortir, jamais y entrer
    const ok=(x,z)=>solKm(x,z)>.0004&&!interdit(x,z)&&(libre||!obstacle(x,z))&&Math.abs(x)<limites.x&&Math.abs(z)<limites.z;
    const y0=solKm(E.x,E.z),nx=E.x+dx,nz=E.z+dz;
    const passe=(x,z)=>{const ax=x-E.x,az=z-E.z,l=Math.hypot(ax,az);if((solKm(x,z)-y0)/Math.max(1e-6,l)<1.4)return true;if(!marche||l<1e-9)return false;return solKm(x,z)-y0<=marche&&solKm(E.x+ax/l*.00035,E.z+az/l*.00035)-y0<=Math.max(marche,.00042)} // deux marches de 20 cm tiennent dans une enjambée;
    // trop raide : on glisse, on ne monte pas un mur
    if(ok(nx,nz)&&passe(nx,nz)){E.x=nx;E.z=nz;}
    else if(ok(nx,E.z)&&passe(nx,E.z))E.x=nx;
    else if(ok(E.x,nz)&&passe(E.x,nz))E.z=nz;
    else HM.vit*=.4;
    let gr=Math.max(0,solKm(E.x,E.z));
    if(marche&&Math.abs(HM.vit)>.0002){const k=Math.sign(HM.vit)*.00014,d=solKm(E.x+Math.sin(HM.cap)*k,E.z+Math.cos(HM.cap)*k)-gr;if(d>.00004&&d<=marche)gr+=d} // le pied se lève avant la contremarche, il n'entre pas dedans
    HM.y+=(gr-HM.y)*Math.min(1,dt*(marche&&gr>HM.y?30:14));E.y=HM.y;E.cap=HM.cap;
    HM.pas+=Math.abs(HM.vit)*dt*1400;E.distance=(E.distance||0)+Math.abs(HM.vit)*dt*.25;
  };
  HM.maj=()=>{if(!HM.actif)return;const k=Math.min(1,Math.abs(HM.vit)/VITESSE),ph=HM.pas*.5,sn=Math.sin(ph),sn2=Math.sin(ph+Math.PI),rep=1-k;
    // marche : la jambe qui avance plie le genou en l'air, les bras balancent à l'opposé, le buste se tourne un peu et le corps rebondit
    const jam=(J,s_,p)=>{J.h.rotation.x=s_*.75*k;J.genou.rotation.x=Math.max(0,-Math.cos(p))*.9*k+.05;};
    jam(jG,sn,ph);jam(jD,sn2,ph+Math.PI);
    bG.ep.rotation.x=-sn*.6*k+.04;bD.ep.rotation.x=-sn2*.6*k+.04;bG.coude.rotation.x=-.2-.35*k*Math.max(0,sn);bD.coude.rotation.x=-.2-.35*k*Math.max(0,sn2);
    bG.ep.rotation.z=.05+rep*.02;bD.ep.rotation.z=-.05-rep*.02;
    // à l'arrêt : une légère respiration
    const t=HM.pas*.02+performance.now()*.0015;
    buste_(Math.sin(ph)*.08*k,Math.sin(t)*.008*rep);
    g.position.set(HM.ex,HM.y+(marche?H*.036:0)+Math.abs(Math.cos(ph))*.00006*k,HM.ez);g.rotation.y=HM.cap;};
  const buste_=(tw,resp)=>{buste.rotation.y=tw;buste.rotation.x=.04*(HM.vit>0?1:0)+resp;};
  HM.suivre=E=>{HM.ex=E.x;HM.ez=E.z;};
  return HM;
}
