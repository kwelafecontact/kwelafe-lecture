// Le même jeu sur iPhone, iPad et PC (27 déc. 2026) : reconnaître l'appareil, suivre la cadence de son écran, et lire doigts, souris, clavier et manette de la même façon.
const borne=(v,a,b)=>v<a?a:v>b?b:v,N=navigator,ua=N.userAgent;
// un iPad se présente comme un Mac ; avec un clavier à pavé tactile, il peut aussi se dire « pointeur fin » : on le reconnaît à ses doigts
const ios=/iPhone|iPod|iPad/.test(ua)||(/Macintosh/.test(ua)&&N.maxTouchPoints>1),tactile=ios||matchMedia('(pointer:coarse)').matches;
export const APPAREIL={tactile,petit:tactile&&Math.min(innerWidth,innerHeight)<520,get tablette(){return tactile&&!this.petit}};
APPAREIL.petit=APPAREIL.petit||/iPhone|iPod/.test(ua);

// ---------- cadence : une image par passage de l'écran, ou une sur deux, trois… pour rester vers 60, et 30 bien régulières si l'appareil ne suit pas
// 60 Hz : 60 ; 75 Hz : 75 ; 120 Hz : 60 ; 144 Hz : 72 ; iPhone en mode économie d'énergie : 30, sans le prendre pour un ralentissement
export function creerCadence(perf,plancher=.6){
  const R=perf&&perf.resolution,C={periode:1000/60,div:1,moitie:false,plus:0,tard:0,cpu:0,lent:0,av:performance.now(),mesure:false};
  const diviser=()=>{C.div=Math.max(1,Math.floor(1000/C.periode/58))*(C.moitie?2:1)+(C.moitie?0:C.plus)};diviser();
  C.attendu=()=>C.periode*C.div;
  // l'écran se mesure sans rien dessiner, pendant qu'un menu est ouvert : une machine lente ne peut pas fausser la mesure
  C.mesurer=()=>{if(C.mesure)return;C.mesure=true;const L=[];let av=0;const pas=t=>{if(av)L.push(t-av);av=t;if(L.length<14&&!document.hidden){requestAnimationFrame(pas);return}
      C.mesure=false;C.av=performance.now();if(L.length<14)return;L.sort((a,b)=>a-b);const m=L[7];if(m>3&&m<45){C.periode=m;C.moitie=false;C.plus=0;C.tard=0;C.lent=0;diviser()}};requestAnimationFrame(pas)};
  // n : l'heure du passage ; rend 0 s'il faut attendre, sinon le temps écoulé en ms
  C.passer=(n,joue)=>{if(C.mesure)return 0;const d=n-C.av;if(d<C.periode*(C.div-.5))return 0;C.av=n;if(joue)C.noter(d);return d};
  // le temps de calcul du jeu, sans la carte graphique (moyenne glissante, un à-coup ne compte pas)
  C.calcul=ms=>{if(ms<40)C.cpu+=(ms-C.cpu)*.04};
  C.noter=d=>{if(!R||!(d<250))return;const r=d/C.attendu();
    // écran rapide (120 à 165 Hz) et calcul qui remplit déjà l'image : baisser la netteté ne rendrait rien ; un passage d'écran de plus donne une cadence régulière (144 Hz : 48 au lieu de 72 manquées une fois sur deux)
    if(!C.moitie&&!C.plus&&C.cpu>C.attendu()*.72&&C.periode*(C.div+1)<=21.5){C.tard=borne(C.tard+(r>1.2?d:-d*.5),0,3000);if(C.tard>=900){C.plus=1;C.tard=0;C.lent=0;diviser()}return}if(C.avant&&C.avant(r,d))return; /* film.js : la finition s'allège avant la netteté */R.image(r<1.2?12:17*r); // à l'heure : la netteté peut remonter ; en retard : elle baisse
    // netteté déjà au plus bas et toujours en retard : mieux vaut 30 images régulières et nettes que 40 qui sautent
    if(!C.moitie&&R.etat().echelle<=plancher+.01){C.lent=borne(C.lent+(r>1.3?d:-d),0,5000);if(C.lent>=4000){C.moitie=true;C.lent=0;diviser()}}};
  return C;
}

