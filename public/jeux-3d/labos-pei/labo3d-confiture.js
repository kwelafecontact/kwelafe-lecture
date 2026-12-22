/* Labo de la confiture · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('confiture',{mur:0xf8e4d0,bande:0xb8283a,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var b0=K.bol(K.sx(0),0,1.4),su=K.morceaux({x:K.sx(0),z:0,y:.3,rx:.8,rz:.8,n:80,geo:'cube',s:.07,col:0xf6f0e0,seed:3,pile:.3}),le=K.morceaux({x:K.sx(0)+2.1,z:.1,y:.2,rx:.4,rz:.4,n:12,geo:'sphere',s:.2,col:0xc8302a,seed:5,pile:.2}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var b1=K.bol(K.sx(1),0,1.2),pe=K.morceaux({x:K.sx(1),z:0,y:.2,rx:.4,rz:.4,n:20,geo:'cube',s:.05,col:0xf8f4e8,seed:7,pile:.1}),ci=K.bocal(K.sx(1)+2,.1,.4,1.0),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  var m2=K.marmite(K.sx(2),0,1.3,1.1),f2=K.feu(K.sx(2),0,1.5),va=K.vapeur(K.sx(2),1.8,0,{h:1.4}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);m2.g.position.y=.3;
  var j=[-1.7,0,1.7].map(function(d){return K.bocal(K.sx(3)+d,0,.55,1.1)}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);
  var b4=K.bocal(K.sx(6),0,.7,1.4),e4=K.etiq('Confiture de letchis',K.sx(6),3.2,.6,3.8,.5);b4.couvercle(true);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xd04030,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xe8a040,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  K.geste(b0.g,1,'Sa',25,'Ajouter du sucre de canne');K.geste(m2.g,3,'Cu',1,'Poursuivre la cuisson');K.etiq('Letchi',K.sx(6),.85,.74,1.05,.32);
  return{maj:function(v){
    q6g.set(Math.round(c((v.Za+v.Zb)/200)*20)+4,null,1);q6e.set('fruits '+v.Za+' % · citron '+v.Zb+' %');q6h.set(Math.round(c((v.Zc+v.Zd)/200)*20)+4,null,1);q6f.set('assiette '+v.Zc+' % · écume '+v.Zd+' %');
    var cu=c(v.Cu/60),jam=K.mix([220,80,90],[130,30,40],cu);
    su.set(Math.round(v.Sa/900*80),null,1);le.set(12,null,1);e0.set('sucre '+v.Sa+' g / kg de letchis');
    pe.set(Math.round(v.Pe/20*20),null,1);ci.set(v.Ci/40,[250,240,150]);e1.set('pectine '+v.Pe+' g · citron '+v.Ci+' ml');
    f2.f=.5;va.on=.3+cu*.5;m2.set(.55,jam);e2.set('cuisson '+v.Cu+' min');
    j.forEach(function(b){b.set(.8,jam);b.couvercle(true)});e3.set('trois pots');
    b4.set(.85,jam)}}}});
