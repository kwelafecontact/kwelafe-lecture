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
var bois=L3.canevas(512,256,function(g,w,h){
  var rnd=L3.graine(342+nom.length),base=g.createLinearGradient(0,0,0,h);base.addColorStop(0,def.table||'#77583b');base.addColorStop(.52,'#a0825d');base.addColorStop(1,'#755639');g.fillStyle=base;g.fillRect(0,0,w,h);
  for(var i=0;i<5;i++){var py=i*h/5;g.fillStyle='rgba(36,24,16,.22)';g.fillRect(0,py,w,1.8);g.fillStyle='rgba(255,230,200,.15)';g.fillRect(0,py+2,w,1);}
  for(var i=0;i<330;i++){var y=rnd()*h,x=rnd()*w,l=40+rnd()*260;g.strokeStyle=rnd()>.54?'rgba(42,27,17,.12)':'rgba(242,218,180,.09)';g.lineWidth=.25+rnd()*1.25;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+l*.3,y+Math.sin(i)*3,x+l*.7,y-Math.sin(i*.7)*3,x+l,y+Math.sin(i*2));g.stroke();}
  for(var i=0;i<4200;i++){g.fillStyle=rnd()>.5?'rgba(255,242,224,.045)':'rgba(35,25,18,.065)';g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1);}
});
bois.wrapS=bois.wrapT=T.RepeatWrapping;bois.repeat.set(10,1);
var NS=def.n||5,LON=NS*SP+30;
var table=new T.Mesh(new T.BoxGeometry(LON,.4,5),new T.MeshStandardMaterial({map:bois,bumpMap:bois,bumpScale:.018,roughness:.86}));table.position.set((NS-1)*SP/2,-.2,.3);table.receiveShadow=true;sc.add(table);
var pied=new T.Mesh(new T.BoxGeometry(LON,3,4.6),new T.MeshStandardMaterial({color:0x5a3a1c,roughness:1}));pied.position.set((NS-1)*SP/2,-1.9,.3);sc.add(pied);
var mur=new T.Mesh(new T.PlaneGeometry(LON,12),new T.MeshStandardMaterial({color:def.mur||0xf1e4c0,roughness:1}));mur.position.set((NS-1)*SP/2,5.2,-2.6);sc.add(mur);
var bande=new T.Mesh(new T.PlaneGeometry(LON,1.1),new T.MeshStandardMaterial({color:def.bande||0xc89a1a,roughness:1}));bande.position.set((NS-1)*SP/2,2.2,-2.58);sc.add(bande);
/* petits pots décoratifs sur une étagère derrière */
var etag=new T.Mesh(new T.BoxGeometry(LON,.14,.7),new T.MeshStandardMaterial({color:0x7a5230,roughness:.9}));etag.position.set((NS-1)*SP/2,3.7,-2.25);sc.add(etag);
var gd=L3.graine(17);for(var i=0;i<NS*4;i++){var jar=new T.Mesh(new T.CylinderGeometry(.22,.22,.5+gd()*.3,12),new T.MeshStandardMaterial({color:[0xc8a050,0x8a3a2a,0x6a8a4a,0xd8c8a0][i%4],roughness:.5}));jar.position.set(-4+i*(LON-30)/(NS*4)+gd()*.5,3.95,-2.25);jar.castShadow=true;sc.add(jar)}

/* Mise en scène péi, dans la même perspective que les objets manipulables.
 * Les fonds sont des paysages de composition, pas des relevés topographiques. */
