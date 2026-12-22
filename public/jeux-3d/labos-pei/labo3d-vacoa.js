/* Labo de la tresse du vacoa · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('vacoa',{mur:0xe4ecd0,bande:0x8a9a4a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  var paille=0xc9a95a;
  add(L3.cyl(.16,.22,1.7,M(0x6a4a2a),K.sx(0)-1.3,.85,0,12));var lames=[];
  for(var root=0;root<7;root++){var ra=root*Math.PI*2/7,rx=K.sx(0)-1.3;add(L3.tube([[rx,1.0,0],[rx+Math.cos(ra)*.25,.45,Math.sin(ra)*.25],[rx+Math.cos(ra)*.55,.03,Math.sin(ra)*.55]],.045,M(0x796044,{r:1}),12))}
  var leafgeo=new T.SphereGeometry(1,12,8);
  for(var i=0;i<12;i++){var a=i/12*6.283,b=new T.Mesh(leafgeo,M(i%3===0?0x659746:0x4f8137,{r:.8}));b.scale.set(.85,.035,.075);b.position.set(K.sx(0)-1.3+Math.cos(a)*.72,1.85+((i%3)-1)*.08,Math.sin(a)*.72);b.rotation.y=-a;b.rotation.z=-.38;add(b);L3.touche(b,0);K.cibles.push(b);lames.push(b)}
  var tas=K.morceaux({x:K.sx(0)+1.1,z:.2,y:.2,rx:.8,rz:.7,n:24,geo:'cube',s:.09,sx:14,sy:.15,sz:.9,col:0x5a8a3a,seed:3,plat:true,pile:.15,eps:.03}),e0=K.etiq('',K.sx(0),3.4,.6,4.4,.5);
  var sech=K.sechoir(K.sx(1),0,3.2,2),r1=K.morceaux({x:K.sx(1),z:0,y:.58,rx:1.2,rz:.4,n:24,geo:'cube',s:.09,sx:14,sy:.15,sz:.9,col:0x5a8a3a,seed:5,plat:true,eps:.02}),r2=K.morceaux({x:K.sx(1),z:0,y:1.28,rx:1.2,rz:.4,n:24,geo:'cube',s:.09,sx:14,sy:.15,sz:.9,col:0x5a8a3a,seed:8,plat:true,eps:.02}),e1=K.etiq('',K.sx(1),3.2,.6,4.4,.5);
  K.planche(K.sx(2),0,3.8,2.6);var wa=[],we=[];
  for(var j=0;j<10;j++){wa.push(add(L3.boite(2.6,.03,1,M(paille,{r:.9}),K.sx(2),.2,0)));we.push(add(L3.boite(1,.03,2.4,M(0xb08c44,{r:.9}),K.sx(2),.24,0)));L3.touche(wa[j],1);K.cibles.push(wa[j]);L3.touche(we[j],1);K.cibles.push(we[j])}
  var e2=K.etiq('',K.sx(2),3.0,.6,4.4,.5);
  var cest=new T.Group();cest.position.set(K.sx(5),0,0);K.sc.add(cest);var mp=M(paille,{r:.9,dbl:true});
  var pan=L3.tour([[0,.02],[.7,0],[1.0,.5],[1.2,1.0],[1.15,1.05],[.95,.5],[.65,.1],[0,.1]],mp,36);pan.material.side=T.DoubleSide;cest.add(pan);
  for(var ring=0;ring<12;ring++){var u=ring/11,band=new T.Mesh(new T.TorusGeometry(.72+.46*u,.018,6,40),M(ring%2?0xa5864a:0xdfc985,{r:1}));band.rotation.x=Math.PI/2;band.position.y=.08+u*.9;cest.add(band)}
  for(var rib=0;rib<20;rib++){var ang=rib*Math.PI*2/20;cest.add(L3.tube([[Math.cos(ang)*.71,.1,Math.sin(ang)*.71],[Math.cos(ang)*.95,.52,Math.sin(ang)*.95],[Math.cos(ang)*1.18,1,Math.sin(ang)*1.18]],.014,M(0x95753e,{r:1}),12))}
  var hat=new T.Group();hat.position.set(K.sx(5),0,0);K.sc.add(hat);hat.add(L3.cyl(.55,.65,.6,mp,0,.4,0,28));hat.add(L3.cyl(1.2,1.2,.05,mp,0,.1,0,36));
  var bag=new T.Group();bag.position.set(K.sx(5),0,0);K.sc.add(bag);bag.add(L3.cyl(.6,.6,1.5,mp,0,.85,0,24));var an=new T.Mesh(new T.TorusGeometry(.5,.05,8,20,Math.PI),M(0x8a6a3a));an.position.set(0,1.5,0);bag.add(an);
  var e3=K.etiq('',K.sx(5),3.2,.6,4.4,.5);
  /* 4 montage : sac avec bretelle réglable et fond renforcé */
  var sx3=K.sx(3),sac=new T.Group();sac.position.set(sx3,0,0);K.sc.add(sac);sac.add(L3.cyl(.6,.6,1.3,mp,0,.75,0,24));var fond=L3.cyl(.64,.64,.12,M(0x9a7a38,{r:.9}),0,.08,0,24);sac.add(fond);
  var bret=new T.Mesh(new T.TorusGeometry(.5,.05,8,24,Math.PI),M(0x8a6a3a));bret.position.set(0,1.4,0);sac.add(bret);var e4=K.etiq('',sx3,3.2,.6,4.4,.5);
  /* 5 transmettre : deux tabourets, tresse qui grandit */
  var sx4=K.sx(4);add(L3.cyl(.35,.3,.6,M(0x8a6a3a,{r:.9}),sx4-.9,.6,0,16));add(L3.cyl(.35,.3,.6,M(0x8a6a3a,{r:.9}),sx4+.9,.6,0,16));
  var trs=K.morceaux({x:sx4,z:0,y:.35,rx:.3,rz:.3,n:10,geo:'disc',s:.22,col:0xc9a95a,seed:5,pile:true,eps:.03}),e5=K.etiq('',sx4,3.2,.6,4.4,.5);
  return{maj:function(v){
    bret.scale.set(.6+(v.Br-20)/60*.9,.6+(v.Br-20)/60*.9,1);bret.position.y=1.4;fond.scale.set(1,1+c(v.Rf/100)*2,1);e4.set('bretelle '+v.Br+' cm · fond renforcé à '+v.Rf+' %');trs.set(Math.round(c(v.Hp/10)*10),null,1);e5.set(v.Hp+(v.Hp>1?' heures':' heure')+' de tressage par semaine');
    var cut=Math.round(v.Fe/100*12);lames.forEach(function(b,i){b.visible=i>=cut});tas.set(Math.round(v.Fe/100*24),null,v.Lo/120);e0.set(v.Fe+' % des feuilles coupées');
    var u=c((v.Js-1)/6),col=K.mix([90,140,55],[214,190,120],u);r1.set(24,col,1);r2.set(24,col,1);e1.set(v.Js+' jours de séchage');
    var wd=v.La*.01,pit=wd*(1.4-v.Se/100*.3);for(var j=0;j<10;j++){wa[j].scale.z=wd;wa[j].position.z=(j-4.5)*pit;we[j].scale.x=wd;we[j].position.x=K.sx(2)+(j-4.5)*pit}e2.set('lanières de '+v.La+' mm');
    cest.visible=v.La>7&&v.La<=12;hat.visible=v.La<=7;bag.visible=v.La>12;e3.set(v.La<=7?'Un chapeau fin':v.La<=12?'Un panier':'Un sac bertel')}}}});
