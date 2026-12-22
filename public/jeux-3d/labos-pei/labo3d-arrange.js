/* Labo du rhum arrangé · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('arrange',{mur:0xf6e8c4,bande:0xa83a2a,n:7,build:function(K){
  var c01=function(x){return x<0?0:x>1?1:x};
  var b0=K.bocal(K.sx(0),0,.7,1.8),e0=K.etiq('rhum blanc',K.sx(0),3.0,.6,3.0,.5);b0.set(.75,[240,230,200]);
  var pl=K.planche(K.sx(1),0,3.4,1.8),fr=K.morceaux({x:K.sx(1),z:0,y:.2,rx:1.2,rz:.6,n:40,geo:'sphere',s:.2,col:0xe8a02a,seed:4,pile:.35}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  var b2=K.bocal(K.sx(2),0,.8,2.0),f2=K.morceaux({x:K.sx(2),z:0,y:.5,rx:.45,rz:.45,n:36,geo:'sphere',s:.2,col:0xe8a02a,seed:6,pile:1.0}),e2=K.etiq('',K.sx(2),3.2,.6,4.2,.5);
  var b3=K.bocal(K.sx(3),0,.8,2.0),f3=K.morceaux({x:K.sx(3),z:0,y:.5,rx:.45,rz:.45,n:36,geo:'sphere',s:.2,col:0xd89020,seed:8,pile:1.0}),su=K.morceaux({x:K.sx(3)+1.6,z:.1,y:.15,rx:.4,rz:.4,n:60,geo:'cube',s:.09,col:0xf4ecd8,seed:10,pile:.35}),e3=K.etiq('',K.sx(3),3.2,.6,4.2,.5);
  var b4=K.bocal(K.sx(6),0,.9,2.2),f4=K.morceaux({x:K.sx(6),z:0,y:.5,rx:.5,rz:.5,n:36,geo:'sphere',s:.2,col:0xc07818,seed:12,pile:1.2}),e4=K.etiq('Rhum arrangé',K.sx(6),3.4,.6,3.2,.5);b4.couvercle(true);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xe8b040,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xc88a30,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  var c=c01;var T=K.T,L=K.L3,M=K.M;
  // Fruits et épices dans un atelier familial, lecture du bocal.
  var spice=new T.Group();spice.position.set(K.sx(1)+1.25,.2,.6);K.sc.add(spice);for(var j=0;j<4;j++){var a=j*.3;spice.add(L.tube([[-.25,0,a*.12],[0,.03,a*.12],[.35,.01,a*.12]],.035,M(0x4d3021,{r:.9}),12))}
  K.inspect(spice,2,'Gousses et épices font partie du patrimoine culinaire réunionnais.');K.inspect(b2.g,3,'Le bocal permet d’observer les changements de couleur au fil du temps.');
  return{maj:function(v,k){
    q6g.set(Math.round(c((v.Zf+v.Zg)/200)*20)+4,null,1);q6e.set('épices '+v.Zf+' % · vanille '+v.Zg+' %');q6h.set(Math.round(c((v.Zh+v.Zi)/200)*20)+4,null,1);q6f.set('temps '+v.Zh+' % · goût '+v.Zi+' %');
    var nb=Math.round(v.Fr/800*36),mo=c01(v.Mo/8),col=K.mix([240,226,170],[170,90,20],mo*.9+c01(v.Tp/35)*.1);
    fr.set(Math.round(v.Fr/800*40),null,1);e1.set(v.Fr+' g de fruits');
    b2.set(.8,col);f2.set(nb,K.mix([232,160,42],[160,110,50],mo),1);e2.set(v.Mo<1?Math.round(v.Mo*4)*7+' jours':'macération '+(Math.round(v.Mo*10)/10)+' mois');
    b3.set(.82,K.mix(col,[190,110,30],c01(v.Sg/250)*.4));f3.set(nb,K.mix([216,144,32],[150,100,40],mo),1);su.set(Math.round(v.Sg/250*60),null,1);e3.set(v.Sg+' g de sucre');
    b4.set(.85,K.mix(col,[150,70,10],.3));f4.set(nb,K.mix([192,120,24],[140,90,40],mo),1)}}}});
