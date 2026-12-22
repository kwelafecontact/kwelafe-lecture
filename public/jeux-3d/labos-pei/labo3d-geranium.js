/* Labo du géranium · vue 3D (Kwélafé Production · kwelafeproduction.com)
 * Foyer en briques, cucurbite de cuivre en coupe, col de cygne, bac et serpentin, florentine.
 * Tout est fabriqué par le code (aucune image copiée). Même état que la vue 2D : `R` du labo.
 * Unités : 1 = 1 mètre. Repère : l'ancien dessin 2D (x-420)/100, (520-y)/100. */
Labo3D.scenes.geranium=function(T,C){
var L3=C.L3,sc=C.scene,M=L3.mat,V3=T.Vector3;
var PX=-1.9,BX=1.8,FX=3.72;           /* centres : cucurbite, bac, florentine */

/* ---------- lumières ---------- */
sc.add(new T.HemisphereLight(0xdff3ff,0x6b8f5c,.9));
var soleil=new T.DirectionalLight(0xfff0d0,2.4);soleil.position.set(6,10,9);soleil.castShadow=true;soleil.shadow.mapSize.set(1536,1536);soleil.shadow.bias=-.0005;soleil.shadow.normalBias=.03;
var sh=soleil.shadow.camera;sh.left=-8;sh.right=8;sh.top=7;sh.bottom=-3;sh.near=1;sh.far=40;sc.add(soleil);
var luFeu=new T.PointLight(0xff8a2a,0,7,1.5);luFeu.position.set(PX,.55,.7);sc.add(luFeu);

/* ---------- plan de coupe (moitié avant de la cucurbite enlevée) ---------- */
var plan=new T.Plane(new V3(0,0,-1),0);
function coupe(m){m.clippingPlanes=[plan];m.clipShadows=true;return m}

/* ---------- décor : sol, rangs de géranium, collines ---------- */
var sol=L3.sol('#8c6b45','rgba(60,40,20,.25)');sol.wrapS=sol.wrapT=T.RepeatWrapping;sol.repeat.set(10,6);
var terre=new T.Mesh(new T.PlaneGeometry(60,34),new T.MeshStandardMaterial({map:sol,roughness:1}));terre.rotation.x=-Math.PI/2;terre.position.set(1,0,3);terre.receiveShadow=true;sc.add(terre);
var herbe=new T.Mesh(new T.PlaneGeometry(80,26),M(0x5c8a4a,{r:1}));herbe.rotation.x=-Math.PI/2;herbe.position.set(1,-.01,-17);sc.add(herbe);
[[0x7aa58d,-18,-22,13,5.2],[0x6b9a82,-4,-26,15,7],[0x4f7a52,14,-23,14,5],[0x5e8f6a,30,-27,17,6.5],[0x3f6f4a,-34,-25,16,6]].forEach(function(h){
  var m=new T.Mesh(new T.SphereGeometry(1,24,12),M(h[0],{r:1}));m.scale.set(h[3],h[4],h[3]*.55);m.position.set(h[1],-.6,h[2]);sc.add(m)});
/* rangs de géranium : touffes instanciées */
var rg=L3.graine(11),NR=96,touffes=new T.InstancedMesh(new T.IcosahedronGeometry(.24,1),M(0x5f9a4c,{r:.9}),NR),mx=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),vp=new V3(),vs=new V3(),col=new T.Color();
for(var i=0;i<NR;i++){
  var rang=i%4,ox=-6.2+Math.floor(i/4)*.52+(rang%2)*.2,oz=1.7+rang*.5+rg()*.1;
  vp.set(ox,.14,oz);vs.set(1+rg()*.35,.62+rg()*.25,1+rg()*.3);e.set(0,rg()*6,0);q.setFromEuler(e);mx.compose(vp,q,vs);touffes.setMatrixAt(i,mx);
  col.setHSL(.27+rg()*.05,.45+rg()*.15,.3+rg()*.1);touffes.setColorAt(i,col);
}
touffes.castShadow=touffes.receiveShadow=true;sc.add(touffes);
/* tas de bois */
var bois=new T.Group(),boisM=M(0x5a3a1f,{r:.9}),boisM2=M(0x6b4626,{r:.9});
for(var b=0;b<4;b++)for(var j=0;j<4-b;j++){var bu=L3.cyl(.11,.11,1.1,(b+j)%2?boisM:boisM2,-4.0+j*.26+b*.13,.12+b*.2,.5,10);bu.rotation.z=Math.PI/2;bois.add(bu)}
sc.add(bois);bois.position.set(-1.4,0,.9);

