// Les monuments de Port-Louis, modelés dans Blender (outils/carte-maurice/monuments.py) : Citadelle, cathédrale Saint-Louis, Marché central, théâtre, mosquée Jummah et hippodrome du Champ de Mars.
// Ils remplacent les bâtiments simples de leur emprise. Longueurs des modèles en mètres, x et -z du modèle = les deux axes du plan OpenStreetMap.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const GENRE={f:1,b:2,l:3,t:4,d:5,s:6,h:7,g:8,o:0};
// centre [est, nord] en UTM 40 sud, angle du modèle, emprise vidée de ses bâtiments et de ses arbres, murs [x0,x1,y0,y1,haut], paliers où l'on marche
const halle=(L,l,cx,cy)=>{const M=[],c=l*.29;for(const s of[-1,1])M.push([-L/2,L/2,s*(l/2-.15)-.2,s*(l/2-.15)+.2,2.2]);const N=Math.max(1,Math.round(L/5.2)),p=L/N;for(let k=0;k<N;k++)for(const s of[-1,1])for(const q of[c+1.5,c-1.3])M.push([-L/2+(k+.5)*p-(p-1.6)/2,-L/2+(k+.5)*p+(p-1.6)/2,s*q-.65,s*q+.65,1.9]);return M.map(m=>[m[0]+cx,m[1]+cx,m[2]+cy,m[3]+cy,m[4]])};
const AL=1.65,XP=-9.2;
// ---- hippodrome du Champ de Mars : axe de la piste de gravier, tiré de la même voie OpenStreetMap que le modèle
const AXE=[228.8,-46.9,224.5,-56,219.8,-64.8,214.2,-73,208,-80.9,201.1,-88.1,193.4,-94.5,185.4,-100.4,176.9,-105.8,168.1,-110.5,158.9,-114.5,149.5,-118,139.9,-120.7,130,-121.8,120,-121.9,110,-121.8,100,-121.7,89.9,-121.6,79.9,-121.5,69.9,-121.4,59.9,-121.3,49.8,-121.2,39.8,-121.1,29.8,-121,19.8,-121,9.7,-121,-0.3,-121,-10.3,-121,-20.3,-121,-30.3,-121,-40.4,-121,-50.4,-121,-60.4,-121,-70.4,-121,-80.5,-121,-90.5,-121,-100.5,-121,-110.5,-121,-120.6,-121,-130.6,-120.8,-140.5,-119.6,-150.3,-117.5,-160,-115,-169.5,-112,-178.5,-107.7,-187,-102.5,-195.1,-96.6,-202.8,-90.2,-210.3,-83.5,-217.4,-76.5,-224.1,-69.1,-229.9,-61,-234.7,-52.2,-238.2,-42.9,-240.7,-33.2,-243.1,-23.5,-245.6,-13.7,-247.6,-4,-248.4,6,-248.7,16,-248.2,26,-246.7,35.8,-244,45.5,-240.4,54.8,-236.1,63.8,-231.4,72.7,-225.6,80.8,-219,88.3,-212,95.4,-204.4,101.9,-196.5,108.1,-188.2,113.5,-179.4,118.4,-170.4,122.8,-161,126,-151.4,128.8,-141.5,130.6,-131.6,131.6,-121.6,132.1,-111.6,132.2,-101.5,132.4,-91.5,132.6,-81.5,132.7,-71.5,132.9,-61.4,133,-51.4,133,-41.4,133,-31.4,133,-21.3,133,-11.3,133,-1.3,133,8.7,133,18.8,132.8,28.8,132.5,38.8,132.3,48.8,132.1,58.8,132.2,68.9,132.4,78.9,132.7,88.9,132.8,98.9,132.3,108.8,131.2,118.7,129.5,128.3,126.8,137.6,123,146.7,118.9,155.7,114.5,164.6,109.9,173.5,105.2,182,100,190.4,94.5,198.6,88.7,205.8,81.9,212.6,74.5,219.1,67,224.9,58.8,229.7,50,233.6,40.8,236.3,31.2,238.3,21.4,239.7,11.5,239.9,1.5,239.3,-8.5,237.9,-18.4,235.7,-28.1,232.5,-37.6];
const ecart=p=>{let m=1e9,s=1;const n=AXE.length;for(let k=0;k<n;k+=2){const a=AXE[k],b=AXE[k+1],c=AXE[(k+2)%n]-a,e=AXE[(k+3)%n]-b,t=Math.min(1,Math.max(0,((p[0]-a)*c+(p[1]-b)*e)/(c*c+e*e))),x=p[0]-a-c*t,y=p[1]-b-e*t,d=x*x+y*y;if(d<m){m=d;s=x*e-y*c>0?-1:1}}return Math.sqrt(m)*s};
const bord=y=>{const t=Math.min(1,Math.max(0,(y+121)/240));return 15.6+2*t*t*(3-2*t)},rond=(x,y,r)=>(p,d=0)=>Math.hypot(p[0]-x,p[1]-y)<r+d;
const passage=p=>Math.abs(p[0]+243)<28&&Math.abs(p[1]+48)<4.6||Math.abs(p[0]-238)<28&&Math.abs(p[1]+49)<4.6||Math.abs(p[0]-126)<3&&Math.abs(p[1]-139)<12;
const local=(q,p)=>{const c=Math.cos(q[2]),s=Math.sin(q[2]),x=p[0]-q[0],y=p[1]-q[1];return[x*c+y*s,y*c-x*s]};
const TA=-.5634,TX=t=>[160.5+t*Math.cos(TA)-2.2*Math.sin(TA),141.3+t*Math.sin(TA)+2.2*Math.cos(TA)],ROI=[-20.1,-52.1],TOMBE=[191.2,-56.1];
// gradins où l'on monte : [milieu du premier rang, angle, demi-longueur, profondeur, montée par mètre]
const GRADINS=[...[31,69.6,108.2].map(x=>[x,166.6,0,16.8,11.05,.4/.85]),...[0,1,2,3].map(k=>[...TX(10.2+19.9*k),TA,9.6,14.4,.42/.9])];
const FOOT=[[[-164.8,14.6],[-144.4,14.2],[-143.1,54.8],[-163.6,55.3]],[[-166,61.9],[-143.8,61.5],[-140.7,101.4],[-162.8,102.6]]];
const angle=(p,c,a)=>{const t=Math.atan2(p[1]-c[1],p[0]-c[0])-a;return Math.abs(Math.atan2(Math.sin(t),Math.cos(t)))};
// hauteur donnée au marcheur, pas au dessin : sous 1,8 m une clôture ne l'arrête pas
function clotures(p){const d=ecart(p);if(d>-7&&d<19&&!passage(p)){if(Math.abs(d-4.7)<.22||Math.abs(d-bord(p[1]))<.22)return 2;if(Math.abs(d+5.1)<.2&&p[1]>40&&p[0]>6)return 2}
  let r=Math.hypot(p[0]-ROI[0],p[1]-ROI[1]);if(r>10.2&&r<11.35&&Math.min(...[0,1,2,3].map(k=>angle(p,ROI,k*Math.PI/2)))>.21)return 2;
  r=Math.hypot(p[0]-TOMBE[0],p[1]-TOMBE[1]);if(Math.abs(r-8.6)<.2&&angle(p,TOMBE,Math.PI)*r>1.4)return 2;
  if(p[0]<-140&&p[1]>10&&p[1]<106)for(const Q of FOOT)for(let k=0;k<4;k++){const a=Q[k],b=Q[(k+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l,v=((p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]))/l;if(Math.abs(v)<.2&&u>-.2&&u<l+.2){const n=Math.round(l/3),q=l/n;if(!(k===0&&Math.floor(u/q)===(n>>1)))return 2}}
  return 0}
// ---- le front de mer de Mahébourg (Pointe des Régates) : mètres à l'est et au nord du monument de la bataille du Grand Port
const PLACE=[[8.5,-21.9],[28,4.2],[2.2,21.7],[-18.3,-.3],[-20.2,-19.5],[-8.9,-27]],MURET=[[10.3,-23.2],[30.1,4.6],[2.4,24],[-20.4,-.4]],JETEE=[[37.1,-202.1],[67.7,-224.9]];
const PROM=[[[8.5,-21.9],[8.2,-40.2],[7.9,-51.4],[12.7,-83],[23.9,-107.6],[28.8,-120],[28.7,-143.3],[38.5,-169],[37.1,-202.1],[15.9,-207.2],[-1.7,-217.6],[-3.5,-227.9],[-16.3,-258.5],[-18.9,-269.5]],[[8.2,-40.2],[16.5,-67.5],[39.7,-81.9],[52.7,-95.8],[58.1,-108.5],[46.3,-104.7],[34.8,-108.2],[28.8,-120]],[[18.8,-112.7],[14.9,-155.8],[13.9,-181.2],[37.1,-202.1]]];
const PALMES=[[14.5,9.5],[24,-12],[-12,13.5],[13,-61],[17.5,-96],[33.5,-128],[43,-163],[46,-188]];
const LAMPES=[[8.4,-24],[22.5,-5],[21,9.5],[8.5,18.2],[-6.5,14],[-17.5,-2.5],[-19.5,-18],[10.3,-38],[10,-56],[13.9,-74],[20.5,-94],[27.2,-114],[27.2,-133],[33,-152],[39.8,-176],[39.5,-196]];
const BANCS=[[10,-47,-1.57],[12.6,-66,-1.57],[18.6,-87,-1.57],[26.2,-108,-1.57],[26.4,-137,-1.57],[33.1,-158,-1.57],[16.5,-5,2.21],[-6,10.5,3.96]];
const PIROGUES=[[72,-52,.5],[86,-86,.75],[80,-128,.4],[92,-160,.9],[66,14,.2],[48,46,-.15],[96,-20,.65],[55,-205,2.1],[58.5,-200.5,2.35],[49,-233,.9]];
const trait=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.min(1,Math.max(0,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t)},ligne=(p,L)=>Math.min(...L.slice(1).map((b,i)=>trait(p,L[i],b)));
const dansPoly=(p,P)=>{let c=false;P.forEach((a,i)=>{const b=P[(i+1)%P.length];if(a[1]>p[1]!==b[1]>p[1]&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))c=!c});return c};
const frontVide=(p,d=0)=>dansPoly(p,PLACE)||ligne(p,MURET)<3+d||ligne(p,JETEE)<3+d||PROM.some(L=>ligne(p,L)<2.5+d)||[...PALMES,...LAMPES].some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<3+d);
// le muret du bord de mer, les bancs et la table d'orientation arrêtent le marcheur
const frontCloture=p=>ligne(p,MURET)<.32||Math.hypot(p[0]-15.5,p[1]-7.5)<.85||BANCS.some(b=>{const q=local(b,p);return Math.abs(q[0])<1&&Math.abs(q[1])<.32})?2:0;
export const MONU=[
  {id:'citadelle',nom:'La Citadelle (Fort Adélaïde)',e:553314,n:7770323,r:-.7224,vide:[[-80,-57,-14,24],[-60,61,-26,29]],
   murs:[[-59.2,-36.6,-12.3,15.3,5.6],[-36.6,XP-1.65,-11.3,-9.9,4.9],[XP+1.65,-3,-11.3,-9.9,4.9],[XP-1.75,XP-1.5,-9.9,-8,3.4],[XP+1.5,XP+1.75,-9.9,-8,3.4],[-36.6,-3,12.9,14.3,4.9],[-3,43.4,-18.7,-12.5,7.2],[-3,-1.8,-18.7,-9.9,7.2],[35,43.4,-18.7,-9.9,7.2],[-3,43.4,15.5,22.1,6.6],[-3,-1.8,12.9,22.1,6.6],[37.1,43.4,12.9,22.1,6.6],[46,59.7,-24.8,28,8.6],[36.2,49.8,-24.8,-9.9,8.6],[38.3,49.8,12.9,28,8.6],[-36.3,-31,10,12.6,2.2],[-43.5,XP+3.3,-15.8,-15.35,-6.6],[XP-3,XP+3.3,-15.8,-15.35,.9],[XP+2.95,XP+3.3,-15.8,-11.3,.9],[-23.4,-21.8,8.4,11.8,1.9],[-17.4,-15.8,8.4,11.8,1.9],[-11.4,-9.8,8.4,11.8,1.9]],
   paliers:[[-37,46,-11.3,15.5,()=>0],[-43.5,XP+3,-15.4,-11.2,x=>-7.8*Math.min(1,Math.max(0,(XP-3-x)/31))]],pose:[-36,46,-10,13,.15]},
  {id:'cathedrale',nom:'La cathédrale Saint-Louis',e:552928-.1,n:7770231+.1,r:-Math.PI/4,decale:26.6,vide:[[-17.5,17.5,-1.5,54],[-3.2,3.2,-23,-16]],
   murs:[[-9.4,9.4,-.5,5.4,17],[-14.3,14.3,5.1,46.2,7],[-16.6,16.6,21.9,35.9,11],[-6.1,6.1,46,52.3,10],[-2.9,2.9,-22.3,-16.7,1.9]],
   paliers:[[-18,18,-8,51,(x,y)=>-1.05*Math.max(0,Math.min(1,Math.max(Math.abs(x)-15.5,-5.5-y,y-48.5)/2.45))]],pose:[-12,12,-6.5,3,.7],libre:[-4,4,-24,-15,-.2]},
  {id:'marche',nom:'Le Marché central',e:552528,n:7770673,r:-.774,vide:[[-79,90,-24,27]],pente:true,garde:[[42,71,-60,-3.6],[-26,-9,-60,60]],
   murs:[...halle(78.6,19,30,-13.1),...halle(78.6,19,30.6,16.5),...halle(42.2,23.6,-46.8,-9.9),...halle(40.3,14.6,-45.9,14.1),...[[-12.6,-4.83],[-3.07,-1.75],[1.75,3.07],[4.83,12.6]].map(([a,b])=>[79.6,81.3,AL+a,AL+b,7]),[-70,-69,AL+.2,AL+1.2,4.6],[-70,-69,AL+4.9,AL+5.9,4.6]],paliers:[]},
  {id:'theatre',nom:'Le théâtre de Port-Louis',e:552701.2,n:7770334.2,r:-.801,vide:[[-10.6,10.6,-6.9,43.5],[-9.5,9.5,-13.5,-6.9]],
   murs:[[-7.35,7.35,0,43,12],[-10.35,10.35,4.6,41,7],...[-7.15,-4.29,-1.43,1.43,4.29,7.15].map(x=>[x-.45,x+.45,-4.2,-3.3,4.2]),[-5.3,-3.9,-11.5,-10.1,3],[-11.9,-11.3,-13.9,-13.3,6]],
   paliers:[[-8.2,8.2,-6.9,.1,(x,y)=>.06-1.19*Math.max(0,Math.min(1,(-4.9-y)/1.96))]],pose:[-8,8,-5,-4,.05],libre:[-14,14,-16,-7.05,0],coule:true},
  {id:'mosquee',nom:'La mosquée Jummah',e:552805,n:7770754.5,r:.795,vide:[[-32.6,32.6,-2,50.5]],
   murs:[[-30.5,-20.8,0,11,9],[-20.8,-18.2,0,10,9],[-15,-12.4,0,10,9],[-12.4,-2.4,0,10,6],[-2.4,30.5,0,14,9],[-30.7,-30.1,11,40.2,4.6],[-30.5,-21,40.2,48.7,8],[-21,30.5,34.3,48.7,4.6],[-5.2,30.5,13.6,34.4,4.6],[-29,-5,31.2,34.4,4.6],[-24.9,-23.4,13.1,13.6,4],[-23.15,-18,20.1,25.15,.75]],
   paliers:[[-30,-2,10,31.3,()=>.02],[-18.3,-14.9,-1,10.5,()=>.02]],pose:[-20,-10,-2,31,.08]},
  {id:'hippodrome',nom:'L’hippodrome du Champ de Mars',e:553352,n:7769728,r:-.768,pente:true,rayon:.34,
   lieux:[[...TOMBE,17,'Le tombeau de Malartic'],[...ROI,19,'La statue du roi Édouard VII']],enceinte:p=>ecart(p)<bord(p[1])+1.5||p[0]>13&&p[0]<127&&p[1]>157&&p[1]<232||GRADINS.some(g=>{const q=local(g,p);return Math.abs(q[0])<g[3]+1&&q[1]>-2&&q[1]<g[4]+1}),
   vide:[(p,d)=>{const e=ecart(p);return e>-5.6-d&&e<bord(p[1])+.8+d},[55,75,53,115],[77.5,92.7,54.5,115.2],[94,112.2,53,115.2],[121.6,158,52,102.5],[41.5,120,41,48.5],[13.2,37.8,118.4,123.6],rond(...ROI,18),rond(...TOMBE,9.4),[13,127,164.5,187],[33,119,219,230.5],(p,d)=>GRADINS.some(g=>{const q=local(g,p);return Math.abs(q[0])<g[3]+.6+d&&q[1]>-.6-d&&q[1]<g[4]+.8+d})],
   bati:[rond(...ROI,24),[-168,-139,12,105],[13,127,164,233],[159,241,98,158]],voie:p=>Math.abs(ecart(p))<4,cloture:clotures,gradins:GRADINS,
   ancres:[[64.9,83.8,0,9.5,31],[85.1,84.9,0,7,31],[103.1,84.2,0,8.7,31],[134.9,77.2,0,13,25],[152.5,62.4,0,5,9.6],[151.3,93.1,0,4,6],...GRADINS.map(g=>[g[0]-Math.sin(g[2])*(g[4]+7)/2,g[1]+Math.cos(g[2])*(g[4]+7)/2,g[2],g[3]+(g[2]?.33:2.2),(g[4]+(g[2]?1:9.5))/2+1,g[0],g[1]]),[...TOMBE,0,4,4],[...ROI,0,2.2,2.2],[148,141,0,1.7,1.7],[48,224.6,-.05,14,5.3],[76,224.6,-.05,14,5.3],[104,224.6,-.05,14,5.3]],
   murs:[[63.6,66.2,57.9,109.7,2.7],[83.8,86.4,59.5,110.3,2.7],[101.8,104.4,58.1,110.3,2.7],[133.6,136.2,56.9,97.5,2.7],[187.5,194.9,-59.8,-52.4,2.1],[-22.2,-18,-54.2,-50,5],[34.6,117.4,219.6,229.6,4.6],...[31,69.6,108.2].map(x=>[x-16.8,x+16.8,177.95,186.4,8.6]),[146.6,149.4,139.6,142.4,9]],paliers:[]},
  {id:'saintjean',nom:'L’église Saint-Jean, Quatre Bornes',e:550831.6,n:7760102.4,r:2.366,vide:[[-15.5,16,-31,30],[-17,17,15.5,25]],
   murs:[[-7.9,7.4,-24.5,28,9],[-3.9,3.4,-28,-24.5,9],[-15,15,17.3,22.9,9],[11.1,12.1,-25.5,-24.5,5],[-12.9,-11.9,-20.5,-19.5,5]],paliers:[],pose:[-8,8,-27,28,.05]},
  {id:'front',nom:'Le front de mer de Mahébourg, Pointe des Régates',e:574038.2,n:7743623,r:0,pente:true,rayon:.34,vide:[frontVide],cloture:frontCloture,
   ancres:[[0,0,-.593,3,3],[15.5,7.5,0,1.2,1.2],[33,-194,-.64,2,2],[52.4,-213.5,-.6405,21,2.2,37.1,-202.1],...PIROGUES.map(([x,y,a])=>[x,y,a,4.3,1.8,x,y,'mer'])],
   murs:[[-2.7,2.7,-2.7,2.7,6.4],...LAMPES.map(([x,y])=>[x-.16,x+.16,y-.16,y+.16,4.3]),...PALMES.map(([x,y])=>[x-.22,x+.22,y-.22,y+.22,5]),...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const c=Math.cos(-.64),s=Math.sin(-.64),X=33+(a*c-b*s)*1.25,Y=-194+(a*s+b*c)*1.25;return[X-.12,X+.12,Y-.12,Y+.12,2.5]})],
   // on marche sur la jetée, au-dessus du lagon
   pose:[36.9,37.3,-202.3,-201.9,0],paliers:[[35,69,-226.5,-200,(x,y)=>ligne([x,y],JETEE)<1.45?.17:-1e9]]}];
