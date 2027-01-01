// L'image « film » de Papang (29 déc. 2026), d'après une vidéo de KWélafé : les étapes qui manquaient entre un décor juste et une image de cinéma.
// Occlusion ambiante, reflet du rivage dans la mer, rayons du soleil, flou de vitesse et étalonnage : KwFX Cinéma, réglé pour une carte en kilomètres.
// Le grain, le relief des façades, les vitres, le ciel, les ombres et les feuilles à contre-jour étaient déjà dans le jeu.
// D'office sur ordinateur puissant ; ailleurs, bouton « Image » de la pause. ?film=0 coupe, ?film=1 force.
const borne=(v,a,b)=>v<a?a:v>b?b:v;
// l'heure de l'étalonnage et sa force : le soir et la nuit ont déjà leur teinte dans le jeu (ile.js, heure()), on ne la double pas
export const TEINTES=[[8.6,.75],[11.5,.75],[17.4,.4],[20.5,.2]];
// le flou suit la vitesse : rien à pied ni à l'arrêt, léger en vol, net quand on va vite (vit en km/s)
export const flouDe=vit=>borne((vit-.018)/.06,0,1)*.65;
export function creerFilm({T,ren,sc,cam,soleil,apres,pc,Q,garde,force=false}){
  const F={actif:false,C:null,lent:0,niveau:2,kFilm:{value:0}};let hi=0,cv=0,DM=null;const la=new T.Vector3(1e9,0,0);
  const possible=()=>!!window.KwFX_CINEMA&&ren.capabilities.isWebGL2;
  const q=Q.get('film');F.voulu=q==='0'?false:q==='1'||force?true:garde.lire('papAuj_film',pc);
  // Un shader fabriqué pour l'écran ne sert pas dans l'image « film » (autre espace de couleur) : tout ce que le jeu prépare d'avance se prépare donc dans une cible pareille.
  // Sans cela, chaque matière était refaite en pleine partie : de 0,1 à 0,9 s d'image figée, une dizaine de fois en 15 s de vol (PC de KWélafé, 31 déc. 2026).
  const compiler=ren.compile&&ren.compile.bind(ren),mini=compiler&&new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});
  F.dans=f=>{if(!F.actif||ren.getRenderTarget())return f();ren.setRenderTarget(mini);try{return f()}finally{ren.setRenderTarget(null)}};
  if(compiler){ren.compile=(...a)=>F.dans(()=>compiler(...a));ren.dansFilm=F.dans} // compileAsync passe par compile
  // les réglages de l'image elle-même (reflet près de l'eau, finition allégée) : dessinés une fois pendant le chargement
  F.chauffer=()=>{if(!F.actif)return;const v=F.niveau;for(const[n,r]of[[1,0],[2,.5],[2,0]]){F.C.niveau(n);F.C.regler({reflets:r});F.C.rendre()}F.C.niveau(v)};
  const monter=()=>{if(F.C||!possible())return;
    F.C=window.KwFX_CINEMA.installer({THREE:T,renderer:ren,scene:sc,camera:cam,soleil,apres,unite:.001,adaptatif:false,niveauMax:2,cielHDR:false,tonalite:'douce',
      heure:TEINTES[hi][0],intensite:1,bloom:.2,seuil:1.7,ao:.95,aoFin:true,aoRayon:.0022,brume:0,rayons:.55,vignette:.16,grain:.006,
      reflets:0,refletsObjets:true,refletsF0:.05,refletsSol:.8,refletsY:[-.01,.0014],refletsLoin:2.4,refletsEtale:.3,mouvement:0,fxaa:false})};
  F.regler=(v,on)=>{F.voulu=v;if(on)garde.ecrire('papAuj_film',v);if(v)monter();F.actif=v&&!!F.C&&F.C.actif;F.niveau=2;F.lent=0;if(F.C&&F.C.niveau)F.C.niveau(2);F.kFilm.value=F.actif?1:0;F.heure(hi,cv)};
  // la teinte : KwFX Cinéma règle tout d'un coup par « intensite » ; on garde l'occlusion et le reflet entiers en les divisant d'autant
  // d : { h, soir 0..1, nuit 0..1 }, le mélange du moment quand l'heure avance ; sans lui, les quatre heures d'avant
  F.heure=(i,couvert=0,d)=>{hi=i;cv=couvert;if(d)DM=d;else if(d===null||!DM||DM.i!==i)DM={i,h:TEINTES[i][0],soir:i===2?1:0,nuit:i===3?1:0};if(!F.C||!F.C.regler)return;const w=DM,v=(j,s,n)=>(j+(s-j)*w.soir)*(1-w.nuit)+n*w.nuit,k=v(.75,.4,.2);F.C.heure(v(borne(w.h,8.6,11.5),17.4,20.5));
    F.C.regler({intensite:k,ao:.95/k,bloom:v(.14,.35,.5)/k,seuil:v(1.7,1,.7),rayons:v(.5,.95,0)*(1-couvert)/k,vignette:v(.16,.16,.1)/k,grain:.006/k});F.k=k};
  // sujet : distance de la caméra à l'oiseau ou au véhicule ; vit : km/s ; mobile : vrai en vol et au volant
  F.maj=({sujet=.01,vit=0,mobile=false,mer=true,eau=null})=>{if(!F.actif)return;const h=cam.position.y,douce=eau!=null&&h>eau&&h-eau<.09,bas=!douce&&mer&&h<.4,saut=la.distanceTo(cam.position)>.012;la.copy(cam.position); /* changer de lieu n'est pas aller vite */
    F.C.regler({mouvement:mobile&&!saut?flouDe(vit):0,mouvementNet:mobile?sujet*1.35:0,reflets:douce?Math.min(1.5,1/(F.k||1)):bas?Math.min(1.5,(1-borne((h-.2)/.2,0,1))/(F.k||1)):0,refletsF0:douce?.3:.05,refletsY:douce?[eau-.0016,eau+.0012]:[-.01,.0014]})};
  F.rendre=()=>{if(F.actif)F.C.rendre();else{ren.render(sc,cam);apres()}};
  // la cadence commande : si l'image ralentit, la finition s'allège avant que la netteté ne baisse. r : durée de l'image rapportée à la durée attendue
  F.noter=(r,d)=>{if(!F.actif)return false;F.lent=borne(F.lent+(r>1.25?d:-d*.5),0,3000);if(F.niveau>1&&F.lent>=1100){F.lent=0;F.niveau--;F.C.niveau(F.niveau)}return r>1.25&&F.niveau>1}; // jamais coupée toute seule en pleine partie : il faudrait refaire tous les shaders, au pire moment
  F.etat=()=>({actif:F.actif,voulu:F.voulu,niveau:F.actif?F.niveau:0,cinema:F.C&&F.C.etat?F.C.etat():null});
  F.regler(F.voulu);return F}
