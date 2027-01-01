// La balade du Ti train, aujourd'hui (Papang, l'île d'aujourd'hui, 27 décembre 2026) : assis dans la voiture, on fait tout l'ancien tracé au milieu de la ville moderne.
// Gare, bouche du tunnel, retour devant la gare, pont de la Jamaïque, bout de la voie, puis la gare. Aucun voyage dans le temps : celui-là est dans voyage.js, gardé pour « L'île lontan ».
export function creerBalade({ THREE, train, cam, scene, bornes, lieux, coup, boucle, dire, fondu, fin }) {
  /* bornes (mètres le long de la voie, l'ouest est vers le grand) : ouest, est : là où l'on s'arrête ; gare ; jamaique ; ponts : [[a, b]…] ; lieux : [[s, nom]…] rangés de l'est à l'ouest */
  const { tn, vs, W } = train, PLACES = [['Devant', 0, 3.05, 3.3, 0, true], ['Fenêtre', -.70, 2.17, -.30, 1.12], ['Autre fenêtre', .70, 2.17, -.30, -1.12], ['Plate-forme', -.55, 2.40, 2.98, 1.30]], DR = new THREE.Vector3(), V3 = new THREE.Vector3();
  let etat = 'dehors', place = 0, yaw = 1.12, tang = 0, T = 0, prec = 0, att = 0, sif = '', tourne = false; const borne = Math.max(-.75, Math.min(.7, 0));
  const lampe = new THREE.PointLight(0xffb566, 0, 9, 1.6); scene.add(lampe);
  const lieu = s => { let r = lieux[0][1]; for (const [a, n] of lieux) if (s > a) r = n; return r; };
  const but = () => etat === 'ouest' ? bornes.ouest : etat === 'est' ? bornes.est : bornes.gare, reste = () => (but() - tn.s) * tn.sens;
  // la locomotive passe à l'autre bout du train : sur place, dans un fondu
  const retourner = () => { tn.commande.marche = 1; tn.etat.arriere = false; tn.s -= tn.sens * tn.longueur; tn.sens = -tn.sens; tn.vf = 0; tn.pas(.005); tn.poserTrain(vs); };
  const aller = s => { tn.s = s; tn.vf = 11; tn.pas(.005); tn.poserTrain(vs); };
  const suite = e => { tourne = true; fondu(() => { retourner(); etat = e; sif = ''; att = 1.6; coup('sifflet-court', .3, 1, 3600, .5); tourne = false; dire(); }); };
  const O = { get etat() { return etat; }, lampe, sombre: 0, dedans: () => etat !== 'dehors', place: () => PLACES[place][0],
    monter() { etat = 'ouest'; place = 0; yaw = PLACES[0][4]; tang = -.1; sif = ''; tourne = false; tn.commande.frein = 0; att = 3.4; coup('portiere', .6); coup('cloche', .3, 1, 5000, .7); coup('sifflet-court', .3, 1, 3600, 2.3); dire(); },
    changer() { place = (place + 1) % PLACES.length; yaw = PLACES[place][4]; tang = PLACES[place][5] ? -.1 : 0; dire(); }, tourner(dx, dy) { yaw -= dx * .0042; tang = Math.max(-.75, Math.min(.7, tang + dy * .0036)); },
    // le bouton pour aller plus loin : il dit toujours où il mène
    saut() { if (tourne) return ''; if (etat === 'ouest') return reste() > 160 ? 'Aller au tunnel' : ''; if (etat === 'est') return tn.s > bornes.jamaique + 130 ? 'Aller au pont de la Jamaïque' : ''; if (etat === 'retour') return reste() > 210 ? 'Aller à la gare' : ''; return etat === 'arrive' ? 'Refaire un tour' : ''; },
    sauter() { if (!O.saut()) return; if (etat === 'arrive') { O.monter(); return; } const c = etat === 'ouest' ? bornes.ouest - 120 : etat === 'est' ? bornes.jamaique + 95 : bornes.gare - 170; tourne = true; fondu(() => { att = 0; aller(c); tourne = false; dire(); }); },
    descendre() { if (etat !== 'dehors') coup('portiere', .5, .94); etat = 'dehors'; tourne = false; lampe.intensity = 0; boucle(null); fin(); },
    texte: () => (etat === 'arrive' ? 'En gare' : 'À bord du Ti train') + ' · ' + lieu(W.proche(vs[2].x, vs[2].z).s),
    maj(dt) {
      if (etat === 'dehors') return; const c = tn.commande; T += dt; c.frein = 0; if (att > 0) att -= dt; const d = reste(), v = Math.min(13, Math.sqrt(Math.max(0, 1.5 * d)));
      if (etat !== 'arrive' && !tourne && att <= 0 && (d < .04 || v < .06)) { tn.vf = 0; if (etat === 'retour') { etat = 'arrive'; dire(); } else suite(etat === 'ouest' ? 'est' : 'retour'); }
      if (etat === 'arrive' || att > 0 || tourne) { tn.vf = 0; c.gaz = 0; c.frein = 1; } else { const a = v > tn.vf ? .62 : .95; tn.vf += Math.max(-a * dt, Math.min(a * dt, v - tn.vf)); c.gaz = tn.vf < v - .3 ? .7 : .22; }
      const v0 = tn.vf; tn.pas(dt); if (etat !== 'arrive' && att <= 0 && !tourne) tn.vf = v0; tn.poserTrain(vs);
      const P = PLACES[place], w = vs[P[5] ? 0 : 2] /* devant : sur la locomotive, on voit la voie venir */, sc = Math.sin(w.cap), cc = Math.cos(w.cap), ba = Math.min(1, tn.vf / 9), sv = W.proche(vs[2].x, vs[2].z).s;
      cam.position.set(w.x + cc * P[1] + sc * P[3], w.y + P[2] + .010 * ba * Math.sin(T * 11.3) + .006 * ba * Math.sin(T * 17.9), w.z - sc * P[1] + cc * P[3]); const l = w.cap - yaw; V3.set(Math.sin(l) * Math.cos(tang), Math.sin(tang), Math.cos(l) * Math.cos(tang)); cam.up.set(0, 1, 0); cam.lookAt(V3.add(cam.position));
      lampe.position.set(w.x, w.y + 2.05, w.z); lampe.intensity = .5 * (1 + .06 * Math.sin(T * 13) * Math.sin(T * 7.1));
      if (sif !== etat && !tourne && (etat === 'ouest' && d < 95 || etat === 'est' && tn.s < bornes.jamaique + 110 || etat === 'retour' && d < 230)) { sif = etat; coup('sifflet-court', .34, 1, 3600); coup('sifflet-court', .34, 1, 3600, 1.25); }
      { const x = vs[0].x - cam.position.x, z = vs[0].z - cam.position.z, k = Math.hypot(x, z) || 1; let p = 0; for (const [a, b] of bornes.ponts) p = Math.max(p, Math.min(1, (sv - a + 3) / 5, (b + 3 - sv) / 5)); DR.set(1, 0, 0).applyQuaternion(cam.quaternion); boucle({ dt, tn, dist: k, voiture: 0, dedans: P[5] || P[0] === 'Plate-forme' ? .35 : .85, rang: 2, sombre: 0, pont: Math.max(0, p), cote: (DR.x * x + DR.z * z) / k }); }
      if (Math.floor(T * 2) !== prec) { prec = Math.floor(T * 2); dire(); } } };
  return O;
}
