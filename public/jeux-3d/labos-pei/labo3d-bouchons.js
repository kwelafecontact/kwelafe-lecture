/* Labo des bouchons · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('bouchons',{mur:0xf8ecd0,bande:0xc83a2a,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var b0=K.bol(K.sx(0),0,1.5),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var b1=K.bol(K.sx(1),0,1.4),po=K.morceaux({x:K.sx(1),z:0,y:.35,rx:.7,rz:.7,n:50,geo:'sphere',s:.1,col:0xe8a090,seed:3,pile:.2}),lg=K.morceaux({x:K.sx(1),z:.1,y:.4,rx:.6,rz:.6,n:30,geo:'cube',s:.08,col:0x8ac860,seed:5,pile:.2}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  var pl=K.planche(K.sx(2),0,3.6,2.0),pd=K.morceaux({x:K.sx(2),z:0,y:.14,rx:.1,rz:.1,n:1,geo:'disc',s:.95,col:0xf4e8c8,seed:7,plat:true}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var m3=K.marmite(K.sx(3),0,1.2,1.0),f3=K.feu(K.sx(3),0,1.4),va=K.vapeur(K.sx(3),1.6,0,{h:1.6}),bb=K.morceaux({x:K.sx(3),z:0,y:.6,rx:.6,rz:.6,n:8,geo:'sphere',s:.2,sy:.8,col:0xf4ecd8,seed:9,eps:.05}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);m3.g.position.y=.3;bb.mesh.position.y=.3;
  var b4=K.bol(K.sx(6),0,1.5),bc=K.morceaux({x:K.sx(6),z:0,y:.3,rx:.8,rz:.8,n:9,geo:'sphere',s:.22,sy:.8,col:0xf0e4c4,seed:11,pile:.3}),e4=K.etiq('Bouchons',K.sx(6),3.2,.6,3.0,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.26,rx:1.3,rz:.7,n:22,geo:'sphere',s:.16,col:0xf0e4c4,seed:301,eps:.01}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.26,rx:1.3,rz:.7,n:14,geo:'cube',s:.16,forme:'bouchon',col:0xe8d4a0,seed:302,eps:.01}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  K.geste(b0.g,1,'Ea',5,'Ajouter un peu d’eau à la pâte');K.geste(m3.g,4,'Va',1,'Prolonger la cuisson vapeur');
  var rack=new K.T.Group();rack.position.set(K.sx(3),.65,0);K.sc.add(rack);for(var i=0;i<12;i++){var slat=K.L3.boite(1.7,.035,.035,K.M(0xc5c5b9,{m:.7,r:.55}),0,0,-.8+i*.145);slat.scale.x=Math.sqrt(Math.max(.12,1-Math.pow(slat.position.z/.9,2)));rack.add(slat)}var rim=new K.T.Mesh(new K.T.TorusGeometry(.92,.04,8,32),K.M(0x9fa29b,{m:.6}));rim.rotation.x=Math.PI/2;rack.add(rim);
  return{maj:function(v){
    q6g.set(Math.round(c((v.Yi+v.Yj)/200)*20)+4,null,1);q6e.set('légume '+v.Yi+' % · oignons '+v.Yj+' %');q6h.set(Math.round(c((v.Yk+v.Yl)/200)*20)+4,null,1);q6f.set('chauds '+v.Yk+' % · sauce '+v.Yl+' %');
    b0.set(.3+v.Ea/200*.4,[246,236,206]);e0.set('eau '+v.Ea+' ml / 250 g de farine');
    po.set(Math.round(v.Po/500*50),null,1);lg.set(Math.round(v.Lg/300*30),null,1);e1.set('porc '+v.Po+' g · légume '+v.Lg+' g');
    pd.set(1,null,1);pd.mesh.scale.y=.3+v.Ep*.4;e2.set('pâte de '+v.Ep+' mm');
    f3.f=.5;va.on=v.Va>0?.8:0;m3.set(.2,[200,220,240]);bb.set(8,K.mix([210,190,150],[246,238,215],c(v.Va/30)),1);e3.set('vapeur '+v.Va+' min');
    b4.set(.1,[250,244,230]);bc.set(9,K.mix([210,190,150],[246,238,215],c(v.Va/30)),1)}}}});
