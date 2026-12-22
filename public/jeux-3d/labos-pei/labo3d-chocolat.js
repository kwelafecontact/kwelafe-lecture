/* Labo du chocolat · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('chocolat',{mur:0xeadcc4,bande:0x5a3220,n:7,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  var b0=K.bol(K.sx(0),0,1.4),fe=K.morceaux({x:K.sx(0),z:0,y:.35,rx:.8,rz:.8,n:50,geo:'sphere',s:.12,sy:.7,col:0xb8a080,seed:3,pile:.25}),e0=K.etiq('fèves de cacao',K.sx(0),3.0,.6,3.6,.5);
  var fo=K.four(K.sx(1),0),fb=K.morceaux({x:K.sx(1),z:1.3,y:.3,rx:.7,rz:.1,n:30,geo:'sphere',s:.1,sy:.7,col:0x8a5a30,seed:5}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  var mo=K.mortier(K.sx(2),0,1.0),pa=K.morceaux({x:K.sx(2),z:0,y:.4,rx:.5,rz:.5,n:30,geo:'sphere',s:.1,col:0x4a2a1a,seed:7,pile:.2}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);mo.pile=1;
  var cu=K.cuve(K.sx(3),0,1.1,1.0),sc=K.morceaux({x:K.sx(3)+2.2,z:.1,y:.15,rx:.3,rz:.3,n:40,geo:'cube',s:.07,col:0xd8b070,seed:9,pile:.2}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);
  var ta=K.planche(K.sx(6),0,3.6,2.0),tb=K.morceaux({x:K.sx(6),z:0,y:.14,rx:.1,rz:.1,n:1,geo:'cube',s:1,sx:2.0,sy:.15,sz:1.2,col:0x4a2a1a,seed:11,r:.3,plat:true}),e4=K.etiq('Chocolat péi',K.sx(6),3.2,.6,3.4,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0x4a2a1a,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0x6a3a20,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  var pod=K.group(K.sx(0)-2,.6,.4),fruit=K.ell(pod,0,0,0,.43,.82,.39,0xd18c33);var p=fruit.geometry.attributes.position;for(var j=0;j<p.count;j++){var xx=p.getX(j),yy=p.getY(j),zz=p.getZ(j),r=1+.14*Math.cos(Math.atan2(zz,xx)*10);p.setXYZ(j,xx*r,yy,zz*r)}fruit.geometry.computeVertexNormals();pod.rotation.z=.55;pod.add(L3.cyl(.07,.09,.2,M(0x715235),0,.86,0,12));
  var tablet=K.group(K.sx(6),.14,0);tb.mesh.visible=false;for(var j=0;j<4;j++)for(var k=0;k<3;k++)tablet.add(L3.boite(.48,.14,.4,M(0x513020,{r:.35}),-.78+j*.52,.06,-.46+k*.47));
  K.inspect(pod,1,'Cabosse : côtes longitudinales protégeant les fèves de cacao.');K.geste(fo.g,2,'Mi',5,'Modifier le temps de torréfaction du modèle');K.geste(mo.g,3,'Br',5,'Modifier le broyage');K.inspect(tablet,7,'Tablette moulée en carrés.');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Yq+v.Yr)/200)*20)+4,null,1);q6e.set('température '+v.Yq+' % · remué '+v.Yr+' %');q6h.set(Math.round(c((v.Ys+v.Yt)/200)*20)+4,null,1);q6f.set('moule '+v.Ys+' % · repos '+v.Yt+' %');
    var to=c((v.Te-100)/100*.6+v.Mi/60*.4);fe.set(50,K.mix([184,160,128],[110,72,40],c(v.Mi/60)),1);
    fo.chaleur=c((v.Te-100)/100);fb.set(30,K.mix([180,150,110],[60,36,20],to),1);e1.set('four '+v.Te+' °C · '+v.Mi+' min');
    pa.set(30,K.mix([90,54,32],[50,28,16],c(v.Br/80)),1);mo.pile=1;e2.set('broyage à '+v.Br+' °C');
    cu.set(.5,K.mix([90,54,32],[60,34,20],c(v.Cn/72)));cu.bulles=0;sc.set(Math.round(v.Su/60*40),null,1);e3.set('sucre '+v.Su+' g · conchage '+v.Cn+' h');
    tb.set(1,K.mix([100,60,36],[56,32,18],c(v.Cn/72)),1)}}}});
