/* Labo de la pêche aux bichiques · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('bichique',{mur:0xe6f1f2,bande:0x2e7a8a,n:6,build:function(K){
  var T=K.T,L3=K.L3,M=K.M,c=function(x){return x<0?0:x>1?1:x};function add(m){K.sc.add(m);return m}
  function table(i){var x=K.sx(i);add(L3.boite(4.4,.3,2.8,M(0x9a8460,{r:.9}),x,.15,0));return x}
  function riv(i){var x=table(i);add(L3.boite(4.0,.08,1.6,new T.MeshStandardMaterial({color:0x5aa0b0,roughness:.1,transparent:true,opacity:.85}),x,.34,0));return x}
  var x0=riv(0),x1=riv(1),x2=riv(2),x3=table(5);
  var lune=add(new T.Mesh(new T.SphereGeometry(.45,16,12),new T.MeshBasicMaterial({color:0xffd24a}))),e0=K.etiq('',x0,3.2,.6,4.6,.5);
  var mer=add(L3.boite(1.8,.06,2.4,new T.MeshStandardMaterial({color:0x2e6a9a,roughness:.1}),x1+1.0,.36,0)),hom=add(L3.cyl(.18,.18,.9,M(0xc84a3a),x1,.9,.6,10)),e1=K.etiq('',x1,3.2,.6,4.6,.5);
  var vv=[];for(var i=0;i<6;i++)vv.push(add(L3.cyl(.18,.12,.7,M(0xb89a58),x2-1.5+i*.55,.55,-.2,10)));var sac=K.morceaux({x:x2,z:.7,y:.4,rx:.6,rz:.2,n:50,geo:'sphere',s:.07,col:0xf4f0e0,seed:3,pile:true,eps:.02}),e2=K.etiq('',x2,3.2,.6,4.6,.5);
  var pl=add(L3.boite(2.4,1.4,.1,M(0x5a8a4a),x3,1.3,0)),e3=K.etiq('',x3,3.2,.6,4.6,.5);
  var s3=table(3),s4=table(4);
  var bb3=K.morceaux({x:s3,z:0,y:.5,rx:1.4,rz:.6,n:30,geo:'sphere',s:.07,col:0xc8d8d8,seed:105,plat:true,eps:.02}),e4=K.etiq('',s3,3.0,.6,4.6,.5);
  var eau4=add(L3.boite(3.6,.08,1.6,new T.MeshStandardMaterial({color:0x5aa0b0,roughness:.1,transparent:true,opacity:.85}),s4,.34,0)),e5=K.etiq('',s4,3.0,.6,4.6,.5);
  vv.forEach(function(m){m.visible=false});var cages=[];
  for(var i=0;i<6;i++){var cage=K.group(x2-1.5+i*.55,.57,-.2);cage.rotation.x=Math.PI/2;for(var j=0;j<7;j++)K.torus(cage,.19-j*.013,.012,0,0,-.32+j*.10,0x8c7852,false);
    for(var j=0;j<12;j++){var a=j*Math.PI/6;K.fil(cage,[[Math.cos(a)*.19,Math.sin(a)*.19,-.32],[Math.cos(a)*.11,Math.sin(a)*.11,.28]],.009,0xc0ad7b)}cages.push(cage);K.inspect(cage,3,'Vouve : nasse traditionnelle. La migration des cabots dépend de passages libres.');}
  var school=K.group(s3,.49,0);for(var i=0;i<18;i++){var x=-1.5+(i%6)*.49,z=-.48+Math.floor(i/6)*.45;K.ell(school,x,0,z,.13,.025,.035,0xb6c9c4);var tail=K.ell(school,x-.13,0,z,.045,.017,.065,0x869d99)}
  K.ticks.push({tick:function(t){school.position.x=s3+Math.sin(t*.8)*.16}});
  K.inspect(school,4,'Les alevins remontent vers les rivières. Le maintien de leur migration protège ces espèces menacées.');K.geste(eau4,5,'Eq',5,'Améliorer la qualité de l’eau dans la simulation.');
  return{maj:function(v){
    bb3.set(Math.round(c((v.Lv+v.Ps)/200)*30)+3,null,1);e4.set('descente '+v.Lv+' % · montée '+v.Ps+' %');K.rgb(eau4.material,K.mix([120,110,70],[90,160,176],c((v.Eq+v.Pc)/200)));e5.set('eau claire '+v.Eq+' % · obstacles évités '+v.Pc+' %');
    var ok=v.Mo>=9||v.Mo<=2;lune.position.set(x0+1.4,v.Nu?2.3:2.6,-.6);K.rgb(lune.material,v.Nu?[240,240,220]:[255,210,70]);e0.set((ok?'saison ouverte':'saison fermée')+' · '+(v.Nu?'nuit':'jour'));
    hom.position.x=x1+1.2-c(v.Di/400)*2.4;e1.set(v.Di+' m · canal '+(v.Cl?'pris':'libre'));
    for(var i=0;i<6;i++)cages[i].visible=i<v.Vo;sac.set(Math.round(c(v.Kg/6)*50),null,1);e2.set(v.Vo+(v.Vo>1?' vouves':' vouve')+' · '+v.Kg+' kg');
    K.rgb(pl.material,v.Ve?[200,90,70]:[90,140,74]);e3.set('Règles : '+(v.Ve?'vente interdite':'pêche mesurée'))}}}});