export async function creerMonuments({sc,gl,air,paquet,sol,W2,H2,fichier='monuments.png'}){
  const B=await paquet(fichier),t=4+B.getUint32(0,true),D=JSON.parse(new TextDecoder().decode(new Uint8Array(B.buffer,B.byteOffset+4,t-4)));
  const faire=o=>air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...o}),'monu',{tete:'attribute vec3 aP;attribute vec4 aG;varying vec3 vP;flat varying vec4 vG;\n',corps:'vP=aP;vG=aG;'},{tete:`varying vec3 vP;flat varying vec4 vG;
    float hm(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*7.13);}
    float bm(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hm(i),hm(i+vec2(1,0)),f.x),mix(hm(i+vec2(0,1)),hm(i+vec2(1,1)),f.x),f.y);}\n`,couleur:`
    {float g=floor(vG.w+.5);vec3 n=normalize(vG.xyz);bool plat=abs(n.y)>.6;vec2 q=plat?vP.xz:vec2(vP.x*n.z-vP.z*n.x,vP.y);vec2 w=max(fwidth(q),vec2(1e-4));float px=max(w.x,w.y);vec3 c=diffuseColor.rgb;
    float b1=bm(q*.35),b2=bm(q*2.3);
    if(g>.5&&g<2.5||g>4.5&&g<5.5){float f=g<1.5?1.:0.,h=g>4.5?.62:f>.5?.46:.40,l=g>4.5?.95:f>.5?1.05:.92,ra=floor(q.y/h),de=hm(vec2(ra,3.))*.8,x=q.x/l+de+ra*.5,bl=floor(x),s=hm(vec2(bl,ra)+7.);
      float jx=min(fract(x),1.-fract(x))*l,jy=min(fract(q.y/h),1.-fract(q.y/h))*h,e=f>.5?.016:.010,j=max(1.-smoothstep(e,e+w.x*1.2,jx),1.-smoothstep(e,e+w.y*1.2,jy));
      float loin=1.-smoothstep(.10,.45,px);c*=mix(1.,.80+.42*s,loin)*(.84+.30*b1)*(.93+.14*b2);
      if(f>.5&&!plat){float co=bm(vec2(q.x*1.3,q.y*.12)),bl2=smoothstep(.70,.86,bm(vec2(q.x*.9+5.,q.y*.28)))*smoothstep(.35,.7,b1);c*=1.-.45*smoothstep(.45,.85,co);c=mix(c,vec3(.50,.49,.46),bl2*.55);c=mix(c,vec3(.56,.55,.52),j*loin*.80);c+=vec3(.035)*(1.-loin);}
      else if(g>4.5)c*=1.-.42*j*loin;
      else{c=mix(c,c*1.5+.02,j*loin*.38);c*=1.-.34*smoothstep(.55,.9,bm(vec2(q.x*1.1,q.y*.10)));}}
    else if(g>2.5&&g<3.5){float y=fract(q.y/.115),k=1.-smoothstep(.03,.10,w.y);c*=mix(.80,.50+.62*y,k);}
    else if(g>3.5&&g<4.5){float k=1.-smoothstep(.03,.10,px);vec2 r=vec2(vP.x,vP.z);float o=.5+.5*sin((abs(vG.x)>abs(vG.z)?r.y:r.x)*41.);c*=mix(1.,.76+.28*o,k)*(.86+.22*b1);}
    else if(g>7.5){float l=1.-smoothstep(.02,.10,px);c*=(.84+.24*b1)*(.92+.16*b2);c*=1.+(hm(floor(q*34.))-.5)*.45*l;}
    else if(g>6.5){float l=1.-smoothstep(.03,.14,px);c=mix(c,vec3(.34,.33,.13),smoothstep(.45,.85,bm(q*.09))*.5);c*=(.74+.44*b1)*(.84+.32*b2);c*=1.+(hm(floor(q*vec2(26.,19.)))-.5)*.5*l;}
    else if(g>5.5){float co=bm(vec2(q.x*1.7,q.y*.16));c*=(.93+.10*b1)*(.965+.07*b2);if(!plat)c*=1.-.13*smoothstep(.55,.95,co)*smoothstep(.3,.7,b1);}
    diffuseColor.rgb=c;}`});
  // les nappes posées au sol (gazon, gravier, lignes) passent devant le terrain, comme les rues
  const mat=faire({}),matSol=faire({polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
  const L=[];for(const m of MONU){const d=D[m.id];if(!d)continue;const g=await gl.parseAsync(new Uint8Array(B.buffer,B.byteOffset+t+d[0],d[1]).slice().buffer,''),A=[],S=[];g.scene.updateMatrixWorld(true);
    const cs=Math.cos(m.r),sn=Math.sin(m.r),dc=m.decale||0;let ox=(m.e-528000)/1000-W2,oz=(7806000-m.n)/1000-H2;
    // repère du plan (x, y) en mètres vers la carte ; decale : le modèle part de la façade, pas du centre
    const vers=(x,y)=>{const Y=y-dc;return[ox+(x*cs-Y*sn)/1000,oz+(-x*sn-Y*cs)/1000]},de=(X,Z)=>{const a=(X-ox)*1000,b=(Z-oz)*1000;return[a*cs-b*sn,-(a*sn+b*cs)+dc]};
    let y0=0;if(m.pose){const[a,b,c,e,h]=m.pose;y0=-1e9;for(let i=0;i<=20;i++)for(let j=0;j<=12;j++){const[X,Z]=vers(a+(b-a)*i/20,c+(e-c)*j/12);y0=Math.max(y0,sol(X,Z))}y0+=h/1000}
    const AN=(m.ancres||[]).map(q=>[q,q[7]==='mer'?0:sol(...vers(q[5]??q[0],q[6]??q[1]))]),pied=(x,y,X,Z)=>{for(const[q,h]of AN){const v=local(q,[x,y]);if(Math.abs(v[0])<=q[3]&&Math.abs(v[1])<=q[4])return h}return sol(X,Z)};
    let yl=0;if(m.libre){const[a,b,c,e,h]=m.libre,[X,Z]=vers((a+b)/2,(c+e)/2);yl=sol(X,Z)+h/1000-y0} // une pièce à part, posée sur son propre terrain
    g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.clone();q.applyMatrix4(o.matrixWorld);const P=q.attributes.position,N=q.attributes.normal,n=P.count,G=new Float32Array(n*4),C=new Float32Array(n*3),W=new Float32Array(n*3),V=new Float32Array(n*3),k=GENRE[o.material.name[0]]||0,c=o.material.color;
      for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),e=N.getZ(i),[X,Z]=vers(x,-z);W[i*3]=X-ox;W[i*3+1]=(m.pente?pied(x,-z,X,Z):m.coule&&-z<m.libre[3]&&-z>m.libre[2]?sol(X,Z):y0)+(m.libre&&!m.coule&&-z<m.libre[3]&&-z>m.libre[2]?yl:0)+y/1000;W[i*3+2]=Z-oz;V[i*3]=a*cs+e*sn;V[i*3+1]=b;V[i*3+2]=-a*sn+e*cs;G.set([a,b,e,k],i*4);C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}
      const h=new T.BufferGeometry();h.setAttribute('aP',P);h.setAttribute('aG',new T.BufferAttribute(G,4));h.setAttribute('position',new T.BufferAttribute(W,3));h.setAttribute('normal',new T.BufferAttribute(V,3));h.setAttribute('color',new T.BufferAttribute(C,3));h.setIndex(q.index);('hgp'.includes(o.material.name[0])?S:A).push(h)});
    const M=new T.Mesh(mergeGeometries(A),mat);M.position.set(ox,0,oz);M.castShadow=M.receiveShadow=true;M.visible=false;sc.add(M);if(S.length){const N=new T.Mesh(mergeGeometries(S),matSol);N.receiveShadow=true;N.renderOrder=1;M.add(N)}if(m.gradins)m.GR=m.gradins.map(g=>[...g,sol(...vers(g[0],g[1]))]);L.push({...m,ox,oz,y0,vers,de,mesh:M})}
  const dans=(R,p,d=0)=>R.some(r=>typeof r==='function'?r(p,d):p[0]>r[0]-d&&p[0]<r[1]+d&&p[1]>r[2]-d&&p[1]<r[3]+d),pres=(X,Z)=>L.filter(m=>Math.abs(X-m.ox)<(m.rayon||.13)&&Math.abs(Z-m.oz)<(m.rayon||.13));
  return{L,
    retire:(X,Z)=>pres(X,Z).some(m=>{const p=m.de(X,Z);return (dans(m.vide,p)||m.bati&&dans(m.bati,p))&&!(m.garde&&dans(m.garde,p)&&!dans(m.murs,p,1))}),
    emprise:(X,Z)=>pres(X,Z).some(m=>dans(m.vide,m.de(X,Z),1.5)),
    haut:(X,Z)=>{let h=-1;for(const m of pres(X,Z)){const p=m.de(X,Z);for(const r of m.murs)if(p[0]>r[0]&&p[0]<r[1]&&p[1]>r[2]&&p[1]<r[3])h=Math.max(h,(m.pente?sol(X,Z):m.y0)+r[4]/1000);
      if(m.cloture){const c=m.cloture(p);if(c)h=Math.max(h,sol(X,Z)+c/1000)}
      if(m.GR)for(const g of m.GR){const q=local(g,p),u=Math.abs(q[0]);if(q[1]>-.1&&q[1]<g[4]+.35&&(u>g[3]-.05&&u<g[3]+.35||q[1]>g[4]&&u<g[3]+.35))h=Math.max(h,g[6]+(Math.max(0,q[1])*g[5]+2)/1000)}}return h},
    palier:(X,Z)=>{let h=sol(X,Z);for(const m of pres(X,Z)){const p=m.de(X,Z);for(const r of m.paliers)if(p[0]>r[0]&&p[0]<r[1]&&p[1]>r[2]&&p[1]<r[3])h=Math.max(h,m.y0+r[4](p[0],p[1])/1000);if(m.pente&&!m.GR&&dans(m.vide,p))h+=.00003;
      if(m.GR){if(m.enceinte(p))h+=.0001;for(const g of m.GR){const q=local(g,p);if(Math.abs(q[0])<g[3]&&q[1]>0&&q[1]<g[4])h=Math.max(h,g[6]+(q[1]*g[5]+.2)/1000)}}}return h},
    voie:(A,B)=>{let n=0;for(let i=0;i<A.length;i++)if(pres(A[i],B[i]).some(m=>m.voie&&m.voie(m.de(A[i],B[i]))))n++;return A.length>1&&n>=A.length*.7},
    nom:(X,Z)=>{for(const m of pres(X,Z))if(m.enceinte){const p=m.de(X,Z),l=m.lieux.find(l=>Math.hypot(p[0]-l[0],p[1]-l[1])<l[2]);if(l)return l[3];if(m.enceinte(p))return m.nom}const m=pres(X,Z).find(m=>!m.enceinte&&dans(m.vide,m.de(X,Z),14));return m?m.nom:''},
    montrer:(x,z,h,v)=>{for(const m of L)m.mesh.visible=v&&Math.hypot(x-m.ox,z-m.oz,h)<9}};
}
