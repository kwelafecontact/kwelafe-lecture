/* Labo de la lentille de Cilaos · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('lentille',{mur:0xe2ece4,bande:0x6a8a5a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  K.planche(K.sx(0),0,3.8,2.6);add(L3.boite(3.4,.3,2.3,M(0x5a3a22,{r:1}),K.sx(0),.27,0));var rows=[];
  for(var i=0;i<12;i++)rows.push(add(L3.boite(3.2,.04,.07,M(0x7a5636,{r:1}),K.sx(0),.44,0)));
  var gr=K.morceaux({x:K.sx(0),z:0,y:.46,rx:1.5,rz:.95,n:50,geo:'sphere',s:.045,col:0xb8c070,seed:3,eps:.01}),e0=K.etiq('',K.sx(0),3.0,.6,4.4,.5);
  var st=[],pl=[],ph=[];for(var j=0;j<4;j++){var h=.35+j*.4;st.push(add(L3.boite(3.4,h,.75,M(0x6a8a3a,{r:1}),K.sx(1),h/2,.95-j*.62)));pl.push(K.morceaux({x:K.sx(1),z:.95-j*.62,y:h+.02,rx:1.5,rz:.3,n:14,geo:'sphere',s:.1,col:0x8ab04a,seed:4+j,eps:.1}));ph.push(h)}
  var mk=new T.Group();K.sc.add(mk);mk.add(L3.cyl(.03,.03,1.1,M(0xeeeeee),0,.55,0,8));var fg=L3.boite(.5,.3,.03,M(0x4aa04a),.27,1.0,0);mk.add(fg);var eau=add(L3.boite(1,.03,.3,M(0x6aa8d8,{a:.7}),K.sx(1),.04,1.45)),e1=K.etiq('',K.sx(1),3.0,.6,4.4,.5);
  var dr=add(L3.boite(3.2,.03,2.2,M(0xf0e8d0,{r:1}),K.sx(2),.17,0)),tas=K.morceaux({x:K.sx(2)-.8,z:0,y:.25,rx:.7,rz:.5,n:30,geo:'cube',s:.1,sx:14,sy:.3,sz:.3,col:0x7a9a40,seed:6,pile:.2,eps:.03}),gol=new T.Group();gol.position.set(K.sx(2)-.8,1.4,0);K.sc.add(gol);gol.add(L3.cyl(.05,.05,2.4,M(0xb8a050),0,0,0,8));
  var bo2=K.bol(K.sx(2)+1.4,.5,.9),e2=K.etiq('',K.sx(2),3.0,.6,4.4,.5),bat=0;K.ticks.push({tick:function(t){gol.rotation.z=1.2+(bat?Math.abs(Math.sin(t*4))*-.6:0);gol.position.y=1.2+(bat?Math.abs(Math.sin(t*4))*.35:0)}});
  var bo3=K.bol(K.sx(5),0,1.5),gl=K.morceaux({x:K.sx(5)+2.2,z:.3,y:.17,rx:.5,rz:.4,n:12,geo:'sphere',s:.05,col:0xd8e0a0,seed:8,plat:true,eps:.01}),cai=K.morceaux({x:K.sx(5)+2.2,z:.3,y:.17,rx:.5,rz:.4,n:10,geo:'sphere',s:.07,col:0x8a8a86,seed:9,plat:true,eps:.01}),e3=K.etiq('Lentilles de Cilaos',K.sx(5),3.0,.6,3.8,.5);
  var z3=K.sx(3),z4=K.sx(4);K.planche(z3,0,3.8,2.2);K.planche(z4,0,3.8,2.2);
  var zb3=K.bol(z3,0,1.2),zl3=K.morceaux({x:z3,z:0,y:.35,rx:.6,rz:.6,n:30,geo:'sphere',s:.08,col:0x8a7a4a,seed:101,pile:.3}),zv3=K.vapeur(z3,.9,0,{h:1.0,large:.8,a:.2}),ze4=K.etiq('',z3,3.0,.6,4.2,.5);
  var zr4=K.bol(z4-1.2,0,.8),zg4=K.bol(z4+1.2,0,.8),zrr=K.morceaux({x:z4-1.2,z:0,y:.35,rx:.4,rz:.4,n:30,geo:'sphere',s:.07,col:0xf6f0e0,seed:102,pile:.3}),zll=K.morceaux({x:z4+1.2,z:0,y:.35,rx:.4,rz:.4,n:24,geo:'sphere',s:.07,col:0x8a7a4a,seed:103,pile:.3}),ze5=K.etiq('',z4,3.0,.6,4.2,.5);
  var plant=K.group(K.sx(1)+2.35,.12,.55);
  for(var j=0;j<5;j++){var a=j*1.25;K.fil(plant,[[0,0,0],[Math.cos(a)*.2,.4,Math.sin(a)*.2],[Math.cos(a)*.45,.86,Math.sin(a)*.45]],.018,0x67854c);
    for(var k=0;k<4;k++){var q=.2+k*.13,x=Math.cos(a)*q,z=Math.sin(a)*q;for(var side of [-1,1]){var m=K.ell(plant,x+Math.sin(a)*side*.09,.3+k*.14,z+Math.cos(a)*side*.09,.095,.023,.052,0x8da260);m.rotation.y=a}}
    K.ell(plant,Math.cos(a)*.37,.73,Math.sin(a)*.37,.09,.16,.04,0xbdaf6c)}
  K.inspect(plant,2,'Lentille : tiges fines, feuilles à petites folioles et courtes gousses.');K.geste(rows[3],1,'Li',1,'Modifier l’écartement des lignes');K.geste(eau,2,'Ea',5,'Modifier la quantité d’eau dans la simulation');K.inspect(gl.mesh,6,'Grains lenticulaires, triés après récolte.');
  return{maj:function(v){
    zl3.set(30,K.mix([150,130,80],[110,90,50],c(v.Cq/90)),1);zv3.on=c((v.Cq-10)/60);ze4.set('trempage '+v.Tz+' h · cuisson '+v.Cq+' min');zrr.set(Math.round(c(v.Rz/100)*30)+2,null,1);zll.set(24,null,1);ze5.set('riz '+v.Rz+' % · rougail '+v.Rg+' %');
    var sp=v.Li*.035;rows.forEach(function(r,i){var z=-1.0+i*sp;r.visible=z<=1.0;r.position.z=z});gr.set(Math.round(10+(v.Pr<=3?30:10)),null,1);e0.set('semis de '+['janv.','févr.','mars','avril','mai','juin','juil.','août','sept.','oct.','nov.','déc.'][v.Se-1]+' · lignes à '+v.Li+' cm');
    var ix=Math.min(3,Math.max(0,Math.floor((v.Al-600)/1000*3.99)));mk.position.set(K.sx(1)-1.2,ph[ix],.95-ix*.62);var cl=c(1-Math.abs(v.Al-1200)/500);K.rgb(fg.material,K.mix([220,120,40],[74,160,74],cl));eau.scale.x=2.4*c(v.Ea/100)+.1;eau.position.x=K.sx(1)-1.2+eau.scale.x/2;e1.set('terrasse à '+v.Al+' m · eau '+v.Ea+' %');
    var m=c((v.Mt-50)/50);tas.set(30,K.mix([120,165,70],[205,185,100],m),1);bat=1;bo2.set(c(v.Mt<=100?.2+plat2(v.Mt)*.5:.2),[200,215,150]);e2.set('récolte à '+v.Mt+' % de maturité');
    bo3.set(.6,[200,215,150]);var pr=v.Tr/100;gl.set(12,null,1);cai.set(Math.round((1-pr)*10),null,1);e3.set(pr>.8?'Lentilles de Cilaos, lot propre':'Lentilles de Cilaos, à trier')}}}});
function plat2(x){return x>=85&&x<=95?1:Math.exp(-Math.pow((x<85?85-x:x-95)/12,2))}
