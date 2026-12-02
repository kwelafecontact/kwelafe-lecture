// Fèrm Péi : les villageois font les gestes à ta place (couper, planter, récolter, apporter).
// Un toucher envoie le villageois libre le plus proche : il marche jusqu'à la cible, travaille un instant, puis le geste se produit pour de bon.
// Rien n'est imposé : l'interrupteur « Les villageois font les gestes pour moi » du menu Réglages rend la main au joueur.
export function creerOuvriers(A) {
  const O = { file: [], faits: 0, envoyes: 0, vitesse: 260, max: 14 };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const ps = () => A.passants();
  O.peut = () => !!(A.actif() && ps().length);
  O.occupes = () => ps().filter(p => p.job).length;
  O.envoyer = job => {
    if (!O.peut()) { try { job.fin(); } catch (e) { /* le geste direct reste possible */ } return false; }
    if (O.file.some(j => j.cle === job.cle) || ps().some(p => p.job && p.job.cle === job.cle)) return true;
    if (O.file.length >= O.max) { A.toast('Les villageois ont déjà beaucoup de travail. Un instant !', 1800); return true; }
    job.i = 0; O.file.push(job); O.envoyes++; O.attribuer(); return true;
  };
  O.attribuer = () => {
    for (const p of ps()) {
      if (!O.file.length) break; if (p.job || p.ret || (p.vie && p.vie.k === 'culte') || (p.ame && (p.ame.emo.peur >= 0.55 || p.ame.emo.fatigue >= 0.9))) continue;     // le Maître d'œuvre respecte aussi les sentiments : pas de travail pour quelqu'un de terrorisé ou épuisé
      ;     // le maître d'œuvre respecte la messe, la prière et le temple
      let k = 0, best = Infinity; O.file.forEach((j, n) => { const e = j.etapes[0], d = Math.hypot(e.x - p.x, e.y - p.y); if (d < best) { best = d; k = n; } });
      const j = O.file.splice(k, 1)[0]; j.i = 0; j.p = p; p.job = j; p.trav = 0; p.pause = 0; A.flotte(p.x, p.y - 96, 'J’y vais !', '#fff');
    }
  };
  O.tick = (dt, p) => {            // true : ce villageois est pris par son travail, la promenade ordinaire attend
    dt = Math.max(0, Math.min(0.1, dt));
    if (p.job) {
      const j = p.job, e = j.etapes[j.i];
      if (p.trav > 0) {
        p.trav -= dt;
        if (p.trav <= 0) {
          p.trav = 0; j.i++;
          if (j.i >= j.etapes.length) { p.job = null; p.ret = true; O.faits++; try { j.fin(); } catch (x) { /* jamais bloquant */ } O.attribuer(); }
          else p.trav = 0;
        }
        return true;
      }
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d < 5) { p.trav = e.duree || 0.9; if (A.debut) { try { A.debut(e, p); } catch (x) { /* jamais bloquant */ } } return true; }
      const pas = Math.min(d, O.vitesse * dt); p.x += dx / d * pas; p.y += dy / d * pas; if (Math.abs(dx) > 2) p.dir = Math.sign(dx); p.ph += dt * 9; return true;
    }
    if (p.ret) {
      const dy = (p.y0 ?? p.y) - p.y;
      if (Math.abs(dy) < 3) { p.y = p.y0 ?? p.y; p.ret = false; return false; }
      p.y += Math.sign(dy) * Math.min(Math.abs(dy), O.vitesse * 0.7 * dt); p.ph += dt * 8; return true;
    }
    return false;
  };
  O.marques = () => {
    const l = O.file.map(j => ({ x: j.etapes[0].x, y: j.etapes[0].y, icone: j.etapes[0].icone, att: true }));
    for (const p of ps()) if (p.job) { const e = p.job.etapes[p.job.i]; if (e) l.push({ x: e.x, y: e.y, icone: e.icone, att: false }); }
    return l;
  };
  O.dessinerMarque = (c, m, t) => {
    const a = 0.55 + 0.25 * Math.sin(t * 5 + m.x);
    c.save(); c.globalAlpha = a; c.lineWidth = 3; c.strokeStyle = m.att ? '#fff2b0' : '#ffffff'; if (m.att) c.setLineDash([6, 6]);
    c.beginPath(); c.ellipse(m.x, m.y, 30, 12, 0, 0, 7); c.stroke(); c.restore();
  };
  O.dessiner = (c, p, t) => {      // pastille au-dessus du villageois : ce qu'il va faire, et sa progression
    if (!p.job) return; const e = p.job.etapes[p.job.i]; if (!e) return;
    const y = p.y - 84 - (p.trav > 0 ? 0 : Math.sin(t * 6 + p.id) * 2);
    c.save(); c.fillStyle = 'rgba(255,255,255,.94)'; c.strokeStyle = '#5a3a1c'; c.lineWidth = 2; rr(c, p.x - 15, y - 15, 30, 30, 15); c.fill(); c.stroke();
    c.font = '17px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.icone, p.x, y + 1);
    if (p.trav > 0) { c.beginPath(); c.arc(p.x, y, 19, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - p.trav / (e.duree || 0.9))); c.strokeStyle = '#3a8a3a'; c.lineWidth = 3.5; c.lineCap = 'round'; c.stroke(); }
    c.restore();
  };
  let chip = null, chipT = 0, chipTxt = '';
  O.majPastille = dt => {
    chipT -= dt; if (chipT > 0) return; chipT = 0.4;
    const n = O.occupes() + O.file.length, txt = n ? `👷 ${n} villageois au travail` : '';
    if (txt === chipTxt) return; chipTxt = txt;
    if (!chip) { chip = document.createElement('div'); chip.id = 'ouvriers-pastille'; chip.setAttribute('aria-live', 'polite');
      chip.style.cssText = 'position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:5;background:rgba(255,252,240,.94);border:2px solid #5a3a1c;border-radius:18px;padding:4px 14px;font:700 14px system-ui,sans-serif;color:#4a2c12;pointer-events:none;display:none';
      document.body.appendChild(chip); }
    chip.textContent = txt; chip.style.display = txt ? 'block' : 'none';
  };
  return O;
}
