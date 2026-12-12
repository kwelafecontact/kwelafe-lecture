/* Labo du tambour malbar · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('malbar',{mur:0xf3e6d2,bande:0x9a5a2a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  function cadre(x,y){var m=add(new T.Mesh(new T.TorusGeometry(1,.06,10,40),new T.MeshStandardMaterial({color:0x666a6e,metalness:.4,roughness:.5})));m.position.set(x,y,0);m.rotation.x=Math.PI/2;m.rotation.y=0;m.rotation.x=0;return m}
  var c0=cadre(x0,1.6),e0=K.etiq('',x0,3.5,.6,4.6,.5);
  var c1=cadre(x1,1.6),peau1=add(new T.Mesh(new T.CircleGeometry(.98,32),new T.MeshStandardMaterial({color:0xe8d8b8,side:T.DoubleSide}))),e1=K.etiq('',x1,3.5,.6,4.6,.5);peau1.position.set(x1,1.6,0);
  var c2=cadre(x2,1.6),peau2=add(new T.Mesh(new T.CircleGeometry(.98,32),new T.MeshStandardMaterial({color:0xe8d8b8,side:T.DoubleSide}))),fl=K.feu(x2+1.5,0,.8),e2=K.etiq('',x2,3.5,.6,4.6,.5);peau2.position.set(x2,1.6,0);
  var c3=cadre(x3,1.6),peau3=add(new T.Mesh(new T.CircleGeometry(.98,32),new T.MeshStandardMaterial({color:0xe8d8b8,side:T.DoubleSide}))),e3=K.etiq('',x3,3.5,.6,4.6,.5);peau3.position.set(x3,1.6,0);var st={r:0};
  K.ticks.push({tick:function(t){peau3.position.z=Math.sin(t*(3+st.r*6))*.03*st.r}});
  var s3=table(3),s4=table(4);
  var tg3=[0,1,2,3,4,5].map(function(i){return add(new T.Mesh(new T.TorusGeometry(.5,.05,10,28),new T.MeshStandardMaterial({color:0x666a6e,metalness:.4,roughness:.5})))});tg3.forEach(function(m,i){m.position.set(s3-2+i*.8,.9+(i%2)*.15,0)});var e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var tp4=add(L3.boite(2.0,1.6,1.4,M(0xc8a878),s4+.8,1.0,-.2)),tr4=add(new T.Mesh(new T.TorusGeometry(.6,.05,10,28),new T.MeshStandardMaterial({color:0x666a6e,metalness:.4,roughness:.5})));tr4.position.set(s4-1.4,.9,.5);var e5=K.etiq('',s4,3.0,.6,4.6,.5);
  return{maj:function(v){
    tg3.forEach(function(m,i){m.visible=i<Math.max(1,v.Nb*.6)});e4.set(v.Nb+(v.Nb>1?' tambours':' tambour')+' · ensemble '+v.Sm+' %');e5.set('près du temple '+v.Ex+' % · respect '+v.Rs+' %');
    var d=c(((v.Di)-30)/30)*.5+.7;c0.scale.set(d,d,1);K.rgb(c0.material,K.mix([90,90,100],[150,150,160],c(v.So/100)));e0.set(v.Di+' cm · rebord '+v.Re+' %');
    c1.scale.set(d,d,1);peau1.scale.set(d,d,1);K.rgb(peau1.material,K.mix([200,180,150],[240,228,205],c(v.Pe/100)));e1.set('peau '+v.Pe+' % · colle '+v.Co+' %');
    c2.scale.set(d,d,1);peau2.scale.set(d,d,1);fl.f&&(fl.f.scale?fl.f.scale.setScalar(.3+c(v.Ch/100)*.9):0);e2.set('chauffe '+v.Ch+' % · centre '+v.Ce+' %');
    c3.scale.set(d,d,1);peau3.scale.set(d,d,1);st.r=c(v.Ry/100);e3.set('Malbar monté · rythme '+v.Ry+' %')}}}});
