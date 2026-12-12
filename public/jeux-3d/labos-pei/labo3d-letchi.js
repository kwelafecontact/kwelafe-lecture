/* Labo du verger de letchis · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('letchi',{mur:0xf8e6e0,bande:0x5a7a3a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  function arbre(x,s){var g=new T.Group();g.position.set(x,.3,0);K.sc.add(g);g.add(L3.cyl(.15,.2,1.0,M(0x6a4a2a),0,.5,0,10));var co=new T.Mesh(new T.SphereGeometry(.9,16,12),new T.MeshStandardMaterial({color:0x3a7a3a,roughness:.8}));co.position.y=1.5;g.add(co);g.userData.co=co;return g}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var a0=arbre(x0,1),bv=add(L3.boite(.2,1.6,2.2,M(0x4a6a3a),x0-1.7,1.1,0)),e0=K.etiq('',x0,3.4,.6,4.6,.5);
  var a1=arbre(x1,1),fl=K.morceaux({x:x1,z:0,y:1.8,rx:.8,rz:.6,n:40,geo:'sphere',s:.06,col:0xf4e8c0,seed:4,eps:.02}),goute=K.vapeur(x1+1.4,.5,0,{h:1,large:.8,a:.2}),e1=K.etiq('',x1,3.4,.6,4.6,.5);
  var a2=arbre(x2,1),lt=K.morceaux({x:x2,z:0,y:1.7,rx:.8,rz:.6,n:40,geo:'sphere',s:.1,col:0xc83a4a,seed:5,eps:.02}),e2=K.etiq('',x2,3.4,.6,4.6,.5);
  var br=add(L3.cyl(.04,.04,2.0,M(0x6a4a2a),x3,1.4,0,8));br.rotation.z=Math.PI/2;var gp=K.morceaux({x:x3,z:0,y:1.1,rx:.9,rz:.1,n:30,geo:'sphere',s:.12,col:0xc83a4a,seed:7,eps:.02}),e3=K.etiq('',x3,3.4,.6,4.6,.5);
  var s3=table(3),s4=table(4);
  var lt3=K.morceaux({x:s3,z:0,y:.5,rx:1.2,rz:.6,n:20,geo:'sphere',s:.15,col:0xc8281e,seed:108,pile:.3}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var fr4=add(L3.boite(2.4,1.6,1.6,M(0xc8d8e0),s4,1.0,0)),lt4=K.morceaux({x:s4,z:.9,y:.5,rx:.6,rz:.3,n:10,geo:'sphere',s:.15,col:0xc8281e,seed:109,pile:.3}),e5=K.etiq('',s4,3.2,.6,4.6,.5);
  return{maj:function(v){
    lt3.set(Math.round(c((v.Ca+v.Tm)/200)*16)+4,K.mix([140,60,40],[200,40,30],c(v.Sh/100)),1);e4.set('calibre '+v.Ca+' % · tri '+v.Tm+' %');lt4.set(10,K.mix([120,60,40],[200,40,30],c((1-Math.abs(v.Tf-3)/17)*(v.Hu-40)/60)),1);e5.set(v.Tf+' °C · '+v.Hu+' % d\'humidité');
    bv.scale.y=.3+v.Bv/100*.8;a0.scale.setScalar(.7+c(v.Tl/100)*.2+c(v.Ec/100)*.1);e0.set('brise-vent '+v.Bv+' % · taille '+v.Tl+' %');
    var f=c(1-Math.abs(v.Fr-65)/50);fl.set(Math.round(f*40),null,1);goute.on=c(v.Ea/100);e1.set('nuits fraîches '+v.Fr+' % · eau '+v.Ea+' %');
    lt.set(Math.round(c(f*(.2+.8*v.Ea/100))*40),K.mix([200,120,70],[200,50,60],c(v.Mr/90)),1);e2.set('semaine '+v.Sm+' · maturité '+v.Mr+' %');
    gp.set(Math.round(c(v.Rb/100)*30+5),K.mix([200,120,70],[200,50,60],c(v.Mr/90)),1);e3.set('Récolte en branche '+v.Rb+' %')}}}});
