/* Labo du savon · atelier 3D (Kwélafé Production · kwelafeproduction.com) */
Labo3D.atelier('savon',{mur:0xeaf0f4,bande:0x4a8ab8,n:7,build:function(K){
  var c=function(x){return x<0?0:x>1?1:x};
  var gl=K.bocal(K.sx(0)-1.3,0,.6,1.3),gb=K.bol(K.sx(0)+1.3,0,.9),e0=K.etiq('gants et lunettes d’abord',K.sx(0),3.0,.6,4.6,.5);gl.set(.5,[220,230,240]);
  var b1=K.bol(K.sx(1),0,1.4),h1=K.bocal(K.sx(1)+2.3,0,.5,1.3),e1=K.etiq('',K.sx(1),3.0,.6,4.2,.5);h1.set(.7,[232,210,120]);
  var b2=K.bol(K.sx(2),0,1.5),e2=K.etiq('',K.sx(2),3.0,.6,4.2,.5);
  var sh=K.sechoir(K.sx(3),0,3.4,3),pb=K.morceaux({x:K.sx(3),z:0,y:.55,rx:1.2,rz:.3,n:4,geo:'cube',s:.3,sx:1.5,sy:.5,sz:1.0,col:0xf0e8d0,seed:5,plat:true,eps:.7}),e3=K.etiq('',K.sx(3),3.2,.6,4.2,.5);
  var p4=K.planche(K.sx(6),0,3.4,2.0),sv=K.morceaux({x:K.sx(6),z:0,y:.14,rx:.1,rz:.1,n:1,geo:'cube',s:1,sx:1.6,sy:.35,sz:1.0,col:0xf0e8d0,seed:7,plat:true,r:.5}),e4=K.etiq('Savon péi',K.sx(6),3.2,.6,3.0,.5);
  var q6a=K.sx(4),q6b=K.sx(5);K.planche(q6a,0,3.8,2.2);K.planche(q6b,0,3.8,2.2);
  var q6g=K.morceaux({x:q6a,z:0,y:.4,rx:1.1,rz:.6,n:22,geo:'sphere',s:.12,col:0xe8d8b0,seed:301,pile:.3}),q6e=K.etiq('',q6a,3.0,.6,4.2,.5);
  var q6h=K.morceaux({x:q6b,z:0,y:.4,rx:1.1,rz:.6,n:14,geo:'cube',s:.14,col:0xf0e8c8,seed:302,plat:true,eps:.02}),q6f=K.etiq('',q6b,3.0,.6,4.2,.5);
  return{maj:function(v){
    q6g.set(Math.round(c((v.Zn+v.Zo)/200)*20)+4,null,1);q6e.set('soude '+v.Zn+' % · huile '+v.Zo+' %');q6h.set(Math.round(c((v.Zp+v.Zq)/200)*20)+4,null,1);q6f.set('48 h '+v.Zp+' % · cure '+v.Zq+' %');
    var ce=c(v.Ce/8),cr=K.mix([236,222,170],[246,240,224],ce);
    b1.set(.45,[240,226,180]);e1.set('surgras '+v.Su+' % · eau '+v.Ea+' %');
    b2.set(.5,K.mix([240,226,180],[232,214,150],c(v.Ea/40)));e2.set('mélange');
    pb.set(4,cr,1);e3.set('cure '+v.Ce+' semaines');sv.set(1,cr,1)}}}});
