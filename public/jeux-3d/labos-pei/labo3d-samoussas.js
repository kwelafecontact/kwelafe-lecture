/* Labo des samoussas · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('samoussas',{mur:0xf8ecc8,bande:0xe8a01a,n:6,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var b0=K.bol(K.sx(0),0,1.5),th=K.morceaux({x:K.sx(0)-.3,z:0,y:.3,rx:.7,rz:.6,n:40,geo:'cube',s:.1,col:0xe8a890,seed:3,pile:.25}),ov=K.morceaux({x:K.sx(0)+.4,z:.1,y:.35,rx:.4,rz:.4,n:20,geo:'stick',s:.1,col:0x4a9a2a,seed:5}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var b1=K.bol(K.sx(1),0,1.4),v1=K.vapeur(K.sx(1),.8,0,{couleur:0xcfe8ff,a:.3,h:1}),e1=K.etiq('farce refroidie',K.sx(1),3.0,.6,3.6,.5);
  var pl=K.planche(K.sx(2),0,3.6,2.0),sa=K.morceaux({x:K.sx(2),z:0,y:.14,rx:.9,rz:.4,n:5,geo:'cube',s:.3,sx:1.4,sy:.4,sz:1.2,col:0xf0dca0,seed:7,plat:true,eps:.1}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var m3=K.marmite(K.sx(3),0,1.2,.9),f3=K.feu(K.sx(3),0,1.4),va=K.vapeur(K.sx(3),1.4,0,{h:1.4,couleur:0xeeeeee}),bb=K.morceaux({x:K.sx(3),z:0,y:.6,rx:.7,rz:.7,n:6,geo:'cube',s:.3,sx:1.2,sy:.4,sz:1.0,col:0xd8a040,seed:9,plat:true,eps:.05}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);m3.g.position.y=.3;bb.mesh.position.y=.3;
  var b4=K.bol(K.sx(5),0,1.6),bc=K.morceaux({x:K.sx(5),z:0,y:.3,rx:.8,rz:.8,n:6,geo:'cube',s:.3,sx:1.2,sy:.4,sz:1.0,col:0xd8a040,seed:11,plat:true,pile:.3}),e4=K.etiq('Samoussas',K.sx(5),3.2,.6,3.0,.5);
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.2);var asa=K.bol(sx4-1.1,0,.8),ssa=K.bol(sx4+1.1,0,.6),tr=K.morceaux({x:sx4-1.1,z:0,y:.3,rx:.5,rz:.5,n:8,geo:'cube',s:.22,col:0xd9a441,seed:41,pile:.3}),sp=K.morceaux({x:sx4+1.1,z:0,y:.3,rx:.3,rz:.3,n:12,geo:'sphere',s:.07,col:0xc8281e,seed:42,pile:.3}),e5=K.etiq('',sx4,3.0,.6,4.2,.5);
  K.geste(pl.g,3,'Pl',1,'Plier la bande de pâte');K.geste(sa.mesh,3,'Pl',1,'Faire un pli supplémentaire');K.geste(m3.g,4,'Du',1,'Prolonger la friture simulée');
  var strip=K.L3.boite(1.7,.025,.34,K.M(0xefe1ba,{r:.9}),K.sx(2)-.5,.15,.8);K.sc.add(strip);K.geste(strip,3,'Pl',1,'Replier la bande');
  return{maj:function(v){
    sp.set(Math.round(c(v.Sp/100)*12),null,1);tr.set(8,null,1);e5.set('sauce '+v.Sp+' % · '+v.Ch+' min');
    var hu=c((v.Hu-120)/100),cu=K.mix([240,220,160],[130,70,20],c(v.Du/8)*.6+hu*.4);
    th.set(Math.round(v.Th/300*40),null,1);ov.set(Math.round(v.Ov/100*20),null,1);e0.set('thon '+v.Th+' g · oignons verts '+v.Ov);
    b1.set(.45,[220,180,110]);v1.on=.6;
    sa.set(Math.min(5,v.Pl),null,1);e2.set(v.Pl+' plis');
    f3.f=.4+hu*.6;va.on=.3+hu*.5;m3.set(.5,[200,150,40]);bb.set(6,cu,1);e3.set('huile à '+v.Hu+' °C · '+v.Du+' min');
    b4.set(.1,[240,220,160]);bc.set(6,cu,1)}}}});
