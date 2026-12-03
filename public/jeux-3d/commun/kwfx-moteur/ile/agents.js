/* KwVie 1.0 — animaux et humains autonomes qui réagissent à leur environnement.
   Intelligence par utilité : chaque agent note ses options (manger, boire, dormir, fuir, s'abriter, prendre le soleil,
   voler en bande, chasser, suivre sa routine, saluer, arroser…) selon ses besoins, sa perception et la météo KwClimat,
   puis se déplace par comportements de pilotage (recherche, arrivée, fuite, nuée). Vue de profil (x horizontal, y vertical). */
(function (g, f) { const m = f(g.KwRuntime || (typeof require === 'function' ? require('./runtime.js') : null)); if (typeof module === 'object' && module.exports) module.exports = m; else g.KwVie = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function (RT) {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const SALUTS = ['Bonjour !', 'Koman i lé ?', 'I lé la !', 'Bon zourné !'];

  /* monde : { largeur, sol(x) -> y écran, altitude(x) -> m, etage(x), eau(x) -> 'mer'|'riviere'|null, lieux:{kaz:[x..]}, plantes:[{x, y, p}] } */
  function create(monde, opts = {}) {
    const rnd = RT.rng(opts.graine || 2026);
    const agents = [], log = [];
    let nextId = 1, T = 0;
    function journal(a, texte) { const l = log[log.length - 1]; if (l && l.texte === texte && l.qui === a.nom && T - l.t < 15) return; log.push({ t: +T.toFixed(1), qui: a.nom, texte }); if (log.length > 60) log.shift(); }

    function ajouter(profil, o = {}) {
      const c = profil.comportement || {};
      const a = {
        id: nextId++, nom: profil.nom, espece: profil.id, humain: !!o.humain, profil, c,
        x: o.x ?? rnd() * monde.largeur, y: 0, vx: 0, vy: 0, dir: 1, vol: !!c.vol, aqua: !!c.aquatique,
        faim: rnd() * 0.5, soif: rnd() * 0.4, energie: 0.6 + rnd() * 0.4, peur: 0, mouille: 0, froid: 0,
        action: 'errer', cible: null, minuteur: 0, bulle: null, anim: rnd() * 10, couleur: o.couleur || c.couleur || '#888',
        habits: o.habits || null, cheveux: o.cheveux || null, taille: c.taille || 1, altVol: 40 + rnd() * 120, perche: null, visible: true, hiberne: false
      };
      a.y = a.aqua ? monde.sol(a.x) + 10 : monde.sol(a.x);
      if (a.aqua) a.x = randomWater(a);
      agents.push(a); return a;
    }
    function randomWater(a) { for (let i = 0; i < 40; i++) { const x = rnd() * monde.largeur; if (monde.eau(x) === 'mer' || (a.c.role === 'migrateur' && monde.eau(x))) return x; } return 10; }
    function nearest(list, x) { let best = null, bd = 1e9; for (const v of list) { const d = Math.abs(v - x); if (d < bd) { bd = d; best = v; } } return best; }
    function lieu(nom, x) { const l = monde.lieux[nom]; return l && l.length ? nearest(l, x) : null; }

    /* ---- Décision par utilité ---- */
    function decide(a, env) {
      const c = a.c, nuit = env.lumiere < 0.12, actif = c.diurne === false ? nuit : !nuit;
      const pluie = env.pluie, tempete = env.meteo === 'cyclone' || env.vent > 0.85;
      const opts = [];
      if (a.humain) return decideHumain(a, env, pluie, tempete);
      // hibernation du tangue pendant l'hiver austral frais
      if (c.hiberne && env.saison === 'hiver' && env.temperature < 20) { a.hiberne = true; return ['hiberner', 1]; }
      a.hiberne = false;
      if (c.saisonMois && !c.saisonMois.includes(env.mois)) return ['absent', 1];
      opts.push(['errer', 0.25 + (actif ? 0.1 : -0.2)]);
      opts.push(['dormir', !actif ? 0.7 + (1 - a.energie) * 0.3 : (1 - a.energie) * 0.6]);
      opts.push(['manger', actif ? a.faim * 0.9 : a.faim * 0.2]);
      if (!a.aqua) opts.push(['boire', a.soif * 0.8]);
      opts.push(['fuir', a.peur * 1.3]);
      opts.push(['abri', (tempete ? 1.2 : 0) + pluie * (c.papillon ? 1 : a.vol ? 0.55 : 0.45) + (a.aqua ? -2 : 0)]);
      if (c.aimeSoleil) opts.push(['soleil', actif && env.lumiere > 0.5 && env.temperature < 30 ? 0.55 + (1 - env.temperature / 32) * 0.3 : 0]);
      if (c.groupe && actif && a.vol) opts.push(['nuee', 0.42]);
      if (c.role === 'predateur' && actif) opts.push(['chasser', 0.2 + a.faim * 0.8]);
      if (c.attireParLumiere && nuit && env.lumieresVille) opts.push(['lumiere', 0.75]);
      if (c.curieux && actif) opts.push(['curieux', c.curieux * 0.4]);
      opts.sort((p, q) => q[1] - p[1]);
      // hystérésis : on garde l'action en cours si elle reste proche du meilleur score
      const cur = opts.find(o => o[0] === a.action);
      if (cur && cur[1] > opts[0][1] - 0.08) return cur;
      return opts[0];
    }
    function decideHumain(a, env, pluie, tempete) {
      const h = env.heure, routine = a.profil.routine;
      let step = routine[routine.length - 1]; for (const r of routine) if (h >= r[0]) step = r;
      if (h < routine[0][0]) step = routine[routine.length - 1];
      if (tempete || (pluie > 0.5 && a.profil.abriPluie)) return ['abri', 1];
      if (a.profil.evitesHoule && env.vent > 0.6 && step[2] === 'lagon') return ['abri', 0.9];
      if (a.profil.arrosePlantes && env.sol < 0.3 && step[1] === 'travail') return ['arroser', 0.95];
      if (a.salueT > 0) return ['saluer', 1];
      return [step[1] === 'dormir' ? 'dormir' : 'routine:' + step[2] + ':' + step[1], 0.8];
    }

    /* ---- Exécution et pilotage ---- */
    function targetFor(a, action, env) {
      const c = a.c;
      switch (action) {
        case 'manger': {
          if (c.role === 'nectarivore' || c.role === 'frugivore') { const fl = monde.plantes.filter(p => p.p.floraison > 0.2 || (c.role === 'frugivore' && p.p.croissance > 0.6)); if (fl.length) { const t = fl.reduce((b, p) => Math.abs(p.x - a.x) < Math.abs(b.x - a.x) ? p : b); return { x: t.x, y: t.y - t.h * 0.7, plante: t }; } }
          if (a.aqua) return { x: randomWater(a), y: null };
          return { x: a.x + (rnd() - 0.5) * 120, y: null };
        }
        case 'boire': { const x = nearestWater(a.x); return { x, y: null }; }
        case 'abri': {
          if (a.vol || c.grimpeur) { const t = nearestPlant(a.x, true); if (t) return { x: t.x, y: t.y - t.h * 0.45, plante: t }; }
          const k = lieu('kaz', a.x) ?? lieu('gite', a.x); return { x: k ?? a.x, y: null };
        }
        case 'soleil': { const rock = lieu('rocher', a.x) ?? a.x; return { x: rock, y: null }; }
        case 'dormir': {
          if (a.humain) { const k = lieu(a.profil.id === 'randonneur' ? 'gite' : 'kaz', a.x); return { x: k ?? a.x, y: null }; }
          if (a.vol || c.grimpeur) { const t = nearestPlant(a.x, true); if (t) return { x: t.x, y: t.y - t.h * 0.6, plante: t }; }
          return { x: a.x, y: null };
        }
        case 'arroser': { const dry = monde.plantes.filter(p => p.p.eau < 0.45); if (dry.length) { const t = dry.reduce((b, p) => Math.abs(p.x - a.x) < Math.abs(b.x - a.x) ? p : b); return { x: t.x, y: null, plante: t, arrose: true }; } return { x: lieu('jardin', a.x) ?? a.x, y: null }; }
        case 'lumiere': { const k = lieu('kaz', a.x); return { x: k ?? a.x, y: monde.sol(k ?? a.x) - 50 }; }
        default:
          if (action.startsWith('routine:')) { const [, place] = action.split(':'); const x = lieu(place, a.x); return { x: x != null ? x + (rnd() - 0.5) * 40 : a.x, y: null }; }
          return null;
      }
    }
    function nearestWater(x) { let best = x, bd = 1e9; for (let i = 0; i < monde.largeur; i += 8) if (monde.eau(i) && Math.abs(i - x) < bd) { bd = Math.abs(i - x); best = i; } return best; }
    function nearestPlant(x, haute) { let best = null, bd = 1e9; for (const p of monde.plantes) { if (haute && p.h < 40) continue; const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = p; } } return best; }

    function perceive(a) {
      a.peur = Math.max(0, a.peur - 0.4 * (1 / 60));
      a.menace = null;
      for (const b of agents) {
        if (b === a || !b.visible) continue;
        const d = Math.hypot(b.x - a.x, b.y - a.y); if (d > (a.c.perception || 80)) continue;
        const predateur = b.c.role === 'predateur' && b.c.proies && b.c.proies.includes(a.espece);
        const humainEffraie = b.humain && !a.humain && (a.c.timide || 0) > 0.5 && b.action !== 'dormir';
        if (predateur || humainEffraie) { a.peur = clamp(a.peur + (predateur ? 0.08 : 0.03), 0, 1); a.menace = b; }
        if (a.humain && b.humain && d < 26 && !a.salueDeja?.has(b.id) && a.action.startsWith('routine') && b.action !== 'dormir') { a.salueT = 1.6; a.bulle = { texte: SALUTS[(rnd() * SALUTS.length) | 0], t: 1.6 }; (a.salueDeja ||= new Set()).add(b.id); journal(a, 'salue ' + b.nom); }
        if (a.humain && !b.humain && b.c.curieux && d < 60 && rnd() < 0.002) { a.bulle = { texte: 'Oh, un ' + b.nom.split(' (')[0].toLowerCase() + ' !', t: 2 }; }
      }
    }

    function update(dt, env) {
      T += dt;
      if (Math.floor(T / 90) !== Math.floor((T - dt) / 90)) for (const a of agents) if (a.salueDeja) a.salueDeja.clear();
      for (const a of agents) {
        a.anim += dt;
        // besoins
        const actifBase = a.action !== 'dormir' && a.action !== 'hiberner';
        a.faim = clamp(a.faim + dt * (a.hiberne ? 0.0005 : 0.012), 0, 1);
        a.soif = clamp(a.soif + dt * (0.008 + Math.max(0, env.temperature - 26) * 0.002), 0, 1);
        a.energie = clamp(a.energie + dt * (actifBase ? -0.01 : 0.04), 0, 1);
        a.mouille = clamp(a.mouille + dt * (env.pluie * (a.action === 'abri' ? 0.05 : 0.5) - 0.08), 0, 1);
        if (a.bulle) { a.bulle.t -= dt; if (a.bulle.t <= 0) a.bulle = null; }
        if (a.salueT > 0) a.salueT -= dt;
        perceive(a);
        a.minuteur -= dt;
        if (a.minuteur <= 0) {
          const [act] = decide(a, env);
          if (act !== a.action) { if (/abri|fuir|chasser|arroser|hiberner|absent/.test(act)) journal(a, libelle(act)); a.action = act; a.cible = targetFor(a, act, env); }
          else if (!a.cible || rnd() < 0.15) a.cible = targetFor(a, act, env);
          a.minuteur = 0.4 + rnd() * 0.4;
        }
        steer(a, dt, env);
      }
    }
    function libelle(act) { return { abri: 'se met à l’abri', fuir: 'fuit un danger', chasser: 'part en chasse', arroser: 'arrose les plantes assoiffées', hiberner: 'hiberne (hiver austral)', absent: 'a quitté les eaux de l’île', manger: 'mange', boire: 'va boire', dormir: 'dort' }[act] || act; }

    function steer(a, dt, env) {
      const c = a.c, vmax = (c.vitesse || 20) * (a.humain ? 1 : 1) * (a.action === 'fuir' ? 1.8 : a.action === 'dormir' || a.action === 'hiberner' ? 0 : 1) * (env.vent > 0.85 && a.vol ? 0.5 : 1);
      a.visible = a.action !== 'absent' && !(a.action === 'hiberner') && !(a.humain && (a.action === 'abri' || a.action === 'dormir') && Math.abs((a.cible?.x ?? a.x) - a.x) < 6);
      let tx = a.x, ty = null;
      if (a.action === 'fuir' && a.menace) { tx = a.x + Math.sign(a.x - a.menace.x || 1) * 200; ty = a.vol ? a.y - 60 : null; }
      else if (a.action === 'chasser') { const proie = agents.filter(b => b.visible && c.proies && c.proies.includes(b.espece)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; if (proie) { tx = proie.x; ty = proie.y - 30; if (Math.hypot(proie.x - a.x, proie.y - a.y) < 18) { a.faim = 0; proie.peur = 1; journal(a, 'manque de peu un ' + proie.nom.split(' (')[0].toLowerCase()); a.minuteur = 2; a.action = 'errer'; } } else { tx = a.x + Math.sin(a.anim * 0.2) * 200; } }
      else if (a.action === 'nuee') { let cx = 0, cy = 0, n = 0, sx = 0, sy = 0; for (const b of agents) if (b !== a && b.espece === a.espece && b.visible) { const d = Math.hypot(b.x - a.x, b.y - a.y); if (d < 140) { cx += b.x; cy += b.y; n++; if (d < 18) { sx += a.x - b.x; sy += a.y - b.y; } } } tx = n ? cx / n + sx * 2 + Math.sin(a.anim * 0.5 + a.id) * 60 : a.x + Math.sin(a.anim * 0.3 + a.id) * 120; ty = n ? cy / n + sy * 2 : null; }
      else if (a.action === 'errer' || a.action === 'curieux') { if (!a.cible || Math.abs(a.cible.x - a.x) < 4) a.cible = { x: clamp(a.x + (rnd() - 0.5) * 220, 0, monde.largeur), y: null }; tx = a.cible.x; ty = a.cible.y; if (a.action === 'curieux') { const h = agents.find(b => b.humain && b.visible && Math.abs(b.x - a.x) < 140); if (h) tx = h.x + 30; } }
      else if (a.cible) { tx = a.cible.x; ty = a.cible.y; }
      // arrivée en douceur
      const dx = tx - a.x, dist = Math.abs(dx), want = Math.sign(dx) * Math.min(vmax, dist * 2);
      a.vx = lerp(a.vx, want, clamp(dt * 4, 0, 1));
      a.x = clamp(a.x + a.vx * dt, 0, monde.largeur);
      if (Math.abs(a.vx) > 1) a.dir = Math.sign(a.vx);
      // action sur place
      if (a.cible && a.cible.arrose && dist < 10) { a.cible.plante.p.eau = Math.min(1, a.cible.plante.p.eau + dt * 0.25); a.bulle = a.bulle || { texte: 'Arrosage', t: 1 }; }
      if (a.action === 'manger' && a.cible && dist < 10) a.faim = Math.max(0, a.faim - dt * 0.3);
      if (a.action === 'boire' && dist < 10) a.soif = Math.max(0, a.soif - dt * 0.4);
      // contraintes de milieu
      const ground = monde.sol(a.x);
      if (a.aqua) { if (!monde.eau(a.x)) { a.x -= a.vx * dt * 2; a.vx *= -0.5; } a.y = lerp(a.y, ground + 14 + Math.sin(a.anim + a.id) * 8 * (a.taille > 2 ? 0.3 : 1), dt * 2); }
      else if (a.vol) {
        const sleeping = a.action === 'dormir' || a.action === 'abri';
        const goalY = ty != null ? ty : ground - a.altVol - (env.vent > 0.6 ? -30 : 0);
        const vy = clamp((goalY - a.y) * 2, -vmax, vmax);
        a.vy = lerp(a.vy, sleeping && ty == null ? (ground - 4 - a.y) : vy, clamp(dt * 3, 0, 1));
        a.y += a.vy * dt + (sleeping ? 0 : Math.sin(a.anim * 2 + a.id) * 0.3);
        if (a.y > ground - 3) a.y = ground - 3;
        a.perche = sleeping && Math.abs(a.vx) < 2;
      } else if (c.grimpeur && ty != null && (a.action === 'abri' || a.action === 'dormir') && dist < 8) { a.y = lerp(a.y, ty, dt * 2); }
      else a.y = lerp(a.y, ground, clamp(dt * 10, 0, 1));
    }

    function stats() { const parAction = {}; for (const a of agents) parAction[a.action.split(':')[0]] = (parAction[a.action.split(':')[0]] || 0) + 1; return { agents: agents.length, visibles: agents.filter(a => a.visible).length, actions: parAction }; }

    return { agents, log, ajouter, update, decide, stats, retirer(a) { const i = agents.indexOf(a); if (i >= 0) agents.splice(i, 1); } };
  }

  /* ---- Rendu procédural des agents ---- */
  function draw(ctx, a, env = {}, KwCheveux) {
    if (!a.visible) return;
    const s = 12 * (a.taille || 1), t = a.anim, c = a.c;
    ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.dir < 0 ? -1 : 1, 1);
    if (a.humain) humain(ctx, a, env, KwCheveux);
    else if (c.papillon) { const f = Math.abs(Math.sin(t * 14)); ctx.fillStyle = a.couleur; ctx.beginPath(); ctx.ellipse(-s * 0.4, 0, s * 0.55, s * 0.4 * f + 1, -0.5, 0, Math.PI * 2); ctx.ellipse(s * 0.4, 0, s * 0.55, s * 0.4 * f + 1, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#222'; ctx.fillRect(-1, -s * 0.4, 2, s * 0.8); }
    else if (a.vol) {
      const flap = a.perche ? 0.1 : Math.sin(t * (c.planeur ? 4 : 16)) * (c.planeur ? 0.4 : 1);
      ctx.fillStyle = a.couleur; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.8, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.7, -s * 0.15, s * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.role === 'predateur' ? '#e8c35a' : '#e0a030'; ctx.beginPath(); ctx.moveTo(s, -s * 0.15); ctx.lineTo(s * 1.3, -s * 0.05); ctx.lineTo(s, 0); ctx.fill();
      ctx.fillStyle = mixDark(a.couleur); ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.1); ctx.quadraticCurveTo(-s * 0.2, -s * (0.2 + 1.2 * flap), -s * 1.1, -s * (0.1 + 1.1 * flap)); ctx.lineTo(s * 0.3, 0); ctx.fill();
      if (a.espece === 'paille-en-queue') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-s * 0.8, 0); ctx.quadraticCurveTo(-s * 2, Math.sin(t * 3) * s * 0.4, -s * 3, s * 0.2); ctx.stroke(); }
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.8, -s * 0.2, 1.2, 0, Math.PI * 2); ctx.fill();
    } else if (a.aqua) {
      if (a.espece === 'baleine') { ctx.fillStyle = a.couleur; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.6, s * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 1.5, 0); ctx.lineTo(-s * 2.1, -s * 0.35 + Math.sin(t) * 4); ctx.lineTo(-s * 2.1, s * 0.35 + Math.sin(t) * 4); ctx.fill(); }
      else if (a.espece === 'tortue-verte') { ctx.fillStyle = a.couleur; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.6, s * 0.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8aa070'; ctx.beginPath(); ctx.arc(s * 0.7, 0, s * 0.18, 0, Math.PI * 2); ctx.fill(); const fl = Math.sin(t * 3) * 0.6; ctx.beginPath(); ctx.ellipse(s * 0.3, s * 0.3, s * 0.35, s * 0.1, 0.6 + fl, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillStyle = a.couleur; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.7, s * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 0.6, 0); ctx.lineTo(-s, -s * 0.3 * Math.sin(t * 8)); ctx.lineTo(-s, s * 0.3); ctx.fill(); if (a.espece === 'poisson-clown') { ctx.fillStyle = '#fff'; ctx.fillRect(-s * 0.1, -s * 0.28, 2, s * 0.56); } }
    } else if (a.espece === 'tangue') { ctx.fillStyle = a.couleur; ctx.beginPath(); ctx.ellipse(0, -s * 0.35, s * 0.7, s * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 1; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.18, -s * 0.6); ctx.lineTo(i * s * 0.22, -s * 0.85); ctx.stroke(); } ctx.fillStyle = a.couleur; ctx.beginPath(); ctx.ellipse(s * 0.7, -s * 0.25, s * 0.3, s * 0.15, 0.3, 0, Math.PI * 2); ctx.fill(); }
    else { // reptiles : gecko, endormi
      const w = Math.sin(t * (c.lent ? 1.5 : 10)) * 0.25;
      const col = a.espece === 'endormi' ? chameleon(a, env) : a.couleur;
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.7, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.7, -s * 0.25, s * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.moveTo(-s * 0.6, -s * 0.2); ctx.quadraticCurveTo(-s * 1.1, -s * 0.2 + w * s, a.espece === 'endormi' ? -s * 1.1 : -s * 1.5, a.espece === 'endormi' ? s * 0.1 : -s * 0.1); ctx.stroke();
      if (a.espece === 'gecko-manapany') { ctx.fillStyle = '#e8463a'; ctx.beginPath(); ctx.arc(0, -s * 0.3, 1.6, 0, Math.PI * 2); ctx.arc(s * 0.3, -s * 0.28, 1.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3a7ad8'; ctx.fillRect(-s * 0.5, -s * 0.32, s * 0.2, 2); }
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.8, -s * 0.3, 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (a.bulle) { ctx.save(); ctx.font = '600 11px system-ui,sans-serif'; const w = ctx.measureText(a.bulle.texte).width + 12; ctx.fillStyle = 'rgba(255,253,245,.95)'; ctx.strokeStyle = '#3b2f2a'; ctx.lineWidth = 1; const bx = a.x - w / 2, by = a.y - 62; roundRect(ctx, bx, by, w, 18, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2a211d'; ctx.textAlign = 'center'; ctx.fillText(a.bulle.texte, a.x, by + 13); ctx.restore(); }
  }
  function chameleon(a, env) { const m = a.peur > 0.3 ? '#d8b23a' : env.lumiere < 0.2 ? '#2f6a4a' : a.mouille > 0.4 ? '#2e8a7a' : '#36a85c'; return m; }
  function mixDark(hex) { const v = parseInt(hex.slice(1), 16); const f = c => Math.round(c * 0.7); return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function humain(ctx, a, env, KwCheveux) {
    const walk = Math.abs(a.vx) > 2 ? Math.sin(a.anim * 9) : 0, s = a.profil.id === 'marmaille' ? 0.75 : 1, H = 44 * s;
    const hab = a.habits || { haut: '#e76f51', bas: '#264653', peau: '#8d5a3b' };
    ctx.lineCap = 'round';
    ctx.strokeStyle = hab.bas; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(0, -H * 0.45); ctx.lineTo(walk * 6 * s, 0); ctx.moveTo(0, -H * 0.45); ctx.lineTo(-walk * 6 * s, 0); ctx.stroke();
    ctx.fillStyle = hab.haut; ctx.beginPath(); ctx.moveTo(-6 * s, -H * 0.45); ctx.lineTo(6 * s, -H * 0.45); ctx.lineTo(5 * s, -H * 0.8); ctx.lineTo(-5 * s, -H * 0.8); ctx.fill();
    ctx.strokeStyle = hab.peau; ctx.lineWidth = 3.5 * s; ctx.beginPath(); ctx.moveTo(0, -H * 0.76); ctx.lineTo(-walk * 7 * s + (a.action === 'saluer' ? 0 : 0), -H * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -H * 0.76); if (a.action === 'saluer') ctx.lineTo(9 * s, -H * 1.02 + Math.sin(a.anim * 12) * 3); else ctx.lineTo(walk * 7 * s, -H * 0.5); ctx.stroke();
    const head = { x: a.dir < 0 ? -0 : 0, y: -H * 0.92, r: 7 * s, angle: 0 };
    if (a.cheveux && KwCheveux) {
      // la mèche simule dans le repère monde, on la dessine ici en repère local : on convertit
      ctx.save(); ctx.scale(a.dir < 0 ? -1 : 1, 1); ctx.translate(-a.x, -a.y); KwCheveux.draw(ctx, a.cheveux, 'arriere'); ctx.restore();
    }
    ctx.fillStyle = hab.peau; ctx.beginPath(); ctx.arc(head.x, head.y, head.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a120e'; ctx.beginPath(); ctx.arc(head.x + 3 * s, head.y - 1, 1, 0, Math.PI * 2); ctx.fill();
    if (a.profil.id === 'pecheur' || a.profil.id === 'planteur') { ctx.fillStyle = '#d9c38a'; ctx.beginPath(); ctx.ellipse(head.x, head.y - head.r * 0.8, head.r * 1.6, head.r * 0.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(head.x, head.y - head.r * 0.9, head.r * 0.8, Math.PI, 0); ctx.fill(); }
    if (a.cheveux && KwCheveux) { ctx.save(); ctx.scale(a.dir < 0 ? -1 : 1, 1); ctx.translate(-a.x, -a.y); KwCheveux.draw(ctx, a.cheveux, 'avant'); ctx.restore(); }
    if (a.action === 'arroser') { ctx.fillStyle = '#5a8fc0'; ctx.fillRect(8 * s, -H * 0.55, 8 * s, 6 * s); ctx.fillStyle = 'rgba(140,200,255,.8)'; for (let i = 0; i < 3; i++) ctx.fillRect(16 * s + i * 3, -H * 0.5 + ((a.anim * 60 + i * 7) % 20), 1.5, 3); }
  }

  return { VERSION: '1.0.0', create, draw };
});
