/* Labo de la vanille · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('vanille',{mur:0xeee4c8,bande:0x3a2a1a,n:6,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var T=K.T,L=K.L3,sc=K.sc,green=K.M(0x356b3a,{r:.85}),leaf=K.M(0x4f8444,{r:.8,dbl:true}),bark=K.M(0x69513c,{r:1});
  var vine=new T.Group();vine.position.set(K.sx(0),0,-.7);sc.add(vine);
  var trunk=L.cyl(.16,.22,3.8,bark,-1.7,1.9,-.35,12);vine.add(trunk);
  vine.add(L.tube([[-1.85,.3,-.05],[-1.35,1,-.03],[-1.9,1.8,0],[-1.35,2.5,0],[-1.7,3.5,0]],.055,green,40));
  for(var j=0;j<9;j++){var side=j%2?1:-1,y=.55+j*.33;
    var stem=L.tube([[-1.65,y,0],[-1.65+side*.35,y+.13,.02],[-1.65+side*.75,y+.22,.04]],.025,green,12);vine.add(stem);
    var blade=new T.Mesh(new T.SphereGeometry(1,16,10),leaf);blade.scale.set(.36,.085,.13);blade.position.set(-1.65+side*.66,y+.23,.08);blade.rotation.z=side*.28;blade.rotation.y=side*.15;vine.add(blade)}
  var pods=[],maturity=[.15,.3,.45,.58,.66,.72,.8,.88,.95,1,.62,.7];
  for(var i=0;i<12;i++){var x=-.55+(i%6)*.23,y=2.65-Math.floor(i/6)*.92,grp=new T.Group();grp.position.set(x,y,.24);vine.add(grp);
    var mat=K.M(maturity[i]>.9?0xa88844:maturity[i]>=.55?0x90a24b:0x4f8437,{r:.75});
    grp.add(L.tube([[0,0,0],[.05,-.3,.04],[.08,-.65,.02],[.04,-.85,0]],.045,mat,20));
    if(maturity[i]>=.55&&maturity[i]<=.9)grp.add(L.tube([[.07,-.67,.02],[.04,-.85,0]],.046,K.M(0xd0bb55,{r:.8}),6));
    L.touche(grp,i);K.cibles.push(grp);pods.push(grp)}
  var pl=K.planche(K.sx(0),0,3.4,1.8),g0=K.morceaux({x:K.sx(0),z:0,y:.2,rx:1.0,rz:.5,n:14,geo:'stick',s:.5,col:0x7aaa3a,seed:3,pile:.2,plat:true}),e0=K.etiq('gousses vertes cueillies',K.sx(0),3.0,.6,4.2,.5);
  var m1=K.marmite(K.sx(1),0,1.2,.9),f1=K.feu(K.sx(1),0,1.4),v1=K.vapeur(K.sx(1),1.4,0,{h:1.4}),g1=K.morceaux({x:K.sx(1),z:0,y:.5,rx:.7,rz:.7,n:14,geo:'stick',s:.45,col:0x7aaa3a,seed:5,plat:true,eps:.1}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);m1.g.position.y=.3;g1.mesh.position.y=.3;
  var cu=K.cuve(K.sx(2),0,1.2,.9),g2=K.morceaux({x:K.sx(2),z:0,y:.2,rx:.8,rz:.8,n:14,geo:'stick',s:.5,col:0x8a5a2a,seed:7,plat:true,eps:.05}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var sh=K.sechoir(K.sx(3),0,3.4,3),g3=K.morceaux({x:K.sx(3),z:0,y:.55,rx:1.2,rz:.3,n:14,geo:'stick',s:.5,col:0x6a4020,seed:9,plat:true,eps:.7}),e3=K.etiq('',K.sx(3),3.2,.6,4.2,.5);
  var b4=K.bocal(K.sx(4),0,.8,1.8),g4=K.morceaux({x:K.sx(4),z:0,y:.4,rx:.35,rz:.35,n:14,geo:'stick',s:.55,col:0x2a1a10,seed:11,pile:1.0}),e4=K.etiq('',K.sx(4),3.2,.6,4.2,.5);b4.set(0);b4.couvercle(true);
  var b5=K.bol(K.sx(5),0,1.4),g5=K.morceaux({x:K.sx(5),z:0,y:.3,rx:.7,rz:.5,n:14,geo:'stick',s:.5,col:0x2a1a10,seed:13,pile:.2,plat:true}),e5=K.etiq('Vanille Bourbon',K.sx(5),3.2,.6,3.4,.5);
  return{maj:function(v){
    var br=c(v.H/72),sec=c(v.J/40);
    g0.set(0,null,1);pods.forEach(function(p,i){p.visible=!(v.picks&&v.picks[i])});
    f1.f=c((v.T-40)/50)*.8;v1.on=c((v.T-40)/50);g1.set(14,K.mix([122,170,58],[150,120,50],c(v.D/8)),1);e1.set('bain à '+v.T+' °C · '+v.D+' min');
    cu.set(0);g2.set(14,K.mix([150,100,50],[110,60,24],br),1);e2.set('étuvage '+v.H+' h');
    g3.set(14,K.mix([110,64,30],[56,34,18],sec),1);e3.set('séchage '+v.J+' jours');
    g4.set(14,[42,26,16],1);e4.set('affinage '+v.M+' mois');
    g5.set(14,[42,26,16],1)}}}});
