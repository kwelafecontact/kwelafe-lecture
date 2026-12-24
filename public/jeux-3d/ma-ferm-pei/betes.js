// Ma fèrm péi · Kwélafé Production : les bêtes de l'enclos, celles de la Basse-cour du Directeur d'effets.
// Modèles Blender et gestes viennent de la réserve commune (../commun/reserve/, KwFX_RESERVE) : rien n'est dessiné ici.
// Une bête ne traverse ni une autre bête, ni la case, ni la clôture ; elle tourne avant d'avancer et le pied posé ne glisse pas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// k : agrandissement. Les volailles sont montrées deux fois plus grosses que nature pour rester faciles à toucher ; la vache est un peu réduite pour l'enclos.
// L : demi-longueur du corps, r : demi-largeur, c : milieu du corps devant le pivot (mesurés sur les modèles en mouvement, unités du jeu) ; v : allure ; gestes sur place [nom, durée, part]
export const BETES = {
  poule:  { id: 'poule-rousse',    k: 2.0,  L: 0.28, r: 0.18, c: -0.03, v: 0.62, avec: [['picorer', 4.6, 0.5], ['gratter', 2.9, 0.2], ['debout', 3, 0.3]] },
  canard: { id: 'canard-barbarie', k: 1.45, L: 0.33, r: 0.19, c: 0, v: 0.40, avec: [['picorer', 4.6, 0.4], ['remuer', 2.4, 0.2], ['debout', 3, 0.4]] },
  cabri:  { id: 'chevre',          k: 1.15, L: 0.46, r: 0.20, c: 0.10, v: 0.48, avec: [['brouter', 7.6, 0.6], ['debout', 4, 0.4]] },
  vache:  { id: 'vache',           k: 0.8,  L: 0.89, r: 0.29, c: 0.12, v: 0.48, avec: [['brouter', 7.6, 0.7], ['debout', 5, 0.3]] },
};
const CASE = { x1: -15, x2: -11.75, z1: -4.75, z2: -1.25 };      // la case des bêtes, dans le coin de l'enclos
const AXE = [-1, -0.5, 0, 0.5, 1];
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Betes {
  constructor(enclos) { this.E = enclos; this.pret = false; this.R = null; }
  async charger() {
    if (!window.KwFX_RESERVE || !window.KwReserveCatalogue) throw new Error('réserve absente');
    this.R = KwFX_RESERVE.creer({ THREE, GLTFLoader, base: '../commun/reserve/' });
  }
  // une place libre pour ce corps, dans ce sens, sans toucher personne
  libre(a, x, z, cap, tous, marge = 0.06) {
    const B = BETES[a.type], s = Math.sin(cap), c = Math.cos(cap), E = this.E;
    for (const i of AXE) {
      const px = x + s * (B.c + B.L * i), pz = z + c * (B.c + B.L * i), r = B.r + marge;
      if (px - r < E.x1 || px + r > E.x2 || pz - r < E.z1 || pz + r > E.z2) return false;
      if (px + r > CASE.x1 && px - r < CASE.x2 && pz + r > CASE.z1 && pz - r < CASE.z2) return false;
      for (const o of tous) {
        if (o === a || o.cap === undefined) continue; const O = BETES[o.type], so = Math.sin(o.cap), co = Math.cos(o.cap), ox = o.cx + so * O.c, oz = o.cz + co * O.c;
        if (Math.hypot(px - ox, pz - oz) > O.L + O.r + r + 0.05) continue;
        const u = Math.max(-O.L, Math.min(O.L, (px - ox) * so + (pz - oz) * co));
        if (Math.hypot(px - ox - so * u, pz - oz - co * u) < r + O.r) return false;
      }
    }
    // et les deux bouts de chaque voisine contre toute la longueur de ce corps : le museau d'une vache passait entre deux points
    const ax = x + s * B.c, az = z + c * B.c;
    for (const o of tous) {
      if (o === a || o.cap === undefined) continue; const O = BETES[o.type];
      for (const e of [-1, 1]) { const qx = o.cx + Math.sin(o.cap) * (O.c + O.L * e) - ax, qz = o.cz + Math.cos(o.cap) * (O.c + O.L * e) - az, u = Math.max(-B.L, Math.min(B.L, qx * s + qz * c)); if (Math.hypot(qx - s * u, qz - c * u) < B.r + O.r + marge) return false; }
    }
    return true;
  }
  // une place où elle pourra se retourner sans toucher la clôture ni la case
  ample(a, x, z) {
    const B = BETES[a.type], R = B.L + B.r + Math.abs(B.c) + 0.02, E = this.E; if (x - R < E.x1 || x + R > E.x2 || z - R < E.z1 || z + R > E.z2) return false;
    return Math.hypot(Math.max(CASE.x1 - x, 0, x - CASE.x2), Math.max(CASE.z1 - z, 0, z - CASE.z2)) > R;
  }
  auHasard(a, tous) {
    const E = this.E;
    for (let i = 0; i < 80; i++) { const x = E.x1 + Math.random() * (E.x2 - E.x1), z = E.z1 + Math.random() * (E.z2 - E.z1), cap = Math.random() * 6.283; if (this.ample(a, x, z) && this.libre(a, x, z, cap, tous, i < 50 ? 0.12 : 0.02)) return { x, z, cap }; }
    return null;
  }
  // peut-elle se tourner vers ce point puis y aller tout droit ? rend l'étape, ou null
  trajet(a, x0, z0, cap, x, z, tous) {
    const d = Math.hypot(x - x0, z - z0), dir = Math.atan2(x - x0, z - z0), e0 = angle(dir - cap);
    for (let u = 0.2; u <= d + 0.19; u += 0.2) { const w = Math.min(u, d); if (!this.libre(a, x0 + Math.sin(dir) * w, z0 + Math.cos(dir) * w, dir, tous, Math.min(0.05, w * 0.08))) return null; }
    for (const e of [e0, e0 - Math.sign(e0) * 6.2832]) {      // par le plus court, sinon par l'autre côté
      let ok = true; const n = Math.max(2, Math.ceil(Math.abs(e) / 0.25)); for (let i = 1; i <= n && ok; i++) ok = this.libre(a, x0, z0, cap + e * i / n, tous, 0);
      if (ok) return { x, z, dir, d, sens: e === e0 ? 0 : Math.sign(e) };
    }
    return null;
  }
  // un but dont tout le chemin est dégagé, tout droit ou avec un détour ; rend une ou deux étapes
  destination(a, tous) {
    const E = this.E, point = () => { for (let i = 0; i < 20; i++) { const x = E.x1 + Math.random() * (E.x2 - E.x1), z = E.z1 + Math.random() * (E.z2 - E.z1); if (this.ample(a, x, z)) return [x, z]; } return null; };
    for (let n = 0; n < 60; n++) {
      const p = point(); if (!p) return null; const d = Math.hypot(p[0] - a.cx, p[1] - a.cz); if (d < (n < 30 ? 1.4 : 0.5)) continue;
      const u = this.trajet(a, a.cx, a.cz, a.cap, p[0], p[1], tous); if (!u) continue;
      if (n % 2) { const q = point(), v = q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 1 && this.trajet(a, p[0], p[1], u.dir, q[0], q[1], tous); if (v) return [u, v]; }
      return [u];
    }
    for (const d of [1.6, 0.8, 0.35]) for (const e of [0, 0.3, -0.3, 0.7, -0.7, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6]) { const k = a.cap + e, u = this.trajet(a, a.cx, a.cz, a.cap, a.cx + Math.sin(k) * d, a.cz + Math.cos(k) * d, tous); if (u) return [u]; }      // serrée contre une autre : quelques pas de côté ou droit devant suffisent souvent
    for (const d of [0.7, 0.4, 0.2]) { let ok = true; for (let u = 0.1; u <= d + 0.01 && ok; u += 0.1) ok = this.libre(a, a.cx - Math.sin(a.cap) * u, a.cz - Math.cos(a.cap) * u, a.cap, tous, 0); if (ok) return [{ x: a.cx - Math.sin(a.cap) * d, z: a.cz - Math.cos(a.cap) * d, dir: a.cap, d, recul: true }]; }      // sinon elle recule un peu, puis cherche encore
    tous.forEach(o => { if (o !== a && o.cap !== undefined && !o.but && Math.hypot(o.cx - a.cx, o.cz - a.cz) < 2.2) o.reste = Math.min(o.reste, 0.4 + Math.random()); });      // coincée : ses voisines iront faire un tour
    return null;
  }
  // prépare la bête : place tout de suite, modèle dès qu'il est lu
  poser(a, tous, scene) {
    const p = this.auHasard(a, tous) || { x: (this.E.x1 + this.E.x2) / 2 + 1, z: this.E.z2 - 1.2, cap: 0 };
    a.cx = p.x; a.cz = p.z; a.cap = p.cap; a.v = 0; a.vir = 0; a.but = null; a.reste = 0.5 + Math.random() * 3;
    const B = BETES[a.type];
    return this.R.animal(B.id, { decalage: Math.random() * 5, geste: 'debout' }).then(S => {
      const g = new THREE.Group(); S.objet.scale.multiplyScalar(B.k); g.add(S.objet); a.S = S; a.groupe = g; a.niv = null;
      S.objet.traverse(o => { if (o.isMesh) { const m = [].concat(o.material)[0]; if (m.map) m.map.anisotropy = 4; } });
      this.placer(a); scene.add(g); return a;
    });
  }
  // loin : modèle léger ; de près : modèle fin
  niveau(a, n) {
    if (a.niv === n) return; a.niv = n;
    a.S.objet.traverse(o => { if (!o.isMesh) return; let p = o; while (p && p.name !== 'moyen' && p.name !== 'loin') p = p.parent; if (p) o.visible = p.name === n; });
  }
  placer(a) { a.groupe.position.set(a.cx, 0, a.cz); a.groupe.rotation.y = a.cap; }
  maj(a, dt, tous, fin) {
    const B = BETES[a.type], S = a.S; if (!S) return;
    this.niveau(a, fin ? 'moyen' : 'loin');
    a.reste -= dt;
    if (!a.but) {
      if (a.reste <= 0) {      // on repart, ou on fait autre chose sur place
        if (Math.random() < 0.75) { const p = this.destination(a, tous); if (p) { a.but = p[0]; a.suite = p[1]; a.duree = 0; } }
        if (!a.but) this.geste(a, Math.random() < 0.5 ? 1.5 : 0);
      }
    }
    let vb = 0, wb = 0;
    if (a.but) {
      const dx = a.but.x - a.cx, dz = a.but.z - a.cz, d = Math.hypot(dx, dz), e = angle(Math.atan2(dx, dz) - a.cap); a.duree += dt;
      if (a.but.recul) { const reste = -(dx * Math.sin(a.cap) + dz * Math.cos(a.cap)); vb = -B.v * 0.45; if (reste < 0.03 || a.duree > 4) { a.but = null; vb = 0; a.reste = 0.1; } }
      else if (d < 0.12 || a.duree > 16) { a.but = a.duree > 16 ? null : a.suite; a.suite = null; a.duree = 0; if (!a.but) this.geste(a); }
      else { if (Math.abs(e) < 1.5) a.but.sens = 0; wb = a.but.sens ? a.but.sens * 1.3 : Math.max(-1.3, Math.min(1.3, e * 2.4)); vb = B.v * Math.min(1, d * 1.6 + 0.25); if (Math.abs(e) > 0.12) vb = 0; }      // presque sur place tant qu'elle n'est pas tournée vers son but
    }
    a.v += (vb - a.v) * Math.min(1, dt * 5); a.vir += (wb - a.vir) * Math.min(1, dt * 6);
    if (Math.abs(a.v) > 0.02 || Math.abs(a.vir) > 0.02) {
      const cap = a.cap + a.vir * dt, x = a.cx + Math.sin(cap) * a.v * dt, z = a.cz + Math.cos(cap) * a.v * dt;
      if (this.libre(a, x, z, cap, tous, 0)) { a.cx = x; a.cz = z; a.cap = angle(cap); a.bloc = 0; }
      else { a.bloc = (a.bloc || 0) + 1; a.v = 0; a.vir = 0; a.but = null; this.geste(a, 1.2); }
    }
    if (a.but) S.marcher((a.but.recul ? Math.min(a.v, -B.v * 0.2) : Math.max(a.v, B.v * 0.35)) / B.k, 0.25);
    S.maj(dt); this.placer(a);
  }
  geste(a, court) {      // un geste sur place, court si elle vient d'être gênée
    const L = BETES[a.type].avec; let u = Math.random(), g = L[L.length - 1];
    if (court) g = ['debout', court]; else for (const x of L) { if (u < x[2]) { g = x; break; } u -= x[2]; }
    a.S.geste(g[0], 0.35); a.reste = g[1] * (g[0] === 'debout' ? 0.6 + Math.random() * 0.8 : 1);
  }
}
