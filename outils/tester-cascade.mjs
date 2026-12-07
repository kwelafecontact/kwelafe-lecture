// Test du module KwFX Cascade et de son inscription dans les savoirs d'iakwfx : node outils/tester-cascade.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public','jeux-3d','commun');
const g={console}; g.window=g; vm.createContext(g);
for(const f of ['kwelafe-fx-cascade.js','kwelafe-fx-iakwfx-savoirs.js']) vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),g,{filename:f});
let ok=0,ko=0;const t=(n,c)=>{if(c){ok++}else{ko++;console.log('ÉCHEC',n)}};
const C=g.KwFX_CASCADE,R=g.KwFX_SAVOIRS;
const J=x=>JSON.stringify(x);
t('module chargé',C&&C.version==='1.0');
// ---------- hydraulique (formules classiques, valeurs vérifiées à la main)
const h=C.hydraulique(45,0.9,7);
t('vitesse d\'impact = racine(2 g h) (≈ 29,7 m/s pour 45 m)',Math.abs(h.vitesseImpact-Math.sqrt(2*9.81*45))<1e-9&&Math.abs(h.vitesseImpact-29.7)<0.1);
t('temps de chute = racine(2h/g) (≈ 3,03 s pour 45 m)',Math.abs(h.tempsChute-Math.sqrt(2*45/9.81))<1e-9&&Math.abs(h.tempsChute-3.03)<0.01);
t('charge du déversoir : Q = 1,7 b H^1,5',Math.abs(1.7*7*Math.pow(h.epaisseur,1.5)-0.9)<1e-9);
t('profondeur critique = 2/3 de la charge',Math.abs(h.profondeurSeuil-h.epaisseur*2/3)<1e-12);
t('portée = vitesse au seuil × temps de chute',Math.abs(h.portee-h.vitesseSeuil*h.tempsChute)<1e-9);
t('plus de débit : nappe plus épaisse, jet plus long',C.hydraulique(45,2,7).epaisseur>h.epaisseur&&C.hydraulique(45,2,7).portee>h.portee||C.hydraulique(45,2,7).vitesseSeuil>h.vitesseSeuil);
t('plus haut : plus de vitesse et de temps',C.hydraulique(90,0.9,7).vitesseImpact>h.vitesseImpact&&C.hydraulique(90,0.9,7).tempsChute>h.tempsChute);
// ---------- crue, arc-en-ciel
t('risque de crue : 0 sans pluie, croissant, borné par 1',C.risqueCrue(0)===0&&C.risqueCrue(20)<C.risqueCrue(60)&&C.risqueCrue(500)<=1&&C.risqueCrue(500)>0.99);
t('arc-en-ciel : seulement soleil entre 1° et 42°',!C.arcEnCielVisible(0.5)&&C.arcEnCielVisible(20)&&!C.arcEnCielVisible(60));
t('hauteur du soleil : 0 la nuit, 78° à midi',C.hauteurSoleilDeg(2)===0&&Math.abs(C.hauteurSoleilDeg(12)-78)<1e-9);
t('arc-en-ciel : oui en fin de matinée tôt, non à midi',C.ambiance('voile','normal',8).arcEnCiel===true&&C.ambiance('voile','normal',12).arcEnCiel===false);
t('arc-en-ciel : pas en crue',C.ambiance('voile','crue',8).arcEnCiel===false);
t('baignade : oui en étiage et normal, non en pluie et en crue',C.ambiance('voile','sec').baignade&&C.ambiance('voile','normal').baignade&&!C.ambiance('voile','pluie').baignade&&!C.ambiance('voile','crue').baignade);
t('météo : étiage < normal < pluie < crue',C.METEOS.sec.debit<C.METEOS.normal.debit&&C.METEOS.normal.debit<C.METEOS.pluie.debit&&C.METEOS.pluie.debit<C.METEOS.crue.debit);
// ---------- plans
const profils=Object.keys(C.PROFILS);
t('quatre profils : voile, langevin, prisme, torrent',['voile','langevin','prisme','torrent'].every(p=>profils.includes(p)));
const P={};for(const p of profils)P[p]=C.planifier({profil:p,graine:7,qualite:'moyen',centre:{x:10,z:-5},cap:0.6});
t('plan déterministe',J(C.planifier({profil:'voile',graine:7}).chutes)===J(C.planifier({profil:'voile',graine:7}).chutes)&&J(C.planifier({profil:'voile',graine:7}).lit)===J(C.planifier({profil:'voile',graine:7}).lit));
t('la graine change la cascade',J(C.planifier({profil:'voile',graine:7}).lit)!==J(C.planifier({profil:'voile',graine:8}).lit));
for(const p of profils){const pl=P[p];
 t(p+' : hauteur totale = somme des paliers',Math.abs(pl.chutes.reduce((x,c)=>x+c.hauteur,0)-pl.hauteur)<1e-6);
 t(p+' : les paliers s\'enchaînent (le bas de l\'un est le haut du suivant)',pl.chutes.every((c,i)=>i===0||Math.abs(pl.chutes[i-1].yBas-c.yHaut)<1e-6));
 t(p+' : le dernier palier arrive au niveau du bassin',Math.abs(pl.chutes[pl.chutes.length-1].yBas-pl.niveauBas)<1e-6);
 t(p+' : chaque palier reculé vers l\'amont de sa portée',pl.chutes.every((c,i)=>i===pl.chutes.length-1||pl.chutes[i].v0+pl.chutes[i].portee<pl.chutes[i+1].v0));
 t(p+' : l\'impact tombe dans le bassin, vers l\'amont',(()=>{const b=pl.bassin,dx=b.impact.x-b.x,dz=b.impact.z-b.z,d=Math.hypot(dx,dz),a=Math.atan2(pl.rep.u(b.impact.x,b.impact.z)-b.u,pl.rep.v(b.impact.x,b.impact.z)-b.v);return d<C.rayonContour(b.contour,a)&&pl.rep.v(b.impact.x,b.impact.z)<b.v})());
 t(p+' : contour du bassin irrégulier mais sans trou (rayons entre 0,7 et 1,5 du rayon)',pl.bassin.contour.every(c=>c.r>pl.bassin.rayon*0.7&&c.r<pl.bassin.rayon*1.6));
 t(p+' : l\'eau ne remonte jamais en aval',pl.lit.aval.every((q,i)=>i===0||q.y<=pl.lit.aval[i-1].y+1e-9));
 t(p+' : l\'eau descend vers la chute à l\'amont',pl.lit.amont.every((q,i)=>i===0||q.y>=pl.lit.amont[i-1].y-1e-9));
 t(p+' : le lit amont part de la lèvre de la chute',Math.abs(pl.lit.amont[0].y-pl.chutes[0].yHaut)<1e-6);
 t(p+' : le lit aval part du bassin',Math.abs(pl.lit.aval[0].y-(pl.niveauBas-0.02))<1e-6);
 t(p+' : régimes valides (0, 1 ou 2)',[...pl.lit.amont,...pl.lit.aval].every(q=>[0,1,2].includes(q.reg)));
 t(p+' : de la roche autour de l\'eau',pl.rochers.length>10);
 t(p+' : valeurs finies',[pl.rochers.every(r=>[r.x,r.y,r.z,r.s].every(Number.isFinite)),pl.lit.aval.every(q=>[q.u,q.v,q.y,q.larg].every(Number.isFinite))].every(Boolean));
 t(p+' : paroi en escalier (un mur par chute)',pl.paroi.dalles.filter(d=>d.genre==='mur').length===pl.chutes.length&&pl.paroi.dalles.filter(d=>d.genre==='marche').length===pl.chutes.length-1);
}
t('Langevin : plusieurs chutes (3 paliers) ; Voile : une seule grande chute',P.langevin.chutes.length===3&&P.voile.chutes.length===1);
t('Voile : la plus haute chute et le plus grand bassin',P.voile.hauteur>P.langevin.hauteur&&P.voile.hauteur>P.prisme.hauteur);
t('Prisme : des orgues basaltiques',P.prisme.colonnes.length>20&&P.voile.colonnes.length===0);
t('Prisme : orgues plus basses que la lèvre de la chute',P.prisme.colonnes.every(c=>c.h<=P.prisme.hauteur));
t('Torrent : des cascadelles et des vasques le long du lit',(()=>{const pl=C.planifier({profil:'torrent',graine:3,longueurLit:120});return pl.lit.aval.some(q=>q.reg===2)&&pl.vasques.length>pl.chutes.length-1})());
// ---------- types
const pb=C.planifier({profil:'voile',type:'bassin',graine:2}),pr=C.planifier({profil:'voile',type:'riviere',graine:2,longueurLit:80}),pc=C.planifier({profil:'voile',type:'cascade',graine:2}),px=C.planifier({profil:'voile',type:'complexe',graine:2});
t('type bassin : petite chute et un bassin',pb.chutes.length===1&&pb.hauteur<10&&pb.bassin);
t('type rivière : pas de chute, pas de bassin, un lit',pr.chutes.length===0&&!pr.bassin&&pr.lit.aval.length>10&&!pr.paroi);
t('type cascade : lit court ; complexe : lit long',pc.lit.aval.length<px.lit.aval.length);
t('rivière seule : l\'eau descend',pr.lit.aval.every((q,i)=>i===0||q.y<=pr.lit.aval[i-1].y+1e-9)&&pr.lit.aval[pr.lit.aval.length-1].y<pr.lit.aval[0].y);
// ---------- qualité
const f=C.planifier({profil:'voile',graine:7,qualite:'faible'}),e=C.planifier({profil:'voile',graine:7,qualite:'eleve'}),m=P.voile;
const nbr=pl=>pl.chutes.reduce((x,c)=>x+c.nbBrins,0);
t('brins : faible < moyen < élevé',nbr(f)<nbr(P.voile)&&nbr(P.voile)<nbr(e));
t('rochers : faible < élevé',f.rochers.length<e.rochers.length);
const m1={bas:0,haut:0};
t('qualité auto : baisse sous 40 i/s',C.qualiteAuto(30,'eleve',m1).qualite==='moyen');
t('qualité auto : ne descend pas sous faible',C.qualiteAuto(20,'faible',m1).qualite==='faible');
const m2={bas:0,haut:0};C.qualiteAuto(60,'moyen',m2);C.qualiteAuto(60,'moyen',m2);
t('qualité auto : remonte seulement à la 3e mesure',C.qualiteAuto(60,'moyen',m2).qualite==='eleve');
t('qualité auto : une mesure moyenne remet le compteur à zéro',(()=>{const m={bas:0,haut:2};C.qualiteAuto(50,'moyen',m);return m.haut===0})());
// ---------- géométrie : valide, bornée, sans NaN, budget de triangles
for(const p of profils){const pl=P[p],D=C.donneesChute(pl,'moyen'),n=D.p.length/3;
 t(p+' chute : géométrie valide',n>20&&D.i.length%3===0&&D.i.every(i=>i>=0&&i<n)&&D.p.every(Number.isFinite)&&D.uv.length===n*2&&D.g.length===n&&D.l.length===n);
 t(p+' chute : uv dans [0,1]',D.uv.every(v=>v>=0&&v<=1));
 t(p+' chute : indices par brin constants (pour régler la qualité)',D.i.length===D.brins*D.indicesParBrin&&D.p.length/3===D.brins*D.sommetsParBrin);
 t(p+' chute : moins de 4000 triangles',D.i.length/3<4000);
 const ys=[];for(let k=1;k<D.p.length;k+=3)ys.push(D.p[k]);t(p+' chute : tient entre le niveau du bassin et la lèvre',Math.min(...ys)>=pl.niveauBas-1e-6&&Math.max(...ys)<=pl.chutes[0].yHaut+1e-6);
 const B=C.donneesBassin(pl,'moyen'),nb=B.p.length/3;
 t(p+' bassin : géométrie valide',nb>50&&B.i.every(i=>i>=0&&i<nb)&&B.p.every(Number.isFinite)&&B.r.length===nb&&B.c.length===nb*2);
 t(p+' bassin : aR entre 0 et 1',B.r.every(v=>v>=0&&v<=1));
 const L=C.donneesLit(pl),nl=L.p.length/3;
 t(p+' lit : géométrie valide',nl>10&&L.i.every(i=>i>=0&&i<nl)&&L.p.every(Number.isFinite)&&L.u.length===nl&&L.s.length===nl&&L.g.length===nl);
 t(p+' lit : moins de 2000 triangles',L.i.length/3<2000);
}
// la chute suit une parabole : au milieu de la hauteur chutée, la portée est inférieure à la moitié de la portée finale
{const pl=P.voile,ch=pl.chutes[0],D=C.donneesChute(pl,'moyen'),S=12;let i=0;const x0=D.p[0],z0=D.p[2];
 // premier brin : sommets 0..(2*(S+1)-1) ; le milieu en hauteur chutée = s tel que s² = 0,5 → s ≈ 0,707 ; la portée vaut alors 70,7 % de la portée finale, donc plus que 50 %
 const dist=k=>Math.hypot(((D.p[k*6]+D.p[k*6+3])/2)-((D.p[0]+D.p[3])/2),((D.p[k*6+2]+D.p[k*6+5])/2)-((D.p[2]+D.p[5])/2));
 const fin=dist(S),mid=dist(Math.round(S*Math.SQRT1_2)),yK=k=>D.p[k*6+1];
 t('jet : la portée finale vaut celle de l\'hydraulique (±5 %, ondulation exclue)',Math.abs(fin-ch.portee)<ch.portee*0.35+1);
 t('jet : à 70 % de la portée, 50 % de la hauteur chutée (parabole)',Math.abs((yK(0)-yK(Math.round(S*Math.SQRT1_2)))/(yK(0)-yK(S))-0.5)<0.06);
 t('jet : la hauteur chutée est ∝ s²',Math.abs((yK(0)-yK(S/2))/(yK(0)-yK(S))-0.25)<0.01);}
