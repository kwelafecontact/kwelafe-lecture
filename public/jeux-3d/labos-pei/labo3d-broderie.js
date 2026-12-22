/* Labo de la broderie de Cilaos · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('broderie',{mur:0xf3ecdc,bande:0x7a8fa8,n:6,larg:6.2,haut:4.1,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  function toile(x,w,d,col){return add(L3.boite(w,.06,d,M(col||0xfbf8ef,{r:.95}),x,.15,0))}
  function bande(i){K.planche(K.sx(i),0,3.8,2.6);var g=toile(K.sx(i)-1.4,1.4,2.2),d=toile(K.sx(i)+1.4,1.4,2.2),th=[];
    for(var j=0;j<14;j++)th.push(add(L3.boite(1,.025,.05,M(0xc9bb98,{r:.9}),K.sx(i),.2,-1+(j+.5)*2/14)));
    return{g:g,d:d,th:th,maj:function(gap,vis){g.position.x=K.sx(i)-(gap/2+.7);d.position.x=K.sx(i)+(gap/2+.7);th.forEach(function(t){t.scale.x=gap;t.visible=vis})}}}
  var e0=K.etiq('',K.sx(0),3.0,.6,4.4,.5);K.planche(K.sx(0),0,3.8,2.6);var cloth0=toile(K.sx(0),3.3,2.2);
  var b1=bande(1),pile=K.morceaux({x:K.sx(1)+1.1,z:1.0,y:.22,rx:.6,rz:.2,n:12,geo:'cube',s:.1,sx:8,sy:.25,sz:.3,col:0xf2ead6,seed:4,plat:true,eps:.01}),e1=K.etiq('',K.sx(1),3.0,.6,4.4,.5);
  var b2=bande(2),pt=K.morceaux({x:K.sx(2),z:0,y:.22,rx:.32,rz:.95,n:70,geo:'disc',s:.06,col:0xffffff,seed:6,plat:true,eps:.01}),e2=K.etiq('',K.sx(2),3.0,.6,4.4,.5);
  K.planche(K.sx(5),0,3.8,2.6);var nap=add(L3.cyl(1.25,1.25,.05,M(0xfbf8ef,{r:.95}),K.sx(5),.17,0,48)),ring=add(new T.Mesh(new T.RingGeometry(1.0,1.25,48),new T.MeshStandardMaterial({color:0xf3ead4,roughness:.9,side:T.DoubleSide})));ring.rotation.x=-Math.PI/2;ring.position.set(K.sx(5),.2,0);
  var dots=[];for(var q=0;q<28;q++){var a=q/28*6.283,d=add(L3.cyl(.05,.05,.02,M(0xffffff,{r:.9}),K.sx(5)+Math.cos(a)*.78,.2,Math.sin(a)*.78,10));dots.push(d)}
  var e3=K.etiq('Napperon en jours',K.sx(5),3.0,.6,3.8,.5),dr=-1;
  /* 4 soin : bassine d'eau tiède, linge qui sèche */
  var sx3=K.sx(3);K.planche(sx3,0,3.8,2.6);add(L3.cyl(.9,.8,.5,M(0x7a8fa8,{r:.6}),sx3-.9,.3,0,28));var eau=add(L3.cyl(.8,.8,.04,M(0x9fc3d8,{r:.2}),sx3-.9,.48,0,28));
  var fil=add(L3.boite(1.8,.04,.04,M(0x8a6a3a),sx3+.9,1.5,0));var lin=add(L3.boite(1.3,1.0,.03,M(0xfbf8ef,{r:.95}),sx3+.9,.95,0));var e4=K.etiq('',sx3,2.4,.6,3.8,.45);
  /* 5 transmettre : deux tabourets, métier à broder */
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.6);add(L3.cyl(.3,.26,.55,M(0x8a6a3a,{r:.9}),sx4-1.1,.55,.6,16));add(L3.cyl(.3,.26,.55,M(0x8a6a3a,{r:.9}),sx4+1.1,.55,.6,16));
  var cad=add(L3.cyl(.7,.7,.04,M(0xfbf8ef,{r:.95}),sx4,.3,-.3,32)),mot=K.morceaux({x:sx4,z:-.3,y:.34,rx:.5,rz:.5,n:30,geo:'disc',s:.05,col:0xffffff,seed:8,plat:true,eps:.01}),e5=K.etiq('',sx4,2.4,.6,3.8,.45);
  var stitch=K.group(K.sx(5),.225,0),col=0xb9a98e;
  for(var j=0;j<12;j++){var a=j*Math.PI/6,pts=[];for(var k=0;k<=20;k++){var t=k*Math.PI*2/20,r=.19*Math.sin(t/2);pts.push([Math.cos(a)*(.72+r*Math.cos(t))+Math.sin(a)*r*Math.sin(t),0,Math.sin(a)*(.72+r*Math.cos(t))-Math.cos(a)*r*Math.sin(t)])}K.fil(stitch,pts,.014,col)}
  for(var j=0;j<48;j++){var a=j*Math.PI/24;K.fil(stitch,[[Math.cos(a)*1.02,0,Math.sin(a)*1.02],[Math.cos(a+.04)*1.13,.02,Math.sin(a+.04)*1.13]],.009,col)}
  var hoop=K.group(sx4,.35,-.3);K.torus(hoop,.72,.045,0,0,0,0x9a764b,true);K.torus(hoop,.8,.025,0,0,0,0xb99e74,true);K.inspect(hoop,5,'Tambour maintenant la tension du tissu pendant le travail.');K.geste(cloth0,1,'Fl',1,'Tirer un fil supplémentaire');K.geste(b1.g,2,'Pt',1,'Augmenter le nombre de points');K.inspect(stitch,6,'Motif ajouré de composition, inspiré des jours de Cilaos.');
  return{maj:function(v){
    eau.material.color.setRGB(.62-.0*v.Te,.76,.85);eau.scale.set(1,1,1);K.rgb(lin.material,K.mix([251,248,239],[255,236,160],c(v.Sh/100*(v.Te>40?1:.7))));lin.scale.y=.6+.4*(1-c(v.Sh/100));e4.set('eau '+v.Te+' °C · soleil '+v.Sh+' %');mot.set(Math.round(c(v.Cm/100)*30),null,1);cad.scale.set(1+v.Hs*.02,1,1+v.Hs*.02);e5.set(v.Hs+(v.Hs>1?' heures':' heure')+' par semaine');
    var gap=v.Fl*.12;e0.set('toile de coton blanc');b1.maj(gap,true);pile.set(v.Fl,null,1);e1.set(v.Fl+' fils tirés');
    b2.maj(gap,true);pt.set(v.Pt*5,K.mix([255,255,255],[205,170,120],1-c(v.Sr<38?v.Sr/38:v.Sr>62?(100-v.Sr)/38:1)),1);e2.set(v.Pt+' points par cm');
    var o=Math.round(v.Ou*10);if(o!==dr){dr=o;ring.geometry.dispose();ring.geometry=new T.RingGeometry(1.25-v.Ou*.1,1.25,48)}
    K.rgb(nap.material,K.mix([255,236,160],[251,248,239],c((v.Fe<35?v.Fe/35:v.Fe>70?(100-v.Fe)/30:1))));dots.forEach(function(d){d.position.y=.2});e3.set('ourlet de '+v.Ou+' cm')}}}});
