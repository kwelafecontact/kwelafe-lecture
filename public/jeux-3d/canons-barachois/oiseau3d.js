/* KwFX Oiseau 3D : paille-en-queue (Phaethon) articulé, rendu par le moteur 3D du jeu (éclairé par le soleil, la lune et l'environnement).
   Remplace l'ancienne image à cinq cadres. Tout est procédural, sans asset ni apprentissage :
   - ailes en chaîne de segments (épaule, coude, poignet) : l'onde du battement part de l'épaule et arrive en retard au bout de l'aile ;
     battement asymétrique (descente plus rapide que la remontée), aile qui se replie un peu en remontant, plume de bout qui fléchit ;
   - corps qui monte à la descente des ailes, tangage selon la trajectoire réelle, roulis dans les virages, lacet continu quand il change de cap ;
   - deux longs brins de queue qui traînent derrière avec un ressort (retard et flottement) : la signature du paille-en-queue ;
   - plongeon : ailes repliées vers l'arrière, corps vertical ; fuite : battements rapides et montée.
   La finesse s'adapte au profil KwFX : moins de segments d'aile en profil économique, plus en profil ultra.
   Corps : 1 unité de long, tourné vers +x ; les ailes s'ouvrent selon ±z. */

const TAU = Math.PI * 2;
const SEGMENTS = { eco: 5, equilibre: 7, eleve: 9, ultra: 12, auto: 8 };

