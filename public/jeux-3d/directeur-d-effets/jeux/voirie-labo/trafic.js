/* Les conducteurs du labo (25 décembre 2026) : voies relevées de la zone, règles de KwFX Trafic, véhicules et conducteurs du labo Véhicules. ?trafic=0 coupe. */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export async function creerTrafic({ THREE, scene, Z, jaures, petit, sonOui }) {
  const K = window.KwFX_VEHICULES, Oc = window.KwFX_OCCUPANTS, T = window.KwFX_TRAFIC; if (!K || !Oc || !T) return null;
  const lig = (P, s) => { for (let i = 1; i < P.length; i++) if (s <= P[i][0]) { const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * Math.max(0, (s - a[0]) / (b[0] - a[0])); } return P[P.length - 1][1]; };
  const voies = [];
  if (!jaures && Z.D.sens) Z.D.sens.forEach(S => { const p = []; for (let s = Z.debut + 3; s <= Z.fin - 3; s += 4) { const q = Z.point(s, lig(S.o, s)); p.push([q[0], q[2]]); } if (S.sens < 0) p.reverse(); voies.push({ id: S.nom, p, v: 50, rang: 1 }); });
  (Z.D.sens_rues || []).forEach(s => { const rond = /anneau/i.test(s.nom), parking = /parking|contre-all/i.test(s.nom); voies.push({ id: s.nom, p: s.p, rond, v: rond ? 30 : parking ? 20 : 50, rang: rond ? 1 : parking ? 5 : 3 }); });
  if (!voies.length) return null;
  const M = T.monde(voies, { graine: 1 + (Date.now() % 97) });
  const choix = ['citadine', 'compacte', 'suv', 'fourgonnette', 'pickup', 'citadine', 'compacte', 'fourgon', 'taxi', 'moto-roadster', 'citadine', 'suv'], couleurs = ['zoizo', 'kann', 'basalte', 'letchi', 'lagon', 'zoizo'];
  const ids = [...new Set(choix)].filter(i => K.VEHICULES[i]);
  const base = '../vehicules-labo/modeles/', q = { THREE, GLTFLoader, base };
  const [modeles, gens] = await Promise.all([K.charger({ ...q, ids }), Oc.charger(q)]);
  const P = K.creer({ THREE, scene, modeles, qualite: petit ? 0 : 1 }), O = Oc.creer({ THREE, scene, gens, vehicules: P, max: 40, sol: (x, z) => Z.hauteur(x, z) || 0 });
  const N = jaures ? (petit ? 8 : 10) : petit ? 9 : 14, autos = [];
  for (let i = 0; i < N; i++) {
    const id = ids.includes(choix[i % choix.length]) ? choix[i % choix.length] : ids[0], c = K.cotes(id), a = M.ajouter({ lg: c.longueur, la: c.largeur });
    const v = P.ajouter(id, { couleur: id === 'taxi' ? undefined : couleurs[i % couleurs.length], forme: K.tirage(id, i) });
    const k = K.habitacle(id).places.findIndex(x => x[4]); if (k >= 0) O.asseoir(v, k, { graine: 7 + i * 5 });
    autos.push({ a, v, y: null });
  }
  const SF = {}; let klax = null, tk = 0;
  const son = () => { if (!klax) klax = new Audio('../vehicules-labo/sons/klaxon.mp3'); return klax; };
  function hauteur(x, z, ancien) { const h = Z.hauteur(x, z); return h == null ? (ancien == null ? 0 : ancien) : h; }
  function maj(dt, cam, moi) {
    if (dt > 0) M.pas(dt, moi ? [moi] : []);
    tk -= dt;
    for (const o of autos) {
      const a = o.a, v = o.v; v.visible = a.actif; if (!a.actif) continue;
      const s = Math.sin(a.cap), c = Math.cos(a.cap), e = Math.max(1, a.lg * .32), y1 = hauteur(a.x + s * e, a.z + c * e, o.y), y2 = hauteur(a.x - s * e, a.z - c * e, o.y);
      o.y = (y1 + y2) / 2; v.tours += Math.hypot(a.x - v.x, a.z - v.z) < 3 ? a.v * dt / .32 : 0;
      v.x = a.x; v.z = a.z; v.y = o.y; v.cap = a.cap; v.pente = Math.atan2(y1 - y2, 2 * e); v.frein = a.frein ? 1 : 0; v.cligno = a.cligno;
      if (a.klaxon && moi && tk <= 0 && sonOui()) { const d = Math.hypot(moi.x - a.x, moi.z - a.z); if (d < 40) { const k = son(); k.volume = Math.max(.1, .6 * (1 - d / 40)); k.currentTime = 0; k.play().catch(() => {}); tk = 3; } }
    }
    O.maj(dt, cam); P.maj(dt, cam);
  }
  return { monde: M, parc: P, autos, maj, regler: q => P.regler(q), montrer: v => { P.groupe.visible = v; if (O.groupe) O.groupe.visible = v; } };
}