/* ---------- foyer en briques ---------- */
var foyer=new T.Group(),tb=L3.briques();tb.wrapS=tb.wrapT=T.RepeatWrapping;tb.repeat.set(1.4,1);
var brique=new T.MeshStandardMaterial({map:tb,roughness:.95});
function bk(w,h,d,x,y,z,m){return foyer.add(L3.boite(w,h,d,m||brique,x,y,z))}
bk(.55,1.2,1.7,PX-.875,.6,0);bk(.55,1.2,1.7,PX+.875,.6,0);bk(1.2,.5,1.7,PX,.95,0);
bk(2.3,.12,1.7,PX,1.14,0,M(0x8a7a6a,{r:.9}));
bk(1.22,.7,.06,PX,.35,-.7,M(0x1c1210,{r:1}));bk(.06,.7,1.4,PX-.6,.35,0,M(0x1c1210,{r:1}));bk(.06,.7,1.4,PX+.6,.35,0,M(0x1c1210,{r:1}));
bk(1.2,.04,1.5,PX,.02,0,M(0x3a3430,{r:1}));
var chem=L3.boite(.3,.95,.3,brique,PX+1.12,1.7,-.5);foyer.add(chem);
var bouche=L3.boite(.38,.06,.38,M(0x3a3430,{r:.9}),PX+1.12,2.2,-.5);foyer.add(bouche);
/* bûches */
var bm=M(0x4a2e18,{r:.95});
for(var l=0;l<4;l++){var lg=L3.cyl(.07,.08,1.0,bm,PX+(l-1.5)*.2,.1+(l%2)*.1,.15,10);lg.rotation.z=Math.PI/2;lg.rotation.y=(l-1.5)*.18;foyer.add(lg)}
var braise=new T.Mesh(new T.PlaneGeometry(1.0,.9),new T.MeshBasicMaterial({color:0xff6a1f,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));braise.rotation.x=-Math.PI/2;braise.position.set(PX,.07,.1);foyer.add(braise);
var flam=L3.flamme();flam.position.set(PX,.04,.08);flam.scale.set(1.6,1,1.3);foyer.add(flam);
sc.add(L3.touche(foyer,0));

/* ---------- cucurbite (cuivre, en coupe) ---------- */
var cuivre=coupe(M(0xc87a3a,{m:.82,r:.32,dbl:true}));
var pot=new T.Group();pot.position.set(PX,1.2,0);
var profil=[[0,0],[.5,.0],[.78,.08],[.88,.3],[.9,1.0],[.9,1.9],[.93,2.1],[.95,2.15]];
pot.add(L3.tour(profil,cuivre,56));
var anneau=new T.Mesh(new T.TorusGeometry(.95,.035,8,56),coupe(M(0xa96128,{m:.8,r:.4})));anneau.rotation.x=Math.PI/2;anneau.position.y=2.15;pot.add(anneau);
/* eau */
var eauM=coupe(new T.MeshStandardMaterial({color:0x5aa3c4,transparent:true,opacity:.82,roughness:.12,metalness:0,side:T.DoubleSide,depthWrite:false}));
var eau=new T.Mesh(new T.CylinderGeometry(.87,.8,1,40),eauM);pot.add(eau);
var fond=new T.Mesh(new T.CircleGeometry(.8,32),coupe(new T.MeshBasicMaterial({color:0x2a1a10,transparent:true,opacity:0,side:T.DoubleSide})));fond.rotation.x=-Math.PI/2;fond.position.y=.07;pot.add(fond);
/* grille de bois */
var grille=new T.Group(),gm=coupe(M(0xb88a4a,{r:.8,dbl:true}));
for(var g=-4;g<=4;g++){var pl=new T.Mesh(new T.BoxGeometry(1.72,.05,.08),gm);pl.position.set(0,.7,g*.2);grille.add(pl)}
for(var g2=-2;g2<=2;g2++){var tr=new T.Mesh(new T.BoxGeometry(.06,.05,1.72),gm);tr.position.set(g2*.4,.66,0);grille.add(tr)}
pot.add(grille);
/* feuilles (instances) */
var NF=300,feuM=coupe(new T.MeshStandardMaterial({color:0xffffff,roughness:.85,side:T.DoubleSide}));
var feuilles=new T.InstancedMesh(new T.IcosahedronGeometry(.11,0),feuM,NF),fr=L3.graine(7),fdat=[];
for(var f=0;f<NF;f++){var ang=fr()*6.283,ray=Math.sqrt(fr())*.8;fdat.push({x:Math.cos(ang)*ray,z:Math.sin(ang)*ray,rx:fr()*6,ry:fr()*6,s:.85+fr()*.7});col.setHSL(.26+fr()*.06,.5+fr()*.2,.2+fr()*.1);feuilles.setColorAt(f,col)}
feuilles.castShadow=false;feuilles.receiveShadow=true;pot.add(feuilles);
var chargeAff=-1;
function poserFeuilles(charge){
  if(charge===chargeAff)return;chargeAff=charge;
  var n=Math.max(40,Math.min(NF,Math.round(NF*Math.min(1.1,charge/300))));
  var haut=Math.max(.15,charge/300*1.15);
  for(var i=0;i<NF;i++){var d=fdat[i];
    if(i>=n){vs.set(0,0,0);vp.set(0,0,0)}
    else{var u=(i+.5)/n;vp.set(d.x,.76+u*haut,d.z);vs.set(d.s*1.1,d.s*.34,d.s*1.5)}
    e.set(d.rx,d.ry,0);q.setFromEuler(e);mx.compose(vp,q,vs);feuilles.setMatrixAt(i,mx)}
  feuilles.instanceMatrix.needsUpdate=true;
}
/* couvercle scellé à la pâte, brides */
var dome=L3.tour([[.95,0],[.9,.12],[.75,.22],[.45,.3],[.12,.33],[0,.33]],cuivre.clone(),56);dome.position.y=2.15;dome.material.clippingPlanes=[plan];pot.add(dome);
var pate=new T.Mesh(new T.TorusGeometry(.95,.05,8,56),coupe(M(0x4b7a3a,{r:.95})));pate.rotation.x=Math.PI/2;pate.position.y=2.17;pot.add(pate);
for(var br=0;br<4;br++){var a=Math.PI+(br-1.5)*.55;var bride=L3.boite(.1,.28,.1,M(0x2b2b2b,{m:.6,r:.5}),Math.sin(a)*.97,2.22,-Math.abs(Math.cos(a))*.97);bride.material.clippingPlanes=[plan];pot.add(bride)}
sc.add(L3.touche(pot,1));

/* ---------- col de cygne ---------- */
var cygne=L3.tube([[PX,3.54,0],[PX,4.1,0],[-1.62,4.3,0],[-1.1,4.24,0],[0,3.85,0],[.75,3.55,0],[1.35,3.3,0],[2.4,3.12,0]],.075,M(0xc87a3a,{m:.82,r:.3}),90);
sc.add(L3.touche(cygne,2));
var courbe=cygne.userData.courbe;

/* ---------- bac de refroidissement et serpentin ---------- */
var bac=new T.Group(),metal=M(0x4a4f55,{m:.6,r:.5});
bac.position.set(BX,0,0);
var verre=new T.Mesh(new T.BoxGeometry(2.0,2.2,1.8),new T.MeshStandardMaterial({color:0xcfe6ea,transparent:true,opacity:.14,roughness:.05,depthWrite:false}));verre.position.y=2.24;bac.add(verre);
var arete=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.0,2.2,1.8)),new T.LineBasicMaterial({color:0x8a9096}));arete.position.y=2.24;bac.add(arete);
var eauBac=new T.Mesh(new T.BoxGeometry(1.92,2.0,1.72),new T.MeshStandardMaterial({color:0x46a0cd,transparent:true,opacity:.5,roughness:.1,depthWrite:false}));eauBac.position.y=2.2;bac.add(eauBac);
bac.add(L3.boite(2.1,.1,1.9,metal,0,1.1,0));
[[-.95,-.8],[.95,-.8],[-.95,.8],[.95,.8]].forEach(function(p){bac.add(L3.boite(.12,1.1,.12,metal,p[0],.55,p[1]))});
/* serpentin : hélice de cuivre */
var hel=[];for(var k=0;k<=150;k++){var th=k/150*Math.PI*10;hel.push([Math.cos(th)*.62,3.12-k/150*1.62,Math.sin(th)*.62*.9])}
hel.push([.82,1.4,0],[1.45,1.36,0],[FX-BX,1.3,0]);
var serp=L3.tube(hel.map(function(p){return[p[0]+BX,p[1],p[2]]}),.07,M(0xd9954f,{m:.85,r:.28}),420);
sc.add(serp);
/* arrivée d'eau fraîche */
var robinet=new T.Group();robinet.add(L3.cyl(.05,.05,.7,metal,0,0,0,10));var rb=L3.cyl(.05,.05,.4,metal,-.2,.35,0,10);rb.rotation.z=Math.PI/2;robinet.add(rb);
robinet.position.set(1.15,3.55,.25);bac.add(robinet);
sc.add(L3.touche(bac,3));

