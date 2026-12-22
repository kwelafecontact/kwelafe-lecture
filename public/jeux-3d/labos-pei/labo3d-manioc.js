/* Labo du gâteau de manioc · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('manioc',{mur:0xf6f0e0,bande:0xa88a4a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var rac=add(L3.cyl(.25,.1,1.4,M(0x8a5a3a),x0-1.2,.9,.2,10));rac.rotation.z=Math.PI/2.6;var pl=K.morceaux({x:x0+.5,z:0,y:.4,rx:.8,rz:.6,n:60,geo:'sphere',s:.07,col:0xf6f0e0,seed:2,pile:true,eps:.02}),jus=add(new T.Mesh(new T.CylinderGeometry(.5,.5,.04,20),new T.MeshStandardMaterial({color:0xe8e8e0,transparent:true,opacity:.7}))),e0=K.etiq('',x0,3.2,.6,4.6,.5);jus.position.set(x0+.6,.32,.9);
  var bo=K.bol(x1,0,.9),pu=add(new T.Mesh(new T.CylinderGeometry(.75,.7,.3,24),new T.MeshStandardMaterial({color:0xf0e4c4,roughness:.9}))),co=K.morceaux({x:x1,z:0,y:.7,rx:.5,rz:.5,n:40,geo:'cube',s:.05,col:0xfafafa,seed:4,plat:true,eps:.01}),e1=K.etiq('',x1,3.2,.6,4.6,.5);pu.position.set(x1,.55,0);
  var fo=add(L3.boite(2.4,1.6,1.6,M(0x6a6a70),x2,1.0,0)),ga=add(new T.Mesh(new T.CylinderGeometry(.6,.6,.35,24),new T.MeshStandardMaterial({color:0xf0e4c4,roughness:.9}))),e2=K.etiq('',x2,3.2,.6,4.6,.5);ga.position.set(x2,1.0,.85);
  var g3=add(new T.Mesh(new T.CylinderGeometry(.9,.9,.5,28),new T.MeshStandardMaterial({color:0xe0c080,roughness:.9}))),e3=K.etiq('',x3,3.0,.6,4.6,.5);g3.position.set(x3,.6,0);
  var s3=table(3),s4=table(4);
  var ba3=K.bol(s3,0,1.2),pe3=K.morceaux({x:s3,z:0,y:.4,rx:.7,rz:.7,n:20,geo:'cube',s:.14,col:0xf6f0e0,seed:96,pile:.3}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var li4=K.bol(s4,0,1.0),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  K.geste(rac,1,'Ra',5,'Râper la racine dans la simulation');K.geste(jus,1,'Pr',5,'Presser la pulpe');K.geste(fo,3,'Du',5,'Poursuivre la cuisson simulée');
  rac.add(L3.cyl(.22,.22,.035,M(0xf1e8d2,{r:.9}),0,.69,0,20));
  return{maj:function(v){
    pe3.set(Math.round(c(.3+v.Pl/100*.5+v.Tm/100*.2)*20),K.mix([200,180,150],[246,240,224],c((v.Pl+v.Tm)/200)),1);e4.set('peau retirée '+v.Pl+' % · trempage '+v.Tm+' %');e5.set('goût '+v.Gt+' % · recette '+v.Rc+' %');
    pl.set(Math.round(c(v.Ra/100)*60),null,1);jus.scale.setScalar(.3+c(v.Pr/100)*.9);e0.set('râpé '+v.Ra+' % · pressé '+v.Pr+' % · lavé '+v.La+' %');
    co.set(Math.round(c(v.Co/100)*40),null,1);pu.scale.y=.6+c(v.Li/100)*.8;e1.set('coco '+v.Co+' % · sucre '+v.Su+' g');
    K.rgb(ga.material,K.mix([240,230,200],[190,140,70],c((v.Du-15)/60)));e2.set('four '+v.Te+' °C · '+v.Du+' min');
    K.rgb(g3.material,K.mix([230,200,140],[200,150,80],c(v.Rp/100)));e3.set('Gâteau de manioc · repos '+v.Rp+' %')}}}});
