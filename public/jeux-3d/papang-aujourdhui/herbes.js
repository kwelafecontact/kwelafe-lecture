// L'herbe, les mauvaises herbes et les friches (31 déc. 2026) : KwFX Herbes, du labo « Les sols de La Réunion », semées sur le vrai sol de Papang.
// Douze plantes de l'île modelées dans Blender d'après des photos prises sur place. Où elles poussent : la nature du sol (KwFX Sols 2), l'altitude, le pied des murs
// et des bordures ; jamais sur une rue, un trottoir ni dans un bâtiment. L'espèce posée à un endroit est supposée. ?herbes=0 les retire.
export async function creerHerbes({T,ren,sc,ville,petit,tablette,interdit}){
  const S=ville.outils.sols;if(!S||!S.uniforms.uSolM||!window.KwFX_HERBES)return null;
  // ce qui ne couvre pas le sol : feuillages, panneaux, traits, êtres vivants, transparences ; tout le reste (rues, murs, dalles, terrains de sport, eau) empêche de pousser
  const LEGER=/^kwville-(c-)?(flo|flol|sig|plot|herbe)/,tri=new WeakMap();
  const obstacle=m=>{if(m.isSkinnedMesh||m.isPoints||m.isLine||m.isSprite)return false;const a=Array.isArray(m.material)?m.material[0]:m.material;let v=tri.get(a);
    if(v===undefined){const k=a.customProgramCacheKey?String(a.customProgramCacheKey()):'';v=!LEGER.test(k)&&!a.isShadowMaterial&&!(a.transparent&&!k.startsWith('kwville-'))&&!(a.isShaderMaterial&&(m.isInstancedMesh||m.geometry.isInstancedBufferGeometry))&&!a.alphaTest;tri.set(a,v)}
    return v};
  // le sol et les rues de la ville, qui arrivent par tranches : tant qu'il en arrive, l'herbe se ressème (sinon elle reste au milieu de la chaussée)
  const fixe=m=>{if(m.isInstancedMesh||m.isSkinnedMesh)return false;const a=Array.isArray(m.material)?m.material[0]:m.material;return !!a.customProgramCacheKey&&/^kwville-(c-)?(rue|sol|pont)/.test(String(a.customProgramCacheKey()))};
  const H=await KwFX_HERBES.creer({THREE:T,renderer:ren,scene:sc,sols:S,interdit,fixe,base:'sols/',unite:1000,qualite:petit?0:tablette?1:2,obstacle,
    sol:m=>{const a=m.material;return a&&a.userData&&a.userData.solMat&&a.map?{map:a.map,largeur:a.userData.solMat}:null},habiller:(m,cle)=>ville.outils.air(m,cle)});
  return H}
