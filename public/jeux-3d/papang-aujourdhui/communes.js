// Les communes bâties hors de Saint-Denis avec ses propres constructeurs (commune.js) : chargées seulement quand on s'en approche. Sainte-Rose, 28 décembre 2026.
// Liste, cadres et lieux : donnees/communes/communes.json (fabriqué par outils/papang-aujourdhui/commune/lieux.py). ?communes=0 les retire.
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export async function lireCommunes(){
  if(new URLSearchParams(location.search).get('communes')==='0')return[];
  try{return(await(await fetch('donnees/communes/communes.json')).json()).communes}catch(e){console.warn('communes',e);return[]}}
export function creerCommunes({liste,ren,sc,cam,ile,petit,tablette,pc,ville,sports,racine='donnees/',info=()=>{},mer=()=>null}){
  const L=liste.map(c=>({...c,C:null,attente:null,vu:0})),K=ile.K.uniforms,loin=(c,x,z)=>Math.hypot(clamp(x,c.X0,c.X1)-x,clamp(z,c.Z0,c.Z1)-z);
  const en=(x,z)=>{for(const c of L)if(c.C&&c.C.dans(x,z))return c.C;return null};
  // le vrai rivage : la mer du jeu n'en suit qu'un à la fois, celui de la ville où l'on est
  const RIVE={ville:null,ici:null},rive=c=>{if(!K.kVm||RIVE.ici===c)return;if(!RIVE.ici)RIVE.ville=[K.kVm.value,K.kVr.value.clone()];
    if(c&&!c.rive){K.kVm.value={dispose(){}};ile.K.cote(c.C.MER,c.C.VX,c.C.VZ,[c.X0,c.Z0,c.X1,c.Z1]);c.rive=[K.kVm.value,K.kVr.value.clone()]}
    const r=c?c.rive:RIVE.ville;K.kVm.value=r[0];K.kVr.value.copy(r[1]);RIVE.ici=c};
  async function construire(c){const m=await import('./commune.js'),rv=await import('./ravines.js'),C=await m.creerCommune({id:c.id,ville,pc,ren,sc,ile,petit,tablette,sports,racine});C.nom=c.nom;c.C=C;const w=Math.round((c.X1-c.X0+8)*1000/30)+1,h=Math.round((c.Z1-c.Z0+8)*1000/30)+1,mx=(c.X0-4)*1000,mz=(c.Z0-4)*1000;mer()?.ajouter({repere:[(c.X0+c.X1)*500,(c.Z0+c.Z1)*500],coin:[mx,mz],taille:[w,h],direction:c.houle||110});C.nuit(ville.U.uNuit.value);try{c.cascades=ile.chutes(C.dans,C.solNu)}catch(e){console.warn('cascades',e)}try{const R=await rv.chargerRavines(c,racine+'communes/'+c.id+'/');if(R){R.monter({scene:sc,ville:{interne:{solDecor:C.sol,solNu:C.solNu},U:ville.U,outils:ville.outils}});c.eau=R}}catch(e){console.warn('cours d’eau',e)}ville.preparer(ren,cam,sc).catch(()=>{});return C}
  const preparer=id=>{const c=L.find(q=>q.id===id);return c.attente||(c.attente=construire(c).catch(e=>{console.warn('commune',id,e);c.erreur=String(e&&e.stack||e);c.attente=null;info(c.nom+' n’a pas pu se charger. Réessaie dans un instant.')}))};
  // la ville du jeu répond aussi pour les communes
  const A={...ville};
  ville.dans=(x,z)=>A.dans(x,z)||!!en(x,z);
  ville.sol=(x,z)=>{const c=en(x,z);return c?c.sol(x,z):A.sol(x,z)};
  ville.plafond=(x,z)=>{const c=en(x,z),q=c||A;return q.plafond?q.plafond(x,z):null};
  ville.toitEn=(x,z)=>{const c=en(x,z);return c?c.toitEn(x,z):A.toitEn(x,z)};
  ville.bute=(x,z)=>{const c=en(x,z);return c?c.bute(x,z):A.bute(x,z)};
  if(A.commune)ville.commune=(x,z)=>{const c=L.find(q=>q.C&&q.C.dans(x,z));return c?c.nom:A.commune(x,z)};
  ville.rue=(x,z,m)=>{const c=en(x,z);return c?c.rue(x,z,m):A.rue(x,z,m)};
  ville.terreA=(x,z)=>{const c=en(x,z);return c?c.terreA(x,z):A.terreA(x,z)};
  ville.passerelle=(x,z,y)=>{const c=en(x,z);return c?c.tablier(x,z,y):A.passerelle(x,z,y)};
  for(const n of['gardeCorps','surPont'])ville[n]=(x,z,y)=>{const c=en(x,z);return c?c[n](x,z,y):A[n](x,z,y)};
  ville.circuler=(dt,x,z,h)=>{if(!en(x,z))A.circuler(dt,x,z,h)};
  ville.arbresProches=(x,z,h)=>{const c=en(x,z);if(c)c.proches(x,z,h);else A.arbresProches(x,z,h)};
  ville.nuit=n=>{A.nuit(n);for(const c of L)if(c.C)c.C.nuit(n)};
  let im=0;ville.dalles=(x,z,y,b,ex=x,ez=z,kx=ex,kz=ez)=>{const c=L.find(q=>q.C&&loin(q,ex,ez)<4.5);im++;
    // une commune quittée rend ses quartiers petit à petit ; Saint-Denis fait de même quand on est ici
    for(const q of L)if(q.C&&q!==c&&im%20===0)q.C.dalles(x,z,y,b,ex,ez,kx,kz);
    if(!c)return A.dalles(x,z,y,b,ex,ez,kx,kz);
    const r=im%4===0||!b?A.dalles(x,z,y,b,ex,ez,kx,kz):false;return c.C.dalles(x,z,y,b,ex,ez,kx,kz)||r};
  function maj(E,hauteur,dt=0){let ici=null;for(const c of L){const d=loin(c,E.x,E.z);if(!c.attente&&d<3.5)preparer(c.id);if(!c.C)continue;if(d<4)ici=c;c.C.voirPoses(E.x,E.z,hauteur)}for(const q of L)if(q.eau&&q.eau.maj)q.eau.maj(dt);rive(ici)}
  return{L,en,preparer,maj};
}
