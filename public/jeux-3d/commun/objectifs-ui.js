// =====================================================================
// Kwélafé Production - Objectifs de partie à étoiles (affichage commun)
// La pastille « objectif » sous le compteur de letchis, et le bloc des étoiles
// sur l'écran de fin (niveau réussi, étoiles gagnées, prochain objectif,
// nouvelle commune du tour de l'île). Le calcul se fait côté serveur.
//
//   import { installerObjectifs } from '../commun/objectifs-ui.js';
//   const ob = installerObjectifs();          // crée la pastille sous le compteur
//   ob.maj(etat.objectifs, 'trankil');        // objectifs reçus de /api/letchis?jeu=...
//   box.innerHTML = ob.htmlFin(reponse.objectif) + ...   // à la fin de la partie
// =====================================================================

const CSS = `
#ltObjectif{position:fixed;z-index:19;top:calc(max(22px,env(safe-area-inset-top)) + 50px);left:50%;transform:translateX(-50%);max-width:min(92vw,460px);padding:5px 13px;border-radius:999px;display:none;align-items:center;gap:7px;background:rgba(18,30,48,.78);border:1px solid rgba(255,215,110,.55);color:#fff;font:700 13.5px/1.2 "Baloo 2",system-ui,sans-serif;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 0 14px rgba(255,200,80,.25)}
#ltObjectif.on{display:flex}
#ltObjectif .niv{color:#ffd76e;font-weight:800}
#ltObjectif .cib{opacity:.92;font-size:12.5px}
#ltObjectif .cib i{font-style:normal;color:#ffd76e}
#ltPousse{position:fixed;z-index:19;top:calc(max(22px,env(safe-area-inset-top)) + 82px);left:50%;transform:translateX(-50%);padding:3px 11px;border-radius:999px;display:none;background:rgba(30,90,40,.8);border:1px solid rgba(160,240,140,.5);color:#eaffdf;font:700 12.5px/1.25 "Baloo 2",system-ui,sans-serif;pointer-events:none;white-space:normal;text-align:center;width:max-content;max-width:min(92vw,460px);box-sizing:border-box;border-radius:16px}
#ltPousse.on{display:block}#ltPousse.mur{background:rgba(40,130,50,.9);box-shadow:0 0 12px rgba(150,255,120,.5)}
@media (max-width:420px){#ltPousse{top:calc(max(22px,env(safe-area-inset-top)) + 72px);font-size:11.5px}#ltObjectif{top:calc(max(22px,env(safe-area-inset-top)) + 45px);font-size:12px;padding:4px 10px}#ltObjectif .cib{font-size:11.5px}}
.ob-fin{margin:0 0 10px;padding:0 0 10px;border-bottom:1px solid rgba(255,255,255,.15);text-align:center}
.ob-fin .ob-titre{font-size:14px;color:#ffe9b8;opacity:.95}
.ob-fin .ob-etoiles{display:flex;justify-content:center;gap:8px;margin:4px 0 2px;font-size:40px;line-height:1}
.ob-fin .ob-etoiles span{color:rgba(255,255,255,.18);text-shadow:none;transform:scale(.6);opacity:0;animation:obEtoile .5s cubic-bezier(.2,1.7,.4,1) forwards}
.ob-fin .ob-etoiles span.ok{color:#ffd23f;text-shadow:0 0 14px rgba(255,200,40,.9),0 2px 0 #9a6200}
.ob-fin .ob-etoiles span.neuve{animation:obEtoile .5s cubic-bezier(.2,1.7,.4,1) forwards,obBrille 1.4s ease-in-out .6s 2}
.ob-fin .ob-msg{font-size:15px;color:#fff}
.ob-fin .ob-msg b{color:#ffd76e}
.ob-fin .ob-presque{font-size:14px;color:#ffd0a0;margin-top:2px}
.ob-fin .ob-suivant{margin-top:6px;font-size:13.5px;color:#d8ecff}
.ob-fin .ob-commune{margin-top:8px;padding:8px 10px;border-radius:12px;background:linear-gradient(90deg,rgba(30,140,90,.55),rgba(30,110,170,.55));font-size:14.5px;color:#fff;animation:obEntre .5s ease-out 1.2s both}
.ob-fin .ob-commune b{color:#fff6c8}
.ob-fin .ob-tour{display:block;margin-top:6px;font-size:13.5px;color:#bfe3ff}
#ltGains .ob-saison,.ob-saison{margin:0 0 10px;padding:8px 12px;border-radius:14px;background:linear-gradient(90deg,rgba(214,51,94,.55),rgba(120,20,60,.55));font-size:13.5px;color:#fff;text-align:center}
.ob-saison b{color:#ffe0ea}.ob-saison .ob-palier{display:block;margin-top:3px;font-size:14.5px;color:#fff6c8;animation:obEntre .5s ease-out .8s both}
.ob-saison i{display:block;height:7px;margin-top:5px;border-radius:7px;background:linear-gradient(90deg,#ffd0e0 calc(var(--p)*100%),rgba(255,255,255,.18) 0)}
@keyframes obEtoile{to{transform:scale(1);opacity:1}}
@keyframes obBrille{50%{transform:scale(1.25) rotate(8deg);filter:brightness(1.4)}}
@keyframes obEntre{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
`;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Texte court d'un objectif : « Niv. 3 · Coupe des cannes ★15 ★★40 ★★★80 ». */
export function texteObjectif(o) {
  if (!o) return '';
  const [a, b, c] = o.cibles;
  return `<span class="niv">🎯 Niv. ${o.niveau}</span><span>${esc(o.libelle)}</span><span class="cib"><i>★</i>${a} <i>★★</i>${b} <i>★★★</i>${c}</span>`;
}

