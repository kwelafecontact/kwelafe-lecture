/* Labo du vétiver · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('vetiver',{mur:0xe8ecd0,bande:0x6a7a3a,n:6,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var pl=K.planche(K.sx(0),0,3.6,2.0),ra=K.morceaux({x:K.sx(0),z:0,y:.2,rx:1.1,rz:.6,n:40,geo:'stick',s:.45,col:0xb89a60,seed:3,pile:.35,plat:true}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var m1=K.marmite(K.sx(1),0,1.3,1.4),f1=K.feu(K.sx(1),0,1.5),v1=K.vapeur(K.sx(1),2.0,0,{h:1.6}),r1=K.morceaux({x:K.sx(1),z:0,y:.9,rx:.9,rz:.9,n:40,geo:'stick',s:.4,col:0xb89a60,seed:5,plat:true,eps:.1}),e1=K.etiq('',K.sx(1),3.2,.6,4.2,.5);m1.g.position.y=.3;r1.mesh.position.y=.3;
  var b2=K.bocal(K.sx(2),0,.8,1.9),e2=K.etiq('',K.sx(2),3.4,.6,4.2,.5),rb=K.bocal(K.sx(2)+2,0,.35,.8);
  var b3=K.bocal(K.sx(5),0,.4,1.0),e3=K.etiq('Huile de vétiver',K.sx(5),2.7,.6,3.6,.5);b3.couvercle(true);
  var q6a=K.sx(3),q6b=K.sx(4);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xb89a60,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xc8a860,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  // Touffe de vétiver et chevelu racinaire en volume.
  var T=K.T,L=K.L3,M=K.M,plant=new T.Group();plant.position.set(K.sx(0)-1.35,.8,-.25);K.sc.add(plant);
  for(var i=0;i<24;i++){var a=i*2.399,r=.15+(i%4)*.05;plant.add(L.tube([[0,0,0],[Math.cos(a)*r,.45,Math.sin(a)*r],[Math.cos(a)*r*2,1.1,Math.sin(a)*r*2]],.025,M(0x77934e,{r:.9}),10));plant.add(L.tube([[0,0,0],[Math.cos(a)*.12,-.25,Math.sin(a)*.12],[Math.cos(a)*.28,-.72,Math.sin(a)*.28]],.018,M(0xa58a5b,{r:1}),10))}
  K.geste(plant,1,'Ag',1,'Observer un plant plus âgé');K.geste(m1.g,2,'Fi',5,'Modifier la chauffe simulée');K.geste(rb.g,3,'So',5,'Déplacer le soutirage dans la simulation');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Ya+v.Yb)/200)*20)+4,null,1);q6e.set('temps '+v.Ya+' % · sol '+v.Yb+' %');q6h.set(Math.round(c((v.Yc+v.Yd)/200)*20)+4,null,1);q6f.set('vapeur '+v.Yc+' % · patience '+v.Yd+' %');
    var ag=c((v.Ag-6)/18);ra.set(Math.round(10+ag*30),K.mix([200,180,120],[150,120,70],ag),1);e0.set('plants de '+v.Ag+' mois');
    f1.f=c(v.Fi/100);v1.on=c(v.Fi/100);r1.set(40,[184,154,96],1);e1.set('chauffe '+v.Fi+' %');
    b2.set(.8,[220,232,240]);rb.set(.3+c(v.So/100)*.4,[160,120,40]);e2.set('robinet à '+v.So+' %');
    b3.set(.8,[110,90,30])}}}});