function texAile(THREE) { // blanc près du corps, gris puis noir au bout (primaires), nervures de plumes
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#fbfbf8'); g.addColorStop(0.5, '#f1f2f1'); g.addColorStop(0.72, '#9ea3a8'); g.addColorStop(0.82, '#2a2c30'); g.addColorStop(1, '#141518');
  x.fillStyle = g; x.fillRect(0, 0, 256, 64);
  x.globalAlpha = 0.18; x.strokeStyle = '#4a5058'; x.lineWidth = 1; for (let i = 0; i < 26; i++) { const a = 150 + i * 4; x.beginPath(); x.moveTo(a, 0); x.lineTo(a - 18, 64); x.stroke(); }
  x.globalAlpha = 0.35; const b = x.createLinearGradient(0, 40, 0, 64); b.addColorStop(0, 'rgba(120,130,140,0)'); b.addColorStop(1, 'rgba(120,130,140,.5)'); x.fillStyle = b; x.fillRect(0, 40, 256, 24);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** THREE, profil : 'eco' | 'equilibre' | 'eleve' | 'ultra' | 'auto'. Rend { grp, vie, orienter, ordre, dispose, etat }. */
export function creerOiseau3D(THREE, opts = {}) {
  const N = Math.max(4, SEGMENTS[opts.profil] || SEGMENTS.auto - (opts.petit ? 2 : 0)), ORDRE = opts.ordre == null ? 1.5 : opts.ordre;
  const grp = new THREE.Group(), tang = new THREE.Group(), lacet = new THREE.Group(), roul = new THREE.Group(); grp.add(tang); tang.add(lacet); lacet.add(roul); grp.visible = false;
  const mat = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.55, metalness: 0.0, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true }, o));
  const mBlanc = mat({ color: 0xf6f6f2, roughness: 0.5 }), mBec = mat({ color: 0xf0a41c, roughness: 0.4 }), mNoir = mat({ color: 0x15151a, roughness: 0.3 }), mQueue = mat({ color: 0xffffff, roughness: 0.6 });
  const tAile = texAile(THREE), mAile = mat({ map: tAile, roughness: 0.62 });
  const mesh = (g, m, ordre) => { const o = new THREE.Mesh(g, m); o.renderOrder = ORDRE + ordre; o.frustumCulled = false; return o; };

  // corps : ellipsoïde allongé, tête, masque noir sur l'œil, bec jaune-orangé
  const corps = mesh(new THREE.SphereGeometry(0.5, 20, 14), mBlanc, 0.02); corps.scale.set(0.52, 0.15, 0.15); roul.add(corps);
  const poitrine = mesh(new THREE.SphereGeometry(0.5, 14, 10), mBlanc, 0.021); poitrine.scale.set(0.28, 0.17, 0.16); poitrine.position.set(0.2, -0.01, 0); roul.add(poitrine);
  const tete = mesh(new THREE.SphereGeometry(0.1, 16, 12), mBlanc, 0.03); tete.position.set(0.5, 0.04, 0); roul.add(tete);
  for (const s of [-1, 1]) { const m = mesh(new THREE.SphereGeometry(0.05, 10, 8), mNoir, 0.035); m.scale.set(1.5, 0.55, 0.5); m.position.set(0.53, 0.062, s * 0.08); roul.add(m); }
  const bec = mesh(new THREE.ConeGeometry(0.036, 0.19, 10), mBec, 0.032); bec.rotation.z = -Math.PI / 2; bec.position.set(0.66, 0.03, 0); roul.add(bec);
  const queueCourte = mesh(new THREE.ConeGeometry(0.08, 0.22, 8), mBlanc, 0.01); queueCourte.rotation.z = Math.PI / 2; queueCourte.scale.set(1, 1, 0.35); queueCourte.position.set(-0.57, 0.01, 0); roul.add(queueCourte);

  // brins de queue : deux rubans de 9 points, ressort de retard
  const QN = 9, brins = [0, 1].map(k => { const pos = new Float32Array(QN * 2 * 3), idx = []; for (let i = 0; i < QN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); const m = mesh(g, mQueue, 0.005); roul.add(m); return { g, pos, m, ly: new Float32Array(QN), lz: new Float32Array(QN), dz: k ? 0.014 : -0.014, dy: k ? -0.01 : 0.012 }; });

  // ailes : deux rubans de N segments, recalculés à chaque image (quelques dizaines de sommets)
  const ailes = [-1, 1].map(cote => { const pos = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= N; i++) { uv[i * 4] = i / N; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / N; uv[i * 4 + 3] = 1; }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = mesh(g, mAile, 0); roul.add(m); return { cote, g, pos, m }; });

  const E = { t: 0, phi: Math.random() * TAU, amp: 0.15, freq: 0, repli: 0, yaw: 0.55, yawCible: 0.55, pitch: 0, roll: 0, vx: 0, vy: 0, bob: 0, ailePx: 0, flaps: 0, derniereCoup: 0, dernierRepli: 0 };
  const demi = 0.98;
  // forme du battement : descente plus rapide que la remontée
  const batt = p => Math.cos(p + 0.42 * Math.sin(p));

  function majAiles(amp, repli, plane) {
    const open = 1 - 0.55 * repli;
    for (const w of ailes) {
      let px = 0.06, py = 0.07, pz = w.cote * 0.06, o = 0;
      for (let i = 0; i <= N; i++) {
        const s = i / N, ds = (demi * open) / N;
        const lag = 0.95 * Math.pow(s, 1.25), fl = batt(E.phi - lag);
        const plie = repli, dih = 0.16 + 0.1 * s * (plane ? 1 : 0), // dièdre léger en vol plané
              th = (1 - plie) * (amp * 0.95 * fl * (0.22 + 0.78 * s) + dih * (1 - amp * 0.4)) + plie * (-0.15 - 0.2 * s);
        const sweep = 0.1 * s + plie * 0.95 * s + (1 - plie) * 0.06 * Math.sin(E.phi - lag) * amp;
        if (i > 0) { px -= sweep * ds * (i > 0 ? 1 : 0); py += Math.sin(th) * ds; pz += w.cote * Math.cos(th) * ds; }
        const chord = (0.46 - 0.3 * Math.pow(s, 1.3) + (s > 0.78 ? -0.04 : 0)) * (1 - 0.35 * plie * s), flex = (0.05 + 0.1 * s) * amp * (fl - 0.2) * -0.35 - plie * 0.08 * s;
        const fl_ = i * 6;
        w.pos[fl_] = px + chord * 0.36; w.pos[fl_ + 1] = py; w.pos[fl_ + 2] = pz;
        w.pos[fl_ + 3] = px - chord * 0.64; w.pos[fl_ + 4] = py + flex; w.pos[fl_ + 5] = pz;
        if (i === N) { E.ailePx = Math.abs(py); }
      }
      w.g.attributes.position.needsUpdate = true;
    }
  }

  function majQueue(dt, vyLoc, vit) {
    for (const b of brins) {
      for (let i = 0; i < QN; i++) {
        const s = i / (QN - 1), k = Math.min(1, dt * (16 - 10 * s)), cible = -vyLoc * 0.09 * s * s + Math.sin(E.t * 5.5 + s * 3 + b.dz * 90) * 0.012 * s * (0.3 + Math.min(1, vit * 0.9));
        b.ly[i] += (cible - b.ly[i]) * k; b.lz[i] += ((i ? Math.sin(E.t * 3.2 + s * 2.5) * 0.02 * s : 0) - b.lz[i]) * k;
        const x = -0.6 - s * 1.25, y = b.dy * (1 - s * 0.5) + b.ly[i], z = b.dz * (1 + s * 0.8) + b.lz[i], w = 0.012 * (1 - 0.65 * s) + 0.003;
        const o = i * 6; b.pos[o] = x; b.pos[o + 1] = y + w; b.pos[o + 2] = z; b.pos[o + 3] = x; b.pos[o + 4] = y - w; b.pos[o + 5] = z;
      }
      b.g.attributes.position.needsUpdate = true;
    }
  }

  /** dt ; p : { vx, vy (px/s, y vers le bas), dir (±1), mode : 'vol' | 'plane' | 'plonge' | 'remonte' | 'fuite', echelle (px du corps) }.
      Anime l'oiseau d'après son mouvement réel : il n'y a aucune pose imposée. */
  function vie(dt, p) {
    dt = Math.min(dt, 0.05); E.t += dt;
    // vitesse lissée
    const kv = Math.min(1, dt * 7); E.vx += (p.vx - E.vx) * kv; E.vy += (p.vy - E.vy) * kv;
    const vit = Math.hypot(E.vx, E.vy) / Math.max(30, p.echelle * 3.2);
    // lacet : cap gauche ou droite, rotation continue (le virage se voit en 3D)
    E.yawCible = p.dir >= 0 ? 0.5 : Math.PI - 0.5; E.yaw += (E.yawCible - E.yaw) * Math.min(1, dt * 3.2);
    const faceDroite = Math.cos(E.yaw) >= 0 ? 1 : -1, tourne = Math.abs(E.yawCible - E.yaw) > 0.25, face = Math.max(-1, Math.min(1, Math.cos(E.yaw) * 2.4));
    // tangage selon la trajectoire (dans le plan de l'écran)
    const alpha = Math.atan2(-E.vy, Math.max(20, Math.abs(E.vx))); let pitchC = alpha * 0.85 * face; if (p.mode === 'plonge') pitchC = (-1.15) * faceDroite * (0.5 + 0.5 * Math.abs(face)); E.pitch += (pitchC - E.pitch) * Math.min(1, dt * (p.mode === 'plonge' ? 9 : 4));
    // roulis : s'incline vers l'intérieur d'un virage, légèrement dans les montées
    const rollC = (tourne ? 0.55 * Math.sign(E.yawCible - E.yaw) * faceDroite : 0) + Math.max(-0.2, Math.min(0.2, E.vy / 900 * faceDroite)) + 0.05 * Math.sin(E.t * 0.9); E.roll += (rollC - E.roll) * Math.min(1, dt * 3.5);
    // battement : volées d'ailes entrecoupées de vol plané ; descente = ailes tendues, montée = battement
    let ampC, freqC, repliC = 0; const plane = p.mode === 'plane' || (p.mode === 'vol' && E.vy > 30 && vit < 1.6 && false);
    if (p.mode === 'plonge') { ampC = 0.05; freqC = 0; repliC = 1; }
    else if (p.mode === 'fuite') { ampC = 1; freqC = 6.2; }
    else if (p.mode === 'remonte') { ampC = 1; freqC = 5.2; }
    else if (p.mode === 'plane') { ampC = 0.1 + 0.03 * Math.sin(E.t * 1.3); freqC = 0.3; }
    else { ampC = 0.92 - 0.1 * Math.min(1, Math.max(0, E.vy / 120)); freqC = 4.1 + 0.9 * Math.max(0, -E.vy / 200); }
    E.amp += (ampC - E.amp) * Math.min(1, dt * 4.5); E.freq += (freqC - E.freq) * Math.min(1, dt * 3); E.repli += (repliC - E.repli) * Math.min(1, dt * (repliC > E.repli ? 9 : 4));
    const avant = E.phi; E.phi += TAU * E.freq * dt; if (Math.floor(avant / TAU) !== Math.floor(E.phi / TAU)) E.flaps++;
    // le corps monte quand les ailes descendent
    E.bob = -Math.sin(E.phi + 0.2) * 0.045 * E.amp * (1 - E.repli);
    majAiles(E.amp, E.repli, p.mode === 'plane');
    majQueue(dt, E.vy / Math.max(60, p.echelle * 2), vit);
    // pose
    tang.rotation.z = E.pitch; lacet.rotation.y = E.yaw; roul.rotation.x = E.roll; roul.position.y = E.bob;
    // ordre de rendu : l'aile éloignée derrière le corps, l'aile proche devant
    const proche = Math.cos(E.yaw) >= 0 ? 1 : -1; for (const w of ailes) w.m.renderOrder = ORDRE + (w.cote === proche ? 0.06 : -0.02);
    return E.bob;
  }
  /** Place l'oiseau : position en monde, taille de corps en unités monde. */
  function poser(pos, taille) { grp.position.copy(pos); grp.scale.setScalar(taille); }
  function eclairer(nuit, tempete) { const k = Math.max(0.28, 1 - 0.62 * nuit - 0.2 * tempete); for (const m of [mBlanc, mBec, mQueue, mAile]) { m.color.setScalar(m === mBec ? 1 : 1); m.emissive.setRGB(0.0, 0.0, 0.0); } mBlanc.color.setRGB(0.96 * k, 0.96 * k, 0.94 * k + 0.02 * nuit); mQueue.color.copy(mBlanc.color); mAile.color.setRGB(k, k, Math.min(1, k + 0.03)); mBec.color.setRGB(k, k, k); }
  function dispose() { grp.parent && grp.parent.remove(grp); grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const m of [mBlanc, mBec, mNoir, mQueue, mAile]) m.dispose(); tAile.dispose(); }
  return { grp, vie, poser, eclairer, dispose, segments: N, etat: () => ({ phi: E.phi, amp: E.amp, freq: E.freq, repli: E.repli, yaw: E.yaw, pitch: E.pitch, roll: E.roll, flaps: E.flaps, segments: N, bob: E.bob }) };
}