var lieux={
 ananas:['champ',0x78914d,0xc0ad78],letchi:['verger',0x527b48,0xbca67e],
 curcuma:['jardin',0x648748,0xd6c6a0],jus:['canne',0x81934d,0xbaa47a],
 cari:['cuisine',0x648374,0xe3d1b3],rougail:['cuisine',0x9a6b55,0xebd8b8],
 samoussas:['boutique',0x638d87,0xe3cfb0],bouchons:['boutique',0x75949c,0xe6d7bd],
 coco:['varangue',0x728a65,0xe6d8bc],patate:['cuisine',0x768b61,0xe7d1aa],
 manioc:['varangue',0x6d8d77,0xe4d9bf],confiture:['varangue',0x8b9b70,0xe6d7be],
 achards:['cuisine',0x759783,0xf0dfbb],
 vetiver:['vetiver',0x819257,0xc3a77c],ylang:['verger',0x668247,0xd4c19b],
 the:['the',0x477d44,0xd0c3a0],saline:['salines',0x454a48,0xb6b8ad],
 rhum:['usine',0x697d78,0xbfc6bf],vin:['vigne',0x637c49,0xc2b194],
 biere:['usine',0x7d8b8b,0xc9d2cc],arrange:['varangue',0x899770,0xd4bc97],
 liqueur:['varangue',0x597c68,0xe0c8a9],goyavier:['jardin',0x526d49,0xb5b49b],
 bardeaux:['charpente',0x66765e,0xb29b78],bibasse:['verger',0x517242,0xc3ac77],
 bichique:['embouchure',0x729ba2,0x6a6b60],bob:['maloya',0x8c644b,0xd4bf8d],
 bois:['menuiserie',0x6d795e,0xbd9869],bonbonspiments:['snack',0x408579,0xe8cda3],
 boucane:['fumoir',0x634d3e,0xb59a78],broderie:['cilaos',0x7994a0,0xeee2d0],
 chaux:['vestige',0x4c4a43,0xbbafa0],chocolat:['cacao',0x53744b,0xd6c197],
 chouchou:['salazie',0x517b55,0xb6bd85],ferblantier:['forge',0x64747a,0xc6c0af],
 jouets:['cour',0x6e8c77,0xe0c89f],lentille:['terrasses',0x77904f,0xb49b77],
 malbar:['musique',0x8c4c36,0xe6cc9f],savon:['savonnerie',0x709a95,0xe4ddca],
 tisane:['tisanerie',0x648849,0xd3be91],zourit:['cuisineMer',0x69918f,0xe6d6bc]};
