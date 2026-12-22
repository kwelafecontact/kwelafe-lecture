/* Labo des pickles de bibasse · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('bibasse',{mur:0xfaf0d6,bande:0xd9902a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  add(L3.cyl(.14,.2,1.3,M(0x6a4a2a),K.sx(0)-1.4,.65,0,10));[[0,1.6,0,.95],[.55,1.35,.2,.6],[-.55,1.4,-.2,.6]].forEach(function(p){var s=new T.Mesh(new T.SphereGeometry(p[3],18,12),new T.MeshStandardMaterial({color:0x3a7a30,roughness:.8}));s.position.set(K.sx(0)-1.4+p[0],p[1],p[2]);s.castShadow=true;K.sc.add(s)});
  var fru=K.morceaux({x:K.sx(0)-1.4,z:.3,y:1.4,rx:.9,rz:.6,n:34,geo:'sphere',s:.12,col:0xf0a030,seed:4,eps:.5}),bo=K.bol(K.sx(0)+1.7,.4,.8),noy=K.morceaux({x:K.sx(0)+3.0,z:.5,y:.12,rx:.4,rz:.3,n:10,geo:'sphere',s:.08,col:0x6a3a1a,seed:6,plat:true,eps:.03}),e0=K.etiq('',K.sx(0),3.2,.6,4.6,.5);
  var cu=K.cuve(K.sx(1)-.4,0,1.0,1.0),sal=K.morceaux({x:K.sx(1)-.4,z:0,y:.95,rx:.6,rz:.6,n:50,geo:'sphere',s:.04,col:0xffffff,seed:3,plat:true,eps:.01}),vin=K.bocal(K.sx(1)+2.3,0,.5,1.3),e1=K.etiq('',K.sx(1),3.0,.6,4.6,.5);
  var ep=[[0xe8c030,'cu'],[0xe8d8b8,'gi'],[0xd02a1a,'pi']].map(function(a,i){return K.morceaux({x:K.sx(2)-1.9+i*1.7,z:0,y:.12,rx:.4,rz:.4,n:20,geo:'sphere',s:.11,col:a[0],seed:i+9,plat:true,eps:.02})});
  var po=K.bocal(K.sx(2)+2.6,0,.55,1.3),e2=K.etiq('',K.sx(2),3.0,.6,4.6,.5);
  var jars=[0,1,2].map(function(i){var j=K.bocal(K.sx(5)-1.6+i*1.5,0,.5,1.1);j.couvercle(true);return j}),e3=K.etiq('Pickles de bibasse',K.sx(5),2.6,.6,3.8,.5);
  var z3=K.sx(3),z4=K.sx(4);K.planche(z3,0,3.8,2.2);K.planche(z4,0,3.8,2.2);
  var zg=K.morceaux({x:z3,z:0,y:.4,rx:1.1,rz:.6,n:24,geo:'sphere',s:.12,col:0xe0a030,seed:211,pile:.3}),ze4=K.etiq('',z3,3.0,.6,4.2,.5);
  var zh=K.morceaux({x:z4,z:0,y:.4,rx:1.1,rz:.6,n:12,geo:'cube',s:.14,col:0xd09030,seed:212,plat:true,eps:.02}),ze5=K.etiq('',z4,3.0,.6,4.2,.5);
  var sample=K.group(K.sx(0)+.65,.42,.8);
  for(var i=0;i<5;i++){var x=(i%3)*.27-.28,z=Math.floor(i/3)*.29;K.ell(sample,x,.1,z,.17,.22,.16,0xe4a244);K.ell(sample,x,-.075,z,.055,.025,.055,0x754b25)}
  var leaf=K.ell(sample,-.25,.04,-.35,.18,.025,.46,0x527340);leaf.rotation.y=.6;
  K.inspect(sample,1,'Bibasse : fruit jaune orangé, légèrement duveteux, avec de gros noyaux bruns.');K.geste(bo.g,1,'Dn',10,'Retirer davantage de noyaux');K.geste(vin.g,2,'Vi',5,'Modifier la part de vinaigre dans le modèle');K.inspect(jars[1].g,6,'Bocal de pickles de bibasse.');
  return{maj:function(v){
    zg.set(Math.round(c((v.Zq+v.Zu)/100)*20)+4,null,1);ze4.set('sucre '+v.Zu+' % · citron '+v.Zj+' %');zh.set(Math.round(c((v.Zb+v.Zf)/100)*20)+4,null,1);ze5.set('pots ébouillantés '+v.Zb+' % · fermés vite '+v.Zf+' %');
    var m=c((v.Ma-1)/9);fru.set(Math.round(14+m*20),K.mix([160,190,70],[240,150,40],m),1);bo.set(.1+c(v.Mo/10)*.35,[240,170,60]);noy.set(Math.round((1-v.Dn/100)*10),null,1);e0.set('maturité '+v.Ma+' · noyaux retirés '+v.Dn+' %');
    cu.set(.5,K.mix([230,210,170],[240,180,70],c(v.Vi/60)));cu.bulles=0;sal.set(Math.round(v.Se/8*50),null,1);vin.set(.15+c(v.Vi/60)*.7,[245,235,190]);e1.set('sel '+String(v.Se).replace('.',',')+' % · vinaigre '+v.Vi+' % · '+v.Ti+' min');
    ep[0].set(Math.round(v.Cu/5),null,1);ep[1].set(Math.round(v.Gi/5),null,1);ep[2].set(Math.round(v.Pi/5),null,1);po.set(.7,K.mix([240,230,190],[240,170,40],c(v.Cu/100)));e2.set('épices · pots à '+v.St+' %');
    jars.forEach(function(j,i){j.set(.8,K.mix([240,180,60],[220,120,30],c(v.Cu/100)))})}}}});
