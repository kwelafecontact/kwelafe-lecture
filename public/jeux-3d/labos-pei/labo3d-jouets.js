/* Labo des jouets lontan · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('jouets',{mur:0xf4e6c8,bande:0x8a5a2a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  function toupie(x,y,z,k){var g=new T.Group();g.position.set(x,y,z);K.sc.add(g);g.add(L3.cyl(.0,.35,.8,M(0xc03030,{r:.5}),0,.4,0,20));g.add(L3.cyl(.38,.38,.18,M(0xe8c030,{r:.5}),0,.88,0,20));g.add(L3.cyl(.05,.05,.35,M(0x8a5a2a),0,1.15,0,10));g.scale.set(k,k,k);return g}
  function koch(x,z,k){var g=new T.Group();g.position.set(x,0,z);K.sc.add(g);[-.5,.5].forEach(function(s){g.add(L3.cyl(.38,.38,.8,M(0xc8c8c0,{m:.7,r:.35}),s,.4,0,24))});g.add(L3.tube([[-.5,.8,0],[-.3,1.6,0],[0,2.4,0],[.3,1.6,0],[.5,.8,0]],.02,M(0x2a2a2a),24));g.scale.set(k,k,k);return g}
  function cerf(x,y,z,k){var g=new T.Group();g.position.set(x,y,z);K.sc.add(g);var l=new T.Mesh(new T.PlaneGeometry(1.3,1.8),new T.MeshStandardMaterial({color:0x2a8ac8,side:T.DoubleSide,roughness:.6}));l.rotation.z=Math.PI/4;g.add(l);g.add(L3.boite(.04,2.6,.04,M(0x8a5a2a),0,0,.03));g.add(L3.boite(1.8,.04,.04,M(0x8a5a2a),0,0,.03));for(var i=0;i<5;i++){var n=L3.boite(.28,.1,.04,M(i%2?0xe83a3a:0xe8c030),(i%2?.1:-.1),-1.45-i*.35,0);g.add(n)}g.scale.set(k,k,k);return g}
  K.planche(K.sx(0),0,4.2,2.6);var a1=toupie(K.sx(0)-1.4,.12,0,1),a2=koch(K.sx(0),.2,1),a3=cerf(K.sx(0)+1.6,1.6,0,.8),e0=K.etiq('',K.sx(0),3.4,.6,4.6,.5);
  K.planche(K.sx(1),0,4.2,2.6);var b1=toupie(K.sx(1)-.8,.12,0,1),b2=koch(K.sx(1)-.8,.2,1),b3=cerf(K.sx(1)-.8,1.6,0,.8),fi=add(L3.tube([[K.sx(1)+.3,.4,0],[K.sx(1)+1.3,.4,0]],.03,M(0xd8c8a0),12)),e1=K.etiq('',K.sx(1),3.4,.6,4.6,.5);
  K.planche(K.sx(2),0,4.2,2.6);var c1=toupie(K.sx(2),.12,0,1),c2=koch(K.sx(2),.2,1),c3=cerf(K.sx(2),1.6,0,.8),e2=K.etiq('',K.sx(2),3.4,.6,4.6,.5);
  var d1=toupie(K.sx(5),.12,0,1.2),d2=koch(K.sx(5),.2,1.1),d3=cerf(K.sx(5),1.8,0,1),e3=K.etiq('',K.sx(5),3.4,.6,4.6,.5);
  K.ticks.push({tick:function(t){d1.rotation.y=t*14;c1.rotation.y=t*(cur.Fo/6);d3.position.y=1.9+Math.sin(t*1.5)*.15;d3.rotation.z=Math.sin(t*1.7)*.06*(1-cur.St);c3.rotation.z=Math.sin(t*2)*.12*(1-cur.St)}});
  var cur={Fo:10,St:.3};
  var z3=K.sx(3),z4=K.sx(4);K.planche(z3,0,3.8,2.2);K.planche(z4,0,3.8,2.2);
  var zj=[0,1,2,3,4,5].map(function(i){return K.bol(z3-2+i*.8,.6,.28)}),ze4=K.etiq('',z3,3.0,.6,4.2,.5);
  var zc=K.morceaux({x:z4,z:0,y:.4,rx:1.0,rz:.6,n:5,geo:'cube',s:.3,col:0xc8c8c8,seed:104,plat:true,eps:.02}),ze5=K.etiq('',z4,3.0,.6,4.2,.5);
  [a1,b1,c1,d1].forEach(function(g){for(var i=0;i<3;i++)K.torus(g,.32+i*.014,.015,0,.77+i*.055,0,i%2?0xeee0bf:0x9c5430,true);g.add(L3.cyl(.015,.05,.14,M(0x757b80,{m:.85}),0,-.06,0,12));K.fil(g,[[.1,.8,0],[.38,.64,.1],[.33,.45,.12],[.2,.25,.07]],.018,0xe0cd9d)});
  [a2,b2,c2,d2].forEach(function(g){for(var x of [-.5,.5])for(var y of [.12,.7])K.torus(g,.38,.025,x,y,0,0x8b9292,true)});
  K.geste(c1,3,'Fo',5,'Lancer la toupie avec davantage de force');K.geste(c3,3,'Fo',5,'Modifier la traction du cerf-volant');K.inspect(a2,1,'Kotchiok kotchiok : deux boîtes reliées par une corde.');K.inspect(a3,1,'Cerf-volant : armature, voile et queue.');
  return{maj:function(v){
    ze4.set(v.Jr+(v.Jr>1?' joueurs':' joueur')+' · règles '+v.Rg+' %');zc.set(5,K.mix([200,150,120],[200,200,200],c(v.Bd/100)),1);ze5.set('bords lissés '+v.Bd+' % · espace '+v.Es+' %');
    cur.Fo=v.Fo;cur.St=c(v.Sy/100*v.So/100);var j=v.Jo,nm=['la toupie','le cerf-volant','le kotchiok kotchiok'][j-1],k=.6+v.Ta*.07;
    [a1,b1,c1,d1].forEach(function(g){g.visible=j===1});[a2,b2,c2,d2].forEach(function(g){g.visible=j===3});[a3,b3,c3,d3].forEach(function(g){g.visible=j===2});
    a1.scale.setScalar(k);a2.scale.setScalar(k);a3.scale.setScalar(k*.8);b1.rotation.z=(1-c(v.Sy/100))*.5;b2.rotation.z=(1-c(v.Sy/100))*.4;b3.rotation.z=(1-c(v.Sy/100))*.5;fi.scale.x=.4+v.Fi/300;
    e0.set(nm+' · taille '+v.Ta+' · matériau '+(v.Po<=3?'lourd':v.Po<=7?'moyen':'léger'));e1.set('symétrie '+v.Sy+' % · solidité '+v.So+' %');e2.set('lest '+v.Lt+' % · force '+v.Fo+' %');e3.set('Essai : '+nm)}}}});
