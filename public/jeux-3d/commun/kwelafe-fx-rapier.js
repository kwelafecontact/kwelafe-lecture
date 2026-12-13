/* KwFX Rapier : physique 3D gratuite (Rapier, licence Apache-2.0, dimforge.com), en option du Cœur.
 * La bibliothèque est dans jeux/commun/vendor/rapier.mjs (WebAssembly inclus), chargée à la demande.
 *   const R = await KwFX_RAPIER.charger();                 // ou charger({ chemin: '../commun/vendor/rapier.mjs' })
 *   const m = R.monde({ gravite: -9.81 });                 // monde physique
 *   m.sol(0); const b = m.boule(0, 5, 0, 0.5); const c = m.boite(1, 3, 0, 0.5, 0.5, 0.5);
 *   m.pas(dt); b.pos();  // { x, y, z }   b.rot() // quaternion { x, y, z, w }
 *   Plus (v1.1) : m.capsule(x,y,z,demiHauteur,rayon), m.rayon(origine,direction,max) -> { distance, point } | null (appeler pas() au moins une fois avant),
 *   m.joint(a,b,'pivot'|'fixe',ancreA,ancreB), m.personnage(x,y,z) -> { deplacer(dx,dy,dz,dt), pos() } (contrôleur de personnage),
 *   m.lier(objetsThree, corps) pour copier position et rotation vers un objet three.js à chaque image.
 * Aucun moteur modifié : le jeu lit les positions et les applique à ses objets three.js. */
(function (G) {
  'use strict';
  var VERSION = '1.1';
  var promesse = null, RAPIER = null;
  function chemin(o) { return (o && o.chemin) || '../commun/vendor/rapier.mjs'; }
  function charger(opts) {
    if (promesse) return promesse;
    promesse = import(chemin(opts)).then(function (mod) {
      RAPIER = mod.default || mod;
      return (RAPIER.init ? RAPIER.init() : Promise.resolve()).then(function () { return API; });
    }).catch(function (e) { promesse = null; throw e; });
    return promesse;
  }
  function habiller(corps) {
    return {
      corps: corps,
      pos: function () { var t = corps.translation(); return { x: t.x, y: t.y, z: t.z }; },
      rot: function () { var q = corps.rotation(); return { x: q.x, y: q.y, z: q.z, w: q.w }; },
      pousser: function (x, y, z) { corps.applyImpulse({ x: x, y: y, z: z }, true); },
      vitesse: function () { var v = corps.linvel(); return { x: v.x, y: v.y, z: v.z }; }
    };
  }
  function monde(o) {
    if (!RAPIER) throw new Error('KwFX_RAPIER : appeler charger() d\'abord');
    var g = (o && typeof o.gravite === 'number') ? o.gravite : -9.81;
    var w = new RAPIER.World({ x: 0, y: g, z: 0 });
    function dyn(x, y, z) { return w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z)); }
    return {
      world: w,
      sol: function (hauteur) {
        var c = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, hauteur || 0, 0));
        w.createCollider(RAPIER.ColliderDesc.cuboid(500, 0.5, 500).setTranslation(0, -0.5, 0), c); return habiller(c);
      },
      boule: function (x, y, z, rayon, rebond) {
        var c = dyn(x, y, z); w.createCollider(RAPIER.ColliderDesc.ball(rayon).setRestitution(rebond == null ? 0.4 : rebond), c); return habiller(c);
      },
      boite: function (x, y, z, hx, hy, hz, rebond) {
        var c = dyn(x, y, z); w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setRestitution(rebond == null ? 0.2 : rebond), c); return habiller(c);
      },
      capsule: function (x, y, z, demi, rayon, rebond) {
        var c = dyn(x, y, z); w.createCollider(RAPIER.ColliderDesc.capsule(demi, rayon).setRestitution(rebond == null ? 0.1 : rebond), c); return habiller(c);
      },
      /* Rayon : la première chose touchée (tir, visée, détection du sol). direction doit être normalisée. */
      rayon: function (o, d, max) {
        var r = new RAPIER.Ray({ x: o.x, y: o.y, z: o.z }, { x: d.x, y: d.y, z: d.z }), h = w.castRay(r, max || 100, true);
        return h ? { distance: h.timeOfImpact, point: { x: o.x + d.x * h.timeOfImpact, y: o.y + d.y * h.timeOfImpact, z: o.z + d.z * h.timeOfImpact } } : null;
      },
      /* Joint : « pivot » (charnière libre, billes reliées) ou « fixe » (soudé). Ancres relatives à chaque corps. */
      joint: function (a, b, type, ancreA, ancreB) {
        var pa = ancreA || { x: 0, y: 0, z: 0 }, pb = ancreB || { x: 0, y: 0, z: 0 };
        var data = type === 'fixe' ? RAPIER.JointData.fixed(pa, { x: 0, y: 0, z: 0, w: 1 }, pb, { x: 0, y: 0, z: 0, w: 1 }) : RAPIER.JointData.spherical(pa, pb);
        return w.createImpulseJoint(data, a.corps, b.corps, true);
      },
      /* Personnage : se déplace en glissant le long des murs et monte les petites marches ; il ne traverse jamais le sol. */
      personnage: function (x, y, z, demi, rayon) {
        var corps = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z));
        var col = w.createCollider(RAPIER.ColliderDesc.capsule(demi || 0.5, rayon || 0.3), corps), ctl = w.createCharacterController(0.01);
        ctl.enableAutostep(0.3, 0.1, true); ctl.enableSnapToGround(0.3); ctl.setSlideEnabled(true);
        var h = habiller(corps);
        h.deplacer = function (dx, dy, dz) {
          ctl.computeColliderMovement(col, { x: dx, y: dy, z: dz });
          var m = ctl.computedMovement(), t = corps.translation();
          corps.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
          return { x: m.x, y: m.y, z: m.z, auSol: ctl.computedGrounded() };
        };
        return h;
      },
      /* Copie position et rotation des corps vers des objets three.js : lier([{ objet, corps }]) puis appeler synchro() après pas(). */
      lier: function (paires) {
        return { synchro: function () { paires.forEach(function (p) { var t = p.corps.pos(), q = p.corps.rot(); p.objet.position.set(t.x, t.y, t.z); p.objet.quaternion.set(q.x, q.y, q.z, q.w); }); } };
      },
      pas: function (dt) { w.timestep = Math.min(1 / 30, Math.max(1 / 240, dt || 1 / 60)); w.step(); },
      liberer: function () { try { w.free(); } catch (e) {} }
    };
  }
  var API = { version: VERSION, licence: 'Apache-2.0', charger: charger, monde: monde, pret: function () { return !!RAPIER; } };
  G.KwFX_RAPIER = API;
  try { if (G.KwFX_COEUR && G.KwFX_COEUR.compter) G.KwFX_COEUR.compter('rapier'); } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
