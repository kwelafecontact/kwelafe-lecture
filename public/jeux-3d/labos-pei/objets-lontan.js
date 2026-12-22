/* Labo des objets lontan en 2,5D : moteur de maillage (formes tournées, prismes, éclairage, tri en profondeur),
   vue éclatée, rotation au doigt, et cinq objets aux mesures réelles (en cm). Atelier explicatif : ni score, ni niveaux, ni récompense.
   Chaque fait est marqué « source » ou « repère à valider » dans les textes de l'onglet Pourquoi ?. */
(function(){
var L=Labo,$=L.$,clamp=L.clamp,snd=L.snd;
var sc0=L.fit($('cv')),cv=$('cv');
function fr(v,d){return v.toFixed(d==null?1:d).replace('.',',')}
function rgb(c,k,a){k=k==null?1:k;return 'rgba('+Math.round(clamp(c[0]*k,0,255))+','+Math.round(clamp(c[1]*k,0,255))+','+Math.round(clamp(c[2]*k,0,255))+','+(a==null?1:a)+')'}
function sat(x){return clamp(x,0,1)}

/* ---------- Vue 2,5D ---------- */
var V={z:1,py:0,yaw:-.55,pitch:.42,E:0,s:10,cx:0,gy:0,w:0,h:0,items:[],pick:null,cy:1,sy:0,cp:1,sp:0};
function trig(){V.cy=Math.cos(V.yaw);V.sy=Math.sin(V.yaw);V.cp=Math.cos(V.pitch);V.sp=Math.sin(V.pitch)}
function P(x,y,z){var xr=x*V.cy+z*V.sy,zr=-x*V.sy+z*V.cy;return [V.cx+xr*V.s,V.gy-y*V.cp*V.s+zr*V.sp*V.s,zr]}
var ctx,T=0;

/* ---------- Petits outils de vecteurs ---------- */
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
function neg(a){return [-a[0],-a[1],-a[2]]}

/* ---------- Matières : couleur, brillance, face intérieure ---------- */
var M={bois:{c:[128,84,48],veine:1,ks:.14,sh:14},noyer:{c:[108,66,38],veine:1,ks:.24,sh:18},boisClair:{c:[190,142,94],veine:1,ks:.12,sh:12},
 fonte:{c:[58,60,66],ks:.42,sh:24},fer:{c:[128,132,140],ks:.55,sh:30},laiton:{c:[210,162,72],ks:.85,sh:34,cb:[116,74,36]},
 cuivre:{c:[188,106,62],ks:.65,sh:30},verre:{c:[172,214,230],ks:.9,sh:50,a:.2},tissu:{c:[232,226,206],ks:0,sh:5},
 noir:{c:[30,30,34],ks:.2,sh:20},ombre:{c:[16,12,10],ks:0,sh:5},disque:{c:[26,26,30],ks:.6,sh:26},feutre:{c:[46,94,66],ks:0,sh:5},
 rouge:{c:[190,48,44],ks:.15,sh:12},email:{c:[242,238,224],ks:.3,sh:20},cafe:{c:[92,58,34],ks:.1,sh:10},poudre:{c:[74,44,26],ks:0,sh:5},
 petrole:{c:[222,176,70],ks:.55,sh:30},cadre:{c:[168,128,84],veine:1,ks:.15,sh:12}};
function brasier(r,g,b){return {c:[r,g,b],emis:true}}

/* ---------- Transformations empilées (décalage de l'éclaté, rotations autour d'une charnière) ---------- */
var XFS=[];
function tp(p){for(var i=XFS.length-1;i>=0;i--)p=XFS[i][0](p);return p}
function tn(n){for(var i=XFS.length-1;i>=0;i--)n=XFS[i][1](n);return n}
function mv(a,b,c,fn){XFS.push([function(p){return [p[0]+a,p[1]+b,p[2]+c]},function(n){return n}]);fn();XFS.pop()}
function rot(pv,ax,ang,fn){ax=norm(ax);var c=Math.cos(ang),s=Math.sin(ang),x=ax[0],y=ax[1],z=ax[2],t=1-c;
  var R=[[t*x*x+c,t*x*y-s*z,t*x*z+s*y],[t*x*y+s*z,t*y*y+c,t*y*z-s*x],[t*x*z-s*y,t*y*z+s*x,t*z*z+c]];
  function ap(v){return [R[0][0]*v[0]+R[0][1]*v[1]+R[0][2]*v[2],R[1][0]*v[0]+R[1][1]*v[1]+R[1][2]*v[2],R[2][0]*v[0]+R[2][1]*v[1]+R[2][2]*v[2]]}
  XFS.push([function(p){var q=ap(sub(p,pv));return [pv[0]+q[0],pv[1]+q[1],pv[2]+q[2]]},ap]);fn();XFS.pop()}

/* ---------- Liste des faces et des dessins à trier ---------- */
var FL=[],CURP=null;
function face(pts,n,m,o){var q=[],i;for(i=0;i<pts.length;i++)q.push(tp(pts[i]));if(o&&o.n0)o={dbl:o.dbl,k:o.k,bias:o.bias,n0:tn(o.n0),n1:tn(o.n1)};FL.push({p:q,n:tn(n),m:m,o:o||null,pc:CURP})}
function op(pt,fn,n,key){FL.push({w:tp(pt),fn:fn,n:n?tn(n):null,key:key,pc:CURP})}
function nrm4(p,ref,away){var n=norm(cross(sub(p[2],p[0]),sub(p[3],p[1]))),c=[(p[0][0]+p[1][0]+p[2][0]+p[3][0])/4,(p[0][1]+p[1][1]+p[2][1]+p[3][1])/4,(p[0][2]+p[1][2]+p[2][2]+p[3][2])/4];
  return ((dot(n,sub(c,ref))<0)===!!away)?neg(n):n}

/* Forme tournée : profil [[rayon, hauteur(, éclat)], ...] parcouru du bas vers le haut, côté extérieur */
function basis(d){d=norm(d);var a=Math.abs(d[1])<.9?[0,1,0]:[1,0,0],u=norm(cross(a,d)),w=cross(d,u);return [u,w,d]}
function lathe(prof,o){
  var at=o.at||[0,0,0],B=basis(o.axis||[0,1,0]),u=B[0],w=B[1],d=B[2],seg=o.seg||32,m=o.m,j,i,q,SN=[];
  function pt(r,y,t){var c=Math.cos(t)*r,s=Math.sin(t)*r;return [at[0]+u[0]*c+w[0]*s+d[0]*y,at[1]+u[1]*c+w[1]*s+d[1]*y,at[2]+u[2]*c+w[2]*s+d[2]*y]}
  function nw(nr,ny,t){var c=Math.cos(t),s=Math.sin(t);return [u[0]*nr*c+w[0]*nr*s+d[0]*ny,u[1]*nr*c+w[1]*nr*s+d[1]*ny,u[2]*nr*c+w[2]*nr*s+d[2]*ny]}
  for(j=0;j<prof.length-1;j++){var dr=prof[j+1][0]-prof[j][0],dy=prof[j+1][1]-prof[j][1],Ln=Math.hypot(dr,dy);SN.push(Ln<1e-6?null:[dy/Ln,-dr/Ln])}
  /* normale lissée à un point du profil : moyenne avec le segment voisin si l'angle est doux, sinon arête vive */
  function lis(j,v){var a=SN[j],b=SN[v];if(!b||a[0]*b[0]+a[1]*b[1]<.74)return a;var x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y)||1;return [x/l,y/l]}
  for(j=0;j<prof.length-1;j++){if(!SN[j])continue;
    var a=prof[j],b=prof[j+1],nA=lis(j,j-1),nB=lis(j,j+1),cs=nA[0]*nB[0]+nA[1]*nB[1],Q=cs>.995?1:cs>.93?2:3;
    for(q=0;q<Q;q++){var f0=q/Q,f1=(q+1)/Q,fm=(f0+f1)/2,r0=a[0]+(b[0]-a[0])*f0,y0=a[1]+(b[1]-a[1])*f0,r1=a[0]+(b[0]-a[0])*f1,y1=a[1]+(b[1]-a[1])*f1,
        nr=nA[0]+(nB[0]-nA[0])*fm,ny=nA[1]+(nB[1]-nA[1])*fm,ll=Math.hypot(nr,ny)||1;nr/=ll;ny/=ll;
      for(i=0;i<seg;i++){var t0=i*6.2832/seg,t1=(i+1)*6.2832/seg;
        face([pt(r0,y0,t0),pt(r0,y0,t1),pt(r1,y1,t1),pt(r1,y1,t0)],nw(SN[j][0],SN[j][1],(t0+t1)/2),m,{dbl:o.dbl,k:a[2]||1,bias:o.bias||0,n0:nw(nr,ny,t0),n1:nw(nr,ny,t1)})}}}
}
/* Boîte : centre (x,z), base y. o.b = biais de tri par face [+z,+x,-z,-x,+y,-y] */
function boxM(x,y,z,w,h,d,m,o){var x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,y1=y+h,b=(o&&o.b)||[0,0,0,0,0,0],f=function(i){return {bias:b[i],back:o&&o.back}};
  face([[x0,y,z1],[x1,y,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],m,f(0));
  face([[x1,y,z1],[x1,y,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],m,f(1));
  face([[x1,y,z0],[x0,y,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],m,f(2));
  face([[x0,y,z0],[x0,y,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],m,f(3));
  face([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],m,f(4));
  face([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,-1,0],m,f(5))}
function cen(poly){var x=0,z=0;poly.forEach(function(p){x+=p[0];z+=p[1]});return [x/poly.length,z/poly.length]}
function sc(poly,k){var c=cen(poly);return poly.map(function(p){return [c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k]})}
/* Prisme vu de dessus : contour [[x,z],...], de y0 à y1, dessus réduit par kt */
function prism(poly,y0,y1,m,o){o=o||{};var c=cen(poly),kt=o.kt==null?1:o.kt,tq=sc(poly,kt),n=poly.length,ref=[c[0],(y0+y1)/2,c[1]],i,a,b,j;
  for(i=0;i<n;i++){j=(i+1)%n;var q=[[poly[i][0],y0,poly[i][1]],[poly[j][0],y0,poly[j][1]],[tq[j][0],y1,tq[j][1]],[tq[i][0],y1,tq[i][1]]];face(q,nrm4(q,ref,true),m)}
  if(!o.noTop)for(i=0;i<n;i++){a=tq[i];b=tq[(i+1)%n];face([[c[0],y1,c[1]],[a[0],y1,a[1]],[b[0],y1,b[1]]],[0,1,0],m)}}
/* Plaque pleine vue de côté : contour [[x,y],...] extrudé de z0 à z1 */
function plaqueXY(poly,z0,z1,m){var n=poly.length,c=[0,0],i,j;poly.forEach(function(p){c[0]+=p[0]/n;c[1]+=p[1]/n});var ref=[c[0],c[1],(z0+z1)/2];
  for(i=0;i<n;i++){j=(i+1)%n;var q=[[poly[i][0],poly[i][1],z0],[poly[j][0],poly[j][1],z0],[poly[j][0],poly[j][1],z1],[poly[i][0],poly[i][1],z1]];face(q,nrm4(q,ref,true),m)}
  for(i=1;i<n-1;i++){face([[poly[0][0],poly[0][1],z1],[poly[i][0],poly[i][1],z1],[poly[i+1][0],poly[i+1][1],z1]],[0,0,1],m);face([[poly[0][0],poly[0][1],z0],[poly[i+1][0],poly[i+1][1],z0],[poly[i][0],poly[i][1],z0]],[0,0,-1],m)}}
/* Caisse creuse : parois extérieures et intérieures, bord, fond */
function coque(poly,y0,y1,kb,kt,ep,mo,mi){var c=cen(poly),ob=sc(poly,kb),ot=sc(poly,kt),ib=sc(poly,kb-ep),it=sc(poly,kt-ep),n=poly.length,ref=[c[0],(y0+y1)/2,c[1]],i,j;
  for(i=0;i<n;i++){j=(i+1)%n;
    var q=[[ob[i][0],y0,ob[i][1]],[ob[j][0],y0,ob[j][1]],[ot[j][0],y1,ot[j][1]],[ot[i][0],y1,ot[i][1]]];face(q,nrm4(q,ref,true),mo);
    var r=[[ib[i][0],y0+.8,ib[i][1]],[ib[j][0],y0+.8,ib[j][1]],[it[j][0],y1,it[j][1]],[it[i][0],y1,it[i][1]]];face(r,nrm4(r,ref,false),mi);
    face([[ot[i][0],y1,ot[i][1]],[ot[j][0],y1,ot[j][1]],[it[j][0],y1,it[j][1]],[it[i][0],y1,it[i][1]]],[0,1,0],mo);
    face([[c[0],y0+.8,c[1]],[ib[i][0],y0+.8,ib[i][1]],[ib[j][0],y0+.8,ib[j][1]]],[0,1,0],mi)}}
/* Plan vertical tourné vers +z : dessine dans le repère du cadran (cm) avec la bonne perspective */
function plan(o,fn,key){op(o,function(x,y){ctx.save();ctx.transform(V.cy*V.s,-V.sy*V.sp*V.s,0,-V.cp*V.s,x,y);fn();ctx.restore()},[0,0,1],key);FL[FL.length-1].detail=fn}

/* ---------- Éclairage et dessin ----------
   Lumière chaude de fenêtre, ciel et sol en lumière d'ambiance, reflet de pièce sur les métaux, liseré de contour,
   dégradé lissé sur les formes tournées, veines du bois, ombre portée douce sur la table. */
var LV=norm([-.42,.62,.66]),AMB=.34,OMB=null,OMBC=null,LS=norm([-.42,1.5,.66]);
function teinte(m,nv,kk,back,H,vd){
  var cc=(back&&m.cb)?m.cb:m.c;if(m.emis)return [cc[0],cc[1],cc[2],0];
  var dif=Math.max(0,dot(nv,LV)),hh=Math.max(0,dot(nv,H)),spc=m.ks?Math.pow(hh,m.sh||20)*m.ks:0,
      up=nv[1]*.5+.5,nd=Math.max(0,dot(nv,vd)),rim=Math.pow(1-nd,3)*.16,env=0;
  if(m.ks>.5){var ry=2*nd*nv[1]-vd[1],e1=ry-.3,e2=ry+.25;env=(Math.exp(-e1*e1/.03)*.32+Math.exp(-e2*e2/.02)*.1)*m.ks}
  var a=AMB*(.72+.5*up),l=dif*.9,k=kk*(back?.78:1);
  return [(cc[0]*(a*.92+l*1.04+env)+255*(spc+rim*.5))*k,(cc[1]*(a+l*.99+env)+255*(spc*.96+rim*.5))*k,(cc[2]*(a*1.08+l*.9+env*.9)+255*(spc*.86+rim*.55))*k,spc];
}
function css(c,k,al){return 'rgba('+Math.round(clamp(c[0]*k,0,255))+','+Math.round(clamp(c[1]*k,0,255))+','+Math.round(clamp(c[2]*k,0,255))+','+al+')'}
function flush(){
  var cy=V.cy,sy=V.sy,cp=V.cp,sp=V.sp,s=V.s,vd=[0,sp,cp],H=norm([LV[0],LV[1]+sp,LV[2]+cp]),out=[],i,k;
  function yw(n){return [n[0]*cy+n[2]*sy,n[1],-n[0]*sy+n[2]*cy]}
  /* ombre portée : toutes les faces pleines écrasées sur la table, dessinées en petit puis agrandies (bord doux) */
  var Lw=[LS[0]*cy-LS[2]*sy,LS[1],LS[0]*sy+LS[2]*cy],R=5,ow=Math.ceil(V.w/R),oh=Math.ceil(V.h/R),oc=null;
  if(V.ombre!==false){if(!OMB){OMB=document.createElement('canvas');OMBC=OMB.getContext('2d')}
    if(OMB.width!==ow||OMB.height!==oh){OMB.width=ow;OMB.height=oh}
    oc=OMBC;oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,ow,oh);oc.fillStyle='#000';oc.beginPath()}
  for(i=0;i<FL.length;i++){var f=FL[i];
    if(f.p){var n=f.n,nv=yw(n),fa=nv[1]*sp+nv[2]*cp,back=false;
      if(oc&&f.m.a==null&&!f.m.emis&&!(f.o&&f.o.back)&&dot(n,Lw)>0){
        for(k=0;k<f.p.length;k++){var q0=f.p[k],t=Math.max(0,q0[1])/Lw[1],gx=q0[0]-Lw[0]*t,gz=q0[2]-Lw[2]*t,X=(V.cx+(gx*cy+gz*sy)*s)/R,Y=(V.gy+(-gx*sy+gz*cy)*sp*s)/R;k?oc.lineTo(X,Y):oc.moveTo(X,Y)}oc.closePath()}
      if(fa<=.002){if(!(f.o&&f.o.dbl))continue;nv=neg(nv);fa=-fa;back=true}
      var sx=[],sy2=[],kz=0;
      for(k=0;k<f.p.length;k++){var q=f.p[k],xr=q[0]*cy+q[2]*sy,zr=-q[0]*sy+q[2]*cy;sx.push(V.cx+xr*s);sy2.push(V.gy-q[1]*cp*s+zr*sp*s);kz+=zr*cp+q[1]*sp}
      f.nv=nv;f.fa=fa;f.back=back;f.sx=sx;f.sy=sy2;f.key=(f.o&&f.o.back)?-1e9:kz/f.p.length+((f.o&&f.o.bias)||0);out.push(f)}
    else{if(f.n){var nn=f.n,fz=(nn[1]*sp+(-nn[0]*sy+nn[2]*cy)*cp);if(fz<=.05)continue}
      var p=P(f.w[0],f.w[1],f.w[2]);f.px=p[0];f.py=p[1];f.k2=f.key!=null?f.key:(p[2]*cp+f.w[1]*sp);out.push(f);f.key=f.k2}}
  if(oc){oc.fill();var W=V.w,Hh=V.h;out.push({key:-9.5e8,fn:function(){if(V.tb){ctx.beginPath();ctx.ellipse(V.tb[0],V.tb[1],V.tb[2],V.tb[3],0,0,7);ctx.clip()}ctx.imageSmoothingEnabled=true;ctx.globalAlpha=.2;
    ctx.drawImage(OMB,0,0,ow,oh,-R*.6,-R*.3,ow*R,oh*R);ctx.drawImage(OMB,0,0,ow,oh,R*.6,R*.3,ow*R,oh*R);ctx.globalAlpha=.16;ctx.drawImage(OMB,0,0,ow,oh,0,0,ow*R,oh*R);ctx.globalAlpha=1},px:0,py:0})}
  out.sort(function(a,b){return a.key-b.key});
  for(i=0;i<out.length;i++){var g=out[i];
    if(g.p){var m=g.m,kk=(g.o&&g.o.k)||1,al=1,n4=g.sx.length===4,col,c0;
      if(g.o&&g.o.n0){var a0=yw(g.o.n0),a1=yw(g.o.n1);if(g.back){a0=neg(a0);a1=neg(a1)}
        c0=teinte(m,a0,kk,g.back,H,vd);var c1=teinte(m,a1,kk,g.back,H,vd);
        if(m.a!=null)al=Math.min(.72,m.a*(1+2.6*(1-g.fa))+Math.max(c0[3],c1[3])*.6);
        var x0=(g.sx[0]+g.sx[3])/2,y0=(g.sy[0]+g.sy[3])/2,x1=(g.sx[1]+g.sx[2])/2,y1=(g.sy[1]+g.sy[2])/2;
        if(Math.abs(x1-x0)+Math.abs(y1-y0)>1.5){col=ctx.createLinearGradient(x0,y0,x1,y1);col.addColorStop(0,css(c0,1,al));col.addColorStop(1,css(c1,1,al))}
        else col=css([(c0[0]+c1[0])/2,(c0[1]+c1[1])/2,(c0[2]+c1[2])/2],1,al);
        c0=[(c0[0]+c1[0])/2,(c0[1]+c1[1])/2,(c0[2]+c1[2])/2]}
      else{c0=teinte(m,g.nv,kk,g.back,H,vd);if(m.a!=null)al=Math.min(.72,m.a*(1+2.6*(1-g.fa))+c0[3]*.6);
        /* face plane : un peu plus sombre vers le bas, comme près d'un angle */
        var bx=(g.sx[0]+g.sx[1])/2,by=(g.sy[0]+g.sy[1])/2,tx=(g.sx[2]+g.sx[n4?3:2])/2,ty=(g.sy[2]+g.sy[n4?3:2])/2,dd=Math.abs(tx-bx)+Math.abs(ty-by);
        if(n4&&!m.emis&&dd>14){col=ctx.createLinearGradient(bx,by,tx,ty);var lo=g.nv[1]>.7?.97:.86;col.addColorStop(0,css(c0,lo,al));col.addColorStop(.45,css(c0,1,al));col.addColorStop(1,css(c0,1.05,al))}
        else col=css(c0,1,al)}
      ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(g.sx[0],g.sy[0]);for(k=1;k<g.sx.length;k++)ctx.lineTo(g.sx[k],g.sy[k]);ctx.closePath();ctx.fill();
      if(al>=.99){ctx.strokeStyle=css(c0,1,1);ctx.lineWidth=.9;ctx.stroke()}
      /* veines du bois sur les grandes faces planes */
      if(m.veine&&n4&&!(g.o&&g.o.n0)){var ex=g.sx[1]-g.sx[0],ey=g.sy[1]-g.sy[0],fx2=g.sx[3]-g.sx[0],fy2=g.sy[3]-g.sy[0],ar=Math.abs(ex*fy2-ey*fx2),le=Math.hypot(ex,ey),lf=Math.hypot(fx2,fy2);
        if(ar>500&&Math.min(le,lf)>9){var lg=le>=lf,nb=Math.min(9,Math.round((lg?lf:le)/7)),v,sd=(g.p[0][0]*7.3+g.p[0][1]*3.1+g.p[0][2]*5.7+g.p[2][1]);
          ctx.lineWidth=Math.max(.6,s*.05);
          for(v=1;v<=nb;v++){var h=Math.sin(sd+v*12.9898)*43758.5453;h=h-Math.floor(h);var u=(v-.5+(h-.5)*.7)/nb,w2=(h*7)%1*.12-.06,A,B;
            if(lg){A=[g.sx[0]+fx2*u,g.sy[0]+fy2*u];B=[g.sx[1]+(g.sx[2]-g.sx[1])*(u+w2),g.sy[1]+(g.sy[2]-g.sy[1])*(u+w2)]}
            else{A=[g.sx[0]+ex*u,g.sy[0]+ey*u];B=[g.sx[3]+(g.sx[2]-g.sx[3])*(u+w2),g.sy[3]+(g.sy[2]-g.sy[3])*(u+w2)]}
            ctx.strokeStyle=h>.5?'rgba(40,20,8,.16)':'rgba(255,220,170,.07)';ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()}}}}
    else{ctx.save();g.fn(g.px,g.py,g.k2);ctx.restore()}}
  FL.length=0;
}

/* pièce : nom, explication, centre (pour le toucher), décalage de l'éclaté, dessin */
function piece(nom,expl,c,ex,fn){
  var e=V.E,o=[c[0]+ex[0]*e,c[1]+ex[1]*e,c[2]+ex[2]*e],p=P(o[0],o[1],o[2]);
  V.items.push({n:nom,d:expl,x:p[0],y:p[1],r:Math.max(14,V.s*2.6)});
  CURP=nom;mv(ex[0]*e,ex[1]*e,ex[2]*e,fn);CURP=null;
}
var O={},cur=null,S={};

/* ---------- Objets ---------- */

/* 1. La lampe à pétrole (modèle à réservoir de verre, type lampe Pigeon, environ 50 cm avec la cheminée) */
S.lampe={meche:5,niv:80,verre:true,suie:0,fl:0};
var RES=[[0,11.8],[4.2,11.8],[6.6,12.6],[8.4,14.6],[9,17.5],[8.7,20.5],[7.4,23.2],[5.2,25.2],[3.8,26],[3.7,26.4],[0,26.4]];
var PIED=[[0,0],[8.6,0],[8.6,.7],[8.1,1.3],[7.2,2.2],[4.4,3.2],[3,4.6],[2.4,6.2],[2.4,7],[3.1,7.4],[3.1,8],[2.4,8.4],[2.4,9.4],[3.2,10.2],[4.8,11],[5.2,11.8],[0,11.8]];
var BEC=[[0,26.4],[4,26.4],[4,27.2],[3.4,27.5],[3.4,29.1],[3.9,29.4],[3.9,29.7],[2.6,29.7],[0,29.7]];
var CHEM=[[3,29.2],[3.4,30.4],[4.3,32.4],[4.65,34.4],[4.3,36.6],[3.6,38.6],[3.15,40.8],[3,44],[3,50]];
function rAt(prof,y){for(var i=1;i<prof.length;i++){var a=prof[i-1],b=prof[i];if(a[1]===b[1])continue;if(y>=Math.min(a[1],b[1])&&y<=Math.max(a[1],b[1])){return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])}}return 0}
O.lampe={nom:"La lampe à pétrole",haut:50,exh:24,larg:13,sous:"Mèche, capillarité et cheminée de verre",
 construire:function(){
  var s=S.lampe,fl=s.niv>6?clamp(s.meche/9,0,1.4):0,fum=s.niv>6?sat((s.meche-7)/5):0,wt=29.7+s.meche*.1;
  piece("Le pied lesté","Un pied lourd en laiton garde la lampe stable : le pétrole est inflammable, elle ne doit pas se renverser.",[0,6,0],[0,-7,0],function(){lathe(PIED,{m:M.laiton})});
  piece("Le pétrole lampant","Il remplit le réservoir. On voit son niveau à travers le verre et il baisse quand la lampe brûle.",[0,17,0],[0,-1.5,0],function(){
    if(s.niv<=2)return;var yb=12.3,yl=yb+12.7*s.niv/100,pr=[[0,yb]],y;
    for(y=yb;y<yl;y+=1.1)pr.push([Math.max(.3,rAt(RES,Math.max(y,12.65))-.45),y]);pr.push([Math.max(.3,rAt(RES,Math.max(yl,12.65))-.45),yl]);pr.push([0,yl]);
    lathe(pr,{m:M.petrole})});
  piece("Le réservoir en verre","Il contient le pétrole lampant. Le verre laisse voir le niveau.",[0,19,0],[0,3,0],function(){lathe(RES,{m:M.verre,dbl:true})});
  piece("Le bec et la molette","Le bec tient la mèche. La molette la fait monter ou descendre pour régler la flamme. Les trous de la galerie laissent entrer l’air.",[0,28,0],[0,12,0],function(){
    lathe(BEC,{m:M.laiton});lathe([[0,0],[1.5,0],[1.5,.5],[0,.5]],{at:[3.9,28.2,0],axis:[1,0,0],m:M.cuivre,seg:14});lathe([[0,0],[.35,0],[.35,.7],[0,.7]],{at:[3.3,28.2,0],axis:[1,0,0],m:M.cuivre,seg:8});
    for(var i=0;i<12;i++){(function(i){var a=i*.5236+.2,c=Math.cos(a),sn=Math.sin(a);op([3.42*c,28.3,3.42*sn],function(x,y){ctx.fillStyle='rgba(20,14,8,.85)';ctx.beginPath();ctx.ellipse(x,y,.28*V.s,.34*V.s,0,0,7);ctx.fill()},[c,0,sn])})(i)}});
  piece("La mèche","Une mèche plate de coton trempe dans le pétrole. Il monte dans ses fibres jusqu’en haut : c’est la capillarité.",[0,30,0],[0,12,0],function(){boxM(0,13.2,0,2.4,16.5,.3,M.tissu);if(s.meche>.2)boxM(0,29.7,0,2.4,s.meche*.1,.3,M.tissu)});
  piece("La flamme","La flamme brûle les vapeurs de pétrole portées par la mèche.",[0,wt+1.5,0],[0,17,0],function(){
    var lum=O.lampe.lumiere();
    op([0,wt+3,0],function(x,y){var g=ctx.createRadialGradient(x,y,2,x,y,V.s*(10+16*fl));g.addColorStop(0,'rgba(255,214,120,'+(.5*lum)+')');g.addColorStop(1,'rgba(255,214,120,0)');ctx.fillStyle=g;ctx.fillRect(0,0,V.w,V.h)},null,-8e8);
    if(fl>0)op([0,wt,0],function(x,y){var f=fl*(1+.06*Math.sin(T*9)+.04*Math.sin(T*23)),h=(1.6+1.7*Math.min(f,1.3)),rx=(.42+.2*f)*V.s,ry=h/2*V.s*V.cp+2;
      ctx.fillStyle='rgba(255,150,40,.95)';ctx.beginPath();ctx.ellipse(x,y-ry,rx,ry,0,0,7);ctx.fill();
      ctx.fillStyle='rgba(255,226,150,.95)';ctx.beginPath();ctx.ellipse(x,y-ry*.8,rx*.55,ry*.7,0,0,7);ctx.fill();
      ctx.fillStyle='rgba(90,140,255,.7)';ctx.beginPath();ctx.ellipse(x,y-ry*.2,rx*.45,ry*.22,0,0,7);ctx.fill()});
    if(fum>.05)for(var i=0;i<5;i++)(function(i){var u=(T*.6+i*.2)%1;op([Math.sin(T*3+i)*.5,wt+3+u*9,0],function(x,y){ctx.fillStyle='rgba(30,30,30,'+(.32*fum*(1-u))+')';ctx.beginPath();ctx.ellipse(x,y,(.5+u*1.2)*V.s,(.5+u*1.4)*V.s*V.cp,0,0,7);ctx.fill()})})(i)});
  piece("Le verre cheminée","Il protège la flamme du vent et crée un courant d’air qui la rend plus vive. Il noircit si la lampe fume.",[0,40,0],[0,24,0],function(){
    if(!s.verre)return;lathe(CHEM,{m:M.verre,dbl:true,seg:24});
    if(s.suie>.02)lathe(CHEM.map(function(p){return [p[0]*.99,p[1]]}),{m:{c:[14,12,12],a:.85*s.suie,ks:0,sh:5},dbl:true,seg:24})});
 },

 lumiere:function(){var s=S.lampe;if(s.niv<=6)return 0;return sat(s.meche/7)*(s.verre?1:.72)*(1-.6*s.suie)},
 ctl:function(p,j){
  var s=S.lampe;
  this.cMeche=L.curseur(p,{id:'lm',label:"Hauteur de la mèche",min:0,max:12,step:.5,val:s.meche,fmt:function(v){return fr(v)+' mm'},aide:"Molette du bec : plus la mèche dépasse, plus la flamme grandit.",on:function(v){s.meche=v}});
  this.cNiv=L.curseur(p,{id:'ln',label:"Pétrole dans le réservoir",min:0,max:100,step:1,val:s.niv,fmt:function(v){return v+' %'},aide:"La lampe en consomme en brûlant.",on:function(v){s.niv=v}});
  var r=document.createElement('div');r.className='ligne';r.innerHTML='<button class="btn" id="lVerre">Retirer le verre</button><button class="btn" id="lNet">Nettoyer le verre</button>';p.appendChild(r);
  $('lVerre').onclick=function(){s.verre=!s.verre;this.textContent=s.verre?'Retirer le verre':'Remettre le verre';snd.pop(.1,500)};
  $('lNet').onclick=function(){s.suie=0;snd.pop(.1,700)};
  this.b1=L.barre(j,{label:"Lumière donnée",min:0,max:100,zones:[[0,35,'warn'],[35,100,'ok']],fmt:function(v){return Math.round(v)+' %'}});
  this.b2=L.barre(j,{label:"Suie sur le verre",min:0,max:100,zones:[[0,30,'ok'],[30,60,'warn'],[60,100,'mal']],fmt:function(v){return Math.round(v)+' %'},aide:"La mèche trop haute fume et noircit le verre."});
  this.b3=L.barre(j,{label:"Pétrole restant",min:0,max:100,zones:[[0,15,'mal'],[15,40,'warn'],[40,100,'ok']],fmt:function(v){return Math.round(v)+' %'}});
 },
 pas:function(dt){var s=S.lampe;if(s.niv>6){s.niv=Math.max(0,s.niv-dt*s.meche*.012);this.cNiv.set(Math.round(s.niv));s.suie=clamp(s.suie+dt*sat((s.meche-7)/5)*.02+(s.verre?0:0),0,1)}
  this.b1.set(this.lumiere()*100);this.b2.set(s.suie*100);this.b3.set(s.niv)},
 pq:[
  {q:"Pourquoi le pétrole monte-t-il dans la mèche ?",r:"La mèche est faite de fibres serrées. Le pétrole remonte entre les fibres tout seul, c’est la capillarité. Le pétrole lampant monte facilement, ce qui a permis de simplifier les lampes à huile, dont l’huile trop épaisse montait mal.",src:"techno-science.net (Lampe à pétrole et Lampe à huile) ; areq.net (Lampe à pétrole)"},
  {q:"À quoi sert le verre cheminée ?",r:"Il protège la flamme du vent et crée un tirage : l’air chaud monte dans le verre et appelle de l’air frais par le bas. La flamme reçoit plus d’oxygène et éclaire davantage. Cette idée vient de la lampe d’Argand, inventée en 1782.",src:"lightzoomlumiere.fr (lampe d’Argand) ; techno-science.net"},
  {q:"À quoi servent la molette et les trous de la galerie ?",r:"La molette fait monter ou descendre la mèche pour régler la flamme. Les trous de la galerie laissent entrer l’air qui nourrit la combustion. Cette description est celle de la lampe Pigeon (1884) ; les lampes réunionnaises de l’exposition du Département sont de plusieurs matières (cuivre, tôle, verre).",src:"Ville de Castanet-Tolosan, fiche Lampe pigeon ; Département de La Réunion, exposition Objets lontan (Mascarin)"},
  {q:"Pourquoi la lampe fume-t-elle quand la mèche est trop haute ?",r:"Quand la flamme reçoit plus de pétrole que d’air, une partie du carburant brûle mal et fait de la suie, qui noircit le verre. On règle donc la mèche à une flamme calme. Le seuil de 7 mm de ce labo est un repère à valider : il illustre l’idée, il n’est pas mesuré.",src:"repère à valider"}]};


/* 2. Le fer à repasser à braises (caisse creuse en fonte, 20 cm de long : mesures de fers anciens du Centre Pompidou et de brocanteurs) */
S.fer={braise:.8,air:.5,T:.1,plis:100,roux:0,repasse:false,x:0,sens:1,fum:0,ouv:0,ouvT:0};
var FER=[[-9.5,4.6],[-3,5.3],[3,4.6],[7,3],[9.5,1.2],[10.8,0],[9.5,-1.2],[7,-3],[3,-4.6],[-3,-5.3],[-9.5,-4.6]];
var COUV=[[-8.6,4.2],[-3,4.9],[3,4.2],[6,2.8],[6,-2.8],[3,-4.2],[-3,-4.9],[-8.6,-4.2]];
var PONT=[[6,2.6],[9.2,1],[9.9,0],[9.2,-1],[6,-2.6]];
function hw(x){var a=FER.slice(0,6);for(var i=1;i<a.length;i++){if(x<=a[i][0]){return a[i-1][1]+(a[i][1]-a[i-1][1])*(x-a[i-1][0])/(a[i][0]-a[i-1][0])}}return 0}
function sol(fn,key){op([0,0,0],function(x,y){ctx.save();ctx.transform(V.cy*V.s,-V.sy*V.sp*V.s,V.sy*V.s,V.cy*V.sp*V.s,x,y);fn();ctx.restore()},[0,1,0],key)}
O.fer={nom:"Le fer à repasser à braises",haut:15,exh:16,larg:32,sous:"Une caisse creuse, des braises et une cheminée",
 construire:function(){
  var s=S.fer,xo=s.repasse?s.x:0,chaud=sat(s.T);
  piece("Le linge","Un tissu à lisser. Les plis s’effacent quand la semelle chaude passe dessus.",[0,0,0],[0,-3,0],function(){
    boxM(0,-.5,0,28,.5,15,M.tissu,{back:true});
    sol(function(){if(s.plis>8){ctx.strokeStyle='rgba(120,100,70,'+(.4*s.plis/100)+')';ctx.lineWidth=.14;for(var i=-5;i<=5;i++){ctx.beginPath();ctx.moveTo(i*2.4,-4.5);ctx.quadraticCurveTo(i*2.4+1.4,0,i*2.4+.4,4.5);ctx.stroke()}}
      if(s.roux>.05){ctx.fillStyle='rgba(90,56,26,'+(.55*s.roux)+')';ctx.beginPath();ctx.ellipse(2,0,2.4*s.roux+.8,1.8*s.roux+.5,0,0,7);ctx.fill()}},-9e8+1)});
  mv(xo,0,0,function(){
   piece("La semelle en fonte","Elle est lisse et lourde : elle garde la chaleur et la porte jusqu’au tissu.",[0,.8,0],[0,-1,0],function(){prism(FER,0,1.6,M.fonte,{kt:.97})});
   piece("La caisse creuse","Le fer est une caisse creuse en fonte. Les parois épaisses conduisent la chaleur des braises. Des trous sur les côtés laissent passer l’air.",[0,4.2,0],[0,1.5,0],function(){
     coque(FER,1.6,6.8,.95,.9,.11,M.fonte,M.ombre);prism(PONT,6.8,7.2,M.fonte);
     [-6,-3,0,3,6].forEach(function(x){[1,-1].forEach(function(sg){var X=x,Z=hw(Math.min(X,9.4))*.925*sg;
       op([X,4.4,Z],function(px,py){ctx.fillStyle=chaud>.08?'rgba(255,'+Math.round(120+70*chaud)+',40,'+(.35+.6*chaud*s.air)+')':'rgba(15,12,10,.9)';ctx.beginPath();ctx.ellipse(px,py,.32*V.s,.26*V.s,0,0,7);ctx.fill()},[0,0,sg])})})});
   piece("Les braises et la grille","Des braises de charbon de bois reposent sur une grille. L’air passe dessous et les garde rouges.",[0,3.3,0],[0,6,0],function(){
     prism(sc(FER,.78),3,3.3,M.noir);var q=s.braise,k;
     for(k=0;k<9;k++){if(k/9>=q+.05)continue;var u=(k%3)-1,v=Math.floor(k/3)-1,cx=1+u*3.9,cz=v*2.2,r=1.15+.15*((k*7)%3),oct=[],a;
       for(a=0;a<8;a++)oct.push([cx+Math.cos(a*.7854)*r,3.36,cz+Math.sin(a*.7854)*r*.9]);
       face(oct,[0,1,0],brasier(255,Math.round(90+70*chaud),28))}});
   piece("Le couvercle à charnière","Il se rabat sur la caisse pour garder la chaleur. Il se relève sur sa charnière pour remettre des braises.",[0,7.1,0],[0,11,0],function(){
     rot([-8.6,6.8,0],[0,0,1],s.ouv*1.05,function(){prism(COUV,6.8,7.4,M.fer,{kt:.99});lathe([[0,7.4],[.9,7.4],[.6,8],[.7,8.8],[1,9.2],[0,9.2]],{at:[-1,0,0],m:M.laiton,seg:14})});
     lathe([[0,-3.2],[.5,-3.2],[.5,3.2],[0,3.2]],{at:[-8.6,6.8,0],axis:[0,0,1],m:M.laiton,seg:10})});
   piece("La cheminée","Elle évacue la fumée des braises vers l’avant du fer, loin des mains.",[7.4,9,0],[4,9,0],function(){
     lathe([[0,7.2],[2.1,7.2],[2,7.8],[1.5,9.6],[1.2,10.6],[1.55,10.9],[1.55,11.3],[1.1,11.3]],{at:[7.4,0,0],m:M.fonte,seg:20});lathe([[1.1,11],[0,11]],{at:[7.4,0,0],m:M.ombre,seg:20});
     var f=s.fum;if(f>.04)for(var i=0;i<5;i++)(function(i){var u=(T*.35+i*.2)%1;op([7.4+Math.sin(T*2+i)*.6,11.6+u*6,0],function(x,y){ctx.fillStyle='rgba(90,90,90,'+(.34*f*(1-u))+')';ctx.beginPath();ctx.ellipse(x,y,(.5+u*1.1)*V.s,(.5+u*1.2)*V.s*V.cp,0,0,7);ctx.fill()})})(i)});
   piece("La poignée en bois","Le bois chauffe peu : on tient le fer sans chiffon. Deux montants en fer la relient à la caisse.",[-3,12,0],[-3,14,0],function(){
     lathe([[0,0],[.5,0],[.5,4.6],[0,4.6]],{at:[-6.4,6.9,0],m:M.fer,seg:10});lathe([[0,0],[.5,0],[.5,4.6],[0,4.6]],{at:[.6,6.9,0],m:M.fer,seg:10});
     lathe([[0,0],[.9,0],[1.3,.8],[1.5,2.2],[1.5,7],[1.3,8.4],[.9,9.2],[0,9.2]],{at:[-7.6,12.4,0],axis:[1,0,0],m:M.noyer,seg:16})});
  });
 },

 ctl:function(p,j){
  var s=S.fer,self=this;
  this.cB=L.curseur(p,{id:'fb',label:"Quantité de braises",min:0,max:100,step:1,val:Math.round(s.braise*100),fmt:function(v){return v+' %'},aide:"Les braises s’éteignent peu à peu : on en remet régulièrement.",on:function(v){s.braise=v/100}});
  this.cA=L.curseur(p,{id:'fa',label:"Air qui passe",min:0,max:100,step:1,val:Math.round(s.air*100),fmt:function(v){return v+' %'},aide:"Plus d’air attise les braises : le fer chauffe plus, mais fume et use le charbon plus vite.",on:function(v){s.air=v/100}});
  var r=document.createElement('div');r.className='ligne';r.innerHTML='<button class="btn gros" id="fRep">Repasser</button><button class="btn" id="fBr">Remettre des braises</button>';p.appendChild(r);
  $('fRep').onclick=function(){s.repasse=!s.repasse;this.textContent=s.repasse?'Poser le fer':'Repasser';snd.pop(.1,420)};
  $('fBr').onclick=function(){s.ouvT=1.6;s.braise=1;self.cB.set(100);snd.pop(.1,800)};
  this.b1=L.barre(j,{label:"Chaleur de la semelle",min:0,max:100,zones:[[0,30,'warn'],[30,70,'ok'],[70,100,'mal']],fmt:function(v){return v<30?'tiède':v<70?'bien chaud':'trop chaud'},aide:"Trop tiède, les plis restent. Trop chaud, le linge roussit."});
  this.b2=L.barre(j,{label:"Plis qui restent dans le linge",min:0,max:100,zones:[[0,25,'ok'],[25,60,'warn'],[60,100,'mal']],fmt:function(v){return Math.round(v)+' %'}});
  this.b3=L.barre(j,{label:"Linge roussi",min:0,max:100,zones:[[0,5,'ok'],[5,30,'warn'],[30,100,'mal']],fmt:function(v){return Math.round(v)+' %'}});
 },
 pas:function(dt){
  var s=S.fer,cible=sat(s.braise*(.3+.7*s.air)*1.15);
  s.ouvT=Math.max(0,(s.ouvT||0)-dt);s.ouv+=((s.ouvT>0?1:0)-s.ouv)*Math.min(1,dt*6);s.T+=(cible-s.T)*Math.min(1,dt*.22);s.braise=Math.max(0,s.braise-dt*.004*(.3+s.air)*(s.T>.1?1:.2));this.cB.set(Math.round(s.braise*100));s.fum=s.braise>.03?sat(s.air*1.2*s.braise+.15):0;
  if(s.repasse){s.x+=s.sens*dt*5;if(Math.abs(s.x)>4){s.sens=-s.sens;s.x=clamp(s.x,-4,4)}
    s.T=Math.max(0,s.T-dt*.012);
    if(s.T>.3&&s.T<=.7)s.plis=Math.max(0,s.plis-dt*9);else if(s.T>.7){s.plis=Math.max(0,s.plis-dt*9);s.roux=sat(s.roux+dt*(s.T-.7)*.5)}}
  this.b1.set(s.T*100);this.b2.set(s.plis);this.b3.set(s.roux*100)},
 pq:[
  {q:"Comment un fer sans électricité chauffe-t-il ?",r:"Le fer est une caisse creuse. On met des braises sur une grille à l’intérieur, et la fonte de la semelle conduit leur chaleur jusqu’au tissu. Un fer à braises chauffe plus longtemps qu’un fer plein qu’il faut reposer sans cesse sur le fourneau.",src:"1stdibs, fiche d’un fer à braises du XIXe siècle ; vvanat.fr (histoire du fer à repasser)"},
  {q:"À quoi sert la cheminée ?",r:"Les braises produisent de la fumée. Une cheminée la fait sortir par l’arrière du fer, pour que le linge et les mains restent propres.",src:"1stdibs, fiche d’un fer à braises du XIXe siècle"},
  {q:"Pourquoi la poignée est-elle en bois ?",r:"Le bois conduit mal la chaleur. Grâce à lui on n’a plus besoin d’un chiffon pour tenir le fer, ce qui était un progrès.",src:"1stdibs, fiche d’un fer à braises du XIXe siècle"},
  {q:"Les fers réunionnais ressemblaient-ils à celui-ci ?",r:"L’exposition Objets lontan du Département cite des fers à repasser et un « fer d’esclave », sans décrire leur forme. Le modèle de ce labo est un modèle de fer à braises général, pas la copie d’un fer réunionnais précis. Les seuils de chaleur (tiède, chaud, trop chaud) sont des repères à valider, sans températures mesurées.",src:"Département de La Réunion, exposition Objets lontan (Mascarin) ; repère à valider"}]};


/* 3. Le moulin à café à manivelle (type Peugeot : caisse en bois de hêtre de 11,5 cm de côté, environ 22 cm avec la manivelle) */
S.moulin={reg:50,vit:40,angle:0,stock:40,tiroir:0,effort:0,grains:[]};
var TREM=[[2.7,10.4],[3.6,11.2],[4.6,13],[5.2,15],[5.4,16.2],[5.9,16.4],[5.9,16.1]];
var BURR=[[0,13.4],[1.3,13.4],[1.55,13.1],[1.55,12.6],[1.95,12.1],[1.95,11.6],[2.35,11.1],[2.35,10.6],[2.6,10.2]];
function rectP(cx,cz,w,d){return [[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx+w/2,cz+d/2],[cx-w/2,cz+d/2]]}
O.moulin={nom:"Le moulin à café",haut:25,exh:20,larg:19,sous:"Une manivelle, deux meules et un tiroir",
 construire:function(){
  var s=S.moulin,a=s.angle,ca=Math.cos(a),sa=Math.sin(a),i;
  piece("La boîte en bois","Une caisse de hêtre de 11,5 cm de côté qui tient toutes les pièces. Une plaque de laiton orne souvent la face.",[0,5,0],[0,0,0],function(){
    boxM(0,0,0,11.5,9.5,11.5,M.bois);boxM(0,.4,0,12.1,.8,12.1,M.noyer);boxM(0,6.6,5.8,5.4,2,.14,M.laiton);boxM(0,9.5,0,12.1,.6,12.1,M.noyer)});
  piece("Le tiroir","Le café moulu tombe dedans. Il le garde à l’abri de l’air jusqu’au moment de le verser. Une petite boule de bois sert à le tirer.",[0,3.2,5.8],[0,-.5,9],function(){
    boxM(0,1.5,6.05,8.8,5.2,.7,M.boisClair);
    lathe([[0,0],[.9,0],[.95,.9],[.7,1.3],[0,1.4]],{at:[0,4.1,6.4],axis:[0,0,1],m:M.noyer,seg:14});
    if(V.E>.02){coque(rectP(0,1.2,8.2,8.6),1.9,5.3,1,1,.35,M.boisClair,M.cafe);
    if(s.tiroir>.4){var h=1.4+sat(s.tiroir/40)*2.8;prism(rectP(0,1.2,7.2,7.6),2.1,2.1+h-.3,M.poudre,{kt:.96})}}});
  piece("La meule fixe","Un anneau de fonte fixé au corps. Le grain est coupé entre lui et la meule qui tourne.",[0,10,0],[0,5,0],function(){
    lathe([[2.2,9.5],[3.7,9.5],[3.7,10.5],[2.9,10.9],[2.9,12],[2.2,12],[2.2,9.5]],{m:M.fonte,seg:20})});
  piece("La meule conique","Elle tourne avec la manivelle. Ses dents de fer coupent les grains. En la rapprochant de la meule fixe, la mouture devient plus fine.",[0,12,0],[0,9,0],function(){
    lathe(BURR,{m:M.fer,seg:20});op([1.55*ca,13.45,1.55*sa],function(x,y){ctx.fillStyle='rgba(30,30,34,.9)';ctx.beginPath();ctx.arc(x,y,.22*V.s,0,7);ctx.fill()},[0,1,0])});
  piece("La trémie à grains","Une coupe de fer évasée : les grains attendent ici avant de descendre vers les meules.",[0,13.5,0],[0,13,0],function(){
    lathe(TREM,{m:M.fer,dbl:true,seg:26});
    var n=sat(s.stock/40);if(n>.02){var y=11.6+n*3.6,r=rAt(TREM.map(function(p){return [p[0],p[1]]}),y)-.25,oct=[],k;for(k=0;k<14;k++)oct.push([Math.cos(k*.4488)*r,y,Math.sin(k*.4488)*r]);face(oct,[0,1,0],M.cafe,{bias:3});
      for(k=0;k<Math.round(14*n);k++){(function(k){var u=k*2.399,rr=Math.sqrt((k+.5)/14)*(r-.5);op([Math.cos(u)*rr,y+.1,Math.sin(u)*rr],function(x,yy){ctx.fillStyle=k%3?'rgb(76,46,26)':'rgb(110,70,40)';ctx.beginPath();ctx.ellipse(x,yy,.48*V.s,.3*V.s*V.cp+.6,.5,0,7);ctx.fill()},[0,1,0],1e5)})(k)}}});
  piece("La molette de réglage","Elle se visse sous la manivelle pour rapprocher les meules (mouture fine) ou les écarter (mouture grossière).",[0,17.2,0],[0,17,0],function(){
    lathe([[0,0],[.5,0],[.5,6.6],[0,6.6]],{at:[0,13.4,0],m:M.fer,seg:10});
    lathe([[0,0],[1.9,0],[2.1,.2],[1.9,.4],[2.1,.6],[1.9,.8],[2.1,1],[1.9,1.2],[0,1.2]],{at:[0,18.2,0],m:M.laiton,seg:20});
    lathe([[.6,0],[.6,.6],[0,.6]],{at:[0,19.4,0],m:M.laiton,seg:10})});
  piece("La manivelle","En tournant, elle entraîne la meule conique. Plus le bras est long, moins on force : c’est un levier.",[0,19.4,0],[0,23,0],function(){
    var tipx=6.8*ca,tipz=6.8*sa;
    lathe([[.28,0],[.5,.8],[.5,6.8],[.28,7.2]],{at:[0,20.2,0],axis:[ca,0,sa],m:M.fer,seg:10});
    lathe([[0,0],[.7,0],[1,.6],[1.1,1.6],[1,2.6],[.6,3.2],[0,3.4]],{at:[tipx,20,tipz],m:M.noyer,seg:14})});
 },

 ctl:function(p,j){
  var s=S.moulin,self=this;
  this.cR=L.curseur(p,{id:'mr',label:"Réglage de la mouture",min:0,max:100,step:1,val:s.reg,fmt:function(v){return v<34?'grossière':v<67?'moyenne':'fine'},aide:"À gauche, grains concassés. À droite, poudre fine.",on:function(v){s.reg=v}});
  this.cV=L.curseur(p,{id:'mv',label:"Vitesse de la manivelle",min:0,max:100,step:1,val:s.vit,fmt:function(v){return fr(v/25)+' tours par seconde'},aide:"Tourne doucement ou vite.",on:function(v){s.vit=v}});
  var r=document.createElement('div');r.className='ligne';r.innerHTML='<button class="btn" id="mG">Remettre des grains</button><button class="btn" id="mT">Vider le tiroir</button>';p.appendChild(r);
  $('mG').onclick=function(){s.stock=40;snd.pop(.1,800)};$('mT').onclick=function(){s.tiroir=0;snd.pop(.1,500)};
  this.b1=L.barre(j,{label:"Finesse de la mouture",min:0,max:100,fmt:function(v){return v<34?'grossière':v<67?'moyenne':'fine'}});
  this.b2=L.barre(j,{label:"Effort sur la manivelle",min:0,max:100,zones:[[0,50,'ok'],[50,75,'warn'],[75,100,'mal']],fmt:function(v){return Math.round(v)+' %'},aide:"Repère : plus les meules sont serrées, plus il faut forcer."});
  this.b3=L.barre(j,{label:"Café moulu dans le tiroir",min:0,max:40,fmt:function(v){return fr(v)+' g'}});
  this.b4=L.barre(j,{label:"Grains restants",min:0,max:40,zones:[[0,6,'warn'],[6,40,'ok']],fmt:function(v){return fr(v)+' g'}});
 },
 pas:function(dt){
  var s=S.moulin,tps=s.vit/25;s.angle+=tps*6.28*dt;
  if(s.stock>0&&s.tiroir<40&&tps>.05){var q=Math.min(s.stock,tps*.5*dt*(1-.45*s.reg/100));s.stock-=q;s.tiroir=Math.min(40,s.tiroir+q)}
  s.effort=sat(.2+.55*s.reg/100+.25*tps/4)*(tps>.05&&s.stock>0?1:.1);
  this.b1.set(s.reg);this.b2.set(s.effort*100);this.b3.set(s.tiroir);this.b4.set(s.stock)},
 pq:[
  {q:"Comment le moulin écrase-t-il les grains ?",r:"On met les grains dans le bol, on tourne la manivelle, et le café moulu tombe dans le tiroir. Le grain est coupé entre une meule conique qui tourne et une partie fixe.",src:"fiches de moulins à café manuels à meule conique (rueducommerce.fr, descriptions de produits)"},
  {q:"Comment règle-t-on la finesse ?",r:"On rapproche ou on écarte les meules, avec un écrou ou des crans. Une mouture fine sert pour une extraction courte, une mouture grossière pour une infusion plus longue.",src:"fiches de moulins à café manuels (rueducommerce.fr, manomano.fr)"},
  {q:"Pourquoi moudre juste avant de préparer le café ?",r:"Le café moulu garde moins longtemps son parfum que le grain entier. Le tiroir protège la poudre de l’air jusqu’à la préparation. L’exposition du Département montre aussi les autres étapes du café lontan : le grillage, le broyage et le coulage.",src:"fiches de moulins (rueducommerce.fr) ; Département de La Réunion, exposition Objets lontan"},
  {q:"Le moulin du labo est-il un vrai moulin réunionnais ?",r:"Non : c’est un modèle général de moulin à manivelle. L’exposition cite des moulins à café, un moulin avec son meuble et un grand pilon à café, sans plan. Le débit, l’effort et les 40 g de grains sont des repères à valider.",src:"Département de La Réunion, exposition Objets lontan ; repère à valider"}]};


/* 4. Le gramophone à pavillon (type Pathé : caisse d'environ 34 cm de côté, pavillon de 42 cm qui s'évase jusqu'à 34 cm, environ 62 cm de haut) */
S.gramo={tens:.6,jeu:false,ang:0,rn:8.6,manivelle:0,reg:78,fin:false};
var HK=Math.log(17/1.2)/42,HORN=[],HD=norm([-.5,.62,.6]),PIV=[12.5,24,-11];
(function(){for(var i=0;i<=16;i++){var t=i*42/16;HORN.push([1.2*Math.exp(HK*t),t])}})();
O.gramo={nom:"Le gramophone",haut:62,exh:16,larg:60,sous:"Ressort, plateau, aiguille et pavillon",
 construire:function(){
  var s=S.gramo,ang=s.ang,rr=Math.max(4.2,s.rn*1.3),hx=rr*.86,hz=rr*.5,lev=s.jeu?0:2.2,i,ca=Math.cos(s.manivelle),sa=Math.sin(s.manivelle);
  piece("La caisse","Une caisse de bois d’environ 34 cm de côté. Elle cache le moteur à ressort. On le remonte avec une manivelle sur le côté.",[0,8,0],[0,-3,0],function(){
    boxM(0,0,0,36,2.4,36,M.noyer);boxM(0,2.4,0,34,12.2,34,M.bois);boxM(0,14.6,0,35.6,1.4,35.6,M.noyer);
    lathe([[0,0],[1.3,0],[1.3,3.2],[0,3.2]],{at:[17.2,8,0],axis:[1,0,0],m:M.laiton,seg:12});
    lathe([[.3,0],[.45,.6],[.45,4],[.3,4.4]],{at:[20.2,8,0],axis:[0,ca,sa],m:M.fer,seg:8});
    lathe([[0,0],[.8,0],[1.05,.8],[1.05,2],[0,2.2]],{at:[20.2,8+4.4*ca,4.4*sa],axis:[1,0,0],m:M.noyer,seg:12});
    lathe([[0,0],[1.6,0],[1.6,.5],[0,.5]],{at:[-9,9,17.1],axis:[0,0,1],m:M.laiton,seg:16})});
  piece("Le plateau et le disque","Le plateau en feutre porte un disque noir de 25 cm. Un sillon en spirale y est gravé. L’étiquette rouge tourne avec le disque.",[0,17,0],[0,6,0],function(){
    lathe([[0,16],[12.8,16],[12.8,16.55],[0,16.55]],{m:M.feutre,seg:36});
    var pr=[[12.5,16.55],[12.5,16.95]],r=12.5,k=0;while(r>4.2){var n=Math.max(4.2,r-.5);pr.push([n,16.95,k%2?1:1.22]);r=n;k++}
    lathe(pr,{m:M.disque,seg:36});
    lathe([[4.2,16.95],[4.2,17.02],[0,17.02]],{m:M.rouge,seg:24});
    face([[Math.cos(ang)*.7+Math.cos(ang+1.5708)*.5,17.1,Math.sin(ang)*.7+Math.sin(ang+1.5708)*.5],[Math.cos(ang)*3.7+Math.cos(ang+1.5708)*.5,17.1,Math.sin(ang)*3.7+Math.sin(ang+1.5708)*.5],[Math.cos(ang)*3.7-Math.cos(ang+1.5708)*.5,17.1,Math.sin(ang)*3.7-Math.sin(ang+1.5708)*.5],[Math.cos(ang)*.7-Math.cos(ang+1.5708)*.5,17.1,Math.sin(ang)*.7-Math.sin(ang+1.5708)*.5]],[0,1,0],M.email,{bias:2});
    lathe([[0,0],[.35,0],[.35,.5],[0,.5]],{at:[0,17,0],m:M.laiton,seg:8})});
  piece("Le bras et la tête de lecture","L’aiguille suit le sillon. Ses secousses font vibrer une fine membrane en mica, le diaphragme, dans la boîte de son.",[hx,19.8+lev,hz],[0,9,8],function(){
    var sb=[hx,19.5+lev,hz],dv=sub(PIV,sb),L=Math.hypot(dv[0],dv[1],dv[2]);
    lathe([[0,0],[1.3,0],[1.1,3],[.8,3.6],[.8,7.2],[0,7.2]],{at:[PIV[0],16.6,PIV[2]],m:M.laiton,seg:14});
    lathe([[0,0],[.5,0],[.5,L],[0,L]],{at:sb,axis:dv,m:M.laiton,seg:10});
    lathe([[0,-.7],[2,-.7],[2.1,.2],[2,.9],[0,.9]],{at:sb,m:M.laiton,seg:20});
    lathe([[0,-.7],[1.8,-.7],[1.8,-.9],[0,-.9]],{at:sb,m:M.fer,seg:16});
    lathe([[0,0],[.14,0],[.14,2.2],[0,2.2]],{at:[hx,17.2+lev,hz],m:M.fer,seg:6})});
  piece("Le pavillon","Il amplifie le son sans électricité : le petit tuyau s’évase en grande trompe qui rayonne vers l’auditeur. Plus l’évasement est progressif, mieux le son sort.",[-4,40,2],[-6,10,10],function(){
    lathe(HORN,{at:[PIV[0],PIV[1],PIV[2]],axis:HD,m:M.laiton,dbl:true,seg:36});
    lathe([[1.5,0],[1.5,1.2],[1.9,1.9],[1.9,2.4]],{at:PIV,axis:HD,m:M.laiton,dbl:true,seg:20})});
 },
 ctl:function(p,j){
  var s=S.gramo,self=this;
  var r=document.createElement('div');r.className='ligne';r.innerHTML='<button class="btn gros" id="gR">Remonter le ressort</button><button class="btn" id="gP">Poser l’aiguille</button>';p.appendChild(r);
  $('gR').onclick=function(){s.tens=Math.min(1,s.tens+.22);s.rot=1.2;snd.pop(.12,520)};
  $('gP').onclick=function(){if(s.fin){s.rn=8.6;s.fin=false}s.jeu=!s.jeu;this.textContent=s.jeu?'Lever l’aiguille':'Poser l’aiguille';snd.pop(.1,640)};
  this.cV=L.curseur(p,{id:'gv',label:"Régulateur de vitesse",min:60,max:90,step:1,val:s.reg,fmt:function(v){return v+' tours par minute'},aide:"Le régulateur freine le plateau. Repère : 78 tours par minute pour les disques de l’époque, à valider.",on:function(v){s.reg=v}});
  this.b1=L.barre(j,{label:"Tension du ressort",min:0,max:100,zones:[[0,25,'mal'],[25,50,'warn'],[50,100,'ok']],fmt:function(v){return Math.round(v)+' %'},aide:"Il se détend pendant que le disque tourne."});
  this.b2=L.barre(j,{label:"Vitesse du disque",min:0,max:100,fmt:function(v){return Math.round(v/100*self.vmax())+' tr/min'}});
  this.b3=L.barre(j,{label:"Hauteur du son",min:0,max:100,zones:[[0,85,'warn'],[85,100,'ok']],fmt:function(v){return v>=95?'juste':v>=85?'un peu bas':'traîne et baisse'},aide:"Un ressort presque détendu ralentit le disque : le son devient plus grave."});
 },
 vmax:function(){return S.gramo.reg},

 pas:function(dt){
  var s=S.gramo,k=s.tens>.25?1:s.tens/.25,w=s.jeu?s.reg*k:0;
  if(s.rot>0){s.rot-=dt;s.manivelle+=dt*10}
  s.ang+=w*6.2832/60*dt;
  if(s.jeu){s.tens=Math.max(0,s.tens-dt*.0075*(s.reg/78));s.rn-=dt*.03*(w/78);if(s.rn<3.2){s.rn=3.2;s.jeu=false;s.fin=true;$('gP').textContent='Poser l’aiguille (au début)';L.toast("Fin du disque : l’aiguille arrive au centre.")}
   if(s.tens<=0&&w===0&&s.jeu){}}
  this.b1.set(s.tens*100);this.b2.set(100*w/Math.max(1,s.reg));this.b3.set(s.jeu?k*100:100)},
 pq:[
  {q:"D’où vient le mouvement du disque ?",r:"Un moteur à ressort, caché dans la caisse. On le remonte avec une manivelle ou une clé, puis il se détend en entraînant le plateau. Un régulateur garde la vitesse stable.",src:"wikimonde.com (Gramophone) ; patstec.fr (fiche d’un gramophone Pathé)"},
  {q:"Comment l’aiguille fait-elle du son ?",r:"Les sillons gravés dans le disque ont des creux et des bosses minuscules. L’aiguille les suit et transmet ses vibrations à un diaphragme, une fine membrane, comme celle en mica d’un gramophone Pathé.",src:"patstec.fr (fiche d’un gramophone Pathé, 1900-1924)"},
  {q:"À quoi sert le pavillon ?",r:"Il amplifie le son émis par la tête de lecture. Il n’y a aucun courant électrique : le son sort de la trompe qui s’évase.",src:"patstec.fr (fiche d’un gramophone Pathé)"},
  {q:"Pourquoi le son baisse-t-il quand le ressort se détend ?",r:"Un ressort presque détendu pousse moins fort : le disque tourne moins vite, et la musique est jouée plus lentement et plus grave. C’est pour cela qu’on remonte le ressort. Les durées du labo sont des repères à valider. L’exposition du Département cite un gramophone et un tourne-disque, sans description.",src:"repère à valider ; Département de La Réunion, exposition Objets lontan"}]};


/* 5. Le régulateur à balancier (type comtoise : environ 160 cm de haut, 32 cm de large, balancier de 99,4 cm pour battre la seconde) */
S.horloge={Lcm:99.4,th:0,t:0,beats:0,poids:46,dent:0,dentCible:0,sens:0};
var PY=130;
function tall(x,y,z,w,h,d,m,n){var k,hh=h/n;for(k=0;k<n;k++)boxM(x,y+k*hh,z,w,hh,d,m)}
O.horloge={nom:"L’horloge à balancier",haut:166,exh:26,larg:38,sous:"Pourquoi la longueur règle l’heure",
 construire:function(){
  var s=S.horloge,th=s.th,Ld=s.Lcm,i,bx=Math.sin(th)*Ld,by=PY-Math.cos(th)*Ld,wy=24+s.poids*1.4;
  piece("La caisse en bois","Une grande caisse de noyer, haute d’environ 1,50 m, qui laisse la place au balancier et au poids. Le pied lourd la garde stable.",[0,50,0],[0,-4,0],function(){
    tall(0,0,0,32,16,17,M.noyer,2);boxM(0,-.8,0,34,.8,19,M.fonte);
    boxM(0,16,-6.6,26,100,1,M.ombre,{back:true});
    tall(-12.4,16,-.5,1.8,100,14,M.noyer,6);tall(12.4,16,-.5,1.8,100,14,M.noyer,6);
    boxM(0,16,6.4,26,5.5,1.2,M.noyer);boxM(0,110.5,6.4,26,5.5,1.2,M.noyer);tall(-11.6,21.5,6.4,2.8,89,1.2,M.noyer,5);tall(11.6,21.5,6.4,2.8,89,1.2,M.noyer,5)});
  piece("La vitre","On voit marcher le balancier à travers la vitre. La porte s’ouvre pour remonter le poids.",[0,66,7],[0,0,16],function(){
    face([[-10.2,22,7],[10.2,22,7],[10.2,110,7],[-10.2,110,7]],[0,0,1],M.verre,{bias:2e5})});
  piece("Le balancier","Une tige et une lentille en laiton qui oscillent. À taille réelle, la tige fait 99,4 cm pour battre la seconde. Plus elle est longue, plus chaque aller-retour dure.",[bx*.5,(PY+by)/2,1.6],[0,0,7],function(){
    var dd=[bx,by-PY,0],Ln=Math.hypot(dd[0],dd[1]);
    lathe([[0,0],[.28,0],[.28,Ln],[0,Ln]],{at:[0,PY,1.6],axis:[bx,by-PY,0],m:M.fer,seg:8});
    lathe([[0,-.6],[4.6,-.6],[5.2,0],[5.2,.4],[4.6,1],[0,1]],{at:[bx,by,1.6],axis:[0,0,1],m:M.laiton,seg:26});
    lathe([[0,0],[.5,0],[.5,.3],[0,.3]],{at:[0,PY,1.6],axis:[0,0,1],m:M.fer,seg:8})});
  piece("Le poids moteur","Il descend très lentement le long de la caisse et fournit toute l’énergie. Il faut le remonter. Il pèse quelques kilogrammes.",[-6,wy+7,-3],[-9,0,6],function(){
    lathe([[0,0],[3.2,0],[3.4,.6],[3.4,13],[3.1,13.8],[0,14]],{at:[-6.4,wy,-3.2],m:M.fonte,seg:20});
    lathe([[0,0],[.14,0],[.14,106-wy],[0,106-wy]],{at:[-6.4,wy+14,-3.2],m:M.fer,seg:6})});
  piece("La roue d’échappement et l’ancre","À chaque oscillation, l’ancre libère une dent de la roue : c’est le tic. Puis elle la retient : c’est le tac.",[0,PY-3,2],[0,0,2],function(){
    plan([0,PY-3,2],function(){
      ctx.fillStyle=rgb(M.laiton.c);ctx.strokeStyle='rgba(60,40,20,.8)';ctx.lineWidth=.12;ctx.save();ctx.rotate(-s.dent*.4189);ctx.beginPath();
      for(var q=0;q<60;q++){var A=q*.1047,R=(q%2?4:5.3),A2=(q%2?A:A+.04);q?ctx.lineTo(Math.cos(A2)*R,Math.sin(A2)*R):ctx.moveTo(Math.cos(A2)*R,Math.sin(A2)*R)}
      ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='rgba(30,20,10,.9)';for(var q2=0;q2<5;q2++){ctx.beginPath();ctx.arc(Math.cos(q2*1.2566)*2.4,Math.sin(q2*1.2566)*2.4,1,0,7);ctx.fill()}ctx.restore();
      var sw=Math.sin(s.th*14)*.35;ctx.save();ctx.translate(0,7.2);ctx.rotate(sw);ctx.strokeStyle=rgb(M.fer.c);ctx.lineWidth=.8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-5.6,-2.6);ctx.lineTo(-3.2,1.8);ctx.lineTo(0,2.4);ctx.lineTo(3.2,1.8);ctx.lineTo(5.6,-2.6);ctx.stroke();ctx.fillStyle=rgb(M.laiton.c);ctx.beginPath();ctx.arc(0,2.6,.8,0,7);ctx.fill();ctx.restore()},-5e4)});
  piece("La tête et le cadran","La tête abrite le mouvement. Le rouage entraîne les aiguilles sur un cadran en émail, derrière un lunette de laiton.",[0,PY,8],[0,12,18],function(){
    boxM(0,116,0,32,32,17,M.noyer);
    lathe([[10.6,0],[11.8,0],[11.8,.9],[10.6,.9]],{at:[0,PY,8.5],axis:[0,0,1],m:M.laiton,dbl:true,seg:36});
    plan([0,PY,8.6],function(){
      ctx.fillStyle='#f2eedd';ctx.beginPath();ctx.arc(0,0,10.6,0,7);ctx.fill();ctx.strokeStyle='#1a1a1a';ctx.lineCap='round';
      for(var q=0;q<12;q++){var A=q*.5236;ctx.lineWidth=q%3?.35:.7;ctx.beginPath();ctx.moveTo(Math.sin(A)*8.2,-Math.cos(A)*8.2);ctx.lineTo(Math.sin(A)*9.8,-Math.cos(A)*9.8);ctx.stroke()}
      var tot=s.beats,m=(tot/60)*6.2832,h=(tot/3600)*6.2832;
      ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.sin(h)*5.2,-Math.cos(h)*5.2);ctx.stroke();ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.sin(m)*8,-Math.cos(m)*8);ctx.stroke();
      ctx.fillStyle='#1a1a1a';ctx.beginPath();ctx.arc(0,0,.7,0,7);ctx.fill()},[0,0,1]?5e5:0)});
  piece("Le fronton","Le chapeau de la caisse, orné de petites urnes en laiton. Il ne sert qu’à décorer.",[0,150,0],[0,24,8],function(){
    boxM(0,132,0,33,2,18,M.noyer);boxM(0,134,0,30,8,16,M.noyer);boxM(0,142,0,34,1.6,19,M.noyer);
    [-13,0,13].forEach(function(x){lathe([[0,0],[1.4,0],[1.1,1.2],[.9,2.4],[1.3,3.4],[.9,4.4],[0,5]],{at:[x,143.6,0],m:M.laiton,seg:14})})});
 },
 per:function(){return 2*Math.PI*Math.sqrt(S.horloge.Lcm/100/9.81)},
 ctl:function(p,j){
  var s=S.horloge,self=this;
  this.cL=L.curseur(p,{id:'hl',label:"Longueur du balancier",min:20,max:102,step:.5,val:s.Lcm,fmt:function(v){return fr(v)+' cm'},aide:"Allonge ou raccourcis la tige : le dessin est à l’échelle de la vraie horloge, une comtoise haute d’environ 1,60 m.",on:function(v){s.Lcm=v}});
  var r=document.createElement('div');r.className='ligne';r.innerHTML='<button class="btn" id="hP">Remonter le poids</button><button class="btn" id="hZ">Longueur juste</button>';p.appendChild(r);
  $('hP').onclick=function(){s.poids=46;snd.pop(.1,600)};$('hZ').onclick=function(){s.Lcm=99.4;self.cL.set(99.4);snd.pop(.1,700)};
  this.b1=L.barre(j,{label:"Durée d’un aller-retour (période)",min:0,max:4,zones:[[0,1.9,'warn'],[1.9,2.1,'ok'],[2.1,4,'warn']],fmt:function(v){return fr(v,2)+' s'}});
  this.b2=L.barre(j,{label:"Avance ou retard sur une journée",min:-240,max:240,zones:[[-240,-2,'warn'],[-2,2,'ok'],[2,240,'warn']],fmt:function(v){return Math.abs(v)<.05?'à l’heure':v>=0?'avance de '+fr(Math.abs(v),1)+' min':'retard de '+fr(Math.abs(v),1)+' min'},aide:"Cette horloge compte une seconde à chaque oscillation. Elle est juste quand l’aller-retour dure deux secondes."});
  this.b3=L.barre(j,{label:"Hauteur du poids",min:0,max:46,zones:[[0,8,'mal'],[8,46,'ok']],fmt:function(v){return Math.round(v)+' cm'}});
 },

 pas:function(dt){
  var s=S.horloge,T0=this.per(),run=s.poids>2;
  if(run){s.t+=dt;var th=.07*Math.cos(2*Math.PI*s.t/T0),n=Math.floor(2*s.t/T0+.5);
   if(n!==s.sens){s.beats+=(n-s.sens);s.dent+=(n-s.sens);s.poids=Math.max(0,s.poids-.04*(n-s.sens));s.sens=n;snd.pop(.04,s.sens%2?420:520)}s.th=th}
  else s.th*=.97;
  var err=86400*(2/T0-1)/60;
  this.b1.set(T0);this.b2.set(clamp(err,-240,240));this.b3.set(s.poids)},
 pq:[
  {q:"Pourquoi la longueur du balancier règle-t-elle l’heure ?",r:"Pour de petites oscillations, la période vaut 2π fois la racine de L divisée par g (L en mètres, g = 9,81). Pour qu’un aller-retour dure 2 secondes, il faut une longueur d’environ 99,4 cm. Plus la tige est longue, plus l’horloge est lente. Elle est donc réglée en changeant la longueur.",src:"cahier-de-prepa.fr (BCPST1 Fénelon, principe d’une horloge à balancier)"},
  {q:"Que fait l’échappement ?",r:"Il transforme l’élan continu du poids en petits coups réguliers : à chaque demi-oscillation il libère une dent de la roue, puis la retient. Il entretient aussi le balancier. Il est la cause du tic-tac.",src:"Pour la Science (EPFL, horloge sans tic-tac) ; cahier-de-prepa.fr"},
  {q:"Pourquoi les oscillations restent-elles petites ?",r:"L’échappement à ancre permet un balancier qui oscille de 4 à 5 degrés environ, contre 40 degrés dans la première horloge à pendule de Huygens (1657). Les petites oscillations rendent la période presque indépendante de l’amplitude, donc plus régulière.",src:"ens-lyon.fr (Musée des cadrans, horloge de Huygens) ; universalis.fr (Horlogerie)"},
  {q:"Y a-t-il une horloge réunionnaise précise ici ?",r:"L’exposition Objets lontan du Département cite des horloges sans donner de modèle. Ce labo montre le principe commun à toutes les horloges à poids et à balancier. La vitesse de descente du poids est un repère à valider.",src:"Département de La Réunion, exposition Objets lontan ; repère à valider"}]};

