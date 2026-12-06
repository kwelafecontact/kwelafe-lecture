// Articulation du joueur : gestes et postures ajoutés par-dessus la marche de KwWalker (kwwalker.js n'est pas modifié).
// Le squelette de KwWalker n'est pas exposé : on le retrouve dans la scène (l'ombre de contact est son repère),
// puis on ajoute des rotations aux articulations APRÈS le calcul de la marche, à chaque image.
// Articulations pilotées : bassin, hanches, genoux, buste, tête, épaules, coudes, poignets.
const D2R=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const L1=.245,L2=.285,HIP=.53;                        // cuisse, jambe, hauteur de hanche (anthropométrie de KwWalker, en mètres)
const hauteur=(a,b)=>L1*Math.cos(a)+L2*Math.cos(b-a); // hauteur de la hanche pour une cuisse inclinée de a et un genou plié de b
// Chaque geste : durée (s) et fonction t(0..1) -> pose cible. Les angles sont en radians, « avant » = positif pour buste/hanche.
const sin=Math.sin,PI=Math.PI;
const GESTES={
 couper:{d:1.1,f:t=>{const w=t<.4?sm(t/.4):t<.55?1-sm((t-.4)/.15)*1.0:0,fr=t<.4?0:t<.55?sm((t-.4)/.15):1-sm((t-.55)/.45);
  return{bras:[{sh:-2.55*w-.5*fr,el:-.5*w-.35*fr},{sh:-2.3*w-.45*fr,el:-.5*w-.3*fr}],buste:.32*fr+.05*w,genou:.35*fr,tete:.15*fr};}},
 boire:{d:2.0,f:t=>{const e=sm(Math.min(t/.25,(1-t)/.25,1)),sc=sin(t*PI*4);
  return{buste:.55*e,genou:1.9*e,hanche:1.0*e,bras:[{sh:-.9*e-.25*sc*e,el:-1.1*e},{sh:-.9*e+.25*sc*e,el:-1.1*e}],tete:.3*e};}},
 ramasser:{d:1.1,f:t=>{const e=sm(Math.min(t/.3,(1-t)/.3,1));
  return{buste:.85*e,genou:.9*e,hanche:.5*e,bras:[{sh:-.15*e,el:-.1*e},{sh:-.55*e,el:-.3*e}],tete:-.2*e};}},
 attraper:{d:.9,f:t=>{const e=sm(Math.min(t/.25,(1-t)/.4,1));
  return{buste:.55*e,genou:.7*e,hanche:.35*e,bras:[{sh:-1.5*e,el:-.25*e},{sh:-1.5*e,el:-.25*e}],tete:-.1*e};}},
 feu:{d:2.2,f:t=>{const e=sm(Math.min(t/.2,(1-t)/.2,1)),sc=sin(t*PI*6);
  return{buste:.6*e,genou:2.0*e,hanche:1.05*e,bras:[{sh:-1.1*e,el:-1.3*e+.15*sc*e},{sh:-1.1*e,el:-1.3*e-.15*sc*e}],tete:.35*e};}},
 planter:{d:1.8,f:t=>{const e=sm(Math.min(t/.2,(1-t)/.2,1)),sc=sin(t*PI*5);
  return{buste:.75*e,genou:1.6*e,hanche:.85*e,bras:[{sh:-.9*e+.3*sc*e,el:-.6*e},{sh:-.9*e-.3*sc*e,el:-.6*e}],tete:.1*e};}},
 saluer:{d:1.6,f:t=>{const e=sm(Math.min(t/.2,(1-t)/.2,1)),sc=sin(t*PI*8);
  return{bras:[{sh:0,el:0},{sh:-2.7*e,el:-.4*e,z:.25*sc*e}],tete:.0};}},
 tomber:{d:1.6,f:t=>{const e=sm(Math.min(t/.3,(1-t)/.3,1));
  return{buste:.4*e,genou:.6*e,hanche:.3*e,bras:[{sh:-.4*e,el:-.5*e},{sh:-.4*e,el:-.5*e}],tete:.5*e};}}
};
export function creerArticulation(host,T){
 let rig=null,cherche=0,courant=null,t0=0,poids=0;
 // état continu (frisson, fatigue…) : poids lissés 0..1
 const cont={froid:0,fatigue:0,soif:0};
 function trouver(){
  let sh=null;host.s.traverse(o=>{if(!sh&&o.isMesh&&o.renderOrder===5&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.parent&&o.parent.parent===host.s)sh=o;});
  if(!sh)return null;const root=sh.parent,G=o=>o.children.filter(c=>c.isGroup);
  const pelvis=G(root)[0];if(!pelvis)return null;const gs=G(pelvis),chest=gs.find(g=>G(g).length===3);if(!chest)return null;
  const legs=gs.filter(g=>g!==chest&&G(g).length===1);
  const arms=G(chest).filter(a=>{const e=G(a)[0];return e&&G(e).length===1;}).map(sh=>{const el=G(sh)[0],wr=G(el)[0];return{sh,el,wr,side:Math.sign(sh.position.x)||1};});
  const head=G(chest).find(a=>!arms.some(r=>r.sh===a));
  if(arms.length!==2||legs.length!==2||!head)return null;
  legs.forEach(l=>{l.__knee=G(l)[0];});
  return{root,pelvis,chest,head,arms,legs};}
 function jouer(nom){if(!GESTES[nom])return false;courant=nom;t0=-1;return true;}
 function occupe(){return !!courant;}
 let temps=0;
 // à appeler à chaque image, après le calcul de la marche de KwWalker
 function maj(dt,etat={}){
  temps+=dt;
  if(!rig||!rig.root.parent){if(temps<cherche)return;cherche=temps+.5;rig=trouver();if(!rig)return;}
  const k=1-Math.exp(-dt*3);
  cont.froid+=((etat.froid?1:0)-cont.froid)*k;cont.fatigue+=((etat.energie<20?1:0)-cont.fatigue)*k;cont.soif+=((etat.soif<15?1:0)-cont.soif)*k;
  const a0=rig.arms[0],a1=rig.arms[1];
  const R=rig.arms.find(a=>a.side<0)||a1,Lf=rig.arms.find(a=>a.side>0)||a0;
  let pose=null;
  if(courant){if(t0<0)t0=temps;const G=GESTES[courant],t=(temps-t0)/G.d;if(t>=1){courant=null;}else pose=G.f(t);}
  // 1) frisson : bras croisés sur la poitrine, épaules rentrées, tremblement
  const fr=cont.froid;
  if(fr>.01){const tr=Math.sin(temps*38)*.025*fr;
   for(const a of rig.arms){a.sh.rotation.x+=-.55*fr;a.sh.rotation.z+=-a.side*.45*fr;a.el.rotation.x+=-1.55*fr;a.wr.rotation.x+=-.3*fr;}
   rig.chest.rotation.x+=.14*fr;rig.chest.rotation.z+=tr;rig.head.rotation.x+=.12*fr;}
  // 2) fatigue / soif : buste et tête qui tombent, bras lourds
  const fa=Math.max(cont.fatigue,cont.soif);
  if(fa>.01){rig.chest.rotation.x+=.14*fa;rig.head.rotation.x+=.3*fa;for(const a of rig.arms)a.sh.rotation.x+=.05*fa;}
  // 3) geste ponctuel
  if(pose){
   rig.chest.rotation.x+=pose.buste||0;rig.head.rotation.x+=pose.tete||0;
   const hb=pose.hanche||0,gb=pose.genou||0;
   for(const l of rig.legs){l.rotation.x+=-hb;if(l.__knee)l.__knee.rotation.x+=gb;}   // la cuisse part vers l'avant (hanche), le genou plie
   // le bassin descend de ce que les jambes pliées font perdre en hauteur
   if(hb||gb){const h=hauteur(hb,gb);rig.pelvis.position.y-=rig.pelvis.position.y*clamp(1-h/HIP,0,.6);}
   const b=pose.bras||[];
   const pr=b[1]||{},pl=b[0]||{};
   Lf.sh.rotation.x+=pl.sh||0;Lf.el.rotation.x+=pl.el||0;Lf.sh.rotation.z+=pl.z||0;
   R.sh.rotation.x+=pr.sh||0;R.el.rotation.x+=pr.el||0;R.sh.rotation.z+=-(pr.z||0);
   if(courant==='saluer')R.wr.rotation.z+=Math.sin(temps*18)*.5;
  }
 }
 return{jouer,maj,occupe,gestes:Object.keys(GESTES),rig:()=>rig};
}
