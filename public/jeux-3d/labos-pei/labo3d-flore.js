/* Labo de la forêt par étages · coupe 3D de l'île (Kwélafé Production · kwelafeproduction.com)
 * Profil schématique de La Réunion (pas à l'échelle réelle), arbres colorés par étage,
 * balise à l'altitude choisie sur le curseur. Fabriqué par le code, aucune image copiée. */
Labo3D.scenes.flore=function(T,C){
var L3=C.L3,sc=C.scene,M=L3.mat,HM=5.2,ALTMAX=3070;
function haut(x){return HM*Math.exp(-Math.pow(x/4.3,2))-.25+.12*Math.sin(x*2.3)*Math.exp(-Math.pow(x/6,2))}
function altDe(y){return Math.max(0,y)/HM*ALTMAX}
function xDe(alt){var y=Math.max(.02,alt/ALTMAX*HM*.995);var v=Math.log(HM/(y+.25));return 4.3*Math.sqrt(Math.max(0,v))}
sc.add(new T.HemisphereLight(0xdfeeff,0x6a7a50,1.0));
var sun=new T.DirectionalLight(0xfff3dc,1.8);sun.position.set(5,10,9);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0005;
var sh=sun.shadow.camera;sh.left=-11;sh.right=11;sh.top=8;sh.bottom=-3;sh.near=1;sh.far=40;sc.add(sun);
function couleur(alt){var s=[[0,[216,196,140]],[80,[96,160,70]],[600,[60,130,60]],[1300,[40,100,60]],[1900,[70,110,50]],[2300,[150,120,70]],[2700,[130,110,95]],[3070,[110,100,95]]];
  for(var i=1;i<s.length;i++)if(alt<=s[i][0]){var u=(alt-s[i-1][0])/(s[i][0]-s[i-1][0]),a=s[i-1][1],b=s[i][1];return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}return s[s.length-1][1]}
var N=120,g=new T.PlaneGeometry(22,6,N,1);g.rotateX(-Math.PI/2);var pos=g.attributes.position,col=new Float32Array(pos.count*3);
for(var i=0;i<pos.count;i++){var x=pos.getX(i),h=haut(x);pos.setY(i,h);var c=couleur(altDe(h));col[i*3]=Math.pow(c[0]/255,2.2);col[i*3+1]=Math.pow(c[1]/255,2.2);col[i*3+2]=Math.pow(c[2]/255,2.2)}
g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();
var terre=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:false}));terre.position.y=.01;terre.receiveShadow=true;sc.add(terre);
/* flanc avant et sous le relief */
var sh2=new T.Shape();sh2.moveTo(-11,-1.2);for(var xi=-11;xi<=11.01;xi+=.2)sh2.lineTo(xi,Math.max(-.2,haut(xi)-.02));sh2.lineTo(11,-1.2);sh2.closePath();
var mas=new T.Mesh(new T.ExtrudeGeometry(sh2,{depth:6,bevelEnabled:false}),new T.MeshStandardMaterial({color:0x6a5238,roughness:1}));mas.position.z=-3;mas.castShadow=true;sc.add(mas);
var mer=new T.Mesh(new T.BoxGeometry(60,1.2,12),new T.MeshStandardMaterial({color:0x2f86b8,roughness:.25,transparent:true,opacity:.85}));mer.position.set(0,-.62,0);sc.add(mer);
var fond=new T.Mesh(new T.PlaneGeometry(60,16),new T.MeshStandardMaterial({color:0xcfe8f5,roughness:1}));fond.position.set(0,5,-5);sc.add(fond);
/* Silhouettes végétales différenciées : troncs, canopées, fougères et lande. */
var rg=L3.graine(21),mx=new T.Matrix4(),q=new T.Quaternion(),vp=new T.Vector3(),vs=new T.Vector3(),cc=new T.Color(),e=new T.Euler();
var buckets={tronc:[],couronne:[],fronde:[],tamarin:[],lande:[]},cibles=[];
function put(n,x,y,z,sx,sy,sz,col,rx,ry,rz){buckets[n].push([x,y,z,sx,sy,sz,col,rx||0,ry||0,rz||0])}
for(var i=0;i<320;i++){
 var x=(rg()-.5)*18,z=(rg()-.5)*5.5,h=haut(x),a=altDe(h),k=.65+rg()*.6;if(a<15||a>2850)continue;
 if(a>2250){put('lande',x,h+.10,z,.35*k,.16*k,.25*k,0x77734e);continue;}
 if(a>1050&&a<1700&&i%3===0){
   put('tronc',x,h+.27*k,z,.06*k,.56*k,.06*k,0x493c2b);
   for(var j=0;j<7;j++){var an=j*Math.PI*2/7;put('fronde',x+Math.cos(an)*.2*k,h+.62*k,z+Math.sin(an)*.2*k,.10*k,.055*k,.48*k,0x577e3a,.35,Math.PI/2-an,0)}continue;
 }
 var th= (a>1650?.50:.72)*k,col=a>1650?0x687d4d:a>850?0x3d6748:0x56864b;
 put('tronc',x,h+th*.39,z,.065*k,th*.78,.065*k,0x6a5540,0,0,a>1650?.18:0);
 if(a>1650){for(var j=0;j<4;j++)put('tamarin',x+Math.cos(j*2.1)*.23*k,h+th*.88+Math.sin(j)*.11*k,z+Math.sin(j*2.1)*.23*k,.32*k,.13*k,.26*k,col)}
 else{for(var j=0;j<3;j++)put('couronne',x+Math.cos(j*2.1)*.18*k,h+th*.83+Math.sin(j)*.12*k,z+Math.sin(j*2.1)*.18*k,.25*k,.25*k,.25*k,col);}
}
var forms={tronc:new T.CylinderGeometry(.70,1,1,8),couronne:new T.SphereGeometry(1,10,7),fronde:new T.SphereGeometry(1,12,8),tamarin:new T.SphereGeometry(1,12,8),lande:new T.IcosahedronGeometry(1,1)};
var captions={tronc:'Forêt réunionnaise : troncs et strates de végétation.',couronne:'Bois de couleurs : canopée de la forêt humide.',fronde:'Fougères arborescentes des forêts humides des Hauts.',tamarin:'Tamarin des Hauts : silhouette étalée et feuillage léger.',lande:'Au-dessus de la forêt, la végétation d’altitude devient basse.'};
Object.keys(buckets).forEach(function(n){var data=buckets[n];if(!data.length)return;var m=new T.InstancedMesh(forms[n],new T.MeshStandardMaterial({roughness:.91}),data.length);
 data.forEach(function(a,i){vp.set(a[0],a[1],a[2]);vs.set(a[3],a[4],a[5]);q.setFromEuler(e.set(a[7],a[8],a[9]));mx.compose(vp,q,vs);m.setMatrixAt(i,mx);cc.setHex(a[6]);cc.multiplyScalar(.87+rg()*.25);m.setColorAt(i,cc)});
 m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.castShadow=true;m.userData.kwGesture={stage:null,texte:captions[n]};sc.add(m);cibles.push(m);
});
/* Les vraies plantes du labo (réserve commune) prennent la place des silhouettes, chacune à son étage ; les silhouettes restent touchables, sans se voir. Tailles grossies, comme la coupe. */
(function(){function script(s){return new Promise(function(ok,ko){var e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=ko;document.head.appendChild(e)})}var base='../commun/reserve/';
 script(base+'catalogue.js').catch(function(){base='commun/reserve/';return script(base+'catalogue.js')}).then(function(){return window.KwFX_RESERVE?0:script('kwelafe-fx-reserve.js')}).then(function(){return KwFX_RESERVE.creer({THREE:T,base:base}).foret(800)}).then(function(F){
  var r=L3.graine(21),P=KwReserveCatalogue.loin.plantes,L=[];for(var i=0;i<620;i++){var x=(r()-.5)*18,z=(r()-.5)*5.7,h=haut(x),a=altDe(h),k=.65+r()*.6,c=r(),g=r();if(a<15||a>2850)continue;
   var id=a<60?(c<.5?'cocotier':'filao'):a<450?(x<0?(c<.6?'latanier-rouge':c<.75?'flamboyant':'petit-mahot'):(c<.55?'canne-a-sucre':'tan-rouge')):a<1650?(a>900&&c<.3?'fanjan':c<.65?'tan-rouge':'petit-mahot'):a<2100?'tamarin-des-hauts':'branle-vert',ht={cocotier:1.05,filao:1,'latanier-rouge':.6,'canne-a-sucre':.42,fanjan:.7,'branle-vert':.24}[id]||.8;
   L.push([x,h-.02,z,id,ht*k/P[id].haut,g*6.28,.85+.3*c])}
  F.poser(L);F.objet.renderOrder=1;sc.add(F.objet);cibles.forEach(function(m){if(m.isInstancedMesh){m.material.visible=false;m.castShadow=false}})}).catch(function(e){if(window.console)console.warn('Labos péi, réserve :',e&&e.message)})})();
