/* Labo du boucané et du poisson fumé · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('boucane',{mur:0xefe3d2,bande:0x7a4a2a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  K.planche(K.sx(0),0,4.2,2.6);var morc=add(L3.boite(1.6,.5,.9,M(0xe0a0a0,{r:.5}),K.sx(0)-.6,.4,0)),sel=K.morceaux({x:K.sx(0)-.6,z:0,y:.7,rx:.7,rz:.4,n:60,geo:'sphere',s:.045,col:0xffffff,seed:2,plat:true,eps:.01}),e0=K.etiq('',K.sx(0),3.1,.6,4.6,.5);
  var poi=add(new T.Mesh(new T.SphereGeometry(.5,16,10),M(0xc8d4dc,{m:.4,r:.4})));poi.scale.set(1.5,.4,.7);poi.position.set(K.sx(0)+1.3,.35,.2);
  var sc=K.sechoir(K.sx(1),0,3.4,2),hang=[];for(var i=0;i<4;i++){var h=add(L3.boite(.35,.9,.25,M(0xc88070,{r:.55}),K.sx(1)-1.2+i*.8,1.9,0));hang.push(h)}
  var e1=K.etiq('',K.sx(1),3.4,.6,4.6,.5);
  var fu=new T.Group();fu.position.set(K.sx(2),0,0);K.sc.add(fu);fu.add(L3.boite(2.4,2.2,1.8,M(0x5a3a22,{r:.9}),0,1.1,0));fu.add(L3.boite(2.0,.08,1.4,M(0x2a1a10),0,1.2,.1));
  var fe=K.feu(K.sx(2),0,.9),va=K.vapeur(K.sx(2),2.2,0,{h:1.6,couleur:0x9a9a9a,large:1.6}),pie=add(L3.boite(.6,.3,.4,M(0xd49080,{r:.5}),K.sx(2)-.4,1.4,.1)),e2=K.etiq('',K.sx(2),3.5,.6,4.6,.5);
  K.planche(K.sx(5),0,4.2,2.6);var fin=add(L3.boite(1.5,.3,.7,M(0x8a4a2a,{r:.5}),K.sx(5)-.7,.3,0)),poi2=add(new T.Mesh(new T.SphereGeometry(.5,16,10),M(0xb08a5a,{m:.3,r:.5})));poi2.scale.set(1.5,.35,.7);poi2.position.set(K.sx(5)+1.2,.3,.2);var e3=K.etiq('Boucané et poisson fumé',K.sx(5),2.6,.6,4.4,.5);
  var z3=K.sx(3),z4=K.sx(4);K.planche(z3,0,3.8,2.2);K.planche(z4,0,3.8,2.2);
  var zg=K.morceaux({x:z3,z:0,y:.4,rx:1.1,rz:.6,n:16,geo:'sphere',s:.12,col:0x8a4a3a,seed:231,pile:.3}),ze4=K.etiq('',z3,3.0,.6,4.2,.5);
  var zh=K.morceaux({x:z4,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xc83a1a,seed:232,plat:true,eps:.02}),ze5=K.etiq('',z4,3.0,.6,4.2,.5);
  [poi,poi2].forEach(function(m){var gg=new T.Group();m.add(gg);var tail=new T.Shape();tail.moveTo(-.5,0);tail.lineTo(-.98,.4);tail.lineTo(-.90,-.4);tail.closePath();var tm=new T.Mesh(new T.ExtrudeGeometry(tail,{depth:.04,bevelEnabled:false}),M(0x819597));gg.add(tm);K.ell(gg,.38,.16,.38,.06,.10,.055,0x172221);for(var i=0;i<5;i++)K.fil(gg,[[-.2+i*.09,.3,.22],[-.24+i*.09,0,.43],[-.2+i*.09,-.3,.22]],.014,0x9daaaa)});
  for(var j=0;j<4;j++){var strip=hang[j];for(var i=0;i<3;i++)strip.add(L3.boite(.36,.09,.26,M(0xe4b99b),0,-.3+i*.25,0))}
  fu.children[0].visible=false;fu.add(L3.boite(.15,2.2,1.8,M(0x5a3a22),-1.13,1.1,0));fu.add(L3.boite(.15,2.2,1.8,M(0x5a3a22),1.13,1.1,0));fu.add(L3.boite(2.4,.15,1.8,M(0x5a3a22),0,2.13,0));fu.add(L3.boite(2.4,2.2,.12,M(0x5a3a22),0,1.1,-.84));for(var j=0;j<8;j++)fu.add(L3.boite(.035,.035,1.55,M(0x868583,{m:.6}),-1+j*.29,1.25,0));
  K.inspect(fu,3,'Fumoir représenté en coupe pour observer la fumée et la grille.');K.inspect(poi,1,'Poisson préparé pour le fumage.');K.geste(hang[1],2,'Se',1,'Modifier le temps de séchage de la simulation');
  return{maj:function(v){
    zg.set(Math.round(c((v.Zy+v.Zg)/100)*20)+4,null,1);ze4.set('fumée '+v.Zy+' % · retourné '+v.Zg+' %');zh.set(Math.round(c((v.Zo+v.Zr)/100)*20)+4,null,1);ze5.set('dessalé '+v.Zo+' % · sauce '+v.Zr+' %');
    var p=v.Pd===1;morc.visible=p;poi.visible=!p;sel.set(Math.round(v.Sa/8*60),null,1);morc.scale.y=.6+v.Ep*.12;e0.set((p?'porc':'poisson')+' · '+v.Sa+' % de sel · '+v.Ti+' h');
    var d=c(v.Se/(10+v.Ep*2.2));hang.forEach(function(h,i){h.visible=true;h.scale.set(1,1-d*.35,1);K.rgb(h.material,K.mix([200,128,112],[110,60,40],d))});e1.set(v.Te+' °C · '+v.Hu+' % d’humidité · '+v.Se+' h');
    var ch=c((v.Tf-15)/80);fe.f=c(.2+ch*.7);va.on=c(v.Fu/100);K.rgb(pie.material,K.mix([212,144,128],[110,60,36],c(v.Du/12)));e2.set('fumée à '+v.Tf+' °C · '+v.Du+' h');
    var q=c(1-Math.abs(v.Fu/100*v.Du-5)/5);fin.visible=true;K.rgb(fin.material,K.mix([200,150,100],[100,52,28],q))}}}});
