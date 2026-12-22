/* Labo de la canne · sucrerie en 3D (Kwélafé Production · kwelafeproduction.com)
 * Une seule scène avec les cinq stations côte à côte : moulin à trois rouleaux, clarificateur,
 * effets d'évaporation, cuite sous vide (hublot), centrifugeuse. La caméra glisse vers la station
 * de l'étape en cours. Fabriqué par le code, aucune image copiée. Même état que la vue 2D.
 * Le bilan (station 6) revient au dessin 2D. */
Labo3D.scenes.canne=function(T,C){
var L3=C.L3,sc=C.scene,M=L3.mat;
var SX=[-12,-2,7.5,17,26];
var acier=M(0x9aa2aa,{m:.8,r:.35}),gris=M(0x5b6168,{m:.5,r:.5}),sombre=M(0x3a3f45,{m:.4,r:.6});
function clamp(v,a,b){return v<a?a:v>b?b:v}

sc.add(new T.HemisphereLight(0xe8f4f0,0x8a7a5a,.85));
var sun=new T.DirectionalLight(0xfff1d8,1.8);sun.position.set(6,12,10);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;
var sh=sun.shadow.camera;sh.left=-18;sh.right=18;sh.top=9;sh.bottom=-4;sh.near=1;sh.far=50;sc.add(sun);
var lum=new T.PointLight(0xffc27a,0,9,1.4);lum.position.set(SX[3],2,3);sc.add(lum);

/* ---------- hall ---------- */
var dalle=L3.sol('#8c6b45','rgba(50,35,15,.35)');dalle.wrapS=dalle.wrapT=T.RepeatWrapping;dalle.repeat.set(20,3);
var plan=new T.Mesh(new T.PlaneGeometry(64,10),new T.MeshStandardMaterial({map:dalle,roughness:1}));plan.rotation.x=-Math.PI/2;plan.position.set(7,0,.5);plan.receiveShadow=true;sc.add(plan);
var mur=new T.Mesh(new T.PlaneGeometry(64,9),new T.MeshStandardMaterial({color:0xcfe0da,roughness:1}));mur.position.set(7,4.5,-4);sc.add(mur);
var bande=new T.Mesh(new T.PlaneGeometry(64,.5),new T.MeshStandardMaterial({color:0x6d8f6a,roughness:1}));bande.position.set(7,1,-3.98);sc.add(bande);
/* centrale et chaudière derrière le moulin */
var chaud=new T.Group();chaud.position.set(-7.5,0,-2.9);sc.add(chaud);
chaud.add(L3.boite(1.6,2.6,1.2,M(0x8a4524,{r:.7}),0,1.3,0));chaud.add(L3.cyl(.2,.22,2.6,M(0x6a3216),.4,3.6,0,16));
var fumC=L3.nuage(30,{couleur:0xeeeeee});sc.add(fumC.obj);

/* ---------- étiquettes ---------- */
function etiq(txt,x,y,z,w,h){var cv=document.createElement('canvas');cv.width=256;cv.height=Math.round(256*h/w);var g=cv.getContext('2d'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.position.set(x,y,z);m.renderOrder=6;sc.add(m);
  var der=null;function set(t,col){if(t===der)return;der=t;g.clearRect(0,0,cv.width,cv.height);g.fillStyle='rgba(16,24,22,.78)';var r=cv.height/2;g.beginPath();g.moveTo(r,0);g.arcTo(cv.width,0,cv.width,cv.height,r);g.arcTo(cv.width,cv.height,0,cv.height,r);g.arcTo(0,cv.height,0,0,r);g.arcTo(0,0,cv.width,0,r);g.fill();g.fillStyle=col||'#fff';g.font='700 '+Math.round(cv.height*.52)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,cv.width/2,cv.height/2+2);tx.needsUpdate=true}
  set(txt);return{m:m,set:set}}
etiq('1 Broyage',SX[0],4.4,1.2,2.2,.5);etiq('2 Clarification',SX[1],4.2,1.2,2.6,.5);etiq('3 Évaporation',SX[2],4.6,1.4,2.6,.5);etiq('4 Cuite',SX[3],4.7,1.5,2,.5);etiq('5 Turbinage',SX[4],3.5,1.5,2.4,.5);

/* ====== 1. Moulin ====== */
var x1=SX[0],moulin=new T.Group();moulin.position.set(x1,0,0);sc.add(moulin);
moulin.add(L3.boite(3.3,.2,1.6,gris,0,.1,0));
moulin.add(L3.boite(2.7,2.6,.14,gris,0,1.5,-.7));moulin.add(L3.boite(.2,2.6,1.5,gris,-1.4,1.4,0));moulin.add(L3.boite(.2,2.6,1.5,gris,1.4,1.4,0));
var rm=M(0x8a9199,{m:.7,r:.35});rm.flatShading=true;
var rouleaux=[[-.62,2.1],[.62,2.1],[0,1.0]].map(function(p){var g=new T.Group();g.position.set(p[0],p[1],0);var c=new T.Mesh(new T.CylinderGeometry(.55,.55,1.2,12),rm);c.rotation.x=Math.PI/2;c.castShadow=true;g.add(c);moulin.add(g);return g});
/* bac à jus */
var bac=L3.boite(2.4,.5,1.3,M(0x6f7b32,{r:.6}),0,.45,0);moulin.add(bac);
var jusM=new T.Mesh(new T.BoxGeometry(2.2,.05,1.1),M(0xb8b04a,{r:.2,a:.95}));jusM.position.set(0,.72,0);moulin.add(jusM);
/* tapis de canne (gauche) et de bagasse (droite) */
sc.add(L3.boite(4.4,.14,1.1,sombre,x1-3.6,2.55,0));sc.add(L3.boite(4.6,.14,1.1,sombre,x1+3.7,.95,0));
[[x1-5.4,2.4],[x1-1.9,2.4],[x1+1.6,.8],[x1+5.8,.8]].forEach(function(p){sc.add(L3.cyl(.07,.07,.9,gris,p[0],p[1]/2,0,8))});
var NC=26,cane=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8),M(0x86a548,{r:.7}),NC);cane.castShadow=true;sc.add(cane);
var NBg=22,bag=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:0xc9ae6a,roughness:1}),NBg);bag.castShadow=true;sc.add(bag);
var pileB=new T.Mesh(new T.ConeGeometry(.9,.9,14),new T.MeshStandardMaterial({color:0xc9ae6a,roughness:1,flatShading:true}));pileB.position.set(x1+6.5,.45,0);sc.add(pileB);
/* imbibition */
sc.add(L3.tube([[x1+1.9,3.8,0],[x1+1.9,3.0,0]],.07,M(0x7fb7d8,{r:.3}),6));var goutI=L3.nuage(24,{couleur:0xbfe0f5});sc.add(goutI.obj);var gouJ=L3.nuage(30,{couleur:0xd9d070});sc.add(gouJ.obj);
L3.touche(moulin,0);L3.touche(pileB,1);
var mx=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),vp=new T.Vector3(),vs=new T.Vector3();
var rc=L3.graine(8),cd=[];for(var i=0;i<NC;i++)cd.push([i/NC,rc()*.3,rc()*.6-.3,rc()*.5]);
var rb=L3.graine(12),bd=[];for(var i2=0;i2<NBg;i2++)bd.push([i2/NBg,rb()*.2,rb()*6]);
var lab1=etiq('bagasse 320 kg/t',x1+4,1.6,.9,2.4,.4);

