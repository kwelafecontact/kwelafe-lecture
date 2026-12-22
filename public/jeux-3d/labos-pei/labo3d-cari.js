/* Labo du cari · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('cari',{mur:0xf6e0b0,bande:0xd8a01a,n:6,build:function(K){
  var c01=function(x){return x<0?0:x>1?1:x};
  var mo=K.mortier(K.sx(0),0,.9),ag=K.morceaux({x:K.sx(0),z:0,y:.5,rx:.4,rz:.4,n:20,geo:'cube',s:.1,col:0xe8dcb0,seed:2,pile:.3}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);mo.pile=1;
  var pl=K.planche(K.sx(1),0,3.4,1.8),vi=K.morceaux({x:K.sx(1),z:0,y:.2,rx:1.1,rz:.55,n:24,geo:'cube',s:.2,col:0xc87a5a,seed:4,pile:.35}),e1=K.etiq('viande en morceaux',K.sx(1),3.0,.6,4.0,.5);
  var m2=K.marmite(K.sx(2),0,1.1,1.1),f2=K.feu(K.sx(2),0,1.3),oi=K.morceaux({x:K.sx(2),z:0,y:.7,rx:.8,rz:.8,n:30,geo:'sphere',s:.1,col:0xf0e0c8,seed:6,eps:.1}),to=K.morceaux({x:K.sx(2),z:0,y:.8,rx:.7,rz:.7,n:12,geo:'cube',s:.14,col:0xd83a1a,seed:8,eps:.1}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);m2.g.position.y=.3;oi.mesh.position.y=.3;to.mesh.position.y=.3;
  var m3=K.marmite(K.sx(3),0,1.1,1.1),f3=K.feu(K.sx(3),0,1.3),va=K.vapeur(K.sx(3),1.6,0,{h:1.6}),v3=K.morceaux({x:K.sx(3),z:0,y:.7,rx:.8,rz:.8,n:24,geo:'cube',s:.2,col:0xc87a5a,seed:10,eps:.1}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);m3.g.position.y=.3;v3.mesh.position.y=.3;
  var b4=K.bol(K.sx(5),0,1.5),v4=K.morceaux({x:K.sx(5),z:0,y:.35,rx:.9,rz:.9,n:20,geo:'cube',s:.2,col:0x9a5a30,seed:12,pile:.2}),e4=K.etiq('Cari péi',K.sx(5),3.2,.6,3.0,.5);
  /* 4 riz, grains, rougail */
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.2);var br=K.bol(sx4-1.2,0,1.0),rz=K.morceaux({x:sx4-1.2,z:0,y:.4,rx:.45,rz:.45,n:24,geo:'sphere',s:.07,col:0xfffaf0,seed:21,pile:.3}),bg=K.bol(sx4,0,1.0),gr=K.morceaux({x:sx4,z:0,y:.4,rx:.45,rz:.45,n:24,geo:'sphere',s:.07,col:0x8a3a20,seed:22,pile:.3}),bro=K.bol(sx4+1.2,0,.8),rg=K.morceaux({x:sx4+1.2,z:0,y:.35,rx:.3,rz:.3,n:14,geo:'sphere',s:.07,col:0xc8281e,seed:23,pile:.3}),e5=K.etiq('',sx4,3.0,.6,4.2,.5);
  K.geste(mo.pil,1,'Ag',5,'Piler l’ail et le gingembre');K.geste(m3.g,4,'Mi',5,'Laisser mijoter');
  var spoon=new K.T.Group();spoon.position.set(K.sx(3)+.8,1.45,.1);K.sc.add(spoon);spoon.add(K.L3.tube([[0,0,0],[.45,.1,.1],[1.0,.22,.15]],.05,K.M(0x8c6339,{r:.9}),16));var bowl=new K.T.Mesh(new K.T.SphereGeometry(1,16,10),K.M(0x936b42,{r:.85}));bowl.scale.set(.23,.055,.14);spoon.add(bowl);K.geste(spoon,4,'Mi',5,'Remuer le cari et poursuivre le mijotage');
  return{maj:function(v){
    rz.set(Math.round(v.Ri/200*24),null,1);gr.set(Math.round(v.Gr/150*24),null,1);rg.set(Math.round(v.Rg/100*14),null,1);e5.set('riz '+v.Ri+' g · grains '+v.Gr+' g · rougail '+v.Rg+' g');
    var mi=c01(v.Mi/90),sau=K.mix([230,170,40],[170,70,20],mi*.7+c01(v.Cu/10)*.3);
    ag.set(Math.round(v.Ag/120*20),null,1);mo.pile=v.Ag>0?1:0;e0.set('ail et gingembre '+v.Ag+' g');
    vi.set(24,null,1);
    m2.set(.55,sau);oi.set(Math.round(v.Oi/400*30),null,1);to.set(Math.round(v.To/600*12),null,1);f2.f=.6;e2.set('oignons '+v.Oi+' g · tomates '+v.To+' g');
    m3.set(.62,sau);f3.f=.5;va.on=.3+mi*.5;v3.set(24,K.mix([200,130,90],[130,70,40],mi),1);e3.set('mijotage '+v.Mi+' min');
    b4.set(.5,sau);v4.set(20,K.mix([200,130,90],[130,70,40],mi),1)}}}});
