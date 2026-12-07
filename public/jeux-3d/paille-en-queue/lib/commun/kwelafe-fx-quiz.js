/* KwFX Quiz v1.0 (Kwélafé Production)
   Module commun de quiz pour tous les jeux Kwélafé : banques thématiques sourcées, tirage sans répétition,
   progression enregistrée par jeu, jalons à 50 / 100 / 150 questions réussies, fenêtre de quiz autonome
   (portrait et paysage). Aucun moteur modifié : le jeu appelle KwFX_QUIZ.ouvrir({...}).

   Une banque se déclare ainsi (la bonne réponse est toujours en premier, le module mélange) :
     KwFX_QUIZ.banque('volcan', {geo:'Géographie'}, [['geo','Question ?','Bonne','Fausse 1','Fausse 2','Fausse 3','Explication courte.']]);
   Utilisation dans un jeu :
     KwFX_QUIZ.ouvrir({jeu:'volcan-alerte', banques:['volcan','risques'], n:5});
   Les letchis gagnés partent dans l'événement window « kwletchis » ({jeu, n, total}), comme les autres jeux.
   Non testé sur iPhone/iPad. Statut : documentation/INVENTAIRE-150.md. */
(function (g) {
  'use strict';
  var B = {}, TH = {}, ST = {}, CSS = false;
  function lire(jeu) {
    if (ST[jeu]) return ST[jeu];
    var s = null;
    try { s = JSON.parse(localStorage.getItem('kwfx_quiz_' + jeu) || 'null'); } catch (e) {}
    s = s || {}; s.vu = s.vu || {}; s.ok = s.ok || {}; s.pal = s.pal || 0; s.jour = s.jour || { d: '', i: 0, ok: 0 };
    return (ST[jeu] = s);
  }
  function ecrire(jeu) { try { localStorage.setItem('kwfx_quiz_' + jeu, JSON.stringify(ST[jeu])); } catch (e) {} }
  function jourStr() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h; }
  function lcg(seed) { var s = seed % 2147483647 || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function melange(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var API = {
    version: '1.0',
    banque: function (nom, themes, liste) {
      B[nom] = (B[nom] || []).concat(liste.map(function (a) { return { b: nom, t: a[0], q: a[1], ch: [a[2], a[3], a[4], a[5]], ex: a[6] || '' }; }));
      for (var k in themes) TH[k] = themes[k];
    },
    /* toutes les questions des banques demandées, avec un identifiant stable « banque:rang » */
    toutes: function (banques) {
      var out = [];
      (banques || Object.keys(B)).forEach(function (n) { (B[n] || []).forEach(function (q, i) { out.push({ id: n + ':' + i, d: q }); }); });
      return out;
    },
    total: function (banques) { return API.toutes(banques).length; },
    stat: function (jeu, banques) {
      var s = lire(jeu), ids = API.toutes(banques).map(function (x) { return x.id; }), v = 0, o = 0;
      ids.forEach(function (id) { if (s.vu[id]) v++; if (s.ok[id]) o++; });
      return { vues: v, reussies: o, total: ids.length };
    },
    /* une question prête à poser : choix mélangés (graine fixe pour le quiz du jour) */
    prepare: function (x, graine) {
      var r = lcg(hash(x.id + '/' + graine)), ch = melange(x.d.ch, r);
      return { id: x.id, q: x.d.q, ch: ch, ok: x.d.ch[0], ex: x.d.ex, th: TH[x.d.t] || '' };
    },
    /* quiz du jour : mêmes questions pour tout le monde ce jour-là */
    duJour: function (banques, n) {
      var all = API.toutes(banques), r = lcg(hash(jourStr() + '|' + (banques || []).join(',')));
      var o = melange(all, r).slice(0, n || 5);
      return o.map(function (x, k) { return API.prepare(x, jourStr() + k); });
    },
    /* entraînement libre : d'abord les jamais vues, puis les ratées, puis tout */
    libre: function (jeu, banques, n) {
      var s = lire(jeu), all = API.toutes(banques), nv = [], nr = [];
      all.forEach(function (x) { if (!s.vu[x.id]) nv.push(x); else if (!s.ok[x.id]) nr.push(x); });
      var pool = (nv.length ? nv : (nr.length ? nr : all)).slice(), out = [];
      for (var i = 0; i < (n || 5) && pool.length; i++) out.push(pool.splice(Math.floor(Math.random() * Math.min(pool.length, 12)), 1)[0]);
      return out.map(function (x, k) { return API.prepare(x, 'l' + Date.now() + k); });
    },
    css: function () {
      if (CSS) return; CSS = true;
      var st = document.createElement('style');
      st.textContent = '#kwq{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(22,49,95,.55);padding:calc(12px + env(safe-area-inset-top,0px)) calc(12px + env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
        '#kwq .b{width:min(480px,100%);max-height:100%;overflow:auto;background:#fff4dc;color:#16315f;border:3px solid #16315f;border-radius:22px;padding:16px 16px 14px;box-shadow:0 8px 0 rgba(22,49,95,.3);touch-action:pan-y}' +
        '#kwq h2{margin:0 0 6px;font-size:19px}#kwq p{margin:6px 0;font-size:14px;line-height:1.4;font-weight:700}#kwq small{font-weight:700;opacity:.8}' +
        '#kwq .r{display:flex;flex-direction:column;gap:8px;margin-top:10px}' +
        '#kwq button{border:3px solid #16315f;border-radius:16px;background:#fff;color:#16315f;padding:11px 12px;font-size:15px;font-weight:800;text-align:left;box-shadow:0 3px 0 rgba(22,49,95,.35);font-family:inherit}' +
        '#kwq button.ok{background:#c8f0b8}#kwq button.ko{background:#ffc9c0}#kwq button.go{background:#ffc83a;text-align:center}#kwq button:disabled{opacity:1}' +
        '@media (max-height:480px) and (orientation:landscape){#kwq .b{width:min(640px,100%);padding:10px 14px}#kwq h2{font-size:16px;margin-bottom:2px}#kwq p{margin:3px 0;font-size:12.5px}#kwq .c{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}#kwq .c button{padding:7px 9px;font-size:13px}}';
      document.head.appendChild(st);
    },
    fermer: function () { var e = document.getElementById('kwq'); if (e) e.remove(); },
    jalon: function (o, s) {
      var M = [50, 100, 150], st = API.stat(o.jeu, o.banques);
      while (s.pal < M.length && st.reussies >= M[s.pal]) { API.gain(o, 10); s.pal++; try { if (o.onJalon) o.onJalon(M[s.pal - 1]); } catch (e) {} }
    },
    gain: function (o, n) {
      if (!n) return;
      try { window.dispatchEvent(new CustomEvent('kwletchis', { detail: { jeu: o.jeu, n: n, total: 0 } })); } catch (e) {}
      try { if (o.onLetchis) o.onLetchis(n); } catch (e) {}
    },
    /* o = {jeu, banques:[…], n:5, titre, mode:'jour'|'libre', onLetchis(n), onJalon(palier), onFin(bilan)} */
    ouvrir: function (o) {
      API.css(); o = o || {}; o.n = o.n || 5; var s = lire(o.jeu || 'jeu'), lib = o.mode === 'libre';
      var jour = jourStr(), Q, z;
      if (lib) { z = { i: 0, ok: 0 }; Q = API.libre(o.jeu, o.banques, o.n); }
      else {
        if (s.jour.d !== jour) s.jour = { d: jour, i: 0, ok: 0 };
        z = s.jour; Q = API.duJour(o.banques, o.n);
      }
      var root = document.getElementById('kwq');
      if (!root) { root = document.createElement('div'); root.id = 'kwq'; document.body.appendChild(root); }
      root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
      function montre() {
        var st = API.stat(o.jeu, o.banques), h;
        if (z.i >= Q.length) {
          h = '<div class="b"><h2>🧠 ' + esc(o.titre || 'Quiz') + '</h2><p>' + (lib ? 'Série terminée' : 'Quiz du jour terminé') + ' : <b>' + z.ok + ' / ' + Q.length + '</b>.</p><p>Questions découvertes : <b>' + st.vues + ' / ' + st.total + '</b> · réussies : <b>' + st.reussies + ' / ' + st.total + '</b>.' + (lib ? '' : ' De nouvelles questions arrivent chaque jour.') + '</p><div class="r"><button class="go" id="kwqMo">5 questions de plus</button><button id="kwqFe">Fermer</button></div></div>';
          root.innerHTML = h; ecrire(o.jeu);
          document.getElementById('kwqMo').onclick = function () { API.ouvrir({ jeu: o.jeu, banques: o.banques, n: o.n, titre: o.titre, mode: 'libre', onLetchis: o.onLetchis, onJalon: o.onJalon, onFin: o.onFin }); };
          document.getElementById('kwqFe').onclick = function () { API.fermer(); try { if (o.onFin) o.onFin({ bonnes: z.ok, total: Q.length }); } catch (e) {} };
          return;
        }
        var q = Q[z.i];
        h = '<div class="b"><h2>🧠 ' + esc(o.titre || 'Quiz') + '</h2><p>' + (lib ? 'Entraînement' : 'Quiz du jour') + ' · question ' + (z.i + 1) + ' / ' + Q.length + ' · ' + (lib ? '+1 letchi à la première réussite' : '+3 letchis par bonne réponse') + '</p><p><small>' + esc(q.th) + ' · ' + st.reussies + ' / ' + st.total + ' réussies</small></p><p><b>' + esc(q.q) + '</b></p><div class="r c" id="kwqC">';
        q.ch.forEach(function (c, i) { h += '<button data-i="' + i + '">' + esc(c) + '</button>'; });
        h += '</div><p id="kwqE" style="font-size:13px"></p><div class="r"><button class="go" id="kwqN" style="display:none">Suite</button></div></div>';
        root.innerHTML = h;
        var bs = root.querySelectorAll('#kwqC button');
        Array.prototype.forEach.call(bs, function (b) {
          b.onclick = function () {
            var bon = q.ch[+b.dataset.i] === q.ok, deja = !!s.ok[q.id];
            Array.prototype.forEach.call(bs, function (x) { x.disabled = true; if (q.ch[+x.dataset.i] === q.ok) x.className = 'ok'; });
            if (!bon) b.className = 'ko';
            s.vu[q.id] = 1;
            if (bon) { z.ok++; s.ok[q.id] = 1; if (!lib) API.gain(o, 3); else if (!deja) API.gain(o, 1); API.jalon(o, s); }
            z.i++;
            if (!lib && z.i >= Q.length && z.ok === Q.length) API.gain(o, 3);
            ecrire(o.jeu);
            document.getElementById('kwqE').innerHTML = (bon ? '<b>Bravo !</b> ' : '<b>Pas tout à fait.</b> ') + esc(q.ex);
            var nx = document.getElementById('kwqN'); nx.style.display = 'block';
            nx.onclick = montre;
            try { nx.scrollIntoView({ block: 'nearest' }); } catch (e) {}
          };
        });
      }
      montre();
    }
  };
  g.KwFX_QUIZ = API;
  try { (g.KwFX_SAVOIRS = g.KwFX_SAVOIRS || {}).quiz = { nom: 'KwFX Quiz', version: API.version, role: 'banques de questions sourcées, quiz du jour, entraînement, jalons' }; } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
