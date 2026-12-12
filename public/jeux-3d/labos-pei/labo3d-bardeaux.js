/* Labo des bardeaux de tamarin · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('bardeaux',{mur:0xf1e6d2,bande:0x8a6a3a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  var x0=table(0),x1=table(1),x2=table(2),x3=table(5);
  var tr=add(L3.cyl(.5,.5,2,M(0x8a5a32),x0,1.3,0,16));tr.rotation.z=Math.PI/2;var e0=K.etiq('',x0,3.2,.6,4.6,.5);
  var pile=new T.Group();pile.position.set(x1,.35,0);K.sc.add(pile);var bds=[];for(var i=0;i<6;i++){var b=L3.boite(1.2,.1,.5,M(0xb88a52),0,i*.12,0);pile.add(b);bds.push(b)}var e1=K.etiq('',x1,3.2,.6,4.6,.5);
  var toit=new T.Group();toit.position.set(x2,.5,0);K.sc.add(toit);var rg=[];for(var j=0;j<3;j++){var r=L3.boite(3.2,.1,.5,M(0xa87a42),0,j*.3,-.6+j*.3);toit.add(r);rg.push(r)}var cl=K.morceaux({x:x2,z:.4,y:.45,rx:1.4,rz:.1,n:20,geo:'cube',s:.05,col:0x666a6e,seed:3,plat:true,eps:.01}),e2=K.etiq('',x2,3.2,.6,4.6,.5);
  var mai=add(L3.boite(2.4,1.2,1.4,M(0xe8dcc0),x3,.9,0)),tt=add(L3.boite(2.8,.14,1.8,M(0x9a6a3a),x3,1.7,0)),e3=K.etiq('',x3,3.2,.6,4.6,.5);
  var s3=table(3),s4=table(4);
  var b3=[0,1,2].map(function(i){return add(L3.boite(2.2,.08,.9,M(0xa07a4a),s3,.35+i*.12,-.5+i*.4))}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var t4=add(L3.cyl(.12,.16,1.2,M(0x6a4a2a),s4-.8,.9,0,10)),t5=add(L3.cyl(.1,.14,.8,M(0x6a4a2a),s4+.4,.7,0,10)),t6=add(L3.cyl(.06,.08,.4,M(0x6a4a2a),s4+1.3,.5,0,10)),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  return{maj:function(v){
    b3.forEach(function(m,i){m.rotation.z=(1-c(v.Zh/100))*.15*(i+1)});e4.set('travaillé tôt '+v.Zh+' % · débord '+v.Zd+' %');t4.visible=true;t5.visible=v.Zs>20;t6.visible=v.Zs>50;e5.set('choisis '+v.Zr+' % · plantés '+v.Zs+' %');
    var a=c((v.Ag-20)/100);tr.scale.set(1,.7+a*.6,.7+a*.6);K.rgb(tr.material,K.mix([150,110,70],[110,70,40],a));e0.set('arbre de '+v.Ag+' ans · '+(v.Or===2?'forêt gérée':'forêt naturelle'));
    for(var i=0;i<6;i++){bds[i].scale.y=v.Ep/12;bds[i].scale.x=v.Lg/30;bds[i].position.y=i*.14;K.rgb(bds[i].material,K.mix([220,190,140],[160,110,60],c(v.Sc/12)))}e1.set(v.Ep+' mm · '+v.Lg+' cm · séché '+v.Sc+' sem.');
    toit.rotation.x=-v.Pe/60*.5;for(var j=0;j<3;j++)rg[j].visible=j<Math.min(3,v.Re);cl.set(Math.round(c(v.Fx/100)*20),null,1);e2.set(v.Re+' couches · pente '+v.Pe+' °');
    tt.rotation.z=(1-v.Fx/100)*.1;e3.set('Toit de bardeaux · fixation '+v.Fx+' %')}}}});
