/* Labo de la bière · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('biere',{mur:0xf2e4b8,bande:0xb8801a,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var g0=K.bol(K.sx(0),0,1.4),ma=K.morceaux({x:K.sx(0),z:0,y:.35,rx:.9,rz:.9,n:60,geo:'sphere',s:.08,sy:.6,col:0xd8b060,seed:3,pile:.25}),ri=K.morceaux({x:K.sx(0)+2,z:.1,y:.15,rx:.4,rz:.4,n:30,geo:'sphere',s:.06,sy:.6,col:0xf8f4e8,seed:5,pile:.2}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var m1=K.marmite(K.sx(1),0,1.2,1.4),f1=K.feu(K.sx(1),0,1.4),v1=K.vapeur(K.sx(1),2.0,0,{h:1.4}),e1=K.etiq('',K.sx(1),3.2,.6,4.2,.5);
  var m2=K.marmite(K.sx(2),0,1.2,1.4),f2=K.feu(K.sx(2),0,1.4),v2=K.vapeur(K.sx(2),2.0,0,{h:1.4}),ho=K.morceaux({x:K.sx(2),z:0,y:1.2,rx:.8,rz:.8,n:40,geo:'sphere',s:.11,col:0x6a9a2a,seed:7}),e2=K.etiq('',K.sx(2),3.2,.6,4.2,.5);
  var cu=K.cuve(K.sx(3),0,1.2,1.9),e3=K.etiq('',K.sx(3),3.4,.6,4.2,.5);
  var b4=K.bocal(K.sx(6),0,.8,1.9),v4=K.vapeur(K.sx(6),2.2,0,{couleur:0xcfe8ff,a:.35,h:1}),e4=K.etiq('Bière péi',K.sx(6),3.4,.6,3.0,.5);b4.couvercle(true);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xc89a30,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xe8c050,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  // Cuve de brasserie en acier, pieds et trappe d'inspection.
  var T=K.T,L=K.L3,M=K.M,steel=M(0xb3bfc1,{m:.8,r:.36}),tank=new T.Group();tank.position.set(K.sx(3),0,0);K.sc.add(tank);cu.g.add(L.cyl(1.24,1.24,.07,steel,0,1.93,0,36));for(var i=0;i<3;i++){var a=i*Math.PI*2/3;tank.add(L.cyl(.07,.07,.5,steel,Math.cos(a)*.9,.26,Math.sin(a)*.9,12))}var hatch=new T.Mesh(new T.TorusGeometry(.24,.04,10,26),steel);hatch.position.set(0,1.4,1.25);tank.add(hatch);K.inspect(hatch,4,'Trappe de contrôle : elle permet l’inspection de la cuve industrielle.');K.inspect(ho.mesh,3,'Cônes de houblon représentés avec leur relief.');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Zj+v.Zk)/200)*20)+4,null,1);q6e.set('orge '+v.Zj+' % · malt '+v.Zk+' %');q6h.set(Math.round(c((v.Zl+v.Zm)/200)*20)+4,null,1);q6f.set('bouteilles '+v.Zl+' % · filtre '+v.Zm+' %');
    var mo=K.mix([224,170,50],[170,100,20],c(v.Du/90)*.5+c(v.Te/80)*.2);
    ma.set(60,null,1);ri.set(Math.round(v.Ri/40*30),null,1);e0.set('riz '+v.Ri+' % des céréales');
    f1.f=c((v.Te-50)/30)*.8;v1.on=c((v.Te-50)/30);m1.set(.7,mo);e1.set('empâtage '+v.Te+' °C · '+v.De+' min');
    f2.f=.7;v2.on=.6;m2.set(.7,mo);ho.set(Math.round(v.Ho/60*40),null,1);e2.set('houblon '+v.Ho+' g · '+v.Du+' min');
    cu.set(.8,K.mix([226,176,60],[190,120,30],c(v.Tv/24)*.4));cu.bulles=c((v.Tv-4)/20);e3.set('fermentation à '+v.Tv+' °C');
    b4.set(.85,K.mix([226,176,60],[200,150,40],.3));v4.on=v.Ga>0?.8:0;e4.set('garde '+v.Ga+' jours au froid')}}}});
