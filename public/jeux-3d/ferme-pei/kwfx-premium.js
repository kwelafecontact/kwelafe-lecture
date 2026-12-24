// Adaptateur local Fèrm Péi V1.4. Le moteur commun reste intact.
export function creerFXPremium(fx, options = {}) {
  const horloge = options.horloge || (() => performance.now());
  const vue = options.vue || (() => ({width: innerWidth, height: innerHeight}));
  const reduit = options.reduit || (() => false);
  const mobile = options.mobile || (() => false);
  const cache = options.cache || (() => false);
  const intensite = options.intensite || (() => 1);
  const facteur = options.facteur || (() => 1);   // KwFX v5.6 Gouvèrnèr : 0,3 à 1, le budget d'effets suit l'appareil
  let debut = -Infinity, cout = 0;
  const stats = {joues:0, filtres:0, erreurs:0};
  function autorise(d, poids=1) {
    if (!fx || cache()) { stats.filtres++; return false; }
    const {width,height} = vue();
    if ((d.x != null && (!Number.isFinite(d.x)||d.x<0||d.x>width)) || (d.y != null && (!Number.isFinite(d.y)||d.y<0||d.y>height))) { stats.filtres++; return false; }
    const t=horloge(); if(t-debut>=250){debut=t;cout=0;}
    const max=Math.max(2,Math.round((reduit()?3:mobile()?7:12)*Math.max(0.3,Math.min(1,Number(facteur())||1))));
    if(cout+poids>max){stats.filtres++;return false;} cout+=poids;return true;
  }
  function appel(fn){try{fn();stats.joues++;}catch(e){stats.erreurs++;}}
  function joue(nom,d={}) {
    if(reduit() && ['flash','confettis','onomatopee','aura','lignes','secousse','impact','hitstop','aberration','ralenti','plan'].includes(nom)){stats.filtres++;return;}
    if(!autorise(d))return;
    const k=Math.max(0,Math.min(1,(d.intensite??0.7)*intensite()*(reduit()?0.35:mobile()?0.75:1)));
    if(k>0)appel(()=>fx.joue(nom,{...d,intensite:k}));
  }
  function evenement(nom,d={}) {
    if(!autorise(d,2))return;
    // Les quantités réelles sont déjà affichées par le jeu, sans multiplicateur décoratif.
    const {points,...data}=d;
    appel(()=>fx.evenement(nom,data));
  }
  function action(nom,d={}) {
    const palette={semis:['poussiere',0.35],recolte:['feuilles',0.55],animal:['anneau',0.3],atelier:['etincelles',0.45],eau:['anneau',0.3]};
    if(nom==='eau'&&!reduit()&&typeof fx?.ondulation==='function'){
      if(autorise(d,3))appel(()=>fx.ondulation(d.x,d.y,{rayon:mobile()?24:36,vueDessus:true}));return;
    }
    const p=palette[nom];if(p)joue(p[0],{...d,intensite:p[1]});
  }
  function calme(){appel(()=>{try{clearTimeout(fx._eclair);fx._eclair=null;}catch(e){}const C=fx._ciel;if(C){C.eclairs=[];C.flash=0;C.impacts=[];C.cfg=null;C.reveille&&C.reveille();}});}
  function meteo(nom){if(!fx)return;appel(()=>fx.meteo(reduit()&&nom==='orage'?'pluie':nom,{force:reduit()?0.3:mobile()?0.55:0.8,vitre:false}));if(!nom||nom==='alize'||nom==='pluie')calme();sansHorizon();}
  // la ferme est vue d'en haut : le brouillard de pluie du moteur, tracé autour d'un horizon, y faisait une barre blanche en travers de l'écran
  function sansHorizon(){appel(()=>{const b=fx._brumes&&fx._brumes.devant;if(b&&b._meteo&&b.api)b.api.arreter(1);});}
  return {joue,evenement,action,meteo,calme,diagnostic:()=>({...stats})};
}
