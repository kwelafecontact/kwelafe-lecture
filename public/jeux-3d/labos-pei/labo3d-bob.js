/* Labo du bob · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('bob',{mur:0xf4ead2,bande:0x9a7a30,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(3),x4=table(4),x5=table(5);
  var ca=add(new T.Mesh(new T.SphereGeometry(.9,20,16),new T.MeshStandardMaterial({color:0xc8a050,roughness:.8}))),e0=K.etiq('',x0,3.0,.6,4.6,.5);ca.position.set(x0,1.2,0);
  function arc(x){var g=new T.Group();g.position.set(x,1.6,0);K.sc.add(g);var b=L3.boite(.12,2.6,.12,M(0xd8c060),0,0,0);g.add(b);var co=L3.boite(.02,2.6,.02,M(0x6a8a3a),.35,0,0);g.add(co);g.userData.b=b;g.userData.co=co;return g}
  var a1=arc(x1),ka=K.morceaux({x:x1+.9,z:0,y:.4,rx:.3,rz:.3,n:30,geo:'sphere',s:.07,col:0x6a2a1a,seed:3,pile:true,eps:.02}),e1=K.etiq('',x1,3.0,.6,4.6,.5);
  var a2=arc(x2),cal=add(new T.Mesh(new T.SphereGeometry(.6,16,12),new T.MeshStandardMaterial({color:0xc8a050,roughness:.8}))),tik=add(L3.boite(.05,.8,.05,M(0x8a6a3a),x2+.9,2.1,0)),e2=K.etiq('',x2,3.0,.6,4.6,.5);cal.position.set(x2,.9,0);var st={f:0,r:0};
  var a3=arc(x5),e3=K.etiq('',x5,3.0,.6,4.6,.5),cal3=add(new T.Mesh(new T.SphereGeometry(.6,16,12),new T.MeshStandardMaterial({color:0xc8a050,roughness:.8})));cal3.position.set(x5,.9,0);
  /* 4 en groupe : roulèr, kayamb et bob qui pulsent */
  var rl=add(L3.cyl(.5,.5,1.3,M(0x7a4a22,{r:.8}),x3-1.2,.95,0,20));rl.rotation.z=Math.PI/2;rl.position.y=.8;
  var ky=add(L3.boite(1.3,.22,.9,M(0xb88a4a,{r:.8}),x3+1.2,.6,0)),grn=K.morceaux({x:x3+1.2,z:0,y:.76,rx:.5,rz:.3,n:24,geo:'sphere',s:.05,col:0x6a2a1a,seed:4,pile:true,eps:.01});
  var bg=add(new T.Mesh(new T.SphereGeometry(.45,16,12),new T.MeshStandardMaterial({color:0xc8a050,roughness:.8})));bg.position.set(x3,.75,0);var bgArc=arc(x3);bgArc.position.y=1.5;
  var e4=K.etiq('',x3,3.0,.6,4.6,.5),en={e:0,d:0};
  /* 5 transmettre : deux tabourets, pile d'heures */
  add(L3.cyl(.35,.3,.6,M(0x8a6a3a,{r:.9}),x4-.9,.6,0,16));add(L3.cyl(.35,.3,.6,M(0x8a6a3a,{r:.9}),x4+.9,.6,0,16));
  var hrs=K.morceaux({x:x4,z:0,y:.35,rx:.3,rz:.3,n:10,geo:'disc',s:.22,col:0xd8b868,seed:5,pile:true,eps:.03}),e5=K.etiq('',x4,3.0,.6,4.6,.5);
  K.ticks.push({tick:function(t){var pu=1+Math.sin(t*(3+en.d*3))*.05*en.e;rl.scale.set(1,pu,pu);ky.scale.y=pu;bg.scale.setScalar(pu);tik.rotation.z=Math.sin(t*(3+st.r*6))*.4*st.f;a3.rotation.z=Math.sin(t*5)*.02*st.r}});
  return{maj:function(v){
    en.e=c(v.Ec/100);en.d=c(v.Dy/100);e4.set('écoute '+v.Ec+' % · tempo '+v.Tm+' %');hrs.set(Math.round(c(v.Hp/10)*10),null,1);e5.set(v.Hp+(v.Hp>1?' heures':' heure')+' par semaine');
    ca.scale.setScalar(.6+c((v.Ta-15)/25)*.6);K.rgb(ca.material,K.mix([180,150,80],[225,190,110],c(v.Se/14)));ca.material.opacity=1;e0.set('calebasse '+v.Ta+' cm · séchée '+v.Se+' j');
    a1.rotation.z=(1-v.Te/100)*.35;a1.userData.co.scale.y=.6+v.Te/200;ka.set(Math.round(c(v.Gr/100)*30),null,1);e1.set('corde '+v.Te+' % · kaskavel '+v.Gr+' %');
    st.f=c(v.Fo/100);st.r=c(v.Ry/100);cal.position.y=.9+c(v.Ap/100)*.1;e2.set('frappe '+v.Fo+' % · appui '+v.Ap+' %');e3.set('Bob monté · rythme '+v.Ry+' %')}}}});
