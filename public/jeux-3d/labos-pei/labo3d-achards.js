/* Labo des achards · atelier 3D (Kwélafé Production · kwelafeproduction.com) : planche, marmite, bol d'épices, huile et vinaigre, bocal. */
Labo3D.atelier('achards',{mur:0xfbf0c8,bande:0xc89a1a,n:6,
build:function(K){
  var pl=K.planche(K.sx(0),0.2,3.4,1.8),
  chou=K.morceaux({x:K.sx(0)-.7,z:.2,y:.13,rx:.8,rz:.5,n:34,geo:'cube',s:.16,sy:.25,col:0xe4efc4,seed:3,pile:.2}),
  car=K.morceaux({x:K.sx(0)+.7,z:.2,y:.14,rx:.7,rz:.55,n:26,geo:'stick',s:.2,col:0xe8761a,seed:5,pile:.15}),
  har=K.morceaux({x:K.sx(0),z:.55,y:.14,rx:.9,rz:.3,n:22,geo:'stick',s:.22,col:0x3a8a2a,seed:9,pile:.1}),
  fv=K.morceaux({x:K.sx(0)+1.0,z:-.3,y:.2,rx:.4,rz:.3,n:10,geo:'sphere',s:.16,col:0xb8c84a,seed:11}),
  e0=K.etiq('chou, carotte, haricots verts ?',K.sx(0),3.0,.6,4.6,.5);
  var feu=K.feu(K.sx(1),0,1.3),ma=K.marmite(K.sx(1),0,1.1,1.3),vap=K.vapeur(K.sx(1),1.6,0,{h:1.6}),
  lm=K.morceaux({x:K.sx(1),z:0,y:.9,rx:.8,rz:.8,n:70,geo:'stick',s:.16,col:0xd8d890,seed:13,eps:.12}),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);
  ma.g.position.y=.3;lm.mesh.position.y=.3;
  var bo=K.bol(K.sx(2),0,1.5),epi=K.morceaux({x:K.sx(2),z:0,y:.38,rx:1.0,rz:1.0,n:80,geo:'stick',s:.14,col:0xdcc01a,seed:17,pile:.15}),
  pim=K.morceaux({x:K.sx(2)+.1,z:.1,y:.55,rx:.9,rz:.7,n:10,geo:'stick',s:.22,col:0xc81a1a,seed:19,eps:.2}),
  ail=K.morceaux({x:K.sx(2),z:0,y:.5,rx:.9,rz:.8,n:20,geo:'sphere',s:.1,col:0xf2ecd0,seed:23}),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var hu=K.bocal(K.sx(3)-1.5,.2,.6,1.5),vi=K.bocal(K.sx(3)+1.5,.2,.6,1.5),bo4=K.bol(K.sx(3),.1,1.0),
  ep4=K.morceaux({x:K.sx(3),z:.1,y:.4,rx:.7,rz:.7,n:50,geo:'stick',s:.13,col:0xdcc01a,seed:29,pile:.1}),e3=K.etiq('',K.sx(3),3.0,.6,4.2,.5);
  var jar=K.bocal(K.sx(5),0,1.0,2.4),jp=K.morceaux({x:K.sx(5),z:0,y:.4,rx:.8,rz:.8,n:90,geo:'stick',s:.16,col:0xdcc01a,seed:31,eps:1.6}),e4=K.etiq('Achards péi',K.sx(5),3.4,.6,3.0,.5);
  jar.couvercle(false);
  var sx4=K.sx(4);K.planche(sx4,0,3.8,2.2);var bj=K.bol(sx4-1.1,0,.9),pa=K.bol(sx4+1.1,0,.7),lg=K.morceaux({x:sx4-1.1,z:0,y:.3,rx:.5,rz:.5,n:16,geo:'cube',s:.12,col:0xe8a81a,seed:81,pile:.3}),e5=K.etiq('',sx4,3.0,.6,4.2,.5);
  K.geste(pl.g,1,'Ra',-1,'Affiner la découpe des légumes');K.geste(ma.g,2,'Cu',1,'Poursuivre la cuisson des légumes');K.geste(hu.g,4,'Hu',10,'Ajouter de l’huile');K.geste(vi.g,4,'Vi',10,'Ajouter du vinaigre');
  var knife=K.L3.boite(.85,.04,.16,K.M(0xb9c0c2,{m:.85,r:.35}),K.sx(0)+.7,.17,.95);K.sc.add(knife);K.sc.add(K.L3.boite(.38,.09,.15,K.M(0x694b30),K.sx(0)+1.3,.19,.95));K.geste(knife,1,'Ra',-1,'Couper plus finement');
  return{maj:function(v,k,t){
    lg.set(16,null,1);e5.set(v.Jm+' j · portion '+v.Sv+' g');
    var cur=v.mel;
    var n=cur?1:0,sz=.5+v.Ra/10*.9;chou.set(n*34,null,sz);car.set(n*26,null,sz);har.set(n*22,null,sz);fv.set(cur==='fv'?10:0,null,1);
    e0.set(cur?(cur==='fv'?'avec fruits verts':'chou, carotte, haricots'):'chou, carotte, haricots verts ?');
    var tcu=v.Cu/20,mou=K.mix([228,232,140],[200,180,90],tcu);
    feu.f=v.Cu>0?.7:0;vap.on=v.Cu>0?.4+tcu*.5:0;ma.set(.6,K.mix([232,232,170],[200,190,110],v.Se/40));lm.set(cur?70*clamp01(.4+tcu):0,mou,1);
    e1.set(v.Se+' g de sel · '+v.Cu+' min');
    var yel=K.mix([240,230,120],[222,150,20],clamp01(v.Cr/12));bo.set(.55,yel);epi.set(70,yel,1);pim.set(v.Pi,null,1);ail.set(Math.round(v.Gi/3),null,1);e2.set('curcuma '+v.Cr+' g · piment '+v.Pi);
    hu.set(v.Hu/200,[232,190,40]);vi.set(v.Vi/200,[230,230,200]);bo4.set(.5,yel);ep4.set(50,yel,1);e3.set('huile '+v.Hu+' · vinaigre '+v.Vi+' ml');
    jar.set(.8,K.mix([240,230,160],yel,.5));jp.set(90,yel,1);
  }};
  function clamp01(x){return x<0?0:x>1?1:x}
}});
