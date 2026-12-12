/*!
 * KwFX v5.3 « Tourbillon » — les champs de force : vortex, attracteurs, souffles, turbulences, trous, obstacles.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Jusqu'ici, chaque particule suivait sa propre recette. Désormais le décor lui-même agit sur toutes les particules, comme
 * dans les moteurs de jeu (champs de force d'Unreal Niagara ou de Unity VFX Graph) : la même poussière tourne autour d'un
 * vortex, se jette dans un trou noir, rebondit sur une kaz ou fuit le doigt du joueur.
 *
 *   const ch = fx.champs();
 *   const v = ch.vortex(x, y, { force: 420, rayon: 220, sens: 1, aspire: 90 })    // tourbillon (tornade, siphon, galaxie)
 *   ch.attracteur(x, y, { force: 600, rayon: 260, absorbe: 14 })                  // attire ; absorbe : rayon du trou qui avale
 *   ch.repulseur(x, y, { force: 800, rayon: 180 })                                // souffle les particules loin du point
 *   ch.souffle({ angle: 0, force: 260, zone: { x, y, l, h } })                    // vent dirigé (toute la scène sans zone)
 *   ch.turbulence({ force: 220, echelle: .008, zone })                            // bruit curl : fumées et poussières vivantes
 *   ch.trou(x, y, 24)                                                             // avale ce qui passe (absorbe les éclats vers un score)
 *   ch.obstacle({ x, y, l, h, rebond: .55 }) · ch.obstacle({ cx, cy, r, rebond })  // rectangle ou disque : les particules rebondissent
 *   ch.souris(true, { mode: 'attire' | 'repousse' | 'tourne', force: 500, rayon: 200 })   // le doigt devient un champ
 *   chaque champ rend une poignée : h.deplacer(x, y) · h.regler({ force }) · h.retirer()
 *   ch.vider() · ch.liste() · ch.etat()
 *
 * Effets de base : fx.joue('tornade', x, y) · 'galaxie' · 'nebuleuse' · 'aurore' · 'siphon'  (la même liste est dans KwFX.effets)
 * Un effet peut ignorer les champs avec { sansChamps: true } sur sa couche. Les champs ne coûtent rien tant qu'il n'y en a aucun.
 * Maximum 24 champs à la fois (les plus anciens s'effacent) pour qu'un iPad ne souffre jamais.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.extension) { if (global.console) console.error('KwFX Champs : chargez kwelafe-fx.js (v5.2 ou plus) avant ce fichier.'); return; }
  if (KwFX.champs && KwFX.champs.version >= 5.3) return;

  var MAX = 24;
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  /* bruit de valeur lissé, suffisant pour une turbulence douce (pas de dépendance au bruit privé du moteur) */
  function h2(i, j) { var h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function bruit(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /* Ensemble de champs : le moteur de particules l'appelle pour chaque particule (m.champs.appliquer). */
  function Champs() {
    this.liste_ = []; this.length = 0; this.temps = 0; this.out = [0, 0, false];
    this.pointeur = null;
  }
  Champs.prototype.maj = function () { this.length = this.liste_.length; };
  Champs.prototype.appliquer = function (m, i, vx, vy, dt) {
    var x = m.X[i], y = m.Y[i], L = this.liste_, mort = false, t = m.horloge;
    for (var k = 0; k < L.length; k++) {
      var c = L[k]; if (c.mort) continue;
      var typ = c.typ;
      if (typ === 'souffle' || typ === 'turbulence') {
        var z = c.zone; if (z && (x < z.x || x > z.x + z.l || y < z.y || y > z.y + z.h)) continue;
        if (typ === 'souffle') { var pr = Math.min(1, (c.prise || 1.4) * dt); vx += (Math.cos(c.angle) * c.force - vx) * pr; vy += (Math.sin(c.angle) * c.force - vy) * pr; }
        else { var e = c.echelle, n1 = bruit(x * e + t * c.vitesse, y * e), n2 = bruit(x * e + 31.7, y * e + t * c.vitesse + 17.3); vx += (n1 - 0.5) * 2 * c.force * dt; vy += (n2 - 0.5) * 2 * c.force * dt; }
        continue;
      }
      if (typ === 'rect') {
        /* collision « balayée » : on regarde où la particule sera à l'image suivante, pour qu'une particule rapide ne traverse jamais */
        var nx = x + vx * dt, ny = y + vy * dt, x2 = c.x + c.l, y2 = c.y + c.h, enX = nx >= c.x && nx <= x2, enY = ny >= c.y && ny <= y2, touche = false;
        if (vy > 0 && y <= c.y && ny > c.y && enX) { vy = -vy * c.rebond; vx *= c.friction; touche = true; }
        else if (vy < 0 && y >= y2 && ny < y2 && enX) { vy = -vy * c.rebond; vx *= c.friction; touche = true; }
        else if (vx > 0 && x <= c.x && nx > c.x && enY) { vx = -vx * c.rebond; vy *= c.friction; touche = true; }
        else if (vx < 0 && x >= x2 && nx < x2 && enY) { vx = -vx * c.rebond; vy *= c.friction; touche = true; }
        else if (x > c.x && x < x2 && y > c.y && y < y2) {   // déjà dedans (la particule est née dans l'obstacle) : on la sort par le bord le plus proche
          var dg = x - c.x, dd = x2 - x, dh = y - c.y, db = y2 - y, mn = Math.min(dg, dd, dh, db);
          if (mn === dh) { m.Y[i] = c.y - 0.5; if (vy > 0) vy = -vy * c.rebond; } else if (mn === db) { m.Y[i] = y2 + 0.5; if (vy < 0) vy = -vy * c.rebond; }
          else if (mn === dg) { m.X[i] = c.x - 0.5; if (vx > 0) vx = -vx * c.rebond; } else { m.X[i] = x2 + 0.5; if (vx < 0) vx = -vx * c.rebond; }
          touche = true;
        }
        if (touche && c.tue) mort = true;
        continue;
      }
      var cx = c.suit ? this.pointeur : null, px = cx ? cx.x : c.x, py = cx ? cx.y : c.y;
      if (c.suit && !cx) continue;
      var dx = px - x, dy = py - y, d2 = dx * dx + dy * dy;
      if (typ === 'disque') {
        if (d2 < c.r * c.r) {
          var d0 = Math.sqrt(d2) + 1e-4, nx = -dx / d0, ny = -dy / d0, vn = vx * nx + vy * ny;
          if (vn < 0) { vx -= (1 + c.rebond) * vn * nx; vy -= (1 + c.rebond) * vn * ny; vx *= c.friction; vy *= c.friction; }
          m.X[i] = px + nx * (c.r + 0.5); m.Y[i] = py + ny * (c.r + 0.5);
          if (c.tue) mort = true;
        }
        continue;
      }
      var R = c.rayon; if (d2 > R * R) continue;
      var d = Math.sqrt(d2) + 1e-4, f = 1 - d / R; f = f * f * (3 - 2 * f);   // chute douce jusqu'au bord du champ
      if (typ === 'trou') { if (d < c.absorbe) mort = true; else { var s = c.force * f * dt; vx += dx / d * s; vy += dy / d * s; } continue; }
      var ux = dx / d, uy = dy / d;
      if (typ === 'vortex') {
        var sg = c.sens, tg = c.force * f * dt;
        vx += -uy * sg * tg + ux * c.aspire * f * dt; vy += ux * sg * tg + uy * c.aspire * f * dt;
        if (c.absorbe && d < c.absorbe) mort = true;
      } else if (typ === 'attracteur') {
        var a = c.force * f * dt; vx += ux * a; vy += uy * a;
        if (c.absorbe && d < c.absorbe) mort = true;
      } else if (typ === 'repulseur') {
        var r = c.force * f * dt; vx -= ux * r; vy -= uy * r;
      } else if (typ === 'orbite') {
        var o = c.force * f * dt; vx += -uy * c.sens * o + ux * o * 0.25; vy += ux * c.sens * o + uy * o * 0.25;
      }
    }
    this.out[0] = vx; this.out[1] = vy; this.out[2] = mort; return this.out;
  };

  function creerControleur(fx) {
    var m = fx.particules, E = new Champs(), vie = fx._vie, ecouteSouris = null, vivant = true;
    m.champs = E;

    function poignee(def) {
      if (E.liste_.length >= MAX) E.liste_.shift();
      E.liste_.push(def); E.maj();
      var h = {
        type: def.typ,
        deplacer: function (x, y) { def.x = x; def.y = y; if (def.zone && x != null) { /* les zones ne suivent pas */ } return h; },
        regler: function (o) { o = o || {}; for (var k in o) if (k !== 'typ' && o.hasOwnProperty(k)) { var v = o[k]; def[k] = (typeof v === 'number' && isFinite(v)) ? v : (k === 'zone' || k === 'suit' ? v : def[k]); } return h; },
        retirer: function () { def.mort = true; var i = E.liste_.indexOf(def); if (i >= 0) E.liste_.splice(i, 1); E.maj(); return h; },
        pos: function () { return { x: def.x, y: def.y }; }
      };
      return h;
    }
    function pt(x, y) { var s = fx.zoneSure(); return { x: num(x, s.l / 2), y: num(y, s.h / 2) }; }
    function vite() { if (!m.actif && !fx._detruit) m.demarre(); }

    var C = {
      vortex: function (x, y, o) { o = o || {}; var p = pt(x, y); vite(); return poignee({ typ: 'vortex', x: p.x, y: p.y, force: borne(num(o.force, 380), 0, 3000), rayon: borne(num(o.rayon, 220), 20, 1200), sens: o.sens < 0 ? -1 : 1, aspire: borne(num(o.aspire, 60), -800, 800), absorbe: borne(num(o.absorbe, 0), 0, 200) }); },
      attracteur: function (x, y, o) { o = o || {}; var p = pt(x, y); return poignee({ typ: 'attracteur', x: p.x, y: p.y, force: borne(num(o.force, 520), 0, 4000), rayon: borne(num(o.rayon, 240), 20, 1200), absorbe: borne(num(o.absorbe, 0), 0, 200) }); },
      repulseur: function (x, y, o) { o = o || {}; var p = pt(x, y); return poignee({ typ: 'repulseur', x: p.x, y: p.y, force: borne(num(o.force, 700), 0, 4000), rayon: borne(num(o.rayon, 170), 20, 1200) }); },
      orbite: function (x, y, o) { o = o || {}; var p = pt(x, y); return poignee({ typ: 'orbite', x: p.x, y: p.y, force: borne(num(o.force, 500), 0, 3000), rayon: borne(num(o.rayon, 200), 20, 1200), sens: o.sens < 0 ? -1 : 1 }); },
      trou: function (x, y, r, o) { o = o || {}; var p = pt(x, y); return poignee({ typ: 'trou', x: p.x, y: p.y, absorbe: borne(num(r, 20), 2, 200), force: borne(num(o.force, 900), 0, 4000), rayon: borne(num(o.rayon, (num(r, 20)) * 9), 20, 1200) }); },
      souffle: function (o) { o = o || {}; var z = o.zone && typeof o.zone === 'object' ? { x: num(o.zone.x, 0), y: num(o.zone.y, 0), l: num(o.zone.l, 0), h: num(o.zone.h, 0) } : null; return poignee({ typ: 'souffle', angle: num(o.angle, 0) * Math.PI / 180, force: borne(num(o.force, 220), 0, 3000), prise: borne(num(o.prise, 1.4), 0.1, 10), zone: z }); },
      turbulence: function (o) { o = o || {}; var z = o.zone && typeof o.zone === 'object' ? { x: num(o.zone.x, 0), y: num(o.zone.y, 0), l: num(o.zone.l, 0), h: num(o.zone.h, 0) } : null; vite(); return poignee({ typ: 'turbulence', force: borne(num(o.force, 200), 0, 2000), echelle: borne(num(o.echelle, 0.008), 0.0005, 0.08), vitesse: borne(num(o.vitesse, 0.35), 0, 4), zone: z }); },
      obstacle: function (o) {
        o = o || {};
        var base = { rebond: borne(num(o.rebond, 0.5), 0, 1.2), friction: borne(num(o.friction, 0.85), 0, 1), tue: !!o.tue };
        if (o.r != null) { base.typ = 'disque'; base.x = num(o.cx, 0); base.y = num(o.cy, 0); base.r = borne(num(o.r, 30), 2, 800); }
        else { base.typ = 'rect'; base.x = num(o.x, 0); base.y = num(o.y, 0); base.l = borne(num(o.l, 80), 2, 4000); base.h = borne(num(o.h, 20), 2, 4000); }
        return poignee(base);
      },
      /* le doigt (ou la souris) devient un champ : 'attire', 'repousse' ou 'tourne' */
      souris: function (actif, o) {
        o = o || {};
        if (ecouteSouris) { ecouteSouris.h.retirer(); vie.oublie(global, 'pointermove', ecouteSouris.fn); vie.oublie(global, 'pointerdown', ecouteSouris.fn); vie.oublie(global, 'pointerup', ecouteSouris.fin); ecouteSouris = null; E.pointeur = null; }
        if (actif === false || !vivant) return C;
        var mode = o.mode || 'repousse', typ = mode === 'attire' ? 'attracteur' : mode === 'tourne' ? 'vortex' : 'repulseur';
        var def = { typ: typ, suit: true, x: 0, y: 0, force: borne(num(o.force, 500), 0, 3000), rayon: borne(num(o.rayon, 200), 20, 1200), sens: 1, aspire: 0, absorbe: 0 };
        var h = poignee(def), base = fx.plein ? { left: 0, top: 0 } : fx.conteneur.getBoundingClientRect();
        function fn(ev) { var b = fx.plein ? base : fx.conteneur.getBoundingClientRect(); E.pointeur = { x: ev.clientX - b.left, y: ev.clientY - b.top }; }
        function fin() { E.pointeur = null; }
        vie.ecoute(global, 'pointermove', fn, { passive: true }); vie.ecoute(global, 'pointerdown', fn, { passive: true }); vie.ecoute(global, 'pointerup', fin, { passive: true });
        ecouteSouris = { h: h, fn: fn, fin: fin }; vite(); return C;
      },
      vider: function () { E.liste_.forEach(function (c) { c.mort = true; }); E.liste_.length = 0; E.maj(); return C; },
      liste: function () { return E.liste_.map(function (c) { return { type: c.typ, x: c.x, y: c.y, rayon: c.rayon, force: c.force }; }); },
      etat: function () { return { champs: E.liste_.length, max: MAX, souris: !!ecouteSouris }; },
      liberer: function () { vivant = false; C.souris(false); C.vider(); m.champs = null; }
    };
    return C;
  }

  /* effets de base qui s'appuient sur les champs (ou sur les paramètres de vortex/attracteur du moteur) */
  function definir() {
    var D = function (nom, couches, titre) { try { if (!KwFX.systemes[nom]) KwFX.definirSysteme(nom, couches, { nom: titre }); } catch (e) { /* un nom déjà pris n'est pas grave */ } };
    D('tornade', [
      { nb: 90, vie: [1.2, 2.2], zone: 'cercle', rayon: 10, vitesse: [30, 90], cone: [-90, 40], taille: [3, 8], tailleVie: [0.5, 1.4], sprite: 'fumee', couleur: ['#B9AE9C', '#9C9283', '#CDBFA8'], vortex: 520, gravite: -40, frein: 0.6, alphaVie: [0, 0.5, 0.35, 0], couche: 0.3 },
      { nb: 40, vie: [1, 1.8], zone: 'cercle', rayon: 12, vitesse: [40, 120], cone: [-90, 60], taille: [1.4, 2.6], sprite: 'feuille', couleur: ['#52B788', '#2D6A4F', '#8C5E3C'], vortex: 640, gravite: -30, frein: 0.4, rotVitesse: [-540, 540], flipVitesse: 7 }
    ], 'Tornade');
    D('galaxie', [
      { nb: 160, vie: [2.2, 3.6], zone: 'anneau', rayon: 90, vitesse: [10, 40], cone: [0, 360], taille: [1.2, 3], tailleVie: [1, 0.2], sprite: 'doux', melange: 'add', couleur: ['#BFD7FF', '#FFD9F2', '#FFFFFF', '#C9B8FF'], vortex: 240, frein: 0.35, alphaVie: [0, 1, 0.8, 0], scintille: true },
      { nb: 1, fixe: true, vie: 2.4, taille: 80, tailleVie: [0.3, 1.3], alphaVie: [0, 0.8, 0], sprite: 'doux', melange: 'add', couleur: '#F2E6FF' }
    ], 'Galaxie');
    D('nebuleuse', [
      { nb: 55, vie: [2.5, 4.5], zone: 'cercle', rayon: 70, vitesse: [4, 26], cone: [0, 360], taille: [34, 80], tailleVie: [0.7, 1.5], sprite: 'volute', melange: 'add', couleur: ['#7A4FE0', '#E04FA9', '#4F9BE0'], curl: { force: 70, freq: 0.006, vitesse: 0.2 }, alphaVie: [0, 0.18, 0.12, 0], couche: 0.2 },
      { nb: 30, vie: [1.5, 3], zone: 'cercle', rayon: 90, vitesse: [0, 18], cone: [0, 360], taille: [1, 2.4], sprite: 'etoile', melange: 'add', couleur: '#FFFFFF', alphaVie: [0, 1, 0], scintille: true }
    ], 'Nébuleuse');
    D('aurore', [
      { nb: 70, vie: [2.5, 4], zone: 'ligne', rayon: 160, vitesse: [8, 28], cone: [-90, 30], taille: [30, 70], tailleVie: [0.8, 1.6], sprite: 'volute', melange: 'add', couleur: ['#3DF2B1', '#66E3FF', '#B38CFF'], curl: { force: 50, freq: 0.005, vitesse: 0.15 }, alphaVie: [0, 0.2, 0.14, 0], couche: 0.15, gravite: -6 }
    ], 'Aurore');
    D('siphon', [
      { nb: 70, vie: [0.9, 1.6], zone: 'anneau', rayon: 130, vitesse: [0, 20], cone: [0, 360], taille: [2, 4.5], tailleVie: [1, 0.2], sprite: 'goutte', couleur: ['#BDEBFF', '#7FD0F0', '#FFFFFF'], vortex: 520, attracteur: 380, frein: 0.8, alphaVie: [1, 1, 0.7, 0] }
    ], 'Siphon');
  }

  KwFX.champs = { version: 5.3, maximum: MAX };
  definir();
  KwFX.extension('champs', function (fx) {
    var C = null;
    fx.champs = function () { if (!C) { C = creerControleur(fx); var det = fx.detruire; fx.detruire = function () { try { if (C) C.liberer(); } catch (e) { /* rien */ } C = null; return det.apply(fx, arguments); }; } return C; };
  });
})(typeof window !== 'undefined' ? window : this);