/** Bloc de la saison du mois (réponse « saison » de /api/letchis). Vide hors saison. */
export function htmlSaison(r) {
  const e = r && r.etat; if (!e) return '';
  const cible = e.prochain ? e.prochain.cible : e.points;
  let h = `<div class="ob-saison"><b>${esc(e.titre)}</b> : ${e.points} point${e.points > 1 ? 's' : ''}${r.ajoutes ? ` (+${r.ajoutes})` : ''}`;
  h += e.prochain ? ` · palier à ${e.prochain.cible} (+${e.prochain.gain} letchis${e.prochain.titre ? ', titre « ' + esc(e.prochain.titre) + ' »' : ''})` : ' · tous les paliers sont atteints, bravo !';
  for (const p of r.paliers || []) h += `<span class="ob-palier">Palier de saison atteint : +${p.gain} letchis${p.titre ? ' et le titre « ' + esc(p.titre) + ' »' : ''} !</span>`;
  h += `<i style="--p:${Math.min(1, e.points / Math.max(1, cible)).toFixed(3)}"></i>`;
  return h + '<small style="display:block;margin-top:4px;opacity:.85">Chaque letchi précieux brisé et chaque nouvelle étoile comptent.</small></div>';
}

/** Pastille « ce qui pousse pendant ton absence » sous l'objectif. */
export function majPousse(p) {
  let el = document.getElementById('ltPousse');
  if (!el) { el = document.createElement('div'); el.id = 'ltPousse'; document.body.appendChild(el); }
  if (!p) { el.classList.remove('on'); return; }
  el.textContent = p.pret ? `🌱 ${p.texte} : +${p.gain} letchis à la fin de ta partie` : `🌱 ${p.texte} : prête dans ${p.heures} h`;
  el.classList.toggle('mur', !!p.pret); el.classList.add('on');
}

