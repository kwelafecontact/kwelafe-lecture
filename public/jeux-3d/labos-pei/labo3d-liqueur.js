/* Labo de la liqueur de vanille · atelier 3D, six stations (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('liqueur',{mur:0xf0e4cc,bande:0x3a2a1a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  /* 1 vanille : planche, gousses */
  K.planche(K.sx(0),0,3.4,1.8);
  var go=K.morceaux({x:K.sx(0),z:0,y:.2,rx:1.0,rz:.5,n:12,geo:'stick',s:.5,col:0x2a1a10,seed:3,pile:.25,plat:true}),e0=K.etiq('',K.sx(0),3.0,.6,4.2,.5);
  /* 2 rhum : bouteille (bocal étroit) et verre doseur */
  var b1=K.bocal(K.sx(1),0,.8,2.0),e1=K.etiq('',K.sx(1),3.2,.6,4.2,.5);
  /* 3 macération : bocal, gousses, thermomètre, placard (lumière) */
  var b2=K.bocal(K.sx(2),0,.8,2.0),g2=K.morceaux({x:K.sx(2),z:0,y:.5,rx:.4,rz:.4,n:12,geo:'stick',s:.55,col:0x2a1a10,seed:5,pile:.8}),e2=K.etiq('',K.sx(2),3.2,.6,4.2,.5);
  var th=new T.Group();th.position.set(K.sx(2)+1.5,0,.2);K.sc.add(th);th.add(L3.cyl(.07,.07,1.6,M(0xd8dde0,{r:.3}),0,.9,0,12));
  var mer=L3.cyl(.045,.045,1,M(0xd03a2a,{r:.4}),0,.2,0,10);th.add(mer);th.add(L3.cyl(.12,.12,.16,M(0xd03a2a,{r:.4}),0,.12,0,12));
  var ag=0,trouble=K.morceaux({x:K.sx(2),z:0,y:.9,rx:.5,rz:.5,n:30,geo:'sphere',s:.04,col:0xc9a86a,seed:8,pile:.6});
  K.ticks.push({tick:function(t){b2.g.rotation.z=ag>0?Math.sin(t*(2+ag*.3))*Math.min(.5,.08+ag*.04):0}});
  /* 4 sucre : marmite de sirop, tas de sucre */
  var m4=K.marmite(K.sx(3),0,1.1,.9),f4=K.feu(K.sx(3),0,1.3),va=K.vapeur(K.sx(3),1.4,0,{h:1.4});
  var su=K.morceaux({x:K.sx(3)+2.2,z:.1,y:.15,rx:.3,rz:.3,n:50,geo:'cube',s:.07,col:0xf6f0e0,seed:7,pile:.25}),e4=K.etiq('',K.sx(3),3.0,.6,4.2,.5);m4.g.position.y=.3;
  /* 5 repos : étagère avec bouteilles */
  K.planche(K.sx(4),0,3.6,1.6);
  var bt=[];for(var i=0;i<3;i++){var b=K.bocal(K.sx(4)-1.0+i*1.0,0,.34,1.3);b.couvercle(true);bt.push(b)}
  var e5=K.etiq('',K.sx(4),3.0,.6,4.2,.5);
  /* 6 bilan : bouteille finie */
  var b6=K.bocal(K.sx(5),0,.9,2.2),e6=K.etiq('Liqueur de vanille',K.sx(5),3.4,.6,3.8,.5);b6.couvercle(true);
  var wood=M(0x93704c,{r:.9}),shelf=new T.Group();shelf.position.set(K.sx(4),.1,-.55);K.sc.add(shelf);shelf.add(L3.boite(3.6,.12,1.1,wood,0,.1,0));shelf.add(L3.boite(3.6,2.0,.07,wood,0,1,-.55));[-1,1].forEach(function(s){shelf.add(L3.boite(.12,2.0,1.1,wood,s*1.75,1,0))});
  K.inspect(go.mesh,1,'Une gousse de vanille séchée est brune, allongée et légèrement ridée.');K.inspect(b2.g,3,'Les gousses et le liquide restent visibles à travers le verre.');
  return{maj:function(v){
    var mo=c(v.Mo/8),col=K.mix([240,226,180],[110,60,20],c(v.Go/12)*.5+mo*.5);
    go.set(Math.round(v.Go/12*12),null,1);e0.set(v.Go+' gousses pour 1 litre'+(v.fen==='f'?', fendues':v.fen==='e'?', entières':''));
    b1.set(.3+c((v.De-30)/30)*.5,[240,228,196]);e1.set('rhum à '+v.De+' °');
    b2.set(.78,col);g2.set(Math.round(v.Go/12*12),null,1);e2.set('macération '+(v.Mo<1?Math.round(v.Mo*4)*7+' jours':(Math.round(v.Mo*10)/10)+' mois')+' · '+v.Te+' °C · '+v.Ag+' secousses par semaine');
    mer.scale.y=.2+c((v.Te-5)/35)*1.1;mer.position.y=.1+mer.scale.y/2;
    ag=v.Ag;trouble.set(v.Ag>9?Math.round((v.Ag-9)*6):0,null,1);
    f4.f=.4;va.on=.4;m4.set(.4,[236,226,190]);su.set(Math.round(v.Su/500*50),null,1);e4.set('sucre '+v.Su+' g'+(v.mom==='a'?' · à la fin':v.mom==='d'?' · au départ':''));
    bt.forEach(function(b,i){b.set(.8,K.mix(col,[80,40,14],c(v.Re/12)*.4+.1))});e5.set('repos '+v.Re+(v.Re>1?' mois':' mois'));
    b6.set(.85,K.mix(col,[80,40,14],.25+c(v.Re/12)*.2))}}}});
