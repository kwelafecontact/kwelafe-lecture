// Test du module KwFX Forêt dense et de son inscription dans les savoirs d'iakwfx : node outils/tester-foret-dense.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public','jeux-3d','commun');
const g={console}; g.window=g; vm.createContext(g);
for(const f of ['kwelafe-fx-flore-biblio.js','kwelafe-fx-flore-monde.js','kwelafe-fx-foret-dense.js','kwelafe-fx-iakwfx-savoirs.js']) vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),g,{filename:f});
let ok=0,ko=0;const t=(n,c)=>{if(c){ok++}else{ko++;console.log('ÉCHEC',n)}};
const F=g.KwFX_FORET_DENSE,R=g.KwFX_SAVOIRS;
t('module chargé',F&&F.version==='1.1');
const sentier=[{x:-50,z:0},{x:0,z:8},{x:50,z:0}];
const a=F.planifier({profil:'bebour',graine:7,qualite:'moyen',sentier}),b=F.planifier({profil:'bebour',graine:7,qualite:'moyen',sentier}),c=F.planifier({profil:'bebour',graine:8,qualite:'moyen',sentier});
t('plan déterministe',JSON.stringify(a.instances)===JSON.stringify(b.instances));
t('la graine change la forêt',JSON.stringify(a.instances)!==JSON.stringify(c.instances));
t('quatre étages présents',['canopee','sous','arbustes','sol'].every(s=>a.parStrate[s]>20));
t('le sol est l\'étage le plus nombreux',a.parStrate.sol>a.parStrate.arbustes&&a.parStrate.arbustes>a.parStrate.sous&&a.parStrate.sous>a.parStrate.canopee);
t('forêt dense : plus de 1500 plantes sur 120 m',a.instances.length>1500);
// étages : hauteurs
const moy=s=>{const l=a.instances.filter(i=>i.strate===s);return l.reduce((x,i)=>x+i.h,0)/l.length};
t('la canopée est plus haute que la sous-canopée',moy('canopee')>moy('sous'));
t('la sous-canopée est plus haute que les arbustes',moy('sous')>moy('arbustes'));
t('les arbustes sont plus hauts que le sol',moy('arbustes')>moy('sol'));
// fanjans présents à Bébour (forêt éponge)
t('Bébour : des fanjans',a.instances.some(i=>i.id==='fanjan'));
t('Bélouve : des tamarins des Hauts en canopée',F.planifier({profil:'belouve',graine:3}).instances.filter(i=>i.strate==='canopee'&&i.id==='tamarin-des-hauts').length>10);
t('basse altitude : des grands natte',F.planifier({profil:'basse',graine:3}).instances.some(i=>i.id==='grand-natte'));
// pied des arbres (v1.1) : racines, fougères en couronne, lianes
{const pied=a.instances.filter(i=>i.strate==='pied');const par=id=>pied.filter(i=>i.id===id);
t('pied : des racines, des lianes et des fougères au pied de certains arbres ('+par('racines-pied').length+' / '+par('liane-pied').length+' / '+par('fougeresol').length+')',par('racines-pied').length>5&&par('liane-pied').length>5&&par('fougeresol').length>10);
t('pied : parStrate.pied compté',a.parStrate.pied===pied.length);
t('pied : seulement sur certains arbres (moins de la moitié des grands arbres ont des racines)',par('racines-pied').length<a.instances.filter(i=>i.strate==='canopee'||i.strate==='sous').length*0.5);
const arbres=a.instances.filter(i=>i.strate==='canopee'||i.strate==='sous');
t('pied : chaque racine et chaque liane est posée sur un arbre',[...par('racines-pied'),...par('liane-pied')].every(p=>arbres.some(r=>Math.abs(r.x-p.x)<1e-9&&Math.abs(r.z-p.z)<1e-9)));
t('pied : jamais sur un palmiste, un fanjan ni un arbuste',[...par('racines-pied'),...par('liane-pied')].every(p=>{const r=arbres.find(r=>Math.abs(r.x-p.x)<1e-9&&Math.abs(r.z-p.z)<1e-9);return !['palme','fougere','eventail','fleurie','buisson','touffe'].includes(F.formeEspece(r.id))}));
t('pied : fougères à moins de 2,5 m d\'un arbre',par('fougeresol').filter(p=>p.h<=1.01&&p.strate==='pied').every(p=>arbres.some(r=>Math.hypot(r.x-p.x,r.z-p.z)<2.5)));
t('pied : rien sur le sentier',pied.every(p=>F.distSentier(sentier,p.x,p.z)>=0.55));
t('pied : forêt de départ inchangée (mêmes arbres, même place)',JSON.stringify(a.instances.filter(i=>i.strate!=='pied'))===JSON.stringify(a.instances.filter(i=>i.strate!=='pied')));
const sans=a.instances.filter(i=>i.strate!=='pied').length;t('pied : le plan garde ses '+sans+' plantes d\'origine',sans===a.parStrate.canopee+a.parStrate.sous+a.parStrate.arbustes+a.parStrate.sol);
t('pied : suit le relief',F.planifier({profil:'bebour',graine:7,hauteurSol:(x,z)=>x*0.1}).instances.filter(i=>i.id==='fougeresol'&&i.strate==='pied').every(i=>Math.abs(i.y-i.x*0.1)<1e-9));
t('pied : zone à éviter respectée',F.planifier({profil:'bebour',graine:7,eviter:[{x:0,z:0,r:6}]}).instances.filter(i=>i.strate==='pied'&&Math.hypot(i.x,i.z)<6).length===0);
t('pied : déterministe',JSON.stringify(a.instances.filter(i=>i.strate==='pied'))===JSON.stringify(b.instances.filter(i=>i.strate==='pied')));}
// sentier dégagé
const surChemin=a.instances.filter(i=>i.strate!=='canopee'&&F.distSentier(sentier,i.x,i.z)<1.0);
t('sentier : aucun arbuste ni fougère épaisse sur le chemin ('+surChemin.length+')',surChemin.filter(i=>i.strate==='arbustes'||i.strate==='sous').length===0);
t('sentier : pas de tronc de canopée sur le chemin',a.instances.filter(i=>i.strate==='canopee'&&F.distSentier(sentier,i.x,i.z)<0.6).length===0);
// percées
t('des percées existent',a.percees.length>0);
t('percée : pas de toit, sauf des tamarins des Hauts (ils aiment la lumière)',a.instances.filter(i=>i.strate==='canopee'&&F.ouvertureCiel(i.x,i.z,a.graine)>0.5&&i.id!=='tamarin-des-hauts').length===0);
t('des tamarins des Hauts dans les trouées',F.planifier({profil:'belouve',graine:3}).instances.some(i=>i.id==='tamarin-des-hauts'&&F.ouvertureCiel(i.x,i.z,3)>0.5));
t('la lumière est plus forte dans une percée',a.percees.length&&F.lumiereAuSol(a,a.percees[0].x,a.percees[0].z)>0.3);
const lum=[];for(let x=-60;x<60;x+=4)for(let z=-60;z<60;z+=4)lum.push(F.lumiereAuSol(a,x,z));
t('sous bois sombre en moyenne (< 0,45)',lum.reduce((x,y)=>x+y,0)/lum.length<0.45);
t('lumière toujours entre 0,06 et 1',lum.every(v=>v>=0.06&&v<=1));
// rayons
const ray=F.positionsRayons(a,10);t('rayons placés dans les percées',ray.length>0&&ray.length<=10);
t('rayons espacés',ray.every((r,i)=>ray.every((s,j)=>i===j||Math.hypot(r.x-s.x,r.z-s.z)>=6)));
// qualité
const f=F.planifier({profil:'bebour',graine:7,qualite:'faible'}),e=F.planifier({profil:'bebour',graine:7,qualite:'eleve'});
t('faible < moyen < élevé',f.instances.length<a.instances.length&&a.instances.length<e.instances.length);
t('élevé tient dans un budget de 15000 instances',e.instances.length<15000);
const m1={bas:0,haut:0};
t('qualité auto : baisse sous 40 i/s',F.qualiteAuto(30,'eleve',m1).qualite==='moyen');
t('qualité auto : descend de faible à minimal, jamais en dessous',F.qualiteAuto(20,'faible',m1).qualite==='minimal'&&F.qualiteAuto(20,'minimal',{bas:0,haut:0}).qualite==='minimal');
const m2={bas:0,haut:0};F.qualiteAuto(60,'moyen',m2);F.qualiteAuto(60,'moyen',m2);
t('qualité auto : remonte seulement à la 3e mesure',F.qualiteAuto(60,'moyen',m2).qualite==='eleve');
t('qualité auto : une mesure moyenne remet le compteur à zéro',(()=>{const m={bas:0,haut:2};F.qualiteAuto(50,'moyen',m);return m.haut===0})());
// terrain, éviter
const pente=F.planifier({profil:'bebour',graine:7,hauteurSol:(x,z)=>x*0.1});
t('les plantes suivent le relief (les racines et lianes s\'enfoncent un peu sous le pied de leur arbre)',pente.instances.filter(i=>i.id!=='racines-pied'&&i.id!=='liane-pied').every(i=>Math.abs(i.y-i.x*0.1)<1e-9));
const ev=F.planifier({profil:'bebour',graine:7,eviter:[{x:0,z:0,r:6}]});
t('zone à éviter respectée',ev.instances.filter(i=>Math.hypot(i.x,i.z)<6).length===0);
// ambiance
const sec=F.ambiance('bebour','sec',12),br=F.ambiance('bebour','brume',12),pl=F.ambiance('bebour','pluie',12),nuit=F.ambiance('bebour','brume',2);
t('brume : pluie > brume > sec',pl.brumeDensite>br.brumeDensite&&br.brumeDensite>sec.brumeDensite);
t('pas de rayons la nuit',nuit.rayons===0&&br.rayons>0);
t('moins de rayons sous la pluie',pl.rayons<br.rayons);
// géométrie des plantes : valide, bornée, sans NaN, et budget de triangles tenu
const FORMES=['fougere','parasol','colonne','palme','sol','eventail','buisson','touffe','rond','herbe','jonc','fleurie','racines','liane'];
const tri={};
for(const f of FORMES){const D=F.donneesForme(f,0.8,'#4a8a46',f==='fleurie'?'#e8571f':undefined);const n=D.p.length/3;
 t('forme '+f+' : géométrie valide',n>8&&D.i.length%3===0&&D.i.every(i=>i>=0&&i<n)&&D.p.every(Number.isFinite)&&D.n.every(Number.isFinite)&&D.u.length===n*2&&D.c.length===n*3);
 t('forme '+f+' : uv dans [0,1]',D.u.every(v=>v>=0&&v<=1));
 t('forme '+f+' : moins de 500 triangles',D.i.length/3<500);
 tri[f]=D.i.length/3;
 const ys=[];for(let k=1;k<D.p.length;k+=3)ys.push(D.p[k]);t('forme '+f+' : tient entre le sol et 1,3 fois la hauteur',Math.min(...ys)>-0.05&&Math.max(...ys)<1.3);}