/* ====== 2. Clarificateur ====== */
var x2=SX[1];
var verre=new T.MeshStandardMaterial({color:0xcfe0e8,transparent:true,opacity:.22,roughness:.1,side:T.DoubleSide,depthWrite:false});
var cuve=new T.Mesh(new T.CylinderGeometry(1.35,1.35,2.8,40,1,true),verre);cuve.position.set(x2,1.6,0);sc.add(cuve);
var fond2=new T.Mesh(new T.CylinderGeometry(1.4,1.2,.3,40),gris);fond2.position.set(x2,.2,0);fond2.castShadow=true;sc.add(fond2);
var liq2=new T.Mesh(new T.CylinderGeometry(1.3,1.3,2.3,40),new T.MeshStandardMaterial({color:0xc8b45a,roughness:.25,transparent:true,opacity:.82,depthWrite:false}));liq2.position.set(x2,1.45,0);sc.add(liq2);
var boue=new T.Mesh(new T.CylinderGeometry(1.2,1.1,.4,40),new T.MeshStandardMaterial({color:0x5c3f22,roughness:1}));boue.position.set(x2,.55,0);sc.add(boue);
var rondC=new T.Mesh(new T.TorusGeometry(1.38,.05,8,40),acier);rondC.rotation.x=Math.PI/2;rondC.position.set(x2,3.0,0);sc.add(rondC);
var floc=L3.nuage(60,{couleur:0x6e5028});sc.add(floc.obj);var vap2=L3.nuage(24,{couleur:0xffffff});sc.add(vap2.obj);
L3.touche(cuve,2);
/* lait de chaux */
var chx=new T.Group();chx.position.set(x2-3.1,0,0);sc.add(chx);chx.add(L3.cyl(.6,.6,1.6,new T.MeshStandardMaterial({color:0xf2f4f5,roughness:.5}),0,.8,0,24));L3.touche(chx,3);
sc.add(L3.tube([[x2-2.5,1.2,0],[x2-1.9,1.2,0],[x2-1.9,2.7,0],[x2-1.1,2.7,0]],.06,M(0xe8e8e8,{r:.4}),20));var goutC=L3.nuage(16,{couleur:0xffffff});sc.add(goutC.obj);
etiq('lait de chaux',x2-3.1,2.0,.8,1.8,.38);
/* thermomètre et pH */
var th=L3.cyl(.07,.07,1.6,M(0xdddddd,{r:.2}),x2+1.9,1.2,.6,12);sc.add(th);var thR=L3.cyl(.045,.045,1,M(0xe83a2a,{r:.3,e:0xe83a2a,ei:.3}),x2+1.9,.5,.6,12);sc.add(thR);
var lampe=new T.Mesh(new T.SphereGeometry(.28,20,16),new T.MeshStandardMaterial({color:0x3fbf7a,emissive:0x3fbf7a,emissiveIntensity:.5}));lampe.position.set(x2+2.6,1.0,.6);sc.add(lampe);sc.add(L3.cyl(.05,.05,1,gris,x2+2.6,.5,.6,8));
var ePh=etiq('pH 7,2',x2+2.6,1.55,.6,1.3,.38),eT=etiq('100 °C',x2+1.9,2.25,.6,1.3,.38);
var eBoue=etiq('écumes (boues)',x2,-.05,1.55,2.2,.38);eBoue.m.visible=false;

