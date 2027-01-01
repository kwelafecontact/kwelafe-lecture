// L'héroïne jouable (24 déc. 2026) : remplace la silhouette de lib/humain.js par le modèle Blender animé.
// lib/humain.js décide toujours où l'on va ; ici on choisit seulement le mouvement montré. Si le modèle ne charge pas, rien ne change.
// Unité du monde : 1 u = 1 km, le modèle est en mètres.
import { donnees } from './lib/octets.js';
import './passants/kwelafe-fx-vivant.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
// Cinq personnages jouables (25 déc. 2026) : même squelette, mêmes mouvements, un modèle chacun.
export const PERSOS=[{id:'heroine',nom:'L’héroïne',fichier:'modele',taille:1.70/1.659},{id:'porteur',nom:'Le porteur de Mafate',fichier:'porteur',taille:1.80/2.014,tient:'r'},{id:'marchande',nom:'La marchande',fichier:'marchande',taille:1.64/1.53,tient:'l'},
  {id:'gramoun',nom:'Le gramoun',fichier:'gramoun',taille:1.68/1.671,voute:.14},{id:'jeune',nom:'La jeune d’aujourd’hui',fichier:'jeune',taille:1.67/1.603}];
const CHARGE=/^(vacoa|tresse|panier|bois|letchi\d|feuille)(\.\d+)?$/; // bertel, panier, bâton : posés avant de s'asseoir
/* Cheveux en cartes (1er janv. 2027). Une carte n'a pas de dos : sa normale est celle de la masse de cheveux, on ne la retourne pas. Un cheveu n'a pas de face : il brille en travers de son fil
   (Kajiya et Kay, 1989 ; deux reflets décalés, Marschner, 2003), et laisse passer un peu de soleil à contre-jour. Le fil suit le sens de l'image (v). */
function cheveux(T,m){m.alphaToCoverage=true;if(m.map)m.map.anisotropy=8;
  Object.assign(m,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor}); // la part découpée ne troue pas l'image : sans cela, le fond de la page passe par le bord des mèches
  m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;'))
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #ifdef USE_TANGENT
   {vec3 t_=normalize(tbn[1]),e_=normalize(vViewPosition);float g_=diffuseColor.r*9.;
   #if NUM_DIR_LIGHTS > 0
    for(int i=0;i<1;i++){vec3 l_=directionalLights[0].direction,h_=normalize(l_+e_);float n_=smoothstep(-.25,.5,dot(normal,l_)),p_=dot(normalize(t_+normal*.10),h_),q_=dot(normalize(t_-normal*.14),h_);
     reflectedLight.directSpecular+=directionalLights[0].color*n_*(pow(max(0.,1.-p_*p_),60.)*.014*vec3(1.,.95,.9)+pow(max(0.,1.-q_*q_),14.)*.030*g_*vec3(1.,.72,.5));
     reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*pow(max(0.,dot(-l_,e_)),4.)*.35;}
   #endif
   }
   #endif`)};m.customProgramCacheKey=()=>'kw-cheveux-1'}
