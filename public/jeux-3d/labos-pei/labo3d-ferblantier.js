/* Labo du ferblantier · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('ferblantier',{mur:0xe6e9ec,bande:0x7a828c,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  var metal=function(col){return M(col||0xc9ced4,{m:.8,r:.35})};
  K.planche(K.sx(0),0,3.8,2.6);var tole=add(L3.boite(1,1,1,metal(),K.sx(0),.2,0)),e0=K.etiq('',K.sx(0),3.0,.6,4.4,.5);
  add(L3.boite(1.8,.8,1,M(0x3a3f45,{m:.6,r:.5}),K.sx(1),.4,0));var t1=add(L3.boite(1.2,.03,.8,metal(),K.sx(1),.83,0));
  var ham=new T.Group();ham.position.set(K.sx(1)+.3,1.7,0);K.sc.add(ham);ham.add(L3.cyl(.05,.05,1.0,M(0x8a6a3a),0,.5,0,10));ham.add(L3.boite(.45,.2,.2,M(0x4a4f56,{m:.7}),0,0,0));
  var imp=K.morceaux({x:K.sx(1),z:0,y:.86,rx:.5,rz:.3,n:40,geo:'disc',s:.05,col:0x8e96a0,seed:4,plat:true,eps:.005}),e1=K.etiq('',K.sx(1),3.0,.6,4.4,.5),on=0;
  K.ticks.push({tick:function(t){ham.rotation.z=on?-.5+Math.abs(Math.sin(t*5))*.7:-.7;ham.position.y=1.7+(on?Math.abs(Math.sin(t*5))*.15:0)}});
  /* 2 pliage : établi avec arête, tôle pliée, patron tracé */
  K.planche(K.sx(2),0,3.8,2.6);add(L3.boite(2.4,.5,.9,M(0x5a4a38,{r:.8}),K.sx(2),.35,0));add(L3.boite(2.4,.08,.14,metal(0x7a828c),K.sx(2),.64,.34));
  var pat=add(L3.boite(1.6,.02,1.0,metal(0xdfe3e6),K.sx(2),.68,-.1)),flanc=add(L3.boite(1.6,.02,.5,metal(0xc9ced4),K.sx(2),.68,.55));flanc.geometry.translate(0,0,0);
  var lig=[0,1,2,3,4,5,6,7].map(function(i){return add(L3.boite(.02,.025,1.0,M(0x3a3f45,{r:.9}),K.sx(2)-.7+i*.2,.7,-.1))});
  var e4=K.etiq('',K.sx(2),3.0,.6,4.4,.5);
  K.planche(K.sx(3),0,3.8,2.6);var bx=new T.Group();bx.position.set(K.sx(3)-.5,.18,0);K.sc.add(bx);bx.add(L3.boite(1.2,.05,1,metal(),0,0,0));[[0,.3,.5,1.2,.6,.05],[0,.3,-.5,1.2,.6,.05],[.6,.3,0,.05,.6,1],[-.6,.3,0,.05,.6,1]].forEach(function(p){bx.add(L3.boite(p[3],p[4],p[5],metal(),p[0],p[1],p[2]))});
  var fe=K.feu(K.sx(3)+1.5,0,.8),fer=new T.Group();fer.position.set(K.sx(3)+1.5,1.3,0);K.sc.add(fer);fer.rotation.z=1.2;fer.add(L3.cyl(.07,.07,1.3,M(0x8a6a3a),0,.7,0,10));var pt=new T.Mesh(new T.CylinderGeometry(.05,.1,.5,10),new T.MeshStandardMaterial({color:0x6a4a3a,emissive:0xff5a1a,emissiveIntensity:0,roughness:.4}));pt.position.y=-.1;fer.add(pt);
  var e2=K.etiq('',K.sx(3),3.0,.6,4.4,.5);
  /* 4 finition : pot d’étain, chiffon, objet qui brille */
  K.planche(K.sx(4),0,3.8,2.6);var pot=add(L3.cyl(.45,.5,.5,M(0x8a8f95,{m:.7,r:.4}),K.sx(4)-1.0,.4,.2,24));var bain=add(L3.cyl(.38,.38,.04,M(0xd8dde0,{m:.9,r:.15}),K.sx(4)-1.0,.64,.2,24));
  var obj=add(L3.boite(1.2,.55,.9,metal(),K.sx(4)+.5,.45,0));var tache=K.morceaux({x:K.sx(4)+.5,z:0,y:.74,rx:.45,rz:.3,n:14,geo:'disc',s:.07,col:0x8a4a22,seed:9,plat:true,eps:.004});
  var chif=add(L3.boite(.7,.03,.5,M(0xe9e2d0,{r:1}),K.sx(4)+1.6,.17,.5));
  var e5=K.etiq('',K.sx(4),3.0,.6,4.4,.5);
  K.planche(K.sx(5),0,3.8,2.6);var boite=new T.Group();boite.position.set(K.sx(5),.15,0);K.sc.add(boite);boite.add(L3.boite(1.8,.8,1.2,metal(),0,.4,0));boite.add(L3.boite(1.9,.12,1.3,metal(0xb6bcc4),0,.86,0));
  var moule=new T.Group();moule.position.set(K.sx(5),.15,0);K.sc.add(moule);moule.add(L3.cyl(1.2,1.0,.55,metal(),0,.3,0,40));moule.add(L3.cyl(.3,.3,.58,metal(0xb6bcc4),0,.3,0,20));
  var lam=new T.Group();lam.position.set(K.sx(5),2.7,-2.4);K.sc.add(lam);lam.add(L3.boite(3.4,.2,.06,metal(0x8aa0b4),0,0,0));for(var i=0;i<9;i++){var co=new T.Mesh(new T.ConeGeometry(.2,.5,4),metal(0x8aa0b4));co.rotation.x=Math.PI;co.rotation.y=Math.PI/4;co.position.set(-1.5+i*.375,-.35,0);co.castShadow=true;lam.add(co)}
  var e3=K.etiq('',K.sx(5),3.6,.6,4.4,.5);
  var greg=K.group(K.sx(5)-2,.12,.55);greg.add(L3.tour([[0,0],[.36,0],[.45,.13],[.38,.55],[.29,.62],[.41,.63],[.42,.97],[.3,1.09],[0,1.09]],metal(),36));
  K.fil(greg,[[.37,.38,0],[.68,.46,0],[.70,.81,0],[.41,.89,0]],.055,0x5c6366);K.fil(greg,[[-.38,.55,0],[-.67,.67,0],[-.76,.83,0]],.075,0xb2b9ba);greg.add(L3.cyl(.05,.07,.11,M(0x6c5135),0,1.14,0,10));K.inspect(greg,6,'Grègue : cafetière traditionnelle en métal, avec corps inférieur et filtre supérieur.');
  K.geste(ham,2,'Co',4,'Marteler la tôle');K.geste(flanc,3,'Pl',1,'Modifier le nombre de pliures');K.inspect(lam,6,'Lambrequin découpé, ornement caractéristique des cases créoles.');
  return{maj:function(v){
    var rg=Math.max(0,Math.min(1,(.4+.6*v.Ga/100)));pat.rotation.z=(1-rg)*.06;flanc.rotation.x=-(.15+Math.min(1,v.Pl/4)*.5);lig.forEach(function(l,i){l.visible=i<v.Pl});e4.set('tracé à '+v.Ga+' % · '+v.Pl+(v.Pl>1?' pliures':' pliure'));
    var pr=Math.max(0,Math.min(1,v.Et/100*(.5+.5*v.Fl/100)));bain.material.opacity=1;tache.set(Math.round((1-pr)*14),null,1);obj.material.color.setRGB(.5+pr*.35,.52+pr*.35,.55+pr*.35,T.SRGBColorSpace);e5.set('étain '+v.Et+' % · flux lavé à '+v.Fl+' %');
    var w=1.2+v.Ta/25,d=.9+v.Ta/40;tole.scale.set(w,.02+v.Ep*.012,d);e0.set('tôle '+(v.Ep<=3?'fine':v.Ep<=6?'moyenne':'épaisse')+' · '+v.Ta+' cm');
    var h=c(Math.min(1.3,v.Co/60));K.rgb(t1.material,K.mix([201,206,212],[135,148,168],h));on=v.Co>0?1:0;imp.set(Math.round(v.Co/2),null,1);e1.set(v.Co+' coups · '+v.Re+(v.Re>1?' recuits':' recuit'));
    fe.f=c(v.So/100)*.8;pt.material.emissiveIntensity=c(v.So/100)*1.6;e2.set('fer à souder à '+v.So+' %');
    var lm=v.Ep<=3,gd=!lm&&v.Ta>=28;lam.visible=lm;boite.visible=!lm&&!gd;moule.visible=gd;e3.set(lm?'Un lambrequin découpé':gd?'Un grand moule':'Une boîte à gâteaux')}}}});
