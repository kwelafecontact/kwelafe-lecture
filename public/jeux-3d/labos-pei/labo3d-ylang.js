/* Labo de l'ylang-ylang · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('ylang',{mur:0xf6efc8,bande:0xc8a830,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  add(L3.cyl(.14,.2,1.5,M(0x6a4a2a),K.sx(0)-1.2,.75,0,10));[[0,1.7,0,.9],[.5,1.45,.2,.6],[-.5,1.5,-.2,.6]].forEach(function(p){var s=new T.Mesh(new T.SphereGeometry(p[3],18,12),new T.MeshStandardMaterial({color:0x3f8a38,roughness:.8}));s.position.set(K.sx(0)-1.2+p[0],p[1],p[2]);s.castShadow=true;K.sc.add(s)});
  var fl=K.morceaux({x:K.sx(0)-1.2,z:.2,y:1.6,rx:1.0,rz:.8,n:60,geo:'sphere',s:.08,col:0xe8d84a,seed:5,eps:.5}),bo=K.bol(K.sx(0)+1.7,.4,.8),sol=add(new T.Mesh(new T.SphereGeometry(.22,16,12),new T.MeshBasicMaterial({color:0xffd24a}))),e0=K.etiq('',K.sx(0),3.5,.6,4.4,.5);
  var ma=K.marmite(K.sx(1)-.6,0,1.2,1.5),fe=K.feu(K.sx(1)-.6,0,1.4),va=K.vapeur(K.sx(1)-.6,1.7,0,{h:1.4}),vase=K.bocal(K.sx(1)+2.6,0,.55,1.4),e1=K.etiq('',K.sx(1),3.2,.6,4.4,.5);ma.couvercle(true);
  add(L3.tube([[K.sx(1)+.5,1.8,0],[K.sx(1)+1.5,2.2,0],[K.sx(1)+2.6,1.9,0],[K.sx(1)+2.6,1.5,0]],.06,M(0xb9bfc6,{m:.8,r:.3}),30));
  var fr=[],nm=['Extra','Première','Deuxième','Troisième'],cols=[[250,240,170],[245,220,120],[230,190,80],[200,150,50]],et=[];
  for(var i=0;i<4;i++){var x=K.sx(2)-2.85+i*1.9;fr.push(K.bocal(x,0,.38,1.0));et.push(K.etiq(nm[i],x,1.6,.6,1.5,.4))}
  var e2=K.etiq('',K.sx(2),3.2,.6,4.4,.5);
  var fin=K.bocal(K.sx(5),0,.5,1.1),fl3=K.morceaux({x:K.sx(5),z:.1,y:.12,rx:1.4,rz:.8,n:16,geo:'disc',s:.12,col:0xe8d84a,seed:2,plat:true,eps:.05}),e3=K.etiq('Huile d’ylang-ylang',K.sx(5),2.6,.6,3.6,.5);fin.couvercle(true);
  function E(t,v){return 1-Math.exp(-t*(.07+.1*v.Fi/100))}
  var sx3=K.sx(3);K.planche(sx3,0,3.8,2.2);var tr3=K.morceaux({x:sx3,z:0,y:.3,rx:.8,rz:.5,n:20,geo:'disc',s:.1,col:0xe8d84a,seed:61,plat:true,eps:.02}),e4=K.etiq('',sx3,3.0,.6,4.2,.5);
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.2);var fl1=K.bol(sx4-1.2,0,.5),fl2=K.bol(sx4,0,.5),fl3=K.bol(sx4+1.2,0,.5),e5=K.etiq('',sx4,3.0,.6,4.2,.5);
  var flowerMat=M(0xe4cf51,{r:.88});for(var i=0;i<6;i++){var f=new T.Group();f.position.set(K.sx(0)+1.2+(i%3)*.35,.23+Math.floor(i/3)*.17,.65);K.sc.add(f);for(var j=0;j<6;j++){var a=j*Math.PI/3,p=L3.tube([[0,0,0],[Math.cos(a)*.12,.025,Math.sin(a)*.12],[Math.cos(a)*.23,-.04,Math.sin(a)*.23]],.035,flowerMat,12);f.add(p)}K.geste(f,1,'Mu',5,'Sélectionner davantage de fleurs mûres')}
  K.inspect(ma.g,2,'L’alambic recueille les composés odorants des fleurs.');
  return{maj:function(v){
    tr3.set(Math.round((1-Math.min(1,v.Dd/24))*20),null,1);e4.set('vent '+v.Vt+' % · '+v.Dd+' h');e5.set(v.Pf+' parfumerie · '+v.Sc+' cosmétique');
    fl.set(Math.round(18+(v.Mu-30)/70*42),K.mix([190,200,60],[240,220,60],c((v.Mu-30)/70)),1);bo.set(.35+c((v.Mu-30)/70)*.4,[232,216,74]);
    var u=c((v.He-5)/9);sol.position.set(K.sx(0)-2.4+u*4.5,1.6+Math.sin(u*3.14)*1.2,-1.4);e0.set('cueillette à '+v.He+' h · '+v.Mu+' % mûres');
    fe.f=c(v.Fi/100)*.9;va.on=c(v.Fi/100);ma.set(.55,[225,235,240]);vase.set(.2+c(E(v.Du,v)*.8),[245,225,150]);e1.set('chauffe '+v.Fi+' % · '+v.Du+' h');
    var b=[0,v.Xe,(v.Xe+v.Ds)/2,v.Ds,v.Du];for(var i=0;i<4;i++){var m=Math.max(0,E(Math.min(b[i+1],v.Du),v)-E(Math.min(b[i],v.Du),v));fr[i].set(c(m/.5)*.9,cols[i])}e2.set('Extra '+fmt(v.Xe)+' h · Troisième '+v.Ds+' h');
    var q=c(1-Math.max(0,v.Fi/100-.7)*1.2);fin.set(.75,K.mix([210,170,70],[250,238,160],q));fl3.set(14,null,1)},fmt:0}}});
function fmt(x){return String(x).replace('.',',')}
