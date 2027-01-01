// La mer de Papang : celle du labo « Mer et houle » (KwFX_HOULE, trains de houle en relief), autour de l'œil.
// Au-delà de trois kilomètres, ou vue de très haut, la carte garde sa mer (lagons compris).
// La profondeur est supposée d'après la distance au rivage (aucune bathymétrie chargée) : c'est un repère.
const RAYON=12000,HAUT=.6; // mètres ; au-dessus de 600 m la carte reprend sa mer
const TEMPS_MER=[ // beau, pluie, averse, grand vent, cyclone : hauteur significative (m), période (s), vent (km/h)
  [1,9,18],[1.6,8,25],[2.4,9,45],[3.8,10,90],[7,12,130]];
// mer : repère au bord de la ville, coin et taille de la carte du fond (mètres), d'où vient la houle ; sans lui, Saint-Denis
// une mer par ville : la commune où l'on arrive (communes.js) reçoit la sienne par ajouter()
// l'image ne s'arrête jamais (31 déc. 2026) : la carte du fond se lit par tranches de quelques millisecondes et l'abri de la houle se calcule dans un fil à part
const souffle=()=>{let t=performance.now();return async()=>{if(performance.now()-t<5)return;await new Promise(f=>setTimeout(f,0));t=performance.now()}};
async function uneMer({T,sc,cam,ile,ville,sol,mer:M={origine:[-8000,-28000],coin:[-21000,-34500],taille:[1051,521],direction:335} /* de la Route du Littoral à Sainte-Suzanne */,fondVille=null,carteMer=null,ciel=0}){
  const[DX,DZ]=M.origine,pause=souffle();
  const H=window.KwFX_HOULE,K=ile.K.uniforms;
  // la carte du fond autour de la ville, en mètres : un point tous les 30 m. fondVille : barrière, lagon et port lus sur la photo aérienne (outils/papang-aujourdhui/fond_ville.py)
  const pas=M.pas||30,ox=M.coin[0],oz=M.coin[1],l=M.taille[0],h=M.taille[1],z=new Float32Array(l*h),nature=new Uint8Array(l*h).fill(185),D=new Float32Array(l*h);
  for(let j=0;j<h;j++){await pause();for(let i=0;i<l;i++){const x=(ox+i*pas)*.001,y=(oz+j*pas)*.001,c=j*l+i,mer=ville.dans(x,y)?ville.terreA(x,y)<255&&ville.sol(x,y)<.0008:ile.hMesh(x,y)<=(M.carte?.0012:0);
    z[c]=mer?0:Math.max(1.5,sol(x,y)*1000);D[c]=mer?1e9:0}}
  // un point isolé que la carte de l'île voit au-dessus de l'eau au large n'est pas une terre : il ferait une ombre lisse derrière lui dans la houle
  if(carteMer){const T_=new Uint8Array(l*h),P=[];for(let c=0;c<l*h;c++){if(z[c]<=0||T_[c])continue;const G=[c];T_[c]=1;for(let q=0;q<G.length;q++){const e=G[q],i=e%l;for(const n of[i?e-1:-1,i<l-1?e+1:-1,e-l,e+l])if(n>=0&&n<l*h&&z[n]>0&&!T_[n]){T_[n]=1;G.push(n)}}if(G.length<400)P.push(G)}for(const G of P)for(const c of G){z[c]=0;D[c]=1e9}}
  // distance au rivage (deux passes), puis la profondeur supposée
  const d1=pas,d2=pas*1.414,m=(c,n,d)=>{if(D[n]+d<D[c])D[c]=D[n]+d};
  for(let j=1;j<h;j++){if(j%16===0)await pause();for(let i=1;i<l-1;i++){const c=j*l+i;m(c,c-1,d1);m(c,c-l,d1);m(c,c-l-1,d2);m(c,c-l+1,d2)}}
  for(let j=h-2;j>=0;j--){if(j%16===0)await pause();for(let i=l-2;i>0;i--){const c=j*l+i;m(c,c+1,d1);m(c,c+l,d1);m(c,c+l+1,d2);m(c,c+l-1,d2)}}
  for(let c=0;c<l*h;c++)if(!z[c])z[c]=-Math.min(60,5+D[c]*.15);
  if(fondVille){const v=fondVille,b=new Uint8Array(v.buffer,v.byteOffset,v.byteLength),fl=v.getUint32(0,true),fh=v.getUint32(4,true),fp=v.getFloat32(8,true),fx=v.getFloat32(12,true),fz=v.getFloat32(16,true),n=fl*fh;
    for(let j=0;j<h;j++)for(let i=0;i<l;i++){const c=j*l+i,a=Math.round((ox+i*pas-fx)/fp),e=Math.round((oz+j*pas-fz)/fp);if(z[c]>0||a<0||e<0||a>=fl||e>=fh)continue;const p=b[20+e*fl+a];if(p){z[c]=-p/4;nature[c]=b[20+n+e*fl+a]}}}
  // le fond relevé (Saint-Leu : Litto3D, Shom et IGN, Licence Ouverte 2.0 ; outils/papang-aujourdhui/lagon.py) : vrai lagon, vraie barrière. Profondeur en décimètres (255 : 25,5 m ou plus), corail ou sable.
  if(carteMer){const I=carteMer,C=ville.cadre;for(let j=0;j<h;j++)for(let i=0;i<l;i++){const c=j*l+i,x=(ox+i*pas)*.001,y=(oz+j*pas)*.001,u=Math.floor((x-C.X0)/(C.X1-C.X0)*I.l),v=Math.floor((y-C.Z0)/(C.Z1-C.Z0)*I.h);if(z[c]>0||u<0||v<0||u>=I.l||v>=I.h)continue;const q=(v*I.l+u)*4,p=I.p[q];if(!p)continue;z[c]=p<255?-p/10-.45:Math.min(-25.5,z[c]);nature[c]=I.p[q+2]?I.p[q+1]:60}}
  // port de Sainte-Marie : bassins dragués sur fond sombre, sans sable clair (profondeur supposée)
  if(ville.port)for(let j=0;j<h;j++)for(let i=0;i<l;i++){const c=j*l+i;if(z[c]<=0&&ville.port.bassin((ox+i*pas)*.001,(oz+j*pas)*.001)){z[c]=-8;nature[c]=255}}
  const fond={l,h,pas,origine:[ox-DX,oz-DZ],z,nature};
  const etat=i=>{const[hauteur,periode,vent]=TEMPS_MER[i];return H.etat({hauteur:hauteur*(i>2?1:M.force||1),periode,direction:M.direction,vent,ventDir:M.vent||291})}; // houle et vent : ceux de la ville (villes.js) ; force : celle de la météo
  await pause();
  const V=H.creer({THREE:T,scene:sc,etat:etat(ciel),fond,fil:true,terre:false,large:250,qualite:1,rayon:RAYON,niveau:.45,echelle:.001,decalage:[DX,DZ]});
  if(!V)return{maj(){},temps(){},hauteur:null,pres:()=>false,cacher(){}};
  // la nuit, les lampadaires du rivage se reflètent dans la mer (KwFX Spectacle) ; le ciel et le soleil y étaient déjà
  const SPEC=window.KwFX_SPECTACLE,LM=ville.outils&&ville.outils.U.uLM;
  if(SPEC&&LM&&new URLSearchParams(location.search).get('miroir')!=='0')V.groupe.traverse(o=>{const m=o.material;if(!m||!m.fragmentShader||m.fragmentShader.indexOf('vec3 c = mix(corps, reflet, fres)')<0)return;
    m.uniforms.uLM=LM;const fin='gl_FragColor = vec4(c * uGain, 1.);';
    m.fragmentShader=(/uniform[^;]*\buDec\b/.test(m.fragmentShader)?'':'uniform vec2 uDec;uniform float uEch;\n')+SPEC.GLSL_EAU+m.fragmentShader.replace(fin,'c += kwsLampesEau((vMonde + vec3(uDec.x, 0., uDec.y))*uEch, cameraPosition, n) * (1. - clamp(ecume, 0., 1.));\n  '+fin);m.needsUpdate=true});
  V.groupe.renderOrder=4; // après les véhicules (3) : le couvercle invisible de la barque est déjà écrit, l'eau n'entre pas dans la coque
  let courant=ciel,lum=null;
  return{
    // la carte du fond ne dit rien au-delà de ses bords (large : l'eau profonde y prend la suite en 250 m, sinon le bord de plage se prolongeait en pleine mer, en nappe grise) : plus loin, la carte de l'île dessine sa propre mer
    pres:(x,y)=>x*1000>ox-1500&&y*1000>oz-1500&&x*1000<ox+l*pas+1500&&y*1000<oz+h*pas+1500,
    cacher(){V.groupe.visible=false},
    temps(i){if(i!==courant){courant=i;V.changer(etat(i))}lum=null},
    maj(dt){const voit=cam.position.y<HAUT;V.groupe.visible=voit;K.kSansMer.value=voit?RAYON*.001-.08:0;if(!voit)return;
      // la même lumière que l'île : soleil, ciel, et plus sombre quand le ciel se couvre
      const s=K.kSol.value,c=K.kLum.value,ho=K.kHor.value,ze=K.kZen.value,cle=c.r+c.g*3+ho.b*7+courant;
      if(cle!==lum){lum=cle;const k=[1,.8,.62,.75,.42][courant];V.soleil([s.x,s.y,s.z],[c.r,c.g,c.b],.72*k);
        // sous le plafond d'orage (KwFX Spectacle), la mer renvoie un ciel sombre et non le ciel clair de l'heure
        const cv=window.KwFX_SPECTACLE?Math.max(0,Math.min(1,([0,.45,.7,.35,1][courant]-.3)/.55)):0,mel=(a,b)=>a+(b-a)*cv*.85,g=.3*c.r+.55*c.g+.15*c.b;
        V.ciel([mel(ze.r,.22*g),mel(ze.g,.27*g),mel(ze.b,.34*g)],[mel(ho.r,.46*g),mel(ho.g,.52*g),mel(ho.b,.60*g)]);
        V.regler({jour:1-K.kNuit.value,eauLarge:courant>2?[.03,.075,.1]:[.012,.07,.16],eauClaire:courant>2?[.06,.22,.23]:[.04,.3,.34]})}
      V.maj(dt,cam.position.x*1000-DX,cam.position.z*1000-DZ)},
    // le niveau de l'eau sous une barque : X, Z en kilomètres de la carte ; rend des mètres
    hauteur:(X,Z)=>V.hauteur(X*1000-DX,Z*1000-DZ),
    etat:()=>({...V.etat(),visible:V.groupe.visible})}}
export async function creerMer(o){const L=[await uneMer(o)];let ici=L[0],ciel=0;const K=o.ile.K.uniforms;
  return{
    async ajouter(q){const m=await uneMer({...o,mer:{origine:q.repere,coin:q.coin,taille:q.taille,direction:q.direction,vent:q.vent},fondVille:null,carteMer:null,ciel});if(m!==ici)m.cacher();L.push(m);return m},
    // le temps change : seule la mer où l'on est le calcule, les autres à l'arrivée
    temps(i){ciel=i;(ici||L[0]).temps(i)},
    maj(dt){const p=o.cam.position,m=L.find(q=>q.pres(p.x,p.z))||null;if(m!==ici){for(const q of L)if(q!==m)q.cacher();ici=m;if(m)m.temps(ciel)}if(m)m.maj(dt);else K.kSansMer.value=0},
    get hauteur(){return L[0].hauteur?(x,z)=>(ici||L[0]).hauteur(x,z):null},
    etat:()=>({...(ici||L[0]).etat(),mers:L.length})}}