// Paupières, yeux et sourcils (repris de KwFX Personnages, 1er janv. 2027) : le modèle n'a ni os ni forme pour le visage. L'œil tourne sur son centre et la paupière glisse sur l'œil, dans le programme de dessin.
function visage(T, sc, os) {
  const V = () => new T.Vector3(), PI = Math.PI, doux = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)); let U = { kwCil: { value: 0 }, kwYeux: { value: new T.Vector2() }, kwSourcil: { value: new T.Vector2(0, 0.12) } }; let yx = null, tetes = [], sourcils = []; sc.traverse(m => { if (!m.isSkinnedMesh) return; if (/high-poly/.test(m.material.name)) yx = m; else if (/eyebrow/.test(m.material.name)) sourcils.push(m); else if (/\.?body|eyelashes/.test(m.material.name)) tetes.push(m); }); if (!yx) return null;
  const inv = (m) => m.skeleton.boneInverses[m.skeleton.bones.indexOf(os.head)], bb = new T.Box3().setFromBufferAttribute(yx.geometry.attributes.position), r = (bb.max.y - bb.min.y) / 2, cx = (bb.max.x - bb.min.x) / 2 - r, mx = (bb.max.x + bb.min.x) / 2, my = (bb.max.y + bb.min.y) / 2, mz = bb.max.z - r; const g = new T.Vector3(mx + cx, my, mz), d = new T.Vector3(mx - cx, my, mz);
  const greffe = (m, cle, tete, corpsV, uni) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, uni); s.vertexShader = tete + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + corpsV); }; m.customProgramCacheKey = () => cle; m.needsUpdate = true; };
  greffe(yx.material, 'kw-yeux', 'uniform vec2 kwYeux; uniform vec3 kwG; uniform vec3 kwD;\n', '{ vec3 c = transformed.x > (kwG.x + kwD.x) * .5 ? kwG : kwD; vec3 p = transformed - c; float a = kwYeux.y, b = kwYeux.x; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; p.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.xz; transformed = c + p; }', { kwG: { value: g }, kwD: { value: d } });
  /* sourcils : le bout intérieur se lève un peu (le modèle d'origine avait l'air fâché), et tout le sourcil monte quand on est surpris */
  for (const m of sourcils) { if (!inv(m)) continue; const M = new T.Matrix4().copy(inv(yx)).invert().multiply(inv(m)), a = m.geometry.attributes.position, w = new Float32Array(a.count), p = V(), L_ = []; for (let i = 0; i < a.count; i++) L_.push(Math.abs(p.fromBufferAttribute(a, i).applyMatrix4(M).x - mx)); const n = Math.min(...L_), x = Math.max(...L_); L_.forEach((v, i) => { w[i] = 1 - 1.35 * (v - n) / (x - n || 1); }); m.geometry.setAttribute('kwLid', new T.BufferAttribute(w, 1)); const e = r / new T.Vector3().setFromMatrixScale(M).y; greffe(m.material, 'kw-sourcils', 'attribute float kwLid; uniform vec2 kwSourcil; uniform float kwE;\n', 'transformed.y += kwE * (kwSourcil.x + kwSourcil.y * kwLid); transformed.z -= kwE * .12 * kwSourcil.x;', { kwE: { value: e } }); }
  for (const m of tetes) {
    if (!inv(m)) continue; const M = new T.Matrix4().copy(inv(yx)).invert().multiply(inv(m)), Mi = M.clone().invert(), a = m.geometry.attributes.position, w = new Float32Array(a.count), p = V(); let n = 0;
    for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(M); const c = p.x > mx ? g : d, x = (p.x - c.x) / r, y = (p.y - c.y) / r, z = (p.z - c.z) / r, R = Math.hypot(x, y, z); if (R > 1.7 || z < 0.05) continue; const e = Math.atan2(y, z) * 180 / PI, k = doux((e + 4) / 12) * (1 - doux((e - 34) / 38)) * (1 - doux((R - 1.2) / 0.5)) * (1 - doux((Math.abs(x) - 0.75) / 0.5)); if (k > 0.002) { w[i] = c === g ? k : -k; n++; } }
    if (!n) continue; m.geometry.setAttribute('kwLid', new T.BufferAttribute(w, 1)); greffe(m.material, 'kw-cils', 'attribute float kwLid; uniform float kwCil; uniform vec3 kwG; uniform vec3 kwD;\n', 'if (abs(kwLid) > .001) { vec3 c = kwLid > 0. ? kwG : kwD; vec3 p = transformed - c; float a = abs(kwLid) * kwCil; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; transformed = c + p * (1. + .04 * abs(kwLid) * max(kwCil, 0.)); }', { kwG: { value: g.clone().applyMatrix4(Mi) }, kwD: { value: d.clone().applyMatrix4(Mi) } });
  }
  return U;
}
export function creerHeroine({T,HM,sol,vu,libre,info,choix,mur=()=>null}){
  const H={t:1,y0:-.000052,ok:false,posture:'debout',passe:null,haut:1};
  const porte=new T.Group();porte.scale.setScalar(.001);porte.position.y=-.000064; // humain.js soulève son groupe de la semelle de l'ancienne silhouette
  let mix=null,A={},cour=null,pente=0;
  // vitesses de la marche capturée, en m/s : la cadence des pieds suit la vitesse réelle
  const PAS={Marche:1,Course:3.8,MarcheArriere:.9,AccroupiMarche:.9,Ramper:.55};
  const UNE={Saut:1.15,Accroupir:1,Relever:1,SeCoucher:2.2,SeRedresser:2};
  function jouer(n,fondu=.18){const a=A[n];if(!a||a===cour)return a;a.reset().setEffectiveWeight(1).play();if(cour)cour.crossFadeTo(a,fondu,false);cour=a;return a}
  function passer(n,apres){const a=jouer(n,.15);if(!a)return;a.timeScale=UNE[n];H.passe={n,apres,t:0,duree:a.getClip().duration/UNE[n]}}
  const place=(cap,x,z)=>{for(const d of[-.00095,-.0005,.0005,.00095])if(!libre(x+Math.sin(cap)*d,z+Math.cos(cap)*d,x,z))return false;return true};
  // le muret devant soi (mis à jour à chaque image par jeu.js) : « Sauter » devient « Escalader »
  H.muret=(E)=>{if(!H.ok||H.passe||H.escalade||H.voiture||H.posture!=='debout')return null;const M=mur(E.x,E.z,HM.cap);return M&&preparerMur(M,E,{sol:vu_,libre,autre:(x,z,c,d)=>mur(x,z,c,d)})};
  const vu_=(x,z)=>vu(x,z,HM.y);
  H.escalade=null;
  H.sauter=E=>{if(!H.ok||H.passe||H.escalade)return;if(H.posture!=='debout'){H.lever();return}const P=E&&H.muret(E);if(P){H.escalade=P;HM.vit=0;jouer('AccroupiRepos',.28);return}passer('Saut',null)};
  // pendant l'escalade : le corps avance, le bassin passe au-dessus du mur, les mains restent posées sur le dessus
  const BRAS=['spine_01','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r'],brut=[];
  const rendre=()=>{for(let i=brut.length;i--;)os[brut[i][0]]&&os[brut[i][0]].quaternion.copy(brut[i][1]);brut.length=0};
  function epingler(P,force){porte.updateWorldMatrix(true,true);const M=P.M,tx=-M.nz,tz=M.nx;
    for(const n of BRAS)brut.push([n,os[n].quaternion.clone()]);
    // le buste se penche par-dessus le mur et les jambes se replient pour passer
    const g=P.groupe;if(g>0){const axe=new T.Vector3(M.nz,0,-M.nx),piedQ={};tourner('spine_01',new T.Quaternion().setFromAxisAngle(axe,.55*g));
      for(const s of['l','r']){const h=ou('thigh_'+s),k=ou('calf_'+s),f=ou('foot_'+s),but=f.clone().lerp(new T.Vector3(h.x+M.nx*.00012,h.y-.00034-(s==='l'?.00006:0),h.z+M.nz*.00012),g);
        const l1=h.distanceTo(k),l2=k.distanceTo(f),u=but.clone().sub(h),d=Math.min(Math.max(u.length(),Math.abs(l1-l2)*1.01),(l1+l2)*.998);u.normalize();
        const c=new T.Vector3(M.nx,.6,M.nz);c.addScaledVector(u,-c.dot(u)).normalize();const x=(l1*l1-l2*l2+d*d)/(2*d),genou=h.clone().addScaledVector(u,x).addScaledVector(c,Math.sqrt(Math.max(0,l1*l1-x*x)));
        viser('thigh_'+s,'calf_'+s,genou.clone().sub(h));viser('calf_'+s,'foot_'+s,h.clone().addScaledVector(u,d).sub(genou))}}
    if(force<=0)return;
    for(const s of['l','r']){const ep=ou('upperarm_'+s),co=ou('lowerarm_'+s),ma=ou('hand_'+s),sens=(ep.x-porte.getWorldPosition(v1).x)*tx+(ep.z-v1.z)*tz>0?1:-1;
      const but=new T.Vector3(M.x+tx*sens*.00022,P.haut+.00004,M.z+tz*sens*.00022);but.lerpVectors(ma,but,force);
      const l1=ep.distanceTo(co),l2=co.distanceTo(ma),u=but.clone().sub(ep),d=Math.min(Math.max(u.length(),Math.abs(l1-l2)*1.01),(l1+l2)*.998);u.normalize();
      const c=co.clone().addScaledVector(new T.Vector3(tx*sens-M.nx,0,tz*sens-M.nz),.0002).sub(ep);c.addScaledVector(u,-c.dot(u)).normalize();
      const x=(l1*l1-l2*l2+d*d)/(2*d),coude=ep.clone().addScaledVector(u,x).addScaledVector(c,Math.sqrt(Math.max(0,l1*l1-x*x)));
      viser('upperarm_'+s,'lowerarm_'+s,coude.clone().sub(ep));viser('lowerarm_'+s,'hand_'+s,ep.clone().addScaledVector(u,d).sub(coude));
      if(os['middle_01_'+s])viser('hand_'+s,'middle_01_'+s,new T.Vector3().copy(ou('hand_'+s)).lerp(new T.Vector3(ou('hand_'+s).x+M.nx,ou('hand_'+s).y,ou('hand_'+s).z+M.nz),1).sub(ou('hand_'+s)))}}
  function grimper(dt,E){const P=H.escalade,r=pasMur(P,dt,vu_);let d=Math.atan2(Math.sin(P.cap-HM.cap),Math.cos(P.cap-HM.cap));HM.cap+=d*Math.min(1,dt*10);
    E.x=r.x;E.z=r.z;HM.y+=(r.sol-HM.y)*Math.min(1,dt*16);E.y=HM.y;E.cap=HM.cap;HM.vit=0;HM.ex=E.x;HM.ez=E.z;HM.maj();
    if(r.u>.72)jouer('Repos',.35);mix.update(dt);porte.rotation.x=0;porte.position.y=H.y0+r.leve;H.haut=1-.3*(r.u<.8?1:(1-r.u)*5);
    P.groupe=r.groupe;if(r.mains>0||r.groupe>0)epingler(P,r.mains);if(r.fini){H.escalade=null;jouer('Repos',.2)}}
  H.accroupir=()=>{if(!H.ok||H.passe)return;if(H.posture==='accroupie')H.lever();else if(H.posture==='couchee')H.lever();else passer('Accroupir','accroupie')};
  H.coucher=E=>{if(!H.ok||H.passe)return;if(H.posture==='couchee'){H.lever();return}if(!place(HM.cap,E.x,E.z)){info('Pas assez de place pour s’allonger ici.');return}H.posture='couchee';passer('SeCoucher','couchee')};
  H.lever=()=>{if(!H.ok||H.passe||H.posture==='debout')return;passer(H.posture==='couchee'?'SeRedresser':'Relever','debout')};
  H.debout=()=>{rendre();H.escalade=null;H.descendue&&H.descendue();H.posture='debout';H.passe=null;if(H.ok)jouer('Repos',.1)};
  // ce que le manche demande, traduit pour HM.avancer (qui compte en parts de 6,5 m/s)
  H.commande=(E,ix,iy,vite,chez)=>{let avant=-iy,vire=-ix*(chez?.7:.9),m=0;
    if(H.passe&&H.passe.n!=='Saut'){avant=0;vire=0}
    if(avant>.12){m=H.posture==='couchee'?.6:H.posture==='accroupie'?1.1:chez?1.3:vite?6:avant<.7?1.35:4.5}
    else if(avant<-.12)m=H.posture==='couchee'?-.4:-1.1;
    if(H.posture==='couchee'){const s=Math.sin(HM.cap),c=Math.cos(HM.cap),d=m<0?-.0011:.0011;if(m&&!libre(E.x+s*d,E.z+c*d,E.x,E.z))m=0;if(vire&&!place(HM.cap+vire*.12,E.x,E.z))vire=0}
    return{vire,monte:m/6.5}};
  // v : vitesse en m/s, négative en reculant
  let leveSol=0;
  // le sol ne se traverse pas : elle se pose sur la surface dessinée (chaussées, trottoirs, ponts), pas sur le relief nu
  H.poser=(dt,x,z,y)=>{const d=Math.max(0,vu(x,z,y)-y);leveSol+=(d-leveSol)*Math.min(1,d>leveSol?dt*25:dt*12);HM.mesh.position.y+=leveSol};
  H.maj=(dt,E,v)=>{if(!H.ok)return;rendre();H.descendue();if(H.escalade){grimper(dt,E);return}HM.maj();H.poser(dt,E.x,E.z,HM.y);const a=Math.abs(v);
    if(H.passe){const p=H.passe;p.t+=dt;if(p.t>=p.duree-.12){H.passe=null;if(p.apres)H.posture=p.apres}}
    if(!H.passe){const n=H.posture==='couchee'?(a>.08?'Ramper':'Couchee'):H.posture==='accroupie'?(a>.12?'AccroupiMarche':'AccroupiRepos'):a<.2?'Repos':v<0?'MarcheArriere':v<2.3?'Marche':'Course';
      const act=jouer(n,.22);if(act)act.timeScale=PAS[n]?Math.min(1.9,Math.max(n==='Course'?1.1:.5,a/PAS[n])) /* sous 1,1 la course paraît au ralenti */*(v<0&&n!=='MarcheArriere'?-1:1):1}
    mix.update(dt);
    const cible=H.posture==='couchee'?.3:H.posture==='accroupie'?.65:1;H.haut+=(cible-H.haut)*Math.min(1,dt*4);
    // couchée, le corps suit la pente : ni la tête ni les pieds ne passent sous le sol
    let t=0,leve=0;if(H.posture==='couchee'){const s=Math.sin(HM.cap),c=Math.cos(HM.cap),d=.0008,av=vu(E.x+s*d,E.z+c*d,HM.y),ar=vu(E.x-s*d,E.z-c*d,HM.y);t=-Math.atan2(av-ar,2*d);leve=Math.max(0,(av+ar)/2-vu(E.x,E.z,HM.y))}
    pente+=(t-pente)*Math.min(1,dt*6);porte.rotation.x=pente;porte.position.y=H.y0+leve;soigner(dt,a);if(H.tenir)H.tenir({ou,viser})}; // H.tenir : les mains sur une canne à pêche (peche-bord.js)
  // ---------- dans un véhicule : le mouvement de la personne du labo (monter, s'asseoir, tenir le volant, descendre) conduit son squelette
  const os={},base=[],doigts=[],assise=new T.Group();assise.scale.setScalar(.001);
  const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),mB=new T.Matrix4(),mC=new T.Matrix4(),M4=new T.Matrix4();
  const ou=(n,o=new T.Vector3())=>os[n].getWorldPosition(o),frais=o=>o.updateWorldMatrix(false,true);
  function tourner(n,dq){const b=os[n];b.getWorldQuaternion(q1);b.parent.getWorldQuaternion(q2);b.quaternion.copy(q2.invert().multiply(dq.clone().multiply(q1)));frais(b)}
  const viser=(n,fils,dir)=>{const d=ou(fils).sub(ou(n)).normalize();tourner(n,new T.Quaternion().setFromUnitVectors(d,dir.clone().normalize()))};
  const repere=(droite,haut)=>{const y=haut.clone().normalize(),z=droite.clone().cross(y).normalize(),x=y.clone().cross(z);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
  // deux os vers une cible : le coude (ou le genou) va du côté montré par la silhouette
  function membre(a,b,c,cible,cote){const A=ou(a),B=ou(b),C=ou(c),l1=A.distanceTo(B),l2=B.distanceTo(C),u=cible.clone().sub(A),d=Math.min(Math.max(u.length(),Math.abs(l1-l2)+.01),(l1+l2)*.999);u.normalize();
    const p=cote.clone().sub(A);p.addScaledVector(u,-p.dot(u)).normalize();const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),C2=A.clone().addScaledVector(u,x).addScaledVector(p,h);
    viser(a,b,C2.clone().sub(A));viser(b,c,A.clone().addScaledVector(u,d).sub(C2))}
  // ---------- le maintien (1er janv. 2027) : par-dessus le mouvement capturé, le dos de chacun, la tête qui vit, des doigts souples, et le bâton vraiment tenu
  // Le bâton est fixé à la main : on place donc la main pour que sa pointe touche le sol, et elle avance avec le pied d'en face, comme quand on marche avec un bâton.
  let Y=null,cil=0,prochain=2,viseY=0,viseT=0,yx=0,yy=0;let tient=0,temps=Math.random()*60;const Y_=()=>Y;const garde=n=>brut.push([n,os[n].quaternion.clone()]),BATON=1.144;
  function soigner(dt,v){const P=H.perso||{},droit=H.posture==='debout'&&!H.passe;temps+=dt;if(!os.head||!os.pelvis)return;if(H.rendu)H.rendu.maj();
    // un clignement toutes les deux à six secondes ; le regard se pose ailleurs d'un coup, puis s'y tient
    if(Y_()){prochain-=dt;if(prochain<=0){cil=1;prochain=2.2+3.6*((temps*.618)%1)}if(cil>0)cil=Math.max(0,cil-dt/.17);viseT-=dt;if(viseT<=0){viseT=.9+2.6*((temps*.377)%1);const a=(temps*7.13)%6.283,f=v<.2?1:.35;viseY=Math.sin(a)*.26*f;yy=Math.cos(a*1.7)*.07*f}const k=1-Math.exp(-dt*22);yx+=(viseY-yx)*k;const U=Y_();U.kwYeux.value.set(yx,yy);U.kwCil.value=.62*Math.sin(cil*Math.PI)}
    porte.updateWorldMatrix(true,true);const Qp=porte.getWorldQuaternion(new T.Quaternion()),u=porte.getWorldScale(v3).x,X=new T.Vector3(1,0,0).applyQuaternion(Qp),Y=new T.Vector3(0,1,0).applyQuaternion(Qp),Z=new T.Vector3(0,0,1).applyQuaternion(Qp),O=porte.getWorldPosition(new T.Vector3()),ax=(n,a,g)=>{garde(n);tourner(n,new T.Quaternion().setFromAxisAngle(a,g))};
    if(droit&&P.voute){const g=P.voute;ax('spine_01',X,g*.45);ax('spine_03',X,g*.55);ax('neck_01',X,-g*.25);ax('head',X,-g*.55)}
    if(droit&&v<.2){const a=temps*.37,l=Math.sin(a)*.6+Math.sin(a*2.3+1)*.4;ax('spine_02',X,Math.sin(temps*1.5)*.008);ax('neck_01',Y,l*.10);ax('head',Y,l*.16);if(!P.voute)ax('head',X,Math.sin(a*1.7)*.03)}
    // doigts : à moitié refermés au repos, tout à fait autour de ce qu'ils tiennent
    for(const[b,q]of doigts){const s=b.name.slice(-1),k=P.tient===s?1:droit&&v<2.3?.42:0;if(!k)continue;garde(b.name);b.quaternion.slerp(q,k);if(k===1&&/_0[123]_/.test(b.name)&&!/^thumb/.test(b.name))b.quaternion.slerp(q,.35)}
    const veut=P.tient==='r'&&droit&&v<2.3&&!H.tenir?1:0;tient+=(veut-tient)*Math.min(1,dt*6);if(tient<.01||P.tient!=='r')return;
    const loc=p=>{const d=p.clone().sub(O);return[d.dot(X)/u,d.dot(Y)/u,d.dot(Z)/u]},mo=(x,y,z)=>O.clone().addScaledVector(X,x*u).addScaledVector(Y,y*u).addScaledVector(Z,z*u);
    const pl=loc(ou('foot_l')),pz=pl[2],leve=Math.max(0,pl[1]-H.cheville-.02),tx=-.40,tz=.24+pz*.9,ty=H.semelle+leve*.5,px=-.345,pz2=.30+pz*.38,py=ty+Math.sqrt(Math.max(.2,BATON*BATON-(px-tx)**2-(pz2-tz)**2));
    const av=['upperarm_r','lowerarm_r','hand_r'].map(n=>{garde(n);return[n,os[n].quaternion.clone()]}),prise=mo(px,py,pz2),axe=prise.clone().sub(mo(tx,ty,tz)).normalize(),long=Z.clone().multiplyScalar(.93).addScaledVector(X,.30).addScaledVector(Y,-.12);long.addScaledVector(axe,-long.dot(axe)).normalize();
    const creux=new T.Vector3().crossVectors(long,axe).multiplyScalar(SENS),L=ou('middle_01_r').distanceTo(ou('hand_r')),main=prise.clone().addScaledVector(long,-L*.93).addScaledVector(creux,-.0305*u),ep=ou('upperarm_r');
    membre('upperarm_r','lowerarm_r','hand_r',main,ep.clone().addScaledVector(X,-.25*u).addScaledVector(Y,-.35*u).addScaledVector(Z,-.35*u));
    const m=ou('hand_r'),l=ou('middle_01_r').sub(m).normalize(),t_=ou('index_01_r').sub(ou('pinky_01_r'));t_.addScaledVector(l,-t_.dot(l)).normalize();
    tourner('hand_r',repere(long,axe).multiply(repere(l,t_).invert()));
    if(tient<.99)for(const[n,q]of av){const but=os[n].quaternion.clone();os[n].quaternion.copy(q).slerp(but,tient);frais(os[n])}}
  const SENS=-1; // pour une main droite, le creux de la paume est du côté opposé à (main vers doigts) × (petit doigt vers index)
  const remettre=()=>{for(const[b,p,q]of base){b.position.copy(p);b.quaternion.copy(q);b.scale.setScalar(1)}for(const[b,q]of doigts)b.quaternion.copy(q)};
  H.voiture=false;
  H.descendue=()=>{if(!H.voiture)return;H.voiture=false;charge(true);assise.removeFromParent();porte.scale.setScalar(.001*H.t);porte.position.set(0,H.y0,0);porte.rotation.set(0,0,0);HM.mesh.add(porte);
    for(const[b,p,q]of base){b.position.copy(p);b.quaternion.copy(q);b.scale.setScalar(1)}mix.stopAllAction();cour=null;pente=0;H.posture='debout';H.passe=null;jouer('Repos',0)};
  HM.miroir=(Tp,e,p,kx,kz)=>{if(!H.ok)return false;if(p.etat==='debout'||p.etat==='va'||p.etat==='fuit')return true; // à pied, elle a ses propres mouvements
    M4.fromArray(e);const J=Tp.map(t=>new T.Vector3(t[0],t[1],t[2]).applyMatrix4(M4)),h=J[0].clone();J.forEach(v=>v.sub(h));
    if(!H.voiture){H.voiture=true;charge(false);mix.stopAllAction();cour=null;HM.mesh.parent.add(assise)}
    porte.removeFromParent();porte.position.set(0,0,0);porte.rotation.set(0,0,0);porte.scale.setScalar(H.t);remettre();porte.updateMatrixWorld(true);
    // le bassin, puis le buste en trois vertèbres
    const de=repere(ou('thigh_l').sub(ou('thigh_r')),ou('neck_01').sub(ou('pelvis'))),a=repere(v1.copy(J[10]).sub(J[13]),v2.copy(J[1]).sub(J[0]));tourner('pelvis',a.multiply(de.invert()));
    const milieu=ou('thigh_l').add(ou('thigh_r')).multiplyScalar(.5),vers=J[10].clone().add(J[13]).multiplyScalar(.5).sub(milieu),bp=os.pelvis,pm=ou('pelvis').add(vers);bp.position.copy(bp.parent.worldToLocal(pm));frais(bp);
    ['spine_01','spine_02','spine_03'].forEach((n,i)=>{const de=repere(ou('upperarm_l').sub(ou('upperarm_r')),ou('neck_01').sub(ou('spine_01'))),a=repere(v1.copy(J[4]).sub(J[7]),v2.copy(J[3]).sub(J[1]));
      tourner(n,new T.Quaternion().slerp(a.multiply(de.invert()),1/(3-i)))});
    for(const[s,k]of[['l',0],['r',1]]){membre('upperarm_'+s,'lowerarm_'+s,'hand_'+s,J[6+k*3],J[5+k*3]);viser('hand_'+s,'middle_01_'+s,v3.copy(J[6+k*3]).sub(J[5+k*3]));
      membre('thigh_'+s,'calf_'+s,'foot_'+s,J[12+k*3],J[11+k*3]);const plat=ou('ball_'+s).sub(ou('foot_'+s)),lacet=p.pose[31+k]||0,av=v3.set(Math.sin(lacet),0,Math.cos(lacet)).transformDirection(M4);
      av.multiplyScalar(Math.hypot(plat.x,plat.z));av.y+=plat.y+(p.pose[29+k]||0)*.05;viser('foot_'+s,'ball_'+s,av)}
    if(p.sansTete)os.head.scale.setScalar(.001);
    porte.scale.setScalar(H.t);assise.add(porte);assise.position.set(kx(h.x),h.y*.001,kz(h.z));assise.visible=p.visible!==false;return true};
  const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
  // le modèle voyage dans un PNG sans perte, comme les autres fichiers binaires du jeu (l'artefact ne sert pas les .glb)
  const lire=async f=>(await donnees('heroine/'+f+'.png')).slice().buffer;
  const charge=v=>porte.traverse(o=>{if(o.isMesh&&CHARGE.test(o.material.name))o.visible=v});
  let demande=0,anciens=false;
  function installer(g){const sc=g.scene;
    if(mix){mix.stopAllAction();for(const c of[...porte.children]){porte.remove(c);c.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const k of['map','normalMap'])o.material[k]&&o.material[k].dispose();o.material.dispose()}})}
      A={};cour=null;for(const n in os)delete os[n];base.length=0;doigts.length=0;H.passe=null;H.posture='debout';pente=0}
    sc.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.castShadow=!(/cheveux_\w*[12]$/.test(o.name)&&new URLSearchParams(location.search).get('ombres')!=='0');const m=o.material; // les trois couches de cheveux se recouvrent : une seule porte l'ombre

      if(/eyebrow|eyelash/.test(m.name)){Object.assign(m,{transparent:true,alphaTest:.01,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,roughness:1,clearcoat:0,specularIntensity:0});if(/eyelash/.test(m.name))m.color.multiplyScalar(.1);o.castShadow=false} // poil à poil : la découpe nette en faisait un trait de feutre
      else if(m.transparent&&!/high-poly/.test(m.name)){m.transparent=false;m.alphaTest=.35;m.depthWrite=true;m.side=T.DoubleSide}
      if(/^cheveux_/.test(m.name))cheveux(T,m)});
    mix=new T.AnimationMixer(sc);for(const c of g.animations){const n=c.name.replace(/\.\d+$/,''),a=mix.clipAction(c);if(n in UNE){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}A[n]=a}
    if(!anciens){anciens=true;for(const o of HM.mesh.children)if(!(o.isMesh&&o.geometry.type==='CircleGeometry'))o.visible=false} // l'ancienne silhouette s'efface, l'ombre ronde reste
    // la pose de départ (debout) et des doigts refermés, pour tenir le volant
    sc.traverse(o=>{if(o.isBone)os[o.name]=o});if(new URLSearchParams(location.search).get('posture')!=='0')redresser(T,mix,sc,os,A,UNE);
    porte.add(sc);const prise=A.Course;prise.play();mix.setTime(0);for(const n in os)if(/^(index|middle|ring|pinky|thumb)/.test(n))doigts.push([os[n],os[n].quaternion.clone()]);
    mix.stopAllAction();const r=A.Repos;r.play();mix.setTime(0);for(const n in os)base.push([os[n],os[n].position.clone(),os[n].quaternion.clone()]);mix.stopAllAction();mix.setTime(0);
    // la taille de chacun, et la semelle posée au sol : mesurée dans la pose debout, les cinq modèles n'ont pas la même
    H.t=(H.perso&&H.perso.taille)||1;{for(const[b,p,q]of base){b.position.copy(p);b.quaternion.copy(q)}const op=sc.parent;op&&op.remove(sc);sc.updateMatrixWorld(true);let y=9;const p=new T.Vector3();sc.traverse(m=>{if(!m.isSkinnedMesh||!/body|chaussure_semelle|savate|semelle/.test(m.material.name))return;const g=m.geometry.attributes.position;m.skeleton.update();for(let i=0;i<g.count;i+=2){m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld);if(p.y<y)y=p.y}});
      H.semelle=y<1?y:0;H.cheville=os.foot_l.getWorldPosition(p).y;H.y0=-.000052-H.semelle*H.t*.001;op&&op.add(sc)}
    if(!H.voiture){porte.scale.setScalar(.001*H.t);porte.position.y=H.y0}if(porte.parent!==HM.mesh&&!H.voiture)HM.mesh.add(porte);H.ok=true;HM.heroine=true;if(H.rendu)H.rendu.retirer();H.rendu=null;Y=null;sc.updateMatrixWorld(true);try{Y=visage(T,sc,os)}catch(e){console.warn('visage',e)}
    {const K=globalThis.KwFX_VIVANT,u=porte.getWorldScale(new T.Vector3()).x;if(K&&!globalThis.__leger)H.rendu=K.poser({THREE:T,racine:sc,os,qui:H.perso&&H.perso.id,dossier:'heroine/',taille:1.7*u,unite:u,force:.72,genre:n=>/^cheveux_|^jean_bleu/.test(n)?'rien':K.genre(n)});if(H.rendu)H.rendu.jour=.3} // chair, tissu, œil mouillé, ombre de contact ; ?vivant=0 coupe
    H.actions=A;H.porte=porte;jouer('Repos',0)}
  // on ne change pas de personnage au volant : le choix attend d'être redescendu
  H.changer=id=>{const P=PERSOS.find(p=>p.id===id)||PERSOS[0];const moi=++demande;H.perso=P;
    return lire(P.fichier).then(b=>L.parseAsync(b,'heroine/')).then(async g=>{while(H.voiture)await new Promise(r=>setTimeout(r,300));if(moi===demande)installer(g)}).catch(e=>console.warn('personnage '+P.id,e))};
  H.charge=H.changer(choix);
  return H;
}

