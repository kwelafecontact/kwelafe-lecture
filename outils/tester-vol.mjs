// Tests natifs du module KwFX_VOL (vol d'un oiseau marin) : node outils/tester-vol.mjs
import vm from 'node:vm';import fs from 'node:fs';
const g={};g.window=g;g.console=console;vm.createContext(g);
for(const f of ['kwelafe-fx-iakwfx-savoirs.js','kwelafe-fx-vol.js'])vm.runInContext(fs.readFileSync('public/jeux-3d/commun/'+f,'utf8'),g,{filename:f});
const V=g.KwFX_VOL;let ok=0,ko=0;const t=(n,c)=>{if(c){ok++}else{ko++;console.log('ECHEC',n)}};
const sol0=()=>0;
t('module chargé',!!V&&parseFloat(V.version)>=1);
let e=V.creer({x:0,z:0,y:1,cap:0});
for(let i=0;i<100;i++)V.pas(e,{},.05,sol0);
t('vol droit vers le cap 0 (z augmente, x constant)',e.z>.9&&Math.abs(e.x)<1e-6);
t('vitesse de croisière',Math.abs(e.vit-.22)<.01);
let r=V.creer({y:1});for(let i=0;i<60;i++)V.pas(r,{vire:1},.05,sol0);
t('virage à droite : le cap augmente et x devient positif',r.cap>0&&r.x>0);
let m=V.creer({y:1});for(let i=0;i<60;i++)V.pas(m,{monte:1},.05,sol0);
t('monter : altitude plus grande, vitesse plus faible',m.y>1.1&&m.vit<.18);
let d=V.creer({y:3});for(let i=0;i<60;i++)V.pas(d,{monte:-1},.05,sol0);
t('descendre : plus vite et plus bas',d.y<3&&d.vit>.3);
let b=V.creer({y:1});for(let i=0;i<20;i++)V.pas(b,{bat:true},.05,sol0);
t('battre des ailes : va plus vite et fatigue',b.vit>.22&&b.elan<100);
let f=V.creer({y:1});f.elan=0;for(let i=0;i<60;i++)V.pas(f,{monte:1,bat:true},.05,sol0);
t('sans élan : montée très limitée (jamais bloqué)',f.tangage<=.15&&f.y>=1);
let s=V.creer({y:.5,cap:0});for(let i=0;i<40;i++)V.pas(s,{monte:-1},.05,()=>2);
t('le relief : on ne traverse pas le sol',s.y>=2.0025-1e-9&&s.frole>=0);
let p=V.creer({y:9});for(let i=0;i<400;i++)V.pas(p,{monte:1},.05,sol0);
t('plafond',p.y<=5.2+1e-9);
let bd=V.creer({x:44,z:0,y:1,cap:Math.PI/2});for(let i=0;i<400;i++)V.pas(bd,{},.05,sol0,{limites:{x:45,z:36}});
t('bord de carte : l\'oiseau est ramené, jamais bloqué',Math.abs(bd.x)<48);
let faim=V.creer({y:1});faim.faim=0;for(let i=0;i<60;i++)V.pas(faim,{},.05,sol0);
t('la faim ralentit sans arrêter',faim.vit>.12&&faim.vit<.2);
// pêche
let pe=V.creer({x:0,z:0,y:.004});const bancs=[{x:.005,z:0,pris:false},{x:.5,z:0,pris:false}];
const pr=V.pecher(pe,bancs,.05);
t('pêche : banc attrapé en plongeant',pr===bancs[0]&&pe.poissons===1&&pe.faim>85);
t('banc pris une fois',V.pecher(pe,bancs,.05)===null&&bancs[0].pris);
let ph=V.creer({x:0,z:0,y:.5});t('trop haut : pas de pêche',V.pecher(ph,[{x:0,z:0,pris:false}],.05)===null);
// découvertes
let dc=V.creer({x:0,z:0,y:1});const sites=[{id:'a',x:.5,z:0},{id:'b',x:5,z:5},{id:'c',x:.2,z:.2,r:.1}];
const s1=V.decouvrir(dc,sites);t('survol : site découvert',s1&&s1.id==='a');
t('un site se découvre une fois',V.decouvrir(dc,sites)===null);
t('rayon propre au site respecté',dc.decouvertes.indexOf('c')<0);
const pp=V.plusProche(dc,sites);t('site le plus proche non découvert',pp&&pp.site.id==='c');
t('vitesse affichée',V.vitesseKmh(V.creer())>700);
t('savoir enregistré',g.KwFX_SAVOIRS.liste().some(x=>x.sujet==='vol'));
t('trois sources sur le paille-en-queue',V.savoir.sources.length===3);
{const a=V.creer({x:0,z:0,y:1,cap:0}),b=V.creer({x:0,z:0,y:1,cap:0});
for(let i=0;i<120;i++){V.pas(a,{surplace:true},.05,sol0);V.pas(b,{},.05,sol0);}
t('vol sur place : vitesse presque nulle (< 15 km/h)',V.vitesseKmh(a)<15&&V.vitesseKmh(b)>600);
{const f=V.creer({x:0,z:0,y:1,cap:0});for(let i=0;i<40;i++)V.pas(f,{surplace:true},.05,sol0);const x0=f.x,z0=f.z;for(let i=0;i<80;i++)V.pas(f,{surplace:true},.05,sol0);
t('vol sur place : freine en moins de 2 s, puis dérive de moins de 10 m en 4 s, altitude tenue (< 15 m d\'écart)',Math.hypot(f.x-x0,f.z-z0)<.01&&Math.abs(f.y-1)<.015);}
t('vol sur place : ça fatigue, élan qui baisse',a.elan<b.elan-30);
let c=V.creer({x:0,z:0,y:1,cap:0});for(let i=0;i<600;i++)V.pas(c,{surplace:true},.05,sol0);
t('vol sur place : s\'arrête tout seul sans élan, l\'oiseau ne tombe pas',c.elan>=0&&c.y>.9&&c.sur<.9);
const d=V.creer({x:0,z:0,y:1,cap:0});d.courant=1;const d2=V.creer({x:0,z:0,y:1,cap:0});
for(let i=0;i<40;i++){d.courant=1;V.pas(d,{surplace:true},.05,sol0);d.courant=1;V.pas(d2,{surplace:true},.05,sol0);d2.courant=0;}
t('vol sur place : presque gratuit dans un courant ascendant',d.elan>d2.elan);
t('vol sur place : on monte au doigt',(()=>{const m=V.creer({y:1});for(let i=0;i<60;i++)V.pas(m,{surplace:true,monte:1},.05,sol0);return m.y>1.03;})());
t('vol sur place : savoir documenté',V.savoir.regles.some(r=>/Vol sur place/.test(r)));}
{const W=800,H=800,land=(x,y)=>{if(x<100||x>720||y<80||y>720)return 0;return 3*(x-100)+0.8*Math.abs(y-400)+(x>300?140:0);};
const R=V.RELIEF.reseau(land,{W,H,maille:4,seuil:120,chuteMin:60,maxChutes:8});
t('réseau : des rivières existent',R.rivieres.length>=1);
t('réseau : chaque rivière finit à la mer ou dans une autre rivière',R.rivieres.every(r=>{const l=r.pts[r.pts.length-1];return l[2]<=0||R.rivieres.some(q=>q!==r&&q.pts.some(p=>p[0]===l[0]&&p[1]===l[1]));}));
t('réseau : l\'eau descend globalement (jamais de remontée de plus de 25 m entre deux points voisins)',R.rivieres.every(r=>r.pts.every((p,i)=>i===0||p[2]-r.pts[i-1][2]<=25)));
t('réseau : au moins une chute sur la marche de relief, bornée à 8',R.chutes.length>=1&&R.chutes.length<=8&&R.chutes.every(c=>c.haut>=60&&c.haut<=220));
t('réseau : chutes espacées',R.chutes.every((a,i)=>R.chutes.every((b,j)=>i===j||Math.hypot(a.px-b.px,a.py-b.py)>=20)));
t('réseau : la chute est sur la marche (x = 300)',R.chutes.some(c=>Math.abs(c.px-300)<=16));
const R2=V.RELIEF.reseau(land,{W,H,maille:4,seuil:120,chuteMin:60,maxChutes:8});
t('réseau : déterministe',JSON.stringify(R2.chutes)===JSON.stringify(R.chutes)&&R2.rivieres.length===R.rivieres.length);
const R3=V.RELIEF.reseau(land,{W,H,maille:4,seuil:120,sec:(x,y)=>x>400});
t('réseau : zone sèche déclarée = les rivières naissent hors de la zone',R3.rivieres.length>=1&&R3.rivieres.every(r=>r.pts[0][0]<=404));
const pl=V.RELIEF.reseau((x,y)=>Math.max(0,50-Math.hypot(x-100,y-100)*.3),{W:200,H:200,seuil:5});
t('réseau : relief sans erreur sur une petite île, jamais de rivière dans la mer',pl.rivieres.every(r=>r.pts.slice(0,-1).every(p=>p[2]>0)));}
console.log(ok+' tests réussis, '+ko+' échecs');process.exit(ko?1:0);