/* ---------- florentine ---------- */
var flo=new T.Group();flo.position.set(FX,0,0);
var verreF=new T.Mesh(new T.CylinderGeometry(.5,.47,1.05,36,1,true),new T.MeshStandardMaterial({color:0xd2ebf0,transparent:true,opacity:.22,roughness:.03,side:T.DoubleSide,depthWrite:false}));verreF.position.y=.53;flo.add(verreF);
flo.add(L3.cyl(.5,.5,.04,M(0xaecbd0,{r:.2,a:.6}),0,.02,0,36));
var hydro=new T.Mesh(new T.CylinderGeometry(.46,.45,1,32),new T.MeshStandardMaterial({color:0xb4e1eb,transparent:true,opacity:.78,roughness:.1,depthWrite:false}));flo.add(hydro);
var huile=new T.Mesh(new T.CylinderGeometry(.46,.46,1,32),new T.MeshStandardMaterial({color:0xe8b535,transparent:true,opacity:.92,roughness:.2,emissive:0x6a4a00,emissiveIntensity:.35,depthWrite:false}));flo.add(huile);
var trop=L3.tube([[.46,.72,0],[.74,.72,0],[.9,.72,0],[.9,.5,0]],.04,M(0xaecbd0,{r:.2,a:.7}),20);flo.add(trop);
sc.add(L3.touche(flo,4));
/* tuyau d'arrivée jusqu'à la florentine */
sc.add(L3.tube([[FX,1.3,0],[FX,1.22,0],[FX,1.14,0]],.07,M(0xd9954f,{m:.85,r:.28}),6));

