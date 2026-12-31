// L'heure du jeu, sous la petite carte (31 déc. 2026, demande de KWélafé). « Matin », « Midi », « Soir » et « Nuit » donnent l'heure de départ, puis les minutes passent comme dans la vraie vie.
// La lumière, elle, ne change qu'avec le bouton : l'heure s'arrête donc à la fin du moment choisi, elle ne montre jamais midi sous un ciel de nuit.
export const FIN=[10.98,16.98,19.23,29.48]; // jusqu'où va chaque moment : 10 h 59, 16 h 59, 19 h 14, 5 h 29
export const heureDe=(debut,ecoule,i)=>Math.min(debut+ecoule/3600,FIN[i])%24;
export const lire=h=>{const m=Math.floor(h*60+1e-6),a=Math.floor(m/60)%24;return String(a).padStart(2,'0')+' h '+String(m%60).padStart(2,'0')};
export function creerHorloge(el,HEURES){let i=0,t=0,vu='';const H={get heure(){return heureDe(HEURES[i][1],t,i)},texte:()=>lire(H.heure),choisir(k){if(k!==i||!vu){i=k;t=0}H.ecrire()},maj(dt){t+=dt;H.ecrire()},ecrire(){const s=H.texte();if(s!==vu){vu=s;el.textContent=s}}};return H}
