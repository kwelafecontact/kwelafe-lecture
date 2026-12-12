/* Labo du roulèr · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('rouler',{mur:0xf1e6d2,bande:0x8a5a2a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var fut=add(L3.cyl(.8,.8,2,M(0x8a5a32),x0,1.4,0,24)),r1=add(L3.cyl(.83,.83,.08,M(0x666a6e),x0,.7,0,24)),r2=add(L3.cyl(.83,.83,.08,M(0x666a6e),x0,2.1,0,24)),e0=K.etiq('',x0,3.5,.6,4.6,.5);
  var f1=add(L3.cyl(.8,.8,2,M(0x8a5a32),x1,1.4,0,24)),pe=add(L3.cyl(.82,.82,.06,M(0xe8d8b8),x1,2.43,0,24)),cl=K.morceaux({x:x1,z:0,y:2.4,rx:.85,rz:.85,n:24,geo:'sphere',s:.05,col:0x555555,seed:3,eps:.02}),e1=K.etiq('',x1,3.5,.6,4.6,.5);
  var f2=add(L3.cyl(.8,.8,2,M(0x8a5a32),x2,1.4,0,24)),pe2=add(L3.cyl(.82,.82,.06,M(0xe8d8b8),x2,2.43,0,24)),main=add(L3.boite(.5,.2,.3,M(0xc89870),x2,3.0,0)),e2=K.etiq('',x2,3.7,.6,4.6,.5);
  var f3=add(L3.cyl(.8,.8,2,M(0x8a5a32),x3,1.4,0,24)),pe3=add(L3.cyl(.82,.82,.06,M(0xe8d8b8),x3,2.43,0,24)),e3=K.etiq('',x3,3.5,.6,4.6,.5);var st={f:0,r:0};
  K.ticks.push({tick:function(t){main.position.y=3.0-Math.abs(Math.sin(t*(2+st.r*5)))*.5*st.f;pe3.position.y=2.43+Math.sin(t*(3+st.r*5))*.02*st.f}});
  var s3=table(3),s4=table(4);
  var fu3=add(L3.cyl(.7,.7,1.2,M(0x8a6a3a),s3,.9,0,20)),ma3=add(new T.Mesh(new T.SphereGeometry(.2,12,10),new T.MeshStandardMaterial({color:0xe0b090,roughness:.8}))),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var in4=[0,1,2].map(function(i){return add(L3.cyl(.2,.2,.8+i*.25,M(0x8a6a3a),s4-1.4+i*1.4,.7,0,12))}),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  return{maj:function(v){
    ma3.position.set(s3-.5+c(v.Mn/100)*1.0,1.6,.3);fu3.rotation.z=(1-c(v.Ac/100))*.35;e4.set('à cheval '+v.Ac+' % · mains '+v.Mn+' %');in4.forEach(function(m,i){m.visible=i<1+Math.round((v.Kb+v.Pk)/100)});e5.set('kayamb '+v.Kb+' % · pikèr '+v.Pk+' %');
    fut.scale.set(1,.5+v.Ha/140,1);fut.position.y=.3+fut.scale.y;K.rgb(fut.material,K.mix([150,110,70],[130,85,50],c(v.Fu/100)));r1.visible=r2.visible=v.Ce>15;r1.position.y=.55+fut.scale.y*.4;r2.position.y=.05+fut.scale.y*1.8;e0.set('fût '+v.Fu+' % · cercles '+v.Ce+' %');
    pe.scale.set(1,1,1);K.rgb(pe.material,K.mix([190,170,130],[240,228,200],c(v.Tn/100)));cl.set(Math.round(c(v.Cl/100)*24),null,1);e1.set('tension '+v.Tn+' % · clous '+v.Cl+' %');
    st.f=c(v.Fr/100);st.r=c(v.Ry/100);e2.set('frappe '+v.Fr+' % · centre '+v.Ce2+' %');e3.set('Roulèr monté · rythme '+v.Ry+' %')}}}});