/* ---------- particules ---------- */
var vapeur=L3.nuage(90,{couleur:0xffffff}),fumee=L3.nuage(40,{couleur:0x555555}),gouttes=L3.nuage(40,{couleur:0xbfe8ff}),bulles=L3.nuage(40,{couleur:0xffffff}),etinc=L3.nuage(20,{couleur:0xffb24a,add:true});
[vapeur,fumee,gouttes,bulles,etinc].forEach(function(n){sc.add(n.obj)});
var lesBulles=[],lesFum=[],lesEt=[],lesFl=[];
var plan0=plan;

/* ---------- mise à jour ---------- */
var vide=false,pt=new V3();
function maj(S,dt,t){
  if(!S||!S.R)return;var R=S.R,f=S.f,allume=R.on&&!R.fini;
  /* feu */
  var ff=allume?f:0;
  flam.userData.maj(ff,t);luFeu.intensity=ff>0?(2+ff*14)*(.85+.15*Math.sin(t*11)):0;braise.material.opacity=allume?.25+.3*f:.0;
  /* eau de la cucurbite */
  var h=Math.max(.02,R.eau*.00254);eau.scale.set(1,h,1);eau.position.y=.07+h/2;
  eauM.color.setHex(R.T>=100?0x7fc4dc:0x5aa3c4);
  fond.material.opacity=R.brule?.85:0;
  poserFeuilles(R.charge);
  /* bulles : dans la moitié arrière visible */
  if(allume&&R.boil&&Math.random()<dt*Math.min(30,6+R.vap*40))lesBulles.push({x:(Math.random()-.5)*1.3,z:-Math.random()*.7,y:.1,v:.3+Math.random()*.3});
  bulles.debut();for(var i=lesBulles.length-1;i>=0;i--){var b=lesBulles[i];b.y+=b.v*dt;if(b.y>.07+h){lesBulles.splice(i,1);continue}bulles.ajoute(PX+b.x,1.2+b.y,b.z,.7,.07)}bulles.fin();
  /* vapeur dans le col de cygne */
  vapeur.debut();
  R.part.forEach(function(p){courbe.getPointAt(Math.min(.999,p.p),pt);vapeur.ajoute(pt.x,pt.y+.02,pt.z,Math.max(0,.9-p.p*.35),.5+p.p*.3)});
  /* vapeur qui s'échappe du couvercle quand le feu est fort et le pot plein */
  vapeur.fin();
  /* fumée de la cheminée */
  if(allume&&Math.random()<dt*(4+f*10))lesFum.push({y:0,x:(Math.random()-.5)*.15,v:.45+Math.random()*.3,ph:Math.random()*6});
  fumee.debut();for(var j=lesFum.length-1;j>=0;j--){var s=lesFum[j];s.y+=s.v*dt;if(s.y>2.6){lesFum.splice(j,1);continue}fumee.ajoute(PX+1.12+s.x+Math.sin(s.ph+s.y*1.5)*.22,2.28+s.y,-.5,.34*(1-s.y/2.6)*(.4+f),.35+s.y*.3)}fumee.fin();
  /* étincelles du foyer */
  if(allume&&f>.15&&Math.random()<dt*f*14)lesEt.push({x:PX+(Math.random()-.5)*.8,y:.3,z:.1+Math.random()*.2,v:.5+Math.random()*.6,a:1});
  etinc.debut();for(var k=lesEt.length-1;k>=0;k--){var e2=lesEt[k];e2.y+=e2.v*dt;e2.a-=dt*.9;if(e2.a<=0){lesEt.splice(k,1);continue}etinc.ajoute(e2.x,e2.y,e2.z,e2.a*.8,.07)}etinc.fin();
  /* bac : couleur de l'eau selon sa température */
  var tc=Math.max(0,Math.min(1,(R.Tc-20)/70));eauBac.material.color.setRGB((70+tc*170)/255,(160-tc*60)/255,(205-tc*160)/255,T.SRGBColorSpace);
  /* eau fraîche */
  /* florentine */
  var hy=Math.max(0,Math.min(1,R.hydro/130))*.7,oh=Math.max(0,Math.min(1,R.huile/220))*.34,bas=.05;
  hydro.scale.set(1,Math.max(.001,hy),1);hydro.position.y=bas+hy/2;huile.scale.set(1,Math.max(.001,oh),1);huile.position.y=bas+hy+oh/2;huile.visible=oh>.004;hydro.visible=hy>.004;
  /* gouttes du serpentin et du trop-plein */
  var surf=bas+hy+oh;gouttes.debut();
  R.gouttes.forEach(function(g){var u=Math.max(0,Math.min(1,(g.y-392)/78));gouttes.ajoute(FX,1.16-u*(1.16-surf),0,.9,.075)});
  if(S.flux>0&&allume){for(var q2=0;q2<4;q2++){var yy=0;gouttes.ajoute(BX+.75,3.85-((t*1.1+q2*.25)%1)*.55-.0*yy,.25,.8,.06)}}
  if(R.hydro>130)gouttes.ajoute(FX+.9,.62-((t*.8)%1)*.35,0,.85,.07);
  gouttes.fin();
}