/* Mer de nuages fragmentée sous les sommets : transparence et déplacement lent. */
var mist=new T.Group();sc.add(mist);
for(var j=0;j<12;j++){var cl=new T.Mesh(new T.SphereGeometry(1,16,10),new T.MeshBasicMaterial({color:0xe9f3f2,transparent:true,opacity:.08,depthWrite:false}));cl.position.set(-5+j*.84,3.0+Math.sin(j)*.12,-2.8);cl.scale.set(1.2,.22,.52);mist.add(cl)}
/* balise à l'altitude */
var bal=new T.Group();sc.add(bal);
bal.add(L3.cyl(.05,.05,1.6,M(0x3a2a1a),0,.8,0,8));
var fl=new T.Mesh(new T.PlaneGeometry(.9,.5),new T.MeshStandardMaterial({color:0xd82a1a,side:T.DoubleSide,roughness:.6}));fl.position.set(.45,1.35,0);bal.add(fl);
var bo=new T.Mesh(new T.SphereGeometry(.16,16,12),new T.MeshStandardMaterial({color:0xffd23a,emissive:0xffa000,emissiveIntensity:.7}));bo.position.y=0;bal.add(bo);
var cur=-1,sol=0;
function maj(S,dt,t){if(!S)return;var a=S.alt==null?0:S.alt,x=xDe(a),h=haut(x);bal.position.set(Math.min(x,8.2),h,1.6);fl.rotation.y=Math.sin(t*3)*.25;bo.scale.setScalar(1+.15*Math.sin(t*5));mist.position.x=Math.sin(t*.12)*.35}
bal.userData.kwGesture={stage:null,id:'Alt',delta:100,texte:'Monter de 100 mètres'};cibles.push(bal);
return{maj:maj,nuages:[],cibles:cibles,vue:{fond:'linear-gradient(#bfe0f5 0%,#eaf4fb 100%)',az:.12,el:.24,larg:15,haut:7.5,cible:[0,2.1,0],azMin:-.6,azMax:.6}};
};