var lieu=lieux[nom];
if(lieu){
  mur.visible=bande.visible=etag.visible=false;
  /* Écarter les accessoires génériques du mur. */
  sc.children.forEach(function(o){if(o.position.z===-2.25)o.visible=false});
  var rng=L3.graine(501+nom.length),mid=(NS-1)*SP/2;
  var sky=L3.canevas(64,256,function(g,w,h){var d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,'#a9c6d0');d.addColorStop(.52,'#d7e3da');d.addColorStop(1,'#e3ddd0');g.fillStyle=d;g.fillRect(0,0,w,h)});var ciel=new T.Mesh(new T.PlaneGeometry(LON+80,26),new T.MeshBasicMaterial({map:sky}));ciel.position.set(mid,6,-24);sc.add(ciel);
  for(var layer=0;layer<3;layer++){
    var shape=new T.Shape();shape.moveTo(-LON/2-20,-4);
    for(var j=0;j<=260;j++){var xx=-LON/2-20+j*(LON+40)/260, h=1.2+layer*.35+2.2*Math.pow(Math.abs(Math.sin(xx*.105+layer*.72+nom.length)),1.8)+.75*Math.sin(xx*.27+layer*2)+.21*Math.sin(xx*.78+layer);shape.lineTo(xx,h)}
    shape.lineTo(LON/2+20,-4);shape.closePath();
    var ridge=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:[0xa6bab2,0x85a296,0x638d76][layer]}));ridge.position.set(mid,0,-20+layer*4);sc.add(ridge);
  }
  var poste=M(lieu[1],{r:.89}),pierre=M(0x4c4940,{r:1}),bois2=M(lieu[2],{r:.9});
  var grain=L3.sol('#b6aea2','rgba(45,34,25,.15)');[poste,pierre,bois2].forEach(function(m){m.bumpMap=grain;m.bumpScale=.035});
  var terre=L3.boite(LON, .25,18,M(0x827a56,{r:1}),mid,-.65,-9);sc.add(terre);
  function box(w,h,d,m,x,y,z){var b=L3.boite(w,h,d,m,x,y,z);b.castShadow=false;sc.add(b);return b}
  var outdoor=['champ','verger','jardin','canne','vetiver','the','vigne','salines','embouchure','vestige','terrasses','cacao','salazie','tisanerie'].indexOf(lieu[0])>=0;
  if(lieu[0]==='salines'){
    terre.material.color.setHex(0x444742);
    box(LON+25,.12,18,M(0x266b91,{r:.27,m:.12}),mid,-.7,-14);
    for(var r=0;r<3;r++)for(var j=0;j<NS*10;j++){var rock=new T.Mesh(new T.IcosahedronGeometry(.25+rng()*.3,0),M(0x454746,{r:1}));rock.position.set(-5+j*.9,-.45,-3-r*1.1);rock.scale.set(1.3,.5,1.1);sc.add(rock)}
  }
  for(var station=0;station<NS;station++){
    var x=K.sx(station);
    if(lieu[0]==='salines')continue;
    if(lieu[0]==='embouchure'||lieu[0]==='vestige'){
      box(SP,.08,12,M(lieu[0]==='embouchure'?0x468f9e:0x387a91,{r:.25}),x,-.48,-9);
      for(var a=0;a<15;a++){var st=new T.Mesh(new T.DodecahedronGeometry(.25+rng()*.30,0),pierre);st.position.set(x-SP/2+.4+a*SP/15,-.34,-3.9-rng()*1.7);st.scale.set(1.35,.65,1);sc.add(st)}
      if(lieu[0]==='vestige'){for(var j=0;j<10;j++)for(var r=0;r<3;r++)box(.46,.29,.45,pierre,x-2.6+j*.52+(r%2)*.22,-.1+r*.32,-4.8);}
      else{for(var j=0;j<8;j++){var foam=box(.6+rng(),.012,.05,M(0xa6c9c8),x-3+j*.83,-.42,-6-rng()*4);foam.rotation.y=.3*rng();}}
      continue;
    }
    if(lieu[0]==='terrasses'){
      for(var r=0;r<3;r++){box(SP,.42,1.65,pierre,x,-.3+r*.38,-4.2-r*1.7);box(SP,.13,1.55,bois2,x,-.03+r*.38,-4.2-r*1.7);
      for(var j=0;j<12;j++){var pl=new T.Mesh(new T.SphereGeometry(.21,8,6),poste);pl.position.set(x-SP/2+.3+j*SP/12,.15+r*.38,-4.2-r*1.7);pl.scale.set(1,.75,1);sc.add(pl)}}continue;
    }
    if(lieu[0]==='tisanerie'){
      for(var j=0;j<6;j++){var xx=x-SP/2+.6+j*SP/6;box(.8,.3,.85,pierre,xx,-.25,-3.9);
      for(var k=0;k<8;k++){var leaf=new T.Mesh(new T.SphereGeometry(.24,10,7),M(k%2?0x718e4f:0x4f773f));leaf.position.set(xx+.16*Math.cos(k*2),.12+k*.05,-3.9+.20*Math.sin(k));leaf.scale.set(.4,.13,1.3);leaf.rotation.y=k*1.7;leaf.rotation.z=.45;sc.add(leaf)}}
      continue;
    }
    if(lieu[0]==='salazie'||lieu[0]==='cacao'){
      for(var j=0;j<5;j++){var xx=x-SP/2+.6+j*SP/5;box(.1,2.4,.1,pierre,xx,.65,-4.4);if(lieu[0]==='salazie')box(SP/5,.06,.12,bois2,xx+.4,1.8,-4.4);
      for(var k=0;k<6;k++){var leaf=new T.Mesh(new T.SphereGeometry(.42,9,6),poste);leaf.position.set(xx+Math.sin(k*2)*.45,1.4+Math.cos(k)*.35,-4.4+Math.sin(k)*.35);leaf.scale.set(1,.25,.75);leaf.rotation.z=k*.6;sc.add(leaf)}
      if(lieu[0]==='cacao'){var pod=new T.Mesh(new T.SphereGeometry(.22,12,8),M(0xa97b38));pod.scale.set(.65,1.5,.65);pod.position.set(xx+.1,.63,-4.2);sc.add(pod)}}
      continue;
    }
    if(outdoor){
      for(var row=0;row<2;row++)for(var p=0;p<6;p++){
        var px=x-3.5+p*1.25,pz=-4.5-row*2,dy=.6+rng()*.45;
        if(lieu[0]==='the'||lieu[0]==='vigne'){
          if(lieu[0]==='vigne'){box(.10,1.25,.1,pierre,px,.1,pz);box(1.22,.025,.025,poste,px,.65,pz);}
          var shrub=new T.Mesh(new T.SphereGeometry(.55,10,7),M(p%2?0x467c3e:0x55884c,{r:1}));shrub.position.set(px,lieu[0]==='the'?.12:.65,pz);shrub.scale.set(1.12,.65,1);sc.add(shrub);
        }else if(lieu[0]==='verger'){
          box(.12,1,.12,pierre,px,.1,pz);
          var crown=new T.Mesh(new T.SphereGeometry(.55,8,6),M(0x3f713c,{r:1}));crown.position.set(px,.9,pz);crown.scale.set(1.2,.8,1);sc.add(crown);
        }else for(var l=0;l<4;l++){
          var blade=box(.09,dy,.045,poste,px+(l-1.5)*.09,dy*.5-.4,pz);blade.rotation.z=(l-1.5)*.23;blade.rotation.y=l*.9;
        }
      }
    }else if(lieu[0]==='usine'){
      box(.19,5.5,.22,poste,x-SP/2+.1,2.1,-3.3);
      box(SP,.18,.23,poste,x,4.4,-3.3);
      box(SP,.8,.15,bois2,x,.15,-3.3);
      for(var rib=0;rib<12;rib++)box(.035,1.4,.08,poste,x-SP/2+rib*SP/12,3.8,-3.3);
    }else{
      /* Varangue ouverte, poteaux, lambrequins et volets à écharpe en Z. */
      box(.16,5.5,.24,poste,x-SP/2+.1,2.1,-2.9);
      box(SP, .18,.26,bois2,x,4.4,-2.9);
      for(var tooth=0;tooth<18;tooth++){
        var trim=box(.22,.22,.11,bois2,x-SP/2+.25+tooth*SP/18,4.19,-2.85);trim.rotation.z=Math.PI/4;
      }
      if(['charpente','menuiserie','forge','fumoir','maloya','cilaos','cour','snack','musique','savonnerie','cuisineMer'].indexOf(lieu[0])>=0){
        if(lieu[0]==='musique'){
          box(2.4,.15,.6,bois2,x,1.2,-3.6);for(var j=0;j<3;j++){var dm=new T.Mesh(new T.TorusGeometry(.35,.035,8,24),M(0x655b52,{m:.55}));dm.position.set(x-.85+j*.85,1.75,-3.4);sc.add(dm)}
        }else if(lieu[0]==='savonnerie'){
          box(2.9,.13,.8,bois2,x,2.1,-3.5);for(var j=0;j<6;j++)box(.35,.23,.4,M(j%2?0xe7dcb8:0xf0ebd8),x-1.1+j*.43,2.29,-3.4);
          box(1.9,.10,.55,M(0xa6b6b5,{m:.6}),x,.6,-3.5);
        }else if(lieu[0]==='cuisineMer'){
          for(var j=0;j<5;j++){var rock=new T.Mesh(new T.DodecahedronGeometry(.45,0),pierre);rock.scale.set(1.3,.6,1);rock.position.set(x-2+j*.9,-.35,-4.0);sc.add(rock)}
          box(SP,.04,10,M(0x397d97,{r:.42}),x,-.55,-10);
        }else if(lieu[0]==='charpente'||lieu[0]==='menuiserie'){
          for(var j=0;j<6;j++)box(2.4,.11,.43,bois2,x-1.6,.15+j*.15,-3.7);
          var roof=box(3.2,.12,1.5,poste,x+1.6,2.5,-4.0);roof.rotation.z=-.42;
        }else if(lieu[0]==='forge'){
          box(2.2,1.5,.1,M(0x585f60),x,2.45,-3.2);for(var j=0;j<5;j++){box(.07,.55+j*.06,.08,bois2,x-.8+j*.4,2.55,-3.07);box(.35,.15,.1,pierre,x-.8+j*.4,2.8,-3.0)}
        }else if(lieu[0]==='fumoir'){
          box(2.55,.14,1.0,poste,x,2.5,-3.5);for(var j=0;j<5;j++){var hook=new T.Mesh(new T.TorusGeometry(.09,.025,7,12,Math.PI*1.6),pierre);hook.position.set(x-1+j*.5,2.28,-3.1);sc.add(hook)}
        }else if(lieu[0]==='maloya'){
          for(var j=0;j<3;j++){box(.6,.11,.6,bois2,x-1.5+j*1.5,.2,-3.6);box(.12,.75,.12,poste,x-1.5+j*1.5,-.05,-3.6);}
        }else if(lieu[0]==='cilaos'){
          box(2.4,.07,1.0,bois2,x,1.0,-3.7);
          for(var j=0;j<5;j++){var spool=L3.cyl(.16,.16,.28,M(0xf0e9dd),x-.8+j*.4,1.2,-3.55,12);sc.add(spool)}
        }else if(lieu[0]==='cour'){
          for(var j=0;j<8;j++)box(.08,.85,.08,poste,x-3+j*.85,.05,-4.0);box(SP,.11,.1,bois2,x,.38,-4.0);
        }else if(lieu[0]==='snack'){
          box(3,.09,.65,bois2,x,2.45,-3.4);for(var j=0;j<3;j++){var tray=L3.cyl(.38,.38,.07,M(0x9ca5a5,{m:.7}),x-.8+j*.8,2.55,-3.35,20);sc.add(tray);}
        }
      }
      if(lieu[0]!=='varangue'){
        box(SP,.55,.18,bois2,x,.35,-2.9);
        [-1,1].forEach(function(side){
          var sx=x+side*2.85;
          box(1.05,2.6,.12,poste,sx,2.0,-2.94);
          [0.85,3.15].forEach(function(y){box(1.05,.11,.08,bois2,sx,y,-2.84)});
          var brace=box(.09,2.48,.08,bois2,sx,2,-2.83);brace.rotation.z=side*.37;
        });
      }
    }
  }
}