/* ---------- retour au labo ---------- */
// Feuillage lobé et bois de chauffe fendu, sur la parcelle des Hauts.
var leafGeo=new T.SphereGeometry(1,16,10);var lp=leafGeo.attributes.position;for(var i=0;i<lp.count;i++){var x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),r=1+.13*Math.cos(Math.atan2(z,x)*7);lp.setXYZ(i,x*r*.27,y*.07,z*r*.27)}leafGeo.computeVertexNormals();
var leaves=new T.InstancedMesh(leafGeo,M(0x62974d,{r:.9}),NR*4),lm=new T.Matrix4(),lq=new T.Quaternion(),lv=new T.Vector3(),ls=new T.Vector3(1,1,1);
for(var i=0;i<NR;i++){touffes.getMatrixAt(i,lm);lv.setFromMatrixPosition(lm);for(var j=0;j<4;j++){var a=j*1.57+i*.4,p=lv.clone().add(new T.Vector3(Math.cos(a)*.17,.23,Math.sin(a)*.17));lq.setFromAxisAngle(new T.Vector3(0,1,0),a);lm.compose(p,lq,ls);leaves.setMatrixAt(i*4+j,lm)}}sc.add(leaves);
var log=L3.cyl(.14,.14,.8,M(0x755238,{r:1}),PX-1.6,.18,1.7,12);log.rotation.z=Math.PI/2;sc.add(log);log.userData.kwGesture={stage:null,id:'feu',delta:5,texte:'Ajouter du bois au foyer simulé'};
return{
  maj:maj,
  nuages:[vapeur,fumee,gouttes,bulles,etinc],
  cibles:[log,foyer,pot,cygne,bac,flo],
  coupe:function(on){plan.constant=on?0:1000},
  vue:{fond:'linear-gradient(#9fd3e3 0%,#cfe9e3 34%,#f1e4b4 62%,#d9c58a 100%)',az:0,el:.14,larg:9.2,haut:5.6,cible:[.95,2.15,0],azMin:-.95,azMax:.95}
};
};