/* ---------- Choix de l'objet, interface ---------- */
var ORDRE=['lampe','fer','moulin','gramo','horloge'],ICO={lampe:'💡',fer:'♨️',moulin:'☕',gramo:'🎵',horloge:'🕰️'};
var nav=$('objets'),zc=$('ctl'),zj=$('jauges'),inf=$('info');
ORDRE.forEach(function(k){var b=document.createElement('button');b.dataset.k=k;b.textContent=ICO[k]+' '+O[k].nom.replace(/^L[ea]s? |^Le |^La |^L’/,'');b.setAttribute('aria-label',O[k].nom);nav.appendChild(b);b.addEventListener('click',function(){choisir(k);snd.pop(.1,600)})});
L.pourquoi($('pq'),[{q:"Pourquoi observer les objets lontan en relief ?",r:"« Lontan » veut dire « autrefois » en créole. Ces objets ont servi dans les cases et les cuisines de l’île. La vue 2,5D, un dessin presque en relief qu’on fait tourner, aide à voir quelle pièce fait quoi. Le curseur « Éclaté » écarte les pièces pour les voir une à une.",src:"Département de La Réunion, exposition Objets lontan (Mascarin) ; l’exposition cite, entre autres, des lampes à pétrole, des fers à repasser, des moulins à café, un gramophone et des horloges."}]);
function choisir(k){
  cur=k;var o=O[k];[].forEach.call(nav.children,function(b){b.classList.toggle('on',b.dataset.k===k)});
  zc.innerHTML='';zj.innerHTML='';$('pqo').innerHTML='';$('titre').textContent=o.nom;$('sous').textContent=o.sous;
  o.ctl(zc,zj);L.pourquoi($('pqo'),o.pq);inf.innerHTML='<b>Touche une pièce</b> pour savoir à quoi elle sert.';V.pick=null;
  var h=document.querySelector('.top h1');if(h)h.firstChild.nodeValue='Objets lontan : '+o.nom.replace(/^L[ea]s? |^Le |^La |^L’/,'');
}
cZ=L.curseur($('vue'),{id:'zo',label:"Zoom",min:50,max:350,step:5,val:100,fmt:function(v){return v+' %'},aide:"Sur l’écran, pince à deux doigts pour zoomer.",on:function(v){V.z=v/100}});
var cE=L.curseur($('vue'),{id:'ec',label:"Éclaté",min:0,max:100,step:1,val:0,fmt:function(v){return v?v+' %':'fermé'},aide:"Écarte les pièces pour les voir une à une.",on:function(v){V.E=v/100}});
$('tg').onclick=function(){V.yaw-=.45;snd.pop(.08,500)};$('td').onclick=function(){V.yaw+=.45;snd.pop(.08,500)};
$('tr').onclick=function(){V.yaw=-.55;V.pitch=.42;V.z=1;V.py=0;if(cZ)cZ.set(100);snd.pop(.08,700)};

