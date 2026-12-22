/* Labo du miel · la ruche en 3D (Kwélafé Production · kwelafeproduction.com)
 * Cadre de cire avec 35 alvéoles : nectar qui sèche, opercule de cire, alvéoles trop humides qui
 * fermentent, abeilles ventileuses qui battent des ailes. On touche une alvéole pour la lire.
 * Fabriqué par le code, aucune image copiée. Même état que la vue 2D (`R`).
 * Seule la station 2 « La ruche » est en 3D : le butinage et la récolte se jouent au doigt sur le dessin 2D. */
Labo3D.scenes.miel=function(T,C){
var L3=C.L3,sc=C.scene,M=L3.mat,COLS=7,ROWS=5,S=.56;
function clamp(v,a,b){return v<a?a:v>b?b:v}

sc.add(new T.HemisphereLight(0xffe9c4,0x2a1a0a,.8));
var cle=new T.DirectionalLight(0xfff0d0,1.8);cle.position.set(3,6,9);cle.castShadow=true;cle.shadow.mapSize.set(1024,1024);cle.shadow.bias=-.0005;cle.shadow.normalBias=.02;
var sh=cle.shadow.camera;sh.left=-6;sh.right=6;sh.top=5;sh.bottom=-5;sh.near=1;sh.far=30;sc.add(cle);
var chaud=new T.PointLight(0xffb040,1.1,14,1.4);chaud.position.set(0,.5,4);sc.add(chaud);

/* ---------- fond de ruche et cadre en bois ---------- */
var bois=L3.canevas(256,256,function(g,w,h){g.fillStyle='#8a5a2a';g.fillRect(0,0,w,h);for(var i=0;i<h;i+=3){g.fillStyle=Math.random()<.5?'rgba(60,35,12,.25)':'rgba(255,220,160,.08)';g.fillRect(0,i,w,1+Math.random()*2)}});
var boisM=new T.MeshStandardMaterial({map:bois,roughness:.85});
var W=COLS*S*1.73+S*.9,H=(ROWS-1)*S*1.5+S*2.3,cx0=-(COLS-1)*S*1.73/2-S*.43,cy0=(ROWS-1)*S*1.5/2;
var fond=new T.Mesh(new T.PlaneGeometry(40,24),new T.MeshStandardMaterial({color:0x1d140a,roughness:1}));fond.position.set(0,0,-.6);sc.add(fond);
function bar(w,h,d,x,y,z){var m=new T.Mesh(new T.BoxGeometry(w,h,d),boisM);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;sc.add(m);return m}
bar(W+.7,.3,.5,0,cy0+H/2+.1,0);bar(W+.7,.3,.5,0,-cy0-H/2-.1+ (ROWS%2?0:0),0);bar(.3,H+.5,.5,-W/2-.1,0,0);bar(.3,H+.5,.5,W/2+.1,0,0);
bar(W+2.6,.28,.4,0,cy0+H/2+.45,0);                                  /* porte-cadre qui dépasse */
sc.add(L3.boite(W,H,.3,M(0xd9b45a,{r:.8}),0,0,-.3));                /* fond de cire */

/* ---------- alvéoles ---------- */
var cire=M(0xc99a3a,{r:.7}),vide=new T.MeshStandardMaterial({color:0x4a3318,roughness:1});
var cells=[],ctn=[];
var gO=new T.CylinderGeometry(S*.97,S*.97,.34,6),gN=new T.CylinderGeometry(S*.86,S*.86,.26,6),gC=new T.CylinderGeometry(S*.86,S*.86,.06,6);
for(var i=0;i<COLS*ROWS;i++){
  var cx=i%COLS,cy=Math.floor(i/COLS),x=cx0+(cx+(cy%2)*.5)*S*1.73,y=cy0-cy*S*1.5,g=new T.Group();g.position.set(x,y,0);g.rotation.x=Math.PI/2;sc.add(g);
  var o=new T.Mesh(gO,cire);o.castShadow=o.receiveShadow=true;g.add(o);
  var nm=new T.MeshStandardMaterial({color:0x4a3318,roughness:.15,metalness:0,envMapIntensity:.9}),n=new T.Mesh(gN,nm);n.position.y=.05;g.add(n);
  var cm=new T.MeshStandardMaterial({color:0xf2e4b8,roughness:.65}),cp=new T.Mesh(gC,cm);cp.position.y=.2;cp.visible=false;g.add(cp);
  L3.touche(g,i);cells.push({g:g,n:n,nm:nm,cp:cp,cm:cm,x:x,y:y});ctn.push(g)}
/* anneau de sélection */
var sel=new T.Mesh(new T.TorusGeometry(S*.95,.04,8,6),new T.MeshBasicMaterial({color:0xffffff}));sel.visible=false;sel.position.z=.28;sc.add(sel);sel.rotation.z=Math.PI/6;
function etiq(w,h){var cv=document.createElement('canvas');cv.width=320;cv.height=Math.round(320*h/w);var g=cv.getContext('2d'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.renderOrder=6;sc.add(m);var der=null;
  function set(t1,t2){var k=t1+'|'+t2;if(k===der)return;der=k;g.clearRect(0,0,cv.width,cv.height);g.fillStyle='rgba(16,10,4,.85)';var r=18;g.beginPath();g.moveTo(r,0);g.arcTo(cv.width,0,cv.width,cv.height,r);g.arcTo(cv.width,cv.height,0,cv.height,r);g.arcTo(0,cv.height,0,0,r);g.arcTo(0,0,cv.width,0,r);g.fill();
    g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='700 '+Math.round(cv.height*.34)+'px system-ui';g.fillText(t1,cv.width/2,cv.height*.34);g.fillStyle='#f2c230';g.font='600 '+Math.round(cv.height*.28)+'px system-ui';g.fillText(t2,cv.width/2,cv.height*.72);tx.needsUpdate=true}
  return{m:m,set:set}}
var info=etiq(2.9,.8),titre=etiq(3.4,.62);titre.m.position.set(0,cy0+H/2+1.2,.4);titre.set('La ruche','touche une alvéole pour la lire');

/* ---------- abeilles ventileuses ---------- */
var NB=40,corps=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:0xe6b422,roughness:.6}),NB),thor=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:0x4a3418,roughness:.8}),NB);
var ailes=new T.InstancedMesh(new T.PlaneGeometry(1,.5),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false}),NB*2);
[corps,thor,ailes].forEach(function(m){m.frustumCulled=false;sc.add(m)});
var rg=L3.graine(21),bd=[];for(var b=0;b<NB;b++)bd.push({x:(rg()-.5)*W*.95,y:(rg()-.5)*H*.9,z:.7+rg()*.5,ph:rg()*6,a:rg()*6.28});
var mx=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),vp=new T.Vector3(),vs=new T.Vector3();
var bulles=L3.nuage(80,{couleur:0xb8ff96});sc.add(bulles.obj);var sg=L3.graine(4);

