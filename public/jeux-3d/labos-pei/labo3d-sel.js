/* Labo du sel de Saint-Leu · salines en 3D (Kwélafé Production · kwelafeproduction.com)
 * Pompe, quatre bassins en terrasses qui descendent, saumure qui rosit en se concentrant,
 * cristallisoir avec sel et fleur de sel, tas du saunier, vent, soleil ou nuages de pluie.
 * Fabriqué par le code, aucune image copiée. Même état que la vue 2D (`R`, vent, débit). */
Labo3D.scenes.sel=function(T,C){
var L3=C.L3,sc=C.scene,M=L3.mat;
var NB=4,PAS=2.45,X0=-3.7,LARG=2.0,PROF=1.7;
function xb(k){return X0+k*PAS}
function hb(k){return 2.7-k*.7}

var soleil=new T.DirectionalLight(0xfff1d0,2.0);soleil.position.set(6,10,8);soleil.castShadow=true;soleil.shadow.mapSize.set(1024,1024);soleil.shadow.bias=-.0005;soleil.shadow.normalBias=.03;
var sh=soleil.shadow.camera;sh.left=-10;sh.right=10;sh.top=8;sh.bottom=-4;sh.near=1;sh.far=40;sc.add(soleil);
var ciel=new T.HemisphereLight(0xcfe8f5,0x8a7a5a,.8);sc.add(ciel);

/* ---------- terrain, mer, montagne ---------- */
var terre=L3.sol('#b79b6a','rgba(80,55,25,.35)');terre.wrapS=terre.wrapT=T.RepeatWrapping;terre.repeat.set(6,3);
var sol=new T.Mesh(new T.BoxGeometry(18,.3,6),new T.MeshStandardMaterial({map:terre,roughness:1}));sol.position.set(.7,-.15,-.3);sol.receiveShadow=true;sc.add(sol);
var mer=new T.Mesh(new T.PlaneGeometry(40,12,24,6),new T.MeshStandardMaterial({color:0x2f86b8,roughness:.25,metalness:.1}));mer.rotation.x=-Math.PI/2;mer.position.set(0,-.05,8.5);sc.add(mer);
var plage=new T.Mesh(new T.PlaneGeometry(18,1.6),new T.MeshStandardMaterial({color:0xd8c58f,roughness:1}));plage.rotation.x=-Math.PI/2;plage.position.set(.7,.01,3.6);plage.receiveShadow=true;sc.add(plage);
var mont=new T.Mesh(new T.ConeGeometry(7,5,6),new T.MeshStandardMaterial({color:0x5f7a4c,roughness:1,flatShading:true}));mont.position.set(-1,2.4,-9);mont.scale.set(2.2,1,.8);sc.add(mont);
var mont2=new T.Mesh(new T.ConeGeometry(6,3.4,6),new T.MeshStandardMaterial({color:0x7a8f5c,roughness:1,flatShading:true}));mont2.position.set(8,1.6,-8);mont2.scale.set(2,1,.8);sc.add(mont2);

/* ---------- bassins ---------- */
var terreM=M(0x7a6648,{r:1}),eaux=[],sels=null,cristal=null;
var NS=140,selM=new T.MeshStandardMaterial({color:0xfafafa,roughness:.45}),mx=new T.Matrix4(),q=new T.Quaternion(),vp=new T.Vector3(),vs=new T.Vector3(),e=new T.Euler();
for(var k=0;k<NB;k++){
  var x=xb(k),h=hb(k),g=new T.Group();g.position.set(x,0,0);sc.add(g);
  g.add(L3.boite(LARG+.5,h-.05,PROF+.5,terreM,0,(h-.05)/2,0));              /* terrasse */
  /* digues */
  g.add(L3.boite(LARG+.5,.2,.18,terreM,0,h+.05,PROF/2+.16));g.add(L3.boite(LARG+.5,.2,.18,terreM,0,h+.05,-PROF/2-.16));
  g.add(L3.boite(.18,.2,PROF+.5,terreM,-LARG/2-.16,h+.05,0));g.add(L3.boite(.18,.2,PROF+.5,terreM,LARG/2+.16,h+.05,0));
  var eau=new T.Mesh(new T.BoxGeometry(LARG,.1,PROF),new T.MeshStandardMaterial({color:0x4aa8d0,roughness:.4,metalness:0,envMapIntensity:.35,transparent:true,opacity:.95}));eau.position.set(0,h-.02,0);g.add(eau);eaux.push(eau);
  if(k===NB-1){L3.touche(g,1);cristal=g}
  /* cascade vers le bassin suivant */
  if(k<NB-1){var dy=hb(k)-hb(k+1),ch=new T.Mesh(new T.BoxGeometry(.5,.05,Math.hypot(dy,PAS-LARG)),M(0x9fd2ee,{r:.1,a:.8}));ch.position.set(x+LARG/2+(PAS-LARG)/2,h-dy/2,0);ch.rotation.set(0,0,-Math.atan2(dy,PAS-LARG));ch.rotation.order='XYZ';sc.add(ch);eaux[k].userData.cascade=ch}
}
/* sel déposé dans le cristallisoir */
sels=new T.InstancedMesh(new T.BoxGeometry(1,1,1),selM,NS);sels.castShadow=true;sc.add(sels);
var sg=L3.graine(5),sd=[];for(var i=0;i<NS;i++)sd.push({x:(sg()-.5)*(LARG-.25),z:(sg()-.5)*(PROF-.25),r:sg()*3,s:.8+sg()*.5});
function poserSel(n,hL){
  for(var i=0;i<NS;i++){var d=sd[i];if(i>=n)vs.set(0,0,0);else vs.set(.1*d.s,.07*d.s,.1*d.s);
    vp.set(xb(NB-1)+d.x,hb(NB-1)+.02+hL*.05*(1-Math.hypot(d.x/LARG*2,d.z/PROF*2)*.4),d.z);e.set(0,d.r,0);q.setFromEuler(e);mx.compose(vp,q,vs);sels.setMatrixAt(i,mx)}
  sels.instanceMatrix.needsUpdate=true;
}
poserSel(0,0);

/* tas du saunier */
var tas=new T.Mesh(new T.ConeGeometry(.8,1,24),new T.MeshStandardMaterial({color:0xf6f6f0,roughness:.6,flatShading:true}));tas.position.set(xb(NB-1)+2.2,0,1.5);tas.castShadow=true;sc.add(tas);
var lePanneau=L3.canevas(256,64,function(g,w,h){g.fillStyle='#5a3a1a';g.fillRect(0,0,w,h);g.fillStyle='#f6e7c2';g.font='700 34px system-ui';g.textAlign='center';g.fillText('Sel de Saint-Leu',w/2,44)});
var pan=new T.Mesh(new T.PlaneGeometry(1.5,.38),new T.MeshBasicMaterial({map:lePanneau}));pan.position.set(xb(NB-1)+2.2,1.5,1.5);sc.add(pan);
sc.add(L3.cyl(.04,.04,1.4,M(0x4a3420),xb(NB-1)+2.2,.7,1.45,8));

/* ---------- pompe et conduite ---------- */
var pompe=new T.Group();pompe.position.set(-5.7,0,2.4);sc.add(pompe);
pompe.add(L3.boite(.9,.7,.7,M(0x4a5057,{m:.5,r:.5}),0,.35,0));pompe.add(L3.cyl(.18,.18,.5,M(0x2c3035,{m:.6,r:.4}),0,.95,0,16));
L3.touche(pompe,0);
var conduite=L3.tube([[-5.7,.9,2.4],[-5.7,3.1,1.6],[-5.7,3.4,.4],[-4.7,3.45,0],[xb(0),3.4,0]],.09,M(0xcfd5db,{m:.7,r:.3}),40);sc.add(conduite);L3.touche(conduite,0);
var tuyauMer=L3.tube([[-5.7,.4,2.4],[-5.7,.2,4],[-5.7,-.02,6]],.08,M(0x6a7077,{m:.5,r:.5}),12);sc.add(tuyauMer);
var gouttes=L3.nuage(24,{couleur:0xbfe0f5});sc.add(gouttes.obj);

/* ---------- ciel : soleil, nuages, pluie, vent ---------- */
var sol3=new T.Mesh(new T.SphereGeometry(.7,20,16),new T.MeshBasicMaterial({color:0xffd24a}));sol3.position.set(4.6,7,-3);sc.add(sol3);
var nuages=new T.Group();sc.add(nuages);
[[-3,6.3,-1],[-.8,6.7,-2],[1.4,6.2,-1],[3.4,6.6,-2],[5.4,6.3,-1]].forEach(function(p,i){var c=new T.Mesh(new T.SphereGeometry(.9,14,10),new T.MeshStandardMaterial({color:0x6c7684,roughness:1}));c.scale.set(1.7,.8,1);c.position.set(p[0],p[1],p[2]);nuages.add(c)});
nuages.visible=false;
var pluie=L3.nuage(160,{couleur:0xb4d2f0}),vent=L3.nuage(80,{couleur:0xffffff}),fleur=L3.nuage(40,{couleur:0xffffff}),buee=L3.nuage(60,{couleur:0xffffff});
[pluie,vent,fleur,buee].forEach(function(n){sc.add(n.obj)});
var gp=L3.graine(3),pg=[],vg=[];for(var i2=0;i2<160;i2++)pg.push([gp()*13-6.5,gp(),gp()*3-1.5]);for(var i3=0;i3<80;i3++)vg.push([gp(),gp()*3+2.4,gp()*5-2.5]);

function couleurEau(S,k,zones){
  var s=zones[k],u=Math.max(0,Math.min(1,(s-35)/260)),r=70+u*160,g=150+u*20-u*40,b=190-u*100;
  if(k===NB-1&&S>=300){r=240;g=150;b=120}
  return[r/255,g/255,b/255];
}
var ph=0;
function maj(S,dt,t){
  if(!S||!S.R)return;var R=S.R,vv=S.vent,on=R.on&&!R.fin,Sa=R.S;
  var zones=[35,Math.max(35,35+(Sa-35)*.3),Math.max(35,35+(Sa-35)*.65),Sa];
  for(var k=0;k<NB;k++){var c=couleurEau(Sa,k,zones);eaux[k].material.color.setRGB(c[0],c[1],c[2],T.SRGBColorSpace);
    var cas=eaux[k].userData.cascade;if(cas){cas.visible=on||R.t>0;cas.material.opacity=(.5+.3*Math.sin(t*6+k))*(S.flux>.05?1:.4)}}
  /* sel et tas */
  var n=Math.min(NS,Math.round(R.M*1.5));poserSel(n,Math.min(1,R.M/90)*3);
  var hh=Math.max(0,R.H+(R.M>0?0:0)),ech=Math.min(1,hh/110);tas.visible=hh>.5;tas.scale.set(.5+ech*1.1,.2+ech*1.8,.5+ech*1.1);tas.position.y=tas.scale.y*.5;
  pan.visible=true;
  /* soleil ou pluie */
  var pl=R.rain>0;nuages.visible=pl;sol3.visible=!pl;soleil.intensity=pl?.6:2.0;ciel.intensity=pl?.55:.8;
  nuages.children.forEach(function(c,i){c.position.x+=Math.sin(t*.4+i)*dt*.1});
  pluie.debut();if(pl){for(var i=0;i<pg.length;i++){var d=pg[i],yy=6-((t*5+d[1]*6)%6);pluie.ajoute(-3+d[0]*1.2+(i%5)*1.6,yy,d[2],.55,.06)}}pluie.fin();
  /* vent : traînées qui défilent plus vite */
  ph+=dt*(.25+vv*1.4);
  vent.debut();for(var j=0;j<vg.length;j++){var w=vg[j],xx=((w[0]+ph*(.4+(j%4)*.15))%1)*14-7;vent.ajoute(xx,w[1],w[2],.25+vv*.55,.2+vv*.15)}vent.fin();
  /* buée d'évaporation au-dessus des bassins */
  buee.debut();if(on&&!pl){for(var b2=0;b2<NB;b2++)for(var u=0;u<3;u++){var tt=(t*(.25+vv*.4)+u/3+b2*.2)%1;buee.ajoute(xb(b2)+Math.sin(b2*3+u*2+t)*.6,hb(b2)+.1+tt*1.1,Math.cos(b2+u)*.5,(1-tt)*.18*(.3+vv),.4)}}buee.fin();
  /* fleur de sel en surface */
  fleur.debut();var nf=Math.min(36,Math.round((R.F)*20));for(var f=0;f<nf;f++){var gf=sd[f];fleur.ajoute(xb(NB-1)+gf.x*.95,hb(NB-1)+.1,gf.z*.95,.9,.07)}fleur.fin();
  /* gouttes qui montent dans la conduite */
  gouttes.debut();if(on||S.flux>.05)for(var gg=0;gg<8;gg++){var tt2=(t*.5*(.3+S.flux)+gg/8)%1,p=conduite.userData.courbe.getPoint(tt2);gouttes.ajoute(p.x,p.y,p.z,.9,.18)}gouttes.fin();
  /* vagues */
  var pos=mer.geometry.attributes.position;for(var v=0;v<pos.count;v++){pos.setZ(v,Math.sin(pos.getX(v)*.5+t*1.2)*.06+Math.cos(pos.getY(v)*.7+t)*.05)}pos.needsUpdate=true;
}

// Littoral basaltique de Saint-Leu : roche sombre, bord salin et écume.
sol.material.map=L3.sol('#484b48','rgba(16,18,18,.4)');sol.material.map.wrapS=sol.material.map.wrapT=T.RepeatWrapping;sol.material.map.repeat.set(6,3);plage.material.map=L3.sol('#55544f','rgba(25,27,26,.35)');plage.material.color.setHex(0xb8b8b2);
var rockR=L3.graine(92),rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),M(0x444745,{r:1}),90),rmat=new T.Matrix4(),rq=new T.Quaternion(),rp=new T.Vector3(),rs=new T.Vector3();for(var i=0;i<90;i++){rp.set(-8+rockR()*18,.01,2.8+rockR()*1.5);rs.set(.18+rockR()*.38,.12+rockR()*.23,.2+rockR()*.4);rq.setFromAxisAngle(new T.Vector3(0,1,0),rockR()*6);rmat.compose(rp,rq,rs);rocks.setMatrixAt(i,rmat)}sc.add(rocks);
var rake=new T.Group();rake.position.set(xb(NB-1)+1.4,.15,1.55);sc.add(rake);rake.add(L3.boite(1,.08,.28,M(0x8b6c48),0,.12,0));var handle=L3.cyl(.035,.035,1.8,M(0x8b6c48),0,.85,.25,10);handle.rotation.x=.45;rake.add(handle);rake.userData.kwGesture={stage:null,texte:'Râteau du saunier : ramasser les cristaux de sel dans le bassin de récolte.'};
return{
  maj:maj,nuages:[gouttes,pluie,vent,fleur,buee],
  cibles:[rake,pompe,conduite,cristal],
  vue:{fond:'linear-gradient(#bfe3f0 0%,#e9efe0 60%,#f1e6b8 100%)',az:.12,el:.42,larg:13,haut:7.2,cible:[.2,2.3,.8],azMin:-.8,azMax:.8}
};
};
