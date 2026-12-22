/* Labo du four à chaux · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('chaux',{mur:0xefe8da,bande:0x6a6f76,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};
  function add(m){K.sc.add(m);return m}
  var bas=M(0x3a3f44,{r:.9});
  function four(i){var x=K.sx(i);add(L3.cyl(1.0,1.35,2.6,bas,x,1.3,0,28));var tete=add(L3.cyl(1.05,1.0,.2,M(0x2a2e33,{r:.9}),x,2.7,0,28));
    add(L3.boite(1.4,.12,1.0,M(0x6a5a46,{r:.9}),x-2.2,1.2,0)).rotation.z=.5;
    add(L3.boite(1.0,.9,.3,M(0x15110e,{r:.9}),x,.5,1.25));return x}
  var x0=four(0),co=K.morceaux({x:x0,z:0,y:2.78,rx:.8,rz:.8,n:70,geo:'cube',s:.15,col:0xf2efe6,seed:3,eps:.1}),bo=K.morceaux({x:x0,z:0,y:2.9,rx:.7,rz:.7,n:30,geo:'stick',s:.12,col:0x8a5a2a,seed:5,eps:.1}),e0=K.etiq('',x0,3.9,.6,4.6,.5);
  var x1=four(1),fe=K.feu(x1,1.5,1.0),va=K.vapeur(x1,2.9,0,{h:1.8,couleur:0x8a8a8a,large:1.8}),glow=add(new T.Mesh(new T.CircleGeometry(.9,24),new T.MeshStandardMaterial({color:0x2a1a10,emissive:0xff5a1a,emissiveIntensity:0})));glow.rotation.x=-Math.PI/2;glow.position.set(x1,2.82,0);
  var e1=K.etiq('',x1,3.9,.6,4.6,.5);
  var bol=K.bol(K.sx(2),0,1.3),vap2=K.vapeur(K.sx(2),.8,0,{h:1.4,large:1.4}),mot=K.morceaux({x:K.sx(2)+1.9,z:.1,y:.1,rx:.7,rz:.6,n:20,geo:'cube',s:.18,col:0xf4f2ec,seed:8,plat:true,eps:.05}),g1=add(L3.boite(.5,.1,.35,M(0x2a6a8a),K.sx(2)-2.2,.2,.4)),g2=add(L3.boite(.5,.1,.35,M(0x2a6a8a),K.sx(2)-2.2,.2,-.2)),e2=K.etiq('',K.sx(2),3.1,.6,4.6,.5);
  var mu=new T.Group();mu.position.set(K.sx(5),0,0);K.sc.add(mu);var br=[];for(var r=0;r<4;r++)for(var k=0;k<5;k++){var b=L3.boite(.66,.3,.5,M(0xe6dccb,{r:.9}),-1.7+k*.7+(r%2)*.35,.2+r*.32,0);mu.add(b);br.push(b)}
  var mo2=K.mortier(K.sx(5)+2.4,.9,.7),e3=K.etiq('',K.sx(5),3.1,.6,4.6,.5);
  var z3=K.sx(3),z4=K.sx(4);K.planche(z3,0,3.8,2.2);K.planche(z4,0,3.8,2.2);
  var zg=K.morceaux({x:z3,z:0,y:.4,rx:1.1,rz:.6,n:18,geo:'sphere',s:.12,col:0xe8e0d0,seed:241,pile:.3}),ze4=K.etiq('',z3,3.0,.6,4.2,.5);
  var zh=K.morceaux({x:z4,z:0,y:.4,rx:1.1,rz:.6,n:16,geo:'cube',s:.14,col:0xf0f0ea,seed:242,plat:true,eps:.02}),ze5=K.etiq('',z4,3.0,.6,4.2,.5);
  for(var xx of [x0,x1]){var gg=K.group(xx,0,0);for(var row=0;row<8;row++){var yy=.25+row*.30,rad=1.36-yy*.13;for(var j=0;j<15;j++){var a=j*Math.PI*2/15+row*.19;if(row<3&&Math.abs(Math.cos(a))<.32&&Math.sin(a)>0)continue;var rock=new T.Mesh(new T.DodecahedronGeometry(.22,0),M([0x55534d,0x403f3c,0x67625a][(j+row)%3]));rock.scale.set(1.05,.72,.75);rock.rotation.y=a;rock.position.set(Math.cos(a)*rad,yy,Math.sin(a)*rad);gg.add(rock)}}K.inspect(gg,xx===x0?1:2,'Four historique en maçonnerie. Les coraux vivants sont à préserver ; cette scène est exclusivement patrimoniale.');}
  K.inspect(mu,6,'Maçonnerie : mortier de chaux historique, présenté sous forme de maquette.');K.inspect(bol.g,3,'Bassin de démonstration ; ne pas reproduire cette transformation chimique.');
  return{maj:function(v){
    zg.set(Math.round(c((v.Zm+v.Zj)/100)*20)+4,null,1);ze4.set('mortier '+v.Zm+' % · jus '+v.Zj+' %');zh.set(Math.round(c((v.Zv+v.Zp)/100)*20)+4,null,1);ze5.set('visite '+v.Zv+' % · lagon '+v.Zp+' %');
    var cn=Math.round(v.Co*1.7);co.set(cn,null,.7+v.Tb*.09);bo.set(Math.round(v.Bo*1.0),null,1);e0.set(v.Co+' paniers de corail · '+v.Bo+' fagots');
    var ch=c(v.Fe/100*(.4+.7*v.Ai/100));fe.f=ch;va.on=c(ch*1.2);glow.material.emissiveIntensity=ch*2.4;e1.set('chaleur '+Math.round(ch*100)+' % · '+v.Du+' h');
    bol.set(.2+c(v.Ea/100)*.5,K.mix([240,238,228],[170,200,215],c(v.Ea/100)));vap2.on=c(1-v.Re/20)*c(v.Ea/60);mot.set(Math.round(c(v.Re/15)*20),null,1);g1.visible=g2.visible=v.Pr>50;e2.set('eau '+v.Ea+' % · repos '+v.Re+(v.Re>1?' jours':' jour'));
    var q=c((v.Re/15+c(v.Ea/70)+v.Pr/100)/3);br.forEach(function(b,i){b.visible=i<Math.round(q*20)});mo2.pile=q>.7?1:0;e3.set('Mortier de chaux')}}}});
