/* Labo du vin · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('vin',{mur:0xf0e0e0,bande:0x6a1a3a,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var pl=K.planche(K.sx(0),0,3.6,2.0),ra=K.morceaux({x:K.sx(0),z:0,y:.2,rx:1.0,rz:.6,n:70,geo:'sphere',s:.13,col:0x7a2a6a,seed:3,pile:.3}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  var b1=K.bol(K.sx(1),0,1.5),pr=K.morceaux({x:K.sx(1),z:0,y:.35,rx:.8,rz:.8,n:70,geo:'sphere',s:.13,col:0x7a2a6a,seed:5,pile:.2}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  var cu=K.cuve(K.sx(2),0,1.2,1.7),e2=K.etiq('',K.sx(2),3.2,.6,4.2,.5);
  var to=K.tonneau(K.sx(3),0,1.1,1.8),e3=K.etiq('',K.sx(3),3.2,.6,4.2,.5);
  var b4=K.bocal(K.sx(6),0,.7,1.8),e4=K.etiq('Vin de Cilaos',K.sx(6),3.2,.6,3.2,.5);b4.couvercle(true);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0x8a2a4a,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xb04a6a,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  // Grappe de raisin et pressoir à vis, décor de vigne de montagne.
  var T=K.T,L=K.L3,M=K.M,grappe=new T.Group();grappe.position.set(K.sx(0)-1.25,.25,.65);K.sc.add(grappe);
  for(var row=0;row<5;row++)for(var j=0;j<5-row;j++){var a=j*2.399;var berry=new T.Mesh(new T.SphereGeometry(.12,12,8),M(0x643b66,{r:.65}));berry.position.set(Math.sin(a)*(.34-row*.055),.65-row*.13,Math.cos(a)*(.34-row*.055));grappe.add(berry)}grappe.add(L.tube([[0,.65,0],[.02,.85,0],[.13,.97,0]],.025,M(0x617c3c),10));
  K.geste(grappe,1,'Jv',1,'Observer les raisins au jour suivant');K.inspect(to.g,4,'Fût de bois : douelles maintenues par des cercles.');
  return{maj:function(v){
    q6g.set(Math.round(c((v.Zr+v.Zs)/200)*20)+4,null,1);q6e.set('cépages '+v.Zr+' % · abri '+v.Zs+' %');q6h.set(Math.round(c((v.Zt+v.Zu)/200)*20)+4,null,1);q6f.set('cave '+v.Zt+' % · froid '+v.Zu+' %');
    var ve=c(v.Jv/30),gr=K.mix([140,50,110],[90,26,60],ve);
    ra.set(70,gr,1);e0.set('vendanges au jour '+v.Jv);
    b1.set(.35+c(v.Pr/100)*.35,K.mix([200,120,140],[130,40,70],c(v.Pr/100)));pr.set(Math.round(70*(1-c(v.Pr/100)*.7)),gr,1);e1.set('pressurage '+v.Pr+' %');
    cu.set(.8,K.mix([190,90,110],[120,30,60],c(v.Tv/32)*.4+.4));cu.bulles=c((v.Tv-10)/22);e2.set('fermentation à '+v.Tv+' °C');
    e3.set('repos '+v.Mo+' mois');
    b4.set(.85,[120,30,56])}}}});
