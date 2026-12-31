// L'héroïne jouable (24 déc. 2026) : remplace la silhouette de lib/humain.js par le modèle Blender animé.
// lib/humain.js décide toujours où l'on va ; ici on choisit seulement le mouvement montré. Si le modèle ne charge pas, rien ne change.
// Unité du monde : 1 u = 1 km, le modèle est en mètres.
import { donnees } from './lib/octets.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
// Cinq personnages jouables (25 déc. 2026) : même squelette, mêmes mouvements, un modèle chacun.
export const PERSOS=[{id:'heroine',nom:'L’héroïne',fichier:'modele'},{id:'porteur',nom:'Le porteur de Mafate',fichier:'porteur'},{id:'marchande',nom:'La marchande',fichier:'marchande'},
  {id:'gramoun',nom:'Le gramoun',fichier:'gramoun'},{id:'jeune',nom:'La jeune d’aujourd’hui',fichier:'jeune'}];
const CHARGE=/^(vacoa|tresse|panier|bois|letchi\d|feuille)(\.\d+)?$/; // bertel, panier, bâton : posés avant de s'asseoir
export function creerHeroine({T,HM,sol,vu,libre,info,choix}){
  const H={ok:false,posture:'debout',passe:null,haut:1};
  const porte=new T.Group();porte.scale.setScalar(.001);porte.position.y=-.000064; // humain.js soulève son groupe de la semelle de l'ancienne silhouette
  let mix=null,A={},cour=null,pente=0;
  // vitesses de la marche capturée, en m/s : la cadence des pieds suit la vitesse réelle
  const PAS={Marche:1,Course:3.8,MarcheArriere:.9,AccroupiMarche:.9,Ramper:.55};
  const UNE={Saut:1.15,Accroupir:1,Relever:1,SeCoucher:2.2,SeRedresser:2};
  function jouer(n,fondu=.18){const a=A[n];if(!a||a===cour)return a;a.reset().setEffectiveWeight(1).play();if(cour)cour.crossFadeTo(a,fondu,false);cour=a;return a}
  function passer(n,apres){const a=jouer(n,.15);if(!a)return;a.timeScale=UNE[n];H.passe={n,apres,t:0,duree:a.getClip().duration/UNE[n]}}
  const place=(cap,x,z)=>{for(const d of[-.00095,-.0005,.0005,.00095])if(!libre(x+Math.sin(cap)*d,z+Math.cos(cap)*d,x,z))return false;return true};
  H.sauter=()=>{if(!H.ok||H.passe)return;if(H.posture!=='debout'){H.lever();return}passer('Saut',null)};
  H.accroupir=()=>{if(!H.ok||H.passe)return;if(H.posture==='accroupie')H.lever();else if(H.posture==='couchee')H.lever();else passer('Accroupir','accroupie')};
  H.coucher=E=>{if(!H.ok||H.passe)return;if(H.posture==='couchee'){H.lever();return}if(!place(HM.cap,E.x,E.z)){info('Pas assez de place pour s’allonger ici.');return}H.posture='couchee';passer('SeCoucher','couchee')};
  H.lever=()=>{if(!H.ok||H.passe||H.posture==='debout')return;passer(H.posture==='couchee'?'SeRedresser':'Relever','debout')};
  H.debout=()=>{H.descendue&&H.descendue();H.posture='debout';H.passe=null;if(H.ok)jouer('Repos',.1)};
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
  H.maj=(dt,E,v)=>{if(!H.ok)return;H.descendue();HM.maj();H.poser(dt,E.x,E.z,HM.y);const a=Math.abs(v);
    if(H.passe){const p=H.passe;p.t+=dt;if(p.t>=p.duree-.12){H.passe=null;if(p.apres)H.posture=p.apres}}
    if(!H.passe){const n=H.posture==='couchee'?(a>.08?'Ramper':'Couchee'):H.posture==='accroupie'?(a>.12?'AccroupiMarche':'AccroupiRepos'):a<.2?'Repos':v<0?'MarcheArriere':v<2.3?'Marche':'Course';
      const act=jouer(n,.22);if(act)act.timeScale=PAS[n]?Math.min(1.9,Math.max(n==='Course'?1.1:.5,a/PAS[n])) /* sous 1,1 la course paraît au ralenti */*(v<0&&n!=='MarcheArriere'?-1:1):1}
    mix.update(dt);
    const cible=H.posture==='couchee'?.3:H.posture==='accroupie'?.65:1;H.haut+=(cible-H.haut)*Math.min(1,dt*4);
    // couchée, le corps suit la pente : ni la tête ni les pieds ne passent sous le sol
    let t=0,leve=0;if(H.posture==='couchee'){const s=Math.sin(HM.cap),c=Math.cos(HM.cap),d=.0008,av=vu(E.x+s*d,E.z+c*d,HM.y),ar=vu(E.x-s*d,E.z-c*d,HM.y);t=-Math.atan2(av-ar,2*d);leve=Math.max(0,(av+ar)/2-vu(E.x,E.z,HM.y))}
    pente+=(t-pente)*Math.min(1,dt*6);porte.rotation.x=pente;porte.position.y=-.000052+leve;if(H.tenir)H.tenir({ou,viser})}; // H.tenir : les mains sur une canne à pêche (peche-bord.js)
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
  const remettre=()=>{for(const[b,p,q]of base){b.position.copy(p);b.quaternion.copy(q);b.scale.setScalar(1)}for(const[b,q]of doigts)b.quaternion.copy(q)};
  H.voiture=false;
  H.descendue=()=>{if(!H.voiture)return;H.voiture=false;charge(true);assise.removeFromParent();porte.scale.setScalar(.001);porte.position.set(0,-.000052,0);porte.rotation.set(0,0,0);HM.mesh.add(porte);
    for(const[b,p,q]of base){b.position.copy(p);b.quaternion.copy(q);b.scale.setScalar(1)}mix.stopAllAction();cour=null;pente=0;H.posture='debout';H.passe=null;jouer('Repos',0)};
  HM.miroir=(Tp,e,p,kx,kz)=>{if(!H.ok)return false;if(p.etat==='debout'||p.etat==='va'||p.etat==='fuit')return true; // à pied, elle a ses propres mouvements
    M4.fromArray(e);const J=Tp.map(t=>new T.Vector3(t[0],t[1],t[2]).applyMatrix4(M4)),h=J[0].clone();J.forEach(v=>v.sub(h));
    if(!H.voiture){H.voiture=true;charge(false);mix.stopAllAction();cour=null;HM.mesh.parent.add(assise)}
    porte.removeFromParent();porte.position.set(0,0,0);porte.rotation.set(0,0,0);porte.scale.setScalar(1);remettre();porte.updateMatrixWorld(true);
    // le bassin, puis le buste en trois vertèbres
    const de=repere(ou('thigh_l').sub(ou('thigh_r')),ou('neck_01').sub(ou('pelvis'))),a=repere(v1.copy(J[10]).sub(J[13]),v2.copy(J[1]).sub(J[0]));tourner('pelvis',a.multiply(de.invert()));
    const milieu=ou('thigh_l').add(ou('thigh_r')).multiplyScalar(.5),vers=J[10].clone().add(J[13]).multiplyScalar(.5).sub(milieu),bp=os.pelvis,pm=ou('pelvis').add(vers);bp.position.copy(bp.parent.worldToLocal(pm));frais(bp);
    ['spine_01','spine_02','spine_03'].forEach((n,i)=>{const de=repere(ou('upperarm_l').sub(ou('upperarm_r')),ou('neck_01').sub(ou('spine_01'))),a=repere(v1.copy(J[4]).sub(J[7]),v2.copy(J[3]).sub(J[1]));
      tourner(n,new T.Quaternion().slerp(a.multiply(de.invert()),1/(3-i)))});
    for(const[s,k]of[['l',0],['r',1]]){membre('upperarm_'+s,'lowerarm_'+s,'hand_'+s,J[6+k*3],J[5+k*3]);viser('hand_'+s,'middle_01_'+s,v3.copy(J[6+k*3]).sub(J[5+k*3]));
      membre('thigh_'+s,'calf_'+s,'foot_'+s,J[12+k*3],J[11+k*3]);const plat=ou('ball_'+s).sub(ou('foot_'+s)),lacet=p.pose[31+k]||0,av=v3.set(Math.sin(lacet),0,Math.cos(lacet)).transformDirection(M4);
      av.multiplyScalar(Math.hypot(plat.x,plat.z));av.y+=plat.y+(p.pose[29+k]||0)*.05;viser('foot_'+s,'ball_'+s,av)}
    if(p.sansTete)os.head.scale.setScalar(.001);
    porte.scale.setScalar(1);assise.add(porte);assise.position.set(kx(h.x),h.y*.001,kz(h.z));assise.visible=p.visible!==false;return true};
  const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
  // le modèle voyage dans un PNG sans perte, comme les autres fichiers binaires du jeu (l'artefact ne sert pas les .glb)
  const lire=async f=>(await donnees('heroine/'+f+'.png')).slice().buffer;
  const charge=v=>porte.traverse(o=>{if(o.isMesh&&CHARGE.test(o.material.name))o.visible=v});
  let demande=0,anciens=false;
  function installer(g){const sc=g.scene;
    if(mix){mix.stopAllAction();for(const c of[...porte.children]){porte.remove(c);c.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const k of['map','normalMap'])o.material[k]&&o.material[k].dispose();o.material.dispose()}})}
      A={};cour=null;for(const n in os)delete os[n];base.length=0;doigts.length=0;H.passe=null;H.posture='debout';pente=0}
    sc.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.castShadow=!(/cheveux_\w*[12]$/.test(o.name)&&new URLSearchParams(location.search).get('ombres')!=='0');const m=o.material; // les trois couches de cheveux se recouvrent : une seule porte l'ombre

      if(m.transparent&&!/high-poly/.test(m.name)){m.transparent=false;m.alphaTest=.35;m.depthWrite=true;m.side=T.DoubleSide}});
    mix=new T.AnimationMixer(sc);for(const c of g.animations){const n=c.name.replace(/\.\d+$/,''),a=mix.clipAction(c);if(n in UNE){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}A[n]=a}
    if(!anciens){anciens=true;for(const o of HM.mesh.children)if(!(o.isMesh&&o.geometry.type==='CircleGeometry'))o.visible=false} // l'ancienne silhouette s'efface, l'ombre ronde reste
    porte.add(sc);
    // la pose de départ (debout) et des doigts refermés, pour tenir le volant
    sc.traverse(o=>{if(o.isBone)os[o.name]=o});const prise=A.Course;prise.play();mix.setTime(0);for(const n in os)if(/^(index|middle|ring|pinky|thumb)/.test(n))doigts.push([os[n],os[n].quaternion.clone()]);
    mix.stopAllAction();const r=A.Repos;r.play();mix.setTime(0);for(const n in os)base.push([os[n],os[n].position.clone(),os[n].quaternion.clone()]);mix.stopAllAction();mix.setTime(0);
    if(porte.parent!==HM.mesh&&!H.voiture)HM.mesh.add(porte);H.ok=true;HM.heroine=true;H.actions=A;H.porte=porte;jouer('Repos',0)}
  // on ne change pas de personnage au volant : le choix attend d'être redescendu
  H.changer=id=>{const P=PERSOS.find(p=>p.id===id)||PERSOS[0];const moi=++demande;H.perso=P;
    return lire(P.fichier).then(b=>L.parseAsync(b,'heroine/')).then(async g=>{while(H.voiture)await new Promise(r=>setTimeout(r,300));if(moi===demande)installer(g)}).catch(e=>console.warn('personnage '+P.id,e))};
  H.charge=H.changer(choix);
  return H;
}
