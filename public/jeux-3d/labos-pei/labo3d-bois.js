/* Labo du bois · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('bois',{mur:0xeadcc0,bande:0x7a5230,n:6,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x},T=K.T;
  var bu=new T.Mesh(new T.CylinderGeometry(.55,.62,2.6,24),new T.MeshStandardMaterial({color:0x7a5030,roughness:.9}));bu.rotation.z=Math.PI/2;bu.position.set(K.sx(0),.7,0);bu.castShadow=true;K.sc.add(bu);
  var bu2=new T.Mesh(new T.CircleGeometry(.52,24),new T.MeshStandardMaterial({color:0xc8964e,roughness:.8}));bu2.position.set(K.sx(0)+1.31,.7,0);bu2.rotation.y=Math.PI/2;K.sc.add(bu2);var e0=K.etiq('choisis une essence',K.sx(0),3.0,.6,4.2,.5);
  var pl=K.planche(K.sx(1),0,4.2,2.0),pa=K.morceaux({x:K.sx(1),z:0,y:.15,rx:1.5,rz:.7,n:6,geo:'cube',s:.3,sx:3.2,sy:.5,sz:1.1,col:0xc8964e,seed:2,plat:true,eps:.45}),e1=K.etiq('plateaux débités',K.sx(1),3.0,.6,4.0,.5);
  var sh=K.sechoir(K.sx(2)-1,0,3.0,3),fo=K.four(K.sx(2)+2.2,0),pb=K.morceaux({x:K.sx(2)-1,z:0,y:.55,rx:1.1,rz:.3,n:3,geo:'cube',s:.3,sx:3.2,sy:.3,sz:1.0,col:0xc8964e,seed:4,plat:true,eps:.7}),e2=K.etiq('',K.sx(2),3.2,.6,4.2,.5),va=K.vapeur(K.sx(2)-1,1.4,0,{h:1.2,n:20});
  var p3=K.planche(K.sx(5),0,4.2,2.0),pf=K.morceaux({x:K.sx(5),z:0,y:.15,rx:1.5,rz:.7,n:6,geo:'cube',s:.3,sx:3.2,sy:.5,sz:1.1,col:0xb88440,seed:6,plat:true,eps:.45}),e3=K.etiq('Bilan du séchage',K.sx(5),3.0,.6,4.2,.5);
  var q6a=K.sx(3),q6b=K.sx(4);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xc8964e,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xb88440,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  var ends=K.group(K.sx(0)+1.32,.7,0);for(var i=1;i<7;i++){var r=K.torus(ends,i*.073,.009,0,0,0,0x815b36,false);r.rotation.y=Math.PI/2}
  var bark=K.group(K.sx(0),.7,0);for(var i=0;i<22;i++){var a=i*Math.PI/11;K.fil(bark,[[-1.28,Math.cos(a)*.56,Math.sin(a)*.56],[0,Math.cos(a+.04)*.59,Math.sin(a+.04)*.59],[1.28,Math.cos(a)*.56,Math.sin(a)*.56]],.018,0x503b28)}
  K.inspect(ends,1,'Coupe du tronc : cernes et bois de cœur.');K.geste(fo.g,3,'Ch',5,'Modifier la température du séchoir');
  var stack=K.group(K.sx(5),.03,-.8);for(var i=0;i<4;i++){stack.add(K.L3.boite(2.8,.12,.65,K.M(0xae8050),0,.10+i*.22,0));for(var x of [-1,1])stack.add(K.L3.boite(.10,.10,.9,K.M(0x6a4b30),x,.22+i*.22,0))}K.inspect(stack,6,'Les tasseaux espacés laissent circuler l’air autour des planches.');
  return{maj:function(v,k,t){
    q6g.set(Math.round(c((v.Ye+v.Yf)/200)*20)+4,null,1);q6e.set('arbres '+v.Ye+' % · plants '+v.Yf+' %');q6h.set(Math.round(c((v.Yg+v.Yh)/200)*20)+4,null,1);q6f.set('recouvr. '+v.Yg+' % · bois sec '+v.Yh+' %');
    var sec=c(v.Jo/60);pb.set(3,K.mix([220,170,90],[170,120,60],sec),1);fo.chaleur=c((v.Ch-20)/50);va.on=c(1-sec)*.7*c(v.Ch/40);e2.set('chaleur '+v.Ch+' °C · '+v.Jo+' jours');
    pa.set(6,null,1);pf.set(6,K.mix([200,150,80],[160,110,55],sec),1)}}}});