/* ====== 3. Effets d'évaporation ====== */
var effets=[];
for(var f=0;f<5;f++){var xe=SX[2]+(f-2)*2.0,gp=new T.Group();gp.position.set(xe,0,0);sc.add(gp);
  var par=new T.Mesh(new T.CylinderGeometry(.72,.72,3.2,28,1,true),verre.clone());par.position.y=1.8;gp.add(par);
  var fnd=L3.cyl(.76,.6,.3,gris,0,.25,0,28);gp.add(fnd);
  var lq=new T.Mesh(new T.CylinderGeometry(.66,.66,1.9,28),new T.MeshStandardMaterial({color:0xc8b45a,roughness:.25,transparent:true,opacity:.88,depthWrite:false}));lq.position.y=1.25;gp.add(lq);
  var cap=new T.Mesh(new T.SphereGeometry(.72,24,10,0,Math.PI*2,0,Math.PI/2),gris);cap.position.y=3.4;gp.add(cap);
  var et=etiq('60 %',xe,4.5,0,1.1,.36),en=etiq('effet '+(f+1),xe,-.15,1.1,1.2,.32);
  effets.push({g:gp,par:par,lq:lq,et:et,en:en,x:xe});L3.touche(gp,4)}
var bulles=L3.nuage(150,{couleur:0xffffff});sc.add(bulles.obj);var vapE=L3.nuage(60,{couleur:0xffffff});sc.add(vapE.obj);
var tuyV=[];for(var f2=0;f2<4;f2++){var t=L3.tube([[effets[f2].x,4.1,0],[effets[f2].x+1.0,4.6,0],[effets[f2+1].x,4.1,0]],.05,M(0xe8e8e8,{m:.4}),16);sc.add(t);tuyV.push(t)}
var eJ=etiq('jus clair',SX[2]-5.2,2.2,.8,1.6,.38),eS=etiq('sirop',SX[2]+5.2,2.2,.8,1.4,.38);

