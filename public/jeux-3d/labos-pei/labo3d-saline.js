/* Labo du sel à la main · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('saline',{mur:0xe8f0ee,bande:0x4a8a8a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  function bassin(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x8a7a62,{r:.9}),x,.15,0));var fond=add(L3.boite(4.0,.06,2.4,M(0x6a5a46,{r:.9}),x,.32,0));var eau=add(L3.boite(4.0,.06,2.4,new T.MeshStandardMaterial({color:0x6aa8b8,roughness:.1,transparent:true,opacity:.8}),x,.4,0));return{x:x,fond:fond,eau:eau}}
  var b0=bassin(0),vase=K.morceaux({x:b0.x,z:0,y:.38,rx:1.6,rz:1.0,n:40,geo:'disc',s:.15,col:0x4a3a2a,seed:3,plat:true,eps:.02}),e0=K.etiq('',b0.x,3.0,.6,4.6,.5);
  var b1=bassin(1),sel1=K.morceaux({x:b1.x,z:0,y:.4,rx:1.7,rz:1.0,n:150,geo:'cube',s:.06,col:0xffffff,seed:4,plat:true,eps:.01}),va=K.vapeur(b1.x,.6,0,{h:1.4,large:3,a:.2}),sun=add(new T.Mesh(new T.SphereGeometry(.3,16,12),new T.MeshBasicMaterial({color:0xffd24a}))),e1=K.etiq('',b1.x,3.4,.6,4.6,.5);
  var b2=bassin(2),sel2=K.morceaux({x:b2.x,z:0,y:.4,rx:1.7,rz:1.0,n:150,geo:'cube',s:.06,col:0xffffff,seed:5,plat:true,eps:.01}),rat=new T.Group();rat.position.set(b2.x,1.6,.2);K.sc.add(rat);rat.add(L3.cyl(.05,.05,2.4,M(0x8a6a3a),0,.4,0,8));rat.add(L3.boite(.9,.08,.3,M(0x8a6a3a),0,-.8,0));
  var fl=K.morceaux({x:b2.x,z:-.5,y:.43,rx:1.4,rz:.4,n:40,geo:'disc',s:.07,col:0xffffff,seed:6,plat:true,eps:.01}),e2=K.etiq('',b2.x,3.4,.6,4.6,.5);
  var tas=K.morceaux({x:K.sx(5)-.8,z:0,y:.1,rx:1.3,rz:.8,n:120,geo:'sphere',s:.2,col:0xf4f6f6,seed:7,pile:true,eps:.04}),sac=K.bocal(K.sx(5)+2.0,0,.4,.8),sac2=K.bocal(K.sx(5)+2.8,0,.3,.6),e3=K.etiq('',K.sx(5),3.0,.6,4.6,.5);
  K.ticks.push({tick:function(t){rat.position.x=b2.x+Math.sin(t*1.3)*1.2;rat.rotation.z=.25}});
  var z3=K.sx(3),z4=K.sx(4);K.planche(z3,0,3.8,2.2);K.planche(z4,0,3.8,2.2);
  var zg=K.morceaux({x:z3,z:0,y:.4,rx:1.1,rz:.6,n:20,geo:'sphere',s:.12,col:0xf4f4f0,seed:221,pile:.3}),ze4=K.etiq('',z3,3.0,.6,4.2,.5);
  var zh=K.morceaux({x:z4,z:0,y:.4,rx:1.1,rz:.6,n:16,geo:'cube',s:.14,col:0xe8e8e0,seed:222,plat:true,eps:.02}),ze5=K.etiq('',z4,3.0,.6,4.2,.5);
  // Pierre de lave sur les murets et râteau à dents.
  [b0,b1,b2].forEach(function(b){var rockMat=M(0x454947,{r:1});for(var j=0;j<10;j++){[-1,1].forEach(function(side){var stone=L3.boite(.36,.14,.23,rockMat,b.x-1.6+j*.36,.43,side*1.17);stone.rotation.y=Math.sin(j)*.04;K.sc.add(stone)})}});
  for(var j=0;j<9;j++)rat.add(L3.boite(.035,.18,.035,M(0x67533d,{r:.9}),-.4+j*.1,-.91,0));
  K.geste(b0.fond,1,'Ni',5,'Nettoyer le fond du bassin');K.geste(b1.eau,2,'So',1,'Observer le bassin le jour suivant');K.geste(rat,3,'Pr',5,'Modifier la profondeur du râteau');
  return{maj:function(v){
    zg.set(Math.round(c((v.Zw+v.Zl)/200)*20)+4,null,1);ze4.set('temps sec '+v.Zw+' % · écumage '+v.Zl+' %');zh.set(Math.round(c((v.Zt+v.Zp)/200)*20)+4,null,1);ze5.set('entrepôt sec '+v.Zt+' % · tri '+v.Zp+' %');
    K.rgb(b0.fond.material,K.mix([106,90,70],[200,190,170],c(v.Ni/100)));b0.eau.scale.y=.5+v.Ha*.5;b0.eau.position.y=.35+v.Ha*.015;vase.set(Math.round((1-v.Ni/100)*40),null,1);e0.set('fond propre à '+v.Ni+' % · '+v.Ha+' cm d’eau');
    var ev=c(Math.min(1,v.So/8)*(.4+.6*c(v.Ve/70)));sel1.set(Math.round(ev*150),null,1);b1.eau.material.opacity=.8-ev*.5;va.on=c(ev*.9);sun.position.set(b1.x-1.5+c(v.So/15)*3,2.6,-1.2);e1.set(v.So+(v.So>1?' jours':' jour')+' de soleil · vent '+v.Ve+' %');
    sel2.set(Math.round(c(v.Ep/25)*150),null,1);fl.set(Math.round(c(v.Fl/20)*40),null,1);rat.position.y=1.6-c(v.Pr/100)*.5;e2.set('récolte à '+v.Ep+' mm · râteau à '+v.Pr+' %');
    tas.set(Math.round(c(1-Math.abs(v.Ep-15)/20)*120),K.mix([200,190,160],[246,248,248],c(1-v.Pr/100)),1);sac.set(.5+c(v.Eg/20)*.4,[246,248,248]);sac2.set(.3+c(v.Fl/20)*.3,[255,255,255]);e3.set('Sel récolté à la main · égouttage '+v.Eg+' h')}}}});
