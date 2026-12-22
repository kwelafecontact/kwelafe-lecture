/* Labo du rhum · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('rhum',{mur:0xf0e0c0,bande:0x8a5a2a,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var ca=K.morceaux({x:K.sx(0)-.9,z:0,y:.2,rx:.5,rz:.5,n:8,geo:'stick',s:.55,col:0x6a8a2a,seed:3,pile:.2,plat:true}),b0=K.bol(K.sx(0)+.8,0,1.2),e0=K.etiq('moût de canne',K.sx(0),3.0,.6,3.6,.5);b0.set(.6,[190,170,70]);
  var cu=K.cuve(K.sx(1),0,1.2,1.9),e1=K.etiq('',K.sx(1),3.4,.6,4.2,.5);
  var m2=K.marmite(K.sx(2),0,1.1,1.8),f2=K.feu(K.sx(2),0,1.3),va=K.vapeur(K.sx(2),2.3,0,{h:1.6}),e2=K.etiq('',K.sx(2),3.4,.6,4.2,.5),gt=K.bocal(K.sx(2)+2.2,0,.4,.9);
  var b3=K.bocal(K.sx(3),0,.8,1.8),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);
  var to=K.tonneau(K.sx(6)-1,0,1.0,1.7),b4=K.bocal(K.sx(6)+1.6,0,.7,1.6),e4=K.etiq('Rhum péi',K.sx(6),3.4,.6,3.0,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xb86a28,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xe0a050,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  // Colonne de démonstration patrimoniale, sans nouvelle consigne de fabrication.
  var T=K.T,L=K.L3,M=K.M,x=K.sx(2)+1.45,colon=new T.Group();colon.position.set(x,0,-.4);K.sc.add(colon);colon.add(L.cyl(.20,.24,2.4,M(0xb77b50,{m:.7,r:.35}),0,1.2,0,24));for(var j=0;j<5;j++)colon.add(L.cyl(.28,.28,.065,M(0x93724f,{m:.65,r:.4}),0,.35+j*.43,0,24));colon.add(L.tube([[0,2.4,0],[0,2.7,.1],[.5,2.7,.1]],.07,M(0xb77b50,{m:.7}),16));K.inspect(colon,3,'Colonne de distillerie : représentation simplifiée du matériel industriel.');K.inspect(to.g,7,'Un fût se compose de douelles et de cercles.');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Zz1+v.Zz2)/200)*20)+4,null,1);q6e.set('repos '+v.Zz1+' % · cuve '+v.Zz2+' %');q6h.set(Math.round(c((v.Zz3+v.Zz4)/200)*20)+4,null,1);q6f.set('fût '+v.Zz3+' % · temps '+v.Zz4+' %');
    ca.set(8,[106,138,42],1);cu.set(.8,K.mix([210,190,90],[190,150,60],c(v.Lv/100)*.4));cu.bulles=c(c((v.Tf-15)/27)*.6+c(v.Lv/100)*.6);e1.set('cuve à '+v.Tf+' °C · levures '+v.Lv);
    f2.f=c(v.Fire/100);va.on=c(v.Fire/100);m2.set(.5,[220,210,160]);gt.set(c(v.Fire/100)*.7,[230,230,220]);e2.set('chauffe '+v.Fire+' %');
    b3.set(.8,[236,232,214]);e3.set('eau ajoutée : '+v.Wt+' L');
    b4.set(.8,K.mix([236,226,190],[190,110,40],.4))}}}});
