/* Labos péi · moteur d'atelier 3D (Kwélafé Production · kwelafeproduction.com)
 * Pour les labos « assistant » (étapes + curseurs) : une longue paillasse, une station par étape,
 * la caméra glisse vers l'étape en cours. Bibliothèque d'objets fabriqués par le code
 * (bol, marmite, bocal, planche, morceaux, cuve, tonneau, mortier, four, séchoir, flammes, vapeur).
 * Aucune image copiée. Chaque labo déclare sa scène : Labo3D.atelier('nom', {mur, bande, pas, build}).
 * build(K) crée les objets autour de K.sx(i) (station i, de 0 à n-1) et renvoie {maj(v,k,t,dt)}.
 * La page fournit lire() = {k: étape en cours (1..n), v: valeurs des curseurs et de l'état}. */
Labo3D.atelier=function(nom,def){
Labo3D.scenes[nom]=function(T,C){
var L3=C.L3,sc=C.scene,M=L3.mat,SP=def.pas||9,V3=T.Vector3;
function clamp(v,a,b){return v<a?a:v>b?b:v}
var K={T:T,L3:L3,sc:sc,M:M,clamp:clamp,ticks:[],nuages:[],cibles:[],sx:function(i){return i*SP}};
K.rgb=function(m,c){m.color.setRGB(c[0]/255,c[1]/255,c[2]/255,T.SRGBColorSpace)};
K.mix=function(a,b,u){u=clamp(u,0,1);return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]};

/* ---------- lumières, paillasse, mur ---------- */
sc.add(new T.HemisphereLight(0xfff0dc,0x6a5030,.95));
var sun=new T.DirectionalLight(0xfff2dc,1.7);sun.position.set(4,9,8);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;
var sh=sun.shadow.camera;sh.left=-9;sh.right=9;sh.top=7;sh.bottom=-3;sh.near=1;sh.far=40;sc.add(sun);
var bois=L3.canevas(256,256,function(g,w,h){g.fillStyle=def.table||'#9a6a36';g.fillRect(0,0,w,h);for(var i=0;i<h;i+=3){g.fillStyle=Math.random()<.5?'rgba(50,28,8,.22)':'rgba(255,225,170,.08)';g.fillRect(0,i,w,1+Math.random()*2)}});
bois.wrapS=bois.wrapT=T.RepeatWrapping;bois.repeat.set(30,2);
var NS=def.n||5,LON=NS*SP+30;
var table=new T.Mesh(new T.BoxGeometry(LON,.4,5),new T.MeshStandardMaterial({map:bois,roughness:.85}));table.position.set((NS-1)*SP/2,-.2,.3);table.receiveShadow=true;sc.add(table);
var pied=new T.Mesh(new T.BoxGeometry(LON,3,4.6),new T.MeshStandardMaterial({color:0x5a3a1c,roughness:1}));pied.position.set((NS-1)*SP/2,-1.9,.3);sc.add(pied);
var mur=new T.Mesh(new T.PlaneGeometry(LON,12),new T.MeshStandardMaterial({color:def.mur||0xf1e4c0,roughness:1}));mur.position.set((NS-1)*SP/2,5.2,-2.6);sc.add(mur);
var bande=new T.Mesh(new T.PlaneGeometry(LON,1.1),new T.MeshStandardMaterial({color:def.bande||0xc89a1a,roughness:1}));bande.position.set((NS-1)*SP/2,2.2,-2.58);sc.add(bande);
/* petits pots décoratifs sur une étagère derrière */
var etag=new T.Mesh(new T.BoxGeometry(LON,.14,.7),new T.MeshStandardMaterial({color:0x7a5230,roughness:.9}));etag.position.set((NS-1)*SP/2,3.7,-2.25);sc.add(etag);
var gd=L3.graine(17);for(var i=0;i<NS*4;i++){var jar=new T.Mesh(new T.CylinderGeometry(.22,.22,.5+gd()*.3,12),new T.MeshStandardMaterial({color:[0xc8a050,0x8a3a2a,0x6a8a4a,0xd8c8a0][i%4],roughness:.5}));jar.position.set(-4+i*(LON-30)/(NS*4)+gd()*.5,3.95,-2.25);jar.castShadow=true;sc.add(jar)}

/* ---------- étiquettes ---------- */
K.etiq=function(txt,x,y,z,w,h){var cv=document.createElement('canvas');cv.width=320;cv.height=Math.round(320*h/w);var g=cv.getContext('2d'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.position.set(x,y,z);m.renderOrder=6;sc.add(m);var der=null;
  function set(t){if(t===der)return;der=t;g.clearRect(0,0,cv.width,cv.height);g.fillStyle='rgba(24,16,8,.82)';var r=cv.height/2;g.beginPath();g.moveTo(r,0);g.arcTo(cv.width,0,cv.width,cv.height,r);g.arcTo(cv.width,cv.height,0,cv.height,r);g.arcTo(0,cv.height,0,0,r);g.arcTo(0,0,cv.width,0,r);g.fill();g.fillStyle='#fff';g.font='700 '+Math.round(cv.height*.5)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,cv.width/2,cv.height/2+2);tx.needsUpdate=true}
  set(txt);return{m:m,set:set}};

/* ---------- vapeur et fumée (auto) ---------- */
K.vapeur=function(x,y,z,o){o=o||{};var n=L3.nuage(o.n||24,{couleur:o.couleur||0xffffff});sc.add(n.obj);K.nuages.push(n);
  var s={on:0,tick:function(t){n.debut();if(s.on>.02)for(var i=0;i<(o.n||24);i++){var u=(t*(o.v||.4)+i/(o.n||24))%1;n.ajoute(x+Math.sin(i*2.3+t)*.18*(o.large||1),y+u*(o.h||1.4),z+Math.cos(i*1.7)*.12,(1-u)*(o.a||.45)*s.on,(o.s||.5)+u*.4)}n.fin()}};K.ticks.push(s);return s};
/* flammes sous un récipient */
K.feu=function(x,z,w){var g=new T.Group();g.position.set(x,.05,z);sc.add(g);
  var socle=L3.cyl(w*.55,w*.6,.18,M(0x3a3f45,{m:.6,r:.5}),0,.09,0,24);g.add(socle);
  var fl=[];for(var i=0;i<5;i++){var f=L3.flamme();f.scale.set(.6,1,.6);var a=i/5*6.283;f.position.set(Math.cos(a)*w*.3,.18,Math.sin(a)*w*.3);g.add(f);fl.push(f)}
  var lu=new T.PointLight(0xff8a2a,0,5,1.6);lu.position.set(0,.7,.4);g.add(lu);
  var s={f:0,g:g,tick:function(t){fl.forEach(function(f,i){f.userData.maj(s.f,t+i*.4)});lu.intensity=s.f>0?(.5+s.f*2.5)*(.85+.15*Math.sin(t*12)):0}};K.ticks.push(s);return s};

/* ---------- récipients ---------- */
K.bol=function(x,z,r){r=r||1;var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  var porc=new T.MeshStandardMaterial({color:0xece0c4,roughness:.35,side:T.DoubleSide});
  var b=L3.tour([[0,.02],[r*.55,0],[r*.85,.3],[r*1.0,.7],[r*.97,.72],[r*.8,.34],[r*.5,.1],[0,.1]],porc,40);b.material.side=T.DoubleSide;g.add(b);
  var lq=new T.Mesh(new T.CylinderGeometry(r*.9,r*.7,.04,32),new T.MeshStandardMaterial({color:0xf0e0a0,roughness:.3}));lq.position.y=.1;g.add(lq);
  var s={g:g,r:r,lq:lq,set:function(fill,rgb){var f=clamp(fill,0,1);lq.visible=f>.02;lq.position.y=.1+f*.5;var u=.7+.3*f;lq.scale.set(u,1,u);if(rgb)K.rgb(lq.material,rgb)}};s.set(0);return s};
K.marmite=function(x,z,r,h,o){r=r||1;h=h||1.3;o=o||{};var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  var acier=new T.MeshStandardMaterial({color:o.couleur||0xb9bfc6,metalness:.8,roughness:.3,side:T.DoubleSide});
  var par=new T.Mesh(new T.CylinderGeometry(r,r*.96,h,36,1,true),acier);par.position.y=h/2+.1;par.castShadow=true;g.add(par);
  var fnd=new T.Mesh(new T.CylinderGeometry(r*.96,r*.96,.1,36),acier);fnd.position.y=.1;g.add(fnd);
  var bord=new T.Mesh(new T.TorusGeometry(r,.05,8,36),acier);bord.rotation.x=Math.PI/2;bord.position.y=h+.1;g.add(bord);
  [-1,1].forEach(function(s){var a=new T.Mesh(new T.TorusGeometry(.2,.04,8,16),M(0x2c3035,{m:.5}));a.position.set(s*(r+.08),h*.8,0);a.rotation.y=Math.PI/2;g.add(a)});
  var lq=new T.Mesh(new T.CylinderGeometry(r*.94,r*.94,.05,36),new T.MeshStandardMaterial({color:0xe8d8a0,roughness:.25}));lq.position.y=.5;g.add(lq);
  var couv=new T.Mesh(new T.SphereGeometry(r,28,10,0,Math.PI*2,0,Math.PI/2.6),acier);couv.scale.y=.45;couv.position.y=h+.1;couv.visible=false;g.add(couv);
  var s={g:g,lq:lq,r:r,h:h,couvercle:function(b){couv.visible=!!b},set:function(fill,rgb){var f=clamp(fill,0,1);lq.visible=f>.02;lq.position.y=.15+f*(h-.3);if(rgb)K.rgb(lq.material,rgb)}};s.set(0);return s};
K.bocal=function(x,z,r,h){r=r||.55;h=h||1.3;var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  var verre=new T.Mesh(new T.CylinderGeometry(r,r,h,28,1,true),new T.MeshStandardMaterial({color:0xcfe4ea,transparent:true,opacity:.26,roughness:.08,side:T.DoubleSide,depthWrite:false}));verre.position.y=h/2;verre.renderOrder=2;g.add(verre);
  g.add(L3.cyl(r,r,.06,M(0xcfe4ea,{a:.4}),0,.03,0,28));
  var lq=new T.Mesh(new T.CylinderGeometry(r*.93,r*.93,1,28),new T.MeshStandardMaterial({color:0xd89a3a,roughness:.18,transparent:true,opacity:.92,depthWrite:false}));lq.renderOrder=3;g.add(lq);
  var cap=L3.cyl(r*1.04,r*1.04,.16,M(0xb88a2a,{m:.6,r:.4}),0,h+.06,0,28);g.add(cap);
  var s={g:g,h:h,couvercle:function(b){cap.visible=!!b},set:function(fill,rgb){var f=clamp(fill,0,1);lq.visible=f>.01;lq.scale.y=Math.max(.01,f*(h-.14));lq.position.y=.07+f*(h-.14)/2;if(rgb)K.rgb(lq.material,rgb)}};s.set(0);cap.visible=false;return s};
K.cuve=function(x,z,r,h){r=r||1.3;h=h||1.5;var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  var bois2=new T.MeshStandardMaterial({color:0x8a5a2a,roughness:.8,side:T.DoubleSide});
  var par=new T.Mesh(new T.CylinderGeometry(r,r*.88,h,36,1,true),bois2);par.position.y=h/2;par.castShadow=true;g.add(par);
  var fnd=new T.Mesh(new T.CylinderGeometry(r*.88,r*.88,.08,36),bois2);fnd.position.y=.04;g.add(fnd);
  [.25,.7].forEach(function(u){var c=new T.Mesh(new T.TorusGeometry(r*(.88+.12*u)+.02,.04,8,36),M(0x2c3035,{m:.6}));c.rotation.x=Math.PI/2;c.position.y=h*u;g.add(c)});
  var lq=new T.Mesh(new T.CylinderGeometry(r*.93,r*.93,.05,36),new T.MeshStandardMaterial({color:0xa83a4a,roughness:.25}));g.add(lq);
  var bul=L3.nuage(40,{couleur:0xffffff});sc.add(bul.obj);K.nuages.push(bul);
  var s={g:g,h:h,r:r,lq:lq,bulles:0,set:function(fill,rgb){var f=clamp(fill,0,1);lq.visible=f>.01;lq.position.y=.1+f*(h-.3);if(rgb)K.rgb(lq.material,rgb)},
    tick:function(t){bul.debut();if(s.bulles>.02&&lq.visible)for(var i=0;i<40;i++){var u=(t*.5+i*.137)%1;bul.ajoute(x+Math.cos(i*2.4)*Math.sqrt((i*.618)%1)*r*.85,lq.position.y+.05+u*.12,z+Math.sin(i*2.4)*Math.sqrt((i*.618)%1)*r*.85,(1-u)*.7*s.bulles,.08+(i%3)*.03)}bul.fin()}};s.set(0);K.ticks.push(s);return s};
K.tonneau=function(x,z,r,h){r=r||1.1;h=h||1.9;var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  var pr=[];for(var i=0;i<=12;i++){var u=i/12;pr.push([r*(.82+.18*Math.sin(u*Math.PI)),u*h])}
  var m=new T.MeshStandardMaterial({color:0x8a5a2a,roughness:.75,side:T.DoubleSide}),b=L3.tour(pr,m,32);g.add(b);
  [.12,.32,.68,.88].forEach(function(u){var rr=r*(.82+.18*Math.sin(u*Math.PI));var c=new T.Mesh(new T.TorusGeometry(rr+.02,.04,8,32),M(0x2c3035,{m:.6}));c.rotation.x=Math.PI/2;c.position.y=u*h;g.add(c)});
  g.add(L3.cyl(r*.82,r*.82,.05,M(0x6a4420),0,h,0,32));return{g:g}};
K.planche=function(x,z,w,d){w=w||2.6;d=d||1.6;var g=new T.Group();g.position.set(x,0,z);sc.add(g);g.add(L3.boite(w,.12,d,M(0xd8b878,{r:.8}),0,.06,0));return{g:g}};
K.mortier=function(x,z,r){r=r||.8;var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  g.add(L3.tour([[0,0],[r*.6,0],[r*.9,.2],[r,.9],[r*.82,.92],[r*.7,.3],[0,.25]],new T.MeshStandardMaterial({color:0x6a6460,roughness:.7,side:T.DoubleSide}),30));
  var pil=new T.Group();pil.position.set(0,.9,0);g.add(pil);pil.add(L3.cyl(.14,.2,1.6,M(0xa88a5a,{r:.7}),0,.7,0,14));pil.add(L3.cyl(.2,.2,.3,M(0xa88a5a,{r:.7}),0,0,0,14));
  var s={g:g,pil:pil,pile:0,tick:function(t){if(s.pile>0){pil.position.y=.9+Math.abs(Math.sin(t*5))*.5;pil.rotation.z=Math.sin(t*5)*.08}else{pil.position.y=1.0;pil.rotation.z=.25}}};K.ticks.push(s);return s};
K.four=function(x,z){var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  g.add(L3.boite(2.6,1.8,1.8,M(0x4a4f56,{m:.5,r:.5}),0,.9,0));
  var por=new T.Mesh(new T.PlaneGeometry(1.7,1.0),new T.MeshStandardMaterial({color:0x1a1210,emissive:0xff6a1a,emissiveIntensity:0,roughness:.3}));por.position.set(0,.85,.92);g.add(por);
  var lu=new T.PointLight(0xff7a2a,0,5,1.6);lu.position.set(0,.9,1.4);g.add(lu);
  var s={g:g,chaleur:0,tick:function(t){por.material.emissiveIntensity=s.chaleur*(.8+.2*Math.sin(t*8));lu.intensity=s.chaleur*2}};K.ticks.push(s);return s};
K.sechoir=function(x,z,l,n){l=l||3.2;n=n||3;var g=new T.Group();g.position.set(x,0,z);sc.add(g);
  var bois2=M(0x7a5230,{r:.9});[-1,1].forEach(function(s){g.add(L3.boite(.12,2.6,.12,bois2,s*l/2,1.3,0))});
  for(var i=0;i<n;i++)g.add(L3.boite(l,.06,1.1,M(0xd8b878,{r:.9}),0,.5+i*.7,0));return{g:g,l:l,n:n}};
K.morceaux=function(o){var geo={cube:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,10,8),disc:new T.CylinderGeometry(1,1,.3,14),stick:new T.CylinderGeometry(.25,.25,2,6)}[o.geo||'cube'];
  var mat=new T.MeshStandardMaterial({color:o.col||0xcccccc,roughness:o.r==null?.7:o.r}),mesh=new T.InstancedMesh(geo,mat,o.n);mesh.castShadow=true;mesh.frustumCulled=false;sc.add(mesh);
  var rg=L3.graine(o.seed||7),d=[];for(var i=0;i<o.n;i++)d.push({a:rg()*6.283,r:Math.sqrt(rg()),rot:rg()*6,s:.75+rg()*.5,h:rg()});
  var mx=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),vp=new T.Vector3(),vs=new T.Vector3(),cl=null;
  var s={mesh:mesh,set:function(n,rgb,sc2){var key=n+'|'+sc2;if(rgb)K.rgb(mat,rgb);if(key===cl)return;cl=key;n=Math.round(clamp(n,0,o.n));
    for(var i=0;i<o.n;i++){var p=d[i];if(i>=n){vs.set(0,0,0)}else{var z2=(o.s||.15)*(sc2||1)*p.s;vs.set(z2*(o.sx||1),z2*(o.sy||1),z2*(o.sz||1))}
      vp.set(o.x+Math.cos(p.a)*p.r*o.rx,(o.y||0)+(o.pile||0)*(1-p.r)+p.h*(o.eps||.06),o.z+Math.sin(p.a)*p.r*o.rz);e.set(p.rot,p.rot*1.7,o.plat?0:p.rot*.6);if(o.plat)e.set(0,p.rot,0);q.setFromEuler(e);mx.compose(vp,q,vs);mesh.setMatrixAt(i,mx)}
    mesh.instanceMatrix.needsUpdate=true}};s.set(0);return s};

/* ---------- construction de la scène du labo ---------- */
var R=def.build(K)||{};
var VUE={fond:def.ciel||'linear-gradient(#f6ecd0 0%,#e6d3a0 100%)',az:.04,el:.3,larg:def.larg||8.4,haut:def.haut||5.4,cible:[0,1.2,0],azMin:-.7,azMax:.7};
function maj(S,dt,t){
  if(!S||!S.v)return;var k=clamp(S.k||1,1,NS),i=k-1,ce=L3.etat.cible,kk=Math.min(1,dt*3.2);
  ce.x+=(K.sx(i)-ce.x)*kk;ce.y+=((def.cy||1.2)-ce.y)*kk;
  if(R.maj)R.maj(S.v,k,t,dt);
  K.ticks.forEach(function(s){if(s.tick)s.tick(t)});
}
return{maj:maj,nuages:K.nuages,cibles:K.cibles,vue:VUE};
};
};
