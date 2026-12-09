/*!
 * KwFX Paille 3D v1.0 « Zoizo paille-en-queue » : paille-en-queue 3D qui plane, et hibiscus rouge 3D (9 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Tout est fait par le code (aucune image). Pas de dépendance : on passe THREE au module.
 *
 *   const P = KwFX_PAILLE3D;
 *   const o = P.pailleEnQueue(THREE, { scene, centre: [0, 11, -8], rayon: 9, vitesse: 0.35 });   // o.objet, o.maj(dt), o.liberer()
 *   const h = P.hibiscus(THREE, { echelle: 1, graine: 3 });                                        // un Group à poser dans la scène
 *
 * Le paille-en-queue (Phaethon lepturus) : plumage blanc, bandeau noir à l'œil, bec jaune-orangé, bout des ailes marqué de noir,
 * deux très longues plumes blanches à la queue. Il plane en cercles, bat des ailes de temps en temps et penche dans les virages.
 * L'hibiscus (Hibiscus rosa-sinensis) : buisson vert sombre, grandes fleurs rouges à cinq pétales et long pistil jaune.
 * Savoir : la queue fait environ deux fois la longueur du corps (les « pailles ») ; les ailes sont longues et pointues.
 */
(function (global) {
  'use strict';
  function hasard(g) { var a = (g == null ? 1 : g) | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function aile(THREE, cote, blanc, noir) {
    // une aile longue et pointue, vue de dessus : triangle balayé vers l'arrière, bout noir
    var g = new THREE.Group();
    var geo = new THREE.BufferGeometry(), s = cote;
    var v = new Float32Array([0, 0, 0.30, 0, 0, -0.22, s * 1.7, 0, -0.34,   0, 0, 0.30, s * 1.7, 0, -0.34, s * 1.9, 0, -0.55]);
    geo.setAttribute('position', new THREE.BufferAttribute(v, 3)); geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, blanc); m.material.side = THREE.DoubleSide; g.add(m);
    var bout = new THREE.BufferGeometry();
    var vb = new Float32Array([s * 1.35, 0.002, -0.2, s * 1.7, 0.002, -0.34, s * 1.9, 0.002, -0.55,   s * 1.35, 0.002, -0.2, s * 1.9, 0.002, -0.55, s * 1.55, 0.002, -0.42]);
    bout.setAttribute('position', new THREE.BufferAttribute(vb, 3)); bout.computeVertexNormals();
    var mb = new THREE.Mesh(bout, noir); mb.material.side = THREE.DoubleSide; g.add(mb);
    return g;
  }

  function pailleEnQueue(THREE, o) {
    o = o || {};
    var blanc = new THREE.MeshStandardMaterial({ color: 0xfdfdf8, roughness: 0.7, side: THREE.DoubleSide }), noir = new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.8, side: THREE.DoubleSide }),
      bec = new THREE.MeshStandardMaterial({ color: 0xf2a516, roughness: 0.5 });
    var oiseau = new THREE.Group(), corps = new THREE.Group(); oiseau.add(corps);
    var tronc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), blanc); tronc.scale.set(1, 0.85, 2.1); corps.add(tronc);
    var tete = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), blanc); tete.position.set(0, 0.04, 0.42); corps.add(tete);
    var masque = new THREE.Mesh(new THREE.BoxGeometry(0.272, 0.04, 0.16), noir); masque.position.set(0, 0.06, 0.45); corps.add(masque);
    var b = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 8), bec); b.rotation.x = Math.PI / 2; b.position.set(0, 0.02, 0.62); corps.add(b);
    var queue = new THREE.Group();
    [-0.025, 0.025].forEach(function (x, i) { var l = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 1.0 + i * 0.12), blanc); l.position.set(x, 0, -0.9 - i * 0.06); queue.add(l); });
    var coin = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), blanc); coin.rotation.x = -Math.PI / 2; coin.position.set(0, 0, -0.5); queue.add(coin); corps.add(queue);
    var aG = aile(THREE, -1, blanc, noir), aD = aile(THREE, 1, blanc, noir); aG.position.set(-0.1, 0.08, 0.1); aD.position.set(0.1, 0.08, 0.1); corps.add(aG); corps.add(aD);
    var ech = o.echelle || 1; oiseau.scale.setScalar(ech);
    var c = o.centre || [0, 11, -8], R = o.rayon || 9, w = o.vitesse || 0.35, t = (o.graine || 0) * 1.7, bat = 0, repos = 3 + hasard(o.graine)() * 3;
    var scene = o.scene; if (scene) scene.add(oiseau);
    function maj(dt) {
      dt = Math.min(dt || 0, 0.05); t += dt * w;
      var x = c[0] + Math.cos(t) * R, z = c[2] + Math.sin(t) * R * 0.55, y = c[1] + Math.sin(t * 2.3) * 0.9;
      var dx = -Math.sin(t) * R, dz = Math.cos(t) * R * 0.55;
      oiseau.position.set(x, y, z); oiseau.rotation.y = Math.atan2(dx, dz); corps.rotation.z = -0.25; corps.rotation.x = Math.cos(t * 2.3) * 0.05;
      repos -= dt; if (repos <= 0 && bat <= 0) { bat = 1.1; repos = 5 + Math.random() * 5; }
      var f = 0; if (bat > 0) { bat -= dt; f = Math.sin((1.1 - bat) * 22) * 0.5; }
      aG.rotation.z = -f - 0.04; aD.rotation.z = f + 0.04;
    }
    maj(0);
    return { objet: oiseau, maj: maj, liberer: function () { if (scene) scene.remove(oiseau); } };
  }

  function hibiscus(THREE, o) {
    o = o || {}; var r = hasard(o.graine || 3), g = new THREE.Group();
    var vert = new THREE.MeshStandardMaterial({ color: 0x2f6b2a, roughness: 0.85 }), vert2 = new THREE.MeshStandardMaterial({ color: 0x3f8a35, roughness: 0.85 }),
      rouge = new THREE.MeshStandardMaterial({ color: 0xd8182a, roughness: 0.55, side: THREE.DoubleSide }), jaune = new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.5 });
    var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.4, 14), new THREE.MeshStandardMaterial({ color: 0xb06a3c, roughness: 0.8 })); pot.position.y = 0.2; g.add(pot);
    for (var i = 0; i < 5; i++) { var b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 + r() * 0.12, 1), i % 2 ? vert : vert2); b.position.set((r() - 0.5) * 0.5, 0.65 + r() * 0.35, (r() - 0.5) * 0.5); g.add(b); }
    for (var k = 0; k < 6; k++) {
      var f = new THREE.Group(), a = r() * 6.28, rr = 0.3 + r() * 0.18;
      for (var p = 0; p < 5; p++) { var pet = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), rouge); pet.scale.set(1, 0.85, 1); pet.rotation.z = p * 1.2566; pet.position.set(Math.cos(p * 1.2566) * 0.07, Math.sin(p * 1.2566) * 0.07, 0); f.add(pet); }
      var pis = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5), jaune); pis.rotation.x = Math.PI / 2; pis.position.z = 0.1; f.add(pis);
      var bout = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), jaune); bout.position.z = 0.21; f.add(bout);
      f.position.set(Math.cos(a) * rr, 0.75 + r() * 0.4, Math.sin(a) * rr); f.lookAt(f.position.x * 3, f.position.y + 0.3, f.position.z * 3); g.add(f);
    }
    g.scale.setScalar(o.echelle || 1);
    g.traverse(function (m) { if (m.isMesh) { m.castShadow = true; } });
    return g;
  }
  var SAVOIR = { paille: 'Paille-en-queue (Phaethon lepturus) : blanc, bandeau noir à l\'œil, bec jaune-orangé, bout des ailes noir, deux longues plumes blanches à la queue ; plane en cercles au-dessus des falaises et de la côte.', hibiscus: 'Hibiscus rosa-sinensis : fleur rouge à cinq pétales, long pistil jaune, feuillage vert sombre ; présent dans les jardins de La Réunion.' };
  global.KwFX_PAILLE3D = { version: '1.0', pailleEnQueue: pailleEnQueue, hibiscus: hibiscus, savoir: SAVOIR };
})(typeof window !== 'undefined' ? window : globalThis);
