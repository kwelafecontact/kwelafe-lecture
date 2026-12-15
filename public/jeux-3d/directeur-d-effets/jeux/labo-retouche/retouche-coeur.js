/* KwRetouche : cœur du Labo de retouche (détection des réglages, différences entre deux versions, injections, carte).
   Aucune dépendance : fonctionne dans le navigateur et dans Node (tests, outil appliquer-retouche). */
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.KwRetouche = m; })(this, function () {
  'use strict';
  const MARQUE = ['<!--KWR:debut-->', '<!--KWR:fin-->'];
  const ligneDe = (s, i) => { let n = 1; for (let k = 0; k < i; k++) if (s.charCodeAt(k) === 10) n++; return n; };

  /* ---------- couleurs, nombres, textes ---------- */
  function couleurs(src) { const m = new Map(); const re = /(?<![\w&])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])|\b0x([0-9a-fA-F]{6})\b/g; let r;
    while ((r = re.exec(src))) { let h = (r[1] || r[2]).toLowerCase(); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; if (r[1] && r[1].length === 3 && /^[a-f]+$/i.test(r[1])) continue; const k = '#' + h, o = m.get(k) || { val: k, n: 0 }; o.n++; m.set(k, o); }
    return [...m.values()].sort((a, b) => b.n - a.n); }
  function remplacerCouleur(src, de, vers) { const a = de.replace('#', '').toLowerCase(), b = vers.replace('#', '').toLowerCase(), c3 = a[0] === a[1] && a[2] === a[3] && a[4] === a[5] ? a[0] + a[2] + a[4] : null;
    return src.replace(/(?<![\w&])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])|\b0x([0-9a-fA-F]{6})\b/g, (t, h1, h2) => { const h = (h1 || h2).toLowerCase(); if (h === a || (c3 && h === c3)) return h2 ? '0x' + b : '#' + b; return t; }); }
  function nombres(src, max) { max = max || 400; const o = []; const re = /\b(?:(const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*(=|:)\s*(-?\d+(?:\.\d+)?)(?=\s*[;,}\n)])/g; let r;
    while ((r = re.exec(src)) && o.length < max) { const nom = r[2]; if (/^(x|y|z|i|j|k|n|m|t|dt|r|g|b|a)$/.test(nom) && !r[1]) continue; const index = r.index + r[0].length - r[4].length - 0; const deb = r[0].lastIndexOf(r[4]); o.push({ nom, val: +r[4], txt: r[4], index: r.index + deb, ligne: ligneDe(src, r.index), genre: r[1] ? 'variable' : 'propriété' }); }
    return o; }
  function textes(src, max) { max = max || 500; const o = []; const re = /(["'`])((?:\\.|(?!\1)[^\\\n]){10,220})\1/g; let r;
    while ((r = re.exec(src)) && o.length < max) { const t = r[2]; if (!/[A-Za-zÀ-ÿ]{3}/.test(t) || !/\s/.test(t) || /[<>{};=]|https?:|\.(js|png|jpg|webp|mp3|css)\b|\$\{/.test(t) || /^[\w\s.-]+(px|em|rem|%)$/.test(t)) continue; if (/^\s*(function|return|const|let|var)\b/.test(t)) continue; o.push({ txt: t, index: r.index + 1, quote: r[1], ligne: ligneDe(src, r.index) }); }
    return o; }
  const remplacerA = (src, index, ancienLen, nouveau) => src.slice(0, index) + nouveau + src.slice(index + ancienLen);

  /* ---------- différences entre deux versions (par lignes) : la « retouche » ---------- */
  function diffLignes(a, b) { const A = a.split('\n'), B = b.split('\n'); let p = 0; while (p < A.length && p < B.length && A[p] === B[p]) p++; let q = 0; while (q < A.length - p && q < B.length - p && A[A.length - 1 - q] === B[B.length - 1 - q]) q++;
    const a2 = A.slice(p, A.length - q), b2 = B.slice(p, B.length - q); if (!a2.length && !b2.length) return [];
    const n = a2.length, m = b2.length; if (n * m > 6e6) return [{ a: p, del: a2, add: b2 }];
    const W = m + 1, T = new Uint16Array((n + 1) * W); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i * W + j] = a2[i] === b2[j] ? Math.min(65535, T[(i + 1) * W + j + 1] + 1) : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
    const H = []; let i = 0, j = 0, cur = null; const ferme = () => { if (cur) { H.push(cur); cur = null; } };
    while (i < n || j < m) { if (i < n && j < m && a2[i] === b2[j]) { ferme(); i++; j++; } else if (j < m && (i >= n || T[i * W + j + 1] >= T[(i + 1) * W + j])) { if (!cur) cur = { a: p + i, del: [], add: [] }; cur.add.push(b2[j++]); } else { if (!cur) cur = { a: p + i, del: [], add: [] }; cur.del.push(a2[i++]); } }
    ferme(); return H; }
  function appliquerHunks(src, hunks) { const L = src.split('\n'); let dec = 0; for (const h of hunks) { const d = h.a + dec; for (let k = 0; k < h.del.length; k++) if (L[d + k] !== h.del[k]) throw new Error('Le jeu a changé depuis la retouche (ligne ' + (h.a + k + 1) + ').'); L.splice(d, h.del.length, ...h.add); dec += h.add.length - h.del.length; } return L.join('\n'); }

  /* ---------- carte : opérations pures ---------- */
  function dansPoly(x, y, P) { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  function appliquerCarte(D, ops) {
    const pts = (c, e) => c === 'rd' ? e[1] : c === 'eco' ? e[1] : c === 'rv' ? e : null;
    for (const o of ops || []) {
      if (o.t === 'vider') D[o.c] = [];
      else if (o.t === 'gomme') { const r2 = o.r * o.r, L = D[o.c]; if (!L) continue; const dedans = p => (p[0] - o.x) * (p[0] - o.x) + (p[1] - o.y) * (p[1] - o.y) <= r2;
        if (o.c === 'towns') D[o.c] = L.filter(e => !((e[1] - o.x) * (e[1] - o.x) + (e[2] - o.y) * (e[2] - o.y) <= r2));
        else if (o.c === 'mk') D[o.c] = L.filter(e => !((e.x - o.x) * (e.x - o.x) + (e.y - o.y) * (e.y - o.y) <= r2));
        else if (o.c === 'eco') D[o.c] = L.filter(e => !(e[1].some(dedans) || dansPoly(o.x, o.y, e[1])));
        else { const out = []; for (const e of L) { const P = o.c === 'rd' ? e[1] : e; if (!P.some(dedans)) { out.push(e); continue; } let run = []; const fin = () => { if (run.length > 1) out.push(o.c === 'rd' ? [e[0], run] : run); run = []; }; for (const p of P) { if (dedans(p)) fin(); else run.push(p); } fin(); } D[o.c] = out; } }
      else if (o.t === 'ajoute') { (D[o.c] = D[o.c] || []).push(o.e); }
    }
    return D;
  }
  const scriptCarte = ops => '<script>(function(){var OPS=' + JSON.stringify(ops) + ';var ap=' + appliquerCarte.toString().replace(/\bdansPoly\b/g, 'dp') + ';var dp=' + dansPoly.toString() + ';var P=JSON.parse;JSON.parse=function(s,r){var o=P.call(this,s,r);try{if(o&&o.coast&&o.towns&&o.rd&&!o.__kwr){ap(o,OPS);Object.defineProperty(o,"__kwr",{value:1,enumerable:false});window.__kwrCarte=(window.__kwrCarte||0)+1}}catch(e){}return o}})();<\/script>';

  /* ---------- scripts injectés dans le jeu ---------- */
  function scriptOps(ops) { return '<script>(function(){var OPS=' + JSON.stringify(ops) + ';window.__kwrSet=function(n){OPS=n;tout()};function un(o){var els;try{els=document.querySelectorAll(o.sel)}catch(e){return}els.forEach(function(el){if(o.a==="supprimer"){el.remove()}else if(o.a==="masquer"){el.style.setProperty("display","none","important")}else if(o.a==="texte"){if(el.__kwrT!==o.v){el.textContent=o.v;el.__kwrT=o.v}}else if(o.a==="style"){for(var k in o.v)el.style.setProperty(k,o.v[k],"important")}})}function tout(){OPS.forEach(un)}window.__kwrOps=tout;document.addEventListener("DOMContentLoaded",tout);window.addEventListener("load",tout);var t=0;new MutationObserver(function(){if(t)return;t=setTimeout(function(){t=0;tout()},120)}).observe(document.documentElement,{childList:true,subtree:true})})();<\/script>'; }
  function scriptFx() { return '<script>(function(){'
    + 'var C={look:{sat:1,con:1,lum:1,teinte:0,sepia:0,flou:0},amb:[],toi:[],vig:0,grain:0,force:1};var cv,g,P=[],W=0,H=0,T=0,mx=.5,my=.5;'
    + 'function aj(a,o){a.push(o)}function R(a,b){return a+Math.random()*(b-a)}'
    + 'function creer(){if(cv||!document.body)return;cv=document.createElement("canvas");cv.id="kwr-fx";cv.style.cssText="position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483000";document.body.appendChild(cv);g=cv.getContext("2d");taille();addEventListener("resize",taille);addEventListener("pointerdown",function(e){toucher(e.clientX,e.clientY)},true);requestAnimationFrame(boucle)}'
    + 'function taille(){W=cv.width=innerWidth;H=cv.height=innerHeight}'
    + 'function look(){var l=C.look,f="saturate("+l.sat+") contrast("+l.con+") brightness("+l.lum+") hue-rotate("+l.teinte+"deg) sepia("+l.sepia+")"+(l.flou>0?" blur("+l.flou+"px)":"");document.documentElement.style.filter=(l.sat==1&&l.con==1&&l.lum==1&&!l.teinte&&!l.sepia&&!l.flou)?"":f}'
    + 'var f="";function regler(c){for(var k in c){if(k==="look"){for(var j in c.look)C.look[j]=c.look[j]}else C[k]=c[k]}f=""; var l=C.look;f="saturate("+l.sat+") contrast("+l.con+") brightness("+l.lum+") hue-rotate("+l.teinte+"deg) sepia("+l.sepia+")"+(l.flou>0?" blur("+l.flou+"px)":"");document.documentElement.style.filter=(l.sat==1&&l.con==1&&l.lum==1&&!l.teinte&&!l.sepia&&!l.flou)?"":f;if(!cv)creer()}'
    + 'function ambiance(dt){var n=C.amb,k=C.force;if(n.indexOf("pluie")>=0&&Math.random()<.9*k*2)aj(P,{t:"pluie",x:R(0,W),y:-10,vx:-1.2,vy:R(14,22),v:60,c:"rgba(190,215,255,.55)"});'
    + 'if(n.indexOf("neige")>=0&&Math.random()<.35*k)aj(P,{t:"neige",x:R(0,W),y:-10,vx:R(-.6,.6),vy:R(.8,2),v:600,c:"rgba(255,255,255,.85)",r:R(1.5,3.5)});'
    + 'if(n.indexOf("lucioles")>=0&&Math.random()<.04*k)aj(P,{t:"luc",x:R(0,W),y:R(H*.3,H),vx:R(-.4,.4),vy:R(-.4,.2),v:300,c:"255,230,120",r:R(2,4),p:R(0,6)});'
    + 'if(n.indexOf("feuilles")>=0&&Math.random()<.05*k)aj(P,{t:"feu",x:R(0,W),y:-10,vx:R(-1,1),vy:R(1,2.4),v:500,c:["#c9b24a","#e08a3a","#7aa843"][Math.floor(R(0,3))],r:R(3,6),p:R(0,6)});'
    + 'if(n.indexOf("petales")>=0&&Math.random()<.05*k)aj(P,{t:"feu",x:R(0,W),y:-10,vx:R(-1,1),vy:R(.8,1.8),v:500,c:["#f4a7c0","#fff0f4","#e8567a"][Math.floor(R(0,3))],r:R(3,5),p:R(0,6)});'
    + 'if(n.indexOf("braises")>=0&&Math.random()<.2*k)aj(P,{t:"luc",x:R(0,W),y:H+5,vx:R(-.5,.5),vy:R(-2.4,-.8),v:200,c:"255,140,40",r:R(1.5,3),p:R(0,6)});'
    + 'if(n.indexOf("bulles")>=0&&Math.random()<.06*k)aj(P,{t:"bul",x:R(0,W),y:H+10,vx:R(-.3,.3),vy:R(-1.6,-.6),v:600,r:R(4,12)})}'
    + 'function toucher(x,y){var n=C.toi;if(n.indexOf("etincelles")>=0)for(var i=0;i<14;i++){var a=R(0,6.28),s=R(1.5,5);aj(P,{t:"et",x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,v:30,c:"255,214,90",r:R(1.5,3)})}'
    + 'if(n.indexOf("confettis")>=0)for(var j=0;j<22;j++){var b=R(0,6.28),u=R(2,7);aj(P,{t:"conf",x:x,y:y,vx:Math.cos(b)*u,vy:Math.sin(b)*u-3,v:70,c:["#e0a21f","#1d6a5a","#d9534f","#3b6fb5","#f4a7c0"][j%5],r:R(2,4),p:R(0,6)})}'
    + 'if(n.indexOf("onde")>=0)aj(P,{t:"onde",x:x,y:y,v:40,r:8});if(n.indexOf("flash")>=0)aj(P,{t:"flash",v:8})}'
    + 'function boucle(){requestAnimationFrame(boucle);if(!g)return;T++;g.clearRect(0,0,W,H);ambiance();for(var i=P.length-1;i>=0;i--){var p=P[i];p.v--;if(p.v<=0||P.length>1800&&i<200){P.splice(i,1);continue}'
    + 'if(p.t==="flash"){g.fillStyle="rgba(255,255,255,"+(p.v/16)+")";g.fillRect(0,0,W,H);continue}'
    + 'if(p.t==="onde"){p.r+=5;g.strokeStyle="rgba(255,255,255,"+(p.v/50)+")";g.lineWidth=3;g.beginPath();g.arc(p.x,p.y,p.r,0,6.28);g.stroke();continue}'
    + 'p.x+=p.vx;p.y+=p.vy;if(p.t==="et"||p.t==="conf"){p.vy+=.18;p.vx*=.99}'
    + 'if(p.t==="pluie"){g.strokeStyle=p.c;g.lineWidth=1.2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+p.vx,p.y-p.vy*.9);g.stroke()}'
    + 'else if(p.t==="neige"){g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,6.28);g.fill()}'
    + 'else if(p.t==="luc"){var a=.5+.5*Math.sin(T*.08+p.p);g.fillStyle="rgba("+p.c+","+a*.9+")";g.shadowColor="rgba("+p.c+",1)";g.shadowBlur=10;g.beginPath();g.arc(p.x,p.y,p.r,0,6.28);g.fill();g.shadowBlur=0}'
    + 'else if(p.t==="et"){g.fillStyle="rgba("+p.c+","+p.v/30+")";g.beginPath();g.arc(p.x,p.y,p.r,0,6.28);g.fill()}'
    + 'else if(p.t==="feu"||p.t==="conf"){g.save();g.translate(p.x,p.y);g.rotate(p.p+T*.05);g.fillStyle=p.c;g.fillRect(-p.r,-p.r*.5,p.r*2,p.r);g.restore();if(p.t==="feu")p.vx+=Math.sin(T*.03+p.p)*.02}'
    + 'else if(p.t==="bul"){g.strokeStyle="rgba(255,255,255,.7)";g.lineWidth=1.5;g.beginPath();g.arc(p.x,p.y,p.r,0,6.28);g.stroke()}}'
    + 'if(C.vig>0){var gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.75);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(0,0,0,"+C.vig+")");g.fillStyle=gr;g.fillRect(0,0,W,H)}'
    + 'if(C.grain>0){for(var k=0;k<60;k++){g.fillStyle="rgba(255,255,255,"+C.grain*.25+")";g.fillRect(R(0,W),R(0,H),1.5,1.5)}}}'
    + 'window.__kwrFx={regler:regler,toucher:toucher,etat:function(){return C},particules:function(){return P.length}};'
    + 'function init(){var c=window.__kwrCfg;if(c)regler(c);else creer()}if(document.body)init();else document.addEventListener("DOMContentLoaded",init)'
    + '})();<\/script>'; }
  function blocInjection(o) { o = o || {}; let h = '', b = '';
    if (o.carte && o.carte.length) h += scriptCarte(o.carte);
    for (const m of o.modules || []) b += '<script src="' + m + '"><\/script>';
    b += '<script>window.__kwrCfg=' + JSON.stringify(o.fx || {}) + ';<\/script>' + scriptFx();
    if (o.ops && (o.ops.length || o.vivant)) b += scriptOps(o.ops);
    return { tete: h, pied: b }; }
  function retirerInjections(src) { const re = /<!--KWR:debut-->[\s\S]*?<!--KWR:fin-->/g; return src.replace(re, ''); }
  function injecter(src, o) { src = retirerInjections(src); const { tete, pied } = blocInjection(o); const T = tete ? MARQUE[0] + tete + MARQUE[1] : '', Pd = MARQUE[0] + pied + MARQUE[1];
    let out = src; const hd = /<head[^>]*>/i.exec(out); if (T) out = hd ? out.slice(0, hd.index + hd[0].length) + T + out.slice(hd.index + hd[0].length) : T + out;
    const i = out.toLowerCase().lastIndexOf('</body>'); out = i >= 0 ? out.slice(0, i) + Pd + out.slice(i) : out + Pd; return out; }
  /* un « paquet de retouche » : tout ce qu'il faut pour refaire la même chose sur le jeu d'origine */
  function creerPaquet(jeu, base, code, o) { return { v: 1, jeu, hunks: diffLignes(base, code), modules: o.modules || [], fx: o.fx || {}, ops: o.ops || [], carte: o.carte || [] }; }
  function appliquerPaquet(base, p) { const code = appliquerHunks(retirerInjections(base), p.hunks || []); const vide = !(p.modules && p.modules.length) && !(p.ops && p.ops.length) && !(p.carte && p.carte.length) && !Object.keys(p.fx || {}).length; return vide ? code : injecter(code, p); }
  return { couleurs, remplacerCouleur, nombres, textes, remplacerA, diffLignes, appliquerHunks, appliquerCarte, dansPoly, scriptCarte, scriptOps, scriptFx, injecter, retirerInjections, creerPaquet, appliquerPaquet, MARQUE };
});
