// Pont KwFX du mode survie. Charge KwFX depuis ../commun (jamais copié) et expose des gestes simples au jeu.
// Tout est facultatif : si un module manque ou échoue, le jeu continue sans lui.
// Une seule boucle de rendu : le jeu appelle lien.maj(dt, etat) depuis sa propre boucle.
const BASE=new URL('../commun/',import.meta.url).href;
const MODS=['kwelafe-fx.js?v=47','kwelafe-fx-mixage.js','kwelafe-fx-sensation.js','kwelafe-fx-rendu.js','kwelafe-fx-gouverneur.js','kwelafe-fx-sol.js?v=1','kwelafe-fx-flore-biblio.js?v=2','kwelafe-fx-flore-monde.js?v=1','kwelafe-fx-survie.js?v=2','kwelafe-fx-iakwfx-savoirs.js?v=2'];
function charge(src){return new Promise(res=>{const s=document.createElement('script');s.src=BASE+src;s.async=false;s.onload=()=>res(true);s.onerror=()=>res(false);document.head.appendChild(s);});}
export async function lierKwFX(opts={}){
 const rapport={charges:[],manquants:[],erreurs:[]};
 for(const m of MODS){const ok=await charge(m);(ok?rapport.charges:rapport.manquants).push(m.split('?')[0]);if(!ok&&m.startsWith('kwelafe-fx.js'))break;}
 const K=window.KwFX;
 const L={rapport,fx:null,pret:false,meteo:'soleil',palier:5,ev(){},son(){},secousse(){},meteoSet(){},heure(){},maj(){},fiche:null};
 if(!K||!K.init){rapport.erreurs.push('KwFX absent');return L;}
 let fx;
 try{fx=K.init({theme:'reunion',public:'enfant',mode:'trankil',support:'web',sonsPack:BASE+'kwfx-sons/',complement:true,messages:false,dprMax:1.5,reduireAnimations:false});}
 catch(e){rapport.erreurs.push('init:'+e.message);return L;}
 L.fx=fx;L.pret=true;
 const sur=(f)=>{try{return f()}catch(e){if(rapport.erreurs.length<8)rapport.erreurs.push(String(e.message||e).slice(0,120));}};
 // événements de mise en scène (sons, secousse, haptique) : bonne, erreur, bonus, niveau, victoire, pepite, coupe, combo
 L.ev=(t,d)=>sur(()=>fx.evenement(t,d||{}));
 // échantillons du pack (oiseau, vent, tonnerre, bulles, impact…) avec repli sur le son synthétisé
 L.son=(n,vol=.8)=>sur(()=>{const a=fx.audio;if(a&&a.echantillon&&a.echantillon(n,{vol}))return;a&&a.joue&&a.joue(n);});
 L.secousse=(k=.3)=>sur(()=>{const s=fx.sensation&&fx.sensation();s&&s.secousse(k);});
 // météo péi : pluie, orage (éclairs + tonnerre), null = beau temps
 const calmer=()=>{for(const e of document.body.querySelectorAll(':scope > canvas')){const c=getComputedStyle(e);if(c.position==='fixed'&&c.zIndex==='9990')e.style.display='none';}};   // calque de nuages 2D : le ciel 3D du jeu suffit
 L.meteoSet=(m)=>{if(m===L.meteo)return;L.meteo=m;sur(()=>fx.meteo(m==='soleil'||m==='brume'?null:m,{force:m==='orage'?1:.7}));setTimeout(calmer,60);setTimeout(calmer,900);};
 // étalonnage « film » qui suit l'heure du jeu, sur la zone de jeu
 let rendu=null;
 if(opts.cible){rendu=sur(()=>fx.rendu2d({cible:opts.cible,etalonnage:'pei',vignette:.22,grain:0,auto:false}));}
 let hAcc=0;
 L.heure=(h)=>{if(rendu)sur(()=>rendu.heure(h));};
 L.impact=(k=.5)=>{if(rendu)sur(()=>rendu.impact(k));};
 // qualité adaptative : le gouverneur règle le palier, le jeu en tire un facteur 0.3..1
 let gouv=null;sur(()=>{gouv=fx.gouverneur&&fx.gouverneur();});
 L.facteur=()=>{try{return gouv?gouv.facteur():1}catch(e){return 1}};
 L.palier=()=>{try{return gouv?gouv.palier():5}catch(e){return 5}};
 L.sante=()=>sur(()=>K.sante&&K.sante());
 L.maj=(dt,h)=>{hAcc+=dt;if(hAcc>1){hAcc=0;L.heure(h);}};
 // pause : le son devient sourd derrière un panneau
 L.etouffer=(v)=>sur(()=>{const m=fx.mixage&&fx.mixage();m&&m.etouffer(!!v);});
 L.piece=(p)=>sur(()=>{const m=fx.mixage&&fx.mixage();m&&m.piece(p);});
 // papillons 3D (module chargé à la demande) : le papillon La Pâture, propre à La Réunion
 L.insectes=async(T,scene,sol)=>{if(L.ins)return L.ins;if(!await charge('kwelafe-fx-insectes3d.js')||!window.KwFX_INSECTES3D)return null;
  return sur(()=>{L.ins=window.KwFX_INSECTES3D.creer(fx,{THREE:T,scene,qualite:'auto',echelle:opts.echelleInsectes||1.5e-4,sol});return L.ins;});};
 // flore 3D de KwFX (module chargé à la demande) : fabrique des plantes péi, sans image ; la bibliothèque de flore choisit les espèces
 L.flore=async(T,scene)=>{if(L.fl)return L.fl;if(!await charge('kwelafe-fx-flore3d.js?v=2')||typeof fx.flore3d!=='function')return null;await charge('kwelafe-fx-flore3d-etages.js?v=1');
  return sur(()=>{L.fl=fx.flore3d({THREE:T,scene,qualite:0});return L.fl;});};
 // île vivante (KwFX V4.1, commun/kwfx-moteur/ile) : climat réunionnais (saison, altitude, côte) et effets « jus » ; opt-in, jamais copié
 L.ile=async(o={})=>{if(L.climat)return L;const B=new URL('../commun/kwfx-moteur/ile/',import.meta.url).href;
  for(const f of ['runtime.js','reunion-data.js','climat.js','juice.js']){const ok=await new Promise(r=>{const e=document.createElement('script');e.src=B+f;e.async=false;e.onload=()=>r(true);e.onerror=()=>r(false);document.head.appendChild(e);});if(!ok){rapport.manquants.push('ile/'+f);return L;}}
  sur(()=>{if(window.KwClimat)L.climat=window.KwClimat.create({graine:o.graine||974,jour:o.jour??15,heure:o.heure??7,altitude:0});
   if(window.KwJuice){L.juice=window.KwJuice.create(document.body,{zIndex:60});window.KwJuice.brancher(fx,L.juice,{correspondances:{niveau:'etoile'}});}});
  return L;};
 return L;
}
