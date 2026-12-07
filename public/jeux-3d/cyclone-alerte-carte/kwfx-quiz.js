/*!
 * KwQuiz : questions éclair et « kit à composer » pour les jeux Kwélafé (savoir à reprendre dans les prochains jeux)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Une carte s'ouvre au milieu de la partie, le jeu se met en pause pendant la réponse, l'explication est toujours douce,
 * jamais de punition : une mauvaise réponse apprend quelque chose, une bonne réponse donne un bonus que le jeu choisit.
 *
 *   const Q = KwQuiz.creer({ racine: document.body, avant() { pause }, apres() { reprise }, son(type) {} });
 *   const r = await Q.question({ etiquette, titre, texte, choix: [{ t, ok }], expl, source });   // -> { ok, passe }
 *   const k = await Q.kit({ titre, texte, n: 5, items: [{ ico, t, ok, why }], expl });            // -> { bons, n, total, passe }
 *   Q.ouvert  // vrai tant qu'une carte est affichée
 * Aucune voix. Cibles tactiles de 48 px minimum, rien collé aux bords (iPhone/iPad).
 */
(function (global) {
  'use strict';
  var CSS = '#kwq{position:fixed;inset:0;z-index:12;display:none;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top) + 10px) calc(env(safe-area-inset-right) + 14px) calc(env(safe-area-inset-bottom) + 10px) calc(env(safe-area-inset-left) + 14px);background:#0b1d33d9;touch-action:pan-y}' +
    '#kwq.on{display:flex}' +
    '#kwq .kc{background:#fff8e8;color:#10243a;border-radius:20px;padding:14px 16px 12px;max-width:560px;width:100%;max-height:100%;overflow:auto;box-shadow:0 12px 40px #000b;position:relative}' +
    '#kwq .ke{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#1f6fb2}' +
    '#kwq h3{margin:2px 0 4px;font-size:19px;line-height:1.2}' +
    '#kwq .kt{font-size:14px;line-height:1.4;margin:0 0 8px}' +
    '#kwq .kch{display:flex;flex-direction:column;gap:10px}' +
    '#kwq .kch button,#kwq .kit button.it{display:flex;align-items:center;gap:9px;width:100%;text-align:left;min-height:48px;padding:9px 12px;border-radius:14px;background:#e3edf6;color:#10243a;font-size:15px;font-weight:700;border:2px solid transparent}' +
    '#kwq .kch button.ok,#kwq .kit button.it.ok{background:#d2f0dc;border-color:#2f8f55}' +
    '#kwq .kch button.ko,#kwq .kit button.it.ko{background:#ffe9bf;border-color:#f08a24}' +
    '#kwq .kch button.sel,#kwq .kit button.it.sel{background:#cfe4fb;border-color:#1f6fb2}' +
    '#kwq .kit{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '#kwq .kit button.it .ic{font-size:22px;flex:0 0 auto}' +
    '#kwq .kx{margin-top:9px;font-size:13.5px;line-height:1.4;background:#fff0c4;border-radius:12px;padding:8px 10px}' +
    '#kwq .ks{font-size:11.5px;opacity:.65;margin-top:5px}' +
    '#kwq .kb{display:flex;gap:8px;margin-top:10px;justify-content:flex-end;align-items:center;flex-wrap:wrap}' +
    '#kwq .kb .go{background:#f6c945;color:#241c00;font-weight:800;font-size:15px;padding:11px 22px;border-radius:99px;min-height:46px;box-shadow:0 3px 0 #b48b00}' +
    '#kwq .kb .go[disabled]{opacity:.45;box-shadow:none}' +
    '#kwq .kb .pass{background:none;color:#10243a;opacity:.7;font-size:14px;text-decoration:underline;padding:10px 12px;min-height:46px;min-width:56px}' +
    '#kwq .kc button{border:0;cursor:pointer;font-family:inherit}' +
    '@media (orientation:landscape) and (max-height:560px){#kwq .kc{padding:10px 14px 8px}#kwq h3{font-size:16.5px}#kwq .kt{font-size:13px;margin-bottom:6px}#kwq .kch{display:grid;grid-template-columns:1fr 1fr}#kwq .kch button,#kwq .kit button.it{min-height:46px;padding:6px 10px;font-size:15px}#kwq .kx{font-size:12.5px;padding:6px 9px;margin-top:6px}#kwq .kit{grid-template-columns:repeat(4,minmax(0,1fr))}#kwq .kit button.it{gap:6px;padding:6px 8px;line-height:1.15;overflow-wrap:anywhere;hyphens:auto}#kwq .kit button.it .ic{font-size:18px}}' +
    '@media (orientation:portrait) and (max-height:700px){#kwq .kch button,#kwq .kit button.it{min-height:46px;padding:7px 10px}}';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function creer(o) {
    o = o || {};
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var root = document.createElement('div'); root.id = 'kwq'; (o.racine || document.body).appendChild(root);
    var Q = { ouvert: false, fait: 0, bons: 0 };
    function ouvre(html) { Q.ouvert = true; root.innerHTML = '<div class="kc" role="dialog" aria-modal="true">' + html + '</div>'; root.classList.add('on'); if (o.avant) o.avant(); var c = root.firstChild; c.scrollTop = 0; return c; }
    function ferme() { root.classList.remove('on'); root.innerHTML = ''; Q.ouvert = false; if (o.apres) o.apres(); }

    Q.question = function (q) {
      return new Promise(function (res) {
        var ordre = q.choix.map(function (c, i) { return i; });
        if (q.melange !== false) for (var i = ordre.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = ordre[i]; ordre[i] = ordre[j]; ordre[j] = t; }
        var c = ouvre('<div class="ke">' + esc(q.etiquette || 'Question éclair') + '</div><h3>' + esc(q.titre) + '</h3>' + (q.texte ? '<p class="kt">' + esc(q.texte) + '</p>' : '') +
          '<div class="kch">' + ordre.map(function (k) { return '<button data-k="' + k + '">' + esc(q.choix[k].t) + '</button>'; }).join('') + '</div><div id="kwqx"></div><div class="kb"><button class="pass" id="kwqp">Passer</button></div>');
        var fini = false;
        function fin(ok, passe) { Q.fait++; if (ok) Q.bons++; ferme(); res({ ok: !!ok, passe: !!passe }); }
        c.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () {
          if (fini) return; fini = true; var k = +b.dataset.k, ok = !!q.choix[k].ok;
          c.querySelectorAll('[data-k]').forEach(function (x) { var kk = +x.dataset.k; if (q.choix[kk].ok) x.classList.add('ok'); else if (x === b) x.classList.add('ko'); x.disabled = true; });
          if (o.son) o.son(ok ? 'bonne' : 'doux');
          var msg = (ok ? '<b>Bien vu !</b> ' : '<b>Pas tout à fait.</b> ') + esc(q.expl || '');
          c.querySelector('#kwqx').innerHTML = '<div class="kx">' + msg + (q.source ? '<div class="ks">Source : ' + esc(q.source) + '</div>' : '') + '</div>';
          var bar = c.querySelector('.kb'); bar.innerHTML = '<button class="go" id="kwqg">Continuer</button>'; c.querySelector('#kwqg').onclick = function () { fin(ok, false); };
          c.scrollTop = c.scrollHeight;
        }; });
        c.querySelector('#kwqp').onclick = function () { if (!fini) { fini = true; fin(false, true); } };
      });
    };

    Q.kit = function (k) {
      return new Promise(function (res) {
        var items = k.items.slice(); for (var i = items.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = items[i]; items[i] = items[j]; items[j] = t; }
        var n = k.n || 5;
        var c = ouvre('<div class="ke">' + esc(k.etiquette || 'Mon kit cyclone') + '</div><h3>' + esc(k.titre) + '</h3><p class="kt">' + esc(k.texte || '') + ' <b id="kwqn">0/' + n + '</b></p>' +
          '<div class="kit">' + items.map(function (it, i2) { return '<button class="it" data-i="' + i2 + '"><span class="ic">' + it.ico + '</span><span>' + esc(it.t) + '</span></button>'; }).join('') + '</div><div id="kwqx"></div>' +
          '<div class="kb"><button class="pass" id="kwqp">Passer</button><button class="go" id="kwqg" disabled>Valider mon kit</button></div>');
        var sel = {}, nb = 0, fini = false;
        function maj() { c.querySelector('#kwqn').textContent = nb + '/' + n; c.querySelector('#kwqg').disabled = nb !== n; }
        c.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () {
          if (fini) return; var i2 = +b.dataset.i;
          if (sel[i2]) { delete sel[i2]; nb--; b.classList.remove('sel'); } else if (nb < n) { sel[i2] = 1; nb++; b.classList.add('sel'); }
          maj(); }; });
        function fin(bons, passe) { Q.fait++; if (bons >= n) Q.bons++; ferme(); res({ bons: bons, n: n, total: k.items.filter(function (x) { return x.ok; }).length, passe: !!passe }); }
        c.querySelector('#kwqg').onclick = function () {
          if (fini) return; fini = true; var bons = 0, mal = [];
          c.querySelectorAll('[data-i]').forEach(function (b) { var it = items[+b.dataset.i], pris = !!sel[+b.dataset.i]; b.disabled = true; b.classList.remove('sel');
            if (it.ok) { b.classList.add('ok'); if (pris) bons++; } else if (pris) { b.classList.add('ko'); mal.push(it); } });
          if (o.son) o.son(bons >= n ? 'bonne' : 'doux');
          var h = bons >= n ? '<b>Kit complet !</b> Les 5 essentiels sont là.' : '<b>' + bons + ' bon(s) choix sur ' + n + '.</b>';
          if (mal.length) h += ' ' + mal.map(function (m) { return esc(m.t) + ' : ' + esc(m.why || 'pas utile pendant un cyclone') + '.'; }).join(' ');
          h += ' ' + esc(k.expl || '');
          c.querySelector('#kwqx').innerHTML = '<div class="kx">' + h + (k.source ? '<div class="ks">Source : ' + esc(k.source) + '</div>' : '') + '</div>';
          c.querySelector('.kb').innerHTML = '<button class="go" id="kwqg2">Continuer</button>'; c.querySelector('#kwqg2').onclick = function () { fin(bons, false); };
          c.scrollTop = c.scrollHeight;
        };
        c.querySelector('#kwqp').onclick = function () { if (!fini) { fini = true; fin(0, true); } };
      });
    };
    return Q;
  }
  global.KwQuiz = { creer: creer, version: '1.0' };
})(typeof window !== 'undefined' ? window : globalThis);