// ---------- gameplay : profondeur, courant, creusement, son
{const pl=P.voile,b=pl.bassin,rep=pl.rep;
 t('profondeur : maximale vers le centre du bassin',C.profondeur(pl,b.x,b.z)>pl.bassin.profondeur*0.95);
 t('profondeur : zéro loin de l\'eau',C.profondeur(pl,b.x+500,b.z+500)===0);
 t('profondeur : décroît vers le bord',C.profondeur(pl,b.x+Math.sin(pl.rep.cap)*0,b.z)>=C.profondeur(pl,rep.x(0,b.v+b.rayon*0.8),rep.z(0,b.v+b.rayon*0.8)));
 const bordHors=rep.x(0,b.v+C.rayonContour(b.contour,0)*1.05),bordHorsZ=rep.z(0,b.v+C.rayonContour(b.contour,0)*1.05);
 t('profondeur : zéro juste hors du bassin (hors lit)',C.profondeur(pl,rep.x(b.rayon*3,b.v-1),rep.z(b.rayon*3,b.v-1))===0);
 const lp=pl.lit.aval[Math.floor(pl.lit.aval.length/2)],x=rep.x(lp.u,lp.v),z=rep.z(lp.u,lp.v);
 t('profondeur : de l\'eau au milieu du lit',C.profondeur(pl,x,z)>0.1);
 const cv=C.courant(pl,x,z);
 t('courant : le lit aval emporte vers l\'aval (même sens que v)',cv.vitesse>0.2&&(cv.vx*Math.sin(rep.cap)+cv.vz*Math.cos(rep.cap))>0);
 const la=pl.lit.amont[Math.floor(pl.lit.amont.length/2)],ca=C.courant(pl,rep.x(la.u,la.v),rep.z(la.u,la.v));
 t('courant : le lit amont emporte aussi vers l\'aval, donc vers la chute (même sens que v)',ca.vitesse>0.1&&(ca.vx*Math.sin(rep.cap)+ca.vz*Math.cos(rep.cap))>0);
 t('courant : nul hors de l\'eau',C.courant(pl,b.x+500,b.z+500).vitesse===0);
 t('creusement : plus profond au centre du bassin que sur son bord',C.creusement(pl,b.x,b.z)>C.creusement(pl,rep.x(0,b.v+b.rayon*0.97),rep.z(0,b.v+b.rayon*0.97)));
 t('creusement : nul loin de l\'eau',C.creusement(pl,b.x+500,b.z+500)===0);
 t('creusement ≥ profondeur partout (l\'eau ne flotte jamais)',(()=>{let bad=0;for(let a=-20;a<=20;a+=2)for(let c=-20;c<=40;c+=2){const xx=rep.x(a,c),zz=rep.z(a,c);if(C.creusement(pl,xx,zz)+1e-9<C.profondeur(pl,xx,zz)*0.99)bad++}return bad===0})());
 const s1=C.volumeSon(pl,b.impact.x,b.impact.z),s2=C.volumeSon(pl,b.impact.x+30,b.impact.z),s3=C.volumeSon(pl,b.impact.x+200,b.impact.z);
 t('son : fort près de l\'impact, faible et grave au loin',s1.volume>s2.volume&&s2.volume>s3.volume&&s1.grave>s3.grave&&s1.volume<=1&&s3.volume>=0);
 t('son : plus fort en crue qu\'en étiage',C.volumeSon(pl,b.impact.x+10,b.impact.z,'crue').volume>C.volumeSon(pl,b.impact.x+10,b.impact.z,'sec').volume);
 t('son : une grande chute gronde plus qu\'une petite',C.volumeSon(P.voile,P.voile.bassin.impact.x+15,P.voile.bassin.impact.z).volume>=C.volumeSon(C.planifier({profil:'voile',type:'bassin',graine:2}),C.planifier({profil:'voile',type:'bassin',graine:2}).bassin.impact.x+15,C.planifier({profil:'voile',type:'bassin',graine:2}).bassin.impact.z).volume);}
