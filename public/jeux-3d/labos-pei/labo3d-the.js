/* Labo du thé · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('the',{mur:0xe4f0d4,bande:0x4a8a3a,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var b0=K.bol(K.sx(0),0,1.5),fe=K.morceaux({x:K.sx(0),z:0,y:.4,rx:.9,rz:.9,n:40,geo:'disc',s:.22,col:0x5aaa3a,seed:3,pile:.3,plat:true}),e0=K.etiq('feuilles fraîches',K.sx(0),3.0,.6,3.6,.5);
  var sh=K.sechoir(K.sx(1),0,3.4,3),f1=K.morceaux({x:K.sx(1),z:0,y:.55,rx:1.2,rz:.3,n:30,geo:'disc',s:.2,col:0x5aaa3a,seed:5,plat:true,eps:.7}),e1=K.etiq('',K.sx(1),3.2,.6,4.2,.5);
  var m2=K.marmite(K.sx(2),0,1.2,.8),f2=K.feu(K.sx(2),0,1.4),v2=K.vapeur(K.sx(2),1.3,0,{h:1.4}),f2l=K.morceaux({x:K.sx(2),z:0,y:.5,rx:.8,rz:.8,n:30,geo:'disc',s:.2,col:0x5aaa3a,seed:7,plat:true,eps:.1}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);m2.g.position.y=.3;f2l.mesh.position.y=.3;
  var fo=K.four(K.sx(3),0),f3=K.morceaux({x:K.sx(3),z:1.3,y:.3,rx:.7,rz:.1,n:30,geo:'disc',s:.15,col:0x6a8a3a,seed:9,plat:true}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);
  var b4=K.bol(K.sx(6),0,1.5),f4=K.morceaux({x:K.sx(6),z:0,y:.35,rx:.8,rz:.8,n:40,geo:'stick',s:.1,col:0x4a5a2a,seed:11,pile:.3}),e4=K.etiq('Thé péi',K.sx(6),3.2,.6,3.0,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0x6a9a4a,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xa8c878,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  // Rameau de théier sur la table, feuilles fines et nervure centrale.
  var T=K.T,L=K.L3,M=K.M,branch=new T.Group();branch.position.set(K.sx(0)+1.6,.15,.45);K.sc.add(branch);branch.add(L.tube([[0,0,0],[.1,.2,0],[.3,.6,0]],.025,M(0x6a5132),12));
  for(var j=0;j<5;j++){var side=j%2?1:-1;var leaf=new T.Mesh(new T.SphereGeometry(1,16,8),M(0x4f823e,{r:.7}));leaf.scale.set(.24,.035,.09);leaf.position.set(.13+side*.15,.15+j*.10,.03);leaf.rotation.z=side*.4;branch.add(leaf)}
  K.inspect(branch,1,'Le théier porte des feuilles et de jeunes bourgeons.');K.geste(sh.g,2,'Hf',1,'Observer une heure de flétrissage supplémentaire');K.geste(fo.g,4,'Ts',1,'Ajuster le séchage simulé');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Zv+v.Zw)/200)*20)+4,null,1);q6e.set('altitude '+v.Zv+' % · plants '+v.Zw+' %');q6h.set(Math.round(c((v.Zx+v.Zy)/200)*20)+4,null,1);q6f.set('géranium '+v.Zx+' % · blanc '+v.Zy+' %');
    var fl=c(v.Hf/30),ch=c((v.Tf-40)/70),oxy=K.mix([90,170,58],[110,90,40],fl*.5);
    fe.set(40,null,1);f1.set(30,oxy,1);e1.set('flétrissage '+v.Hf+' h');
    f2.f=ch;v2.on=ch;f2l.set(30,K.mix(oxy,[130,140,60],c(v.Df/15)),1);e2.set('chauffe '+v.Tf+' °C · '+v.Df+' min');
    fo.chaleur=c((v.Ts-30)/70);f3.set(30,K.mix(oxy,[70,60,30],c((v.Ts-30)/70)),1);e3.set('séchage à '+v.Ts+' °C');
    f4.set(40,K.mix(oxy,[60,50,26],.6),1)}}}});