/* ---------- Zoom : boutons, molette, pincement à deux doigts ---------- */
function zoomer(k){V.z=clamp(V.z*k,.5,3.5);if(V.z<1.05)V.py*=.5;if(cZ)cZ.set(Math.round(V.z*100))}
window.KwObjetsLontan={vue:function(){return {zoom:V.z,echelle:V.s}}};
cv.addEventListener('wheel',function(e){e.preventDefault();zoomer(e.deltaY<0?1.1:1/1.1)},{passive:false});
var pts={},pin=null;
cv.addEventListener('pointerdown',function(e){var b=cv.getBoundingClientRect();pts[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(pts);if(k.length>=2){var a=pts[k[0]],c=pts[k[1]];pin={d:Math.hypot(a.x-c.x,a.y-c.y)||1,z:V.z,my:(a.y+c.y)/2,py:V.py};dr=null}});
cv.addEventListener('pointermove',function(e){if(!pts[e.pointerId])return;pts[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(pts);if(k.length>=2&&pin){dr=null;var a=pts[k[0]],c=pts[k[1]];V.z=clamp(pin.z*Math.hypot(a.x-c.x,a.y-c.y)/pin.d,.5,3.5);V.py=pin.py+((a.y+c.y)/2-pin.my)}});
function finPt(e){if(pin&&cZ)cZ.set(Math.round(V.z*100));delete pts[e.pointerId];if(Object.keys(pts).length<2)pin=null}
cv.addEventListener('pointerup',finPt);cv.addEventListener('pointercancel',finPt);
/* ---------- Doigt : tourner, toucher une pièce ---------- */
var dr=null;
cv.style.touchAction='none';
cv.addEventListener('pointerdown',function(e){var b=cv.getBoundingClientRect();dr={x:e.clientX,y:e.clientY,yaw:V.yaw,pitch:V.pitch,bx:e.clientX-b.left,by:e.clientY-b.top,bouge:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',function(e){if(!dr)return;var dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(Math.abs(dx)+Math.abs(dy)>6)dr.bouge=true;if(dr.bouge){V.yaw=dr.yaw+dx*.012;V.pitch=clamp(dr.pitch+dy*.006,.12,.75)}});
cv.addEventListener('pointerup',function(){
  if(dr&&!dr.bouge){var best=null,bd=1e9;V.items.forEach(function(it){var d=Math.hypot(it.x-dr.bx,it.y-dr.by);if(d<it.r+V.s*1.2&&d<bd){bd=d;best=it}});
    var name=window.KWObjetsGL&&KWObjetsGL.pick(dr.bx,dr.by,V);if(name)best=V.items.find(function(i){return i.n===name})||best;
    if(best){V.pick=best;inf.innerHTML='<b>'+best.n+'</b><br>'+best.d;snd.pop(.12,780)}else{V.pick=null;inf.innerHTML='<b>Touche une pièce</b> pour savoir à quoi elle sert.'}}
  dr=null});
cv.addEventListener('pointercancel',function(){dr=null});

/* ---------- Boucle ---------- */
function dessin(){
  var cc=sc0.begin();ctx=cc;V.w=sc0.w;V.h=sc0.h;
  var o=O[cur];if(!o)return;
  var s0=Math.min((V.h-(V.w<500?112:124))/(o.haut+(o.exh||0)*V.E+2),V.w*.92/(o.larg+(V.E>0?4:0))),gy0=V.h-76,mid=(o.haut+(o.exh||0)*V.E)/2;V.s=s0*V.z*.88;V.cx=V.w*.5;V.gy=gy0-mid*Math.cos(V.pitch)*s0+mid*Math.cos(V.pitch)*V.s+V.py;
  var bg=cc.createLinearGradient(0,0,0,V.h);bg.addColorStop(0,'#1d4136');bg.addColorStop(.62,'#143027');bg.addColorStop(1,'#0a1512');cc.fillStyle=bg;cc.fillRect(0,0,V.w,V.h);
  /* Contextes de case créole, y compris si WebGL est indisponible. */
  var w=V.w,h=V.h,xx=w*.14,yy=h*.13,ww=w*.28,hh=h*.39;cc.fillStyle='#b8c5ac';cc.fillRect(xx,yy,ww,hh);
  cc.fillStyle='#799783';cc.beginPath();cc.moveTo(xx,yy+hh*.72);for(var j=0;j<=12;j++)cc.lineTo(xx+j*ww/12,yy+hh*(.38+.10*Math.sin(j*2.5)));cc.lineTo(xx+ww,yy+hh);cc.lineTo(xx,yy+hh);cc.fill();
  cc.strokeStyle='#e3d2ab';cc.lineWidth=7;cc.strokeRect(xx,yy,ww,hh);
  for(var side of [-1,1]){var sx=side<0?xx-ww*.32:xx+ww;cc.fillStyle='#728e7f';cc.fillRect(sx,yy,ww*.32,hh);cc.strokeStyle='#a5af91';cc.lineWidth=3;cc.beginPath();cc.moveTo(sx,yy+hh*.15);cc.lineTo(sx+ww*.32,yy+hh*.15);cc.lineTo(sx,yy+hh*.85);cc.lineTo(sx+ww*.32,yy+hh*.85);cc.stroke()}
  cc.fillStyle='#674a31';cc.fillRect(w*.72,h*.42,w*.23,7);for(var j=0;j<3;j++){cc.fillStyle=(cur==='fer'?'#d5c6a9':cur==='moulin'?'#b8c4ac':cur==='gramo'?'#514c40':'#a98b63');cc.fillRect(w*.74+j*w*.058,h*.34,w*.045,h*.08)}
  trig();var f=P(0,0,0),hal=cc.createRadialGradient(f[0]-V.w*.12,f[1]-V.s*o.haut*.75,10,f[0],f[1]-V.s*o.haut*.4,Math.max(V.w,V.h)*.75);
  hal.addColorStop(0,'rgba(255,226,170,.17)');hal.addColorStop(.45,'rgba(255,226,170,.05)');hal.addColorStop(1,'rgba(255,226,170,0)');cc.fillStyle=hal;cc.fillRect(0,0,V.w,V.h);
  /* table ronde en bois, vue dans la même perspective que l'objet */
  var tr=Math.max(o.larg*.6,o.haut*.34),rx=tr*V.s,ry=tr*V.s*V.sp,tg=cc.createRadialGradient(f[0]-rx*.25,f[1]-ry*.2,rx*.05,f[0],f[1],rx);
  V.tb=[f[0],f[1],rx,ry];tg.addColorStop(0,'#8a6038');tg.addColorStop(.7,'#62401f');tg.addColorStop(1,'#3f2812');
  cc.fillStyle='#22150a';cc.beginPath();cc.ellipse(f[0],f[1]+V.s*1.2*V.cp,rx,ry,0,0,7);cc.fill();cc.fillRect(f[0]-rx,f[1],rx*2,V.s*1.2*V.cp);
  cc.save();cc.beginPath();cc.ellipse(f[0],f[1],rx,ry,0,0,7);cc.fillStyle=tg;cc.fill();cc.clip();
  cc.transform(V.cy*V.s,-V.sy*V.sp*V.s,V.sy*V.s,V.cy*V.sp*V.s,f[0],f[1]);cc.lineWidth=.12;
  for(var pl=-9;pl<=9;pl++){var pz=pl*tr/9;cc.strokeStyle=pl%3?'rgba(30,16,6,.13)':'rgba(20,10,4,.42)';cc.beginPath();cc.moveTo(-tr,pz);cc.bezierCurveTo(-tr*.3,pz+tr*.012*((pl*7)%3-1),tr*.3,pz-tr*.012*((pl*5)%3-1),tr,pz);cc.stroke()}
  cc.restore();cc.strokeStyle='rgba(255,220,170,.16)';cc.lineWidth=1.2;cc.beginPath();cc.ellipse(f[0],f[1],rx,ry,0,Math.PI*.95,Math.PI*2.05);cc.stroke();
  V.items=[];FL.length=0;XFS.length=0;trig();o.construire();var gl=window.KWObjetsGL;var rendered=false;try{rendered=gl&&gl.draw(FL,{k:cur,s:S[cur],V:V,o:o},{paint:function(g,f){var prev=ctx;ctx=g;try{f()}finally{ctx=prev}}})}catch(err){console.warn('Objets 3D',err)}if(rendered){cc.clearRect(0,0,V.w,V.h);FL.length=0;}else flush();
  var vg=cc.createRadialGradient(V.w/2,V.h*.5,Math.min(V.w,V.h)*.45,V.w/2,V.h*.5,Math.max(V.w,V.h)*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');cc.fillStyle=vg;cc.fillRect(0,0,V.w,V.h);
  if(V.pick){var it=V.items.filter(function(x){return x.n===V.pick.n})[0];if(it){cc.strokeStyle='rgba(255,210,90,.9)';cc.lineWidth=2;cc.beginPath();cc.arc(it.x,it.y,it.r*.8,0,7);cc.stroke()}}
  cc.font='12px sans-serif';cc.textAlign='center';var tw=cc.measureText('Glisse pour tourner, pince pour zoomer, touche une pièce').width+22;cc.fillStyle='rgba(8,18,15,.72)';cc.beginPath();cc.moveTo(V.w/2-tw/2+10,V.h-21);cc.arcTo(V.w/2+tw/2,V.h-21,V.w/2+tw/2,V.h-1,10);cc.arcTo(V.w/2+tw/2,V.h-1,V.w/2-tw/2,V.h-1,10);cc.arcTo(V.w/2-tw/2,V.h-1,V.w/2-tw/2,V.h-21,10);cc.arcTo(V.w/2-tw/2,V.h-21,V.w/2+tw/2,V.h-21,10);cc.fill();cc.fillStyle='rgba(255,255,255,.78)';cc.fillText('Glisse pour tourner, pince pour zoomer, touche une pièce',V.w/2,V.h-6);
}
L.annoter=function(){};/* les mesures sont en pastilles légères : ni bandeau ni schéma ne couvrent l'objet */
var hudT=0;
function hud(){var h=$('hud');if(!h)return;var t=performance.now();if(t-hudT<250)return;hudT=t;var s='';
  var mx=V.w<500?2:3;[].slice.call(document.querySelectorAll('#jauges .barre'),0,mx).forEach(function(b){var tt=b.querySelector('.t'),sp=tt&&tt.querySelector('span');if(!tt)return;s+='<span>'+L.esc(tt.firstChild.textContent.trim())+' <b>'+L.esc(sp?sp.textContent:'')+'</b></span>'});
  if(h.__s!==s){h.innerHTML=s;h.__s=s}}
L.init({jeu:"objets-lontan"});
choisir('lampe');
L.loop(function(dt){dt=Math.min(.1,dt);T+=dt;var o=O[cur];if(o)o.pas(dt);hud()},dessin);
})();
