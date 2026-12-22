/* Labo du rougail tomates · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('rougail',{mur:0xf8e4c0,bande:0xc8281a,n:7,build:function(K){
  var c01=function(x){return x<0?0:x>1?1:x};
  var pl=K.planche(K.sx(0),0,3.6,1.9),to=K.morceaux({x:K.sx(0)-.5,z:0,y:.22,rx:.8,rz:.5,n:16,geo:'sphere',s:.28,col:0xd82a1a,seed:2,pile:.3}),on=K.morceaux({x:K.sx(0)+1.1,z:.1,y:.2,rx:.4,rz:.4,n:14,geo:'sphere',s:.12,col:0xe8d8e0,seed:4}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var mo=K.mortier(K.sx(1),0,.9),pi=K.morceaux({x:K.sx(1),z:0,y:.5,rx:.4,rz:.4,n:6,geo:'stick',s:.2,col:0xd8180e,seed:6,pile:.3}),gi=K.morceaux({x:K.sx(1)+1.6,z:.1,y:.2,rx:.3,rz:.3,n:8,geo:'cube',s:.1,col:0xd8b868,seed:8}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);mo.pile=1;
  var bo=K.bol(K.sx(2),0,1.4),se=K.morceaux({x:K.sx(2)+1.9,z:.1,y:.15,rx:.3,rz:.3,n:30,geo:'cube',s:.05,col:0xffffff,seed:10,pile:.2}),hu=K.bocal(K.sx(2)-1.9,.1,.45,1.2),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var feu=K.feu(K.sx(3),0,1.3),ma=K.marmite(K.sx(3),0,1.1,1.1),va=K.vapeur(K.sx(3),1.6,0,{h:1.6}),sa=K.morceaux({x:K.sx(3),z:0,y:.9,rx:.7,rz:.5,n:4,geo:'stick',s:.45,sy:.6,col:0x8a3a2a,seed:12,plat:true}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);ma.g.position.y=.3;sa.mesh.position.y=.3;
  var b4=K.bol(K.sx(6),0,1.5),e4=K.etiq('Rougail tomates',K.sx(6),3.2,.6,3.4,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xc8281a,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xe85030,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  var c=c01;K.geste(to.mesh,1,'To',50,'Ajouter une tomate');K.geste(mo.pil,2,'Pi',1,'Piler un piment supplémentaire');K.geste(ma.g,4,'Cu',5,'Prolonger le mijotage');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Yu+v.Yv)/200)*20)+4,null,1);q6e.set('épices '+v.Yu+' % · ail '+v.Yv+' %');q6h.set(Math.round(c((v.Yw+v.Yx)/200)*20)+4,null,1);q6f.set('riz '+v.Yw+' % · piment '+v.Yx+' %');
    var cu=c01(v.Cu/60),sau=K.mix([214,50,30],[170,70,30],cu*.7+c01(v.Cc/6)*.3);
    to.set(Math.round(v.To/800*16),null,.6+v.To/800);on.set(Math.round(v.On/200*14),null,1);e0.set(v.To+' g de tomates · oignon '+v.On+' g');
    pi.set(v.Pi,null,1);gi.set(Math.round(v.Gi/30*8),null,1);e1.set(v.Pi+' piments · gingembre '+v.Gi+' g');
    bo.set(.5,sau);se.set(Math.round(v.Se/10*30),null,1);hu.set(v.Hu/60,[232,190,40]);e2.set('sel '+v.Se+' g · huile '+v.Hu+' ml');
    feu.f=.6;va.on=v.Cu>0?.3+cu*.5:0;ma.set(.55,sau);sa.set(4,null,1);e3.set('cuisson '+v.Cu+' min');
    b4.set(.55,sau)}}}});
