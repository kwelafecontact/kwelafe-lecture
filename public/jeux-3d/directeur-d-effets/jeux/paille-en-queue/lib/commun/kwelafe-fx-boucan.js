/* KwFX Boucan 1.0 · Kwélafé Production · le feu de bois, la marmite et l'alambic de La Réunion
 *
 * Deux parties. Le CALCUL (sans image, testé sous Node) : le bois qui brûle, la chaleur qui monte dans la marmite, l'eau qui bout plus tôt en altitude,
 * les oignons qui roussissent, l'essence de géranium qui passe avec la vapeur. Le RENDU (three.js, WebGLRenderer) :
 * flamme en volume, braises, fumée, rayons de soleil dans la fumée, sauce qui frémit.
 *
 *   const F = KwFX_BOUCAN.foyer({ bois: 3 });                        // trois bûches
 *   const M = KwFX_BOUCAN.marmite({ foyer: F, altitude: 1400 });     // La Nouvelle, Mafate
 *   M.ajouter('huile', .05); M.ajouter('oignon', .3);                 // en kilos
 *   F.maj(dt); M.maj(dt);                                             // dt en secondes de cuisine (accélère en multipliant)
 *   M.etat();                                                         // { fond, dedans, bout, eau, vapeur, colle, brun, couleur... }
 *   const A = KwFX_BOUCAN.alambic({ altitude: 1200 }); A.maj(dt); A.etat();
 *   KwFX_BOUCAN.recettes['cari-poulet']                              // les étapes, avec ce qui est une source et ce qui est un repère
 *   KwFX_BOUCAN.flamme / braise / fumee / rayons / sauce             // le rendu, voir plus bas
 *
 * Règles : « cari » et « rougail » ne sont pas le même plat (le curcuma va dans le cari) ;
 * un nom de cuisine péi garde sa source ; un nombre sans source est un « repère ». Ce n'est pas un outil pour régler une vraie cuisson :
 * une viande se vérifie à cœur, pas à l'écran. Pas de son dans le module. Aucune récompense, aucun score.
 * ?boucan=0 coupe le rendu, jamais le calcul. */
