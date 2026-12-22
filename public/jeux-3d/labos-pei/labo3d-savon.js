/* Labo du savon · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('savon',{mur:0xeaf0f4,bande:0x4a8ab8,n:7,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  var gl=K.bocal(K.sx(0)-1.3,0,.6,1.3),gb=K.bol(K.sx(0)+1.3,0,.9),e0=K.etiq('gants et lunettes d’abord',K.sx(0),3.0,.6,4.6,.5);gl.set(.5,[220,230,240]);
  var b1=K.bol(K.sx(1),0,1.4),h1=K.bocal(K.sx(1)+2.3,0,.5,1.3),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);h1.set(.7,[232,210,120]);
  var b2=K.bol(K.sx(2),0,1.5),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var sh=K.sechoir(K.sx(3),0,3.4,3),pb=K.morceaux({x:K.sx(3),z:0,y:.55,rx:1.2,rz:.3,n:4,geo:'cube',s:.3,sx:1.5,sy:.5,sz:1.0,col:0xf0e8d0,seed:5,plat:true,eps:.7}),e3=K.etiq('',K.sx(3),3.2,.6,4.2,.5);
  var p4=K.planche(K.sx(6),0,3.4,2.0),sv=K.morceaux({x:K.sx(6),z:0,y:.14,rx:.1,rz:.1,n:1,geo:'cube',s:1,sx:1.6,sy:.35,sz:1.0,col:0xf0e8d0,seed:7,plat:true,r:.5}),e4=K.etiq('Savon péi',K.sx(6),3.2,.6,3.0,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xe8d8b0,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xf0e8c8,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  var safe=K.group(K.sx(0),.18,1.02);
  for(var side of [-1,1]){var lens=new T.Mesh(new T.TorusGeometry(.26,.047,8,28),M(0x476267));lens.position.set(side*.29,.12,0);lens.scale.set(1,.72,1);safe.add(lens);var pane=K.ell(safe,side*.29,.12,.005,.23,.16,.026,0xabc8cd);pane.material.transparent=true;pane.material.opacity=.4}
  safe.add(L3.boite(.1,.055,.05,M(0x476267),0,.12,0));K.fil(safe,[[-.55,.12,0],[-.65,.12,-.4]],.022,0x476267);K.fil(safe,[[.55,.12,0],[.65,.12,-.4]],.022,0x476267);
  var gloves=K.group(K.sx(0)+1.5,.1,1.15);for(var j=0;j<2;j++){K.ell(gloves,j*.48,0,0,.23,.065,.35,0x638d9a);for(var k=0;k<4;k++)K.ell(gloves,j*.48-.16+k*.10,.01,-.33,.047,.045,.19,0x638d9a);K.ell(gloves,j*.48-.24,.01,.03,.095,.045,.17,0x638d9a)}
  var mixer=K.group(K.sx(2)+1.1,.2,0);mixer.add(L3.cyl(.095,.12,.8,M(0x627d80),0,.95,0,22));mixer.add(L3.cyl(.047,.047,.70,M(0xc0c4c4,{m:.75}),0,.28,0,16));mixer.add(L3.cyl(.18,.20,.09,M(0xaeb4b6,{m:.75}),0,-.05,0,24));mixer.rotation.z=-.42;
  var bar=K.group(K.sx(6),.10,.10),shape=new T.Shape();shape.moveTo(-1,-.48);shape.lineTo(1,-.48);shape.lineTo(1,.48);shape.lineTo(-1,.48);shape.closePath();
  var geo=new T.ExtrudeGeometry(shape,{depth:.30,bevelEnabled:true,bevelThickness:.10,bevelSize:.10,bevelSegments:4,steps:1});geo.rotateX(-Math.PI/2);geo.center();var soap=new T.Mesh(geo,M(0xf1e6cd));soap.position.y=.35;bar.add(soap);sv.mesh.visible=false;
  for(var j=0;j<3;j++){var wave=K.fil(bar,[[-.65,.57,-.22+j*.19],[-.25,.58,-.26+j*.19],[.24,.58,-.16+j*.19],[.65,.57,-.21+j*.19]],.014,0xd8c9a8)}
  K.inspect(safe,1,'Lunettes de protection équipées dans la simulation.');safe.userData.kwGesture.button='bLun';K.inspect(gloves,1,'Gants de protection équipés dans la simulation.');gloves.userData.kwGesture.button='bGant';K.inspect(mixer,3,'Mixeur plongeant présenté comme matériel de savonnerie.');K.geste(sh.g,4,'Ce',1,'Observer une semaine supplémentaire de cure simulée');K.inspect(bar,7,'Savon moulé : bords arrondis et relief de surface.');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Zn+v.Zo)/200)*20)+4,null,1);q6e.set('soude '+v.Zn+' % · huile '+v.Zo+' %');q6h.set(Math.round(c((v.Zp+v.Zq)/200)*20)+4,null,1);q6f.set('48 h '+v.Zp+' % · cure '+v.Zq+' %');
    var ce=c(v.Ce/8),cr=K.mix([236,222,170],[246,240,224],ce);
    b1.set(.45,[240,226,180]);e1.set('surgras '+v.Su+' % · eau '+v.Ea+' %');
    b2.set(.5,K.mix([240,226,180],[232,214,150],c(v.Ea/40)));e2.set('mélange');
    pb.set(4,cr,1);e3.set('cure '+v.Ce+' semaines');sv.set(1,cr,1);K.rgb(soap.material,cr)}}}});
