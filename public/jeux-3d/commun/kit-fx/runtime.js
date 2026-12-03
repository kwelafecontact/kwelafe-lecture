/* KwRuntime 1.0 — gestion de jeux en temps réel (Kwélafé Game Studio, V4.1 « Île vivante »)
   Boucle à pas fixe, systèmes isolés (une erreur n'arrête pas le jeu), échelle de temps (arrêt sur image),
   pause en arrière-plan, gouverneur de qualité adaptatif, bus d'événements, réserve d'objets,
   sauvegardes versionnées avec migration et repli, hasard déterministe. Aucune dépendance. */
(function (g, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else g.KwRuntime = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = '1.0.0';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* Hasard déterministe (mulberry32) : mêmes graines, mêmes mondes. */
  function rng(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.range = (a, b) => a + (b - a) * r();
    r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
    r.pick = arr => arr[Math.floor(r() * arr.length)];
    r.chance = p => r() < p;
    r.state = () => s; r.setState = v => { s = v >>> 0; };
    return r;
  }

  /* Bruit de valeur 1D lissé (rafales de vent, tremblements). */
  function noise1(seed) {
    const r = rng(seed), tab = new Float32Array(256); for (let i = 0; i < 256; i++) tab[i] = r() * 2 - 1;
    return x => { const i = Math.floor(x), t = x - i, a = tab[i & 255], b = tab[(i + 1) & 255], u = t * t * (3 - 2 * t); return a + (b - a) * u; };
  }

  /* Bus d'événements avec protection : un écouteur fautif est signalé, pas propagé. */
  function bus(onError) {
    const map = new Map();
    return {
      on(type, fn) { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn); return () => map.get(type) && map.get(type).delete(fn); },
      once(type, fn) { const off = this.on(type, d => { off(); fn(d); }); return off; },
      emit(type, data) { const s = map.get(type); if (!s) return 0; let n = 0; for (const fn of [...s]) { try { fn(data); n++; } catch (e) { onError && onError(e, 'événement ' + type); } } return n; },
      count(type) { return map.has(type) ? map.get(type).size : 0; },
      clear() { map.clear(); }
    };
  }

  /* Réserve d'objets : pas d'allocation pendant le jeu (particules, projectiles, PNJ). */
  function pool(create, reset, size = 0) {
    const free = []; let made = 0;
    for (let i = 0; i < size; i++) { free.push(create()); made++; }
    return {
      get() { const o = free.length ? free.pop() : (made++, create()); return o; },
      release(o) { reset && reset(o); free.push(o); },
      get libres() { return free.length; }, get crees() { return made; }
    };
  }

  /* Gouverneur de qualité : moyenne glissante du temps d'image, descend vite, remonte lentement. */
  function governor(opts = {}) {
    const levels = opts.levels || ['minimal', 'bas', 'moyen', 'haut'];
    const target = opts.cibleMs || 1000 / 60, st = { level: opts.depart ?? levels.length - 1, ema: target, calm: 0, changes: 0, vu: 0 };
    return {
      levels, state: st,
      sample(ms) {
        if (++st.vu < (opts.echauffement ?? 90) || ms > 250) return 0; /* démarrage et onglet en veille ignorés */
        st.ema += (Math.min(ms, 100) - st.ema) * 0.08;
        if (st.ema > target * 1.35 && st.level > 0) { st.level--; st.ema = target; st.calm = 0; st.changes++; return -1; }
        if (st.ema < target * 0.8) { if (++st.calm > (opts.patience || 240) && st.level < levels.length - 1) { st.level++; st.calm = 0; st.changes++; return 1; } }
        else st.calm = 0;
        return 0;
      },
      get nom() { return levels[st.level]; }, get niveau() { return st.level; },
      forcer(l) { st.level = clamp(l | 0, 0, levels.length - 1); }
    };
  }

  /* Sauvegardes : schéma versionné, migrations, somme de contrôle, repli sur la copie précédente. */
  function checksum(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function saves(opts) {
    const key = opts.cle, version = opts.version || 1, migrations = opts.migrations || {};
    const memory = new Map();
    const store = opts.stockage || (() => { try { const t = '__kw'; globalThis.localStorage.setItem(t, t); globalThis.localStorage.removeItem(t); return globalThis.localStorage; } catch (e) { return { getItem: k => memory.has(k) ? memory.get(k) : null, setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k) }; } })();
    const read = k => { try { const raw = store.getItem(k); if (!raw) return null; const env = JSON.parse(raw); if (!env || env.sum !== checksum(JSON.stringify(env.data))) return null; return env; } catch (e) { return null; } };
    const migrate = env => { let { v, data } = env; while (v < version) { const m = migrations[v]; if (!m) break; data = m(data); v++; } return v === version ? data : null; };
    return {
      ecrire(data) {
        const env = { v: version, t: Date.now(), data, sum: checksum(JSON.stringify(data)) };
        try { const prev = store.getItem(key); if (prev) store.setItem(key + ':prec', prev); store.setItem(key, JSON.stringify(env)); return true; } catch (e) { return false; }
      },
      lire(defaut) {
        for (const k of [key, key + ':prec']) { const env = read(k); if (env) { const d = migrate(env); if (d != null) return { data: d, source: k === key ? 'principale' : 'secours' }; } }
        return { data: defaut, source: 'defaut' };
      },
      effacer() { try { store.removeItem(key); store.removeItem(key + ':prec'); } catch (e) { } }
    };
  }

  /* Boucle de jeu à pas fixe avec interpolation, systèmes isolés et instrumentation. */
  function create(opts = {}) {
    const step = 1 / (opts.hz || 60), maxSteps = opts.maxPas || 5;
    const raf = opts.raf || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : cb => setTimeout(() => cb(Date.now()), 16));
    const now = opts.horloge || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    const errors = [];
    const report = (e, where) => { const entry = { ou: where, message: String(e && e.message || e), t: Date.now() }; errors.push(entry); if (errors.length > 50) errors.shift(); events.emit('erreur', entry); };
    const events = bus(report);
    const systems = [];
    const st = { running: false, paused: false, autoPaused: false, time: 0, frame: 0, ticks: 0, acc: 0, last: 0, timeScale: 1, freezeUntil: 0, fps: 60, frameMs: 16.7, alpha: 0, dropped: 0 };
    const quality = governor(opts.qualite || {});
    let handle = 0;

    function addSystem(name, sys, order = 0) {
      const s = { name, order, update: sys.update, render: sys.render, enabled: true, failures: 0, ms: 0 };
      systems.push(s); systems.sort((a, b) => a.order - b.order); return s;
    }
    function run(s, fn, arg1, arg2) {
      if (!s.enabled || !fn) return;
      const t0 = now();
      try { fn(arg1, arg2, api); s.failures = 0; }
      catch (e) { s.failures++; report(e, s.name); if (s.failures >= (opts.toleranceErreurs || 3)) { s.enabled = false; events.emit('systeme-coupe', s.name); } }
      s.ms += ((now() - t0) - s.ms) * 0.1;
    }
    function tick(dt) { st.ticks++; st.time += dt; for (const s of systems) run(s, s.update, dt, st.time); }
    function frame(t) {
      if (!st.running) return;
      handle = raf(frame);
      const real = Math.min(0.25, Math.max(0, (t - st.last) / 1000)); st.last = t;
      st.frame++; st.frameMs += (real * 1000 - st.frameMs) * 0.1; st.fps = st.frameMs > 0 ? 1000 / st.frameMs : 60;
      if (quality.sample(real * 1000)) events.emit('qualite', quality.nom);
      if (!st.paused) {
        const frozen = t < st.freezeUntil;
        if (!frozen) st.acc += real * st.timeScale;
        let n = 0; while (st.acc >= step && n < maxSteps) { tick(step); st.acc -= step; n++; }
        if (n === maxSteps && st.acc > step) { st.dropped++; st.acc = 0; }
      }
      st.alpha = st.acc / step;
      for (const s of systems) run(s, s.render, st.alpha, real);
    }
    const onVis = () => { if (typeof document === 'undefined') return; if (document.hidden && !st.paused) { st.paused = st.autoPaused = true; events.emit('pause', 'arriere-plan'); } else if (!document.hidden && st.autoPaused) { st.paused = st.autoPaused = false; st.last = now(); events.emit('reprise', 'premier-plan'); } };

    const api = {
      VERSION, state: st, events, quality, errors, systems,
      ajouter: addSystem,
      retirer(name) { const i = systems.findIndex(s => s.name === name); if (i >= 0) systems.splice(i, 1); },
      reactiver(name) { const s = systems.find(s => s.name === name); if (s) { s.enabled = true; s.failures = 0; } },
      demarrer() { if (st.running) return api; st.running = true; st.last = now(); if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', onVis); handle = raf(frame); events.emit('demarrage'); return api; },
      arreter() { st.running = false; if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(handle); if (typeof document !== 'undefined' && document.removeEventListener) document.removeEventListener('visibilitychange', onVis); },
      pause(v = true) { st.paused = !!v; st.autoPaused = false; if (!v) st.last = now(); events.emit(v ? 'pause' : 'reprise', 'joueur'); },
      ralenti(scale) { st.timeScale = clamp(scale, 0, 4); },
      arretImage(ms) { st.freezeUntil = Math.max(st.freezeUntil, now() + ms); },
      avancer(seconds) { let n = Math.round(seconds / step); while (n-- > 0) tick(step); },
      bilan() { return { fps: Math.round(st.fps), imageMs: +st.frameMs.toFixed(2), qualite: quality.nom, temps: +st.time.toFixed(2), pas: st.ticks, decrochages: st.dropped, erreurs: errors.length, systemes: systems.map(s => ({ nom: s.name, actif: s.enabled, ms: +s.ms.toFixed(3) })) }; }
    };
    return api;
  }

  return { VERSION, create, rng, noise1, bus, pool, governor, saves, checksum, clamp };
});
