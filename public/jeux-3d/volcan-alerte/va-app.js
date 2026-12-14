/*! Volcan en alerte v2 : le jeu (14 décembre 2026). Kwélafé Production · kwelafeproduction.com */
(function () {
  'use strict';
  var JEU = 'volcan-alerte';
  function $(s, r) { return (r || document).querySelector(s); }
  var main = $('#main'), S = window.VA_SCHEMAS, LE = window.VA_LECONS;
  var PF = window.KwFX_PERF, PL = window.KwFX_PLAISIR;
  var P = window.KwProgression ? KwProgression.creer({ jeu: JEU, niveaux: 150, saisons: 5 }) : null;
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function melange(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function premiere(t) { var m = t.match(/^[^.!?]*[.!?]/); return m ? m[0] : t; }

  var fx = null, sound = lsGet('kw:va2:son', true), mode = 'title';
  var prog = lsGet('kw:va2:lecons', {});
  var planBest = lsGet('kw:va2:plan', 0);
  function sauver() { lsSet('kw:va2:lecons', prog); }

  /* ---------- KwFX ---------- */
  function ev(t, x, y, o) { if (!fx || !sound) return; try { fx.evenement(t, Object.assign({ x: x, y: y }, o || {})); } catch (e) {} }
  function jou(n, x, y, i) { if (!fx) return; try { fx.joue(n, { x: x, y: y, intensite: i || .6 }); } catch (e) {} }
  function snd(n, v) { if (!fx || !sound) return; try { fx.sonBiblio(n, { vol: v == null ? .5 : v, varier: true }); } catch (e) {} }
  function fete(el, eff, typ) { var r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 }; var x = r.left + r.width / 2, y = r.top + r.height / 2; ev(typ || 'bonne', x, y); if (eff) jou(eff, x, y, .6); }
  function doux(el) { var r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }; ev('erreur', r.left + r.width / 2, r.top + r.height / 2); jou('poussiere', r.left + r.width / 2, r.top + r.height / 2, .4); }
  function toast(t, ms) { var e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(function () { e.style.display = 'none'; }, ms || 2400); }

  /* ---------- Gardiens de l'île ---------- */
  var GF = false;
  function GA() { return window.KwFX_GARDIENS; }
  function gfiche() {
    var G = GA(); if (GF || !G) return G; GF = true;
    try {
      G.declarer({ nom: 'Volcan en alerte',
        richesse: 'Le Piton de la Fournaise, l\'un des volcans les plus actifs du monde, et la science qui le surveille',
        menace: 'Les mauvais réflexes face au volcan, les rumeurs et l\'oubli des consignes de sécurité',
        action: 'Comprendre le volcan, repérer les signes, proposer le bon niveau d\'alerte et choisir les bonnes mesures de protection',
        savoir: 'Des schémas, des leçons et plus de 190 questions sourcées sur le volcan, les laves, les instruments et les niveaux d\'alerte',
        responsabilite: 'Tu repars en sachant lire les signes du volcan et en connaissant les gestes qui protègent les habitants',
        sources: ['OVPF-IPGP (bulletins 2025 et 2026)', 'Préfecture de La Réunion (ORSEC Volcan, communiqués)', 'Smithsonian GVP', 'USGS Hawaiian Volcano Observatory', 'Parc national de La Réunion'],
        piliers: { nature: 'Un volcan, des laves et des gaz à connaître pour respecter la nature de l\'Enclos', patrimoine: 'Les mots et les savoirs du volcan à transmettre', richesse: 'Un volcan de point chaud qui a construit l\'île', histoire: 'Les éruptions de 1977 et de 2007, vérifiées et sourcées', langue: 'Les mots du volcan expliqués simplement ; les mots créoles viendront après validation', gardien: 'Tu veilles : tu lis les signes, tu connais les consignes et tu les transmets' } });
    } catch (e) {}
    return G;
  }
  function geste(pil, lib, n) { var G = gfiche(); if (G) try { G.geste(pil, lib, n || 1); } catch (e) {} }
  var PIL = { chaud: 'richesse', coupe: 'nature', cycle: 'gardien', laves: 'patrimoine', instr: 'gardien', alerte: 'gardien', carte: 'histoire', risques: 'nature' };

  /* ---------- barre du haut ---------- */
  var LETCHI = '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="38" rx="21" ry="22" fill="#d9262c"/><path d="M34 11c6-6 14-3 14-3-2 6-8 8-14 3z" fill="#3fa34d"/><ellipse cx="24" cy="28" rx="6" ry="4" fill="#fff" opacity=".4"/></svg>';
  function nbLecons() { var n = 0; S.liste.forEach(function (s) { var d = prog[s.id] || {}; if (d.expl && (d.leg || d.qui || d.ordre)) n++; }); return n; }
  function chips() { $('#chips').innerHTML = '<span class="chip" aria-label="Letchis">' + LETCHI + '<b id="nLet">' + (P ? P.letchis.total() : 0) + '</b></span><span class="chip">★ ' + (P ? P.totalEtoiles() : 0) + '</span><span class="chip">Leçons ' + nbLecons() + '/' + S.liste.length + '</span>'; }
  function etoilesLecon(id) { var d = prog[id] || {}, n = (d.expl ? 1 : 0) + (d.leg ? 1 : 0) + (d.qui ? 1 : 0), tot = 3; return Math.min(3, n); }
  function starsHtml(n) { return '<span class="st">' + '★'.repeat(n) + '<u>' + '★'.repeat(3 - n) + '</u></span>'; }
  function gagne(nlev, et, nom) {
    var r = null; if (P) { try { r = P.terminer(nlev, { etoiles: et, pct: et * 33 }); } catch (e) {} }
    chips(); fete(null, 'confettis', 'record'); snd('base/bonne', .5);
    return r ? r.letchis : 0;
  }

  /* ---------- écrans ---------- */
  function ecran(h) { main.innerHTML = h; main.scrollTop = 0; try { if (window.KwFX_DRAPEAU) KwFX_DRAPEAU.placer(); } catch (e) {} }
  var FOOT = '<a class="foot" href="https://kwelafeproduction.com" target="_blank" rel="noopener"><span class="lien">kwelafeproduction.com</span></a>';
  function vueTitre() {
    mode = 'title';
    var svg = S.parId('coupe').svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
    ecran('<div class="ttl"><div class="card" data-kw-menu><div class="vol" style="height:150px;overflow:hidden;border-radius:14px;margin-bottom:8px">' + svg.replace('class="vasvg"', 'style="width:100%;height:100%"') + '</div><h1>Volcan en alerte</h1><p class="sub">Comprendre le Piton de la Fournaise, lire ses signes et protéger les habitants</p><button class="big" id="bJ">Commencer</button>' + FOOT + '</div></div>');
    $('#bJ').onclick = function () { snd('base/clic', .4); fete($('#bJ'), 'etoiles', 'bonne'); vueAccueil(); };
  }
  function tuile(cls, titre, sous, etoiles, id) { return '<button class="tile ' + cls + '" data-go="' + id + '"><b>' + esc(titre) + '</b><i>' + esc(sous) + '</i>' + (etoiles == null ? '' : starsHtml(etoiles)) + '</button>'; }
  function section(nom, id) {
    var h = '<div class="sec"><h3>' + nom + '</h3><div class="tiles">';
    S.liste.forEach(function (s) { var le = LE.parId(s.id); if (le.parcours === nom) h += tuile('', s.titre, s.legende, etoilesLecon(s.id), 'l:' + s.id); });
    return h;
  }
  function vueAccueil() {
    mode = 'hub'; var st = window.KwFX_QUIZ ? KwFX_QUIZ.stat(JEU, [JEU]) : { reussies: 0, total: 0 };
    var h = '<div class="hub"><div class="card" data-kw-menu><h2>Sentinelle de la Fournaise</h2><p>Trois chemins pour apprendre : comprendre le volcan, le surveiller, puis protéger les habitants. Touche une tuile.</p></div>';
    h += section('Comprendre') + '</div></div>';
    h += section('Surveiller') + tuile('hot', 'La garde du volcan', '6 gardes, courbes et capteurs', null, 'garde') + '</div></div>';
    h += section('Protéger') + tuile('hot', 'Plan de sécurité', 'Choisir les bonnes mesures' + (planBest ? ' · ' + planBest + ' ★' : ''), null, 'plan') + '</div></div>';
    h += '<div class="sec"><h3>Réviser</h3><div class="tiles">' + tuile('hot', 'Quiz du jour', '5 questions, +3 letchis par bonne réponse', null, 'qjour') + tuile('', 'S\'entraîner', st.reussies + ' / ' + st.total + ' questions réussies', null, 'qlibre') + tuile('', 'Les mots du volcan', '15 mots expliqués simplement', null, 'mots') + tuile('', 'Mon bilan de gardien', 'Ce que tu as protégé', null, 'bilan') + '</div></div>';
    h += FOOT + '</div>';
    ecran(h); chips();
    main.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { snd('base/clic', .4); fete(b, 'poussiereOr', 'coupe'); aller(b.dataset.go); }; });
  }
  function aller(g) {
    if (g.indexOf('l:') === 0) return vueLecon(g.slice(2));
    if (g === 'garde') return ouvrirGarde();
    if (g === 'plan') return vuePlan();
    if (g === 'qjour' || g === 'qlibre') return quiz(g === 'qlibre');
    if (g === 'mots') return vueMots();
    if (g === 'bilan') return vueBilan();
  }

  /* ---------- schéma ---------- */
  function stageHtml(sc, mode, etat) {
    var h = '<div class="sw"><div class="stage" id="stg">' + sc.svg;
    sc.pts.forEach(function (p, i) {
      var cls = 'hs' + (mode === 'leg' ? ' vide' : '');
      h += '<button class="' + cls + '" data-id="' + p.id + '" style="left:' + (p.x / S.W * 100) + '%;top:' + (p.y / S.H * 100) + '%" aria-label="Point ' + (i + 1) + '">' + (mode === 'expl' ? (i + 1) : '') + '</button>';
    });
    return h + '</div></div>';
  }
  function fit() {
    var sw = $('.sw'), st = $('.stage'); if (!sw || !st) return;
    var r = sw.getBoundingClientRect(), port = innerHeight > innerWidth, W = r.width, H = W * S.H / S.W;
    if (!port && H > r.height) { H = r.height; W = H * S.W / S.H; }
    st.style.width = Math.floor(W) + 'px'; st.style.height = Math.floor(H) + 'px';
  }
  window.addEventListener('resize', function () { fit(); });
  window.addEventListener('orientationchange', function () { setTimeout(fit, 150); });

  /* ---------- leçon ---------- */
  var cur = null;
  function vueLecon(id, tab) {
    mode = 'lecon'; var sc = S.parId(id), le = LE.parId(id), d = prog[id] || {};
    cur = { id: id, tab: tab || 'expl', sc: sc, le: le };
    var tabs = [['expl', 'Explorer'], ['leg', 'Légender'], ['qui', 'Qui suis-je ?']]; if (le.ordre) tabs.push(['ordre', 'Dans l\'ordre']);
    var th = '<div class="tabs">'; tabs.forEach(function (t) { th += '<button data-t="' + t[0] + '" class="' + (cur.tab === t[0] ? 'on' : '') + '">' + t[1] + (d[t[0]] ? ' <span class="ck">✓</span>' : '') + '</button>'; }); th += '</div>';
    ecran('<div class="les">' + stageHtml(sc, cur.tab === 'leg' ? 'leg' : cur.tab === 'expl' ? 'expl' : 'neutre') + '<div class="pan">' + th + '<div class="card" id="pc"></div></div></div>');
    fit(); chips();
    main.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { snd('base/clic', .3); vueLecon(id, b.dataset.t); }; });
    if (cur.tab === 'expl') expl(); else if (cur.tab === 'leg') legender(); else if (cur.tab === 'qui') qui(); else ordre();
  }
  function fin(txt, et, onRejouer) {
    var next = '';
    $('#pc').innerHTML += '<div style="margin-top:8px"><p><b>' + txt + '</b></p><div class="stars">' + starsHtml(et) + '</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="alt" id="bRe">Rejouer</button><button class="big" id="bAc">Accueil</button></div></div>';
    $('#bRe').onclick = onRejouer; $('#bAc').onclick = vueAccueil; $('#pc').scrollTop = 9999;
  }
  function starsDe(err) { return err === 0 ? 3 : err <= 2 ? 2 : 1; }

  function expl() {
    var sc = cur.sc, le = cur.le, id = cur.id, vus = {}, nv = 0, tot = sc.pts.length;
    $('#pc').innerHTML = '<h2>' + esc(sc.titre) + '</h2><p>' + esc(le.intro) + '</p><div class="prog">Points découverts : <b id="pv">0</b> / ' + tot + '</div><div class="bar"><i id="pb" style="width:0"></i></div><div id="pt"><p>Touche un point doré du schéma pour le découvrir.</p></div>';
    main.querySelectorAll('.hs').forEach(function (b) {
      b.onclick = function () {
        var p = sc.pts.filter(function (x) { return x.id === b.dataset.id; })[0];
        main.querySelectorAll('.hs.sel').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('vu', 'sel'); snd('base/clic', .35); fete(b, 'poussiereOr', 'coupe');
        $('#pt').innerHTML = '<h2 style="font-size:16px;color:#b8431a">' + esc(p.nom) + '</h2><p>' + esc(p.txt) + '</p>';
        if (!vus[p.id]) { vus[p.id] = 1; nv++; $('#pv').textContent = nv; $('#pb').style.width = (nv / tot * 100) + '%'; }
        if (nv === tot) { toutVu(); }
        $('#pc').scrollTop = 0;
      };
    });
    function toutVu() {
      var d = prog[id] = prog[id] || {}; var premier = !d.expl;
      if (!d.expl) { d.expl = 1; sauver(); var g = gagne(idx(id) * 4 + 1, 3, sc.titre); geste(PIL[id], 'schéma découvert : ' + sc.titre, 1); toast('Schéma complet ! +' + g + ' letchis', 2600); }
      var tp = $('.tabs button[data-t="expl"]'); if (tp && !/ck/.test(tp.innerHTML)) tp.innerHTML += ' <span class="ck">✓</span>';
      var r = '<h2 style="font-size:16px;margin-top:10px">À retenir</h2><ul class="ret">'; le.retenir.forEach(function (t) { r += '<li>' + esc(t) + '</li>'; }); r += '</ul><button class="big" id="bSu" style="margin-top:8px">Passer à « Légender »</button>';
      $('#pc').insertAdjacentHTML('beforeend', '<div id="retenir">' + r + '</div>'); $('#bSu').onclick = function () { vueLecon(id, 'leg'); };
    }
    if (prog[id] && prog[id].expl) { /* déjà fait : montrer directement à retenir */ }
  }
  function idx(id) { for (var i = 0; i < S.liste.length; i++) if (S.liste[i].id === id) return i; return 0; }

  /* légender : glisser ou toucher */
  var drag = null, sel = null;
  function legender() {
    var sc = cur.sc, id = cur.id, placed = 0, err = 0, errs = {}; sel = null; drag = null;
    var chs = melange(sc.pts), stage = $('#stg');
    var h = '<h2>Légende le schéma</h2><p>Glisse chaque nom sur le bon point. Tu peux aussi toucher un nom, puis le point.</p><div class="prog" id="pl">0 / ' + sc.pts.length + '</div><div class="tray" id="tray">';
    chs.forEach(function (p) { h += '<button class="ch" data-id="' + p.id + '">' + esc(p.nom) + '</button>'; });
    $('#pc').innerHTML = h + '</div>';
    function hs(id2) { return stage.querySelector('.hs[data-id="' + id2 + '"]'); }
    function place(cid, hid) {
      var c = $('.ch[data-id="' + cid + '"]'), b = hs(hid); if (!c || !b || b.classList.contains('ok')) return;
      if (cid === hid) {
        b.classList.remove('vide', 'indice'); b.classList.add('ok'); b.textContent = '✓'; c.classList.add('fait'); c.classList.remove('sel'); sel = null; placed++;
        var p = sc.pts.filter(function (x) { return x.id === cid; })[0], t = document.createElement('div'); t.className = 'tag'; t.textContent = p.nom;
        t.style.left = b.style.left; t.style.top = 'calc(' + b.style.top + ' + 26px)'; stage.appendChild(t); snd('base/clic', .4); fete(b, 'etoiles');
        $('#pl').textContent = placed + ' / ' + sc.pts.length;
        if (placed === sc.pts.length) fini();
      } else {
        err++; errs[cid] = (errs[cid] || 0) + 1; doux(b); b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); snd('base/clic', .25); toast('Pas ici. Regarde bien le schéma et réessaie.', 1800);
        if (errs[cid] >= 2) { var g = hs(cid); if (g && !g.classList.contains('ok')) g.classList.add('indice'); }
      }
    }
    function fini() {
      var et = starsDe(err), d = prog[id] = prog[id] || {}; var g = gagne(idx(id) * 4 + 2, et, sc.titre);
      d.leg = Math.max(d.leg || 0, et); sauver(); geste(PIL[id], 'schéma légendé : ' + sc.titre, 1);
      fin('Bravo, le schéma est complet' + (err ? ' (' + err + ' erreur' + (err > 1 ? 's' : '') + ')' : ' sans erreur') + ' ! +' + g + ' letchis.', et, function () { vueLecon(id, 'leg'); });
    }
    stage.onclick = function (e) { var b = e.target.closest('.hs'); if (b && sel) place(sel, b.dataset.id); };
    var tray = $('#tray');
    tray.querySelectorAll('.ch').forEach(function (c) {
      c.addEventListener('pointerdown', function (e) { if (c.classList.contains('fait')) return; drag = { c: c, id: c.dataset.id, x0: e.clientX, y0: e.clientY, moved: false, gh: null }; try { c.setPointerCapture(e.pointerId); } catch (_) {} });
      c.addEventListener('pointermove', function (e) {
        if (!drag || drag.c !== c) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) { drag.moved = true; drag.gh = document.createElement('div'); drag.gh.className = 'ghost'; drag.gh.textContent = c.textContent; document.body.appendChild(drag.gh); }
        if (drag.gh) { drag.gh.style.left = e.clientX + 'px'; drag.gh.style.top = e.clientY + 'px'; }
      });
      function fermer(e, annule) {
        if (!drag || drag.c !== c) return; var d = drag; drag = null; if (d.gh) d.gh.remove(); if (annule) return;
        if (d.moved) {
          var best = null, bd = 60; stage.querySelectorAll('.hs:not(.ok)').forEach(function (b) { var r = b.getBoundingClientRect(), dd = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); if (dd < bd) { bd = dd; best = b; } });
          if (best) place(d.id, best.dataset.id);
        } else { tray.querySelectorAll('.ch.sel').forEach(function (x) { x.classList.remove('sel'); }); if (sel === d.id) { sel = null; } else { sel = d.id; c.classList.add('sel'); } }
      }
      c.addEventListener('pointerup', function (e) { fermer(e, false); });
      c.addEventListener('pointercancel', function (e) { fermer(e, true); });
    });
    window.__va2.legPlacer = place;
  }

  /* qui suis-je */
  function qui() {
    var sc = cur.sc, id = cur.id, rondes = melange(sc.pts.filter(function (p) { return premiere(p.txt).toLowerCase().indexOf(p.nom.toLowerCase()) < 0; })).slice(0, 5), k = 0, err = 0;
    function ronde() {
      if (k >= rondes.length) { return fini(); }
      var p = rondes[k], opts = melange([p].concat(melange(sc.pts.filter(function (x) { return x.id !== p.id; })).slice(0, 3)));
      $('#pc').innerHTML = '<h2>Qui suis-je ? <span class="prog">' + (k + 1) + ' / ' + rondes.length + '</span></h2><p>« ' + esc(premiere(p.txt)) + ' »</p><div class="opts" id="op"></div><p id="ex" style="font-size:13px"></p>';
      window.__va2.rep = p.nom; var op = $('#op'); opts.forEach(function (o) { var b = document.createElement('button'); b.className = 'opt'; b.textContent = o.nom; b.dataset.id = o.id; op.appendChild(b); });
      op.querySelectorAll('.opt').forEach(function (b) {
        b.onclick = function () {
          var bon = b.dataset.id === p.id; op.querySelectorAll('.opt').forEach(function (x) { x.disabled = true; if (x.dataset.id === p.id) x.classList.add('ok'); });
          if (!bon) { b.classList.add('ko'); err++; snd('base/clic', .25); doux(b); } else { snd('base/clic', .4); fete(b, 'anneau', 'combo'); }
          var hb = main.querySelector('.hs[data-id="' + p.id + '"]'); if (hb) { hb.classList.add('ok'); hb.textContent = '✓'; }
          $('#ex').innerHTML = (bon ? '<b>Bravo !</b> ' : '<b>Pas tout à fait.</b> ') + 'C\'est : <b>' + esc(p.nom) + '</b>. ' + esc(p.txt.slice(premiere(p.txt).length).trim());
          $('#ex').insertAdjacentHTML('afterend', '<button class="big" id="bN" style="margin-top:8px">' + (k + 1 < rondes.length ? 'Suite' : 'Terminer') + '</button>');
          $('#bN').onclick = function () { k++; main.querySelectorAll('.hs.ok').forEach(function (x) { x.classList.remove('ok'); x.textContent = ''; }); ronde(); };
        };
      });
    }
    function fini() {
      var et = starsDe(err), d = prog[id] = prog[id] || {}; var g = gagne(idx(id) * 4 + 3, et, sc.titre);
      d.qui = Math.max(d.qui || 0, et); sauver(); geste(PIL[id], 'devinettes réussies : ' + sc.titre, 1);
      $('#pc').innerHTML = '<h2>Qui suis-je ?</h2>'; fin('Terminé' + (err ? ' avec ' + err + ' erreur' + (err > 1 ? 's' : '') : ' sans erreur') + ' ! +' + g + ' letchis.', et, function () { vueLecon(id, 'qui'); });
    }
    main.querySelectorAll('.hs').forEach(function (b) { b.disabled = true; b.classList.add('vide'); });
    ronde();
  }

  /* dans l'ordre */
  function ordre() {
    var o = cur.le.ordre, id = cur.id, items = melange(o.items), next = 0, err = 0;
    $('#pc').innerHTML = '<h2>' + esc(o.titre) + '</h2><p>Touche les étapes dans le bon ordre, en commençant par la première.</p><div class="opts ordre" id="op"></div>';
    var op = $('#op'); items.forEach(function (t) { var b = document.createElement('button'); b.className = 'opt'; b.textContent = t; b.dataset.i = o.items.indexOf(t); op.appendChild(b); });
    op.querySelectorAll('.opt').forEach(function (b) {
      b.onclick = function () {
        if (+b.dataset.i === next) { next++; b.disabled = true; b.classList.add('ok'); b.innerHTML = '<span class="n">' + next + '</span>' + esc(b.textContent); snd('base/clic', .4); fete(b, 'pepite', 'serie'); if (next === o.items.length) fini(); }
        else { err++; doux(b); b.classList.add('ko'); setTimeout(function () { b.classList.remove('ko'); }, 500); toast('Ce n\'est pas encore le moment de celle-là. Cherche la suivante.', 1800); }
      };
    });
    function fini() {
      var et = starsDe(err), d = prog[id] = prog[id] || {}; var g = gagne(idx(id) * 4 + 4, et, o.titre);
      d.ordre = Math.max(d.ordre || 0, et); sauver(); geste(PIL[id], 'ordre retrouvé : ' + o.titre, 1);
      fin('Bien rangé' + (err ? ' (' + err + ' erreur' + (err > 1 ? 's' : '') + ')' : ' du premier coup') + ' ! +' + g + ' letchis.', et, function () { vueLecon(id, 'ordre'); });
    }
  }

  /* ---------- plan de sécurité ---------- */
  var COL = { V: '#f6e27a', A1: '#f6a645', A21: '#ef6a4f', A22: '#d93c3c', A23: '#9b2c6a' };
  function nomNiv(id) { return LE.plan.niveaux.filter(function (n) { return n.id === id; })[0].nom; }
  function vuePlan() {
    mode = 'plan'; var sc = S.parId('carte'), liste = [], k = 0, err = 0, plan = LE.plan;
    LE.plan.niveaux.forEach(function (n) { var c = plan.scenarios.filter(function (s) { return s.niv === n.id; }); liste.push(c[Math.floor(Math.random() * c.length)]); });
    liste = melange(liste);
    ecran('<div class="plan"><div class="sw"><div class="stage" id="stg">' + sc.svg + '</div></div><div class="pan"><div class="card" id="pc"></div></div></div>'); fit(); chips();
    function scen() {
      var s = liste[k], pris = {};
      var h = '<h2>Plan de sécurité <span class="prog">' + (k + 1) + ' / ' + liste.length + '</span></h2><p>' + esc(s.txt) + '</p><p>Niveau d\'alerte : <span class="niv" style="background:' + COL[s.niv] + '">' + esc(nomNiv(s.niv)) + '</span></p><p>Coche les mesures qui conviennent à ce niveau.</p><div class="opts" id="op">';
      plan.mesures.forEach(function (m) { h += '<button class="opt mes" data-id="' + m.id + '"><span class="box"></span><span>' + esc(m.nom) + '</span></button>'; });
      $('#pc').innerHTML = h + '</div><div id="ex"></div><button class="big" id="bV" style="margin-top:8px">Valider</button>';
      window.__va2.attendu = plan.mesures.filter(function (m) { return m.ok.indexOf(s.niv) >= 0; }).map(function (m) { return m.id; });
      var op = $('#op');
      op.querySelectorAll('.mes').forEach(function (b) { b.onclick = function () { var on = !pris[b.dataset.id]; pris[b.dataset.id] = on; b.classList.toggle('on', on); b.querySelector('.box').textContent = on ? '✓' : ''; snd('base/clic', .3); }; });
      $('#bV').onclick = function () {
        var mal = 0, h2 = '';
        plan.mesures.forEach(function (m) {
          var voulu = m.ok.indexOf(s.niv) >= 0, fait = !!pris[m.id], b = op.querySelector('[data-id="' + m.id + '"]'); b.disabled = true;
          if (voulu !== fait) { mal++; b.classList.add('ko'); h2 += '<p style="font-size:12.5px">• ' + esc(m.nom) + ' : ' + (voulu ? 'il fallait la choisir. ' : 'à ne pas choisir ici. ') + esc(m.pourquoi) + '</p>'; }
        });
        err += mal; snd(mal ? 'base/clic' : 'base/bonne', .4); if (!mal) fete($('#bV'), 'pluie', 'combo');
        $('#ex').innerHTML = (mal ? '<p><b>Presque !</b></p>' + h2 : '<p><b>Parfait.</b> Ces mesures protègent bien tout le monde à ce niveau.</p>');
        $('#bV').outerHTML = '<button class="big" id="bN" style="margin-top:8px">' + (k + 1 < liste.length ? 'Scénario suivant' : 'Terminer') + '</button>';
        $('#bN').onclick = function () { k++; if (k < liste.length) scen(); else fini(); };
        $('#pc').scrollTop = 9999;
      };
    }
    function fini() {
      var et = err <= 1 ? 3 : err <= 4 ? 2 : 1; if (et > planBest) { planBest = et; lsSet('kw:va2:plan', et); }
      var g = gagne(40 + 1, et, 'Plan de sécurité'); geste('gardien', 'plan de sécurité réussi', 1);
      $('#pc').innerHTML = '<h2>Plan de sécurité terminé</h2>'; fin('Tu as choisi les bonnes mesures' + (err ? ' avec ' + err + ' ajustement' + (err > 1 ? 's' : '') : ' sans erreur') + '. +' + g + ' letchis.', et, vuePlan);
    }
    scen();
  }

  /* ---------- garde (simulation) ---------- */
  function ouvrirGarde() { mode = 'garde'; $('#garde').style.display = 'block'; $('#gif').src = 'garde.html'; }
  function fermerGarde() { $('#garde').style.display = 'none'; $('#gif').src = 'about:blank'; vueAccueil(); }
  $('#gBack').onclick = fermerGarde;
  window.addEventListener('message', function (e) {
    var m = e.data; if (!m || m.type !== 'va-garde') return;
    var n = 60 + (+m.id || 0), et = m.stars | 0;
    if (et > 0) { var g = gagne(n, et, 'Garde'); geste('gardien', 'garde du volcan réussie', 1); toast('Garde réussie ! +' + g + ' letchis', 2600); }
    chips();
  });

  /* ---------- quiz, mots, bilan ---------- */
  function quiz(libre) {
    if (!window.KwFX_QUIZ) return;
    KwFX_QUIZ.ouvrir({ jeu: JEU, banques: [JEU], titre: 'Quiz du volcan', n: 5, mode: libre ? 'libre' : 'jour',
      onLetchis: function (n) { if (P) P.letchis.ajouter(n); chips(); geste('gardien', 'bonne réponse de prévention', 1); },
      onFin: function (b) { if (!libre && P && b) { var et = b.bonnes >= 5 ? 3 : b.bonnes >= 4 ? 2 : b.bonnes >= 2 ? 1 : 0; try { P.defiTermine({ pct: b.bonnes / b.total * 100, etoiles: et }); } catch (e) {} } chips(); vueAccueil(); } });
  }
  function modal(h) { var m = $('#modal'); m.innerHTML = '<div class="card">' + h + '<div style="margin-top:8px"><button class="big" id="mF">Fermer</button></div></div>'; m.style.display = 'flex'; $('#mF').onclick = function () { m.style.display = 'none'; m.innerHTML = ''; }; }
  function vueMots() {
    var h = '<h2>Les mots du volcan</h2><div class="mots">'; LE.mots.forEach(function (m) { h += '<div class="mot"><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></div>'; });
    modal(h + '</div>'); geste('langue', 'mots du volcan lus', 1);
  }
  function vueBilan() { modal('<h2>Mon bilan de gardien</h2><div id="bilan"></div>'); try { gfiche().afficherBilan($('#bilan')); } catch (e) { $('#bilan').textContent = 'Fais d\'abord une leçon ou un plan de sécurité.'; } }

  /* ---------- letchi précieux : toutes les 3 à 5 minutes de jeu, sans pression ---------- */
  var precT = 0, precN = 180 + Math.random() * 120, precOn = false;
  setInterval(function () { if (mode === 'title' || document.hidden || precOn) return; precT++; if (precT >= precN) precApparait(); }, 1000);
  function precApparait() { precOn = true; $('#prec').style.display = 'block'; toast('Un letchi précieux est apparu !', 2400); snd('base/clic', .4); ev('pepite', innerWidth - 60, innerHeight - 100); }
  $('#prec').onclick = function () {
    if (!precOn) return; precOn = false; precT = 0; precN = 180 + Math.random() * 120; $('#prec').style.display = 'none';
    if (P) P.letchis.ajouter(3); geste('richesse', 'letchi précieux ramassé', 1); chips(); fete(null, 'etoiles', 'pepite'); snd('base/bonne', .5); toast('Letchi précieux ! +3 letchis', 2400);
  };

  /* ---------- son et accueil ---------- */
  $('#bSon').textContent = sound ? '🔊' : '🔈';
  $('#bSon').onclick = function () { sound = !sound; lsSet('kw:va2:son', sound); $('#bSon').textContent = sound ? '🔊' : '🔈'; };
  $('#bHome').onclick = function () { if (mode === 'garde') return fermerGarde(); if (mode === 'title') return; vueAccueil(); };

  function boot() {
    try { fx = KwFX.init({ theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web', jeu: JEU, manga: 0, messages: false, conteneur: $('#fx'), sonotheque: 'kwfx-sons/biblio/' }); } catch (e) { fx = null; }
    try { if (fx && fx.iakwfx && window.KwFX.iakwfx && window.KwFX.iakwfx.maitre) fx.iakwfx({ jeu: JEU }).maitre({ auto: true, journal: false }); } catch (e) {}
    try { if (PL && fx) PL.echoToucher(fx, { intensite: .3, actif: function () { return mode !== 'title'; } }); } catch (e) {}
    try { if (PF && PF.pool) PF.pool(function () { return {}; }, function (o) { o.x = o.y = 0; }, 16); } catch (e) {}
    gfiche(); chips(); vueTitre();
  }
  window.__va2 = { P: P, prog: function () { return prog; }, title: vueTitre, hub: vueAccueil, lecon: vueLecon, plan: vuePlan, garde: ouvrirGarde, mode: function () { return mode; }, prec: { forcer: function () { precT = precN; }, get: function () { return precOn; } }, S: S, LE: LE };
  window.addEventListener('load', function () { var pr = window.KwFX_COEUR && KwFX_COEUR.pret; if (pr && pr.then) pr.then(boot, boot); else boot(); });
})();
