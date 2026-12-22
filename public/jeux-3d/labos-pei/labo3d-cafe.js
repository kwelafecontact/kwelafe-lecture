/* Labo du café · torréfaction en 3D (Kwélafé Production · kwelafeproduction.com)
 * Torréfacteur à tambour ouvert devant, grains qui montent puis retombent, flamme du brûleur,
 * cadran du grain, bac de refroidissement. Fabriqué par le code, aucune image copiée.
 * Même état que la vue 2D (`T` du labo). Seule l'étape 3 « Torréfaction » est en 3D. */
Labo3D.scenes.cafe=function(T,C){
var L3=C.L3,sc=C.scene,M=L3.mat,V3=T.Vector3;

sc.add(new T.HemisphereLight(0xffe6d0,0x2a1e18,.7));
var cle=new T.DirectionalLight(0xfff0e0,1.5);cle.position.set(4,8,9);cle.castShadow=true;cle.shadow.mapSize.set(1024,1024);cle.shadow.bias=-.0005;cle.shadow.normalBias=.03;
var sh=cle.shadow.camera;sh.left=-6;sh.right=6;sh.top=6;sh.bottom=-3;sh.near=1;sh.far=30;sc.add(cle);
var luFeu=new T.PointLight(0xff8a2a,0,6,1.5);luFeu.position.set(0,.9,1.2);sc.add(luFeu);
var contre=new T.PointLight(0xffa860,0,8,1.4);contre.position.set(0,2.4,.6);sc.add(contre);

/* ---------- atelier ---------- */
var sol=L3.sol('#2f2620','rgba(0,0,0,.35)');sol.wrapS=sol.wrapT=T.RepeatWrapping;sol.repeat.set(8,5);
var plan=new T.Mesh(new T.PlaneGeometry(40,24),new T.MeshStandardMaterial({map:sol,roughness:.9}));plan.rotation.x=-Math.PI/2;plan.receiveShadow=true;sc.add(plan);
var mur=new T.Mesh(new T.PlaneGeometry(40,14),M(0x3a2a20,{r:1}));mur.position.set(0,6.8,-2.6);sc.add(mur);
/* sacs de café vert au fond */
var toile=L3.canevas(128,128,function(g,w,h){g.fillStyle='#b99d6c';g.fillRect(0,0,w,h);g.strokeStyle='rgba(90,65,30,.35)';for(var i=0;i<w;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}});
[[-3.6,.4,-1.6,.3],[-4.3,.35,-1.0,-.4],[-3.9,1.05,-1.5,.1]].forEach(function(p){var sac=new T.Mesh(new T.SphereGeometry(.5,16,12),new T.MeshStandardMaterial({map:toile,roughness:1}));sac.scale.set(1,1.2,.75);sac.position.set(p[0],p[1],p[2]);sac.rotation.y=p[3];sac.castShadow=true;sc.add(sac)});

/* ---------- torréfacteur ---------- */
var rouge=M(0x6b2d22,{r:.55,m:.1}),acier=M(0xb9bfc6,{m:.85,r:.3}),noir=M(0x1a1512,{r:.7,m:.3});
var tor=new T.Group();sc.add(tor);
tor.add(L3.boite(3.4,.25,1.9,acier,0,.12,0));                     /* socle */
tor.add(L3.boite(.18,3.0,1.9,rouge,-1.6,1.5,0));tor.add(L3.boite(.18,3.0,1.9,rouge,1.6,1.5,0)); /* flancs */
tor.add(L3.boite(3.4,3.0,.14,rouge,0,1.5,-.9));                    /* dos */
tor.add(L3.boite(3.4,.2,1.9,rouge,0,3.0,0));                        /* haut */
tor.add(L3.boite(3.0,.5,.12,rouge,0,.55,.9));                       /* bavette basse */
tor.add(L3.boite(3.0,.34,.12,acier,0,2.85,.9));                     /* frise haute */
/* trémie */
var tremie=L3.tour([[.0,0],[.28,0],[.55,.3],[.7,.72],[.0,.72]],acier.clone(),32);tremie.material.side=T.DoubleSide;tremie.position.set(0,3.1,.1);tor.add(tremie);
/* cheminée */
var chem=L3.cyl(.16,.16,1.6,acier,1.2,3.8,-.5,20);tor.add(chem);

/* tambour */
var tambour=new T.Group();tambour.position.set(0,1.62,0);tor.add(tambour);
var paroi=new T.Mesh(new T.CylinderGeometry(.98,.98,1.4,48,1,true),new T.MeshStandardMaterial({color:0x2d2d30,metalness:.8,roughness:.4,side:T.DoubleSide}));paroi.rotation.x=Math.PI/2;paroi.castShadow=true;tambour.add(paroi);
var fondT=new T.Mesh(new T.CircleGeometry(.98,48),new T.MeshStandardMaterial({color:0x1c1c1e,metalness:.7,roughness:.5,side:T.DoubleSide}));fondT.position.z=-.7;tambour.add(fondT);
for(var a=0;a<6;a++){var ang=a*Math.PI/3,pal=L3.boite(.1,.4,1.3,noir,Math.cos(ang)*.72,Math.sin(ang)*.72,0);pal.rotation.z=ang+Math.PI/2*0;tambour.add(pal)}
/* hublot : bague d'acier et vitre */
var bague=new T.Mesh(new T.TorusGeometry(1.0,.07,12,48),acier);bague.position.set(0,1.62,.72);tor.add(bague);
var vitre=new T.Mesh(new T.CircleGeometry(.98,40),new T.MeshStandardMaterial({color:0xcfe6ee,transparent:true,opacity:.12,roughness:.02,metalness:.2,depthWrite:false}));vitre.position.set(0,1.62,.7);tor.add(vitre);
var axe=L3.cyl(.14,.14,.4,acier,0,1.62,-.92,16);axe.rotation.x=Math.PI/2;tor.add(axe);

/* grains dans le tambour */
var NB=150,grM=new T.MeshStandardMaterial({color:0x7c9a4b,roughness:.55}),grains=new T.InstancedMesh(new T.SphereGeometry(1,12,10),grM,NB);grains.castShadow=true;var lit=new T.Group();lit.position.copy(tambour.position);tor.add(lit);lit.add(grains);
var gr=L3.graine(9),gd=[];for(var i=0;i<NB;i++)gd.push({rho:.12+Math.sqrt(gr())*.72,ph:gr(),z:(gr()-.5)*1.15,w:gr()*6,s:.9+gr()*.2});
var mx=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),vp=new V3(),vs=new V3();
var phase=0,tourne=0;
function poserGrains(dt,on,taille){
  phase+=on?dt/3.6:0;                                     /* un tour de lit toutes les 3,6 s */
  for(var i=0;i<NB;i++){
    var d=gd[i],u=(phase+d.ph)%1,x,y,rho=d.rho;
    var a0=-Math.PI/2-.55,a1=-Math.PI/2+.95;              /* le lit monte du côté droit */
    if(u<.62){var k=u/.62,ang=a0+(a1-a0)*(1-Math.pow(1-k,1.5));x=Math.cos(ang)*rho;y=Math.sin(ang)*rho*.92}
    else{var k2=(u-.62)/.38,xa=Math.cos(a1)*rho,ya=Math.sin(a1)*rho*.92,xb=Math.cos(a0)*rho,yb=Math.sin(a0)*rho*.92;
      x=xa+(xb-xa)*k2;y=ya+(yb-ya)*k2*k2;y+=Math.sin(k2*Math.PI)*.12*(on?1:0)}
    if(y<-.88+Math.abs(x)*.08)y=-.88+Math.abs(x)*.08+d.w*.004;
    var r2=Math.hypot(x,y);if(r2>.95){x*=.95/r2;y*=.95/r2}
    vp.set(x,y,d.z);var sc2=.085*d.s*taille;vs.set(sc2*1.45,sc2*1.05,sc2);
    e.set(d.w+phase*8,d.w*1.7,d.w*.6+(on?phase*14:0));q.setFromEuler(e);mx.compose(vp,q,vs);grains.setMatrixAt(i,mx)}
  grains.instanceMatrix.needsUpdate=true;
}

