// Test du module KwFX_FLORE_MONDE (forêt des étages) : node outils/tester-flore-monde.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public','jeux-3d','commun');
const g={console}; g.window=g; vm.createContext(g);
for(const f of ['kwelafe-fx-flore3d.js','kwelafe-fx-flore3d-etages.js','kwelafe-fx-iakwfx-savoirs.js','kwelafe-fx-flore-biblio.js','kwelafe-fx-flore-monde.js']) vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),g,{filename:f});
let ok=0,ko=0;const t=(n,c)=>{if(c){ok++}else{ko++;console.log('ÉCHEC',n)}};
const M=g.KwFX_FLORE_MONDE,B=g.KwFX_FLORE_BIBLIO,F3=g.KwFX_FLORE3D.especes().map(e=>e.id);
t('module chargé',M&&M.version==='1.0');
t('11 espèces ajoutées à flore3d',g.KwFX_FLORE3D_ETAGES.ids.length===11&&g.KwFX_FLORE3D_ETAGES.ids.every(i=>F3.includes(i)));
t('meta : toutes les fiches existent et sont d\'avant la colonisation',Object.keys(M.meta).every(i=>B.fiche(i)&&B.fiche(i).avantColonisation));
t('meta : champs complets',Object.values(M.meta).every(m=>m.forme&&m.jeu&&m.h[0]<m.h[1]&&/^#/.test(m.couleur)));
t('jeu : trois types d\'interaction conservés',['palmiste','latanier','tamarin'].every(j=>Object.values(M.meta).some(m=>m.jeu===j)));
// chaque étage de l'île a des arbres, jamais d'introduite, toujours avec une silhouette
for(const lee of [false,true]) for(const alt of [5,60,200,450,800,1200,1600,2000,2500,3000]){
  const seen=new Set();for(let i=0;i<200;i++){const id=M.choisir(alt,lee,i/200);if(id)seen.add(id);}
  t(`étage ${alt} m ${lee?'sous le vent':'au vent'} : espèces`,seen.size>0&&[...seen].every(id=>M.meta[id]&&B.fiche(id).avantColonisation));
  t(`étage ${alt} m ${lee?'sous le vent':'au vent'} : densité et sol`,M.densiteArbres(alt,lee)>0&&M.sousBois(alt,lee).length>0);}
t('au-dessus de 3100 m rien',M.densiteArbres(3200,false)===0&&M.sousBois(3200,false).length===0&&M.choisir(3200,false,.5)===null);
t('forêts humides plus denses que le littoral',M.densiteArbres(500,false)>M.densiteArbres(20,false));
t('lataniers dominent à 300 m sous le vent',(()=>{let n=0;for(let i=0;i<400;i++)if(M.choisir(300,true,i/400)==='latanier-rouge')n++;return n>60})());
t('tamarins des Hauts à 1600 m sous le vent',(()=>{let n=0;for(let i=0;i<400;i++)if(M.choisir(1600,true,i/400)==='tamarin-des-hauts')n++;return n>80})());
t('branles et ambavilles dans la lande à 2500 m',(()=>{const s=new Set();for(let i=0;i<300;i++)s.add(M.choisir(2500,false,i/300));return s.has('branle-vert')&&s.has('ambaville-blanc')})());
t('benjoin dans la forêt semi-sèche',(()=>{let n=0;for(let i=0;i<400;i++)if(M.choisir(300,true,i/400)==='benjoin')n++;return n>20})());
t('grand natte au vent à 200 m',(()=>{let n=0;for(let i=0;i<400;i++)if(M.choisir(200,false,i/400)==='grand-natte')n++;return n>40})());
t('choisir déterministe',M.choisir(700,false,.37)===M.choisir(700,false,.37));
t('hauteur dans la fourchette',M.hauteur('grand-natte',0)===15&&M.hauteur('grand-natte',1)===22);
t('épiphytes sur les arbres humides seulement',M.epiphytes('grand-natte').length===3&&M.epiphytes('latanier-rouge').length===0);
t('sous-bois : fougères en forêt humide, herbe sous le vent sec',M.sousBois(500,false).some(x=>x.k==='fougeresol')&&M.sousBois(300,true).some(x=>x.k==='herbe'&&x.par>=20));
t('côté du vent : Saint-Paul abrité, Saint-Benoît au vent',M.sousLeVent(55.27)&&!M.sousLeVent(55.71));
const sp=M.lonLat(0,0);t('lonLat : coin nord-ouest de la carte près de 55,0 E et 20,6 S',Math.abs(sp.lon-55.04)<.1&&sp.lat<-20.5&&sp.lat>-21.0);
const ne=M.lonLat(1280,1024);t('lonLat : coin sud-est',ne.lon>55.5&&ne.lat<-21.2);
t('registre iakwfx : flore-monde',g.KwFX_SAVOIRS.liste().some(x=>x.sujet==='flore-monde'));
console.log(ko?`${ko} échec(s), ${ok} réussis`:`${ok} tests réussis`);process.exit(ko?1:0);
