// Papangue (busard de Maillard) : squelette, habillage des plumes (skinning) et animation, sans aucune dépendance à three.js.
// Les données (maillage, os, poids) viennent de Blender (papangue-data.js). Le repère est celui de Blender : avant = -Y, haut = +Z, gauche = +X.
// La sortie est convertie en repère three.js (avant = +Z, haut = +Y) et mise à l'échelle par `sc`.
const D2R = Math.PI / 180, r = x => x * D2R, PI2 = Math.PI * 2;
const mod1 = t => t - Math.floor(t);
const uw = t => { t = mod1(t); return t < .38 ? .5 * t / .38 : .5 + .5 * (t - .38) / .62; };   // descente rapide (38 %), remontée lente
const stroke = t => Math.cos(PI2 * uw(t));
const sv = (t, h = .004) => (stroke(t + h) - stroke(t - h)) / (2 * h);
let VM = 0; for (let i = 0; i < 200; i++) VM = Math.max(VM, Math.abs(sv(i / 200)));
const drive = t => Math.max(-1, Math.min(1, -sv(t) / VM));   // > 0 quand l'aile descend : le bout des plumes se relève

const dec = (s, C) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new C(u.buffer); };
function mul4(o, a, b) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + a[i * 4 + 3] * b[12 + j]; }
function invRigid(m) { const o = new Float64Array(16); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = m[j * 4 + i]; for (let i = 0; i < 3; i++) o[i * 4 + 3] = -(o[i * 4] * m[3] + o[i * 4 + 1] * m[7] + o[i * 4 + 2] * m[11]); o[15] = 1; return o; }
function poseMat(o, x, y, z, tx, ty, tz) {   // rotation Euler XYZ de Blender (Rz·Ry·Rx) puis translation locale
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  o[0] = cz * cy; o[1] = cz * sy * sx - sz * cx; o[2] = cz * sy * cx + sz * sx; o[3] = tx;
  o[4] = sz * cy; o[5] = sz * sy * sx + cz * cx; o[6] = sz * sy * cx - cz * sx; o[7] = ty;
  o[8] = -sy; o[9] = cy * sx; o[10] = cy * cx; o[11] = tz; o[12] = 0; o[13] = 0; o[14] = 0; o[15] = 1;
}