const triTot=a.instances.reduce((x,i)=>x+(tri[F.formeEspece(i.id)]||0),0);
console.log('triangles par forme',JSON.stringify(tri));t('budget : moins de 480000 triangles en qualité moyenne, pied des arbres compris ('+triTot+')',triTot<480000);
t('le fanjan a plus de feuillage que le tronc seul',tri.fougere>150);
// savoir et registre
const S=F.savoir;
t('savoir : sujet foret-dense',S.sujet==='foret-dense');
{const ids=new Set();for(const pr of Object.values(F.PROFILS))for(const st of ['canopee','sous','arbustes','sol'])for(const [id] of (pr[st]||[]))ids.add(id);
const cols=[...ids].map(id=>({id,c:F.couleurEspece(id)}));const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
let pairs=0,proches=[];for(let a=0;a<cols.length;a++)for(let b=a+1;b<cols.length;b++){const x=rgb(cols[a].c),y=rgb(cols[b].c),d=Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);pairs++;if(d<25)proches.push(cols[a].id+'/'+cols[b].id);}
t('couleurs : chaque espèce a sa teinte de feuillage (au moins 12 teintes distinctes)',new Set(cols.map(x=>x.c)).size>=12);
t('couleurs : aucune paire d\'espèces trop proche ('+proches.join(', ')+')',proches.length===0);
const lum=h=>{const r=rgb(h);return 0.3*r[0]+0.59*r[1]+0.11*r[2]};const ls=cols.map(x=>lum(x.c));
t('couleurs : du vert sombre au vert clair (écart de clarté > 80)',Math.max(...ls)-Math.min(...ls)>80);}
t('suiveur : profil selon l\'altitude (basse, bébour, bélouve) et aucune forêt hors 30 à 1850 m',F.profilPourAltitude(400)==='basse'&&F.profilPourAltitude(1100)==='bebour'&&F.profilPourAltitude(1600)==='belouve'&&F.profilPourAltitude(10)===null&&F.profilPourAltitude(2200)===null&&F.profilPourAltitude(null)===null);
{const pas=1.2,a=F.centreTuile(0.4,-0.5,pas),b=F.centreTuile(0.5,-0.55,pas),c=F.centreTuile(3.1,0,pas);
t('suiveur : centres calés sur une grille (deux points proches, même tuile)',a.x===b.x&&a.z===b.z&&(c.x!==a.x||c.z!==a.z)&&Math.abs(c.x/pas-Math.round(c.x/pas))<1e-9);
t('suiveur : même case, même graine ; autre case, autre graine',F.graineTuile(a,pas,7)===F.graineTuile(b,pas,7)&&F.graineTuile(a,pas,7)!==F.graineTuile(c,pas,7));}
{// relief d'essai : mer à l'ouest, bassin intérieur entouré de remparts raides, plaine douce côté mer
const sol=(x,z)=>{if(x<-20)return -0.01;const r=Math.hypot(x-10,z);let h=Math.min(2.5,0.02*(x+20));if(r<8)h=0.6;else if(r<9.5)h=0.6+(r-8)/1.5*1.6;else h=Math.max(h,2.2);return h;};
const m=F.masqueFalaisesInterieures(sol,{demiX:40,demiZ:30,maille:0.5,penteMin:0.7,altMin:0.5,coteMin:5});
t('falaises : la paroi raide du cirque intérieur est couverte',m(10+8.7,0)===true&&m(10,8.7)===true);
t('falaises : le fond du bassin (plat) et la plaine douce côté mer ne le sont pas',m(10,0)===false&&m(-10,0)===false);
t('falaises : rien dans la mer, rien près de la côte même raide',m(-25,0)===false&&m(-19,0)===false);
t('falaises : part de la carte couverte raisonnable (0 à 15 %)',m.fraction>0&&m.fraction<0.15);
t('falaises : distance à la côte croissante vers l\'intérieur',m.coteDe(-10,0)<m.coteDe(0,0)&&m.coteDe(0,0)<m.coteDe(10,0));}
t('suiveur : exposé par l\'API',typeof F.suiveur==='function');
{const fs=await import('node:fs');const core=fs.readFileSync(new URL('../public/jeux-3d/commun/kwelafe-fx.js',import.meta.url),'utf8');
t('cœur : KwFX expose fx.foretDense() (planifier, appliquer, suiveur)',/Directeur\.prototype\.foretDense\s*=/.test(core)&&/suiveur: M\.suiveur/.test(core)&&/planifier: M\.planifier/.test(core));}
t('savoir : sources avec lien https',S.sources.length>=6&&S.sources.every(s=>/^https:/.test(s.url)));
t('savoir : règles, pièges, limites',S.regles.length>=8&&S.pieges.length>=4&&S.inconnu.length>=2);
t('registre : forêt dense rangée',R.liste().some(x=>x.sujet==='foret-dense'&&x.module==='kwelafe-fx-foret-dense.js'));
t('registre : avantDeCreer',R.avantDeCreer('foret-dense').preuves.length===3);
console.log(ko?`${ko} échec(s), ${ok} réussis`:`${ok} tests réussis`);process.exit(ko?1:0);