(function (global) {
  'use strict';
  var VERSION = '1.0', borne = function (x, a, b) { return x < a ? a : x > b ? b : x; }, mel = function (a, b, t) { return a + (b - a) * t; };
  function alea(g) { var s = (g || 7) % 2147483647; return function () { return (s = (s * 16807) % 2147483647) / 2147483647; }; }

  /* ------------------------------------------------------------------ l'air et l'eau */
  /* atmosphère standard, puis équation d'Antoine : l'eau bout à 100 °C au bord de la mer, vers 95 °C à La Nouvelle, vers 92 °C à 2 200 m */
  function bout(altitude) { var p = 760 * Math.pow(1 - 2.25577e-5 * Math.max(0, altitude || 0), 5.25588); return 1730.63 / (8.07131 - Math.log(p) / Math.LN10) - 233.426; }

  /* ------------------------------------------------------------------ le foyer */
  /* Une bûche sèche : 80 % part en gaz qui font la flamme (14 MJ/kg), 20 % devient de la braise (30 MJ/kg). Une bûche seule s'éteint : ce sont les braises et les voisines qui la tiennent.
   * Le kalumé (le tube de bambou dans lequel on souffle) donne de l'air : la braise brûle plus vite et rallume la flamme. Vitesses : repères. */
  function foyer(o) {
    o = o || {}; var L = [], S = { braise: o.braise == null ? .12 : o.braise, cendre: 0, souffle: 0, temps: 0, flamme: 0, kwBraise: 0, kwFlamme: 0, fumee: 0, brule: 0 }, gaz = o.vitesse || .33, id = 0;
    var F = {
      buches: L,
      bois: function (kg, humide) { var b = { id: ++id, m0: kg || .7, m: (kg || .7), eau: (kg || .7) * (humide == null ? .12 : humide), feu: 0 }; L.push(b); return b; },
      retirer: function () { var b = L.pop(); return b || null; },
      souffler: function (f) { S.souffle = borne(Math.max(S.souffle, f == null ? 1 : f), 0, 1); },
      eteindre: function () { L.length = 0; S.braise = 0; S.flamme = 0; },
      maj: function (dt) {
        var n = Math.max(1, Math.ceil(dt / 2)), h = dt / n;
        while (n--) {
          S.temps += h; var air = 1 + 2.6 * S.souffle, vif = borne(S.braise / .22, 0, 1), voisins = borne((L.length + 1) / 3.6, .35, 1), pw = 0, fu = 0;
          for (var i = L.length - 1; i >= 0; i--) {
            var b = L[i], chaud = (.12 + .88 * vif) * voisins * (1 + .7 * S.souffle); b.feu += (borne(chaud * 1.25, 0, 1) - b.feu) * Math.min(1, h / 45);
            if (b.eau > 0) { var e = Math.min(b.eau, 2.2e-4 * b.feu * h * (1 + vif)); b.eau -= e; fu += e * 3; }
            var sec = 1 - borne(b.eau / (b.m0 * .2), 0, 1) * .8, r = Math.min(b.m, gaz * 1e-3 * Math.pow(borne(b.m / b.m0, .05, 1), .6) * Math.pow(b.m0 / .7, .8) * b.feu * sec * Math.sqrt(air) * h); b.m -= r; S.brule += r; S.braise += r * .2;
            var allume = borne((b.feu - .22) * 3.2, 0, 1); pw += r * .8 * 14e6 * allume; fu += r * .8 * (1 - allume * .93) * 2.2; if (b.m < b.m0 * .03) L.splice(i, 1);
          }
          var rb = Math.min(S.braise, S.braise * (1 / 2300) * air * h); S.braise -= rb; S.cendre += rb * .06; S.brule += 0; var kF = pw / h / 1000, kB = rb * 30e6 * .92 / h / 1000, q = Math.min(1, h / 6);
          S.kwFlamme += (kF - S.kwFlamme) * q; S.kwBraise += (kB - S.kwBraise) * q; S.fumee += (borne(fu / h / 3.2e-4, 0, 1) - S.fumee) * Math.min(1, h / 5); S.flamme = borne(S.kwFlamme / 11, 0, 1.4); S.souffle *= Math.exp(-h / 7);
        }
        return F;
      },
      /* ce qui arrive sous la marmite : le feu ouvert perd l'essentiel de sa chaleur (part utile : repère, contrôlé avec le bois que brûle une cuite d'alambic) */
      sous: function (part) { return (S.kwFlamme * .17 + S.kwBraise * .2) * (part == null ? 1 : part); },
      etat: function () { var m = 0; L.forEach(function (b) { m += b.m; }); return { buches: L.length, bois: m, braise: S.braise, cendre: S.cendre, flamme: S.flamme, kw: S.kwFlamme + S.kwBraise, kwFlamme: S.kwFlamme, kwBraise: S.kwBraise, fumee: S.fumee, souffle: S.souffle, brule: S.brule, temps: S.temps }; }
    };
    for (var k = 0; k < (o.bois || 0); k++) F.bois(.7); return F;
  }

  /* ------------------------------------------------------------------ ce qu'on met dans la marmite */
  /* cp : chaleur massique (kJ/kg/K) ; eau : part d'eau ; rend : part de cette eau qu'il lâche en cuisant ; cru, cuit : couleurs à l'œil (repères) */
  var VIVRES = {
    huile: { nom: 'l’huile', cp: 2, eau: 0, rend: 0, liquide: 1 }, eau: { nom: 'l’eau', cp: 4.18, eau: 1, rend: 0, liquide: 1 },
    poulet: { nom: 'le poulet', cp: 3.4, eau: .7, rend: .22, dur: 1500, cru: [.86, .56, .47], cuit: [.7, .36, .13] },
    oignon: { nom: 'les oignons', cp: 3.8, eau: .88, rend: .5, dur: 420, cru: [.93, .86, .82], cuit: [.62, .33, .1] },
    epices: { nom: 'l’ail, le gingembre et le sel pilés', cp: 3.4, eau: .6, rend: .5, dur: 180, cru: [.88, .8, .55], cuit: [.6, .38, .12] },
    tomate: { nom: 'les tomates', cp: 3.95, eau: .93, rend: .72, dur: 560, cru: [.82, .1, .05], cuit: [.62, .1, .03] },
    curcuma: { nom: 'le safran péi', cp: 1.8, eau: .1, rend: 0, dur: 120, cru: [.9, .5, .03], cuit: [.78, .4, .03] },
    thym: { nom: 'le thym', cp: 3, eau: .7, rend: .3, dur: 300, cru: [.25, .36, .16], cuit: [.2, .22, .08] },
    saucisse: { nom: 'les saucisses', cp: 3, eau: .52, rend: .15, dur: 1100, cru: [.62, .24, .16], cuit: [.42, .13, .06] },
    riz: { nom: 'le riz', cp: 1.8, eau: .12, rend: 0, dur: 900, cru: [.95, .94, .88], cuit: [.98, .98, .95] }
  };

  /* ------------------------------------------------------------------ la marmite */
  function marmite(o) {
    o = o || {}; var F = o.foyer || null, B = bout(o.altitude == null ? 1400 : o.altitude), CM = (o.masse || 2.6) * .9, AIR = o.air == null ? 22 : o.air, L = [], J = [];
    var S = { fond: AIR, dedans: AIR, eau: 0, gras: 0, couvert: false, vapeur: 0, parti: 0, colle: 0, brule: 0, remue: 0, temps: 0, part: o.part == null ? 1 : o.part, tourne: 0 };
    function cap() { var c = S.eau * 4.18 + S.gras * 2; L.forEach(function (a) { c += (a.kg - a.rendu) * a.v.cp; }); return c; }
    var M = {
      vivres: L, journal: J, bout: B,
      ajouter: function (quoi, kg) {
        var v = VIVRES[quoi]; if (!v) throw new Error('KwFX_BOUCAN : vivre inconnu, ' + quoi); var c0 = cap(), c1 = kg * v.cp; if (c0 + c1 > 0) S.dedans = (S.dedans * c0 + AIR * c1) / (c0 + c1);
        J.push({ quoi: quoi, kg: kg, a: S.temps, fond: S.fond });
        if (quoi === 'huile') { S.gras += kg; return M; } if (quoi === 'eau') { S.eau += kg; S.fond = mel(S.fond, S.dedans, .6); return M; }
        L.push({ quoi: quoi, v: v, kg: kg, rendu: 0, cuit: 0, brun: 0, a: S.temps }); return M;
      },
      couvrir: function (x) { S.couvert = x == null ? !S.couvert : !!x; return M; },
      remuer: function () { S.remue = 1; S.tourne++; S.colle *= .35; return M; },
      ecarter: function (part) { S.part = borne(part, 0, 1); return M; },
      maj: function (dt) {
        var n = Math.max(1, Math.ceil(dt / 1.5)), h = dt / n;
        while (n--) {
          S.temps += h; var q = F ? F.sous(S.part) * 1000 : (o.puissance || 0) * 1000, C = Math.max(.02, cap()), mouille = borne(S.eau / .07, 0, 1), film = borne(S.gras / .02, 0, 1), k = 7 + 24 * film + 95 * mouille; if (C < .05) k = 0;
          var Qf = k * (S.fond - S.dedans); S.fond += (q - Qf - 5.2 * (S.fond - AIR)) * h / (CM * 1000);
          var perte = (S.couvert ? 1.6 : 3.4) * (S.dedans - AIR), evap = 0, net = (Qf - perte) * h;
          if (S.eau > 0 && S.dedans > 45) { var ev = (S.couvert ? .12 : 1) * 5.5e-5 * Math.exp((S.dedans - B) / 14) * h; evap = Math.min(S.eau, ev); net -= evap * 2257e3; }
          S.dedans += net / (C * 1000); if (S.dedans > B && S.eau > 1e-4) { var trop = (S.dedans - B) * C * 1000, e2 = Math.min(S.eau, trop / 2257e3 * (S.couvert ? .35 : 1)); evap += e2; S.dedans = S.couvert ? B : S.dedans - e2 * 2257e3 / (C * 1000); if (S.dedans > B + 1) S.dedans = B + 1; }
          S.eau = Math.max(0, S.eau - evap); S.parti += evap; S.vapeur += (evap / h * 1000 - S.vapeur) * Math.min(1, h / 3);
          /* la surface qui touche le fond : tant qu'il reste de l'eau elle ne dépasse pas l'ébullition, donc rien ne roussit */
          var sec = 1 - borne(S.eau / .05, 0, 1), Ts = mel(Math.min(S.dedans, B + 4), S.dedans + .62 * (S.fond - S.dedans), sec * (.35 + .65 * film));
          L.forEach(function (a) {
            var T = Math.max(S.dedans, Ts * .6 + S.dedans * .4); a.cuit = Math.min(1.6, a.cuit + borne((T - 55) / 40, 0, 1.4) / (a.v.dur || 600) * h);
            var veut = a.kg * a.v.eau * a.v.rend * borne(a.cuit, 0, 1); if (veut > a.rendu) { S.eau += veut - a.rendu; if (a.quoi === 'poulet' || a.quoi === 'saucisse') S.gras += (veut - a.rendu) * .12; a.rendu = veut; }
            if (Ts > 118) { var part = borne(.35 + .65 * S.remue, 0, 1), r = Math.exp((Ts - 160) / 21) / 340 * (.45 + .55 * part) * (a.quoi === 'curcuma' || a.quoi === 'epices' ? 1.7 : 1); a.brun = Math.min(2.4, a.brun + r * h); }
          });
          if (S.remue < .2 && Ts > 135 && L.length) S.colle = Math.min(1, S.colle + (Ts - 135) / 40 / 260 * h); if (S.colle > .75) S.brule = Math.min(1, S.brule + h / 240); S.remue *= Math.exp(-h / 9); S.surface = Ts;
        }
        return M;
      },
      part: function (quoi) { for (var i = L.length - 1; i >= 0; i--) if (L[i].quoi === quoi) return L[i]; return null; },
      /* la couleur du jus : les tomates le rougissent, le safran péi le dore, le roussi le brunit (mélange à l'œil, repère) */
      couleur: function () {
        var t = 0, s = 0, b = 0, m = 0; L.forEach(function (a) { var x = borne(a.cuit, 0, 1); if (a.quoi === 'tomate') t += a.kg * x; if (a.quoi === 'curcuma') s += a.kg * 40 * (.4 + .6 * x); if (a.quoi !== 'thym') { b += a.brun * a.kg; m += a.kg; } });
        b = m ? borne(b / m, 0, 1.4) : 0; var c = [.66, .42, .1], kt = borne(t * 3.2, 0, .8), ks = borne(s * 1.6, 0, .55); c = [mel(c[0], .72, kt), mel(c[1], .11, kt), mel(c[2], .02, kt)]; c = [mel(c[0], .86, ks), mel(c[1], .36, ks), mel(c[2], .015, ks)]; var kb = borne(b * .32, 0, .5); return [mel(c[0], .2, kb), mel(c[1], .075, kb), mel(c[2], .015, kb)];
      },
      etat: function () { var kg = 0, br = 0, cu = 1.6; L.forEach(function (a) { kg += a.kg - a.rendu; br = Math.max(br, a.brun); cu = Math.min(cu, a.cuit); }); return { fond: S.fond, dedans: S.dedans, surface: S.surface == null ? S.dedans : S.surface, bout: B, boue: S.eau > .02 && S.dedans > B - 1.2, eau: S.eau, gras: S.gras, vapeur: S.vapeur, parti: S.parti, couvert: S.couvert, colle: S.colle, brule: S.brule, vivres: kg, brun: br, cuit: L.length ? cu : 0, couleur: M.couleur(), temps: S.temps, remue: S.remue }; }
    };
    return M;
  }

  /* ------------------------------------------------------------------ l'alambic à géranium */
  /* Mesures de Demarne (Cirad, 1991) : cuve de 90 cm sur 130, 250 L d'eau, 300 kg de géranium, environ 100 L de vapeur, 500 à 750 g d'essence, 60 à 130 kg de bois.
   * L'essence sort vite au début puis de moins en moins : loi du premier ordre, réglée pour que l'essentiel soit passé après 60 L (repère). */
  function alambic(o) {
    o = o || {}; var B = bout(o.altitude == null ? 1200 : o.altitude), E0 = o.essence || 625, S = { eau: 250, t: 15, passe: 0, essence: 0, charge: o.charge !== false, bac: 18, feu: o.feu == null ? 1 : o.feu, temps: 0, vapeur: 0, bois: 0, joint: 1 };
    var A = {
      bout: B,
      regler: function (q) { ['feu', 'charge'].forEach(function (k) { if (q && q[k] != null) S[k] = q[k]; }); return A; },
      maj: function (dt) {
        var n = Math.max(1, Math.ceil(dt / 10)), h = dt / n;
        while (n--) {
          S.temps += h; var kgs = .0062 * S.feu, q = kgs * 15e6 * .2; S.bois += kgs * h; var per = 14 * (S.t - 20), C = S.eau * 4180 + (S.charge ? 300 * 3700 * borne((S.t - 60) / 35, 0, 1) * .12 : 0) + 250000;   /* le four de pierre garde sa part */
          if (S.t < B) { S.t = Math.min(B, S.t + (q - per) * h / C); S.vapeur *= .9; } else { var v = Math.max(0, (q - per) / 2257e3), m = Math.min(S.eau - 60, v * h); if (m < 0) m = 0; S.eau -= m; S.vapeur += (m / h - S.vapeur) * .2; if (S.charge) { S.passe += m; S.essence = E0 * (1 - Math.exp(-S.passe / 34)); } S.bac = Math.min(78, S.bac + m * 2257e3 * .82 / (900 * 4180) - (S.bac - 18) * h / 21000); }
        }
        return A;
      },
      etat: function () { return { eau: S.eau, dedans: S.t, bout: B, boue: S.t >= B - .1, vapeur: S.vapeur * 1000, passe: S.passe, essence: S.essence, part: S.essence / E0, bac: S.bac, bois: S.bois, temps: S.temps, feu: S.feu }; }
    };
    return A;
  }

  /* ------------------------------------------------------------------ les recettes, avec leurs sources */
  var SRC = { jaccoud: 'Arnold Jaccoud, « Ki sa nou lé… Sé nou ki fé ! », Parallèle Sud (photos de Mafate, 2004-2006)', rdm: 'Réunionnais du monde, « La différence entre rougail et carry »', attitude: '974 Attitude, « L’assiette créole » (d’après Christian Antou)', univile: 'Univile, « Cuisine au feu de bois à La Réunion »', demarne: 'Demarne, « Distiller le géranium rosat à La Réunion », Cirad, 1991' };
  var RECETTES = {
    'cari-poulet': { nom: 'Le cari poulet', marmite: [
      { quoi: 'huile', kg: .06, dit: 'Un fond d’huile dans la marmite chaude.', quand: { fond: 120 } },
      { quoi: 'poulet', kg: 1.4, dit: 'Le poulet d’abord : on le fait dorer.', quand: { fond: 165 }, jusque: { brun: .42 }, source: 'rdm' },
      { quoi: 'oignon', kg: .3, dit: 'Les oignons, à roussir dans le gras.', jusque: { brun: .35 }, source: 'univile' },
      { quoi: 'epices', kg: .07, dit: 'L’ail, le gingembre et le gros sel, pilés ensemble.', jusque: { secondes: 70 }, source: 'univile' },
      { quoi: 'curcuma', kg: .006, dit: 'Le safran péi : c’est lui qui fait le cari.', jusque: { secondes: 40 }, source: 'rdm' },
      { quoi: 'tomate', kg: .35, dit: 'Les tomates coupées, qui fondent.', jusque: { cuit: .8 }, source: 'rdm' },
      { quoi: 'thym', kg: .004, dit: 'Le thym.', jusque: { secondes: 10 }, source: 'rdm' },
      { quoi: 'eau', kg: .35, dit: 'Un peu d’eau, puis on couvre et on laisse mijoter.', couvrir: true, jusque: { secondes: 1500 }, source: 'rdm' }] }
  };

  /* ------------------------------------------------------------------ le cuisinier : il suit la recette, souffle, remue, écarte la marmite */
  function cuisinier(o) {
    var F = o.foyer, M = o.marmite, R = typeof o.recette === 'string' ? RECETTES[o.recette] : o.recette, E = R.marmite, i = -1, depuis = 0, ev = o.sur || function () {}, S = { fini: false, i: -1, attend: '' }, rem = 0, part = 1;
    return {
      etat: function () { return { etape: i, sur: E.length, fini: S.fini, attend: S.attend, dit: i >= 0 && E[i] ? E[i].dit : 'On attend que la marmite soit chaude.', suivant: E[i + 1] || null }; },
      maj: function (dt) {
        if (S.fini) return; depuis += dt; rem += dt; var e = M.etat(), c = E[i], n = E[i + 1], f = F.etat(), mijote = c && c.couvrir, veut = mijote ? 1.1 : 1.9;
        if (f.bois < veut * .62 && f.buches < 5) { F.bois(.7); ev('bois'); } if (f.flamme < .25 && f.bois > .4 && f.souffle < .2) { F.souffler(1); ev('kalume'); }
        var haut = mijote ? 128 : 192; part += ((e.fond > haut ? .3 : e.fond > haut - 14 ? .62 : 1) - part) * Math.min(1, dt / 12); M.ecarter(part);
        if (c && !mijote && rem > 22 && e.vivres > .05) { rem = 0; M.remuer(); ev('remuer'); } if (mijote && rem > 240) { rem = 0; M.remuer(); ev('remuer'); }
        var pret = !c; if (c) { var j = c.jusque || {}, a = M.part(c.quoi); pret = j.secondes ? depuis >= j.secondes : j.brun ? (a && a.brun >= j.brun) || depuis > 1500 : j.cuit ? (a && a.cuit >= j.cuit) || depuis > 1200 : true; }
        if (!pret) return; if (!n) { S.fini = true; M.couvrir(false); ev('fini'); return; } if (n.quand && e.fond < n.quand.fond && depuis < 900) { S.attend = 'chaleur'; return; }
        S.attend = ''; i++; depuis = 0; rem = 0; M.ajouter(n.quoi, n.kg); if (n.couvrir) M.couvrir(true); ev('ajout', n, i);
      }
    };
  }

  /* ================================================================== LE RENDU (three.js, WebGLRenderer) */
  var coupe = function () { try { return /[?&]boucan=0/.test(global.location.search); } catch (e) { return false; } };
  var BRUIT = 'float kh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  /* corps noir approché, de la braise sombre au jaune (kelvins réduits : 0 = 900 K, 1 = 1 500 K) */
  var NOIR = 'vec3 kc(float t){return vec3(1.,.03+.46*t*t+.12*t,.003+.16*t*t*t*t)*(.1+.9*t+1.5*t*t);}';

  /* la flamme : un volume parcouru pas à pas. marmite : { y, r } en unités locales, la flamme s'écarte et lèche le fond. points : les bûches qui la nourrissent */
  function flamme(T, o) {
    if (coupe()) return null; o = Object.assign({ large: 3, haut: 5, pas: 30, eclat: .95 }, o || {}); var pts = (o.points || [[0, 0], [.8, .3], [-.7, .4], [.1, -.7]]).slice(0, 5), P = []; for (var i = 0; i < 5; i++) P.push(new T.Vector3(pts[i % pts.length][0], pts[i % pts.length][1], .6 + .4 * ((i * .618) % 1)));
    var U = { t: { value: 0 }, f: { value: 0 }, s: { value: 0 }, W: { value: new T.Vector2(o.large, o.haut) }, P: { value: P }, M: { value: new T.Vector3(o.marmite ? o.marmite.y : 99, o.marmite ? o.marmite.r : 0, 0) }, e: { value: o.eclat }, v: { value: new T.Vector2(0, 0) }, ci: { value: new T.Vector3() } };
    var m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.FrontSide, defines: { PAS: o.pas },
      vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 q;uniform float t,f,s,e;uniform vec2 W,v;uniform vec3 P[5];uniform vec3 M,ci;' + BRUIT + NOIR +
        'float dens(vec3 p,out float c){float y=p.y/(W.y*max(.12,f));c=0.;if(y>1.35||p.y<0.)return 0.;vec3 w=p;w.xz-=v*y*y*W.y*.35;float tu=t*(2.3+s*1.6);vec3 b=vec3(w.x*1.15,w.y*.62-tu,w.z*1.15);float n1=kn(b),n2=kn(b*2.3+vec3(3.1,-tu*.8,1.7)),n3=kn(b*4.9+vec3(0.,-tu*1.4,5.));vec2 d=(vec2(n1,kn(b+17.3))-.5)*(.35+1.7*y)*W.x*.55;w.xz+=d;' +
        'float k=smoothstep(M.x-1.4,M.x+.1,p.y);float r=length(w.xz);w.xz*=mix(1.,clamp(1.-M.y*.62/max(r,.01),.05,1.),k);float a=0.;for(int i=0;i<5;i++){float l=P[i].z;float h=y/l;vec2 z=w.xz-P[i].xy*(1.-.72*min(1.,y));float g=(.42+.24*n2)*W.x*.5*(1.-smoothstep(.25,1.15,h))*(.7+.3*l);a=max(a,smoothstep(g,g*.22,length(z))*(1.-smoothstep(.55,1.2,h)));}' +
        'a*=smoothstep(.16,.62,n1*.5+n2*.32+n3*.18+a*.34-.32*y);c=a*(1.-.5*y);return a;}' +
        'void main(){vec3 d=normalize(q-ci);vec3 B=vec3(W.x,W.y,W.x);vec3 iv=1./d;vec3 a=(vec3(-B.x,0.,-B.z)-q)*iv,b=(B-q)*iv;vec3 mx=max(a,b);float te=min(mx.x,min(mx.y,mx.z));if(M.y>0.){if(q.y>M.x&&length(q.xz)<M.y*1.03)discard;/* le flanc de la marmite arrête le regard */vec2 o2=q.xz,d2=d.xz;float A=dot(d2,d2),BB=dot(o2,d2),C=dot(o2,o2)-M.y*M.y*.96,D=BB*BB-A*C;if(D>0.){float h=(-BB-sqrt(D))/A;if(h>0.&&q.y+d.y*h>M.x)te=min(te,h);}float hy=(M.x-q.y)*iv.y;if(hy>0.&&length(q.xz+d.xz*hy)<M.y&&d.y>0.)te=min(te,hy);}' +
        'float dt=te/float(PAS);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+t)*43758.5453);vec3 C=vec3(0.);float op=0.;for(int i=0;i<PAS;i++){vec3 p=q+d*(float(i)+j)*dt;float c;float a=dens(p,c);if(a>.003){float x=a*dt*1.15;vec3 k=kc(clamp(c*1.02,0.,1.));/* le bleu au pied de la flamme */k+=vec3(.02,.07,.3)*smoothstep(.5,0.,p.y)*a*.6;C+=(1.-op)*k*x;op+=(1.-op)*x*.5;}}gl_FragColor=vec4(C*e*smoothstep(0.,.1,f),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    var g = new T.Mesh(new T.BoxGeometry(o.large * 2, o.haut, o.large * 2).translate(0, o.haut / 2, 0), m); g.renderOrder = 6; g.frustumCulled = false; var inv = new T.Matrix4(); g.onBeforeRender = function (r, sc, cam) { inv.copy(g.matrixWorld).invert(); U.ci.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); };
    var f = 0, but = 0, so = 0; return { objet: g, uniforms: U, regler: function (q) { if (q.force != null) but = q.force; if (q.souffle != null) so = q.souffle; if (q.net) f = but; if (q.vent) U.v.value.set(q.vent[0], q.vent[1]); if (q.marmite) U.M.value.set(q.marmite.y, q.marmite.r, 0); if (q.pas && m.defines.PAS !== q.pas) { m.defines.PAS = q.pas; m.needsUpdate = true; } }, force: function () { return f; }, maj: function (dt) { U.t.value += dt; f += (but - f) * Math.min(1, dt * 1.7); U.s.value += (so - U.s.value) * Math.min(1, dt * 4); U.f.value = Math.min(1.15, .12 + f) * (f < .02 ? f * 8 : 1); g.visible = f > .015; }, liberer: function () { g.geometry.dispose(); m.dispose(); } };
  }

  /* la braise : une matière de three.js à qui on ajoute l'incandescence. Le bout de bûche près du cœur du feu noircit, se fend et rougeoie */
  function braise(T, mat, o) {
    o = Object.assign({ coeur: [0, 0, 0], rayon: 1.6, echelle: 2.2, force: 1 }, o || {}); var U = { kCoeur: { value: new T.Vector3().fromArray(o.coeur) }, kRay: { value: o.rayon }, kChaud: { value: 0 }, kT: { value: 0 }, kEch: { value: o.echelle }, kForce: { value: o.force }, kTout: { value: o.tout ? 1 : 0 } };
    mat.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 kP;varying vec3 kL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 kw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n kw=instanceMatrix*kw;\n#endif\n kP=(modelMatrix*kw).xyz;kL=transformed+vec3(modelMatrix[3].xyz)*.37;');
      s.fragmentShader = 'varying vec3 kP;varying vec3 kL;uniform vec3 kCoeur;uniform float kRay,kChaud,kT,kEch,kForce,kTout;' + BRUIT + NOIR + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float kd=length((kP-kCoeur)*vec3(1.,.8,1.));float kn0=kn(kL*kEch*.8);float kcu=mix(smoothstep(kRay*1.35,kRay*.55,kd+(kn0-.5)*kRay*.7),1.,kTout);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.015,.014)+.03*kn(kL*kEch*6.),kcu*.94);float ccd=smoothstep(kRay*1.5,kRay*1.2,kd)*(1.-kcu)*.45;diffuseColor.rgb*=1.-ccd;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float kv=kn(kL*kEch*2.6+vec3(0.,kT*.05,0.));float kf=1.-smoothstep(.0,.2,abs(kv-.5));float kp=.62+.38*kn(vec3(kL.xz*1.7,kT*.9));float kq=kcu*smoothstep(kRay*1.1,kRay*.2,mix(kd,0.,kTout*.6));float ke=kq*kChaud*kp*(.3+.34*kf)*smoothstep(.3,.72,kn(kL*kEch*.9+7.)*.75+kn(kL*kEch*2.1)*.3+.16*kChaud);totalEmissiveRadiance+=kc(clamp(ke,0.,1.))*ke*1.25*kForce;/* la cendre blanchit ce qui a fini de brûler */diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.4,.38),kcu*(1.-kq*kChaud)*.5*smoothstep(.45,.75,kn(kL*kEch*3.+3.))*max(0.,normal.y));'); };
    mat.customProgramCacheKey = function () { return 'kwboucan-braise'; }; mat.needsUpdate = true; return { uniforms: U, regler: function (q) { if (q.chaud != null) U.kChaud.value = q.chaud; if (q.coeur) U.kCoeur.value.fromArray(q.coeur); }, maj: function (dt) { U.kT.value += dt; } };
  }

  /* fumée et vapeur : des bouffées de bruit, sans disque visible. naitre(i, h) rend { p:[x,y,z], v:[x,y,z] } ; plafond : la fumée s'étale sous le toit */
  function fumee(T, o) {
    if (coupe()) return null; o = Object.assign({ n: 60, couleur: [.7, .76, .84], taille: 3, duree: 6, opacite: .12, grossit: 3, plafond: 1e9, graine: 11 }, o || {}); var h = alea(o.graine), n = o.n, A = new Float32Array(n * 4), D = new Float32Array(n * 3), L = [], G = new T.InstancedBufferGeometry(), q0 = new T.PlaneGeometry(1, 1); G.index = q0.index; G.setAttribute('position', q0.attributes.position); G.setAttribute('uv', q0.attributes.uv); var a0 = new T.InstancedBufferAttribute(A, 4), a1 = new T.InstancedBufferAttribute(D, 3); G.setAttribute('kA', a0); G.setAttribute('kD', a1); G.instanceCount = n;
    var U = { c: { value: new T.Vector3().fromArray(o.couleur) }, s: { value: o.taille }, g: { value: o.grossit }, o: { value: o.opacite }, feu: { value: new T.Vector4(0, -99, 0, 0) } };
    var m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 kA;attribute vec3 kD;uniform float s,g;varying vec2 v;varying float a,r;varying vec3 w;void main(){v=uv-.5;a=kA.w;r=kD.x;float c=cos(kD.x*6.28+a*kD.y),z=sin(kD.x*6.28+a*kD.y);vec2 p=mat2(c,-z,z,c)*position.xy*s*(1.+a*g)*(.7+.6*kD.z);vec4 e=modelViewMatrix*vec4(kA.xyz,1.);w=(modelMatrix*vec4(kA.xyz,1.)).xyz;e.xy+=p;gl_Position=projectionMatrix*e;}', fragmentShader: 'uniform vec3 c;uniform float o;uniform vec4 feu;varying vec2 v;varying float a,r;varying vec3 w;' + BRUIT + 'void main(){float d=length(v)*2.;if(a<0.||d>1.)discard;float n=kn(vec3(v*3.2+r*31.,a*2.4))*.62+kn(vec3(v*7.4+r*17.,a*4.))*.38;float k=smoothstep(1.,.1,d+(.5-n)*.9)*smoothstep(0.,.14,a)*(1.-smoothstep(.45,1.,a))*o;vec3 l=c+vec3(1.,.36,.09)*feu.w/(1.+.12*dot(w-feu.xyz,w-feu.xyz));gl_FragColor=vec4(l,k*(.55+.7*n));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    var g = new T.Mesh(G, m); g.frustumCulled = false; g.renderOrder = 7; for (var i = 0; i < n; i++) { L.push({ p: [0, 0, 0], v: [0, 0, 0], a: i / n * o.duree, d: o.duree * (.7 + h() * .6), vif: false }); D[i * 3] = h(); D[i * 3 + 1] = (h() - .5) * 2.4; D[i * 3 + 2] = h(); } a1.needsUpdate = true; var f = 0;
    return { objet: g, uniforms: U, regler: function (q) { if (q.force != null) f = borne(q.force, 0, 1); if (q.opacite != null) U.o.value = q.opacite; if (q.couleur) U.c.value.fromArray(q.couleur); if (q.feu) U.feu.value.set(q.feu[0], q.feu[1], q.feu[2], q.feu[3]); }, remplir: function () { for (var i = 0; i < 120; i++) this.maj(o.duree / 80); }, maj: function (dt) { var vu = false; L.forEach(function (b, i) { b.a += dt; if (b.a >= b.d) { var z = o.naitre(i, h); b.p = z.p.slice(); b.v = z.v.slice(); b.a = 0; b.vif = h() < f; } var pl = b.p[1] > o.plafond; for (var k = 0; k < 3; k++) b.p[k] += b.v[k] * dt * (k === 1 && pl ? 0 : 1); if (pl) { b.v[0] += (b.p[0] > (o.centre || 0) ? 1 : -1) * dt * .5; } A[i * 4] = b.p[0]; A[i * 4 + 1] = b.p[1]; A[i * 4 + 2] = b.p[2]; A[i * 4 + 3] = b.vif ? b.a / b.d : -1; vu = vu || b.vif; }); a0.needsUpdate = true; g.visible = vu; }, liberer: function () { G.dispose(); m.dispose(); } };
  }

  /* un rayon de soleil dans la fumée : un prisme parcouru analytiquement. de : centre de l'ouverture ; dir : sens de la lumière ; cote : demi-largeurs ; long : jusqu'où */
  function rayon(T, o) {
    if (coupe()) return null; o = Object.assign({ cote: [1, 3], long: 30, couleur: [1, .9, .74], force: .5 }, o || {}); var U = { t: { value: 0 }, f: { value: o.force }, c: { value: new T.Vector3().fromArray(o.couleur) }, H: { value: new T.Vector3(o.cote[0], o.cote[1], o.long) }, ci: { value: new T.Vector3() } };
    var m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.FrontSide, vertexShader: 'varying vec3 q;varying vec3 w;void main(){q=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 q;varying vec3 w;uniform float t,f;uniform vec3 c,H,ci;' + BRUIT + 'void main(){vec3 d=normalize(q-ci);vec3 iv=1./d;vec3 a=(vec3(-H.xy,0.)-q)*iv,b=(H-q)*iv;vec3 mx=max(a,b);float te=min(mx.x,min(mx.y,mx.z));float s=0.;for(int i=0;i<8;i++){vec3 p=q+d*te*(float(i)+.5)/8.;float e=smoothstep(1.,.35,abs(p.x)/H.x)*smoothstep(1.,.35,abs(p.y)/H.y);s+=e*(.35+.9*kn(vec3(p.xy*.55,p.z*.16)+vec3(t*.05,-t*.11,t*.04)))*smoothstep(H.z,H.z*.35,p.z);}gl_FragColor=vec4(c*f*s/8.*min(te,H.x*3.)*.5/H.x*1.6,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    var g = new T.Mesh(new T.BoxGeometry(o.cote[0] * 2, o.cote[1] * 2, o.long).translate(0, 0, o.long / 2), m), d = new T.Vector3().fromArray(o.dir).normalize(); g.position.fromArray(o.de); g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); g.renderOrder = 8; var inv = new T.Matrix4(); g.onBeforeRender = function (r, sc, cam) { inv.copy(g.matrixWorld).invert(); U.ci.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); };
    return { objet: g, uniforms: U, regler: function (q) { if (q.force != null) U.f.value = q.force; if (q.couleur) U.c.value.fromArray(q.couleur); g.visible = U.f.value > .004; }, maj: function (dt) { U.t.value += dt; } };
  }

  /* la sauce : un disque qui frémit. boue 0..1 : grosseur et nombre des bulles ; gras 0..1 : les yeux d'huile ; tour : le sens de la cuillère */
  function sauce(T, o) {
    if (coupe()) return null; o = Object.assign({ rayon: 1.5, segments: 72 }, o || {}); var U = { kT: { value: 0 }, kB: { value: 0 }, kG: { value: 0 }, kC: { value: new T.Vector3(.5, .2, .05) }, kR: { value: o.rayon }, kA: { value: 0 } }, m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, metalness: 0, clearcoat: .55, clearcoatRoughness: .14 });
    m.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 kP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n kP=position;');
      s.fragmentShader = 'varying vec3 kP;uniform float kT,kB,kG,kR,kA;uniform vec3 kC;' + BRUIT + 'float kbu(vec2 p,float e,float v,out float br){p*=e;vec2 i=floor(p),f=fract(p)-.5;float h=0.;br=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));vec3 k=vec3(i+o,e);float a=kh(k),b=kh(k+9.1);float ph=fract(kT*v*(.6+.8*a)+b);if(kh(k+3.7+floor(kT*v*(.6+.8*a)+b))>kB*.95)continue;vec2 c=o+(vec2(kh(k+1.3),kh(k+2.9))-.5)*.55;float r=(.16+.3*a)*smoothstep(0.,.75,ph);float d=length(f-c)/r;if(ph<.86){if(d<1.){float z=sqrt(1.-d*d);if(z*r>h){h=z*r;br=smoothstep(.72,1.,d);}}}else{float w=(ph-.86)/.14;h+=.022*sin(d*6.-w*8.)*exp(-d*1.6)*(1.-w);}}return h/e;}' +
        'float kha(vec2 p,out float br){float b1,b2;float a=kbu(p,2.6,.55,b1),b=kbu(p+4.7,5.6,.9,b2);br=max(b1,b2);float c=cos(kA),s=sin(kA);vec2 q=mat2(c,-s,s,c)*p;return a+b+(.006+.026*kB)*kn(vec3(q.x*2.3+q.y*1.9,q.y*2.6-q.x*1.7,kT*.2))+(.001+.008*kB)*kn(vec3(q.y*7.-q.x*6.,q.x*8.+q.y*5.,kT*.35));}\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n float kbr;float kh0=kha(kP.xz,kbr);float c0=cos(kA),s0=sin(kA);vec2 kq=mat2(c0,-s0,s0,c0)*kP.xz;float ko=smoothstep(.62-.3*kG,.7-.3*kG,kn(vec3(kq*4.2,kT*.07))*.6+kn(vec3(kq*9.,1.))*.4)*step(.02,kG);vec3 kcol=kC*(.78+.24*kn(vec3(kq.x*2.+kq.y*1.3,kq.y*2.2-kq.x*1.1,3.))+.14*kn(vec3(kq.y*9.-kq.x*5.,kq.x*8.+kq.y*6.,3.)));kcol=mix(kcol,kC*vec3(1.35,1.15,.7)+vec3(.05,.025,0.),ko*.65);kcol=mix(kcol,kC*1.7+.05,kbr*.55);diffuseColor.rgb=kcol*(1.-.35*smoothstep(kR*.8,kR,length(kP.xz)));')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.12,ko*.8);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n float kz;float kx1=kha(kP.xz+vec2(.012,0.),kz),kz1=kha(kP.xz+vec2(0.,.012),kz);vec3 kN=normalize(vec3((kh0-kx1)/.012,1.,(kh0-kz1)/.012));normal=normalize((viewMatrix*vec4(kN,0.)).xyz);').replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normal;'); };
    m.customProgramCacheKey = function () { return 'kwboucan-sauce'; }; var g = new T.Mesh(new T.CircleGeometry(1, o.segments).rotateX(-Math.PI / 2), m); g.receiveShadow = true; g.geometry.scale(o.rayon, 1, o.rayon);
    return { objet: g, uniforms: U, regler: function (q) { if (q.boue != null) U.kB.value = q.boue; if (q.gras != null) U.kG.value = q.gras; if (q.couleur) U.kC.value.fromArray(q.couleur); }, tourner: function (a) { U.kA.value += a; }, maj: function (dt) { U.kT.value += dt; } };
  }

  /* ------------------------------------------------------------------ mémoire d'iakwfx */
  var SAVOIR = {
    sujet: 'feu de bois, marmite et alambic de La Réunion', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-boucan.js',
    resume: 'Le boucan, la cuisine de la cour, calculé avant d\'être dessiné : une bûche donne du gaz (la flamme) et du charbon (la braise), la marmite reçoit une petite part de cette chaleur, l\'eau bout plus tôt en altitude, et rien ne roussit tant qu\'il reste de l\'eau au fond. L\'alambic à géranium suit les mesures du Cirad.',
    sources: [SRC.jaccoud + ' : foyer sur barres de fer scellées dans des pierres de lave (« trépié »), bankar, kalumé, boucané', SRC.rdm + ' : ordre du cari, curcuma', SRC.attitude + ' : rougail chaud sans curcuma', SRC.univile + ' : roussir l\'oignon, boucan', SRC.demarne + ' : eau, charge, durée, bois et rendement de l\'alambic'],
    types: [
      { id: 'foyer', nom: 'Foyer', regle: 'F.bois(kg), F.souffler(force), F.maj(secondes). La flamme vient du gaz, la braise du charbon ; une bûche seule s\'éteint.' },
      { id: 'marmite', nom: 'Marmite', regle: 'M.ajouter(vivre, kg), M.remuer(), M.couvrir(), M.ecarter(part). M.etat() donne le fond, le dedans, l\'eau, la vapeur, le roussi et la couleur du jus.' },
      { id: 'alambic', nom: 'Alambic à géranium', regle: 'Contrôlé face au Cirad (1991) : ébullition en 1 h 30 à 2 h, 60 à 130 kg de bois, 500 à 750 g d\'essence.' },
      { id: 'flamme', nom: 'Flamme en volume', regle: 'Un volume parcouru pas à pas, que la marmite arrête. Donner la place et le rayon de la marmite.' },
      { id: 'sauce', nom: 'Sauce, fumée, braise, rayon', regle: 'Bulles selon l\'ébullition, fumée sans disque visible, incandescence ajoutée à une matière three.js, soleil dans la fumée.' }
    ],
    regles: [
      'Calculer le feu avant de le dessiner : sinon la flamme, la braise et la marmite racontent trois histoires différentes.',
      'Le curcuma (safran péi) fait le cari. Le rougail chaud n\'en a pas.',
      'Vérifier d\'où vient une photo : un article réunionnais peut être illustré par une photo de banque d\'images. Prendre celles dont le lieu et la date sont écrits.',
      'Couper, piler et suivre une recette au doigt : prendre KwFX_CUISSON. Ici, on conduit un vrai feu et un alambic.',
      'Une viande se vérifie à cœur, pas à l\'écran : ne jamais donner ces durées comme des consignes de cuisson.',
      'Pour une pièce fermée, baisser le ciel et l\'éclairage d\'environnement : c\'est le feu et la porte qui éclairent. Figer la carte d\'ombres du soleil tant que rien ne bouge.'
    ],
    limites: ['Quantités du cari, vitesse du feu, et du roussi : repères', 'Pas de son dans le module', 'Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad']
  };
  var API = { version: VERSION, bout: bout, foyer: foyer, marmite: marmite, alambic: alambic, cuisinier: cuisinier, recettes: RECETTES, sources: SRC, vivres: VIVRES, flamme: flamme, braise: braise, fumee: fumee, rayon: rayon, sauce: sauce, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  global.KwFX_BOUCAN = API; if (global.KwFX) global.KwFX.boucan = API;   /* KwFX.cuisine reste l'atelier 2D du moteur */
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
