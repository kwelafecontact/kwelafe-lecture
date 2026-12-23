/* Labo des tisanes · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('tisane',{mur:0xeaf0d0,bande:0x6a9a4a,n:7,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  var pl=K.planche(K.sx(0),0,3.4,1.8),pr=K.morceaux({x:K.sx(0),z:0,y:.2,rx:1.0,rz:.5,n:30,geo:'disc',s:.2,col:0x7aaa4a,seed:3,pile:.3,plat:true}),e0=K.etiq('choisis une plante',K.sx(0),3.0,.6,4.0,.5);
  var b1=K.bol(K.sx(1),0,1.3),d1=K.morceaux({x:K.sx(1),z:0,y:.2,rx:.7,rz:.7,n:60,geo:'disc',s:.14,col:0x6a8a3a,seed:5,pile:.3,plat:true}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  var m2=K.marmite(K.sx(2),0,1.1,.9),f2=K.feu(K.sx(2),0,1.3),v2=K.vapeur(K.sx(2),1.4,0,{h:1.4}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);m2.g.position.y=.3;
  var m3=K.marmite(K.sx(3),0,1.1,.9),v3=K.vapeur(K.sx(3),1.4,0,{h:1.2,a:.3}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);m3.g.position.y=.3;m3.couvercle(true);
  var b4=K.bocal(K.sx(6),0,.8,1.8),e4=K.etiq('Tisane péi',K.sx(6),3.2,.6,3.0,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0x7aaa4a,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xa8c878,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  var herb=K.group(K.sx(0)-1.4,.22,-.1);
  K.reserve().then(function(R){return R.plante('citronnelle')}).then(function(P){herb.children.forEach(function(m){m.visible=false});herb.add(P.objet({echelle:1.6}))}).catch(function(){});
  for(var j=0;j<9;j++){var a=j*2.4,pts=[[0,0,0],[Math.cos(a)*.12,.6,Math.sin(a)*.12],[Math.cos(a)*.45,1.2,Math.sin(a)*.45],[Math.cos(a)*.65,.94,Math.sin(a)*.65]];K.fil(herb,pts,.025,j%2?0x6f934d:0x8eaa61)}
  var specimen=K.group(K.sx(0)+1.35,.2,.3);for(var j=0;j<3;j++){var x=j*.42-.42;K.fil(specimen,[[x,-.06,.35],[x+.03,-.02,-.1],[x,-.02,-.55]],.02,0x668448);for(var k=0;k<4;k++)[-1,1].forEach(function(s){K.vivre('tisane-feuille',{dans:specimen,x:x+s*.2,y:-.08,z:.22-k*.24,cap:s>0?.45:Math.PI-.45,e:5.4})})}
  var cup=K.group(K.sx(6)+1.55,0,.65);cup.add(L3.tour([[0,.05],[.45,.05],[.51,.15],[.60,.70],[.58,.72],[.53,.68],[.43,.17],[0,.17]],M(0xece9df,{r:.4,dbl:true}),40));var tea=L3.cyl(.51,.48,.025,M(0xb59655,{r:.28}),0,.55,0,32);cup.add(tea);var hand=K.torus(cup,.19,.055,.64,.40,0,0xece9df,false);hand.scale.y=1.2;
  var vapor=K.vapeur(K.sx(6)+1.55,.75,.65,{n:14,h:.7,a:.14});vapor.on=.35;
  K.inspect(herb,1,'Silhouette de citronnelle : feuilles longues en touffe. C’est la citronnelle du Potager péi.');K.inspect(specimen,1,'Planche de feuilles opposées : modèle d’observation, pas une identification suffisante pour une consommation.');K.inspect(cup,7,'Tisane péi : patrimoine de connaissances. Certaines plantes sont toxiques ou interagissent avec des médicaments.');K.geste(q6g.mesh,5,'Ym',5,'Renforcer l’identification de la plante dans la simulation');K.geste(q6h.mesh,6,'Yp',5,'Demander conseil au pharmacien');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Ym+v.Yn)/200)*20)+4,null,1);q6e.set('plante '+v.Ym+' % · partie '+v.Yn+' %');q6h.set(Math.round(c((v.Yo+v.Yp)/200)*20)+4,null,1);q6f.set('tisaneur '+v.Yo+' % · avis '+v.Yp+' %');
    var ti=c(v.Mi/40),col=K.mix([240,230,150],[150,110,40],c(v.Do/60)*.7+ti*.3);
    pr.set(30,null,1);d1.set(Math.round(v.Do/60*60),null,1);e1.set('Quantité du modèle pédagogique');
    f2.f=.5;v2.on=.6;m2.set(.6,col);e2.set('durée '+v.Mi+' min');
    v3.on=.4;m3.set(.6,col);e3.set('couvercle posé');
    b4.set(.8,col);K.rgb(tea.material,col)}}}});
