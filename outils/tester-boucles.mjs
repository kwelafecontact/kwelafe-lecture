// Test du module KwFX Boucles (leçons Roblox) et de son inscription dans les savoirs d'iakwfx : node outils/tester-boucles.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public','jeux-3d','commun');
const g={console}; g.window=g; vm.createContext(g);
for(const f of ['kwelafe-fx-boucles.js','kwelafe-fx-iakwfx-savoirs.js']) vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),g,{filename:f});
let ok=0,ko=0;const t=(n,c)=>{if(c){ok++}else{ko++;console.log('ÉCHEC',n)}};
const B=g.KwFX_BOUCLES,R=g.KwFX_SAVOIRS;
t('module chargé',B&&B.version==='1.0');
// savoirs
t('inscrit dans les savoirs',R.liste().some(s=>s.sujet==='boucles'));
const av=R.avantDeCreer('boucles');t('avantDeCreer donne règles, pièges et sources',av&&av.regles.length>=8&&av.pieges.length>=5&&av.sources.length>=6);
t('toutes les sources sont des adresses Roblox officielles',B.savoir.sources.every(s=>/^https:\/\/create\.roblox\.com\//.test(s)));
t('les limites sont dites',B.savoir.inconnu.some(x=>/iPhone/.test(x)));
t('pas de monétisation reprise',!/prix|acheter pour|boutique de gemmes/i.test(JSON.stringify(B.savoir.regles)));
// boucle
const bon=B.auditerBoucle({minute:'glisser sur la carte',repete:'cueillir des fruits',progression:'débloquer des zones',alimente:'zones plus riches',niveaux:150,educatif:true});
t('boucle complète : 100',bon.note===100&&bon.complete);
const mauv=B.auditerBoucle({minute:'glisser'});t('boucle incomplète : étages manquants',mauv.manque.join()==='repete,progression'&&mauv.note<50);
t('moins de 150 niveaux signalé',B.auditerBoucle({minute:'abc',repete:'abc',progression:'abc',alimente:'abc',niveaux:100}).conseils.some(c=>/150/.test(c)));
t('progression « rien » refusée',B.auditerBoucle({minute:'abc',repete:'abc',progression:'rien',alimente:'abc'}).manque.includes('progression'));
// quêtes
let croissant=true;for(let d=0.5;d<30;d+=0.5)if(B.recompense(d+0.5)<B.recompense(d))croissant=false;
t('récompense jamais décroissante',croissant);t('récompense >= 1',B.recompense(0)>=1);t('gros défi mieux payé que petit',B.recompense(8)>B.recompense(2));
const j1=B.defisDuJour('2026-12-07'),j1b=B.defisDuJour('2026-12-07'),j2=B.defisDuJour('2026-12-08');
t('3 défis par jour',j1.length===3);t('mêmes défis le même jour',JSON.stringify(j1)===JSON.stringify(j1b));t('défis différents un autre jour',JSON.stringify(j1)!==JSON.stringify(j2));
t('récompense strictement croissante dans la journée',j1[0].recompense<j1[1].recompense&&j1[1].recompense<j1[2].recompense);
t('objectifs tous différents',new Set(j1.map(q=>q.objectif)).size===3);
let tousValides=true,court=true;for(let i=0;i<60;i++){const d=new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10);for(const q of B.defisDuJour(d)){if(!B.validerQuete(q).ok){tousValides=false;console.log(d,JSON.stringify(q),B.validerQuete(q).problemes)}if(B.minutes(q)>10)court=false}}
t('60 jours de défis valides',tousValides);t('chaque défi tient en 10 minutes',court);
t('défi du jour : aucune pénalité',j1.every(q=>q.penalite===0));
t('quête avec pénalité refusée',!B.validerQuete({type:'quotidien',objectif:'collecter',quantite:5,recompense:9,penalite:3}).ok);
t('série perdue refusée',!B.validerQuete({type:'quotidien',objectif:'collecter',quantite:5,recompense:9,perteDeSerie:true}).ok);
t('achat refusé',!B.validerQuete({type:'succes',objectif:'collecter',quantite:5,recompense:9,achat:true}).ok);
t('défi du jour trop long refusé',!B.validerQuete({type:'quotidien',objectif:'explorer',quantite:200,recompense:99}).ok);
t('récompense trop faible refusée',!B.validerQuete({type:'succes',objectif:'apprendre',quantite:100,recompense:1}).ok);
t('quête sans récompense refusée',!B.validerQuete({type:'succes',objectif:'collecter',quantite:3}).ok);
t('un succès long est permis',B.validerQuete({type:'succes',objectif:'explorer',quantite:100,recompense:B.recompense(B.difficulte({objectif:'explorer',quantite:100}))}).ok);
// indices
const ind=B.creerIndices({delai:8000});let r=[];for(let s=0;s<40;s++){const x=ind.maj(1000,false);if(x)r.push([s+1,x.niveau,x.type,x.visuel])}
t('trois indices au plus',r.length===3);t('premier indice à 8 s',r[0][0]===8&&r[0][1]===1);t('le premier est visuel',r[0][3]===true&&r[0][2]==='lueur');t('le troisième est la phrase, pas visuel',r[2][2]==='phrase'&&r[2][3]===false);
t('deuxième à 1,8×',r[1][0]===15);t('troisième à 3×',r[2][0]===24);
const ind2=B.creerIndices({delai:8000});for(let s=0;s<7;s++)ind2.maj(1000,false);ind2.maj(1000,true);t('un geste utile remet à zéro',ind2.etat().attente===0&&ind2.etat().niveau===0);
t('délai jamais sous 5 s',B.creerIndices({delai:1000}).delai===5000);
t('pas d\'indice sans attente',B.creerIndices().maj(100,false)===null);
const mag={},tu=B.creerTutoriels(mag);
t('tutoriel proposé une première fois',tu.proposer('arrosoir','Glisse pour arroser'));t('pas deux à la fois',!tu.proposer('letchi','Cueille'));
tu.fermer('arrosoir');t('une fois fermé, jamais redemandé',!tu.proposer('arrosoir','Glisse pour arroser')&&tu.vu('arrosoir')&&mag.arrosoir===true);
t('autre tutoriel possible ensuite',tu.proposer('letchi','Cueille'));tu.fermer('letchi');
t('tutoriel trop long refusé',!B.creerTutoriels({}).proposer('x','un deux trois quatre cinq six sept huit neuf dix'));
t('le magasin sauvegardé est respecté',!B.creerTutoriels({deja:true}).proposer('deja','Texte'));
// interface
t('contraste noir/blanc = 21',Math.abs(B.contraste('#000000','#ffffff')-21)<0.01);t('contraste identique = 1',Math.abs(B.contraste('#336699','#336699')-1)<1e-9);t('notation courte #fff',B.contraste('#000','#fff')>20);
const bouton=(id,x,y,w,h,extra)=>Object.assign({id,x,y,w,h,interactif:true,etats:['repos','appui'],texte:'OK',couleurTexte:'#000000',fond:'#ffffff',taillePolice:18},extra||{});
const bien=B.auditerInterface([bouton('jouer',100,100,120,60),bouton('aide',300,100,60,60)],{largeur:800,hauteur:600});t('interface correcte : 100',bien.note===100&&bien.problemes.length===0);
t('cible trop petite',B.auditerInterface([bouton('x',100,100,30,30)],{largeur:800,hauteur:600}).problemes.some(p=>/trop petite/.test(p)));
t('pas de retour visuel',B.auditerInterface([bouton('x',100,100,80,80,{etats:['repos']})],{largeur:800,hauteur:600}).problemes.some(p=>/retour visuel/.test(p)));
t('trop près du bord',B.auditerInterface([bouton('x',5,100,80,80)],{largeur:800,hauteur:600}).problemes.some(p=>/bord/.test(p)));
t('contraste insuffisant',B.auditerInterface([bouton('x',100,100,80,80,{couleurTexte:'#999999',fond:'#aaaaaa'})],{largeur:800,hauteur:600}).problemes.some(p=>/lisible/.test(p)));
t('grand texte plus tolérant',B.auditerInterface([bouton('x',100,100,80,80,{couleurTexte:'#808080',fond:'#ffffff',taillePolice:28})],{largeur:800,hauteur:600}).problemes.length===0);
t('chevauchement',B.auditerInterface([bouton('a',100,100,80,80),bouton('b',150,120,80,80)],{largeur:800,hauteur:600}).problemes.some(p=>/chevauchent/.test(p)));
const beaucoup=[];for(let i=0;i<9;i++)beaucoup.push(bouton('b'+i,40+i*80,100,70,70));
t('trop de boutons à la fois',B.auditerInterface(beaucoup,{largeur:900,hauteur:600}).problemes.some(p=>/boutons visibles/.test(p)));
t('un bouton caché ne compte pas',B.auditerInterface(beaucoup.map(b=>Object.assign({},b,{visible:false})),{largeur:900,hauteur:600}).interactifs===0);
// jus
const J=B.JUS;
t('rebond : 0 au début, 1 à la fin',Math.abs(J.rebond(0))<1e-9&&Math.abs(J.rebond(1)-1)<1e-9);t('rebond dépasse 1 en route',[0.5,0.6,0.7,0.8].some(x=>J.rebond(x)>1));
t('particule : petite au début',J.tailleParticule(0)<0.01);t('particule : pleine à 20 %',Math.abs(J.tailleParticule(0.2)-1)<0.02);t('particule : rétrécit ensuite',J.tailleParticule(1)<J.tailleParticule(0.3)&&J.tailleParticule(1)>0.3);
t('opacité pleine à mi-vie',J.opaciteParticule(0.5)===1);t('opacité nulle à la fin',J.opaciteParticule(1)===0);
let dec=true;for(let x=0.5;x<1;x+=0.05)if(J.opaciteParticule(x+0.05)>J.opaciteParticule(x))dec=false;t('opacité jamais croissante',dec);
t('secousse : retombe à zéro',Math.abs(J.secousse(1,10))<1e-9);t('secousse bornée par l\'amplitude',[0.01,0.1,0.2,0.4].every(x=>Math.abs(J.secousse(x,10))<=10));
t('arrêt sur image entre 40 et 120 ms',J.arretSurImage(0)===40&&J.arretSurImage(1)===120&&J.arretSurImage(5)===120&&J.arretSurImage(-3)===40);
t('bouton : appui < repos < survol',J.echelleBouton('appui')<J.echelleBouton('repos')&&J.echelleBouton('repos')<J.echelleBouton('survol'));t('bouton : relâché revient à 1',Math.abs(J.echelleBouton('relache',1)-1)<1e-9);
// performance
t('appareil le plus modeste : 30 i/s',B.APPAREILS['android-entree'].cibleFps===30&&B.APPAREILS['iphone-recent'].cibleFps===60);
t('LOD : plein de près',B.lodParticules(3,100)===100);t('LOD : 15 % à la limite',B.lodParticules(40,100)===15);t('LOD : rien très loin',B.lodParticules(90,100)===0);
let mono=true,prev=1e9;for(let d=0;d<100;d+=2){const v=B.lodParticules(d,100);if(v>prev)mono=false;prev=v}t('LOD jamais croissant avec la distance',mono);
t('LOD : entrées absurdes = 0',B.lodParticules(-1,100)===0&&B.lodParticules(5,0)===0&&B.lodParticules(NaN,10)===0);
// rétention
const S=[];for(let i=0;i<10;i++){S.push({joueur:'a'+i,jour:'2026-11-01'});if(i<5)S.push({joueur:'a'+i,jour:'2026-11-02'});if(i<2)S.push({joueur:'a'+i,jour:'2026-11-08'})}
const ret=B.retention(S,'2026-11-20');t('J1 = 50 %',Math.abs(ret.J1-0.5)<1e-9);t('J7 = 20 %',Math.abs(ret.J7-0.2)<1e-9);t('J30 pas encore mesurable',ret.J30===null);t('10 joueurs',ret.joueurs===10);
t('rétention : sans données = null',B.retention([]).J1===null);
t('rétention : un joueur trop récent n\'est pas compté',B.retention([{joueur:'z',jour:'2026-11-10'}],'2026-11-10').J1===null);
t('rétention : date invalide ignorée',B.retention([{joueur:'z',jour:'hier'}]).joueurs===0);
t('diagnostic : peu de mesures',B.diagnostiquer([10,20]).cause==='inconnue');
t('diagnostic : départ tôt = accueil',B.diagnostiquer([20,30,40,50,60,70]).cause==='accueil');
t('diagnostic : milieu = boucle',B.diagnostiquer([200,300,300,400,500,500]).cause==='boucle');
t('diagnostic : tard = progression',B.diagnostiquer([900,1000,1200,1500,2000,2500]).cause==='progression');
console.log(ok+' réussis, '+ko+' échecs');process.exit(ko?1:0);