/* brûleur : rampe et flammes sous le tambour (visibles devant) */
var rampe=L3.cyl(.05,.05,1.7,noir,0,.55,.45,12);rampe.rotation.z=Math.PI/2;tor.add(rampe);
var flammes=new T.Group();flammes.position.set(0,.58,.5);tor.add(flammes);
var fl=[];for(var j=0;j<9;j++){var f=L3.flamme();f.scale.set(.55,1.0,.55);f.position.set((j-4)*.19,0,0);flammes.add(f);fl.push(f)}

/* cadran du grain (texture dessinée) */
var cad=document.createElement('canvas');cad.width=cad.height=256;var cg=cad.getContext('2d'),cadTex=new T.CanvasTexture(cad);cadTex.colorSpace=T.SRGBColorSpace;
var cadran=new T.Mesh(new T.CircleGeometry(.4,40),new T.MeshBasicMaterial({map:cadTex}));cadran.position.set(-1.0,2.86,.95);tor.add(cadran);
var cadBague=new T.Mesh(new T.TorusGeometry(.4,.04,10,40),acier);cadBague.position.set(-1.0,2.86,.95);tor.add(cadBague);
var dernier=-999;
function dessinerCadran(Tb){
  var r=Math.round(Tb);if(r===dernier)return;dernier=r;
  var c=cg;c.clearRect(0,0,256,256);c.fillStyle='#10100f';c.beginPath();c.arc(128,128,126,0,7);c.fill();
  for(var m=0;m<=12;m++){var a=Math.PI*.75+m/12*Math.PI*1.5;c.strokeStyle=m>=10?'#e86a4a':'#9a9a9a';c.lineWidth=5;c.beginPath();c.moveTo(128+Math.cos(a)*100,128+Math.sin(a)*100);c.lineTo(128+Math.cos(a)*118,128+Math.sin(a)*118);c.stroke()}
  var u=Math.max(0,Math.min(1,(Tb-20)/230)),an=Math.PI*.75+u*Math.PI*1.5;c.strokeStyle='#ff5a3a';c.lineWidth=7;c.beginPath();c.moveTo(128,128);c.lineTo(128+Math.cos(an)*92,128+Math.sin(an)*92);c.stroke();
  c.fillStyle='#fff';c.font='700 44px system-ui';c.textAlign='center';c.fillText(r+'°',128,196);c.font='600 22px system-ui';c.fillStyle='#cfcfcf';c.fillText('grain',128,84);cadTex.needsUpdate=true;
}

