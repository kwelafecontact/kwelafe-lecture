// L'heure du jeu, sous la petite carte (31 déc. 2026, demande de KWélafé). Elle montre l'horloge de calendrier.js, la seule du jeu : la lumière, la rue et les cloches la suivent aussi.
export const lire=h=>{const m=Math.floor(h*60+1e-6),a=Math.floor(m/60)%24;return String(a).padStart(2,'0')+' h '+String(m%60).padStart(2,'0')};
/** el : où l'écrire ; HOR : l'horloge ; dire(texte) : prévenu quand l'affichage change */
export function creerAffichage(el,HOR,dire){let vu='';const H={get heure(){return HOR.h},texte:()=>HOR.jour().court+' '+lire(HOR.h),maj(dt){HOR.avance(dt);H.ecrire()},ecrire(){const s=H.texte();if(s!==vu){vu=s;el.textContent=s;if(dire)dire(s)}}};return H}
