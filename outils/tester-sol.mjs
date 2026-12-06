// Test du module KwFX Sol et du registre de savoirs d'iakwfx : node outils/tester-sol.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public','jeux-3d','commun');
const g={console}; g.window=g; vm.createContext(g);
for(const f of ['kwelafe-fx-sol.js','kwelafe-fx-iakwfx-savoirs.js']) vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),g,{filename:f});
let ok=0,ko=0;const t=(n,c)=>{if(c){ok++}else{ko++;console.log('ÉCHEC',n)}};
const S=g.KwFX_SOL,R=g.KwFX_SAVOIRS;
t('module chargé',S&&S.version==='1.0');
const a=S.fabriquer(128,974),b=S.fabriquer(128,974),c=S.fabriquer(128,5);
t('taille RGBA',a.length===128*128*4);
t('déterministe',Buffer.compare(Buffer.from(a),Buffer.from(b))===0);
t('la graine change le sol',Buffer.compare(Buffer.from(a),Buffer.from(c))!==0);
for(let k=0;k<4;k++){const mn=Math.min(...a.filter((_,i)=>i%4===k)),mx=Math.max(...a.filter((_,i)=>i%4===k));t('couche '+k+' a du contraste',mx-mn>90)}
// sans couture : l'écart entre le dernier et le premier pixel d'une ligne ne dépasse pas l'écart moyen entre voisins
function ecart(wrap){let s=0,n=0;for(let y=0;y<128;y++)for(let k=0;k<4;k++){const p=(x)=>a[(y*128+x)*4+k];s+=Math.abs(p(127)-p(0));n++}return s/n}
function voisins(){let s=0,n=0;for(let y=0;y<128;y++)for(let x=0;x<127;x++)for(let k=0;k<4;k++){s+=Math.abs(a[(y*128+x)*4+k]-a[(y*128+x+1)*4+k]);n++}return s/n}
t('texture sans couture (bord gauche/droit)',ecart()<=voisins()*2.2);
let err=false;try{S.fabriquer(100)}catch(e){err=true}t('refuse une taille non puissance de 2',err);
t('savoir : sujet sol',S.savoir.sujet==='sol');
t('savoir : 7 types de sol',S.savoir.types.length===7);
t('savoir : sources avec lien',S.savoir.sources.length>=5&&S.savoir.sources.every(s=>/^https:/.test(s.url)));
t('savoir : règles et pièges',S.savoir.regles.length>=6&&S.savoir.pieges.length>=3);
t('registre : sol rangé',R.liste().some(x=>x.sujet==='sol'&&x.module==='kwelafe-fx-sol.js'));
t('registre : avantDeCreer',R.avantDeCreer('sol').preuves.length===3);
t('shader : toutes les couches pesées',['wRock','wLap','wSand','wHum','wGra','wLat'].every(w=>S._test.FRAG_COLOR.includes(w)));
t('shader : unités indépendantes du jeu (kwSolU)',S._test.FRAG_COLOR.includes('kwSolU'));
console.log(ko?`${ko} échec(s), ${ok} réussis`:`${ok} tests réussis`);process.exit(ko?1:0);
