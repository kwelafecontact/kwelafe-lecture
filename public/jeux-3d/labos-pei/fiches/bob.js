/* Fiche de l'atelier « Le bob » · Labos péi · Kwélafé Production */
const V = 'musée de Villèle', NOTICE = 'https://www.musee-villele.re/fr/notice/2021-4-1-bobre-baguette-hochet-e6c9dfe4-ee34-43b4-a8d3-559a09936a7d', IMAZ = 'https://imazpress.com/actus-reunion/mi-pans-lo-bob-i-sa-roprann-form-dann-lo-maloya';
export default {
  id: 'bob', modele: 'bob', ouvre: 6, rayon: 15,
  vues: {
    ensemble: { nom: 'Ensemble', oeil: [5, 9.6, 43], cible: [1.9, 9.2, 0], large: .9 },
    calebasse: { nom: 'La calebasse', oeil: [10.5, 6.8, 13.5], cible: [1.0, 4.5, 0], large: 1.1 },
    sol: { nom: 'Le kaskavel', oeil: [6.6, 5.2, 14], cible: [3.7, .9, 2.9], large: 1.2 }
  },
  etapes: [
    { nom: 'Une branche, une calebasse', titre: 'Choisir le bois et la calebasse', duree: 3, texte: 'Il faut une branche dure mais souple, presque aussi haute qu’un homme, et une calebasse bien sèche.',
      faits: [{ t: 'Celui de Johny Bily est en bois jaune. Il mesure 184 cm de haut.', p: 'source', s: V }, { t: 'On prend aussi du zavoka maron, du pan maron ou du bois de liane.', p: 'source', s: 'Reunionweb ; ethnomusicscape' }] },
    { nom: 'Tailler le bois', titre: 'Tailler au couteau', duree: 2.6, texte: 'L’écorce part, le bois est aminci vers le haut. Celui du musée porte de petits traits noirs, groupés tout le long.',
      faits: [{ t: 'Le bois est taillé au couteau.', p: 'source', s: 'Jean-Claude Calimoutou (Imaz Press)' }, { t: 'Les traits noirs se voient sur la photo. Le marquage au feu est une supposition.', p: 'repère' }] },
    { nom: 'La corde de choca', titre: 'Tresser et tendre la corde', duree: 4.4, texte: 'La fibre de choca est tressée, attachée aux deux bouts, puis tendue. C’est la corde qui courbe le bois : regarde l’arc se former.',
      faits: [{ t: 'Une fois tressée et tendue, la corde de choca permet de courber le bois.', p: 'source', s: 'Jean-Claude Calimoutou (Imaz Press)' }, { t: 'Beaucoup de cordes sont maintenant en fil d’acier, en câble électrique ou en câble de frein de vélo.', p: 'source', s: V }] },
    { nom: 'La calebasse', titre: 'Fixer la calebasse', vue: 'calebasse', duree: 4, texte: 'On coupe le bout de la calebasse, on la vide, et on l’attache au bois par une boucle qui tire aussi sur la corde. Un petit chevalet aide à la régler.',
      faits: [{ t: 'La calebasse est évidée et coupée aux deux tiers. Sa hauteur sur le bois dépend de l’accord voulu.', p: 'source', s: V }, { t: 'Un chevalet permet de bien régler la corde.', p: 'source', s: 'Jean-Claude Calimoutou (Imaz Press)' }, { t: 'Avant la calebasse, il y a eu une vessie d’animal, puis une boîte de fer blanc.', p: 'source', s: V }] },
    { nom: 'Le tikouti et le kaskavel', titre: 'Le bâton et le hochet', vue: 'sol', duree: 3, texte: 'Le tikouti, ou batavek, est la baguette qui frappe la corde. Le kaskavel est un petit hochet en feuille de vacoa cousue, rempli de graines de conflore.',
      faits: [{ t: 'Baguette en bois de gaulette, hochet en feuille de pandanus et graines de conflore.', p: 'source', s: V }, { t: 'La notice parle d’une baguette d’une trentaine de centimètres. Celle de la photo semble plus proche de 50 cm.', p: 'source', s: V }, { t: 'Le kaskavel se tient traditionnellement dans la main droite, avec la baguette. Il est devenu rare.', p: 'source', s: V + ', Reunionweb' }] },
    { nom: 'Jouer', titre: 'Jouer au ventre', vue: 'ensemble', texte: 'La main qui tient l’arc est à hauteur de la calebasse. L’autre frappe la corde. En collant puis en éloignant la calebasse du ventre, on change la couleur du son.', aide: 'Touche la corde pour la faire sonner.', essai: { bouton: 'Écouter le bob', auto: true }, reglages: [{ id: 'ventre', nom: 'Calebasse contre le ventre', min: 0, max: 100, val: 0, dit: v => v < 10 ? 'éloignée' : v > 90 ? 'collée' : 'proche', aide: 'Collée, elle étouffe le son. Éloignée, elle le laisse sortir.' }, { id: 'doigt', nom: 'Doigt sur la corde', min: 0, max: 100, val: 0, dit: v => v < 5 ? 'levé' : 'appuyé', aide: 'Le doigt tend la corde : la note monte.' }],
      faits: [{ t: 'La calebasse est collée par alternance contre le torse ou le ventre. Les doigts qui tiennent l’arc changent aussi la tension de la corde.', p: 'source', s: V }, { t: 'Il se joue seul, pour les complaintes et le maloya pléré, ou avec les autres instruments.', p: 'source', s: V }] }
  ],
  pieces: { bois: 'L’arc : une branche de bois jaune, amincie vers le haut.', corde: 'La corde : de la fibre de choca tressée.', calebasse: 'La calebasse : elle grossit le son de la corde.', tikouti: 'Le tikouti, ou batavek : la baguette en bois de gaulette.', kaskavel: 'Le kaskavel : vacoa cousu, graines de conflore.' },
  questions: [
    { q: 'Bob ou bobre ?', r: 'Les deux. Bobre est l’ancien nom, bob celui qu’on entend le plus aujourd’hui.', src: 'musée de Villèle' },
    { q: 'A-t-il des cousins ?', r: 'Oui : le berimbau au Brésil, le bom à Maurice et à Rodrigues, le bonm aux Seychelles, le jejilava à Madagascar, le chitende au Mozambique.', src: 'musée de Villèle' },
    { q: 'Qui en jouait ?', r: 'Les conteurs, les musiciens de maloya, et aussi les marionnettistes ambulants jusqu’au début du 20ᵉ siècle.', src: 'musée de Villèle ; ethnomusicscape' },
    { q: 'En fabrique-t-on encore ?', r: 'Oui, mais il est devenu plus rare que le roulèr ou le kayamb. À Sainte-Suzanne, Jean-Claude Calimoutou en fabrique et pense qu’il va reprendre sa place dans le maloya.', src: 'Imaz Press Réunion' }
  ],
  methode: 'Le modèle a été refait dans Blender d’après un vrai bob conservé à La Réunion. La courbe du bois, la place et la forme de la calebasse, le kaskavel et la baguette ont été relevés sur la photo de sa notice, qui n’est pas reproduite ici.',
  sources: [{ t: 'Musée de Villèle, notice 2021.4.1', u: NOTICE, d: 'Bobre, baguette et hochet de Johny Bily : matières, mesures, jeu (texte de Fanie Précourt, d’après Jean-Pierre La Selve).' }, { t: 'Imaz Press Réunion', u: IMAZ, d: 'Jean-Claude Calimoutou, fabricant de bobres : bois, corde de choca, calebasse, chevalet.' }, { t: 'Reunionweb, les instruments traditionnels', u: 'https://reunionweb.org/decouverte/culture/instruments-traditionnels/', d: 'Bois employés, kaskavel et façon de jouer.' }],
  corrige: ['L’ancienne calebasse était une boule de 36 cm percée sur le dessus. La vraie est un œuf, coupé à son bout.', 'L’arc n’avait ni sa courbe ni sa hauteur : 184 cm au musée.', 'Le kaskavel est une pyramide de vacoa cousue, pas un panier rond.', 'Les réglages en pourcentage, le défi et les étoiles sont retirés.'],
  valider: 'Le nœud de la boucle, la forme du chevalet et l’origine des traits noirs du bois. Un facteur de bob pourra les corriger. Les sons sont des bruitages, pas l’enregistrement de cet instrument.',
  monte(A) {
    const T = A.trois(), X = { t: 0, auto: false }, c = A.maille('corde'), g = c.geometry.attributes.position, b = g.array.slice(), W = { a: 0, t: 0 }; let y0 = 1e9, y1 = -1e9; for (let i = 1; i < b.length; i += 3) { y0 = Math.min(y0, b[i]); y1 = Math.max(y1, b[i]); } const pli = 4.55 - (A.pieces.corde.pos.y || 0);
    const frappe = f => { const v = A.v.ventre / 100, h = (1 + A.v.doigt / 100 * .19) * .82; A.son('maloya/bob-corde', { vol: .85 * f * (1 - v * .25), hauteur: h, filtre: 5200 * Math.pow(.11, v), q: 1 + v * 2 }); A.son('maloya/kaskavel', { vol: .22 * f, retard: .01 }); W.a = .11 * f; W.t = 0; };
    A.surToucher = (e, t) => { if (e !== 'debut' || (t.geste !== 'corde' && t.geste !== 'bois')) return false; frappe(1); return true; };
    A.surEssai = () => { X.auto = !X.auto; X.t = -.001; document.getElementById('eJ').textContent = X.auto ? 'Arrêter' : 'Écouter le bob'; }; A.arret = () => { X.auto = false; };
    const bois = A.maille('bois'), i0 = bois.morphTargetDictionary ? bois.morphTargetDictionary.droit : null; A.surPlace = E => { if (i0 != null) bois.morphTargetInfluences[i0] = E.k < 3 ? 1 : E.k === 3 ? 1 - Math.max(0, Math.min(1, (E.p - .3) / .5)) : 0; };
    const pose = (id, v) => { const i = document.getElementById('rg_' + id); if (i) { i.value = v; i.dispatchEvent(new Event('input')); } };
    A.surMaj = dt => { if (X.auto) { const d = X.t; X.t += dt; const u = .24, L = [[0, 0, 0], [2, 0, 0], [3, 100, 0], [4, 100, 60], [6, 0, 60], [7, 100, 0]], n = 8 * u; L.forEach(([k, v, q]) => { if (Math.floor((X.t - k * u) / n) > Math.floor((d - k * u) / n)) { pose('ventre', v); pose('doigt', q); frappe(k === 0 ? 1 : .75); } }); }
      if (W.a > .001) { W.t += dt; W.a *= Math.exp(-dt * 3.4); const s = Math.sin(W.t * 95) * W.a; for (let i = 0; i < g.count; i++) { const y = b[i * 3 + 1], h = y > pli ? Math.sin(Math.PI * (y - pli) / (y1 - pli)) : Math.sin(Math.PI * (y - y0) / (pli - y0)) * .15; g.array[i * 3 + 2] = b[i * 3 + 2] + s * h; } g.needsUpdate = true; } else if (W.a) { W.a = 0; g.array.set(b); g.needsUpdate = true; } return false; };
  }
};