// ================ la posture (réunie ici : le paquet de l'artefact compte ses fichiers) ================
// Posture des personnages jouables (31 déc. 2026, demande de KWélafé : la tête penchait sans arrêt).
// La capture de repos penchait la tête de côté (jusqu'à 50°) et se déhanchait ; la marche poussait le cou en avant.
// On refait, à l'installation du modèle : une station droite, puis sur chaque mouvement debout ou accroupi une tête d'aplomb et un cou redressé.
// sc est encore détaché : on compte en mètres, dans le repère du modèle.
const DROITS=['Repos','Marche','Course','MarcheArriere','AccroupiRepos','AccroupiMarche','Saut','Accroupir','Relever'];
function redresser(T,mix,sc,os,A,UNE){
  if(!os.head||!os.neck_01||!os.pelvis)return;
  const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),Y=new T.Vector3(0,1,0),maj=()=>sc.updateMatrixWorld(true),ou=n=>os[n].getWorldPosition(V()),monde=n=>os[n].getWorldQuaternion(Q());
  const tourner=(n,dq)=>{const b=os[n],q=monde(n),p=b.parent.getWorldQuaternion(Q());b.quaternion.copy(p.invert().multiply(dq.clone().multiply(q)));b.updateWorldMatrix(false,true)};
  const poser=(n,q)=>{const b=os[n];b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateWorldMatrix(false,true)};
  const axes=(n,x,y,z)=>tourner(n,Q().setFromEuler(new T.Euler(x,y,z,'YXZ')));
  const viser=(n,fils,dir)=>tourner(n,Q().setFromUnitVectors(ou(fils).sub(ou(n)).normalize(),dir.clone().normalize()));
  function membre(a,b,c,cible,cote){const pa=ou(a),l1=pa.distanceTo(ou(b)),l2=ou(b).distanceTo(ou(c)),u=cible.clone().sub(pa),d=Math.min(Math.max(u.length(),Math.abs(l1-l2)+.001),(l1+l2)*.997);u.normalize();
    const p=cote.clone().sub(pa);p.addScaledVector(u,-p.dot(u)).normalize();const x=(l1*l1-l2*l2+d*d)/(2*d),m=pa.clone().addScaledVector(u,x).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-x*x)));
    viser(a,b,m.clone().sub(pa));viser(b,c,pa.clone().addScaledVector(u,d).sub(ou(b)))}
  // l'angle du cou par rapport au buste (positif : le cou part en avant)
  const penche=(de,a)=>{const v=ou(a).sub(ou(de));return Math.atan2(v.z,v.y)},cou=()=>penche('neck_01','head')-penche('pelvis','neck_01');
  mix.stopAllAction();maj();
  const tete0=monde('head'),cou0=cou(),os_=Object.values(os);
  // ---------- la station : le corps moyen de la marche, bassin d'aplomb, deux pieds à plat, genoux presque tendus, les bras le long du corps
  if(A.Marche&&A.Repos){const a=A.Marche,d=a.getClip().duration,N=36,som=new Map(os_.map(b=>[b,new T.Vector4()])),pb=V(),g=new T.Vector4(),rc=A.Repos,dr=rc.getClip().duration;
    a.reset().setEffectiveWeight(1).play();for(let i=0;i<N;i++){mix.setTime(d*i/N);for(const[b,v]of som){g.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);if(v.dot(g)<0)g.negate();v.add(g)}pb.addScaledVector(os.pelvis.position,1/N)}
    mix.stopAllAction();rc.reset().setEffectiveWeight(1).play();mix.setTime(0);maj();
    const plat={};for(const c of['l','r']){const f=ou('foot_'+c),b=ou('ball_'+c);plat[c]={q:monde('foot_'+c),y:f.y,a:Math.atan2(b.x-f.x,b.z-f.z),bout:os['ball_'+c].quaternion.clone()}}
    const main=/^(index|middle|ring|pinky|thumb)/,doigts=os_.filter(b=>main.test(b.name)).map(b=>[b,b.quaternion.clone()]);
    mix.stopAllAction();for(const[b,v]of som){v.normalize();b.quaternion.set(v.x,v.y,v.z,v.w)}for(const[b,q]of doigts)b.quaternion.copy(q);for(const c of['l','r'])os['ball_'+c].quaternion.copy(plat[c].bout);os.pelvis.position.copy(pb);maj();
    const ecart=(g_,d_)=>{const x=ou(g_).sub(ou(d_));return[Math.atan2(-x.z,x.x),Math.atan2(x.y,Math.hypot(x.x,x.z))]};
    for(let i=0;i<3;i++){let e=ecart('thigh_l','thigh_r');axes('pelvis',0,-e[0],-e[1]);const n=ou('neck_01').sub(ou('pelvis'));axes('spine_01',.03-Math.atan2(n.z,n.y),0,Math.atan2(n.x,n.y));e=ecart('upperarm_l','upperarm_r');axes('spine_03',0,-e[0],-e[1])}
    const k=(ou('head').y-Math.min(ou('foot_l').y,ou('foot_r').y))/1.55,h=ou('thigh_l').add(ou('thigh_r')).multiplyScalar(.5),L1=ou('thigh_l').distanceTo(ou('calf_l')),L2=ou('calf_l').distanceTo(ou('foot_l'));
    const D=Math.sqrt(L1*L1+L2*L2+2*L1*L2*Math.cos(6*Math.PI/180)),yb=Math.min(plat.l.y,plat.r.y),p=ou('pelvis'),ec=.17*k,zc=h.z-.025*k,dx=ec/2-Math.abs(ou('thigh_l').x-h.x);
    os.pelvis.position.copy(os.pelvis.parent.worldToLocal(V().set(p.x-h.x,p.y+yb+Math.sqrt(D*D-dx*dx)-h.y,p.z)));os.pelvis.updateWorldMatrix(false,true);
    for(const c of['l','r']){const s=c==='l'?1:-1,g_=ou('thigh_'+c);membre('thigh_'+c,'calf_'+c,'foot_'+c,V().set(s*ec/2,plat[c].y,zc),V().set(g_.x+s*.06,g_.y-.4,g_.z+.6));poser('foot_'+c,Q().setFromAxisAngle(Y,s*.12-plat[c].a).multiply(plat[c].q))}
    for(const c of['l','r']){const s=c==='l'?1:-1,x=ou('hand_'+c).sub(ou('upperarm_'+c)),l=Math.hypot(x.x,x.y);axes('upperarm_'+c,0,0,s*(Math.asin(Math.max(-1,Math.min(1,.085*k/l)))-Math.atan2(s*x.x,-x.y)))}
    // il ne reste de la capture qu'un frémissement dans le haut du corps
    const base=os_.map(b=>b.quaternion.clone()),pos0=os.pelvis.position.toArray(),haut=/^(spine|clavicle|upperarm|lowerarm|hand)/,n=Math.max(12,Math.round(dr*12)),temps=[],pris=os_.map(()=>[]);
    rc.reset().play();for(let i=0;i<=n;i++){mix.setTime(dr*i/n*.99999);temps.push(dr*i/n);os_.forEach((b,j)=>{if(haut.test(b.name))pris[j].push(b.quaternion.clone())})}mix.stopAllAction();
    const pistes=os_.map((b,j)=>{const nom=b.name+'.quaternion';if(!pris[j].length){const x=base[j].toArray();return new T.QuaternionKeyframeTrack(nom,[0,dr],[...x,...x])}
      const m=new T.Vector4();for(const x of pris[j]){g.set(x.x,x.y,x.z,x.w);if(m.dot(g)<0)g.negate();m.add(g)}m.normalize();const mi=Q().set(m.x,m.y,m.z,m.w).invert(),v=[];for(const x of pris[j])v.push(...base[j].clone().multiply(Q().slerp(mi.clone().multiply(x),.08)).toArray());v.splice(-4,4,...v.slice(0,4));return new T.QuaternionKeyframeTrack(nom,temps,v)});
    pistes.push(new T.VectorKeyframeTrack('pelvis.position',[0,dr],[...pos0,...pos0]));A.Repos=mix.clipAction(new T.AnimationClip('Debout',dr,pistes))}
  // ---------- la tête d'aplomb, le cou redressé
  for(const nom of DROITS){const a=A[nom];if(!a)continue;const c=a.getClip(),d=c.duration,n=Math.max(2,Math.round(d*30)),temps=[],qc=[],qh=[],bas=/^Accroup|^Relever/.test(nom);
    mix.stopAllAction();a.reset().setEffectiveWeight(1).play();
    for(let i=0;i<=n;i++){const t=d*i/n;mix.setTime(Math.min(t,d*.99999));maj();
      const trop=cou()-cou0-.05;if(trop>0)axes('neck_01',-trop,0,0);
      const dq=monde('head').multiply(tete0.clone().invert()),av=V().set(0,0,1).applyQuaternion(dq),lacet=Math.atan2(av.x,av.z)*.35,pique=Math.max(.06,Math.min(bas?.24:.13,Math.asin(Math.max(-1,Math.min(1,-av.y)))));
      poser('head',Q().setFromEuler(new T.Euler(pique,lacet,0,'YXZ')).multiply(tete0));
      temps.push(t);for(const[l,o]of[[qc,os.neck_01],[qh,os.head]]){const q=o.quaternion.clone();if(l.length){const p=l.length-4;if(l[p]*q.x+l[p+1]*q.y+l[p+2]*q.z+l[p+3]*q.w<0)q.set(-q.x,-q.y,-q.z,-q.w)}l.push(q.x,q.y,q.z,q.w)}}
    mix.stopAllAction();mix.uncacheAction(c);
    const c2=c.clone();c2.name=c.name+' droit';c2.tracks=c.tracks.filter(t=>t.name!=='neck_01.quaternion'&&t.name!=='head.quaternion').concat(new T.QuaternionKeyframeTrack('neck_01.quaternion',temps,qc),new T.QuaternionKeyframeTrack('head.quaternion',temps,qh));
    const b=mix.clipAction(c2);if(nom in UNE){b.setLoop(T.LoopOnce,1);b.clampWhenFinished=true}A[nom]=b}
  mix.stopAllAction();
}

