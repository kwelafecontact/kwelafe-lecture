/* Labo du curcuma · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('curcuma',{mur:0xf8e8b8,bande:0xe0901a,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var pl=K.planche(K.sx(0),0,3.6,2.0),rh=K.morceaux({x:K.sx(0),z:0,y:.2,rx:1.1,rz:.6,n:12,geo:'stick',s:.28,col:0xe09020,seed:3,pile:.3}),e0=K.etiq('rhizomes frais',K.sx(0),3.0,.6,3.6,.5);
  var m1=K.marmite(K.sx(1),0,1.2,1.0),f1=K.feu(K.sx(1),0,1.4),v1=K.vapeur(K.sx(1),1.6,0,{h:1.4}),r1=K.morceaux({x:K.sx(1),z:0,y:.7,rx:.8,rz:.8,n:12,geo:'stick',s:.25,col:0xe09020,seed:5,eps:.05}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);m1.g.position.y=.3;r1.mesh.position.y=.3;
  var sh=K.sechoir(K.sx(2),0,3.2,3),r2=K.morceaux({x:K.sx(2),z:0,y:.55,rx:1.1,rz:.3,n:12,geo:'disc',s:.2,col:0xe8a028,seed:7,plat:true,eps:.7}),e2=K.etiq('',K.sx(2),3.2,.6,4.2,.5),va=K.vapeur(K.sx(2),1.4,0,{h:1.2});
  var mo=K.mortier(K.sx(3),0,1.0),pd=K.morceaux({x:K.sx(3),z:0,y:.4,rx:.5,rz:.5,n:50,geo:'sphere',s:.05,col:0xe8a010,seed:9,pile:.2}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);mo.pile=1;
  var b4=K.bol(K.sx(6),0,1.5),p4=K.morceaux({x:K.sx(6),z:0,y:.35,rx:.8,rz:.8,n:60,geo:'sphere',s:.06,col:0xe89a10,seed:11,pile:.3}),e4=K.etiq('Curcuma péi',K.sx(6),3.2,.6,3.0,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xe8a820,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xf0c040,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  K.geste(mo.pil,4,'Gr',5,'Piler : la poudre devient plus fine');K.geste(m1.g,2,'Dc',5,'Prolonger la cuisson');
  var root=K.L3.cyl(.17,.18,.55,K.M(0xb87537,{r:.95}),K.sx(0)-1.4,.28,.65,16);root.rotation.z=1.2;K.sc.add(root);root.add(K.L3.cyl(.17,.17,.025,K.M(0xf0a01e,{r:.8}),0,.28,0,24));
  return{maj:function(v){
    q6g.set(Math.round(c((v.Zy1+v.Zy2)/200)*20)+4,null,1);q6e.set('tige '+v.Zy1+' % · repos '+v.Zy2+' %');q6h.set(Math.round(c((v.Zy3+v.Zy4)/200)*20)+4,null,1);q6f.set('pot '+v.Zy3+' % · ombre '+v.Zy4+' %');
    var cu=c(v.Dc/90),jc=K.mix([232,160,32],[214,120,10],cu);
    rh.set(12,null,1);f1.f=c((v.Tc-60)/40)*.8;v1.on=c((v.Tc-60)/40);r1.set(12,jc,1);e1.set('cuisson '+v.Tc+' °C · '+v.Dc+' min');
    va.on=c(1-c((v.Ts-30)/50))*.5;r2.set(12,K.mix(jc,[190,110,10],c((v.Ts-30)/50)),1);e2.set('séchage à '+v.Ts+' °C');
    var fin=1.6-c(v.Gr/100)*1.0;pd.set(50,jc,fin);e3.set('finesse de la poudre '+v.Gr+' %');
    p4.set(60,jc,1.2-c(v.Gr/100)*.5)}}}});
