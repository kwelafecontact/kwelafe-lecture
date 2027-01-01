// L'horizon de Papang (30 déc. 2026, demande de KWélafé) : en vol, les bâtiments vus au loin sont ceux que l'on verra de près, dans les douze villes relevées
// de l'île, et toute la ville a son ombre, sans rien garder de plus en mémoire. Méthode : KwFX Horizon (lib/kwelafe-fx-horizon.js).
// Fiches : donnees/horizon/, fabriquées par outils/papang-aujourdhui/horizon.cjs depuis les données de la version détaillée.
// Les arbres relevés au laser suivent la même règle (31 déc. 2026) : mêmes places, mêmes photos de plantes, en 16 octets (flore.js, foret). ?foret=0 : les arbres d'avant.
// ?horizon=0 : l'image d'avant ; ?horizon=ombres ou ?horizon=villes : une seule des deux moitiés, pour comparer ; ?nuages=0 : sans l'ombre des nuages.
import * as T from 'three';
import {paquet,paquetVite} from './lib/octets.js';
const Q=typeof location==='undefined'?new URLSearchParams(''):new URLSearchParams(location.search),q=Q.get('horizon'),H=typeof window==='undefined'?null:window.KwFX_HORIZON,MODE=!H||q==='0'?0:q==='ombres'||window.KW_VILLE?1:q==='villes'?2:3; // KW_VILLE : page d'artefact, sans la place pour les fiches
export const VILLES_LOIN=!!(MODE&2),OMBRES_LOIN=!!(MODE&1),FORET=!!MODE&&Q.get('foret')!=='0';
// petit : téléphone ; la carte pèse 6 octets par point et il y en a deux
const doigt=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches,mini=doigt&&Math.min(innerWidth,innerHeight)<520,TAILLE=mini?1024:doigt?1536:2048,RAYON=mini?.9:doigt?1.35:1.75;
export const HZU=OMBRES_LOIN?H.uniformes(T):{};
export const HZ_GLSL=OMBRES_LOIN?H.glsl(TAILLE,mini?1:4):'';
// dans une matière éclairée du jeu : le soleil passe par la carte gardée et par les nuages
export const ombrer=f=>OMBRES_LOIN?f.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec2 kwS=kwSoleil(vPw,normal);reflectedLight.directDiffuse*=kwHdirect(kwS.x);reflectedLight.indirectDiffuse*=kwHciel(kwS.y);}'):f;
// au-delà, une dalle rend ses bâtiments détaillés : les fiches prennent la suite au même endroit
export const PORTEE=r=>VILLES_LOIN?r*.55:r;
// les arbres serrés prennent la suite bien plus tôt : ce sont les mêmes photos aux mêmes places, pour trois fois moins de mémoire
export const PORTEE_ARBRES=(r,petit)=>FORET?(petit?.45:.6):r;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,tour=()=>new Promise(r=>setTimeout(r));
export function creerHorizon({racine='',ren,sc,cam,ile,ville,VI,CT,CM,petit,tablette}){
  if(!MODE)return null;
  const U=ile.K.uniforms,M=H.maisons(T,{air:ville.outils.air,uniformes:Object.assign({kwHf:{value:0}},OMBRES_LOIN?HZU:H.uniformes(T))}),L=[],f={},P=new T.Vector3(),av={};let pret=false,octets=0,decor='',impr=!petit&&OMBRES_LOIN;
  // la carte de l'île et ses pentes reçoivent la même ombre de nuages
  if(OMBRES_LOIN&&ile.K.mat&&ile.K.mat.fragmentShader.includes('om=mix(1.,om,smoothstep(0.,.10,kSol.y));')){const m=ile.K.mat;m.uniforms.kwHn=HZU.kwHn;m.uniforms.kwHs=HZU.kwHs;m.fragmentShader=m.fragmentShader.replace('void main(){',H.NUAGE+'void main(){').replace('om=mix(1.,om,smoothstep(0.,.10,kSol.y));','om=mix(1.,om,smoothstep(0.,.10,kSol.y))*(1.-.62*kwNuage(g));');m.fragmentShader=m.fragmentShader.replace('vec3 l=kLum*nd*om+kAmb*(.55+.45*n.y)*ao;','vec3 l=kLum*nd*kwHdirect(om)+kAmb*(.55+.45*n.y)*ao*kwHciel(om);');m.needsUpdate=true}
  // la version détaillée d'une ville, si elle est en mémoire
  const vraie=v=>{if(v.id===VI.id)return ville.interne;const c=CT&&CT.L.find(c=>c.id===v.id);if(c)return c.pret?c.v.interne:null;const m=CM&&CM.L.find(c=>c.id===v.id);return m&&m.C?m.C.interne:null};
  const ouvertes=()=>L.filter(v=>vraie(v));
  function vider(v){for(const d of v.dalles||[])d.lot.liberer();for(const b of v.blocs||[])b.lot.liberer();octets-=v.octets||0;v.dalles=v.blocs=null;v.octets=0;v.faite=null}
  // pose les fiches d'une ville : hauteur du modèle si la ville est ouverte, sinon le sol de la carte de l'île, celui que l'on voit
  async function poser(v){
    const I=vraie(v),autres=ouvertes().filter(o=>o!==v),D=await paquetVite(racine+'donnees/horizon/'+v.id+'.png'),u=new Uint8Array(D.buffer,D.byteOffset,D.byteLength),nd=v.DX*v.DZ,n=v.n,W=H.TAILLE,LX=(v.X1-v.X0)/v.DX,LZ=(v.Z1-v.Z0)/v.DZ,o=new Uint8Array(W),dalles=[],G=new Map();let i=0,quand=performance.now();
    const sous=(x,z)=>autres.some(a=>x>a.X0&&x<a.X1&&z>a.Z0&&z<a.Z1&&!(vraie(a).DAL[Math.floor((z-a.Z0)/((a.Z1-a.Z0)/a.DZ))*a.DX+Math.floor((x-a.X0)/((a.X1-a.X0)/a.DX))]||{}).mer);
    for(let k=0;k<nd;k++){const m=D.getUint16(k*2,true),R=[],x0=v.X0+(k%v.DX)*LX,z0=v.Z0+(k/v.DX|0)*LZ,B=I&&I.BAT[k];
      for(let j=0;j<m;j++,i++){for(let c=0;c<W;c++)o[c]=u[nd*2+c*n+i];H.lire(o,0,.02,f);if(!I&&f.double)continue;if(B&&B[f.n]&&(B[f.n].cache||B[f.n].a&&!(B[f.n].a[0]||[]).length))continue; // redessiné par un modèle fait main
        const X=x0+(f.x+(B&&B[f.n]&&B[f.n].gx||0))*.001,Z=z0+(f.z+(B&&B[f.n]&&B[f.n].gz||0))*.001; /* même recul que la maison détaillée (gardes.js) */if(autres.length&&sous(X,Z))continue;const vb=B&&B[f.n]||{};let Y=(f.y+(vb.leve||0))*.001,bas=Math.max(2.5,vb.pied||0); // même assise que la maison détaillée (assise.js)
        
        if(!I){const e=Math.max(f.l,f.t)*.0007,h=ile.hMesh(X,Z);if(h<-.0002)continue;Y=Math.max(.0004,h);bas=2+Math.min(14,Math.max(0,h-Math.min(ile.hMesh(X+e,Z+e),ile.hMesh(X-e,Z-e),ile.hMesh(X+e,Z-e),ile.hMesh(X-e,Z+e)))*1000)}
        R.push({X,Y,Z,h:f.h,l:f.l,t:f.t,an:f.an,re:f.re,genre:f.genre,mur:f.mur,toit:f.toit,bas,g:H.grandeur(f)})}
      if(R.length){const lot=M.lot(R,impr);dalles.push({k,lot,x0,z0,x1:x0+LX,z1:z0+LZ,bloc:null});octets+=lot.octets;v.octets=(v.octets||0)+lot.octets;const b=(k%v.DX>>2)+'_'+((k/v.DX|0)>>2);(G.get(b)||G.set(b,{D:[],R:[]}).get(b)).D.push(dalles[dalles.length-1]);const q=G.get(b).R;for(const r of R)if(r.g>=8)q.push(r)}
      if(performance.now()-quand>8){await tour();quand=performance.now()}} // selon le temps passé, pas selon le nombre : un appareil chargé n'a qu'un tour par image
    const blocs=[];for(const b of G.values()){if(!b.R.length)continue;const lot=M.lot(b.R,false),B={lot,D:b.D,x0:Math.min(...b.D.map(d=>d.x0)),x1:Math.max(...b.D.map(d=>d.x1)),z0:Math.min(...b.D.map(d=>d.z0)),z1:Math.max(...b.D.map(d=>d.z1))};b.D.forEach(d=>{d.bloc=B});blocs.push(B);octets+=lot.octets;v.octets+=lot.octets;await tour()}
    const vieux={dalles:v.dalles,blocs:v.blocs};for(const e of[...dalles,...blocs])for(const m of[e.lot.murs,e.lot.sol])if(m){m.visible=false;sc.add(m);m.updateMatrixWorld()}
    for(const e of[...vieux.dalles||[],...vieux.blocs||[]])e.lot.liberer();v.dalles=dalles;v.blocs=blocs;v.faite=I;v.sous=autres.length}
  // une ville à la fois, la plus proche d'abord ; refaite quand sa version détaillée arrive ou qu'une voisine s'ouvre
  let enCours=null;// une ville au-delà de VUE est derrière les montagnes ou dans la brume : elle est rendue, et reviendra en s'approchant
  const VUE=petit?13:tablette?16:20;function charger(x,z){if(enCours||!pret)return;let m=VUE,c=null;const no=ouvertes();for(const v of L){const I=vraie(v),a=no.filter(o=>o!==v).length,d=Math.hypot(clamp(x,v.X0,v.X1)-x,clamp(z,v.Z0,v.Z1)-z)+(I?0:1);if(d>VUE+5&&v.dalles&&!I)vider(v);if(v.reprise>performance.now()||v.dalles&&v.faite===I&&v.sous===a)continue;if(d<m){m=d;c=v}}
    if(c)enCours=poser(c).catch(e=>{console.warn('horizon',c.id,e);c.essais=(c.essais||0)+1;c.reprise=performance.now()+Math.min(60,2**c.essais)*1000} /* une lecture ratée se retente : avant, la ville restait vide toute la partie */).then(()=>{enCours=null})}
  const lister=n=>fetch(racine+'donnees/horizon/horizon.json').then(r=>{if(!r.ok)throw new Error('horizon.json : '+r.status);return r.json()}).then(j=>{L.push(...j.villes);pret=true}).catch(e=>{console.warn('horizon',e);setTimeout(()=>lister(n+1),Math.min(60,2**n)*1000)});
  if(VILLES_LOIN)lister(1);
  /* pendant le chargement : la ville où l'on arrive a tous ses bâtiments de loin AVANT que la partie commence (31 déc. 2026). `limite` : secondes d'attente au plus. Rend vrai quand elle est posée */
  async function arrivee(x,z,limite=25){if(!VILLES_LOIN)return true;const fin=performance.now()+limite*1000,la=()=>pret&&!L.some(v=>vraie(v)&&!(v.dalles&&v.faite===vraie(v))&&loin(v,x,z)<VUE);
    const loin=(v,x,z)=>Math.hypot(clamp(x,v.X0,v.X1)-x,clamp(z,v.Z0,v.Z1)-z);while(!la()&&performance.now()<fin){charger(x,z);if(enCours)await Promise.race([enCours,new Promise(r=>setTimeout(r,500))]);else await new Promise(r=>setTimeout(r,50))}return la()}
  // ---------- quels lots dessiner
  const loin=(b,x,z)=>Math.hypot(clamp(x,b.x0,b.x1)-x,clamp(z,b.z0,b.z1)-z);let vus=0;
  function voir(){vus=0;const c=cam.position,k=2000*Math.tan(cam.fov*Math.PI/360)/Math.max(300,ren.domElement.height)*(petit?1.5:tablette?1.25:1),PRES=petit?3:tablette?3.8:4.6;
    const regler=(e,d)=>{const n=H.nombre(e.lot.paliers,d*k,e.lot.total);e.lot.murs.geometry.instanceCount=n;e.lot.murs.visible=n>0;vus+=n;if(e.lot.sol){const s=n>0&&d<6.2&&HZU.kwHa.value>.01;e.lot.sol.visible=s;if(s)e.lot.sol.geometry.instanceCount=n}};
    const cacher=e=>{e.lot.murs.visible=false;if(e.lot.sol)e.lot.sol.visible=false};
    for(const v of L){if(!v.dalles)continue;const I=v.faite;for(const b of v.blocs){const d=Math.hypot(loin(b,c.x,c.z),Math.max(0,c.y-1)*.7);b.gros=d>PRES&&!(I&&b.D.some(q=>I.DAL[q.k].bat));if(b.gros)regler(b,d);else cacher(b)}
      for(const e of v.dalles){if(e.bloc&&e.bloc.gros||I&&I.DAL[e.k].bat){cacher(e);continue}regler(e,Math.hypot(loin(e,c.x,c.z),c.y*.7))}}}
  // ---------- les arbres jusqu'à l'horizon : dalle par dalle, la plus proche d'abord, un peu à chaque image
  const VA=petit?2.8:tablette?4.6:7,BUDGET=petit?1.2:tablette?1.6:2.5,FO=new Map();let gen=null,semis=null,reste=false,arb=0,moA=0;
  const internes=()=>[ville.interne,...(CT?CT.L.filter(c=>c.pret).map(c=>c.v.interne):[]),...(CM?CM.L.filter(c=>c.C).map(c=>c.C.interne):[])].filter(I=>I&&I.FL&&I.FL.foret);
  const oter=(F,k)=>{const e=F.D.get(k);F.D.delete(k);if(!e||!e.m)return;moA-=e.octets;sc.remove(e.m);const g=e.m.geometry;for(const n of Object.keys(g.attributes))if(n[0]!=='i')g.deleteAttribute(n);g.index=null;g.dispose()};
  function planter(x,z,tout){if(!FORET)return false;
    // qui est là : les villes ouvertes (leur propre semis, déjà en mémoire), puis les autres, assez proches
    const O=internes(),cle=O.length,ici=new Set();for(const I of O){ici.add(I);if(!FO.has(I))FO.set(I,{I,C:{X0:I.X0,Z0:I.Z0,LX:I.LX,LZ:I.LZ,DX:I.DX,DZ:I.DZ},D:new Map()})}
    for(const v of L){if(vraie(v)||v.sansArbre||Math.hypot(clamp(x,v.X0,v.X1)-x,clamp(z,v.Z0,v.Z1)-z)>VA)continue;ici.add(v.id);let F=FO.get(v.id);if(F&&F.cle!==cle){for(const k of[...F.D.keys()])oter(F,k);F.cle=cle}
      if(!F&&!semis)semis=paquet(racine+'donnees/'+(v.id==='saint-denis'?'':v.commune?'communes/'+v.id+'/':'villes/'+v.id+'/')+'arbres.png').then(D=>{const V=ville.interne.FL.semisDe(D,v);FO.set(v.id,{v,V,C:V,cle,D:new Map()})}).catch(e=>{v.sansArbre=true;console.warn('arbres',v.id,e)}).then(()=>{semis=null})}
    for(const[c,F]of FO)if(!ici.has(c)){if(gen&&gen.F===F)gen=null;for(const k of[...F.D.keys()])oter(F,k);FO.delete(c)}
    const t0=performance.now(),tard=()=>!tout&&performance.now()-t0>BUDGET;
    for(;;){if(!gen){let m=VA,F_=null,k_=0;for(const F of FO.values()){const C=F.C;for(let k=0;k<C.DX*C.DZ;k++){const a=C.X0+(k%C.DX)*C.LX,b=C.Z0+(k/C.DX|0)*C.LZ,d=Math.hypot(clamp(x,a,a+C.LX)-x,clamp(z,b,b+C.LZ)-z);if(F.D.has(k)){if(d>VA+.8)oter(F,k)}else if(d<m){m=d;F_=F;k_=k}}}
        if(!F_)return!!semis;const F=F_,G=F.I?F.I.FL:ville.interne.FL,DO=internes();gen={F,k:k_,g:G.foret(F.V||null,k_,F.I?F.I.solDecor:ile.hMesh,F.I?null:(X,Z)=>!DO.some(I=>{const i=Math.floor((X-I.X0)/I.LX),j=Math.floor((Z-I.Z0)/I.LZ);return i>=0&&j>=0&&i<I.DX&&j<I.DZ&&!(I.DAL[j*I.DX+i]||{}).mer}),tard)}}
      const r=gen.g.next();if(!r.done)return true;const e=r.value||{};if(e.m){e.paliers=H.paliers(e.tailles);e.tailles=null;moA+=e.octets;e.x0=e.m.position.x;e.z0=e.m.position.z;e.x1=e.x0+gen.F.C.LX;e.z1=e.z0+gen.F.C.LZ}gen.F.D.set(gen.k,e);gen=null;if(tard())return true}}
  /* avant de jouer : la forêt lointaine entière, au lieu de la voir se planter pendant la partie (1 à 2 Mo, la même qu'après quelques secondes de jeu) */
  async function arbres(x,z,limite=15){const fin=performance.now()+limite*1000;let r=FORET;while(r&&performance.now()<fin){const t=performance.now();do r=planter(x,z,false);while(r&&!semis&&performance.now()-t<60);await new Promise(o=>setTimeout(o,0))}return!r}
  // ceux d'un point d'écran au moins ; près du joueur, les arbres de la ville (vent, feuilles, ombre fine)
  function voirArbres(){arb=0;if(!FORET)return;const c=cam.position,k=2000*Math.tan(cam.fov*Math.PI/360)/Math.max(300,ren.domElement.height)*(petit?1.7:tablette?1.35:1.15);
    for(const F of FO.values())for(const[q,e]of F.D){if(!e.m)continue;const pr=F.I&&F.I.DAL[q].arb,d=Math.hypot(loin(e,c.x,c.z),c.y*.7),n=pr&&pr!==1?0:d>VA+.8?0:H.nombre(e.paliers,d*k,e.total);e.m.visible=n>0;e.m.geometry.instanceCount=n;arb+=n}}
  // ---------- la grande carte d'ombres
  const CARTE=OMBRES_LOIN?H.ombre(T,{renderer:ren,uniformes:HZU,taille:TAILLE,rayon:RAYON,parImage:petit?5:tablette?7:10,jeteurs}):null;
  // l'horloge tourne : la grande carte d'ombres garde son soleil tant qu'il n'a pas tourné d'un degré et demi
  let dir=null;const tenue=s=>dir&&dir[0]*s.x+dir[1]*s.y+dir[2]*s.z>.99966?dir:dir=[s.x,s.y,s.z];
  function jeteurs(x,z,r){const J=[],pr=(a,b,c,d)=>Math.hypot(clamp(x,a,c)-x,clamp(z,b,d)-z)<r,VI_=[ville.interne,...(CT?CT.L.filter(c=>c.pret).map(c=>c.v.interne):[]),...(CM?CM.L.filter(c=>c.C).map(c=>c.C.interne):[])];
    for(const I of VI_){for(const d of I.DAL){if(!pr(d.x,d.z,d.x+I.LX,d.z+I.LZ))continue;if(d.sol)J.push({objet:d.sol,bas:.0035});for(const m of[d.bat,d.pont])if(m)J.push({objet:m});if(d.arb&&d.arb!==1&&d.arb.geometry)J.push({objet:d.arb,matiere:d.arb.customDepthMaterial});}
      for(const o of I.MONUM||[]){const m=o.userData.ombre||o.userData.loin||o;if(Math.hypot(o.position.x-x,o.position.z-z)<r)J.push({objet:m})}}
    for(const F of FO.values())for(const[q,e]of F.D)if(e.m&&!(F.I&&F.I.DAL[q].arb&&F.I.DAL[q].arb!==1)&&pr(e.x0,e.z0,e.x1,e.z1))J.push({objet:e.m,matiere:e.m.customDepthMaterial});
    for(const v of L)for(const e of v.dalles||[]){if(v.faite&&v.faite.DAL[e.k].bat||!pr(e.x0,e.z0,e.x1,e.z1))continue;J.push({objet:e.lot.murs,matiere:M.ombre})}return J}
  return{L,M,CARTE,FO,arrivee,arbres,
    /* E : l'oiseau ; haut : km au-dessus du sol ; dehors : faux dans une maison ; couvert 0..1 ; pres : l'ombre fine du jeu {x,z,demi,allumee} */
    maj({E,haut,dehors,couvert,pres,temps,tout}){charger(E.x,E.z);voir();reste=planter(E.x,E.z,tout);voirArbres();if(!CARTE)return;const s=U.kSol.value,jour=clamp((s.y-.02)/.1,0,1);
      HZU.kwHs.value.set(s.x,s.y,s.z,clamp((haut-.012)/.07,0,1)*jour*(1-couvert)*(dehors?1:0));M.imprimee.uniforms.kwHf.value=.46*jour*(1-couvert);HZU.kwHn.value.x=temps*.0045;HZU.kwHn.value.y=temps*.0021;HZU.kwHn.value.z=Q.get('nuages')==='0'||!dehors?0:jour*(1-couvert)*.9;HZU.kwHp.value.set(pres.x,pres.z,pres.demi,pres.allumee?1:0);
      let n=0;for(const I of[ville.interne,...(CT?CT.L.filter(c=>c.pret).map(c=>c.v.interne):[])])for(const d of I.DAL)n+=(d.bat?1:0)+(d.arb?1:0);decor=n+'/'+octets+'/'+moA;
      // au ras du sol ou dans une maison, la carte ne sert pas : rien n'est refait
      const f_=dehors&&haut>.02?1:dehors?.999:0,a=RAYON*.5;CARTE.maj(E.x+Math.sin(E.cap)*a,Math.max(0,E.y-haut),E.z+Math.cos(E.cap)*a,tenue(s),decor,f_*jour,performance.now()/1000,tout)},
    prete:()=>(!VILLES_LOIN||pret&&!enCours)&&!reste,
    etat:()=>({villes:L.filter(v=>v.dalles).length,sur:L.length,vus,mo:+(octets/1048576).toFixed(1),arbres:arb,moArbres:+(moA/1048576).toFixed(1),carte:CARTE&&CARTE.etat()})};
}
