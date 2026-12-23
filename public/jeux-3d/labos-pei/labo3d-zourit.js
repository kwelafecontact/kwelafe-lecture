/* Labo du cari de zourit · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('zourit',{mur:0xf6e6da,bande:0xb8582a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var bol=K.bocal(x0-1.2,0,.5,.9),mo=K.morceaux({x:x0+.6,z:0,y:.4,rx:1.0,rz:.7,n:30,geo:'cube',s:.2,col:0xc8a8b0,seed:2,plat:true,eps:.02}),e0=K.etiq('',x0,3.0,.6,4.6,.5);
  var ma=K.marmite(x1,0,.9),va=K.vapeur(x1,1.3,0,{h:1.4,large:1.2,a:.25}),fe=K.feu(x1,0,1.2),e1=K.etiq('',x1,3.4,.6,4.6,.5);
  var ma2=K.marmite(x2,0,.9),sa=add(new T.Mesh(new T.CylinderGeometry(.78,.78,.05,24),new T.MeshStandardMaterial({color:0x8a2a1a,roughness:.5}))),va2=K.vapeur(x2,1.3,0,{h:1.2,large:1.0,a:.2}),e2=K.etiq('',x2,3.4,.6,4.6,.5);sa.position.set(x2,.9,0);
  var as=add(new T.Mesh(new T.CylinderGeometry(1.1,.9,.2,24),new T.MeshStandardMaterial({color:0xf0ece4}))),rz=add(new T.Mesh(new T.CylinderGeometry(.7,.7,.2,24),new T.MeshStandardMaterial({color:0xfafafa}))),zr=add(new T.Mesh(new T.CylinderGeometry(.5,.5,.1,24),new T.MeshStandardMaterial({color:0x8a2a1a}))),e3=K.etiq('',x3,3.0,.6,4.6,.5);as.position.set(x3,.4,0);rz.position.set(x3-.5,.6,0);zr.position.set(x3+.4,.6,0);
  var s3=table(3),s4=table(4);
  var bo3=K.bol(s3,0,1.0),mz3=K.morceaux({x:s3,z:0,y:.5,rx:.5,rz:.5,n:10,geo:'cube',s:.2,col:0xc8a8b0,seed:93,pile:.3}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var ri4=K.bol(s4-1.2,0,.8),zr4=K.bol(s4+1.2,0,.8),rz4=K.morceaux({x:s4-1.2,z:0,y:.4,rx:.4,rz:.4,n:30,geo:'sphere',s:.07,col:0xf6f0e0,seed:94,pile:.3}),zz4=K.morceaux({x:s4+1.2,z:0,y:.4,rx:.4,rz:.4,n:10,geo:'cube',s:.16,col:0xa8525a,seed:95,pile:.3}),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  var oct=K.vivre('zourit',{x:x0-.75,y:.3,z:.05,e:4.6}).g;
  mo.mesh.position.x=.75;K.inspect(oct,1,'Zourit (poulpe) : huit bras, ventouses et manteau.');K.geste(ma.g,2,'Fe',5,'Modifier le feu de la simulation');K.geste(sa,3,'Re',5,'Observer la réduction de la sauce');
  var cooked=K.group(x3+.53,.65,.05);for(var j=0;j<6;j++){var a=j*Math.PI/3,xx=Math.cos(a)*.28,zz=Math.sin(a)*.28;K.fil(cooked,[[xx-.12,.06,zz],[xx,.10,zz+.05],[xx+.13,.04,zz]],.065,0x9a5144);K.torus(cooked,.045,.012,xx,.13,zz,0xce9380,true)}
  var garnish=K.group(x3-.85,.72,.35);for(var j=0;j<5;j++){var lf=K.ell(garnish,Math.cos(j)*.08,0,Math.sin(j)*.13,.11,.015,.045,0x6d8b49);lf.rotation.y=j}K.inspect(cooked,6,'Cari ou civet de zourit selon la préparation : à La Réunion, accompagné de riz.');
  return{maj:function(v){
    mz3.set(10,K.mix([150,120,130],[200,160,170],c(Math.min(v.Cg,48)/48)),1);e4.set(v.Cg+' h au froid · '+v.Dc+' h de décongélation');rz4.set(Math.round(c(v.Rz/100)*30),null,1);zz4.set(Math.round(c((v.Pq-50)/250)*10)+2,null,1);e5.set('riz '+v.Rz+' % · '+v.Pq+' g');
    var n=c(v.Tr/100)*c(.3+v.Fr/100);mo.set(Math.round(c(1-Math.abs(v.Mo-2)/4)*30),K.mix([150,120,130],[236,210,210],n),1);e0.set('trempage '+v.Tr+' % · '+v.Mo+' cm');
    va.on=c(v.Du/90);fe.f=c(v.Fe/100);e1.set(v.Du+' min · feu doux '+v.Fe+' %');
    sa.scale.set(1,1,1);K.rgb(sa.material,K.mix([180,60,40],[100,30,20],c(v.Re/100)));va2.on=c(1-v.Re/100);e2.set('réduction '+v.Re+' % · vin '+v.Vi+' %');
    zr.scale.set(1,1,1);K.rgb(zr.material,K.mix([180,60,40],[110,35,20],c(v.Re/100)));e3.set('Cari de zourit · herbes '+v.He+' %')}}}});
