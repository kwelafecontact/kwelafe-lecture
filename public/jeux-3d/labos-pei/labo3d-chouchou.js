/* Labo de la paille de chouchou · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('chouchou',{mur:0xf4efdc,bande:0x8a8a4a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var li=K.morceaux({x:x0,z:0,y:.4,rx:1.5,rz:.9,n:40,geo:'stick',s:.7,col:0x6a8a3a,seed:2,plat:true,eps:.02}),e0=K.etiq('',x0,3.2,.6,4.6,.5);
  var bd=K.marmite?K.marmite(x1+1.2,0,.6):null;var ban=K.morceaux({x:x1-.6,z:0,y:.4,rx:1.0,rz:.7,n:30,geo:'stick',s:.5,col:0xf0ecd8,seed:4,plat:true,eps:.02}),va=K.vapeur(x1+1.2,.9,0,{h:1.2,large:1.5,a:.2}),e1=K.etiq('',x1,3.2,.6,4.6,.5);
  var tr=K.morceaux({x:x2,z:0,y:.4,rx:1.4,rz:.3,n:30,geo:'disc',s:.12,col:0xf0ecd8,seed:6,plat:true,eps:.02}),e2=K.etiq('',x2,3.2,.6,4.6,.5);
  var ch=add(new T.Mesh(new T.CylinderGeometry(.7,1.1,.5,24,1,true),new T.MeshStandardMaterial({color:0xefe6c0,side:T.DoubleSide,roughness:.9}))),e3=K.etiq('',x3,3.2,.6,4.6,.5);ch.position.set(x3,.9,0);
  var s3=table(3),s4=table(4);
  var pn3=add(new T.Mesh(new T.CylinderGeometry(.8,.65,.7,20,1,true),new T.MeshStandardMaterial({color:0xeae6c8,roughness:.9,side:T.DoubleSide}))),e4=K.etiq('',s3,3.0,.6,4.6,.5);pn3.position.set(s3,.65,0);
  var ch4=K.bol(s4-1.2,0,.8),fc4=K.morceaux({x:s4-1.2,z:0,y:.5,rx:.4,rz:.4,n:6,geo:'sphere',s:.2,col:0x9cc27a,seed:98,pile:.3}),ts4=K.morceaux({x:s4+1.2,z:0,y:.4,rx:.8,rz:.5,n:16,geo:'stick',s:.5,col:0xd8c9a0,seed:99,plat:true,eps:.02}),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  var weave=K.group(0,0,0);K.sc.remove(weave);ch.add(weave);
  for(var j=0;j<15;j++)K.torus(weave,.72+(j/14)*.37,.012,0,-.22+j*.032,0,0xc7b68a,true);
  for(var j=0;j<32;j++){var a=j*Math.PI/16;K.fil(weave,[[Math.cos(a)*1.1,-.25,Math.sin(a)*1.1],[Math.cos(a+.035)*.72,.25,Math.sin(a+.035)*.72]],.009,0xd8c9a1)}
  var crown=L3.tour([[0,.52],[.5,.52],[.64,.42],[.7,.03],[.73,-.03],[.69,-.03],[.61,.39],[.5,.48],[0,.48]],M(0xe0d4ac,{r:.95}),40);ch.add(crown);
  K.inspect(ch,6,'Chapeau de paille de chouchou : fibres fines tressées et assemblées.');K.geste(li.mesh,1,'Qu',1,'Observer un faisceau de lianes supplémentaire');K.geste(ban.mesh,2,'Co',5,'Modifier la préparation des lanières');
  return{maj:function(v){
    pn3.scale.set(.6+c(v.Ob/100)*.8,.6+c(v.Fn/100)*.8,.6+c(v.Ob/100)*.8);e4.set('finesse '+v.Fn+' % · assemblage '+v.Cs+' %');fc4.set(Math.round(c(v.Ut/100)*6)+1,null,1);ts4.set(Math.round(c(v.Sc/100)*16)+2,null,1);e5.set('cuisiné '+v.Ut+' % · tiges '+v.Sc+' %');
    li.set(Math.round(c(v.Qu/30)*40),K.mix([100,120,60],[90,150,60],c(v.Be/100)),1);e0.set(v.Qu+' lianes · '+v.Lp+' % laissé sur pied');
    ban.set(Math.round(c(v.Co/100)*30),K.mix([140,150,90],[245,240,225],c(v.Ec/100)),1);va.on=c(v.Ec/100);e1.set('coupe '+v.Co+' % · échaudage '+v.Ec+' %');
    tr.set(Math.round(c(v.Rg/100)*30),null,1);e2.set('tension '+v.Te+' % · '+v.Pa+(v.Pa>1?' h':' h'));
    ch.scale.set(.6+v.Te/200,.5+v.Pa/10,.6+v.Te/200);e3.set('Chapeau tressé · régularité '+v.Rg+' %')}}}});
