/* Labo de l'ananas Victoria · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('ananas',{mur:0xf8f0cc,bande:0xc89a20,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  function touffe(x,s){var g=new T.Group();g.position.set(x,.3,0);K.sc.add(g);for(var i=0;i<14;i++)K.vivre('ananas-feuille',{dans:g,cap:i*2.39996,roule:.25+.75*(1-i/14),e:2.4*(1-i*.03)});g.scale.setScalar(s);return g}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var p0=touffe(x0,.6),e0=K.etiq('',x0,3.2,.6,4.6,.5),p1=touffe(x1,1),fl=K.vivre('ananas',{x:x1,y:.6,e:2.6,mur:0}),e1=K.etiq('',x1,3.2,.6,4.6,.5);
  var p2=touffe(x2,1),fr=K.vivre('ananas',{x:x2,y:.62,mur:.3,e:6}),e2=K.etiq('',x2,3.2,.6,4.6,.5);
  var fin=K.vivre('ananas',{x:x3,y:.3,mur:1}),e3=K.etiq('',x3,3.2,.6,4.6,.5);K.vivre('ananas',{x:x3+1.3,y:.3,z:.35,mur:1,renverse:1,cap:.5,e:7});
  var s3=table(3),s4=table(4);
  var an3=K.morceaux({x:s3,z:0,y:.55,rx:1.2,rz:.6,n:12,geo:'sphere',s:.2,col:0x6a8a3a,seed:201,pile:.3}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var an4=K.vivre('ananas',{x:s4,y:.3,mur:1}),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  K.geste(p0,1,'Pr',-50,'Choisir un rejet plus léger');K.geste(fr.g,3,'Jr',2,'Observer le fruit deux jours plus tard');
  return{maj:function(v){
    an3.set(Math.round(c((v.Zd+v.Zs)/200)*10)+2,null,1);e4.set('sol '+v.Zd+' % · soleil '+v.Zs+' %');an4.mur(.25+c(v.Zc/100)*.8);e5.set('maturité '+v.Zc+' % · couronne '+v.Zk+' %');
    p0.scale.setScalar(.35+v.Pr/500);e0.set('rejet de '+v.Pr+' g · mois '+v.Mp);
    p1.scale.setScalar(.5+c((v.Cr-6)/14)*.7);fl.g.position.y=.62+c(v.Gv/100)*.3;fl.g.visible=v.Mi>=7&&v.Mi<=9||v.Mi>=3;e1.set(v.Cr+' mois · floraison au mois '+v.Mi);
    fr.g.scale.setScalar(.6+c(v.Gv/100)*.5);fr.mur(.15+c(v.Jr/137)*.9);e2.set(v.Jr+' jours entre floraison et récolte');
    fin.g.scale.setScalar(.75+c(v.Gv/100)*.35);fin.mur(.25+c(v.Ma/90)*.8);e3.set('Fruit mûr à '+v.Ma+' %')}}}});