export function creerCoeur(D) {
  const nb = D.bones.length, nv = D.nv, par = D.bones.map(b => b[1]), bi = {};
  D.bones.forEach((b, i) => bi[b[0]] = i);
  const rest = D.bones.map(b => Float64Array.from(b[2])), inv = rest.map(invRigid);
  const loc = rest.map((m, i) => { if (par[i] < 0) return m; const o = new Float64Array(16); mul4(o, inv[par[i]], m); return o; });
  const W = rest.map(() => new Float64Array(16)), S = new Float64Array(nb * 16), P = new Float64Array(16), T1 = new Float64Array(16), T2 = new Float64Array(16);
  const rot = new Float64Array(nb * 3), lc = new Float64Array(nb * 3);
  // maillage au repos
  const sc0 = D.sc, ip = dec(D.pos, Int16Array), restPos = new Float32Array(nv * 3), ino = dec(D.nrm, Int8Array), restN = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) { restPos[i] = ip[i] * sc0; restN[i] = ino[i] / 127; }
  const sk = dec(D.sk, Uint8Array), wt = dec(D.wt, Uint8Array), idx = dec(D.idx, Uint16Array);
  const col8 = { M: dec(D.colM, Uint8Array), F: dec(D.colF, Uint8Array) };
  const lut = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; lut[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
  function couleurs(femelle) { const a = femelle ? col8.F : col8.M, o = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) o[i] = lut[a[i]]; return o; }

  function squelette() {
    for (let b = 0; b < nb; b++) {
      poseMat(P, rot[b * 3], rot[b * 3 + 1], rot[b * 3 + 2], lc[b * 3], lc[b * 3 + 1], lc[b * 3 + 2]);
      mul4(T1, loc[b], P);
      if (par[b] < 0) W[b].set(T1); else mul4(W[b], W[par[b]], T1);
      mul4(T2, W[b], inv[b]); S.set(T2, b * 16);
    }
  }
  function habiller(pos, nrm, sc) {   // sortie en repère three.js : (x, z, -y)
    for (let i = 0; i < nv; i++) {
      const x = restPos[i * 3], y = restPos[i * 3 + 1], z = restPos[i * 3 + 2], nx = restN[i * 3], ny = restN[i * 3 + 1], nz = restN[i * 3 + 2];
      let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
      for (let k = 0; k < 3; k++) {
        const w = wt[i * 3 + k]; if (!w) continue; const f = w / 255, o = sk[i * 3 + k] * 16;
        px += f * (S[o] * x + S[o + 1] * y + S[o + 2] * z + S[o + 3]);
        py += f * (S[o + 4] * x + S[o + 5] * y + S[o + 6] * z + S[o + 7]);
        pz += f * (S[o + 8] * x + S[o + 9] * y + S[o + 10] * z + S[o + 11]);
        qx += f * (S[o] * nx + S[o + 1] * ny + S[o + 2] * nz);
        qy += f * (S[o + 4] * nx + S[o + 5] * ny + S[o + 6] * nz);
        qz += f * (S[o + 8] * nx + S[o + 9] * ny + S[o + 10] * nz);
      }
      pos[i * 3] = px * sc; pos[i * 3 + 1] = pz * sc; pos[i * 3 + 2] = -py * sc;
      const l = 1 / (Math.hypot(qx, qy, qz) || 1);
      nrm[i * 3] = qx * l; nrm[i * 3 + 1] = qz * l; nrm[i * 3 + 2] = -qy * l;
    }
  }

  // ---------- Index des os ----------
  const q2 = f => [f('L'), f('R')];
  const AU = q2(s => bi['arm_u_' + s]), AF = q2(s => bi['arm_f_' + s]), AH = q2(s => bi['arm_h_' + s]), LEG = q2(s => bi['leg_' + s]);
  const PA = q2(s => Array.from({ length: 9 }, (_, i) => bi['p' + i + 'a_' + s])), PB = q2(s => Array.from({ length: 9 }, (_, i) => bi['p' + i + 'b_' + s]));
  const SA = q2(s => Array.from({ length: 11 }, (_, i) => bi['s' + i + 'a_' + s])), SB = q2(s => Array.from({ length: 11 }, (_, i) => bi['s' + i + 'b_' + s]));
  const TA = Array.from({ length: 11 }, (_, i) => bi['t' + i + 'a']), TB = Array.from({ length: 11 }, (_, i) => bi['t' + i + 'b']);
  const BODY = bi.body, HEAD = bi.head, TAIL = bi.tail;

  // ---------- Poses (mêmes valeurs que les clips « Battement » et « Plane » de Blender) ----------
  function poseFlap(t, R, L) {
    const th = tt => r(6 + 34 * stroke(tt)), g = .5 - .5 * Math.sin(PI2 * uw(t - .12));
    for (let q = 0; q < 2; q++) {
      const s = q ? -1 : 1, au = th(t), af = .85 * th(t - .06), ah = .65 * th(t - .12);
      R[AU[q] * 3] = au; R[AF[q] * 3] = af - au; R[AH[q] * 3] = ah - af;
      for (let i = 0; i < 9; i++) { const dr = drive(t - .12 - .012 * i); R[PA[q][i] * 3] = r(5) * dr; R[PA[q][i] * 3 + 2] = -(i - 4) * r(2.6) * g * s; R[PB[q][i] * 3] = r(20) * dr * (.7 + .04 * i); }
      for (let k = 0; k < 11; k++) { const dr = drive(t - .06 - .008 * k); R[SA[q][k] * 3] = r(3) * dr; R[SB[q][k] * 3] = r(13) * dr; }
    }
    const ub = Math.sin(PI2 * uw(t));
    L[BODY * 3 + 2] = .012 * ub; R[BODY * 3] = r(-3) * ub; R[HEAD * 3] = r(2.5) * ub; R[TAIL * 3] = r(-4) * ub;
    const g2 = .5 - .5 * Math.sin(PI2 * uw(t - .1));
    for (let k = 0; k < 11; k++) { const dr = drive(t - .1 - .01 * Math.abs(k - 5)); R[TA[k] * 3] = r(2) * dr; R[TA[k] * 3 + 2] = (k - 5) * r(1) * (.5 + .5 * g2); R[TB[k] * 3] = r(9) * dr; }
  }
  function poseGlide(t, R, L) {
    const w = PI2 * t, sn = Math.sin;
    R[BODY * 3] = r(-1.5) * sn(w + 1); R[BODY * 3 + 1] = r(3) * sn(w); L[BODY * 3 + 2] = .004 * sn(2 * w);
    for (let q = 0; q < 2; q++) {
      const s = q ? -1 : 1, ph = q ? 1.3 : 0;
      const au = r(11) + r(1.2) * sn(2 * w + ph), af = r(9) + r(1.5) * sn(2 * w + ph + .5), ah = r(6) + r(2) * sn(2 * w + ph + 1);
      R[AU[q] * 3] = au; R[AF[q] * 3] = af - au; R[AH[q] * 3] = ah - af;
      for (let i = 0; i < 9; i++) { R[PA[q][i] * 3] = r(2) * sn(2 * w + ph + .5 * i); R[PA[q][i] * 3 + 2] = -(i - 4) * r(3.2) * (.7 + .3 * sn(w + .4)) * s; R[PB[q][i] * 3] = r(4) + r(5.5 + .4 * i) * sn(2 * w + ph + .55 * i); }
      for (let k = 0; k < 11; k++) { R[SA[q][k] * 3] = r(1) * sn(3 * w + ph + .6 * k); R[SB[q][k] * 3] = r(3) + r(3) * sn(3 * w + ph + .6 * k + .3); }
    }
    R[TAIL * 3] = r(2) + r(3) * sn(2 * w + .5); R[TAIL * 3 + 2] = r(5) * sn(w + 2);
    for (let k = 0; k < 11; k++) { R[TA[k] * 3] = r(1.5) * sn(2 * w + .35 * k); R[TA[k] * 3 + 2] = (k - 5) * r(1.2) * (.6 + .4 * sn(2 * w)); R[TB[k] * 3] = r(4) * sn(2 * w + .35 * k + .4); }
    R[HEAD * 3] = r(6) + r(2) * sn(w + .8); R[HEAD * 3 + 2] = r(10) * sn(w + 1.2);
  }
  function posePerch(t, mk, ph, R, L) {   // posé : ailes repliées contre le flanc, pattes dressées, marche
    for (let q = 0; q < 2; q++) {
      const s = q ? -1 : 1;
      R[AU[q] * 3 + 2] = s * r(75); R[AF[q] * 3 + 2] = s * r(-150); R[AH[q] * 3 + 2] = s * r(150);   // ailes rabattues vers l'arrière
      R[LEG[q] * 3] = r(-70) + Math.sin(ph + q * Math.PI) * mk * r(28);
    }
    R[BODY * 3] = r(-20); R[BODY * 3 + 1] = Math.sin(ph) * mk * .12; L[BODY * 3 + 2] = Math.abs(Math.sin(ph)) * mk * .008;
    R[TAIL * 3] = r(-12); R[HEAD * 3] = r(20) + r(1.5) * Math.sin(t * 2);
  }

  // ---------- Animateur : mélange vol plané / battement / posé ----------
  const n3 = nb * 3, rg = new Float64Array(n3), lg = new Float64Array(n3), rf = new Float64Array(n3), lf = new Float64Array(n3), rp = new Float64Array(n3), lp = new Float64Array(n3);
  const TUCK = 60;
  let time = 0, ft = 0, wF = 0, wP = 0;
  function animer(dt, E) {
    E = E || {}; const bat = E.bat || 0; time += dt;
    const tF = bat > .3 ? .55 + .45 * Math.min(1, bat) : 0; wF += (tF - wF) * Math.min(1, dt * 6);
    wP += ((E.pose ? 1 : 0) - wP) * Math.min(1, dt * 7);
    ft += dt * (1.1 + .9 * bat);
    rg.fill(0); lg.fill(0); poseGlide(mod1(time * .5), rg, lg);
    for (let q = 0; q < 2; q++) rg[LEG[q] * 3] = r(TUCK);   // pattes repliées en vol
    const uF = wF > .01, uP = wP > .01;
    if (uF) { rf.fill(0); lf.fill(0); poseFlap(mod1(ft), rf, lf); for (let q = 0; q < 2; q++) rf[LEG[q] * 3] = r(TUCK); }
    if (uP) { rp.fill(0); lp.fill(0); posePerch(time, E.marche || 0, E.pas || 0, rp, lp); }
    for (let i = 0; i < n3; i++) {
      let a = uF ? rg[i] * (1 - wF) + rf[i] * wF : rg[i], b = uF ? lg[i] * (1 - wF) + lf[i] * wF : lg[i];
      if (uP) { a = a * (1 - wP) + rp[i] * wP; b = b * (1 - wP) + lp[i] * wP; }
      rot[i] = a; lc[i] = b;
    }
    // chasse : piqué (ailes repliées vers l'arrière) et serres sorties vers l'avant pour saisir la proie
    const pq = E.pique || 0, sr = E.serres || 0;
    if (pq > .01 || sr > .01) for (let q = 0; q < 2; q++) {
      const s = q ? -1 : 1;
      rot[AU[q] * 3 + 2] += s * r(58) * pq; rot[AF[q] * 3 + 2] += s * r(-112) * pq; rot[AH[q] * 3 + 2] += s * r(112) * pq;
      rot[LEG[q] * 3] += (r(-62) - rot[LEG[q] * 3]) * sr;
    }
    squelette();
  }
  function poserDirect(R, L) { rot.set(R); lc.set(L); squelette(); }
  return { nv, nt: D.nt, nb, bi, idx, restPos, couleurs, habiller, animer, poserDirect, squelette, rot, lc, poseFlap, poseGlide, posePerch };
}
