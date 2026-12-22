/* Labo de l'ananas Victoria · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('ananas',{mur:0xf8f0cc,bande:0xc89a20,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  function touffe(x,s){var g=new T.Group();g.position.set(x,.5,0);K.sc.add(g);for(var i=0;i<8;i++){var f=L3.boite(.12,1.0,.04,M(0x5a8a2a),0,.5,0);f.rotation.z=(i%2?1:-1)*(.4+i*.08);f.rotation.y=i*.8;g.add(f)}g.scale.setScalar(s);return g}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var p0=touffe(x0,.6),e0=K.etiq('',x0,3.2,.6,4.6,.5),p1=touffe(x1,1),fl=add(new T.Mesh(new T.SphereGeometry(.2,12,10),new T.MeshStandardMaterial({color:0xa8587a}))),e1=K.etiq('',x1,3.2,.6,4.6,.5);
  var p2=touffe(x2,1),fr=add(new T.Mesh(new T.SphereGeometry(.5,16,12),new T.MeshStandardMaterial({color:0x8aa040,roughness:.7}))),e2=K.etiq('',x2,3.2,.6,4.6,.5);
  var fin=add(new T.Mesh(new T.SphereGeometry(.5,16,12),new T.MeshStandardMaterial({color:0xe0a830,roughness:.6}))),e3=K.etiq('',x3,3.2,.6,4.6,.5);fin.position.set(x3,1.1,0);
  var s3=table(3),s4=table(4);
  var an3=K.morceaux({x:s3,z:0,y:.55,rx:1.2,rz:.6,n:12,geo:'sphere',s:.2,col:0x6a8a3a,seed:201,pile:.3}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var an4=add(L3.cyl(.35,.35,.8,M(0xe0a020),s4,.7,0,14)),cr4=add(L3.cyl(.05,.3,.6,M(0x4a8a3a),s4,1.4,0,8)),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  [fr,fin,an4].forEach(function(f){
    f.geometry=new T.SphereGeometry(.5,24,18);f.geometry.scale(.77,1.12,.77);
    for(var row=0;row<8;row++)for(var n=0;n<10;n++){var y=-.46+row*.12,a=(n+row*.5)*Math.PI*2/10,r=.365*Math.sqrt(Math.max(.12,1-(y/.56)*(y/.56)));var eye=new T.Mesh(new T.SphereGeometry(.073,6,5),M(row%3?0xb58d39:0x9b7a32,{r:.9}));eye.position.set(Math.cos(a)*r,y,Math.sin(a)*r);eye.scale.set(1,.75,1);f.add(eye)}
    for(var i=0;i<12;i++){var a=i*2.399,blade=L3.tube([[0,.45,0],[Math.cos(a)*.12,.68,Math.sin(a)*.12],[Math.cos(a)*.27,.92,Math.sin(a)*.27]],.035,M(i%2?0x60843c:0x3d713d,{r:.85}),12);f.add(blade)}
  });cr4.visible=false;
  K.geste(p0,1,'Pr',-50,'Choisir un rejet plus léger');K.geste(fr,3,'Jr',2,'Observer le fruit deux jours plus tard');
  return{maj:function(v){
    an3.set(Math.round(c((v.Zd+v.Zs)/200)*10)+2,null,1);e4.set('sol '+v.Zd+' % · soleil '+v.Zs+' %');K.rgb(cr4.material,K.mix([150,150,60],[60,140,50],c(v.Zk/100)));an4.scale.y=.6+c(v.Zc/100)*.6;e5.set('maturité '+v.Zc+' % · couronne '+v.Zk+' %');
    p0.scale.setScalar(.35+v.Pr/500);K.rgb(p0.children[0].material,K.mix([120,150,70],[70,140,50],c(v.So/100)));e0.set('rejet de '+v.Pr+' g · mois '+v.Mp);
    p1.scale.setScalar(.5+c((v.Cr-6)/14)*.7);fl.position.set(x1,1.0+c(v.Gv/100)*.4,0);fl.visible=v.Mi>=7&&v.Mi<=9||v.Mi>=3;e1.set(v.Cr+' mois · floraison au mois '+v.Mi);
    fr.position.set(x2,1.0+.15*c(v.Gv/100),0);fr.scale.setScalar(.5+c(v.Gv/100)*.6);K.rgb(fr.material,K.mix([130,160,60],[225,170,40],c(v.Jr/137)));e2.set(v.Jr+' jours entre floraison et récolte');
    fin.scale.setScalar(.6+c(v.Gv/100)*.5);K.rgb(fin.material,K.mix([150,170,70],[225,165,35],c(v.Ma/90)));e3.set('Fruit mûr à '+v.Ma+' %')}}}});
