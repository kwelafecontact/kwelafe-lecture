// « Mode film » avec n'importe quel moyen de se déplacer (1er janvier 2027, demande de KWélafé) :
// à pied, en voiture, en bateau, en train, en hélicoptère, en deltaplane, en cabine ou dans une maison,
// le jeu se conduit seul et une caméra extérieure change de plan. Le papangue, lui, garde son vol (papangue.js).
// Distances en mètres pour la conduite, en kilomètres pour la scène.
import{planProche,travelling,ressort}from'./proche.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,tour=a=>Math.atan2(Math.sin(a),Math.cos(a));
// plans : angle autour du sujet (0 = derrière), recul et hauteur, en parts de la distance du genre ; rangés pour tourner de proche en proche
const PLANS=[[0,1,.34],[.5,2.2,.95],[1.35,.85,.2],[2.6,.9,.22],[3.14,1.05,.28],[-1.45,1.1,.4],[-.6,2.6,1.3],[0,1.7,.8]];
// dans la rue, la caméra reste dans l'axe : de côté, elle se retrouvait derrière un mur ou un toit
const RUE=[[0,1,.36],[.18,2,.8],[.32,.85,.24],[2.85,.9,.26],[3.14,1.05,.3],[-.34,1.1,.42],[-.2,2.4,1.1],[0,1.7,.7]];
// distance (m), hauteur visée au-dessus du sujet (m)
const GENRES={pied:[6,1.25],route:[11,1.3],rail:[24,2.2],mer:[17,1.4],heli:[34,1.6],delta:[20,0],cabine:[26,0],train:[24,2.2],bord:[8,1.2]};
export function creerPiloteFilm(o){
  const{E,cam,sol,toit,ville}=o;let t=0,dist=.008,genre=null,vise=null,memo=null,R=null,cible=null,neuf=true;
  const VR=travelling(RUE),VL=travelling(PLANS);
  // ---------- les rues : un parcours qui continue de carrefour en carrefour
  let G=null,GN=null;
  const cle=(x,z)=>Math.round(x*2e4)+','+Math.round(z*2e4);
  function graphe(){const N=o.rues();if(G&&GN===N)return G;GN=N;const noeuds=new Map(),L=[];for(const T of N.RU)for(const r of T){if(r.t>4||r.im>5||r.X.length<2||r.w<((r.f&3)===0?.0046:.0034))continue;L.push(r);for(const[bout,i]of[[0,0],[1,r.X.length-1]]){const c=cle(r.X[i],r.Z[i]);let q=noeuds.get(c);if(!q)noeuds.set(c,q=[]);q.push([r,bout])}}return G={L,noeuds}}
  // point à la distance s dans le sens d (1 : du début à la fin), et direction
  const P={x:0,z:0,dx:0,dz:1,y:null};
  function point(r,d,s){const a=d>0?s:r.L-s,n=r.S.length-1;let i=1;while(i<n&&r.S[i]<a)i++;const l=Math.max(1e-7,r.S[i]-r.S[i-1]),f=clamp((a-r.S[i-1])/l,0,1),dx=r.X[i]-r.X[i-1],dz=r.Z[i]-r.Z[i-1],n2=Math.hypot(dx,dz)||1e-9;P.x=r.X[i-1]+dx*f;P.z=r.Z[i-1]+dz*f;P.dx=dx/n2*d;P.dz=dz/n2*d;P.y=r.pos&&r.Y?r.Y[i-1]+(r.Y[i]-r.Y[i-1])*f:null;return P}
  function suivante(r,d){const i=d>0?r.X.length-1:0,q=graphe().noeuds.get(cle(r.X[i],r.Z[i]))||[],av=point(r,d,r.L),ax=av.dx,az_=av.dz;
    const choix=[];for(const[s,bout]of q){if(s===r)continue;const e=bout?-1:1;if((s.f&3)===1&&e<0||(s.f&3)===2&&e>0)continue;const p=point(s,e,Math.min(s.L,.012)),v=Math.acos(clamp(p.dx*ax+p.dz*az_,-1,1));if(v>2.5)continue;choix.push([s,e,1/(.25+v*v)+(s.L>.05?.3:0)])}
    if(!choix.length)return[r,-d];let tot=choix.reduce((a,c)=>a+c[2],0),k=Math.random()*tot;for(const c of choix)if((k-=c[2])<=0)return[c[0],c[1]];return[choix[0][0],choix[0][1]]}
  // la rue la plus proche, plutôt dans le sens où l'on regarde
  function prendreRue(x,z,cap){let m=null,best=.25;for(const r of graphe().L){if(Math.abs(r.X[0]-x)>.6||Math.abs(r.Z[0]-z)>.6)continue;for(let i=1;i<r.X.length;i++){const ax=r.X[i-1],az_=r.Z[i-1],dx=r.X[i]-ax,dz=r.Z[i]-az_,l2=dx*dx+dz*dz||1e-12,f=clamp(((x-ax)*dx+(z-az_)*dz)/l2,0,1),d=Math.hypot(ax+dx*f-x,az_+dz*f-z);if(d>=best)continue;let s=Math.cos(Math.atan2(dx,dz)-cap)>=0?1:-1;if((r.f&3)===1)s=1;else if((r.f&3)===2)s=-1;const a=r.S[i-1]+(r.S[i]-r.S[i-1])*f;best=d;m={r,d:s,s:s>0?a:r.L-a}}}
    if(m)m.n=suivante(m.r,m.d);return m}
  // avance le repère jusqu'au plus près de x,z (jamais en arrière)
  function suivre(x,z){let b=R.s,d0=1e9;for(let s=R.s;s<=Math.min(R.r.L,R.s+.03);s+=.001){const p=point(R.r,R.d,s),d=Math.hypot(p.x-x,p.z-z);if(d<d0){d0=d;b=s}}R.s=b;
    if(R.s>R.r.L-.003){const[r,d]=R.n;R={r,d,s:0};R.n=suivante(r,d)}}
  // un point à « l » km devant, décalé à droite de l'axe
  function devant(l,dec){let r=R.r,d=R.d,s=R.s+l;if(s>r.L){s=Math.min(s-r.L,R.n[0].L);[r,d]=R.n}const p=point(r,d,s),of=dec(r);return{x:p.x-p.dz*of,z:p.z+p.dx*of,dx:p.dx,dz:p.dz,y:p.y}}
  // ---------- la conduite
  const voie=r=>(r.f&3)?0:clamp(r.w*.25,.001,.0024);
  let arret=0,recul=0,attente=0,ref=null,tRef=0;
  function coince(x,z,dt,duree,seuil){tRef+=dt;if(!ref||Math.hypot(x-ref[0],z-ref[1])>seuil){ref=[x,z];tRef=0}if(tRef>duree){ref=null;tRef=0;return true}return false}
  function replacer(P_,J){const q=devant(.012,voie),c=J.c,cap=Math.atan2(q.dx,q.dz),x=P_.mx(q.x),z=P_.mz(q.z);J.v.y=q.y!=null?q.y*1000:P_.surface(x,z,null).y;c.placer(x+Math.sin(cap)*(c.zcg||0),z+Math.cos(cap)*(c.zcg||0),cap,3);R.s=Math.min(R.r.L,R.s+.012);ref=null}
  function route(dt,P_,J){const x=E.x,z=E.z;if(!R||Math.hypot(point(R.r,R.d,R.s).x-x,point(R.r,R.d,R.s).z-z)>.03)R=prendreRue(x,z,E.cap);
    const c=J.c,v=c.etat.v;if(!R){J.auto={gaz:0,frein:1,main:0,volant:0};return}suivre(x,z);
    const vu=clamp(.006+v*.0007,.007,.022),q=devant(vu,voie),loin=devant(vu+.018,voie),ec=tour(Math.atan2(q.x-x,q.z-z)-c.cap()),virage=Math.abs(tour(Math.atan2(loin.dx,loin.dz)-c.cap()));
    let vise_=clamp(11-virage*7-Math.abs(ec)*4,3,11),gene=false;
    const sn=Math.sin(c.cap()),cs=Math.cos(c.cap()),X=P_.mx(x),Z=P_.mz(z),porte=9+v*1.4,devantMoi=(px,pz,l)=>{const dx=px-X,dz=pz-Z,f=dx*sn+dz*cs;return f>1&&f<porte+l&&Math.abs(dx*cs-dz*sn)<l};
    for(const w of P_.P.liste){if(w===J.v||!w.visible||Math.abs(w.x-X)>40||Math.abs(w.z-Z)>40)continue;if(devantMoi(w.x,w.z,2)){gene=true;break}}
    if(!gene)for(const p of P_.O.liste){if(p===J.p||p.vehicule)continue;if(devantMoi(p.x,p.z,1.4)){gene=true;break}}
    attente=gene?attente+dt:Math.max(0,attente-dt*2);if(attente>6){replacer(P_,J);attente=0;return} // bouché trop longtemps : on reprend un peu plus loin
    if(gene)vise_=0;else if(coince(x,z,dt,4,.003)||Math.hypot(q.x-x,q.z-z)>.05){replacer(P_,J);return}
    J.auto={gaz:v<vise_?clamp((vise_-v)*.35,0,.75):0,frein:v>vise_+1||!vise_&&v>.6?clamp((v-vise_)*.25,.1,1):0,main:0,volant:clamp(-ec*1.9,-1,1),doigt:false}}
  function rail(dt,J){const v=J.c.etat.v;if(Math.abs(v)<.25&&(arret+=dt)>7){recul^=1;arret=0}else if(Math.abs(v)>1)arret=0;
    J.auto={gaz:recul?0:v<9?.6:0,frein:recul?.55:0,main:0,volant:0}} // au bout de la voie, on repart dans l'autre sens
  function mer(dt,J){const c=J.c,v=c.etat.v,cap=c.cap(),libre=(a,l)=>o.eau(E.x+Math.sin(cap+a)*l,E.z+Math.cos(cap+a)*l);let vol=Math.sin(t*.13)*.18;
    if(!libre(0,.06)||!libre(0,.025))vol=libre(.9,.05)?-1:libre(-.9,.05)?1:-1; // la côte devant : on vire vers l'eau
    if(recul>0){recul-=dt;J.auto={gaz:0,frein:.6,main:0,volant:1};return}if(coince(E.x,E.z,dt,6,.004))recul=4;
    J.auto={gaz:v<6?.55:.1,frein:0,main:0,volant:vol}}
  // ---------- à pied
  let pl=null;const trottoir=r=>(r.f&3)===0&&r.w>=.0046?r.w/2+.0008:r.w*.34;
  function marche(dt){let ix=0,iy=-.55;if(!R||neuf){R=prendreRue(E.x,E.z,E.cap);pl=null}neuf=false;
    if(R){suivre(E.x,E.z);const q=devant(.006,trottoir),ec=tour(Math.atan2(q.x-E.x,q.z-E.z)-E.cap);ix=-clamp(ec*1.6,-1,1);if(Math.abs(ec)>1.3)iy=-.3;
      if(coince(E.x,E.z,dt,2.5,.0012)||Math.hypot(q.x-E.x,q.z-E.z)>.04){const w=devant(.005,r=>Math.min(trottoir(r),r.w*.4));o.poserPieton(w.x,w.z,Math.atan2(w.dx,w.dz));R.s=Math.min(R.r.L,R.s+.005)}}
    else if(coince(E.x,E.z,dt,2,.001))pl=1.6; if(pl>0){pl-=dt;ix=-1;iy=-.3}
    o.marcher(dt,ix,iy)}
  // ---------- dans le ciel : un tour des lieux connus
  function but(rayon){if(!cible||Math.hypot(cible.x-E.x,cible.z-E.z)<rayon){const L=o.lieux().filter(l=>{const d=Math.hypot(l.x-E.x,l.z-E.z);return d>rayon*2&&d<4});cible=L.length?L[Math.random()*L.length|0]:{x:E.x+Math.sin(E.cap+1.4),z:E.z+Math.cos(E.cap+1.4)}}return cible}
  const volHeli=H=>{const c=but(.12);if(H.sol&&!H.moteur)H.demarrer();o.HE().versPoint(H,c.x*1000,c.z*1000,140)};
  let bas=0;const volDelta=P_=>{const c=but(.18),ec=tour(Math.atan2(c.x-E.x,c.z-E.z)-P_.cap);P_.commande.cote=clamp(-ec*1.2,-1,1);P_.commande.avant=0;bas=P_.haut<14?bas+1:0;if(bas>40){bas=0;o.DP().repartir()}};
  // ---------- ce que l'on filme
  function mode(){if(o.enDelta())return'delta';if(o.enHeli())return'heli';if(o.enKaz())return'maison';if(o.enTrain())return'train';if(o.enCab())return'cabine';const P_=o.parc();if(o.auVolant())return P_.J.c.rail?'rail':P_.J.c.bateau?'mer':'route';if(o.auBordEau())return'bord';if(o.aPied())return'pied';return'oiseau'}
  function commencer(){t=0;VR.repartir();VL.repartir();R=null;cible=null;neuf=true;arret=recul=attente=0;ref=null;vise=null;memo={fov:cam.fov,near:cam.near};genre=mode();const G_=GENRES[genre];dist=(G_?G_[0]:8)*.001;return genre}
  function piloter(dt){t+=dt;genre=mode();const P_=o.parc();
    if(genre==='route'||genre==='rail'||genre==='mer'){const J=P_.J;J.arret=false;if(genre==='route')route(dt,P_,J);else if(genre==='rail')rail(dt,J);else mer(dt,J);P_.piloter(dt)}
    else if(genre==='pied')marche(dt);
    else if(genre==='heli'){o.HE().auto=volHeli;o.HE().piloter(dt)}
    else if(genre==='delta'){o.DP().demo=volDelta;o.DP().piloter(dt)}
    else if(genre==='cabine')o.cabine(dt);
    else if(genre==='maison')o.chez().regarder(dt*28*Math.sin(t*.22),0);
    else if(genre==='bord')o.bord(dt)}
  // ---------- la caméra : dehors, au-dessus des toits, jamais sous le sol
  function camera(dt){if(genre==='maison'){o.chez().camera();return}const G_=GENRES[genre]||GENRES.pied,d0=G_[0]*.001,P_=o.parc(),v=genre==='route'||genre==='rail'||genre==='mer'?P_.J.v:null;if(v&&P_.J.p)P_.J.p.sansTete=false;
    const rue=genre==='pied'||genre==='route',Q=(rue?VR:VL).pas(dt),y=E.y+G_[1]*.001;let az=Q[0],avant=Q[3];dist=d0*Q[1];const haut=d0*Q[2];
    if(!vise||Math.hypot(vise.x-E.x,vise.z-E.z)>.03)vise={x:E.x,y,z:E.z,cap:E.cap,r:1,h:haut,br:1,bh:haut,ba:0,bc:0};
    ressort(vise,'x',E.x,6,dt);ressort(vise,'y',y,5,dt);ressort(vise,'z',E.z,6,dt);ressort(vise,'cap',vise.cap+tour(E.cap-vise.cap),1.7,dt);
    const enBas=rue||genre==='rail'||genre==='bord'||genre==='train',appui=(x,z)=>Math.max(sol(x,z),toit(x,z),0);
    // ce qui est entre l'œil et le sujet : on monte pour regarder par-dessus ; s'il faudrait monter trop haut, on se rapproche
    let r=1,monte=haut;const tunnel=ville.sousTerre&&ville.sousTerre(E.x,E.z,E.y+.0005)!=null;
    if(tunnel){r=Math.min(1,.008/dist);az=0;monte=.0012}
    else if(enBas)for(let essai=0;essai<7;essai++){let besoin=vise.y+haut*r;for(const ang of[vise.cap+az,vise.cap+avant])for(let i=1;i<=12;i++){const f=i/12,x=vise.x-Math.sin(ang)*dist*r*f,z=vise.z-Math.cos(ang)*dist*r*f,mur=f>.15&&genre!=='rail'&&ville.bute(x,z)?sol(x,z)+.0019:0,h=Math.max(appui(x,z),mur);if(h>0)besoin=Math.max(besoin,vise.y+(h+.0006-vise.y)/f)}monte=besoin-vise.y;if(monte<=dist*r*.85+.0015)break;r*=.78}
    // on se dégage vite mais on revient lentement, et seulement quand la voie est libre depuis un moment (pas de va-et-vient devant une grille)
    if(r<=vise.br){vise.br=r;vise.ba=1.2}else if((vise.ba-=dt)<0)vise.br=Math.min(r,vise.br+dt*.25);
    if(monte>=vise.bh){vise.bh=monte;vise.bc=1.2}else if((vise.bc-=dt)<0)vise.bh=Math.max(monte,vise.bh-dt*dist*.25);
    ressort(vise,'r',vise.br,2.6,dt);ressort(vise,'h',vise.bh,2.6,dt);
    const a=vise.cap+az,x=vise.x-Math.sin(a)*dist*vise.r,z=vise.z-Math.cos(a)*dist*vise.r;let h=vise.y+vise.h;if(!tunnel)h=Math.max(h,(enBas?sol(x,z):appui(x,z))+.0009);
    if(vise.alt==null)vise.alt=h;ressort(vise,'alt',h,4,dt);h=Math.max(vise.alt,sol(x,z)+.0005);
    cam.position.set(x,h,z);cam.up.set(0,1,0);cam.lookAt(vise.x,vise.y,vise.z);
    const fov=cam.aspect<1?66:54,near=planProche({ville,sol,cam,base:.0005,sujet:dist*vise.r});if(Math.abs(cam.fov-fov)>.1||Math.abs(near-cam.near)/cam.near>.12){cam.fov=fov;cam.near=near;cam.updateProjectionMatrix()}}
  function quitter(){const P_=o.parc();if(P_&&P_.J.auto){P_.J.auto=null;P_.vueNette()}const H=o.HE();if(H)H.auto=null;const D=o.DP();if(D)D.demo=null;if(memo){cam.fov=memo.fov;cam.near=memo.near;cam.updateProjectionMatrix()}}
  return{commencer,piloter,camera,quitter,mode,get genre(){return genre},etat:()=>({genre,plan:(genre==='pied'||genre==='route'?VR:VL).plan,rue:!!R})}
}