function nectarCouleur(col,wat){return[(col[0]+(250-col[0])*wat*.6)/255,(col[1]+(240-col[1])*wat*.6)/255,(col[2]+(215-col[2])*wat*.6)/255]}

function maj(S2,dt,t){
  if(!S2||!S2.R)return;var R=S2.R,col=S2.col,F=S2.F;
  bulles.debut();
  for(var i=0;i<cells.length;i++){var cl=R.cells[i],c=cells[i];
    if(cl&&cl.fill){var wat=clamp((cl.w-16)/64,0,1),k=nectarCouleur(col,wat);c.nm.color.setRGB(k[0],k[1],k[2],T.SRGBColorSpace);c.nm.opacity=1;c.n.scale.y=1;
      c.cp.visible=!!cl.cap;if(cl.cap){c.cm.color.setHex(cl.fer?0x7a5a2a:cl.risque?0xe8c98a:0xf2e4b8)}
      if(cl.fer&&sg()<.04)bulles.ajoute(c.x+(sg()-.5)*.3,c.y,.45,.8,.12)}
    else{c.nm.color.setHex(0x4a3318);c.cp.visible=false}}
  /* bulles de fermentation */
  var nb=0;for(var j=0;j<R.cells.length;j++){if(R.cells[j].fer){var cc=cells[j];for(var u=0;u<2;u++){var tt=(t*.5+u*.5+j*.13)%1;bulles.ajoute(cc.x+Math.sin(j*3+u)*.15,cc.y+tt*.7,.5,(1-tt)*.8,.1);nb++}}}
  bulles.fin();
  /* sélection */
  var ps=R.sel!=null?cells[R.sel]:null,cs=R.sel!=null?R.cells[R.sel]:null;
  sel.visible=!!ps;if(ps){sel.position.x=ps.x;sel.position.y=ps.y;info.m.visible=true;info.m.position.set(clamp(ps.x,-W/2+1.3,W/2-1.3),ps.y+S*1.7,.9)}else info.m.visible=false;
  if(cs&&cs.fill){info.set('eau '+cs.w.toFixed(1).replace('.',',')+' %'+(cs.cap?' · operculé':''),'sucre cassé : '+Math.round(cs.inv*100)+' %')}else if(cs)info.set('alvéole vide','')
  /* abeilles : n ventileuses = curseur */
  var nBee=Math.min(NB,Math.round(F));
  for(var a=0;a<NB;a++){var d=bd[a],on=a<nBee,bx=d.x+Math.sin(t*1.6+d.ph)*.18,by=d.y+Math.cos(t*1.9+d.ph)*.12,bz=d.z+Math.sin(t*3+d.ph)*.05,s=on?1:0;
    e.set(0,0,d.a+Math.sin(t+d.ph)*.4);q.setFromEuler(e);
    vp.set(bx,by,bz);vs.set(.2*s,.12*s,.12*s);mx.compose(vp,q,vs);corps.setMatrixAt(a,mx);
    vp.set(bx+Math.cos(d.a)*.16,by+Math.sin(d.a)*.16,bz);vs.set(.1*s,.1*s,.1*s);mx.compose(vp,q,vs);thor.setMatrixAt(a,mx);
    var bat=Math.sin(t*60+d.ph)*.8;
    for(var w2=0;w2<2;w2++){e.set(bat*(w2?1:-1),0,d.a+Math.PI/2);q.setFromEuler(e);vp.set(bx+Math.cos(d.a)*.05,by+Math.sin(d.a)*.05,bz+.08);vs.set(.28*s,.14*s,1);mx.compose(vp,q,vs);ailes.setMatrixAt(a*2+w2,mx)}}
  corps.instanceMatrix.needsUpdate=thor.instanceMatrix.needsUpdate=ailes.instanceMatrix.needsUpdate=true;
}
// Abdomen annelé et nervures des ailes, avec rayon inspectable.
var ag=new T.SphereGeometry(1,20,14),pa=ag.attributes.position,colors=[];for(var i=0;i<pa.count;i++){var x=pa.getX(i),band=Math.floor((x+1)*5);var col=new T.Color(band%2?0x463321:0xe9b33b);colors.push(col.r,col.g,col.b)}ag.setAttribute('color',new T.Float32BufferAttribute(colors,3));corps.geometry=ag;corps.material.color.setHex(0xffffff);corps.material.vertexColors=true;
var wingTex=L3.canevas(96,48,function(g,w,h){g.clearRect(0,0,w,h);g.fillStyle='rgba(247,249,241,.76)';g.beginPath();g.ellipse(w*.5,h*.5,w*.46,h*.36,-.14,0,Math.PI*2);g.fill();g.strokeStyle='rgba(130,123,98,.5)';g.lineWidth=1;for(var i=0;i<5;i++){g.beginPath();g.moveTo(6,h*.5);g.quadraticCurveTo(w*.5,h*(.12+i*.16),w-6,h*.5);g.stroke()}});ailes.material.map=wingTex;ailes.material.color.setHex(0xffffff);
var ventBtn=L3.boite(.52,.3,.2,M(0x715335),-W/2-.65,-H/2+.5,.4);sc.add(ventBtn);ventBtn.userData.kwGesture={stage:null,id:'fan',delta:1,texte:'Observer une abeille ventileuse de plus'};ctn.push(ventBtn);
return{maj:maj,nuages:[bulles],cibles:ctn,
  vue:{fond:'linear-gradient(#2a1c0c 0%,#1d140a 100%)',az:0,el:.04,larg:W+2.4,haut:H+3.2,cible:[0,.5,0],azMin:-.7,azMax:.7}};
};
