// Le sas (31 déc. 2026) : rien ne se dessine tant que son shader n'est pas prêt. Un objet arrivé en pleine partie (mobilier de rue, voiture, quartier relevé)
// faisait attendre toute l'image pendant que la carte graphique fabriquait son programme : jusqu'à 2,4 s en arrivant rue de Paris sur le PC de KWélafé.
// Ici, le programme se fabrique à côté du jeu ; l'objet apparaît quelques images plus tard, et l'image ne s'arrête pas. ?sas=0 pour comparer.
const dessinable=o=>o.isMesh||o.isPoints||o.isLine||o.isSprite;
// ce qui change de programme pour une même matière
export const variante=o=>{const g=o.geometry,a=g&&g.attributes||{};return(o.isInstancedMesh?1:0)|(o.instanceColor?2:0)|(o.isSkinnedMesh?4:0)|(o.receiveShadow?8:0)|(a.color?16:0)|(a.color&&a.color.itemSize===4?32:0)|(a.normal?64:0)|(a.uv1?128:0)|(a.tangent?256:0)|(g&&g.morphAttributes&&g.morphAttributes.position?512:0)};
export function creerSas(ren,{attente=15000}={}){
  // VU : la dernière matière contrôlée de chaque objet (sur l'objet : 6 700 objets relus à chaque image) ; cles : pour une matière et une variante, 1 si le programme est prêt, sinon le groupe qui l'attend
  const VU=Symbol('sas'),cles=new WeakMap(),S={caches:0,passes:0,enCours:0};
  const cle=(q,v)=>{let k=cles.get(q);if(!k)cles.set(q,k=new Map());return k.get(v)};
  const matieres=o=>Array.isArray(o.material)?o.material:[o.material];
  const lot=L=>({traverse:f=>L.forEach(f),traverseVisible(){}});
  // pendant le chargement : tout ce qui est dans la scène, caché ou non
  S.tout=async(sc,cam)=>{sc.traverse(o=>{if(!dessinable(o)||!o.material)return;o[VU]=o.material;const v=variante(o);for(const q of matieres(o))if(q){cle(q,v);cles.get(q).set(v,1)}});await ren.compileAsync(sc,cam)};
  // un objet neuf attend dehors (par les calques, que personne d'autre ne bouge) ; un objet déjà là qui change de matière garde l'ancienne en attendant
  const retenir=(G,o,avant)=>{const m=o.material;if(avant&&avant!==m){o.material=avant;o[VU]=avant;G.R.push(()=>{if(o.material===avant){o.material=m;o[VU]=m}})}else if(o.layers.mask){const k=o.layers.mask;o.layers.mask=0;G.R.push(()=>{if(!o.layers.mask)o.layers.mask=k})}S.caches++};
  let N=null;
  const controler=o=>{const m=o.material,avant=o[VU];if(avant===m||!m)return;o[VU]=m;const v=variante(o);let G=null;
    for(const q of matieres(o)){if(!q)continue;let e=cle(q,v);if(e===1)continue;if(!e){if(!N)N={L:[],K:[],R:[],A:[]};e=N;cles.get(q).set(v,N);N.K.push([q,v]);if(N.L[N.L.length-1]!==o)N.L.push(o)}G=e}
    if(G)G.A.push([o,avant])};
  const chercher=o=>{if(!o.visible)return;if(dessinable(o))controler(o);const C=o.children;for(let i=0;i<C.length;i++)chercher(C[i])};
  // juste avant de dessiner
  S.avant=(sc,cam)=>{N=null;chercher(sc);const n=N;N=null;
    if(n){S.passes++;S.enCours++;let P;const finir=()=>{if(n.fini)return;n.fini=true;S.enCours--;for(const[q,v]of n.K)cles.get(q).set(v,1);for(const f of n.R)f();FILE.delete(n)};FILE.add(n);
      try{P=ren.compileAsync(lot(n.L),cam,sc)}catch(e){finir();return 0}P.then(finir,finir);setTimeout(finir,attente)}
    let c=0;for(const g of FILE){for(const[o,avant]of g.A){retenir(g,o,avant);c++}g.A.length=0}return c};
  const FILE=new Set();
  return S}
