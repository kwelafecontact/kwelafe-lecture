// Fèrm Péi : l'âme de chaque villageois.
// Chaque villageois est un petit agent autonome : un caractère (traits fixes, propres à lui), des besoins (faim, fatigue),
// des sentiments (peur, joie, tristesse, colère) qui réagissent à ce qui se passe (orage, cyclone, fête, vol, kaz cassée, marché, culte)
// et des souvenirs récents. Ses sentiments changent ses choix (se cacher, se reposer, aller danser), sa vitesse, ses paroles.
// Ce n'est pas un modèle de langage en ligne : tout tourne dans le navigateur, sans réseau. (Les textes créoles sont à valider.)
const h = (id, k) => { const x = Math.sin(id * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const TRAITS = ['courage', 'sociable', 'travailleur', 'fetard', 'pieux', 'gourmand'];
const CARACTERES = [
  [t => t.courage > 0.7, 'brave'], [t => t.courage < 0.3, 'peureux'], [t => t.fetard > 0.7, 'fêtard'], [t => t.travailleur > 0.7, 'bosseur'],
  [t => t.sociable > 0.7, 'bavard'], [t => t.pieux > 0.7, 'pieux'], [t => t.gourmand > 0.7, 'gourmand'],
];
export function creerAme(id) {
  const traits = {}; TRAITS.forEach((k, i) => { traits[k] = 0.15 + 0.8 * h(id + 1, i); });
  const car = CARACTERES.find(([f]) => f(traits)); 
  return { traits, caractere: car ? car[1] : 'tranquille', emo: { peur: 0, joie: 0.55, tristesse: 0, colere: 0, fatigue: 0.15, faim: 0.2 }, souvenirs: [], dernier: null, cd: 0, bulleCd: 6 + h(id, 9) * 20 };
}
const clamp = x => Math.max(0, Math.min(1, x));
export function souvenir(a, txt, poids = 0.6) { a.souvenirs.unshift({ txt, poids, t: 0 }); if (a.souvenirs.length > 5) a.souvenirs.pop(); }
// monde : { orage, cyclone, pluie, fete, nuit, marche, culte, volRecent, kazCassee, dort, travaille, mange, entoure }
export function majAme(a, monde, dt) {
  const e = a.emo, T = a.traits, c = T.courage;
  // la peur monte avec l'orage (surtout) et le cyclone, selon le courage ; elle retombe vite à l'abri
  const menace = (monde.cyclone ? 1 : 0) + (monde.orage ? 0.55 : 0) + (monde.volRecent ? 0.6 : 0);
  e.peur = clamp(e.peur + (menace * (1.15 - c) * 0.22 - (menace ? 0 : 0.12)) * dt);
  if (monde.abrite && !monde.cyclone) e.peur = clamp(e.peur - 0.05 * dt);
  // la joie : fêtes, marché, église, amis, danse ; baisse avec la peur, la fatigue et les malheurs
  const gain = (monde.fete ? 0.16 * (0.5 + T.fetard) : 0) + (monde.marche ? 0.05 : 0) + (monde.culte ? 0.04 * (0.4 + T.pieux) : 0) + (monde.entoure ? 0.03 * T.sociable : 0) + (monde.danse ? 0.12 : 0);
  e.joie = clamp(e.joie + (gain - 0.012 - e.peur * 0.1 - e.fatigue * 0.01 - e.tristesse * 0.02) * dt);
  e.tristesse = clamp(e.tristesse + ((monde.kazCassee ? 0.06 : 0) + (monde.volRecent ? 0.04 : 0) + (monde.cyclone ? 0.03 : 0) - 0.02 - e.joie * 0.02) * dt);
  e.colere = clamp(e.colere + ((monde.volRecent ? 0.1 : 0) - 0.04) * dt);
  // besoins : la fatigue vient du travail et de la nuit éveillée, la faim avec le temps (les gourmands plus vite)
  e.fatigue = clamp(e.fatigue + ((monde.travaille ? 0.006 * (1.2 - T.travailleur * 0.4) : 0.0015) - (monde.dort ? 0.05 : 0) - (monde.repos ? 0.02 : 0)) * dt);
  e.faim = clamp(e.faim + (0.0035 * (0.7 + T.gourmand * 0.6) - (monde.mange ? 0.08 : 0)) * dt);
}
const LIB = { peur: ['😨', 'a peur'], joie: ['😄', 'est heureux'], tristesse: ['😢', 'est triste'], colere: ['😠', 'est en colère'], fatigue: ['😴', 'est fatigué'], faim: ['🍽️', 'a faim'] };
export function dominante(a) {
  const e = a.emo; let best = null, bv = 0.55;
  for (const k of ['peur', 'colere', 'tristesse', 'faim', 'fatigue', 'joie']) if (e[k] > bv) { best = k; bv = e[k]; }
  return best ? { k: best, ic: LIB[best][0], txt: LIB[best][1], v: bv } : { k: 'calme', ic: '🙂', txt: 'est tranquille', v: 0 };
}
// ce que dit le villageois quand un sentiment l'envahit (créole : à valider avec l'orthographe de l'Académie)
export const PAROLES_EMO = {
  peur: ['Mon bondié, sa i fé pèr !', 'Mi res la kaz, mi sort pa !', 'Sa lé for, i fo mète a l’abri !'],
  joie: ['Zordi nou lé kontan !', 'Ala in bon moman, nou la fèt !', 'Mi ladi : la vi lé bèl !'],
  tristesse: ['Mon pov kaz… nou va répar ali.', 'Sa fé mal o kèr.', 'Pa fasil mé nou i tienbo.'],
  colere: ['Lé voler ! Mi lé fâshé !', 'Mi artrouv ali, mi ladi aou !'],
  fatigue: ['Mi lé fatigé, mi koz in ti sièsta.', 'Mon ke i tonm, mi repoz in pé.'],
  faim: ['Mi gingn fin, mi ral in bon kari !', 'Mon vant i gronde !'],
};
// coup de main pour le Maître d'œuvre et iakwfx : l'ambiance du village
export function climat(ames) {
  const n = ames.length || 1, s = { peur: 0, joie: 0, tristesse: 0, fatigue: 0, faim: 0, n: ames.length };
  for (const a of ames) for (const k of Object.keys(s)) if (k !== 'n') s[k] += (a.emo[k] || 0) / n;
  s.humeur = s.joie > 0.65 ? 'en fête' : s.peur > 0.5 ? 'inquiet' : s.tristesse > 0.4 ? 'abattu' : s.fatigue > 0.65 ? 'épuisé' : 'paisible';
  return s;
}
// le Maître d'œuvre ne demande pas de travail à quelqu'un de terrorisé, épuisé ou en pleine fête
export const disponible = a => !a || (a.emo.peur < 0.55 && a.emo.fatigue < 0.9 && a.emo.joie < 0.97);