/* bac de refroidissement */
var bac=new T.Group();bac.position.set(2.75,0,1.3);sc.add(bac);
var plateau=new T.Mesh(new T.CylinderGeometry(1.1,1.0,.18,40),M(0x5a5f66,{m:.7,r:.4}));plateau.position.y=.5;plateau.castShadow=plateau.receiveShadow=true;bac.add(plateau);
[[-.6,-.6],[.6,-.6],[-.6,.6],[.6,.6]].forEach(function(p){bac.add(L3.cyl(.06,.06,.5,acier,p[0],.25,p[1],10))});
var NG=90,tas=new T.InstancedMesh(new T.SphereGeometry(1,10,8),grM,NG);tas.castShadow=true;bac.add(tas);
var tg=L3.graine(21),tr=[];for(var t2=0;t2<NG;t2++){var an2=tg()*6.283,r3=Math.sqrt(tg())*.85;tr.push([Math.cos(an2)*r3,Math.sin(an2)*r3,tg()*6])}
function poserTas(n){for(var i=0;i<NG;i++){var d=tr[i];if(i>=n){vs.set(0,0,0)}else vs.set(.1,.07,.075);vp.set(d[0],.62+(1-Math.hypot(d[0],d[1])/.9)*.12,d[1]);e.set(d[2],d[2]*2,0);q.setFromEuler(e);mx.compose(vp,q,vs);tas.setMatrixAt(i,mx)}tas.instanceMatrix.needsUpdate=true}
poserTas(0);

/* particules */
var fumee=L3.nuage(60,{couleur:0xb4b4b4}),etinc=L3.nuage(20,{couleur:0xffb24a,add:true}),pellicule=L3.nuage(30,{couleur:0xd9b777});
[fumee,etinc,pellicule].forEach(function(n){sc.add(n.obj)});
var lesF=[],lesE=[];

function couleur(Tb){
  var st=[[20,[124,154,75]],[120,[196,180,90]],[165,[196,150,80]],[196,[158,106,56]],[212,[112,70,38]],[224,[72,42,24]],[240,[28,18,13]]];
  for(var i=0;i<st.length-1;i++){if(Tb<=st[i+1][0]||i===st.length-2){var a=st[i],b=st[i+1],u=Math.max(0,Math.min(1,(Tb-a[0])/(b[0]-a[0])));return[(a[1][0]+(b[1][0]-a[1][0])*u)/255,(a[1][1]+(b[1][1]-a[1][1])*u)/255,(a[1][2]+(b[1][2]-a[1][2])*u)/255]}}
  return[.4,.3,.2];
}