/* ====== 4. Cuite sous vide ====== */
var x4=SX[3];
var cuit=L3.tour([[0,0],[1.7,0],[1.8,.25],[1.8,1.7],[1.35,2.5],[.55,3.0],[.3,3.5],[0,3.5]],M(0x6a7078,{m:.6,r:.4}),40);cuit.position.set(x4,.3,0);sc.add(cuit);L3.touche(cuit,5);
sc.add(L3.cyl(.9,1.1,.3,gris,x4,.15,0,24));[[-1.2,-.7],[1.2,-.7],[-1.2,.7],[1.2,.7]].forEach(function(p){sc.add(L3.cyl(.08,.08,.3,gris,x4+p[0],.15,p[1],8))});
var hub=document.createElement('canvas');hub.width=hub.height=256;var hg=hub.getContext('2d'),hubT=new T.CanvasTexture(hub);hubT.colorSpace=T.SRGBColorSpace;
var hubM=new T.Mesh(new T.CircleGeometry(.85,40),new T.MeshBasicMaterial({map:hubT}));hubM.position.set(x4,1.6,1.85);sc.add(hubM);
var hubB=new T.Mesh(new T.TorusGeometry(.85,.08,10,40),acier);hubB.position.set(x4,1.6,1.85);sc.add(hubB);
var vapC=L3.nuage(30,{couleur:0xffffff});sc.add(vapC.obj);
var jauge=etiq('sursat. 1,00',x4+2.8,3.1,.6,2.0,.4);
var jg=document.createElement('canvas');jg.width=48;jg.height=256;var jgx=jg.getContext('2d'),jgT=new T.CanvasTexture(jg);jgT.colorSpace=T.SRGBColorSpace;
var jgM=new T.Mesh(new T.PlaneGeometry(.38,2.2),new T.MeshBasicMaterial({map:jgT}));jgM.position.set(x4+2.8,1.6,.6);sc.add(jgM);var jgd=-1;
function dessJauge(S){var r=Math.round(S*100);if(r===jgd)return;jgd=r;var g=jgx,h=256;g.clearRect(0,0,48,h);g.fillStyle='#10100f';g.fillRect(0,0,48,h);
  function Y(v){return h-(v-.8)/.8*h}[[.8,1,'#d44'],[1,1.05,'#e0a030'],[1.05,1.28,'#3fbf7a'],[1.28,1.45,'#e0a030'],[1.45,1.6,'#d44']].forEach(function(z){g.globalAlpha=.7;g.fillStyle=z[2];g.fillRect(4,Y(z[1]),40,Y(z[0])-Y(z[1]))});
  g.globalAlpha=1;g.fillStyle='#fff';g.fillRect(0,Y(clamp(S,.8,1.6))-3,48,6);jgT.needsUpdate=true}
