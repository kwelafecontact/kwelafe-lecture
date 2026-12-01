// V1.5 : simulation ludique additive, sans dépendance au moteur d'effets.
const borne = (v,min,max) => Math.min(max,Math.max(min,v));
export function sol(p) {
  const a=p.agri;
  return {fertilite: Number.isFinite(a?.fertilite)?borne(a.fertilite,60,100):75,
    derniere:typeof a?.derniere==='string'?a.derniere:null, rotation:a?.rotation===true,
    pollen:a?.pollen===true};
}
export function semer(p,id) {
  const a=sol(p); a.rotation=!!a.derniere && a.derniere!==id;
  if(a.rotation) a.fertilite=borne(a.fertilite+12,60,100);
  a.pollen=false; p.agri=a; p.arrose=0;
}
export function recolter(p,id) {
  const a=sol(p); a.fertilite=borne(a.fertilite-4,60,100); a.derniere=id;
  a.pollen=false; a.rotation=false; p.agri=a;
}
export function nourrir(p) {const a=sol(p); a.fertilite=borne(a.fertilite+15,60,100); p.agri=a;}
export function bonus(p) {const a=sol(p); return Number(a.rotation && a.fertilite>=85)+Number(p.c==='vanilie' && a.pollen);}
export function stade(g) {return g>=1?'Maturité':g>=.65?'Développement':g>=.25?'Croissance':'Installation';}
export function peutPolliniser(p,g) {return p.c==='vanilie' && !sol(p).pollen && g>=.35 && g<1 && !p.mal;}
export function polliniser(p,g) {if(!peutPolliniser(p,g))return false; const a=sol(p);a.pollen=true;p.agri=a;return true;}
export function humidite(p,meteo,irrig,now) {return irrig || ['pluie','orage'].includes(meteo) || (p.arrose>0 && now-p.arrose<120000) ? 'Humide' : p.paille>now ? 'Protégé par le paillage' : ['canicule','secheresse'].includes(meteo)?'Sec':'Normal';}