function maj(S,dt,t){
  if(!S||!S.T)return;var Tt=S.T,g=S.gaz,air=S.air,on=Tt.on&&!Tt.fini;
  var c=couleur(Tt.Tb);grM.color.setRGB(c[0],c[1],c[2],T.SRGBColorSpace);
  poserGrains(dt,on,Tt.sizeB||1);
  tambour.rotation.z=on?tambour.rotation.z-dt*1.3:tambour.rotation.z;
  poserTas(Tt.fini&&Tt.res?NG:0);
  /* feu */
  var f=on?g:0;fl.forEach(function(x,i){x.userData.maj(f,t+i*.3)});luFeu.intensity=f>0?(1+f*9)*(.85+.15*Math.sin(t*12)):0;contre.intensity=on?.8+f*1.6:0;
  dessinerCadran(Tt.Tb);
  /* fumée de la cheminée, plus dense quand le grain est chaud, emportée par l'air */
  var chaud=Math.max(0,Math.min(1,(Tt.Tb-140)/110));
  if(on&&Math.random()<dt*(2+chaud*16))lesF.push({y:0,v:.5+Math.random()*.4+air*.3,ph:Math.random()*6,a:.2+chaud*.45});
  fumee.debut();for(var i=lesF.length-1;i>=0;i--){var s=lesF[i];s.y+=s.v*dt;if(s.y>3.2){lesF.splice(i,1);continue}fumee.ajoute(1.2+Math.sin(s.ph+s.y*1.4)*.25-s.y*.12*air,4.65+s.y,-.5,s.a*(1-s.y/3.2),.45+s.y*.35)}fumee.fin();
  /* étincelles du brûleur */
  if(on&&f>.3&&Math.random()<dt*f*5)lesE.push({x:(Math.random()-.5)*1.5,y:.7,z:.55,v:.4+Math.random()*.5,a:1});
  etinc.debut();for(var k=lesE.length-1;k>=0;k--){var e2=lesE[k];e2.y+=e2.v*dt;e2.a-=dt*1.1;if(e2.a<=0){lesE.splice(k,1);continue}etinc.ajoute(e2.x,e2.y,e2.z,e2.a*.7,.06)}etinc.fin();
  /* pellicule argentée qui s'envole avec l'air vers 160-190 °C */
  pellicule.debut();if(on&&Tt.Tb>150&&Tt.Tb<205&&air>.2){for(var p=0;p<8;p++){var tt=(t*.7+p*.125)%1;pellicule.ajoute(.3+tt*.8,3.0+tt*1.2+Math.sin(t*3+p)*.1,.4,(1-tt)*.5,.12)}}pellicule.fin();
}

// Grain de Bourbon pointu : profil allongé et sillon central.
function grainGeo(){var g=new T.SphereGeometry(1,24,16),p=g.attributes.position;for(var i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(z>0)z-=.25*Math.exp(-x*x*80)*Math.sqrt(Math.max(0,1-y*y));p.setXYZ(i,x*.78,y*1.12,z*.7)}g.computeVertexNormals();return g}
grains.geometry=grainGeo();tas.geometry=grainGeo();
// Ouverture sur les caféiers des Hauts, cadre de bois et cerises rouges.
mur.visible=false;var sky=new T.Mesh(new T.PlaneGeometry(40,14),new T.MeshBasicMaterial({color:0xb8d8dc}));sky.position.set(0,6,-9);sc.add(sky);
for(var h=0;h<3;h++){var hill=new T.Mesh(new T.SphereGeometry(1,20,12),M([0x789b8c,0x537a5b,0x426b4c][h],{r:1}));hill.scale.set(8,3,2);hill.position.set(-6+h*7,0,-7+h*.5);sc.add(hill)}
for(var j=0;j<5;j++){var x=-5+j*2.5;sc.add(L3.boite(.12,5,.15,M(0xa38866),x,2.5,-2.7));var br=new T.Group();br.position.set(x,0,-3.4);sc.add(br);br.add(L3.cyl(.06,.1,1.5,M(0x63452b),0,.75,0,10));for(var k=0;k<8;k++){var a=k*2.399,leaf=new T.Mesh(new T.SphereGeometry(1,12,8),M(0x487938,{r:.85}));leaf.scale.set(.32,.055,.12);leaf.position.set(Math.cos(a)*.3,1+k*.11,Math.sin(a)*.3);leaf.rotation.y=a;br.add(leaf);var berry=new T.Mesh(new T.SphereGeometry(.09,10,8),M(0xb72d31));berry.position.copy(leaf.position);berry.position.y-=.11;br.add(berry)}}
var cmdAir=L3.cyl(.17,.17,.1,M(0x54605a,{m:.7}),1.55,2.72,1.0,16);cmdAir.rotation.x=Math.PI/2;tor.add(cmdAir);cmdAir.userData.kwGesture={stage:null,id:'air',delta:5,texte:'Augmenter l’air dans le tambour'};
return{
  maj:maj,nuages:[fumee,etinc,pellicule],
  cibles:[cmdAir],
  vue:{fond:'linear-gradient(#3a2a20 0%,#2a1e18 55%,#150f0c 100%)',az:0,el:.1,larg:8.2,haut:5.6,cible:[.9,2.2,0],azMin:-.9,azMax:.9}
};
};