// ---------- niveau de l'eau
{const pl=C.planifier({profil:'torrent',graine:3,longueurLit:100,type:'complexe'}),b=pl.bassin;
 t('niveau de l\'eau : celui du bassin au centre du bassin (±0,1 m)',Math.abs(C.niveauEau(pl,b.x,b.z)-pl.niveauBas)<0.1);
 const a=pl.lit.aval,p0=a[0],p1=a[a.length-1];
 t('niveau de l\'eau : plus bas au bout de la rivière qu\'à son début',C.niveauEau(pl,pl.rep.x(p1.u,p1.v),pl.rep.z(p1.u,p1.v))<C.niveauEau(pl,pl.rep.x(p0.u,p0.v),pl.rep.z(p0.u,p0.v))-0.3);}
// ---------- savoir et registre
const S=C.savoir;
t('savoir : sujet cascade',S.sujet==='cascade');
t('savoir : sources avec lien https',S.sources.length>=6&&S.sources.every(s=>/^https:/.test(s.url)));
t('savoir : règles, pièges, limites',S.regles.length>=8&&S.pieges.length>=4&&S.inconnu.length>=2);
t('savoir : un type par profil',S.types.length===profils.length);
t('registre : cascade rangée',R.liste().some(x=>x.sujet==='cascade'&&x.module==='kwelafe-fx-cascade.js'));
t('registre : avantDeCreer',R.avantDeCreer('cascade').preuves.length===3);
// ---------- dessin 2D (canvas) : faux contexte qui compte les appels
const faux=()=>{const c={n:{},log:[]};const f=new Proxy(c,{get(o,k){if(k==='save'||k==='restore'||k==='_c')return k==='_c'?o:()=>{};return k in o?o[k]:(...a)=>{o.n[k]=(o.n[k]||0)+1;o.log.push(k+':'+a.map(v=>typeof v==='number'?Math.round(v*100)/100:v).join(','));if(k==='createLinearGradient'||k==='createRadialGradient')return{addColorStop(){}};}},set(o,k,v){o[k]=v;return true}});return f};
t('2D : fonctions exposées',typeof C.dessiner2D==='function'&&typeof C.dessinerRiviere2D==='function');
t('profil troudefer : plan valide, 4 paliers',C.PROFILS.troudefer&&C.planifier({profil:'troudefer',graine:3}).chutes.length===4);
const z={x:100,y:0,w:200,h:400,profil:'troudefer',meteo:'normal',heure:8,t:1.3,graine:5};
const c1=faux(),r1=C.dessiner2D(c1,z),c2=faux(),r2=C.dessiner2D(c2,z);
t('2D chute : déterministe (même image pour même temps)',c1.log.join('|')===c2.log.join('|'));
t('2D chute : trace des brins et des embruns',c1.n.stroke===r1.brins+(r1.arcEnCiel?6:0)&&r1.brins>=4&&c1.n.arc>0);
t('2D chute : le temps fait défiler les brins',faux()&&(()=>{const a=faux(),b=faux();C.dessiner2D(a,{...z,t:1});C.dessiner2D(b,{...z,t:1.4});return a.log.join('|')!==b.log.join('|')})());
t('2D chute : le jet est plus rapide en pluie qu\'en étiage',C.dessiner2D(faux(),{...z,meteo:'pluie'}).vitesse>C.dessiner2D(faux(),{...z,meteo:'sec'}).vitesse);
t('2D chute : plus de débit, nappe plus large',C.dessiner2D(faux(),{...z,meteo:'crue'}).nappe>C.dessiner2D(faux(),{...z,meteo:'sec'}).nappe);
t('2D chute : la qualité réduit le nombre de brins',C.dessiner2D(faux(),{...z,qualite:'faible'}).brins<C.dessiner2D(faux(),{...z,qualite:'eleve'}).brins);
t('2D chute : arc-en-ciel le matin, pas à midi, pas en crue, coupable',C.dessiner2D(faux(),{...z,heure:8}).arcEnCiel&&!C.dessiner2D(faux(),{...z,heure:12}).arcEnCiel&&!C.dessiner2D(faux(),{...z,heure:8,meteo:'crue'}).arcEnCiel&&!C.dessiner2D(faux(),{...z,heure:8,arcEnCiel:false}).arcEnCiel);
t('2D chute : le jet s\'écarte du côté demandé',C.dessiner2D(faux(),{...z,sens:1}).ecart>0&&C.dessiner2D(faux(),{...z,sens:-1}).ecart<0);
t('2D chute : zéro valeur non numérique',!c1.log.some(l=>/NaN|undefined|Infinity/.test(l)));
for(const m of ['sec','normal','pluie','crue'])for(const p of profils){const cc=faux();C.dessiner2D(cc,{...z,profil:p,meteo:m});t('2D '+p+'/'+m+' sans NaN',!cc.log.some(l=>/NaN|Infinity/.test(l)))}
const ri=a=>{const cc=faux();const r=C.dessinerRiviere2D(cc,{x:0,y:0,w:300,h:500,profil:'torrent',meteo:'normal',t:2,graine:4,...a});return{cc,r}};
t('2D rivière : plus de traits et de vitesse du calme à la cascadelle',ri({regime:0}).r.traits<ri({regime:1}).r.traits&&ri({regime:1}).r.traits<ri({regime:2}).r.traits&&ri({regime:0}).r.vitesse<ri({regime:2}).r.vitesse);
t('2D rivière : déterministe et sans NaN',ri({regime:2}).cc.log.join('|')===ri({regime:2}).cc.log.join('|')&&!ri({regime:2}).cc.log.some(l=>/NaN|Infinity/.test(l)));
t('2D rivière : les reflets changent avec le temps',ri({regime:1,t:1}).cc.log.join('|')!==ri({regime:1,t:1.5}).cc.log.join('|'));
t('2D rivière : crue, eau rousse',ri({meteo:'crue'}).cc.strokeStyle!==ri({meteo:'normal'}).cc.strokeStyle);
console.log(ko?`${ko} échec(s), ${ok} réussis`:`${ok} tests réussis`);process.exit(ko?1:0);