// ---------- regarder autour de soi (30 déc. 2026) : la moitié droite de l'écran, le clic droit ou le stick droit ; molette pour reculer
// tour complet, et de haut en bas : quand l'œil arrive au ras du sol, c'est le regard qui monte vers le ciel
export function creerRegard(){
  const tour=a=>Math.atan2(Math.sin(a),Math.cos(a)),G={a:0,b:0,z:1,t:0,tenu:false,fixe:false, /* à pied, au doigt : la caméra reste où on l'a mise */libre:()=>G.tenu||G.t>0};
  G.tourner=(dx,dy)=>{G.a=tour(G.a-dx);G.b=borne(G.b+dy,-1.35,1.15);G.t=1.4};G.garder=d=>{G.a=tour(G.a-d)} /* le corps a tourné de d : l'œil ne bouge pas */;
  G.zoomer=f=>{G.z=borne(G.z*f,.55,2.4)};
  G.maj=dt=>{if(G.tenu||G.fixe)return;if(G.t>0){G.t-=dt;return}const k=Math.exp(-dt*3.2);G.a*=k;G.b*=k;if(Math.abs(G.a)+Math.abs(G.b)<.002)G.a=G.b=0};
  G.vide=()=>{G.a=G.b=G.t=0;G.tenu=false};
  G.poser=(P,C,x,y,z,ga=G.a)=>{if(!ga&&!G.b&&G.z===1)return;let dx=P.x-x,dy=P.y-y,dz=P.z-z;const h=Math.hypot(dx,dz)||1e-6,r=Math.hypot(h,dy)*G.z,brut=Math.atan2(dy,h)+G.b,e=borne(brut,-.12,1.35),c=Math.atan2(dx,dz)+ga;
    P.set(x+Math.sin(c)*Math.cos(e)*r,y+Math.sin(e)*r,z+Math.cos(c)*Math.cos(e)*r);const k=Math.min(1,(Math.abs(ga)+Math.abs(G.b))*2.2);C.x+=(x-C.x)*k;C.y+=(y-C.y)*k;C.z+=(z-C.z)*k;if(brut<-.12)C.y+=Math.hypot(P.x-C.x,P.z-C.z)*Math.tan(Math.min(1.25,-.12-brut))};
  return G;
}

// ---------- clavier : la place de la touche compte, pas sa lettre (ZQSD sur un clavier français, WASD sur un clavier anglais)
const PLACE={KeyW:'z',KeyA:'q',KeyS:'s',KeyD:'d',KeyQ:'rangA',KeyZ:'rangW'};
export const touche=e=>PLACE[e.code]||e.key;

// ---------- manette (Xbox, PlayStation, MFi) : la même sur les trois appareils
export function creerManette(){
  const M={la:false,x:0,y:0,rx:0,ry:0,vite:false,neuf:()=>false};let av=[];
  M.lire=()=>{let g=null;const L=N.getGamepads?N.getGamepads():[];for(const q of L)if(q&&q.connected&&q.mapping==='standard'){g=q;break}
    M.la=!!g;if(!g){M.x=M.y=M.rx=M.ry=0;M.vite=false;av=[];M.neuf=()=>false;return M}
    const ax=i=>{const v=g.axes[i]||0,m=Math.abs(v);return m<.14?0:Math.sign(v)*(m-.14)/.86},b=i=>!!g.buttons[i]&&g.buttons[i].value>.5,et=g.buttons.map((_,i)=>b(i)),p=av;av=et;
    M.x=ax(0);M.y=ax(1);M.rx=ax(2);M.ry=ax(3);M.vite=b(7)||b(5);M.neuf=i=>!!et[i]&&!p[i];return M};
  return M;
}

// ---------- Deux boutons en même temps (1er janvier 2027, signalé par KWélafé) : courir et sauter, avancer et monter…
// Le navigateur ne fait un « clic » que pour le premier doigt posé : un bouton touché par le deuxième ne répondait pas.
// On fait ici ce clic nous-mêmes, si le doigt se relève sur le même bouton sans avoir glissé.
if(typeof addEventListener==='function')deuxiemeDoigt();
function deuxiemeDoigt(){
  const poses=new Map();let fait=null,quand=0;
  const bouton=e=>e.target&&e.target.closest?e.target.closest('button,[role="button"]'):null;
  addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||e.isPrimary)return;const b=bouton(e);if(b)poses.set(e.pointerId,{b,x:e.clientX,y:e.clientY})},true);
  addEventListener('pointerup',e=>{const p=poses.get(e.pointerId);if(!p)return;poses.delete(e.pointerId);if(p.b.disabled||!p.b.isConnected||Math.hypot(e.clientX-p.x,e.clientY-p.y)>18)return;
    p.b.click();fait=p.b;quand=performance.now()},true);
  addEventListener('pointercancel',e=>poses.delete(e.pointerId),true);
  // un navigateur qui enverrait quand même son propre clic ne doit pas faire agir le bouton deux fois
  addEventListener('click',e=>{if(e.isTrusted&&e.detail&&fait&&bouton(e)===fait&&performance.now()-quand<500){fait=null;e.stopImmediatePropagation();e.preventDefault()}},true);
}
