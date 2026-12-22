/* Labo des bonbons coco · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('coco',{mur:0xf8f0dc,bande:0xe8a8b8,n:6,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var pl=K.planche(K.sx(0),0,3.6,2.0),co=K.morceaux({x:K.sx(0),z:0,y:.15,rx:1.0,rz:.6,n:60,geo:'cube',s:.07,col:0xfaf6ec,seed:3,pile:.4}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var m1=K.marmite(K.sx(1),0,1.2,1.0),f1=K.feu(K.sx(1),0,1.4),v1=K.vapeur(K.sx(1),1.6,0,{h:1.4}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);m1.g.position.y=.3;
  var m2=K.marmite(K.sx(2),0,1.2,1.0),f2=K.feu(K.sx(2),0,1.4),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);m2.g.position.y=.3;
  var p3=K.planche(K.sx(3),0,4.0,2.0),bb=K.morceaux({x:K.sx(3),z:0,y:.15,rx:1.3,rz:.6,n:16,geo:'disc',s:.3,col:0xe8a8b8,seed:5,plat:true,eps:.05}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);
  var b4=K.bol(K.sx(5),0,1.5),bc=K.morceaux({x:K.sx(5),z:0,y:.3,rx:.8,rz:.8,n:14,geo:'disc',s:.3,col:0xe8a8b8,seed:7,pile:.3}),e4=K.etiq('Bonbons coco',K.sx(5),3.2,.6,3.2,.5);
  var cols={};
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.2);var bte=K.bol(sx4,0,1.2),cb=K.morceaux({x:sx4,z:0,y:.35,rx:.6,rz:.6,n:12,geo:'sphere',s:.15,col:0xf8f0dc,seed:71,pile:.3}),e5=K.etiq('',sx4,3.0,.6,4.2,.5);
  K.geste(pl.g,1,'Co',5,'Râper davantage de noix de coco');K.geste(m1.g,2,'Mi',1,'Cuire le sirop un peu plus longtemps');K.geste(p3.g,4,'Re',5,'Laisser les bonbons reposer');
  var shell=K.L3.tour([[0,.02],[.32,.08],[.48,.24],[.53,.48],[.44,.48],[.39,.24],[.25,.13],[0,.1]],K.M(0x70462c,{r:1,dbl:true}),32);shell.position.set(K.sx(0)-1.15,.1,.45);K.sc.add(shell);shell.add(K.L3.tour([[0,.12],[.28,.15],[.4,.3],[.44,.47]],K.M(0xfff3dc,{r:.8,dbl:true}),32));K.geste(shell,1,'Co',5,'Râper la chair blanche');
  return{maj:function(v){
    cb.set(12,null,1);e5.set('boîte '+v.Bh+' % · '+v.Jc+' j');
    var ccol=K.mix([250,246,236],[232,150,170],.6);
    co.set(Math.round(v.Co/250*60),null,1);e0.set('coco '+v.Co+' g · sucre '+v.Su+' g');
    f1.f=v.In/10;v1.on=v.In/12;m1.set(.55,[250,240,215]);e1.set('feu '+v.In+'/10');
    f2.f=v.In/10*.8;m2.set(.5,K.mix([250,240,215],[200,150,90],c(v.Mi/15)));e2.set('cuisson '+v.Mi+' min');
    bb.set(16,K.mix(ccol,[220,200,170],c(v.Mi/15)*.6),1);e3.set('repos '+v.Re+' min');
    b4.set(.1,[250,246,236]);bc.set(14,K.mix(ccol,[220,200,170],c(v.Mi/15)*.6),1)}}}});
