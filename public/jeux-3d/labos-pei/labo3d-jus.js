/* Labo du jus de canne · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('jus',{mur:0xeaf0c8,bande:0x4a8a2a,n:6,build:function(K){
  var c01=function(x){return x<0?0:x>1?1:x};
  var ca=K.morceaux({x:K.sx(0),z:0,y:.2,rx:1.4,rz:.8,n:14,geo:'stick',s:.6,sy:1.0,col:0x6a8a2a,seed:3,pile:.5,plat:true}),pl=K.planche(K.sx(0),0,3.6,2.0),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var pr=K.mortier(K.sx(1),0,1.1),bo=K.bol(K.sx(1)+2.3,.2,.9),e1=K.etiq('',K.sx(1),3.2,.6,4.2,.5);
  var b2=K.bocal(K.sx(2),0,.8,1.8),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var b3=K.bocal(K.sx(3),0,.8,1.8),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5),va=K.vapeur(K.sx(3),2.0,0,{couleur:0xcfe8ff,a:.3,h:1});
  var b4=K.bocal(K.sx(5),0,.9,2.0),e4=K.etiq('Jus de canne',K.sx(5),3.2,.6,3.0,.5);
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.2);var g1=K.bol(sx4-1.2,0,.7),g2=K.bol(sx4,0,.7),g3=K.bol(sx4+1.2,0,.7),ci=K.morceaux({x:sx4,z:.9,y:.2,rx:.9,rz:.2,n:8,geo:'disc',s:.12,col:0xc8d84a,seed:31,plat:true,eps:.02}),e5=K.etiq('',sx4,3.0,.6,4.2,.5);
  pr.g.visible=false;var T=K.T,L=K.L3,M=K.M,press=new T.Group();press.position.set(K.sx(1),0,0);K.sc.add(press);
  press.add(L.boite(2.2,.18,1.5,M(0x4e5348,{m:.5}),0,.12,0));[-1,1].forEach(function(s){press.add(L.boite(.2,1.6,1.1,M(0x535b52,{m:.65}),s*.95,.9,0))});
  var rollers=[];[.67,1.17].forEach(function(y){var rod=L.cyl(.26,.26,1.75,M(0x8a9088,{m:.7,r:.45}),0,y,0,28);rod.rotation.z=Math.PI/2;press.add(rod);rollers.push(rod)});
  var wheel=new T.Mesh(new T.TorusGeometry(.46,.065,8,28),M(0x4e554c,{m:.6}));wheel.position.set(1.1,1.17,0);wheel.rotation.y=Math.PI/2;press.add(wheel);
  K.ticks.push({tick:function(t){rollers.forEach(function(r,i){r.rotateY((i?1:-1)*.025)});wheel.rotateZ(.025)}});
  K.geste(press,2,'Pa',1,'Effectuer un passage au moulin');K.geste(b2.g,3,'Fi',5,'Affiner la filtration');
  return{maj:function(v,k,t){
    ci.set(Math.round(c01(v.Ci/30)*8),null,1);e5.set('propreté '+v.Hy+' % · '+v.Dl+' min');
    var fr=c01(v.Fr/7),jc=K.mix([210,225,110],[150,150,60],fr),cl=K.mix([226,232,120],[170,170,70],fr*.8+(1-c01(v.Fi/100))*.2);
    ca.set(14,K.mix([106,138,42],[150,140,60],fr),1);e0.set(v.Fr===0?'coupée le jour même':'coupée il y a '+v.Fr+' j');
    pr.pile=1;bo.set(.25+v.Pa*.14,jc);e1.set(v.Pa+(v.Pa>1?' passages':' passage')+' au moulin');
    b2.set(.7,cl);e2.set('filtre à '+v.Fi+' %');
    b3.set(.8,K.mix(cl,[150,140,50],c01(v.At/48)*.5));b3.couvercle(true);va.on=v.Te<8?.5:0;e3.set(v.Te+' °C · '+v.At+' h');
    b4.set(.85,K.mix(cl,[150,140,50],c01(v.At/48)*.5))}}}});