/* Un geste sur le modèle actionne le même contrôle que l'interface. */
K.geste=function(obj,stage,id,delta,texte){
  obj.userData.kwGesture={stage:stage,id:id,delta:delta,texte:texte};
  K.cibles.push(obj);return obj;
};
K.inspect=function(obj,stage,texte){obj.userData.kwGesture={stage:stage,texte:texte};K.cibles.push(obj);return obj};

/* Détails spécifiques, assemblés en géométrie réelle. */
K.group=function(x,y,z){var g=new T.Group();g.position.set(x,y,z);sc.add(g);return g};
K.torus=function(g,r,t,x,y,z,col,flat){var m=new T.Mesh(new T.TorusGeometry(r,t,8,36),M(col,{r:.75}));m.position.set(x,y,z);if(flat)m.rotation.x=Math.PI/2;g.add(m);return m};
K.ell=function(g,x,y,z,sx,sy,sz,col){var m=new T.Mesh(new T.SphereGeometry(1,16,12),M(col,{r:.78}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
K.fil=function(g,pts,r,col){var m=L3.tube(pts,r,M(col,{r:.85}),Math.max(12,pts.length*3));g.add(m);return m};
/* ---------- étiquettes ---------- */
K.etiq=function(txt,x,y,z,w,h){var cv=document.createElement('canvas');cv.width=320;cv.height=Math.round(320*h/w);var g=cv.getContext('2d'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  var m=new T.Mesh(new T.PlaneGeometry(w*.82,h*.82),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.position.set(x,y+.12,z);m.renderOrder=6;sc.add(m);var der=null;
  function set(t){if(t===der)return;der=t;g.clearRect(0,0,cv.width,cv.height);g.fillStyle='rgba(28,48,38,.85)';var r=cv.height/2;g.beginPath();g.moveTo(r,0);g.arcTo(cv.width,0,cv.width,cv.height,r);g.arcTo(cv.width,cv.height,0,cv.height,r);g.arcTo(0,cv.height,0,0,r);g.arcTo(0,0,cv.width,0,r);g.fill();g.fillStyle='#fff';g.font='700 '+Math.round(cv.height*.5)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,cv.width/2,cv.height/2+2);tx.needsUpdate=true}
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
K.morceaux=function(o){var geo={cube:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,12,10),disc:new T.CylinderGeometry(1,1,.3,20),stick:new T.CylinderGeometry(.25,.25,2,10)}[o.geo||'cube'];
  var special={
    samoussas:{7:'triangle',9:'triangle',11:'triangle',41:'triangle'},
    bouchons:{9:'bouchon',11:'bouchon',301:'bouchon'},
    letchi:{5:'letchi',7:'letchi',108:'letchi',109:'letchi'},
    confiture:{5:'letchi',301:'letchi'},
    curcuma:{3:'rhizome',5:'rhizome',301:'rhizome'},
    coco:{5:'coco',7:'coco',71:'coco'},jus:{3:'canne'},
    rhum:{3:'canne'},the:{3:'feuille',5:'feuille',7:'feuille',9:'feuille'},
    vetiver:{3:'racine',5:'racine'},ylang:{5:'ylang',61:'ylang'},
    liqueur:{3:'gousse',5:'gousse'},arrange:{4:'fruit',6:'fruit',8:'fruit',12:'fruit'},
    biere:{3:'grain',5:'grain',7:'houblon'},goyavier:{4:'goyavier',7:'goyavier'},
    bibasse:{4:'bibasse',211:'bibasse'},bonbonspiments:{3:'lentil',11:'fritter',13:'fritter',51:'fritter'},
    chocolat:{3:'cacaoBean',5:'cacaoBean'},lentille:{3:'lentil',8:'lentil',101:'lentil',103:'lentil'},
    bichique:{3:'alevin',105:'alevin'},chouchou:{98:'chayote'},tisane:{3:'feuille',5:'feuille',301:'feuille'},zourit:{2:'tentacule',93:'tentacule',95:'tentacule'}
  };
  var kind=o.forme||(special[nom]||{})[o.seed];
  if(['triangle','bouchon','fritter','lentil','alevin','cacaoBean'].indexOf(kind)>=0)o.plat=true;
  if(kind==='triangle'){
    var contour=new T.Shape();contour.moveTo(-1,-.65);contour.lineTo(1,-.65);contour.lineTo(0,1.05);contour.closePath();
    geo=new T.ExtrudeGeometry(contour,{depth:.28,bevelEnabled:true,bevelThickness:.14,bevelSize:.12,bevelSegments:3,steps:1});geo.rotateX(-Math.PI/2);geo.center();
  }else if(kind==='bouchon'){
    geo=new T.LatheGeometry([[0,-.8],[.58,-.8],[.84,-.58],[.9,.05],[.79,.65],[.63,.88],[.38,.8],[.25,.48],[0,.48]].map(function(p){return new T.Vector2(p[0],p[1])}),32);
    var pos=geo.attributes.position;for(var a=0;a<pos.count;a++){var x=pos.getX(a),z=pos.getZ(a),y=pos.getY(a),r=1+.09*Math.sin(Math.atan2(z,x)*10)*Math.max(0,y+.4);pos.setXYZ(a,x*r,y,z*r)}geo.computeVertexNormals();
  }else if(kind==='letchi'||kind==='coco'||kind==='rhizome'){
    geo=new T.SphereGeometry(1,24,16);
    var pos=geo.attributes.position;for(var a=0;a<pos.count;a++){var x=pos.getX(a),y=pos.getY(a),z=pos.getZ(a),r=1+.045*Math.sin(x*37)*Math.sin(y*31)*Math.cos(z*29);pos.setXYZ(a,x*r,y*r,z*r)}geo.computeVertexNormals();
    if(kind==='rhizome')geo.scale(.55,1.4,.65);
    if(kind==='coco')geo.scale(1,.4,.85);
  }else if(kind==='feuille'||kind==='grain'||kind==='goyavier'||kind==='fruit'){
    geo=new T.SphereGeometry(1,18,12);
    if(kind==='feuille')geo.scale(.45,.08,1.2);
    if(kind==='grain')geo.scale(.48,.44,1.1);
    if(kind==='fruit')geo.scale(.78,.65,1.05);
    if(kind==='goyavier'){var p=geo.attributes.position;for(var i=0;i<p.count;i++){var y=p.getY(i);if(y>.65)p.setY(i,y-.12*Math.pow((y-.65)/.35,2))}geo.computeVertexNormals()}
  }else if(kind==='racine'||kind==='gousse'){
    var pts=[];for(var i=0;i<=12;i++){var u=i/12;pts.push(new T.Vector3(Math.sin(u*3.5)*.24,0,(u-.5)*2.1))}geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,kind==='racine'?.045:.085,8,false);
  }else if(kind==='ylang'){
    var pts=new T.Shape();for(var i=0;i<60;i++){var a=i*Math.PI*2/60,r=.20+.8*Math.pow(Math.max(0,Math.cos(a*6)),3);var x=Math.cos(a)*r,y=Math.sin(a)*r;if(!i)pts.moveTo(x,y);else pts.lineTo(x,y)}pts.closePath();geo=new T.ExtrudeGeometry(pts,{depth:.04,bevelEnabled:true,bevelThickness:.025,bevelSize:.02,bevelSegments:1});geo.rotateX(-Math.PI/2);
  }else if(kind==='houblon'){
    geo=new T.SphereGeometry(1,18,12);var p=geo.attributes.position;for(var i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.09*Math.sin(Math.atan2(z,x)*8+y*12);p.setXYZ(i,x*r,y*1.4,z*r)}geo.computeVertexNormals();
  }else if(['bibasse','fritter','lentil','cacaoBean','alevin','chayote'].indexOf(kind)>=0){
    geo=new T.SphereGeometry(1,24,16);var pp=geo.attributes.position;
    for(var j=0;j<pp.count;j++){var x=pp.getX(j),y=pp.getY(j),z=pp.getZ(j),a=Math.atan2(z,x),rr=1;
      if(kind==='fritter')rr+=.12*Math.sin(a*10+y*10)*Math.cos(y*17);
      if(kind==='chayote')rr+=.16*Math.cos(a*5)*Math.sqrt(1-y*y);
      if(kind==='cacaoBean')y-=.14*Math.exp(-x*x*80)*Math.max(0,y);
      pp.setXYZ(j,x*rr,y,z*rr);}
    if(kind==='bibasse')geo.scale(.8,1.1,.8);
    if(kind==='lentil')geo.scale(.82,.22,.85);
    if(kind==='fritter')geo.scale(1,.43,1);
    if(kind==='cacaoBean')geo.scale(.65,.38,1.2);
    if(kind==='alevin')geo.scale(.22,.2,1.9);
    if(kind==='chayote')geo.scale(.85,1.25,.78);
    geo.computeVertexNormals();
  }else if(kind==='tentacule'){
    var pp=[];for(var j=0;j<=12;j++){var t=j/12;pp.push(new T.Vector3((t-.5)*1.8,.12*Math.sin(t*3),.25*Math.sin(t*4)))}geo=new T.TubeGeometry(new T.CatmullRomCurve3(pp),16,.22,10,false);
  }else if(kind==='canne'){
    geo=new T.LatheGeometry([[0,-1],[.24,-1],[.26,-.96],[.23,-.88],[.23,-.35],[.27,-.32],[.27,-.26],[.23,-.23],[.23,.33],[.27,.36],[.27,.42],[.23,.45],[.23,1],[0,1]].map(function(p){return new T.Vector2(p[0],p[1])}),20);geo.rotateX(Math.PI/2);
  }
  var mat=new T.MeshStandardMaterial({color:o.col||0xcccccc,roughness:o.r==null?.7:o.r}),mesh=new T.InstancedMesh(geo,mat,o.n);mesh.castShadow=true;mesh.frustumCulled=false;sc.add(mesh);
  if(kind){var texture=L3.canevas(96,96,function(g,w,h){g.fillStyle='#ded9ce';g.fillRect(0,0,w,h);var r=L3.graine(133);for(var i=0;i<2600;i++){var a=r(),x=r()*w,y=r()*h;g.fillStyle=a>.5?'rgba(255,255,255,.32)':'rgba(75,58,43,.22)';g.fillRect(x,y,1+r()*2,1+r()*2)}});mat.bumpMap=texture;mat.bumpScale=kind==='letchi'?.12:.035;}
  /* modèle Blender à la place de la forme provisoire (rayon 1 = taille de la forme d'origine) */
  var modele=o.modele||{letchi:{f:'letchi-fruit.glb',n:'letchi_fruit_leger',e:58}}[kind];
  if(modele)L3.modele(modele.f).then(function(r){var src=L3.maille(r,modele.n);if(!src)return;var g2=src.geometry.clone();g2.scale(modele.e,modele.e,modele.e);mesh.geometry=g2;mesh.material=src.material;mat=new T.MeshStandardMaterial()}).catch(function(){});
  if(o.geste)K.geste(mesh,o.geste[0],o.geste[1],o.geste[2],o.geste[3]);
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
  sun.position.x=K.sx(i)+4;sun.target.position.set(K.sx(i),0,0);if(!sun.target.parent)sc.add(sun.target);
  if(R.maj)R.maj(S.v,k,t,dt);
  K.ticks.forEach(function(s){if(s.tick)s.tick(t)});
}
return{maj:maj,nuages:K.nuages,cibles:K.cibles,vue:VUE};
};
};