function dessHublot(Cc,t){var g=hg,R=118,cx=128,cy=128;g.clearRect(0,0,256,256);var S=Cc?Cc.S:.9,k=clamp((S-.9)/.6,0,1);
  var gr=g.createRadialGradient(cx,cy,10,cx,cy,R);gr.addColorStop(0,'rgb('+Math.round(200+k*20)+','+Math.round(150+k*10)+',80)');gr.addColorStop(1,'rgb(150,100,50)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R,0,7);g.fill();
  if(Cc){Cc.cry.forEach(function(c){var rr=Math.sqrt(c.r)*R*.8,x=cx+Math.cos(c.a+t*.05)*rr,y=cy+Math.sin(c.a+t*.05)*rr,sz=4+Cc.size*22*(.8+.4*Math.sin(c.ph));g.fillStyle='rgba(255,246,220,.96)';g.strokeStyle='rgba(120,90,50,.6)';g.lineWidth=1.5;g.save();g.translate(x,y);g.rotate(c.ph+t*.1);g.beginPath();g.moveTo(-sz,0);g.lineTo(0,-sz*.8);g.lineTo(sz,0);g.lineTo(0,sz*.8);g.closePath();g.fill();g.stroke();g.restore()});
    var nf=Math.round(clamp(Cc.fines,0,1.2)*70);for(var i=0;i<nf;i++){var a=(i*2.399)%6.28,rd=Math.sqrt((i*.6180339)%1)*R*.85;g.fillStyle='rgba(255,255,255,.8)';g.fillRect(cx+Math.cos(a)*rd,cy+Math.sin(a)*rd,3,3)}}
  hubT.needsUpdate=true}

/* ====== 5. Centrifugeuse ====== */
var x5=SX[4];
var carter=new T.Mesh(new T.CylinderGeometry(1.45,1.35,1.2,40,1,true),new T.MeshStandardMaterial({color:0x8a9199,metalness:.7,roughness:.4,side:T.DoubleSide}));carter.position.set(x5,.9,0);carter.castShadow=true;sc.add(carter);
sc.add(L3.cyl(1.4,1.5,.25,gris,x5,.3,0,40));
var rayure=L3.canevas(128,128,function(g,w,h){g.fillStyle='#c2c8ce';g.fillRect(0,0,w,h);g.fillStyle='#2a2e32';for(var i=0;i<w;i+=8)for(var j=0;j<h;j+=8)g.fillRect(i+2,j+2,4,4)});rayure.wrapS=rayure.wrapT=T.RepeatWrapping;rayure.repeat.set(8,1);
var panier=new T.Group();panier.position.set(x5,.95,0);sc.add(panier);
panier.add(new T.Mesh(new T.CylinderGeometry(1.05,1.05,.95,40,1,true),new T.MeshStandardMaterial({map:rayure,metalness:.6,roughness:.4,side:T.DoubleSide})));
var gateau=new T.Mesh(new T.CylinderGeometry(.98,.98,.7,40,1,true),new T.MeshStandardMaterial({color:0xd9a860,roughness:.8,side:T.DoubleSide}));panier.add(gateau);
var barre=L3.boite(2.1,.06,.08,acier,0,.5,0);panier.add(barre);
var melG=L3.nuage(80,{couleur:0x4a2a12}),lavG=L3.nuage(40,{couleur:0xbfe0f5});sc.add(melG.obj);sc.add(lavG.obj);
sc.add(L3.tube([[x5+.2,3.2,0],[x5+.2,2.3,0]],.07,M(0x7fb7d8,{r:.3}),6));
var sucreP=new T.Mesh(new T.ConeGeometry(.9,1,16),new T.MeshStandardMaterial({color:0xd9b27a,roughness:.8,flatShading:true}));sucreP.position.set(x5+3.0,.4,.2);sucreP.castShadow=true;sc.add(sucreP);
var meT=L3.cyl(.6,.6,1.3,M(0x3d2312,{r:.5}),x5-3.0,.65,.2,24);sc.add(meT);
etiq('sucre roux',x5+3.0,1.5,.9,1.7,.38);etiq('mélasse',x5-3.0,1.55,.9,1.4,.38);
var ePur=etiq('pureté 96 %',x5,2.4,1.1,2.0,.4);

/* ====== boucle ====== */
var VUE={fond:'linear-gradient(#bcd9d4 0%,#e1ddb8 70%,#a8a080 100%)',az:0,el:.2,larg:8.6,haut:5.8,cible:[SX[0],2.0,0],azMin:-.7,azMax:.7};
var ph=0,fl=[];
function maj(S,dt,t){
  if(!S||!S.O)return;var O=S.O,Cc=S.C,et=S.et,g=S.g;
  /* caméra qui glisse vers la station courante */
  var ce=L3.etat.cible,i=clamp(et,1,5)-1,k=Math.min(1,dt*3.2);ce.x+=(SX[i]-ce.x)*k;ce.y+=(2.0-ce.y)*k;
  VUE.larg+=((i===2?12.8:8.6)-VUE.larg)*k;
  /* 1 moulin */
  var sp=t*1.4;rouleaux.forEach(function(r,j){r.rotation.z=(j===1?-1:1)*sp*(j===2?1:-1)});
  ph+=dt*.45;
  for(var a=0;a<NC;a++){var d=cd[a],u=(ph+d[0])%1;vs.set(.07,.95,.07);vp.set(x1-5.7+u*4.2,2.75+d[1]*.3,d[2]*.35);e.set(0,0,Math.PI/2+(d[3]-.25)*.3);q.setFromEuler(e);mx.compose(vp,q,vs);cane.setMatrixAt(a,mx)}cane.instanceMatrix.needsUpdate=true;
  bag.material.color.set(O.hum>50?0xb69a5a:O.hum>46?0xc9ae6a:0xd9c07a);
  for(var b=0;b<NBg;b++){var d2=bd[b],u2=(ph*.8+d2[0])%1;vs.set(.22,.09,.12);vp.set(x1+1.5+u2*4.2,1.1+d2[1]*.1,(d2[2]-3)*.08);e.set(0,0,d2[2]);q.setFromEuler(e);mx.compose(vp,q,vs);bag.setMatrixAt(b,mx)}bag.instanceMatrix.needsUpdate=true;
  jusM.scale.set(1,1+O.E*8,1);jusM.position.y=.7+jusM.scale.y*.025;
  pileB.scale.set(1,.7+O.hum*.003,1);
  goutI.debut();if(g.imb>0)for(var q1=0;q1<Math.min(14,g.imb);q1++){var tt=(t*1.1+q1/14)%1;goutI.ajoute(x1+1.9,3.8-tt*1.2,0,.9,.14)}goutI.fin();
  gouJ.debut();for(var q2=0;q2<14;q2++){var tt2=(t*1.3+q2/14)%1;gouJ.ajoute(x1-.9+(q2%7)*.3,1.2-tt2*.45,((q2*7)%5-2)*.1,.9*(1-tt2*.4),.12)}gouJ.fin();
  lab1.m.visible=true;
  fumC.debut();for(var s1=0;s1<12;s1++){var ts=(t*.35+s1/12)%1;fumC.ajoute(-7.1+Math.sin(s1*3+t)*.18,4.9+ts*2.4,-2.9,.5*(1-ts),.55+ts*.5)}fumC.fin();
  /* 2 clarificateur */
  var tr=1-O.clar;liq2.material.color.setRGB((200-tr*60)/255,(190-tr*70)/255,(90-tr*20)/255,T.SRGBColorSpace);
  boue.scale.y=.5+O.clar*1.3;boue.position.y=.35+boue.scale.y*.2;
  floc.debut();var nf=Math.round(48*clamp((g.tcl-70)/30,0,1)*clamp(g.chaux/60,.2,1.2));for(var z=0;z<nf;z++){var ph2=(z*.618)%1,fy=2.6-((t*(.25+ph2*.3)+ph2)%1)*2.0;floc.ajoute(x2+Math.cos(z*2.4)*Math.sqrt(ph2)*1.0,fy,Math.sin(z*2.4)*Math.sqrt(ph2)*1.0,.75,.09+ph2*.08)}floc.fin();
  vap2.debut();if(g.tcl>96)for(var v=0;v<8;v++){var tv=(t*.4+v/8)%1;vap2.ajoute(x2+Math.sin(v*2+t)*.5,2.9+tv*1.0,Math.cos(v)*.4,.35*(1-tv),.5)}vap2.fin();
  goutC.debut();for(var c=0;c<6;c++){var tc=(t*.8+c/6)%1;goutC.ajoute(x2-1.9,1.2+tc*1.5,0,clamp(g.chaux/60,.1,1),.12)}goutC.fin();
  var hT=clamp((g.tcl-40)/80,.1,1)*1.5;thR.scale.y=hT;thR.position.y=.4+hT/2;
  var phc=O.pH<6.6?0xe8504a:O.pH>8?0xd94ab0:(O.pH>=6.9&&O.pH<=7.6)?0x3fbf7a:0xe0a030;lampe.material.color.setHex(phc);lampe.material.emissive.setHex(phc);
  ePh.set('pH '+O.pH.toFixed(1).replace('.',','));eT.set(Math.round(g.tcl)+' °C');
  /* 3 évaporation */
  var bj=O.brixJ,bs=O.brixS,nEf=g.eff;bulles.debut();vapE.debut();
  effets.forEach(function(E,n){var on=n<nEf;E.par.material.opacity=on?.22:.07;E.lq.visible=on;E.et.m.visible=on;E.en.m.visible=on;
    if(on){var br=bj+(bs-bj)*(n+1)/nEf,dk=clamp((br-12)/60,0,1);E.lq.material.color.setRGB((205-dk*60)/255,(180-dk*80)/255,(90-dk*55)/255,T.SRGBColorSpace);E.et.set(Math.round(br)+' %');
      var nb=Math.round(g.vap/100*20*(1-n*.05));for(var bb=0;bb<nb;bb++){var ph3=(bb*.7071+n*.3)%1,by=.6+((t*(.5+ph3*.6)+ph3)%1)*1.8;bulles.ajoute(E.x+Math.cos(bb*2.4)*Math.sqrt(ph3)*.5,by,Math.sin(bb*2.4)*Math.sqrt(ph3)*.5,.55,.07+ph3*.06)}
      if(g.vap>10)for(var vv=0;vv<3;vv++){var tvv=(t*.5+vv/3+n*.2)%1;vapE.ajoute(E.x,3.8+tvv*1.0,0,.4*(1-tvv)*g.vap/100,.5)}}});
  bulles.fin();vapE.fin();tuyV.forEach(function(tb,n){tb.visible=n<nEf-1});
  eJ.set('jus clair '+Math.round(bj)+' %');eS.set('sirop '+Math.round(bs)+' %');
  /* 4 cuite */
  dessHublot(Cc,t);dessJauge(Cc?Cc.S:.88);jauge.set('sursat. '+(Cc?Cc.S:.88).toFixed(2).replace('.',','));lum.intensity=(Cc&&Cc.on)?1.2:.4;
  vapC.debut();for(var w=0;w<8;w++){var tw=(t*.35+w/8)%1;vapC.ajoute(x4+Math.sin(w*2+t)*.2,3.9+tw*1.6,0,.5*(1-tw),.5+tw*.4)}vapC.fin();
  /* 5 centrifugeuse */
  var om=g.vit/1600*14;panier.rotation.y+=dt*om;
  var q5=O.purete,cl=clamp((q5-88)/10,0,1);gateau.material.color.setRGB((.85-.0*cl)+.0,(.66+.12*cl),(.38+.22*cl),T.SRGBColorSpace);
  melG.debut();var nm=Math.round(clamp((g.vit-300)/1300,0,1)*60)+8;for(var m=0;m<nm;m++){var ang=m*2.399+t*om*.5,tm=(t*1.6+m*.137)%1,rr=1.1+tm*.7;melG.ajoute(x5+Math.cos(ang)*rr,1.2-tm*.9,Math.sin(ang)*rr,.8*(1-tm),.09)}melG.fin();
  lavG.debut();if(g.lav>0){var nl=Math.round(g.lav/100*20);for(var l=0;l<nl;l++){var tl=(t*1.3+l/nl)%1;lavG.ajoute(x5+.2+Math.cos(l)*.15,2.3-tl*1.0,Math.sin(l)*.15,.9*(1-tl*.3),.1)}}lavG.fin();
  var rec=clamp(O.rec,0,1);sucreP.scale.set(.6+rec*.8,.4+rec*1.5,.6+rec*.8);sucreP.position.y=sucreP.scale.y*.5;
  ePur.set('pureté '+O.purete.toFixed(1).replace('.',',')+' %');
}
// Rainures des rouleaux et champ de cannes au-delà des ouvertures du hall.
rouleaux.forEach(function(r){for(var i=0;i<16;i++){var a=i*Math.PI*2/16,bar=L3.boite(.055,.055,1.22,M(0x4c5357,{m:.75}),.54*Math.cos(a),.54*Math.sin(a),0);bar.rotation.z=a;r.add(bar)}});
mur.visible=false;bande.visible=false;var bg=new T.Mesh(new T.PlaneGeometry(85,10),new T.MeshBasicMaterial({color:0xb9d7dc}));bg.position.set(7,4.5,-11);sc.add(bg);
var caneField=new T.InstancedMesh(new T.CylinderGeometry(.045,.065,1.7,7),M(0x6a8c42,{r:.95}),220),fieldMat=new T.Matrix4(),fieldQ=new T.Quaternion(),fieldP=new T.Vector3(),fieldS=new T.Vector3(1,1,1);
for(var i=0;i<220;i++){var x=-25+i%55*1.15,z=-4.5-Math.floor(i/55)*1.1;fieldP.set(x,.85,z);fieldQ.setFromAxisAngle(new T.Vector3(0,0,1),Math.sin(i)*.08);fieldMat.compose(fieldP,fieldQ,fieldS);caneField.setMatrixAt(i,fieldMat)}sc.add(caneField);
for(var i=0;i<8;i++){var x=-23+i*8;sc.add(L3.boite(.2,5,.2,gris,x,2.5,-3.8));sc.add(L3.boite(8,.15,.25,gris,x+4,4.8,-3.8))}
var pValve=L3.cyl(.24,.24,.13,M(0xa54a32,{m:.35}),x1+1.35,2.7,1,18);pValve.rotation.x=Math.PI/2;sc.add(pValve);pValve.userData.kwGesture={stage:1,id:'press',delta:5,texte:'Augmenter la pression des rouleaux'};
return{maj:maj,nuages:[fumC,goutI,gouJ,floc,vap2,goutC,bulles,vapE,vapC,melG,lavG],cibles:[pValve,moulin,pileB,cuve,chx,effets[0].g,effets[1].g,effets[2].g,effets[3].g,effets[4].g,cuit],vue:VUE};
};
