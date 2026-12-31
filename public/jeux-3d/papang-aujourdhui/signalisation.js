// Signalisation de Saint-Denis : panneaux et feux RELEVÉS sur des photos de rue Panoramax en Licence Ouverte 2.0 (25 décembre 2026,
// outils/papang-aujourdhui/signalisation_reelle.py et feux_reels.py), jamais placés par règle ; l'est de la ville et
// Sainte-Marie le 29 décembre 2026 (PAPANG_MOITIE=est). Ce qu'aucune photo ne montre n'est pas posé.
// Plots réfléchissants sur la ligne blanche. Longueurs en km.
import{Lignes}from'./cases.js';
import {GLSL_RETRO} from './souterrains.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export const CYCLE=40; // secondes : 17 de vert, 3 d'orange, pour chacun des deux axes à son tour
export function etatFeu(F,t){if(F.eteint)return 'eteint';const s=(t+F.off)%CYCLE,axe=s<CYCLE/2?0:1;if(F.ph!==axe)return 'rouge';return s%(CYCLE/2)<CYCLE/2-3?'vert':'orange'}

const PANNEAUX=['stop','cedez','interdit','pieton','giratoire','v30','v50','v70','v90','zone30','nonstat','nonarret','parking'];
export function creerSignalisation({bordures=null,sc,air,U,sol,RU,chaussee,cache=null,toitEn,DX,DZ,LX,LZ,X0,Z0,releve=null}){
  const par=Array.from({length:DX*DZ},()=>({mats:[],feux:[],stop:[],cedez:[],interdit:[],pieton:[],giratoire:[],v30:[],v50:[],v70:[],v90:[],zone30:[],nonstat:[],nonarret:[],parking:[],lignes:[],bandes:new Lignes(['x','z','y','a','lg','la','pe','k'],2)}));
  const dalle=(x,z)=>{const i=clamp(Math.floor((x-X0)/LX),0,DX-1),j=clamp(Math.floor((z-Z0)/LZ),0,DZ-1);return par[j*DX+i]};
  const COMPTE={carrefours:0,feux:0,stop:0,cedez:0,interdit:0,pieton:0,giratoire:0,v30:0,v50:0,v70:0,v90:0,zone30:0,nonstat:0,nonarret:0,parking:0};
  // ---------- les relevés : chaque panneau est à la place que montrent les photos
  const FEUX=[],POINTS=[],SANS=[]; // SANS : STOP et CÉDEZ-LE-PASSAGE qu'aucune rue proche ne prend de face (rattachés plus loin au bout de rue le plus proche)
  // les rues carrossables rangées par cases de 20 m, pour retrouver à laquelle un panneau s'adresse
  const CASES=new Map();for(const L of RU)for(const r of L){if(r.pos!==0||r.t>4||r.w<.003)continue;for(let i=1;i<r.X.length;i++){const k=Math.round((r.X[i]+r.X[i-1])/.04)+','+Math.round((r.Z[i]+r.Z[i-1])/.04);(CASES.get(k)||CASES.set(k,[]).get(k)).push([r,i])}}
  // la rue que suit un conducteur qui voit le panneau de face (dx, dz = sa marche) : la plus proche, le panneau de préférence à sa droite
  function rueDe(p,dx,dz){let m=null,mc=.012;const ci=Math.round(p.x/.02),cj=Math.round(p.z/.02);for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(const[r,n]of CASES.get((ci+i)+','+(cj+j))||[]){
      const ax=r.X[n-1],az=r.Z[n-1],bx=r.X[n]-ax,bz=r.Z[n]-az,l=Math.hypot(bx,bz);if(l<1e-6)continue;const al=(bx*dx+bz*dz)/l;if(Math.abs(al)<.8)continue;const b=al>0?1:0;if((r.f&3)===(b?2:1))continue;
      const u=clamp(((p.x-ax)*bx+(p.z-az)*bz)/(l*l),0,1),ex=p.x-ax-bx*u,ez=p.z-az-bz*u,d=Math.hypot(ex,ez),droite=(-dz*ex+dx*ez)>0,c=d+(droite?0:.003);
      if(c<mc){mc=c;const s=r.S[n-1]+(r.S[n]-r.S[n-1])*u;m={r,b,recul:b?r.L-s:s,sx:ax+bx*u,sz:az+bz*u,dx:bx/l*(b?1:-1),dz:bz/l*(b?1:-1),w:r.w,ex,ez,d}}}return m}
  // un panneau tombé sur la chaussée (précision des photos : quelques mètres) est ramené au bord ; au-delà il n'est pas posé
  function auBord(p,dx,dz){for(const g of[0,.0008,.0016,.0024,.0032,.004])for(const s of g?[1,-1]:[1]){const x=p.x-dz*g*s,z=p.z+dx*g*s;if(!chaussee(x,z,-.2)&&!(toitEn(x,z)>0))return{x,z}}
    for(const l of[.0015,-.0015,.003,-.003])for(const g of[0,.0008,.0016,.0024,.0032,.004,.0055])for(const s of g?[1,-1]:[1]){const x=p.x-dz*g*s+dx*l,z=p.z+dx*g*s+dz*l;if(!chaussee(x,z,-.2)&&!(toitEn(x,z)>0))return{x,z}} // jusqu'à 5,5 m du point relevé, et 3 m le long de la rue
    // relevé à la main : deux feux sont sous un balcon, que l'emprise du bâtiment avale ; on sort juste de l'emprise, au ras du trottoir
    if(p.rue)for(let g=.0004;g<.0025;g+=.0002)for(const s of[1,-1]){const x=p.x-dz*g*s,z=p.z+dx*g*s;if(!(toitEn(x,z)>0))return{x,z}}return null}
  // un panneau et un feu relevés sur le même poteau gardent la même place ; le panneau passe alors devant le mât
  const POTEAU=new Map(),cleP=q=>q.lat+','+q.lon,NB=new Map();for(const q of releve?releve.panneaux:[])NB.set(cleP(q),(NB.get(cleP(q))||0)+1);
  for(const q of releve?releve.panneaux:[]){const a=q.face*Math.PI/180,nx=Math.sin(a),nz=-Math.cos(a),dx=-nx,dz=-nz,m=rueDe(q,dx,dz),p=POTEAU.get(cleP(q))||auBord(q,dx,dz);
    // STOP et CÉDEZ-LE-PASSAGE : la ligne au sol se rattache même quand le poteau ne trouve pas de place (emprise d'un bâtiment, précision des photos).
    // Un panneau à plus de 15 m d'un bout de rue vise en général la rue d'à côté, celle qui arrive au carrefour : on la cherche d'abord (SANS, plus bas).
    if((q.t==='stop'||q.t==='cedez')&&!(cache&&cache(q.x,q.z))){if(m&&m.recul<=.015)(m.r[q.t]||(m.r[q.t]=[]))[m.b]=m.recul;else SANS.push({x:q.x,z:q.z,dx,dz,t:q.t,m})}
    if(!p)continue;POTEAU.set(cleP(q),p);
    const o={...p,a:Math.atan2(nx,nz),dx,dz,w:m?m.w:.006};
    if(q.t==='feu'){const F={...o,eteint:q.eteint,lu:q.rue,sx:m?m.sx:p.x-dz*-.004,sz:m?m.sz:p.z+dx*-.004,recul:m?m.recul:.004,dx:m?m.dx:dx,dz:m?m.dz:dz,m};FEUX.push(F);POINTS.push(F)}
    else{if(!par[0][q.t])continue;if(NB.get(cleP(q))>1&&q.rue)o.av=.00017;dalle(p.x,p.z)[q.t].push(o);COMPTE[q.t]++;const lim={v30:30,v50:50,v70:70,v90:90,zone30:30}[q.t];if(lim&&m)(m.r.lim||(m.r.lim=[]))[m.b]=lim;
      }}
  // les feux d'un même carrefour (moins de 40 m) partagent leur cycle : un axe est vert pendant que l'autre est rouge
  const reste=new Set(FEUX);for(const F of FEUX){if(!reste.has(F))continue;const q=[F];reste.delete(F);for(let i=0;i<q.length;i++)for(const G of reste)if(Math.hypot(G.x-q[i].x,G.z-q[i].z)<.028){q.push(G);reste.delete(G)}
    const off=hash(F.x,F.z)*CYCLE;for(const G of q){G.off=off;G.ph=Math.abs(G.dx*F.dx+G.dz*F.dz)>.7?0:1;dalle(G.x,G.z).feux.push(G);if(G.m)(G.m.r.feu||(G.m.r.feu=[]))[G.m.b]=G}COMPTE.carrefours++;COMPTE.feux+=q.length}
  // ---------- le marquage au sol (26 décembre 2026, refait à la demande de KWélafé : « tous les tracés sont mal réalisés »).
  // Avant : des traits lus sur la photo aérienne, posés tels quels, souvent à côté des voies, en morceaux, et sans ligne de STOP. Maintenant chaque ligne
  // est calculée par l'ingénieur routier (KwFX_ROUTIER.reseau) sur l'axe même qui dessine la chaussée, selon l'IISR, 7e partie : axe, lignes de voies, rives,
  // ligne continue dans les virages aveugles et à l'approche des carrefours réglés, avertissement T3, STOP, CÉDEZ-LE-PASSAGE (panneaux relevés et entrées
  // de giratoire), effet des feux, passages piétons recalés sur l'axe, voies de bus et bandes cyclables (fiche IGN), flèches de sélection.
  // La photo ne sert plus qu'à dire si une petite rue est marquée. Niveau C : déduit du cahier des charges, pas relevé. ?marquage27=0 : sans marquage.
  const MQ={actif:false,compte:null,pieces:0,symboles:0,ms:0};
  if(window.KwFX_ROUTIER&&KwFX_ROUTIER.reseau&&!/[?&]marquage27=0/.test(location.search)){const t0=performance.now();MQ.actif=true;
    const PH=releve&&releve.lignes||[],GL=new Map(),gk=(x,z)=>Math.floor(x/.004)*65536+Math.floor(z/.004);
    for(const [x1,z1,x2,z2] of PH){const x=(x1+x2)/2,z=(z1+z2)/2,l=Math.hypot(x2-x1,z2-z1)||1e-9,c=gk(x,z);(GL.get(c)||GL.set(c,[]).get(c)).push([x,z,(x2-x1)/l,(z2-z1)/l])}
    const couvert=(x,z,ax,az)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [px,pz,ux,uz] of GL.get(gk(x,z)+a*65536+b)||[]){const dx=px-x,dz=pz-z;if(Math.abs(dx*ax+dz*az)>.007||Math.abs(-dx*az+dz*ax)>.0035)continue;if(Math.abs(ux*ax+uz*az)>.85)return true}return false};
    // panneaux STOP, CÉDEZ-LE-PASSAGE et feux relevés : leur place le long de la rue (à plus de 60 m d'un bout, le panneau ne vise sans doute pas cette rue)
    const arrets=r=>{const A=[];for(const t of['feu','stop','cedez'])(r[t]||[]).forEach((v,b)=>{if(v==null)return;const rec=t==='feu'?v.recul:v;if(!(rec<=.06))return;A.push({s:(b?r.L-rec:rec)*1000,vers:b?1:-1,type:t})});return A};
    // un STOP ou un CÉDEZ-LE-PASSAGE que la recherche fine n'a rattaché à aucune rue : le bout de rue le plus proche (20 m), abordé dans le sens où le panneau se lit
    // le carrefour : un nœud où se rejoignent au moins trois rues, devant le panneau (dans le sens où il se lit), à 22 m au plus ; la rue qui y arrive dans ce sens
    // (direction prise sur ses 6 derniers mètres, et non sur son dernier segment). À défaut, l'ancien rattachement s'il est à moins de 60 m d'un bout.
    const NOEUD=new Map(),nk=(x,z)=>Math.round(x/.0008)+','+Math.round(z/.0008);for(const L of RU)for(const r of L){if(r.t>4||r.X.length<2||r.L<.002)continue;for(const b of[0,1]){const i=b?r.X.length-1:0,k=nk(r.X[i],r.Z[i]);NOEUD.set(k,(NOEUD.get(k)||0)+1)}}
    const deg=(x,z)=>{let n=0;const a=Math.round(x/.0008),b=Math.round(z/.0008);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)n+=NOEUD.get((a+i)+','+(b+j))||0;return n};
    const recule=(r,b,d)=>{const n=r.X.length;let i=b?n-1:0,st=b?-1:1,reste=d;while(i+st>=0&&i+st<n){const l=Math.hypot(r.X[i+st]-r.X[i],r.Z[i+st]-r.Z[i]);if(l>=reste){const f=reste/l;return[r.X[i]+(r.X[i+st]-r.X[i])*f,r.Z[i]+(r.Z[i+st]-r.Z[i])*f]}reste-=l;i+=st}return[r.X[i],r.Z[i]]};
    for(const q of SANS){let m=null,mc=1e9,mal=0;for(const L of RU)for(const r of L){if(r.t>4||r.X.length<2||r.L<.002)continue;for(const b of[0,1]){if((r.f&3)===(b?2:1))continue;const n=r.X.length,i=b?n-1:0,ex=r.X[i]-q.x,ez=r.Z[i]-q.z,d=Math.hypot(ex,ez);if(d>.022)continue;
        const al=ex*q.dx+ez*q.dz,lat=Math.abs(-ex*q.dz+ez*q.dx);if(al<-.006||lat>.014)continue;if(deg(r.X[i],r.Z[i])<3)continue;
        const [px,pz]=recule(r,b,Math.min(.006,r.L*.8)),ax=r.X[i]-px,az=r.Z[i]-pz,l=Math.hypot(ax,az)||1,co=(ax*q.dx+az*q.dz)/l;if(co<.5)continue;
        const c=d+(1-co)*.012;if(c<mc){mc=c;m={r,b};mal=Math.max(0,al)}}}
      if(m)(m.r[q.t]||(m.r[q.t]=[]))[m.b]=Math.min(mal,.012);else if(q.m&&q.m.recul<=.06)(q.m.r[q.t]||(q.m.r[q.t]=[]))[q.m.b]=q.m.recul}
    const rues=[];for(const L of RU)for(const r of L){if(r.t>4||r.X.length<2||r.L<.002)continue;const agg=!!(r.f&4),pieton=!!((r.g||0)&32);
      const grande=r.im<=4||!agg||(r.t>=1&&r.t<=3),axe=!pieton&&(grande||KwFX_ROUTIER.couverture(r.X,r.Z,r.S,couvert,{echelle:1000})>=.15);
      const lim=r.lim?Math.min(...r.lim.filter(v=>v)):0;
      rues.push({X:r.X,Z:r.Z,Y:r.pos>0?r.X.map((x,i)=>Math.max(r.Y[i],sol(x,r.Z[i])+.00004)+.00012-.00016):null,largeur:r.w*1000,sens:r.f&3,voies:r.nv||0,V:lim||(r.t===2?90:agg?50:80),type:r.t,importance:r.im,agglomeration:agg,axe,
        velo:(r.g||0)&4?0:(r.g||0)&3,bus:((r.g||0)>>3)&3,bouts:[null,null],arrets:arrets(r)})}
    const res=KwFX_ROUTIER.reseau(rues,{echelle:1000,passages:releve&&releve.passages||[]});MQ.compte=res.compte;
    for(const p of res.pieces){if(bordures&&!bordures.ligne(p))continue;const x=(p[0]+p[2])/2,z=(p[1]+p[3])/2;if(cache&&cache(x,z))continue;const lg=Math.hypot(p[2]-p[0],p[3]-p[1]);if(lg<1e-6)continue;
      const y1=p[6]!=null?p[6]:sol(p[0],p[1]),y2=p[7]!=null?p[7]:sol(p[2],p[3]);dalle(x,z).bandes.push({x,z,y:(y1+y2)/2,a:Math.atan2(p[2]-p[0],p[3]-p[1]),lg,la:p[4],pe:-Math.atan2(y2-y1,lg),k:p[5]});MQ.pieces++}
    for(const q of res.symboles){if(cache&&cache(q.x,q.z))continue;(dalle(q.x,q.z).symboles||(dalle(q.x,q.z).symboles=[])).push({...q,y:q.y!=null?q.y:sol(q.x,q.z)});MQ.symboles++}
    // places de stationnement relevées sur la photo aérienne (outils/papang-aujourdhui/stationnement_reel.py) : lignes blanches de 2u (IISR art. 118-2 A, 10 cm en ville).
    // Seulement les traits vus, complétés au même pas sous les voitures ; rien sous un toit. Les lignes jaunes ne sont pas posées : la photo à 15 cm ne les montre pas.
    // Le jeu borde les rues de ville d'un trottoir de 1,60 m (supposé) là où la photo montre parfois les places au ras de la chaussée : le trait commence au bout du trottoir.
    MQ.places=0;for(const p0 of releve&&releve.places||[]){const sur=(f)=>chaussee(p0[0]+(p0[2]-p0[0])*f,p0[1]+(p0[3]-p0[1])*f,-1.65);let f0=0;while(f0<1&&sur(f0))f0+=.05;let f1=1;while(f1>f0&&sur(f1))f1-=.05;if(f1-f0<.3)continue;
      const p=[p0[0]+(p0[2]-p0[0])*f0,p0[1]+(p0[3]-p0[1])*f0,p0[0]+(p0[2]-p0[0])*f1,p0[1]+(p0[3]-p0[1])*f1],x=(p[0]+p[2])/2,z=(p[1]+p[3])/2;if(cache&&cache(x,z))continue;if(toitEn(x,z)>0||toitEn(p[0],p[1])>0||toitEn(p[2],p[3])>0)continue;
      const lg=Math.hypot(p[2]-p[0],p[3]-p[1]);if(lg<1e-6)continue;const y1=sol(p[0],p[1]),y2=sol(p[2],p[3]);dalle(x,z).bandes.push({x,z,y:(y1+y2)/2,a:Math.atan2(p[2]-p[0],p[3]-p[1]),lg,la:.0001,pe:-Math.atan2(y2-y1,lg),k:11});MQ.places++}
    for(const D of par)D.bandes.finir();res.compte.places=MQ.places;COMPTE.marquage=res.compte;MQ.ms=Math.round(performance.now()-t0)}
  // ---------- les plots : dans les vides de la ligne blanche, là où elle est peinte (mêmes règles que la chaussée dans ville.js)
  function plots(k){return[]; /* pas de plots : aucun relevé ne les montre (25 décembre 2026) */const L=[];for(const r of RU[k]){if(r.pos!==0||r.t>3)continue;const hw=r.w*500,sg=(r.t<=3&&r.im<=4?1:0)*((r.f&3)===0&&r.t===0?1:0)+(r.t>=1?2:0),axe=sg%2===1&&hw>2.4,large=sg>1&&hw>4.5;if(!axe&&!large)continue;
      const pas=large?13:8,dec=large?4.5:2.2,t0=r.f>>3&1,t1=r.f>>4&1;let i=1;for(let s=dec;s<r.L*1000;s+=pas){const u=s/1000,loin=Math.min(t0?s:99,t1?r.L*1000-s:99);if(loin<9)continue;while(i<r.S.length-1&&r.S[i]<u)i++;const f=(u-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),x=r.X[i-1]+(r.X[i]-r.X[i-1])*f,z=r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f;if(cache&&cache(x,z))continue;
        // la hauteur de la chaussée dessinée : droite entre deux points tous les 4 m, ou le sol là où il la dépasse
        const l=r.S[i]-r.S[i-1],n=Math.max(1,Math.ceil(l/.004)),j=Math.min(n-1,Math.floor(f*n)),g=f*n-j,H=q=>sol(r.X[i-1]+(r.X[i]-r.X[i-1])*q/n,r.Z[i-1]+(r.Z[i]-r.Z[i-1])*q/n);
        L.push([x,z,Math.atan2(r.X[i]-r.X[i-1],r.Z[i]-r.Z[i-1]),Math.max(H(j)*(1-g)+H(j+1)*g,sol(x,z))+.00016])}}return L}
  // ---------- les formes
  const toile=(faire)=>{const c=document.createElement('canvas');c.width=c.height=128;faire(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const poly=(g,pts,f)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=f;g.fill()};
  const rond=(g,r,f)=>{g.beginPath();g.arc(64,64,r,0,7);g.fillStyle=f;g.fill()};
  const octo=r=>Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return[64+Math.cos(a)*r,64+Math.sin(a)*r]});
  const FACES={stop:g=>{poly(g,octo(63),'#fff');poly(g,octo(58),'#c4161c');g.fillStyle='#fff';g.font='bold 38px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',64,66)},
    ...Object.fromEntries([30,50,70,90].map(v=>['v'+v,g=>{rond(g,60,'#c4161c');rond(g,45,'#fff');g.fillStyle='#111';g.font='700 52px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(v,64,68)}])),
    zone30:g=>{g.fillStyle='#fff';g.fillRect(14,4,100,120);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(16,6,96,116);g.fillStyle='#111';g.font='700 22px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('ZONE',64,26);for(const[r,f]of[[36,'#c4161c'],[27,'#fff']]){g.beginPath();g.arc(64,78,r,0,7);g.fillStyle=f;g.fill()};g.fillStyle='#111';g.font='700 30px Arial';g.fillText('30',64,80)},
    nonstat:g=>{rond(g,60,'#c4161c');rond(g,46,'#1b4f9c');g.strokeStyle='#c4161c';g.lineWidth=13;g.beginPath();g.moveTo(28,28);g.lineTo(100,100);g.stroke()},
    nonarret:g=>{rond(g,60,'#c4161c');rond(g,46,'#1b4f9c');g.strokeStyle='#c4161c';g.lineWidth=13;g.beginPath();g.moveTo(28,28);g.lineTo(100,100);g.moveTo(100,28);g.lineTo(28,100);g.stroke()},
    parking:g=>{g.fillStyle='#1b4f9c';g.fillRect(8,8,112,112);g.fillStyle='#fff';g.font='700 90px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('P',64,70)},
    giratoire:g=>{poly(g,[[64,6],[124,112],[4,112]],'#c4161c');poly(g,[[64,28],[105,100],[23,100]],'#fff');g.strokeStyle='#111';g.lineWidth=5;for(let i=0;i<3;i++){const a=i*2.094;g.beginPath();g.arc(64,77,15,a,a+1.5);g.stroke();const e=a+1.5,x=64+15*Math.cos(e),y=77+15*Math.sin(e),t=e+1.57;poly(g,[[x+8*Math.cos(t),y+8*Math.sin(t)],[x+6*Math.cos(e),y+6*Math.sin(e)],[x-6*Math.cos(e),y-6*Math.sin(e)]],'#111')}},
    cedez:g=>{poly(g,[[1,10],[127,10],[64,122]],'#c4161c');poly(g,[[24,24],[104,24],[64,95]],'#fff')},
    interdit:g=>{rond(g,63,'#fff');rond(g,59,'#c4161c');g.fillStyle='#fff';g.fillRect(22,53,84,22)},
    pieton:g=>{g.fillStyle='#fff';g.fillRect(0,0,128,128);g.fillStyle='#1456a8';g.fillRect(5,5,118,118);poly(g,[[64,14],[116,108],[12,108]],'#fff');g.strokeStyle='#111';g.lineWidth=7;g.lineCap='round';g.beginPath();g.arc(68,48,4,0,7);g.moveTo(66,58);g.lineTo(60,78);g.moveTo(60,78);g.lineTo(50,100);g.moveTo(60,78);g.lineTo(74,90);g.lineTo(76,101);g.moveTo(65,62);g.lineTo(51,73);g.moveTo(65,63);g.lineTo(80,73);g.stroke();g.fillStyle='#111';for(const x of[28,48,68,88])g.fillRect(x,104,11,4)}};
  // peinture usée : elle laisse voir l'enrobé par petites plaques, davantage par endroits (aspect supposé, la place des lignes ne change pas)
  const neuve=/[?&]route27=0/.test(location.search),USURE=neuve?'':`float uh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ub(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(uh(i),uh(i+vec2(1,0)),f.x),mix(uh(i+vec2(0,1)),uh(i+vec2(1,1)),f.x),f.y);}\n`,USE=neuve?'':`{vec2 p=mod(vPw.xz*1000.,512.);float d=distance(vPw,cameraPosition)*1000.,z=smoothstep(.35,.8,ub(p*.16)),w=ub(p*4.7)*.5+ub(p*13.)*.3+ub(p*41.)*.2,a=smoothstep(.60-.13*z,.72-.10*z,w);
  diffuseColor.rgb=mix(diffuseColor.rgb*(.80+.16*ub(p*2.1))*vec3(1.,.985,.95),vec3(.11,.107,.10),mix(.16+.12*z,a*.86,1.-smoothstep(18.,55.,d)));}`;
  const gris=air(new T.MeshLambertMaterial({color:0x8b8f93}),'sigg'),noir=air(new T.MeshLambertMaterial({color:0x17181a}),'sign'),blanc=air(new T.MeshLambertMaterial({color:0xd8d8d2,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-10}),'sigb',{}, {tete:GLSL_RETRO+USURE,couleur:USE,emis:'totalEmissiveRadiance+=diffuseColor.rgb*(uNuit*.16+.75*kwRetro(vPw));'});
  // marques au sol dessinées : flèches de sélection (5 m de long en ville, IISR chap. III), « BUS » et vélo ; la pointe va dans le sens de la marche (+Z local)
  const peinture=(lw,lh,faire)=>{const c=document.createElement('canvas');c.width=lw;c.height=lh;const g=c.getContext('2d');g.fillStyle='#fff';g.strokeStyle='#fff';faire(g,lw,lh);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const fleche=(g,W,H,tg)=>{ // tg : 0 tout droit, -1 à gauche, 1 à droite ; tg2 : la branche tout droit en plus
    const cx=W/2,tige=W*.16;const tete=(x,y,ang)=>{g.save();g.translate(x,y);g.rotate(ang);g.beginPath();g.moveTo(0,-H*.2);g.lineTo(W*.36,H*.02);g.lineTo(-W*.36,H*.02);g.closePath();g.fill();g.restore()};
    return{droit:()=>{g.fillRect(cx-tige/2,H*.22,tige,H*.76);tete(cx,H*.22,0)},
      tourne:(sg)=>{g.lineWidth=tige;g.lineCap='butt';g.beginPath();g.moveTo(cx,H*.98);g.lineTo(cx,H*.5);g.quadraticCurveTo(cx,H*.3,cx+sg*W*.2,H*.27);g.stroke();tete(cx+sg*W*.26,H*.27,sg*Math.PI/2*.92)}}};
  const SYMF={T:(g,W,H)=>fleche(g,W,H).droit(),G:(g,W,H)=>fleche(g,W,H).tourne(-1),D:(g,W,H)=>fleche(g,W,H).tourne(1),
    TG:(g,W,H)=>{const f=fleche(g,W,H);f.droit();f.tourne(-1)},TD:(g,W,H)=>{const f=fleche(g,W,H);f.droit();f.tourne(1)}};
  const SYM={};const symMat=t=>{const m=air(new T.MeshLambertMaterial({map:t,alphaTest:.5,color:0xd8d8d2,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-10}),'sigb-'+t.uuid.slice(0,4),{}, {tete:GLSL_RETRO+USURE,couleur:USE,emis:'totalEmissiveRadiance+=diffuseColor.rgb*(uNuit*.16+.75*kwRetro(vPw));'});return m};
  const symGeo=(w,l)=>new T.PlaneGeometry(w,l).rotateX(-Math.PI/2).rotateY(Math.PI);
  for(const f in SYMF)SYM[f]={geo:symGeo(.0024,.005),m:symMat(peinture(96,200,SYMF[f]))};
  SYM.BUS={geo:symGeo(.0016,.0032),m:symMat(peinture(64,256,(g,W,H)=>{g.font='bold 56px Arial';g.textAlign='center';g.textBaseline='middle';g.save();g.scale(1,1.45);['B','U','S'].forEach((c,i)=>g.fillText(c,W/2,(H/1.45)*(i+.5)/3));g.restore()}))};
  // inscription « STOP » (IISR art. 118-7) : caractères fortement allongés dans le sens de la marche ; 1,60 m de long en ville, 3,20 m au-delà de 50 km/h
  const motStop=(g,W,H)=>{g.font='bold 120px Arial';g.textAlign='center';g.textBaseline='alphabetic';g.save();g.scale(1,H/96);g.fillText('STOP',W/2,90);g.restore()};
  SYM.STOP={geo:symGeo(.0024,.0016),m:symMat(peinture(512,256,motStop))};SYM.STOP4={geo:symGeo(.0026,.0032),m:symMat(peinture(512,512,motStop))};
  SYM.VELO={geo:symGeo(.0011,.0017),m:symMat(peinture(80,128,(g,W,H)=>{g.lineWidth=6;g.translate(W/2,H/2);g.rotate(-Math.PI/2);g.beginPath();g.arc(-30,10,17,0,7);g.moveTo(47,10);g.arc(30,10,17,0,7);g.moveTo(-30,10);g.lineTo(-6,-20);g.lineTo(22,-20);g.lineTo(30,10);g.moveTo(-6,-20);g.lineTo(2,10);g.lineTo(22,-20);g.moveTo(-10,-28);g.lineTo(2,-28);g.moveTo(22,-20);g.lineTo(18,-32);g.stroke()}))};
  const M={};for(const k in FACES){const t=toile(FACES[k]);M[k]=air(new T.MeshLambertMaterial({map:t,alphaTest:.5}),'sig-'+k,{}, {tete:GLSL_RETRO,emis:'totalEmissiveRadiance+=diffuseColor.rgb*(uNuit*.12+1.55*kwRetro(vPw));'})} // film réfléchissant : lisible la nuit
  const face=new T.PlaneGeometry(.0007,.0007).translate(0,.0026,.00004),dos=new T.PlaneGeometry(.0006,.0006).rotateY(Math.PI).translate(0,.0026,-.00002);
  const poteau=new T.CylinderGeometry(.000032,.000032,.0026,6).translate(0,.0013,0),mat=new T.CylinderGeometry(.000055,.00007,.0033,8).translate(0,.00165,0);
  const boitier=mergeGeometries([new T.BoxGeometry(.0003,.00088,.00024).translate(0,.0033,0),...[.29,0,-.29].map(y=>new T.BoxGeometry(.00022,.000025,.00011).translate(0,.0033+y*.001+.00012,.00015))]);
  const feu=new T.CircleGeometry(.000095,12).translate(0,0,.000123),mFeu=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const plot=new T.BoxGeometry(.00014,.00005,.00012),mPlot=air(new T.MeshLambertMaterial({color:0xe8e4d2}),'plot',{}, {emis:'totalEmissiveRadiance+=vec3(1.,.78,.34)*uNuit*1.3;'});
  mPlot.polygonOffset=true;mPlot.polygonOffsetFactor=-10;mPlot.polygonOffsetUnits=-16; // la chaussée est tirée vers l'œil : les plots doivent l'être davantage
  // la nuit, leur éclat renvoie la lumière des phares : un point qui reste visible de loin, jusqu'à 160 m
  const mEclat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uNuit:U.uNuit},vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform float uNuit;varying float vA;void main(){vec4 c=modelViewMatrix*vec4(position,1.);float d=-c.z;gl_Position=projectionMatrix*vec4(c.xyz*.55,1.);vA=uNuit*(1.-smoothstep(.07,.16,d));gl_PointSize=clamp(.2/max(d,.001),5.,9.);\n#include <logdepthbuf_vertex>\n}',fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying float vA;void main(){\n#include <logdepthbuf_fragment>\nfloat r=length(gl_PointCoord-.5)*2.;if(r>1.||vA<.01)discard;gl_FragColor=vec4(vec3(1.,.66,.14)*min(1.,1.6-1.4*r)*vA,1.);}'});
  const trait=new T.PlaneGeometry(1,.0005).rotateX(-Math.PI/2),bande=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const EU=new T.Euler(),M4=new T.Matrix4(),Q=new T.Quaternion(),AY=new T.Vector3(0,1,0),v3=new T.Vector3(),s3=new T.Vector3(1,1,1),kc=new T.Color(),vivants=new Set();
  function inst(G,geo,m,L,faire){if(!L.length)return null;const o=new T.InstancedMesh(geo,m,L.length);L.forEach((p,i)=>{faire(p,i);o.setMatrixAt(i,M4)});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();G.add(o);return o}
  const devant=p=>M4.compose(v3.set(p.x+Math.sin(p.a)*(p.av||0),sol(p.x,p.z),p.z+Math.cos(p.a)*(p.av||0)),Q.setFromAxisAngle(AY,p.a),s3);
  const debout=p=>M4.compose(v3.set(p.x,sol(p.x,p.z),p.z),Q.setFromAxisAngle(AY,p.a),s3);
  const COUL={rouge:[1,.04,.02],orange:[1,.45,0],vert:[0,.9,.35]},ETEINT=[[.09,.012,.01],[.09,.05,0],[0,.07,.03]];
  function creer(k){const D=par[k],PL=plots(k),n=D.feux.length+PANNEAUX.reduce((t,c)=>t+D[c].length,0)+D.bandes.length+(D.symboles?D.symboles.length:0)+PL.length;if(!n)return null;const G=new T.Group();G.name='signalisation';
    for(const c of PANNEAUX){inst(G,face,M[c],D[c],devant);inst(G,dos,gris,D[c],devant)}
    inst(G,poteau,gris,[].concat(...PANNEAUX.map(c=>D[c])),debout);
    inst(G,mat,gris,D.feux,debout);inst(G,boitier,noir,D.feux,debout);
    if(D.feux.length){const o=inst(G,feu,mFeu,D.feux.flatMap(F=>[0,1,2].map(i=>({F,i}))),({F,i})=>{M4.compose(v3.set(F.x,sol(F.x,F.z)+.0033+[.00029,0,-.00029][i],F.z),Q.setFromAxisAngle(AY,F.a),s3)});for(let i=0;i<D.feux.length*3;i++)o.setColorAt(i,kc.setRGB(...ETEINT[i%3]));G.userData.feux={o,L:D.feux,vu:''}}
    inst(G,bande,blanc,[...D.bandes],b=>M4.compose(v3.set(b.x,(b.y!=null?b.y:sol(b.x,b.z))+.00019,b.z),Q.setFromEuler(EU.set(b.pe||0,b.a,0,'YXZ')),new T.Vector3(b.la||.0005,1,b.lg)));
    // les flèches de sélection et les marques BUS et vélo, à plat sur la chaussée, dans le sens de la marche
    if(D.symboles)for(const f in SYM){const L=D.symboles.filter(q=>q.forme===f);inst(G,SYM[f].geo,SYM[f].m,L,q=>M4.compose(v3.set(q.x,q.y+.00019,q.z),Q.setFromAxisAngle(AY,q.a),s3))}
    inst(G,plot,mPlot,PL,p=>M4.compose(v3.set(p[0],p[3]+.000022,p[1]),Q.setFromAxisAngle(AY,p[2]),s3));
    if(PL.length){const ox=PL[0][0],oz=PL[0][1],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(PL.flatMap(p=>[p[0]-ox,p[3]+.00007,p[1]-oz]),3));g.computeBoundingSphere();const o=new T.Points(g,mEclat);o.position.set(ox,0,oz);o.renderOrder=3;G.add(o)}
    G.userData.plots=PL.length;vivants.add(G);return G}
  function oter(G){vivants.delete(G);G.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isPoints)o.geometry.dispose()})}
  function maj(){const t=U.uT.value;for(const G of vivants){const f=G.userData.feux;if(!f)continue;const E=f.L.map(F=>etatFeu(F,t)),cle=E.join();if(cle===f.vu)continue;f.vu=cle;E.forEach((e,j)=>{const allume=e==='rouge'?0:e==='orange'?1:e==='vert'?2:-1;for(let i=0;i<3;i++)f.o.setColorAt(j*3+i,kc.setRGB(...(i===allume?COUL[e]:ETEINT[i])))});f.o.instanceColor.needsUpdate=true}}
  // les mâts arrêtent les véhicules et le marcheur
  const MATS=[],mats=k=>MATS[k]||(MATS[k]=[].concat(par[k].feux,...PANNEAUX.map(c=>par[k][c])));
  function bute(x,z){for(const p of mats(clamp(Math.floor((z-Z0)/LZ),0,DZ-1)*DX+clamp(Math.floor((x-X0)/LX),0,DX-1)))if(Math.hypot(p.x-x,p.z-z)<.00028)return true;return false}
  return{creer,oter,maj,mats,bute,plots,compte:COMPTE,feux:FEUX,par,marquage:MQ};
}
