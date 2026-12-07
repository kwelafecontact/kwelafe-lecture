// Test de la bibliothèque de flore KwFX : node outils/tester-flore-biblio.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public','jeux-3d','commun');
const g={console}; g.window=g; vm.createContext(g);
for(const f of ['kwelafe-fx-flore3d.js','kwelafe-fx-flore3d-etages.js','kwelafe-fx-iakwfx-savoirs.js','kwelafe-fx-flore-biblio.js']) vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),g,{filename:f});
let ok=0,ko=0;const t=(n,c)=>{if(c){ok++}else{ko++;console.log('ÉCHEC',n)}};
const B=g.KwFX_FLORE_BIBLIO,R=g.KwFX_SAVOIRS,F3=g.KwFX_FLORE3D.especes().map(e=>e.id);
t('module chargé',B&&B.version==='1.1');
t('plus de 30 fiches',B.fiches.length>30);
t('ids uniques',new Set(B.fiches.map(f=>f.id)).size===B.fiches.length);
t('chaque fiche a ses champs',B.fiches.filter(f=>f.avantColonisation).every(f=>f.id&&f.nom&&f.statut&&Array.isArray(f.traits)&&f.traits.length&&Array.isArray(f.alt)&&f.alt[0]<=f.alt[1]&&Array.isArray(f.aVerifier)&&f.aVerifier.length&&['source','general'].includes(f.certitude)));
const ids=new Set(B.sources.map(s=>s.id));
t('sources citées existent',B.fiches.every(f=>f.sources.every(s=>ids.has(s))));
t('sources avec lien https',B.sources.every(s=>/^https:/.test(s.url)));
t('les fiches d\'avant colonisation citent une source',B.fiches.filter(f=>f.avantColonisation).every(f=>f.sources.length>0));
t('recettes connues de flore3d',B.fiches.filter(f=>f.recette).every(f=>F3.includes(f.recette)));
t('formations : composition vers des fiches',Object.values(B.formations).every(F=>F.composition.every(c=>B.fiche(c[0]))));
t('formations : sources valides',Object.values(B.formations).every(F=>F.sources.every(s=>ids.has(s))));
t('tamarin des Hauts endémique',B.fiche('tamarin-des-hauts').statut==='endemique'&&B.fiche('tamarin-des-hauts').recette==='tamarin');
t('letchi introduit, exclu avant colonisation',B.fiche('letchi').avantColonisation===false);
for(const a of [5,100,400,800,1300,1800,2500]){const l=B.especesPour({alt:a,sousLeVent:false});t('espèces à '+a+' m',l.length>0&&Math.abs(l.reduce((s,x)=>s+x.poids,0)-1)<1e-6&&l.every(x=>B.fiche(x.id).avantColonisation))}
t('altimontain : branle vert domine à 2500 m',B.especesPour({alt:2500})[0].id==='branle-vert');
t('semi-sèche sous le vent : latanier à 300 m',B.especesPour({alt:300,sousLeVent:true})[0].id==='latanier-rouge');
t('tamarins favorisés sous le vent à 1600 m',B.especesPour({alt:1600,sousLeVent:true}).find(x=>x.id==='tamarin-des-hauts').poids>B.especesPour({alt:1600,sousLeVent:false}).find(x=>x.id==='tamarin-des-hauts').poids);
t('choisir déterministe',B.choisir({alt:500},.3).id===B.choisir({alt:500},.3).id);
t('formationA 1900 m = altimontain ou tamarinaie',['altimontain','tamarinaie','bois-de-couleurs'].includes(B.formationA(1900).id));
const c=B.couverture();t('couverture honnête',c.manquante.length>0&&c.resume.length>20);
t('fidelité 0 sans recette',B.fiches.filter(f=>!f.recette).every(f=>f.fidelite===0));
t('avantDeCreer demande des photos',/photos/.test(B.avantDeCreer('petit-tamarin-des-hauts').cherche));
t('registre iakwfx : flore',R.liste().some(x=>x.sujet==='flore'));
// instancier avec un faux flore3d
const faux={plantes:[],creer(rec){const grp={children:[{geometry:{g:1},material:{m:1}}],parent:{remove(){}}};const p={_groupe:grp,hauteur:5};this.plantes.push(p);return p}};
const inst=B.instancier(faux,{}, ['palmiste-rouge','petit-tamarin-des-hauts'],{variantes:2});
t('instancier : palmiste 2 variantes, petit tamarin vide (pas de recette)',inst['palmiste-rouge'].length===2&&inst['petit-tamarin-des-hauts'].length===0&&faux.plantes.length===0);
console.log(ko?`${ko} échec(s), ${ok} réussis`:`${ok} tests réussis`);process.exit(ko?1:0);
