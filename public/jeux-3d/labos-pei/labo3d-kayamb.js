/* Labo du kayamb · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('kayamb',{mur:0xf3ead6,bande:0xa88848,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var tg=K.morceaux({x:x0,z:0,y:.4,rx:1.6,rz:.9,n:60,geo:'stick',s:.5,col:0xd8c06a,seed:2,plat:true,eps:.02}),e0=K.etiq('',x0,3.0,.6,4.6,.5);
  var cad=new T.Group();cad.position.set(x1,.9,0);K.sc.add(cad);cad.add(L3.boite(2.6,.12,.12,M(0x9a7a42),0,.9,0));cad.add(L3.boite(2.6,.12,.12,M(0x9a7a42),0,-.9,0));cad.add(L3.boite(.12,1.9,.12,M(0x9a7a42),-1.3,0,0));cad.add(L3.boite(.12,1.9,.12,M(0x9a7a42),1.3,0,0));var lien=L3.boite(2.6,.08,.14,M(0xc8b070),0,0,.08);cad.add(lien);
  var e1=K.etiq('',x1,3.2,.6,4.6,.5);
  var ky=new T.Group();ky.position.set(x2,1.4,0);K.sc.add(ky);ky.add(L3.boite(2.4,1.6,.4,M(0xd8c06a),0,0,0));var gr=K.morceaux({x:x2,z:0,y:.45,rx:.8,rz:.3,n:80,geo:'sphere',s:.06,col:0x6a2a1a,seed:5,pile:true,eps:.02}),e2=K.etiq('',x2,3.3,.6,4.6,.5);
  var fin=add(L3.boite(2.4,1.6,.4,M(0xd8c06a),x3,1.5,0)),e3=K.etiq('',x3,3.3,.6,4.6,.5);
  K.ticks.push({tick:function(t){ky.rotation.z=Math.sin(t*(2+state.j*6))*.12*state.j;fin.rotation.z=Math.sin(t*3)*.08*state.s}});
  var state={j:0,s:0};
  var s3=table(3),s4=table(4);
  var in3=[0,1,2,3,4,5].map(function(i){return add(L3.cyl(.22,.22,.9+(i%3)*.25,M(0x8a6a3a),s3-2+i*.8,.7,0,12))});var e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var mk4=K.morceaux({x:s4,z:0,y:.5,rx:1.4,rz:.6,n:10,geo:'stick',s:.45,col:0xd8c06a,seed:97,plat:true,eps:.02}),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  return{maj:function(v){
    in3.forEach(function(m,i){m.visible=i<v.Nb});e4.set(v.Nb+(v.Nb>1?' instruments':' instrument')+' · dialogue '+v.Dl+' %');mk4.set(Math.round(c((v.At+v.Ig)/200)*10)+2,null,1);e5.set('ateliers '+v.At+' % · générations '+v.Ig+' %');
    tg.set(Math.round(c((v.Hm-10)/50)*60),K.mix([180,160,100],[230,200,120],c(v.Se/14)),.6+.4*c(v.Tr/100));e0.set(v.Hm+' tiges · séchées '+v.Se+(v.Se>1?' j':' j'));
    cad.rotation.z=(1-v.Ca/100)*.35;lien.scale.y=.4+v.Li/100;cad.scale.y=.6+v.Lo/100;e1.set('cadre à '+v.Ca+' % · liens à '+v.Li+' %');
    gr.set(Math.round(c(v.Gr/100)*80),null,1);state.j=c(v.Jx/100);e2.set('graines '+v.Gr+' % · secousse '+v.Jx+' %');state.s=c(v.Sy/100);e3.set('Kayamb fini · rythme '+v.Sy+' %')}}}});