// ================ escalader un muret ================
// Escalader un muret (31 déc. 2026, demande de KWélafé). Aucun mouvement capturé n'existe pour cela : le corps part de la pose accroupie,
// les mains vont chercher le dessus du mur, le bassin monte par-dessus et la personne se reçoit de l'autre côté. Distances en kilomètres, comme la scène.
const lisseMur=(a,b,u)=>{const t=Math.max(0,Math.min(1,(u-a)/(b-a)));return t*t*(3-2*t)};
const DUREE=1.5;
/** M : le mur (clotures.muretDevant) ; rend le trajet, ou null si l'autre côté n'est pas libre */
function preparerMur(M,E,{sol,libre,autre}){
  const A={x:M.x-M.nx*(M.e/2+.00042),z:M.z-M.nz*(M.e/2+.00042)},B={x:M.x+M.nx*(M.e/2+.00058),z:M.z+M.nz*(M.e/2+.00058)};
  if(!libre(B.x,B.z,B.x,B.z)||autre(M.x+M.nx*(M.e/2+.00005),M.z+M.nz*(M.e/2+.00005),Math.atan2(M.nx,M.nz),.0006))return null;
  const haut=sol(M.x,M.z)+M.h*.001;if(haut-sol(B.x,B.z)>.0022||haut-sol(A.x,A.z)>.0019)return null; // ni à-pic derrière, ni mur trop haut vu d'ici
  return{M,A,B,D:{x:E.x,z:E.z},haut,cap:Math.atan2(M.nx,M.nz),t:0}}
/** où en est la personne : place au sol, hauteur gagnée sous les pieds, force des mains sur le mur */
function pasMur(P,dt,sol){P.t=Math.min(DUREE,P.t+dt);const u=P.t/DUREE,{A,B,D}=P;
  const a=lisseMur(0,.18,u),f=lisseMur(.24,.82,u),x=(D.x+(A.x-D.x)*a)*(1-f)+B.x*f,z=(D.z+(A.z-D.z)*a)*(1-f)+B.z*f,s=sol(x,z);
  const monte=lisseMur(.14,.42,u)*(1-lisseMur(.64,.88,u));
  return{x,z,u,sol:s,leve:Math.max(0,P.haut+.00006-s)*monte,mains:lisseMur(.04,.18,u)*(1-lisseMur(.6,.76,u)),groupe:lisseMur(.16,.38,u)*(1-lisseMur(.66,.86,u)),fini:P.t>=DUREE}}