export function installerObjectifs() {
  if (!document.getElementById('ltObjectifCss')) {
    const st = document.createElement('style'); st.id = 'ltObjectifCss'; st.textContent = CSS; document.head.appendChild(st);
  }
  let puce = document.getElementById('ltObjectif');
  if (!puce) { puce = document.createElement('div'); puce.id = 'ltObjectif'; puce.setAttribute('aria-live', 'polite'); document.body.appendChild(puce); }
  let objectifs = null, mode = 'probleme';

  function rendre() {
    const o = objectifs && objectifs[mode];
    if (!o) { puce.classList.remove('on'); return; }
    puce.innerHTML = texteObjectif(o);
    puce.setAttribute('aria-label', `Objectif du niveau ${o.niveau} : ${o.libelle}. Une étoile à ${o.cibles[0]}, deux à ${o.cibles[1]}, trois à ${o.cibles[2]}.`);
    puce.classList.add('on');
  }

  return {
    /** Met à jour les objectifs (reçus du serveur) et/ou le mode choisi par le joueur. */
    maj(nouveaux, nouveauMode) { if (nouveaux) objectifs = nouveaux; if (nouveauMode) mode = nouveauMode === 'trankil' ? 'trankil' : 'probleme'; rendre(); },
    mode() { return mode; },
    htmlSaison,
    majPousse,
    cacher() { puce.classList.remove('on'); },
    montrer() { rendre(); },
    /** Bloc HTML de l'écran de fin. Met aussi la pastille sur l'objectif suivant. */
    htmlFin(r) {
      if (!r) return '';
      if (objectifs) { objectifs[r.mode] = r.suivant; if (objectifs.tour && r.tour) objectifs.tour = r.tour; }
      rendre();
      const et = [0, 1, 2].map(i => `<span class="${i < r.etoiles ? 'ok' : ''}${i >= r.etoiles - r.nouvelles && i < r.etoiles ? ' neuve' : ''}" style="animation-delay:${0.15 + i * 0.22}s">★</span>`).join('');
      let h = `<div class="ob-fin"><div class="ob-titre">Niveau ${r.niveau} · ${esc(r.objectif.libelle)} : ${r.valeur}</div><div class="ob-etoiles" aria-label="${r.etoiles} étoile${r.etoiles > 1 ? 's' : ''} sur 3">${et}</div>`;
      if (r.etoiles === 3 && r.nouvelles) h += `<div class="ob-msg">Trois étoiles, bravo ! <b>+${r.gainEtoiles}</b> letchis</div>`;
      else if (r.nouvelles) h += `<div class="ob-msg">Niveau réussi ! ${r.nouvelles} nouvelle${r.nouvelles > 1 ? 's' : ''} étoile${r.nouvelles > 1 ? 's' : ''} : <b>+${r.gainEtoiles}</b> letchis</div>`;
      else if (r.reussi) h += `<div class="ob-msg">Niveau réussi.</div>`;
      else h += `<div class="ob-msg">Pas encore d'étoile sur ce niveau.</div>`;
      // la quasi-réussite : on montre ce qu'il manquait, avec douceur
      if (r.manque > 0 && r.manque <= Math.max(3, r.objectif.cibles[r.etoiles] * 0.25))
        h += `<div class="ob-presque">Il te manquait seulement ${r.manque} pour la ${r.etoiles + 1 === 1 ? '1re' : (r.etoiles + 1) + 'e'} étoile !</div>`;
      if (r.suivant) h += `<div class="ob-suivant">${r.reussi ? 'Prochain objectif' : 'On réessaie'} · Niv. ${r.suivant.niveau} : ${esc(r.suivant.libelle)} (★ ${r.suivant.cibles[0]})</div>`;
      for (const c of r.communes || []) h += `<div class="ob-commune">Nouvelle commune sur ton tour de l'île : <b>${esc(c)}</b> ! +15 letchis</div>`;
      if (r.tour) h += `<a class="ob-tour" href="/jeux/tour-ile" target="_top">Mon tour de l'île : ${r.tour.debloquees}/${r.tour.total} communes${r.tour.prochaine ? ` · encore ${r.tour.prochaine.manque} ★ pour ${esc(r.tour.prochaine.nom)}` : ''} ›</a>`;
      return h + '</div>';
    },
  };
}
