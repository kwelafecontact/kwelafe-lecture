/* Labo du gâteau patate · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('patate',{mur:0xf8ecd8,bande:0xb87a2a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var ma=K.marmite(x0,0,.9),va=K.vapeur(x0,1.3,0,{h:1.3,large:1.1,a:.2}),pa=K.morceaux({x:x0,z:0,y:.7,rx:.5,rz:.5,n:30,geo:'sphere',s:.15,col:0xe8c8a0,seed:2,pile:true,eps:.02}),e0=K.etiq('',x0,3.2,.6,4.6,.5);
  var bo=K.bol(x1,0,.9),pu=add(new T.Mesh(new T.CylinderGeometry(.75,.7,.3,24),new T.MeshStandardMaterial({color:0xe0b070,roughness:.9}))),e1=K.etiq('',x1,3.2,.6,4.6,.5);pu.position.set(x1,.55,0);
  var fo=add(L3.boite(2.4,1.6,1.6,M(0x6a6a70),x2,1.0,0)),fe=add(L3.boite(1.6,.9,.1,M(0x222222),x2,1.0,.82)),ga=add(new T.Mesh(new T.CylinderGeometry(.6,.6,.35,24),new T.MeshStandardMaterial({color:0xe8c890,roughness:.9}))),e2=K.etiq('',x2,3.2,.6,4.6,.5);ga.position.set(x2,1.0,.85);
  var g3=add(new T.Mesh(new T.CylinderGeometry(.9,.9,.5,28),new T.MeshStandardMaterial({color:0xc8883a,roughness:.9}))),e3=K.etiq('',x3,3.0,.6,4.6,.5);g3.position.set(x3,.6,0);
  var s3=table(3),s4=table(4);
  var ga3=K.morceaux({x:s3,z:0,y:.5,rx:.9,rz:.5,n:8,geo:'cube',s:.28,col:0xc8883a,seed:91,pile:.3}),va3=K.vapeur(s3,.9,0,{h:1.0,large:.8,a:.2}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var bt4=K.bol(s4,0,1.0),ga4=K.morceaux({x:s4,z:0,y:.5,rx:.5,rz:.5,n:6,geo:'cube',s:.26,col:0xc8883a,seed:92,pile:.3}),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  K.geste(ma.g,1,'Cu',1,'Poursuivre la cuisson de la patate douce');K.geste(bo.g,2,'Pu',5,'Écraser la purée');K.geste(fo,3,'Du',5,'Prolonger le temps au four');
  var crust=L3.tour([[.88,0],[.92,.025],[.91,.08],[.87,.1]],M(0xa96532,{r:.9}),48);g3.add(crust);crust.position.y=.2;
  return{maj:function(v){
    ga3.set(Math.round(c((300-v.Pt)/240)*6)+2,null,1);va3.on=c((v.Tp-20)/50);e4.set('servi à '+v.Tp+' °C · '+v.Pt+' g');ga4.set(6,null,1);e5.set(v.Jf+' j au frigo · '+v.Fg+' °C');
    pa.set(Math.round(c((v.Qp-.5)/1.5)*30),K.mix([240,220,200],[220,170,110],c(v.Cu/30)),1);va.on=c(v.Cu/30);e0.set((Math.round(v.Qp*10)/10)+' kg · '+v.Cu+' min');
    pu.scale.set(1,.5+c((v.Be+v.Su-150)/400)*1.0,1);K.rgb(pu.material,K.mix([230,190,120],[200,150,80],c(v.Pu/100)));e1.set('beurre '+v.Be+' g · sucre '+v.Su+' g · '+v.Oe+(v.Oe>1?' œufs':' œuf'));
    K.rgb(ga.material,K.mix([235,215,170],[170,100,40],c((v.Du-15)/60)));ga.position.y=1.0;e2.set('four '+v.Te+' °C · '+v.Du+' min');
    K.rgb(g3.material,K.mix([220,170,90],[190,120,50],c(v.Re/100)));g3.scale.y=.9+c(v.Re/100)*.2;e3.set('Gâteau patate · repos '+v.Re+' %')}}}});
