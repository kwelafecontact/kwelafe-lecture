/* Labo de la liqueur de goyavier · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('goyavier',{mur:0xf6e4dc,bande:0xa02848,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  add(L3.cyl(.12,.18,1.4,M(0x7a4a3a),K.sx(0)-1.4,.7,0,10));[[0,1.7,0,.85],[.5,1.45,.2,.55],[-.5,1.5,-.2,.55]].forEach(function(p){var s=new T.Mesh(new T.SphereGeometry(p[3],18,12),new T.MeshStandardMaterial({color:0x2f6a30,roughness:.7}));s.position.set(K.sx(0)-1.4+p[0],p[1],p[2]);s.castShadow=true;K.sc.add(s)});
  var fru=K.morceaux({x:K.sx(0)-1.4,z:.3,y:1.5,rx:.8,rz:.6,n:46,geo:'sphere',s:.1,col:0xc03048,seed:4,eps:.5}),bo=K.bol(K.sx(0)+1.8,.4,.8),e0=K.etiq('',K.sx(0),3.4,.6,4.6,.5);
  var bc=K.bocal(K.sx(1)-.6,0,.8,1.7),fr2=K.morceaux({x:K.sx(1)-.6,z:0,y:.9,rx:.5,rz:.5,n:40,geo:'sphere',s:.1,col:0xc03048,seed:7,plat:true,eps:.05}),sc=K.morceaux({x:K.sx(1)+2.2,z:.1,y:.12,rx:.5,rz:.4,n:24,geo:'cube',s:.08,col:0xffffff,seed:2,plat:true,eps:.02}),e1=K.etiq('',K.sx(1),3.2,.6,4.6,.5);bc.couvercle(true);
  var ma=K.marmite(K.sx(2)-.6,0,1.1,1.4),fe=K.feu(K.sx(2)-.6,0,1.3),va=K.vapeur(K.sx(2)-.6,1.7,0,{h:1.3,large:1.4}),rec=[0,1,2].map(function(i){return K.bocal(K.sx(2)+1.8+i*.65,0,.26,.8)}),e2=K.etiq('',K.sx(2),3.2,.6,4.6,.5);ma.couvercle(true);
  add(L3.tube([[K.sx(2)+.3,1.9,0],[K.sx(2)+1.3,2.2,0],[K.sx(2)+2.0,1.5,0],[K.sx(2)+2.0,.9,0]],.05,M(0xb9bfc6,{m:.8,r:.3}),30));
  var fin=K.bocal(K.sx(5),0,.55,1.2);fin.couvercle(true);var e3=K.etiq('Liqueur de goyavier',K.sx(5),2.6,.6,3.6,.5);
  var z3=K.sx(3),z4=K.sx(4);K.planche(z3,0,3.8,2.2);K.planche(z4,0,3.8,2.2);
  var zg=K.morceaux({x:z3,z:0,y:.5,rx:1.3,rz:.7,n:40,geo:'sphere',s:.12,col:0x3f7a38,seed:106,pile:.3}),ze4=K.etiq('',z3,3.0,.6,4.2,.5);
  var zb=K.bol(z4-1.2,0,.8),zf=K.morceaux({x:z4-1.2,z:0,y:.4,rx:.4,rz:.4,n:12,geo:'sphere',s:.1,col:0xc8281e,seed:107,pile:.3}),zs=K.bocal(z4+1.2,0,.5,.9),ze5=K.etiq('',z4,3.0,.6,4.2,.5);
  // Fruit rouge à calice persistant ; rappeler la maîtrise des espèces envahissantes.
  var crown=new T.Group();crown.position.set(K.sx(0)+1.45,.35,.7);K.sc.add(crown);var fruit=new T.Mesh(new T.SphereGeometry(.23,24,16),M(0xb43e45,{r:.65}));crown.add(fruit);for(var j=0;j<5;j++){var a=j*2*Math.PI/5;var sepal=L3.boite(.07,.025,.13,M(0x735846),Math.cos(a)*.075,.20,Math.sin(a)*.075);sepal.rotation.y=-a;crown.add(sepal)}
  K.inspect(crown,1,'Goyavier : fruit rouge comestible, mais plante envahissante à La Réunion. Ne disperse pas ses graines.');K.geste(zg.mesh,4,'Ar',5,'Observer la réduction du peuplement simulé');
  return{maj:function(v){
    zg.set(Math.round((1-c(v.Ar/100))*40)+2,K.mix([60,130,50],[40,100,40],c(v.Om/100)),1);ze4.set('coupe '+v.Ar+' % · ombre '+v.Om+' %');zf.set(Math.round(c(v.Fm/100)*12)+2,null,1);zs.set(.3+c(v.Sr/100)*.5,[200,50,50]);ze5.set('frais '+v.Fm+' % · sirop '+v.Sr+' %');
    var m=c((v.Mt-1)/9);fru.set(Math.round(14+m*32),K.mix([190,120,60],[190,30,60],m),1);bo.set(.15+c(v.Qt/800)*.5,[200,50,70]);e0.set('maturité '+v.Mt+' · '+v.Qt+' g/L · tri '+v.Tr+' %');
    var u=c(v.Dm/30);bc.set(.8,K.mix([240,230,200],[200,50,70],u*(.4+.6*c(v.Ac/50))));fr2.set(Math.round(c(v.Qt/500)*40),null,1);sc.set(Math.round(v.Su/400*24),null,1);e1.set(v.Ac+' ° · '+v.Dm+' jours · '+v.Su+' g/L');
    fe.f=c(v.Ch/100)*.9;va.on=c(v.Ch/100);ma.set(.5,[220,100,110]);var te=c(v.Te/12),qe=c(v.Qe/20);rec[0].set(.2+te*.4,[240,230,200]);rec[1].set(.6,K.mix([230,180,190],[210,80,100],c(1-Math.abs(v.Ch-40)/60)));rec[2].set(.2+qe*.4,[200,180,140]);e2.set('chauffe '+v.Ch+' % · têtes '+v.Te+' %');
    var q=c(1-Math.abs(v.Ch-40)/70);fin.set(.8,K.mix([190,90,110],[210,50,80],q))}}}});
