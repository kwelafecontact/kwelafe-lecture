/* Labos péi · socle 3D commun (Kwélafé Production · kwelafeproduction.com)
 * Vue 3D facultative des labos (three.js du Studio, `../commun/three.module.js`, non modifié).
 * La vue 2D reste le repli : si WebGL ou three.js manque, le bouton « Vue 3D » ne s'affiche pas.
 * Les scènes sont déclarées par `Labo3D.scenes.<labo>=function(T,C){...}` dans `labo3d-<labo>.js`.
 * Aucun achat, aucun minuteur, aucune voix. Modèles pédagogiques simplifiés. */
(function(){
'use strict';
var L3=window.Labo3D={scenes:{},T:null},T=null,KEY='kwlabo3d';
var etat={actif:false,pret:false,sc:null,def:null,nom:null,hote:null,cv:null,r:null,cam:null,rec:null,onCoupe:null,
  az:0,el:.12,dist:1,cible:null,t0:0,ms:[],pr:1,vues:{}};
function sur(f){try{return f()}catch(e){if(window.console)console.warn('Labo3D',e)}}
function webgl(){try{var c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
function pref(){try{var v=localStorage.getItem(KEY);return v===null?true:v==='1'}catch(e){return true}}
function sauvePref(v){try{localStorage.setItem(KEY,v?'1':'0')}catch(e){}}
/* actif() est appelé à chaque image par le labo : il montre le canvas 3D ou le 2D selon l'étape (o.quand) */
L3.actif=function(){
  var a=!!(etat.actif&&etat.pret&&(!etat.o||!etat.o.quand||etat.o.quand()));
  if(etat.cv&&a!==etat.vis){etat.vis=a;etat.cv.style.display=a?'block':'none';if(etat.cv2)etat.cv2.style.display=a?'none':'block';if(a)redim()}
  var pert=etat.pret&&(!etat.o||!etat.o.quand||etat.o.quand());
  if(etat.b&&pert!==etat.bv){etat.bv=pert;[etat.b,etat.bc].forEach(function(x){if(x)x.style.display=pert?'':'none'});majRaz();if(pert&&!etat.actif){if(etat.bc)etat.bc.style.display='none'}}
  return a;
};
L3.dispo=function(){return webgl()&&!/[?&]3d=0/.test(location.search)};

/* ---------- Chargement de three.js ---------- */
var chargement=null;
L3.charger=function(){
  if(chargement)return chargement;
  chargement=import('../commun/three.module.js').catch(function(){return import('./commun/three.module.js')}).then(function(m){T=m;L3.T=m;return m});
  return chargement;
};

/* ---------- Modèles Blender (fichiers GLB du dossier modeles/) ----------
 * L3.modele('kayamb.glb') rend une promesse de la scène du fichier (mise en cache).
 * L3.piece(racine,'nom',echelle) rend une copie de l'objet nommé, replacée à l'origine.
 * Si le fichier manque, la promesse échoue et le labo garde ses formes provisoires. */
var modeles={};
L3.modele=function(f){
  if(modeles[f])return modeles[f];
  modeles[f]=L3.charger().then(function(){return import('../commun/GLTFLoader.js')}).then(function(m){
    /* le GLB est rangé en base64 dans modeles/<nom>.glb.js (seul format binaire accepté partout) */
    return new Promise(function(ok,ko){var sc=document.createElement('script');sc.src='modeles/'+f+'.js';sc.onerror=function(){ko(new Error('modèle introuvable : '+f))};
      sc.onload=function(){try{var b=atob((window.Labo3DGLB||{})[f]||''),n=b.length,u=new Uint8Array(n);for(var i=0;i<n;i++)u[i]=b.charCodeAt(i);delete window.Labo3DGLB[f];
        new m.GLTFLoader().parse(u.buffer,'',function(g){g.scene.traverse(function(o){if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material&&o.material.map)o.material.map.anisotropy=4}});ok(g.scene)},ko)}catch(e){ko(e)}};
      document.head.appendChild(sc)})});
  modeles[f].catch(function(e){if(window.console)console.warn('Labo3D modèle',f,e)});
  return modeles[f];
};
L3.piece=function(racine,nom,echelle){var src=racine.getObjectByName(nom);if(!src)return null;var o=src.clone(true);o.position.set(0,0,0);if(echelle)o.scale.setScalar(echelle);return o};
L3.maille=function(racine,nom){var n=racine.getObjectByName(nom),m=null;if(n)n.traverse(function(x){if(x.isMesh&&!m)m=x});return m};

/* ---------- Matières et formes communes ---------- */
L3.mat=function(c,o){o=o||{};return new T.MeshStandardMaterial({color:c,roughness:o.r==null?.6:o.r,metalness:o.m||0,transparent:!!o.a,opacity:o.a==null?1:o.a,side:o.dbl?T.DoubleSide:T.FrontSide,emissive:o.e||0x000000,emissiveIntensity:o.ei||0,depthWrite:o.a==null||o.a>.95,envMapIntensity:o.env==null?1:o.env})};
L3.canevas=function(w,h,dessin){var c=document.createElement('canvas');c.width=w;c.height=h;dessin(c.getContext('2d'),w,h);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
L3.briques=function(base){return L3.canevas(256,256,function(g,w,h){g.fillStyle='#6b3a22';g.fillRect(0,0,w,h);var bh=h/8,bw=w/4;for(var r=0;r<8;r++)for(var k=-1;k<4;k++){var x=k*bw+(r%2)*bw/2,s=(r*7+k*13)%5;g.fillStyle=['#a9552f','#b2603a','#9c4a29','#b8683f','#a35030'][s];g.fillRect(x+2,r*bh+2,bw-4,bh-4)}})};
L3.sol=function(c1,c2){return L3.canevas(256,256,function(g,w,h){g.fillStyle=c1;g.fillRect(0,0,w,h);for(var i=0;i<900;i++){g.fillStyle=Math.random()<.5?c2:'rgba(255,255,255,.05)';g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*3,1+Math.random()*2)}})};
/* tube le long d'une courbe */
L3.tube=function(pts,r,m,seg){var c=new T.CatmullRomCurve3(pts.map(function(p){return new T.Vector3(p[0],p[1],p[2]||0)}),false,'catmullrom',.2);var me=new T.Mesh(new T.TubeGeometry(c,seg||80,r,10,false),m);me.userData.courbe=c;me.castShadow=true;return me};
/* pièce de révolution (profil [[rayon,hauteur],...]) */
L3.tour=function(prof,m,n){var me=new T.Mesh(new T.LatheGeometry(prof.map(function(p){return new T.Vector2(p[0],p[1])}),n||48),m);me.castShadow=me.receiveShadow=true;return me};
L3.boite=function(w,h,d,m,x,y,z){var me=new T.Mesh(new T.BoxGeometry(w,h,d),m);me.position.set(x||0,y||0,z||0);me.castShadow=me.receiveShadow=true;return me};
L3.cyl=function(rh,rb,h,m,x,y,z,n){var me=new T.Mesh(new T.CylinderGeometry(rh,rb,h,n||32),m);me.position.set(x||0,y||0,z||0);me.castShadow=me.receiveShadow=true;return me};
/* graine déterministe */
L3.graine=function(s){return function(){s=(s*16807)%2147483647;return s/2147483647}};
/* marque une pièce touchable : `n` est l'index du texte « Touche les pièces » du labo */
L3.touche=function(obj,n){obj.traverse(function(o){o.userData.pt=n});return obj};

/* ---------- Nuage de particules doux (vapeur, fumée, gouttes, bulles) ---------- */
var tex=null;
function rond(){if(tex)return tex;tex=L3.canevas(64,64,function(g,w,h){var d=g.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.45,'rgba(255,255,255,.55)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,64,64)});tex.colorSpace=T.NoColorSpace;return tex}
L3.nuage=function(n,o){
  o=o||{};var pos=new Float32Array(n*3),al=new Float32Array(n),sz=new Float32Array(n),g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('alpha',new T.BufferAttribute(al,1));g.setAttribute('size',new T.BufferAttribute(sz,1));
  var m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:o.add?T.AdditiveBlending:T.NormalBlending,
    uniforms:{map:{value:rond()},col:{value:new T.Color(o.couleur||0xffffff)},echelle:{value:300}},
    vertexShader:'attribute float alpha;attribute float size;varying float vA;uniform float echelle;void main(){vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*echelle/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D map;uniform vec3 col;varying float vA;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(col,t.a*vA);}'});
  var p=new T.Points(g,m);p.frustumCulled=false;p.renderOrder=5;
  var k=0;
  return{obj:p,n:n,debut:function(){k=0},
    ajoute:function(x,y,z,a,s){if(k>=n)return;pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z;al[k]=a;sz[k]=s;k++},
    fin:function(){for(var i=k;i<n;i++){al[i]=0;sz[i]=0}g.attributes.position.needsUpdate=g.attributes.alpha.needsUpdate=g.attributes.size.needsUpdate=true},
    couleur:function(c){m.uniforms.col.value.set(c)},m:m};
};

/* ---------- Flamme ---------- */
L3.flamme=function(){
  var g=new T.Group(),ms=[];
  for(var i=0;i<7;i++){
    var m=new T.MeshBasicMaterial({color:i%2?0xff9a2e:0xffd45a,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false});
    var c=new T.Mesh(new T.ConeGeometry(.11-i*.004,.55,12,1,true),m);c.position.set((i-3)*.1,.28,(i%3-1)*.08);c.userData.ph=i*1.7;g.add(c);ms.push(c);
  }
  g.userData.maj=function(f,t){ms.forEach(function(c){var k=.5+.5*Math.sin(t*9+c.userData.ph);c.scale.set(1,Math.max(.01,f*(.55+.9*k)),1);c.position.y=.28*c.scale.y;c.material.opacity=f>0?.8:0});g.visible=f>0.01};
  return g;
};

/* ---------- Environnement (reflets du cuivre) ---------- */
function env(r){
  var sc=new T.Scene(),c=document.createElement('canvas');c.width=4;c.height=256;var g=c.getContext('2d'),d=g.createLinearGradient(0,0,0,256);
  d.addColorStop(0,'#9fd3e8');d.addColorStop(.5,'#f6ecd0');d.addColorStop(.52,'#8aa07a');d.addColorStop(1,'#5a4a36');g.fillStyle=d;g.fillRect(0,0,4,256);
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  sc.add(new T.Mesh(new T.SphereGeometry(50,24,16),new T.MeshBasicMaterial({map:t,side:T.BackSide})));
  var l=new T.Mesh(new T.SphereGeometry(5,8,6),new T.MeshBasicMaterial({color:0xfff2d0}));l.position.set(20,30,25);sc.add(l);
  var pm=new T.PMREMGenerator(r),e=pm.fromScene(sc,.02).texture;pm.dispose();return e;
}

/* ---------- Monter la vue 3D d'un labo ---------- */
/* o: {labo, scene (élément .scene), cv2d (canvas 2D), vit (conteneur des boutons), lire: fonction renvoyant l'état R, toast, son} */
L3.monter=function(o){
  if(!L3.dispo())return Promise.resolve(false);
  var def=L3.scenes[o.labo];if(!def)return Promise.resolve(false);
  return L3.charger().then(function(){
    etat.def=def;etat.nom=o.labo;etat.hote=o.scene;etat.cv2=o.cv2d;etat.lire=o.lire;etat.o=o;
    var cv=document.createElement('canvas');cv.id='cv3';cv.setAttribute('aria-label','Vue 3D du labo');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none;touch-action:none;outline:0';
    o.scene.insertBefore(cv,o.scene.firstChild);etat.cv=cv;
    var r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
    r.setClearColor(0x000000,0);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.localClippingEnabled=true;etat.r=r;
    etat.pr=Math.min(1.75,window.devicePixelRatio||1);
    var sc=new T.Scene();sc.environment=env(r);etat.sc=sc;
    var cam=new T.PerspectiveCamera(40,1,.1,200);etat.cam=cam;
    var C={THREE:T,scene:sc,camera:cam,renderer:r,L3:L3,lire:o.lire,labo:o.labo};
    etat.rec=def(T,C)||{};
    var v=etat.rec.vue||{az:0,el:.12,dist:12,cible:[0,2,0]};
    etat.vues=v;etat.az=v.az;etat.el=v.el;etat.dist=1;etat.cible=new T.Vector3(v.cible[0],v.cible[1],v.cible[2]);
    if(v.fond)cv.style.background=v.fond;
    brancherPointeur(cv);
    var ro=window.ResizeObserver?new ResizeObserver(redim):null;if(ro)ro.observe(o.scene);window.addEventListener('resize',redim);
    redim();
    boutons(o);
    etat.pret=true;
    cv.addEventListener('webglcontextlost',function(e){e.preventDefault();activer(false);etat.pret=false;if(etat.b){etat.b.disabled=true;etat.b.textContent='Vue technique'};if(window.Labo&&Labo.toast)Labo.toast('La vue technique reste disponible.',1800)});
    cv.addEventListener('webglcontextrestored',function(){etat.pret=true;if(etat.b){etat.b.disabled=false;etat.b.textContent='Vue 2D'};});
    if(pref())activer(true);
    return true;
  }).catch(function(e){if(window.console)console.warn('Labo3D indisponible',e);return false});
};
function boutons(o){
  var b=document.createElement('button');b.id='b3d';b.type='button';b.textContent='🧊 Vue 3D';b.setAttribute('aria-pressed','false');
  b.onclick=function(){activer(!etat.actif);sauvePref(etat.actif)};
  var vit=o.vit||o.scene.querySelector('.vit');
  if(!vit){vit=document.createElement('div');vit.className='vit';vit.setAttribute('aria-label','Vue 3D');o.scene.appendChild(vit)}
  if(vit)vit.insertBefore(b,vit.firstChild);
  etat.b=b;
  var rv=document.createElement('button');rv.id='b3dRaz';rv.type='button';rv.textContent='⟲ Vue';rv.title='Revenir à la vue de départ';rv.style.display='none';
  rv.onclick=function(){etat.az=etat.vues.az;etat.el=etat.vues.el;etat.dist=1;majRaz()};
  if(vit)vit.insertBefore(rv,vit.firstChild);etat.rv=rv;
  if(etat.rec&&etat.rec.coupe){var bc=document.createElement('button');bc.id='b3dCoupe';bc.type='button';bc.textContent='✂ Coupe';bc.className='on';bc.style.display='none';
    bc.onclick=function(){var on=!bc.classList.contains('on');bc.classList.toggle('on',on);etat.rec.coupe(on)};if(vit)vit.insertBefore(bc,vit.firstChild);etat.bc=bc}
}
/* « ⟲ Vue » n'apparaît qu'une fois la caméra déplacée (moins de boutons à l'écran) */
function majRaz(){if(!etat.rv)return;var v=etat.vues,bouge=!!v&&(Math.abs(etat.az-v.az)>.01||Math.abs(etat.el-v.el)>.01||Math.abs(etat.dist-1)>.01);etat.rv.style.display=(etat.actif&&bouge)?'':'none'}
function activer(on){
  etat.actif=!!on&&etat.pret!==false;
  if(!etat.cv)return;
  if(etat.b){etat.b.classList.toggle('on',etat.actif);etat.b.setAttribute('aria-pressed',etat.actif?'true':'false');etat.b.textContent=etat.actif?'🧊 Vue 3D':'🖼 Vue 2D'}
  majRaz();if(etat.bc)etat.bc.style.display=etat.actif?'':'none';
  L3.actif();
}
L3.activer=activer;
function redim(){
  if(!etat.r||!etat.hote)return;var b=etat.hote.getBoundingClientRect(),w=Math.max(10,b.width),h=Math.max(10,b.height);
  etat.r.setPixelRatio(etat.pr);etat.r.setSize(w,h,false);etat.cam.aspect=w/h;
  etat.cam.updateProjectionMatrix();
  etat.rec&&etat.rec.nuages&&etat.rec.nuages.forEach(function(n){n.m.uniforms.echelle.value=h*etat.pr*.5});
}

/* ---------- Caméra à main levée + touche d'une pièce ---------- */
function brancherPointeur(cv){
  var pts={},dep=null,pinch=0;
  cv.addEventListener('pointerdown',function(e){cv.setPointerCapture(e.pointerId);pts[e.pointerId]={x:e.clientX,y:e.clientY};dep={x:e.clientX,y:e.clientY,t:performance.now(),m:0};if(Object.keys(pts).length===2)pinch=pince()});
  cv.addEventListener('pointermove',function(e){
    var p=pts[e.pointerId];if(!p)return;var dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(dep)dep.m+=Math.abs(dx)+Math.abs(dy);
    var n=Object.keys(pts).length;
    if(n===1){var v=etat.vues,k=.006;etat.az=clamp(etat.az-dx*k,(v.azMin==null?-1.1:v.azMin),(v.azMax==null?1.1:v.azMax));etat.el=clamp(etat.el+dy*k,.02,.95)}
    else if(n===2){var q=pince();if(pinch)etat.dist=clamp(etat.dist*pinch/q,.4,1.4);pinch=q}
  });
  function fin(e){
    var p=pts[e.pointerId];delete pts[e.pointerId];pinch=0;
    if(p&&dep&&dep.m<8&&performance.now()-dep.t<500&&e.type==='pointerup')toucher(e);
    if(!Object.keys(pts).length)dep=null;
  }
  cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);
  ['pointerup','wheel','keydown'].forEach(function(n){cv.addEventListener(n,function(){setTimeout(majRaz,30)})});
  cv.addEventListener('wheel',function(e){e.preventDefault();etat.dist=clamp(etat.dist*(1+Math.sign(e.deltaY)*.08),.4,1.4)},{passive:false});
  function pince(){var k=Object.keys(pts);if(k.length<2)return 0;var a=pts[k[0]],b=pts[k[1]];return Math.hypot(a.x-b.x,a.y-b.y)||1}
  /* clavier : flèches pour tourner, + et - pour zoomer */
  cv.tabIndex=0;cv.addEventListener('keydown',function(e){var k=e.key,v=etat.vues;
    if(k==='ArrowLeft')etat.az=clamp(etat.az+.08,-1.1,1.1);else if(k==='ArrowRight')etat.az=clamp(etat.az-.08,-1.1,1.1);else if(k==='ArrowUp')etat.el=clamp(etat.el-.05,.02,.95);else if(k==='ArrowDown')etat.el=clamp(etat.el+.05,.02,.95);
    else if(k==='+')etat.dist=clamp(etat.dist*.92,.4,1.4);else if(k==='-')etat.dist=clamp(etat.dist*1.08,.4,1.4);else return;e.preventDefault()});
}
function clamp(v,a,b){return v<a?a:v>b?b:v}
var ray=null,vec=null;
function toucher(e){
  if(!etat.rec||!etat.rec.cibles)return;
  if(!ray){ray=new T.Raycaster();vec=new T.Vector2()}
  var b=etat.cv.getBoundingClientRect();vec.set(((e.clientX-b.left)/b.width)*2-1,-((e.clientY-b.top)/b.height)*2+1);
  ray.setFromCamera(vec,etat.cam);
  var h=ray.intersectObjects(etat.rec.cibles,true);
  for(var i=0;i<h.length;i++){
    var obj=h[i].object,visible=true;for(var p=obj;p;p=p.parent)if(!p.visible)visible=false;if(!visible)continue;
    for(var o=obj;o;o=o.parent){
      var g=o.userData.kwGesture;
      if(g){var state=etat.lire&&etat.lire();if(!state||(g.stage!=null&&(state.k||state.et)!==g.stage))break;if(g.button){var btn=document.getElementById(g.button);if(btn)btn.click();if(window.Labo&&Labo.toast)Labo.toast(g.texte,2500);return}if(!g.id){if(window.Labo&&Labo.toast)Labo.toast(g.texte,3500);return}var input=document.getElementById('cu_'+g.id);
        if(input){var val=Number(input.value),max=Number(input.max),min=Number(input.min);input.value=clamp(val+g.delta,min,max);input.dispatchEvent(new Event('input',{bubbles:true}));if(window.Labo&&Labo.toast)Labo.toast(g.texte,1200);return}break}
      if(o.userData.pt!=null){var f=etat.o.surTouche;f&&f(o.userData.pt,e);return}
    }
  }
}

/* ---------- Rendu (appelé à chaque image par le labo) ---------- */
var tPrec=0,lents=0,rapides=0;
L3.rendre=function(){
  if(!L3.actif())return;
  var t=performance.now()/1000,dt=Math.min(.05,t-(tPrec||t));tPrec=t;
  var R=etat.lire&&etat.lire();
  sur(function(){etat.rec.maj&&etat.rec.maj(R,dt,t)});
  /* caméra orbitale autour de la cible */
  var v=etat.vues,th=2*Math.tan(etat.cam.fov*Math.PI/360),d=etat.dist*Math.max((v.haut||6)/th,(v.larg||8)/(th*etat.cam.aspect)),ce=Math.cos(etat.el),se=Math.sin(etat.el);
  etat.cam.position.set(etat.cible.x+Math.sin(etat.az)*ce*d,etat.cible.y+se*d,etat.cible.z+Math.cos(etat.az)*ce*d);
  etat.cam.lookAt(etat.cible);
  etat.r.render(etat.sc,etat.cam);
  /* résolution dynamique : on baisse la netteté si l'appareil peine, sans jamais couper la scène */
  if(dt>.034){lents++;rapides=0}else{rapides++;if(rapides>90)lents=Math.max(0,lents-1)}
  if(lents>40&&etat.pr>.8){etat.pr=Math.max(.8,etat.pr-.25);lents=0;redim()}
};
L3.etat=etat;
L3.rendus=function(){return etat.r?etat.r.info.render.frame:0};
})();
