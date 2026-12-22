/* Labo des bonbons piments · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('bonbonspiments',{mur:0xf4e6c0,bande:0xb8281a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  var b0=K.bol(K.sx(0),0,1.4),po=K.morceaux({x:K.sx(0),z:0,y:.3,rx:.8,rz:.8,n:70,geo:'sphere',s:.1,col:0xe8d8a0,seed:3,pile:.2}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var b1=K.bol(K.sx(1),0,1.4),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  var b2=K.bol(K.sx(2),0,1.5),ov=K.morceaux({x:K.sx(2)-.3,z:0,y:.35,rx:.7,rz:.5,n:20,geo:'stick',s:.1,col:0x4a9a2a,seed:5,pile:.1}),gi=K.morceaux({x:K.sx(2)+.5,z:.1,y:.35,rx:.4,rz:.4,n:14,geo:'cube',s:.08,col:0xd8b868,seed:7}),pi=K.morceaux({x:K.sx(2),z:.4,y:.4,rx:.6,rz:.2,n:6,geo:'stick',s:.15,col:0xd8180e,seed:9}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var m3=K.marmite(K.sx(3),0,1.1,.9),f3=K.feu(K.sx(3),0,1.3),va=K.vapeur(K.sx(3),1.4,0,{h:1.4,couleur:0xeeeeee}),bb=K.morceaux({x:K.sx(3),z:0,y:.6,rx:.7,rz:.7,n:12,geo:'sphere',s:.15,col:0xc8902a,seed:11,eps:.05}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);m3.g.position.y=.3;bb.mesh.position.y=.3;
  var b4=K.bol(K.sx(5),0,1.5),bc=K.morceaux({x:K.sx(5),z:0,y:.3,rx:.8,rz:.8,n:14,geo:'sphere',s:.16,col:0xb87820,seed:13,pile:.3}),e4=K.etiq('Bonbons piments',K.sx(5),3.2,.6,3.4,.5);
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.2);var pla=K.bol(sx4-1.1,0,1.0),sau=K.bol(sx4+1.1,0,.6),bbServ=K.morceaux({x:sx4-1.1,z:0,y:.3,rx:.5,rz:.5,n:9,geo:'sphere',s:.16,col:0xb8761a,seed:51,pile:.3}),cz=K.morceaux({x:sx4+.1,z:.9,y:.2,rx:.2,rz:.2,n:4,geo:'disc',s:.14,col:0xc8d84a,seed:52,plat:true,eps:.02}),e5=K.etiq('',sx4,3.0,.6,4.2,.5);
  var col=K.group(K.sx(3)+1.8,.14,.3);var basket=L3.tour([[0,.05],[.45,.05],[.65,.4],[.65,.45],[.62,.45],[.43,.09],[0,.09]],M(0xb6b8b2,{m:.7,r:.4}),32);col.add(basket);for(var j=0;j<12;j++)K.torus(col,.50+j*.01,.008,0,.07+j*.029,0,0x7d817c,true);
  K.fil(col,[[.6,.35,0],[.95,.45,0],[1.25,.45,0]],.04,0x4a4b44);K.inspect(col,4,'Écumoire pour égoutter les bonbons piments.');K.geste(b0.g,1,'Tr',1,'Modifier le temps de trempage dans le modèle');K.geste(ov.mesh,3,'Ov',5,'Ajouter des oignons verts');K.inspect(bc.mesh,6,'Beignets de pois du Cap, aplatis et à la surface irrégulière.');
  return{maj:function(v){
    cz.set(v.Cz,null,1);bbServ.set(9,null,1);e5.set('sauce '+v.Sa+' % · '+v.Ch+' min');
    var hu=c((v.Hu-120)/100),cu=K.mix([232,200,90],[120,70,20],c(v.Du/10)*.6+hu*.4);
    po.set(70,K.mix([230,215,160],[210,200,130],c(v.Tr/24)),.7+c(v.Tr/24)*.5);e0.set('trempage '+v.Tr+' h');
    b1.set(.5+v.Ea/100*.2,[236,214,140]);e1.set('eau ajoutée : '+v.Ea);
    ov.set(Math.round(v.Ov/100*20),null,1);gi.set(Math.round(v.Gi/100*14),null,1);pi.set(v.Pi,null,1);e2.set('piments '+v.Pi+' · oignons verts '+v.Ov);
    f3.f=.4+hu*.6;va.on=.3+hu*.5;m3.set(.5,[200,150,40]);bb.set(12,cu,1);e3.set('huile à '+v.Hu+' °C · '+v.Du+' min');
    b4.set(.1,[240,220,160]);bc.set(14,cu,1)}}}});
