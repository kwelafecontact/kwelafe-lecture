/* KwFX Toits 1.0 (27 décembre 2026) : les vrais toits de La Réunion.
   Né du labo Voirie péi, à la demande de KWélafé (« les toits se ressemblent tous »).
   Chaque toit est relevé, pas inventé : forme et pente sur le relief laser du dessus des toits (LiDAR HD de l'IGN, MNS 50 cm),
   couleur, tôles remplacées d'une autre couleur, rouille, salissures et objets posés dessus sur la photo aérienne (BD ORTHO 20 cm).
   Fabrication des fiches : outils/kwfx-voirie/toits/ (telecharger.py, analyser.py, ecrire.py), Licence Ouverte 2.0 (IGN).
   Ce module ne dessine rien seul : il lit les fiches (lire) et donne la matière d'un toit en GLSL (GLSL, appel kwToit),
   que le jeu met dans son propre shader. Un toit sans fiche garde le dessin du jeu.

   Fiche d'un bâtiment (toits.png, même ordre que bati.png) :
     0 drapeaux : bit 0 relevé ; bits 1-3 forme (0 garder, 1 plat, 2 deux pans, 3 quatre pans, 4 un pan) ; bit 4 sens du pan
     1 hauteur du faîtage au-dessus de l'égout (pas de 5 cm)      2 axe du faîtage (0..255 pour 0..pi, repère du jeu)
     3 correction de la hauteur des murs (décimètres, signé)       4-6 couleur principale   7-9 seconde couleur
     10 part de la seconde couleur   11 rouille   12 salissures   13 matière   14 nombre d'objets, puis 6 octets par objet :
     type (1 chauffe-eau solaire, 2 panneaux photovoltaïques, 3 citerne ou climatiseur), centre (2 octets signés, 25 cm,
     depuis le centre du bâtiment), longueur et largeur (10 cm), orientation (0..255 pour 0..pi). */
(function (G) {
  'use strict';
  var MATIERES = ['inconnue', 'tôle peinte', 'tôle nue', 'tuiles', 'dalle de béton', 'étanchéité claire', 'bac acier'];
  var FORMES = ['garder', 'plat', 'deux pans', 'quatre pans', 'un pan'];
  function lire(dv, BAT, opt) {
    // dv : DataView des octets de toits.png ; BAT : tableau des dalles du jeu, chaque dalle une liste de bâtiments {a,h,rk,re,an,...}
    opt = opt || {}; var p = 0, n0 = 0, chg = 0;
    for (var d = 0; d < BAT.length; d++) {
      var L = BAT[d], n = dv.getUint32(p, true); p += 4;
      if (n !== L.length) throw new Error('toits.png ne suit plus bati.png');
      for (var i = 0; i < n; i++) {
        var b = L[i], f = dv.getUint8(p);
        var t = { forme: (f >> 1) & 7, sens: (f >> 4) & 1 ? -1 : 1, rise: dv.getUint8(p + 1) / 20, an: dv.getUint8(p + 2) / 255 * Math.PI, dh: dv.getInt8(p + 3) / 10,
          c: [dv.getUint8(p + 4), dv.getUint8(p + 5), dv.getUint8(p + 6)], c2: [dv.getUint8(p + 7), dv.getUint8(p + 8), dv.getUint8(p + 9)],
          p2: dv.getUint8(p + 10) / 255, rouille: dv.getUint8(p + 11) / 255, sale: dv.getUint8(p + 12) / 255, mat: dv.getUint8(p + 13), objets: [] };
        var no = dv.getUint8(p + 14); p += 15;
        for (var k = 0; k < no; k++) { t.objets.push({ t: dv.getUint8(p), x: dv.getInt8(p + 1) * .25, z: dv.getInt8(p + 2) * .25, lo: dv.getUint8(p + 3) / 10, la: dv.getUint8(p + 4) / 10, an: dv.getUint8(p + 5) / 255 * Math.PI }); p += 6; }
        if (!(f & 1) || b.cache || b.kit) continue;
        b.toit = t; n0++;
        if (opt.formes !== false && t.forme) {
          var rk = [b.rk, 0, 1, 2, 3][t.forme];
          if (rk !== b.rk || Math.abs(b.re - (rk ? t.rise : 0)) > .2) chg++;
          b.rk = rk; b.re = rk ? t.rise : 0; if (rk) b.an = t.an; b.sensPan = t.sens; b.h = Math.max(2.2, b.h + t.dh);
        }
        b.c = t.c.slice();
      }
    }
    return { releves: n0, formesChangees: chg };
  }
  // matière d'un toit, en couleurs linéaires. m : coordonnées sur le pan en mètres (x le long du faîtage, y dans la pente),
  // sd : graine du bâtiment (0..1), det : 1 près, 0 loin, px : taille d'un point d'écran en mètres sur le toit.
  var GLSL = [
    'float kwTh(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*7.13);}',
    'float kwTn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwTh(i),kwTh(i+vec2(1.,0.)),f.x),mix(kwTh(i+vec2(0.,1.)),kwTh(i+vec2(1.,1.)),f.x),f.y);}',
    'float kwTb(float x,float a,float w){return 1.-smoothstep(a-w,a+w,x);}',
    'vec3 kwToit(vec3 c1,vec3 c2,vec2 m,float mat,float rou,float sale,float p2,float sd,float det,float px){',
    '  float w=max(px*.7,.004);vec3 c=c1;',
    '  if(mat<3.5||mat>5.5){',                                          // tôles et bac acier
    '    float lw=mat>5.5?1.0:.86,ll=mat>5.5?8.:2.9;vec2 id=floor(vec2(m.x/lw,m.y/ll+.37*floor(m.x/lw)));',
    '    float h=kwTh(id+sd*31.),h2=kwTh(id*1.7+sd*7.);',
    '    if(h<p2)c=c2;',                                                 // tôles remplacées, d'une autre couleur
    '    c*=.93+.12*h2;',                                                // chaque tôle a son âge
    '    float o=mat>5.5?smoothstep(.0,.08,abs(fract(m.x/.333)-.5)-.08):.5+.5*sin(m.x*82.7);',
    '    float pr=1.-smoothstep(.007,.024,px),pr2=1.-smoothstep(.03,.09,px);',
    '    c*=mix(mat>5.5?.90:.93,mat>5.5?.80+.2*o:.76+.34*o,mat>5.5?pr2:pr);',                     // ondulations (7,6 cm) ou nervures du bac acier
    '    float rec=1.-smoothstep(.0,w*1.5+.01,abs(fract(m.y/ll+.37*floor(m.x/lw))-.002)*ll);c*=1.-.30*rec*det;',   // recouvrement des tôles
    '    float vis=step(.5,fract(m.x/(lw/4.)))*(1.-smoothstep(.0,.025,abs(fract(m.y/.95)-.5)*.95-.0))*(1.-smoothstep(.0,.02,abs(fract(m.x/(lw/4.)*2.)-.5)*lw/8.));c=mix(c,vec3(.55),vis*pr2*.35);',
    '    if(mat>1.5&&mat<2.5)c*=.92+.16*kwTn(m*vec2(.4,2.1)+sd*9.);',    // tôle nue : moirure du zinc
    '    float r=kwTn(m*vec2(1.3,.35)+sd*17.)*.55+kwTn(m*vec2(4.,1.2)+sd*5.)*.30+h*.25;',   // rouille : coulures dans la pente, plus forte sur les vieilles tôles
    '    float tr=1.-rou*1.9;float ro=smoothstep(tr,tr+.18,r);',
    '    vec3 rc=vec3(.20,.065,.022)*(.75+.5*kwTn(m*3.1));c=mix(c,rc,ro*.9);',
    '  }else if(mat<4.5){',                                              // tuiles
    '    vec2 q=m/vec2(.21,.33);q.x+=.5*floor(q.y);float rg=fract(q.y),tu=abs(fract(q.x)-.5);',
    '    c*=mix(.86,(.70+.36*smoothstep(.0,.85,rg))*(1.-.30*smoothstep(.38,.5,tu)),1.-smoothstep(.025,.08,px));c*=.86+.22*kwTh(floor(q)+sd*3.);',
    '    if(kwTh(floor(q)*1.3+sd)<p2)c=mix(c,c2,.85);',
    '  }else{',                                                          // dalles et étanchéités des toits-terrasses
    '    vec2 q=m/vec2(3.,3.);float jo=max(1.-smoothstep(.0,w+.02,abs(fract(q.x)-.5)*3.-1.45),1.-smoothstep(.0,w+.02,abs(fract(q.y)-.5)*3.-1.45));',
    '    c*=1.-.20*jo*det;c*=.94+.10*kwTn(m*.7+sd*13.);',
    '    if(kwTh(floor(m/vec2(4.,2.5))+sd*3.)<p2)c=mix(c,c2,.9);',                    // reprise d'étanchéité d'une autre couleur
    '  }',
    '  float s=kwTn(m*vec2(.35,.22)+sd*41.)*.6+kwTn(m*1.7+sd*2.)*.4;float ts=1.-sale*1.6;',
    '  c=mix(c,c*vec3(.42,.44,.40),smoothstep(ts,ts+.2,s)*.85);',       // salissures et lichens noirs
    '  return c;}'
  ].join('\n');
  var SAVOIR = {
    sujet: 'toits : la forme et la matière de chaque toit relevées sur le laser et la photo aérienne', version: '1.0', date: '2026-12-27', moduleNom: 'kwelafe-fx-toits.js',
    resume: 'Chaque toit a sa vraie forme (plat, un, deux ou quatre pans, pente et faîtage lus sur le MNS du LiDAR HD à 50 cm) et sa vraie matière (couleur, tôles remplacées d\'une autre couleur, rouille, salissures, chauffe-eau solaires et panneaux lus sur la BD ORTHO à 20 cm). Le jeu dessine ondulations, recouvrements, vis, coulées de rouille et lichens d\'après ces fiches.',
    quand: ['une ville ou un quartier vu d\'en haut', 'des toits qui se ressemblent tous', 'remplacer des toits plats inventés'],
    regles: [
      'Un toit se relève sur le laser et la photo, jamais au hasard ; sans fiche, le jeu garde son dessin.',
      'La photo aérienne n\'est pas une vraie orthophoto : un toit y est penché de 1 à 4 m selon sa hauteur. Recaler le contour sur les arêtes du toit (décalage du quartier proportionnel à la hauteur) avant de lire une couleur ou un objet.',
      'La couleur se prend sur le plus grand groupe de couleurs du toit, les deux pans d\'une même tôle réunis ; le feuillage qui couvre le toit est écarté.',
      'Une seconde couleur n\'est gardée que si elle couvre au moins 12 % du toit : ce sont des tôles remplacées, dessinées tôle par tôle.',
      'Une forme n\'est retenue que si elle explique nettement mieux le relief qu\'un toit plat (écart robuste plus faible d\'au moins 5 cm, pente de plus de 4°, faîtage de plus de 28 cm).',
      'Les chauffe-eau et panneaux sont des taches sombres et rectangulaires de 0,9 à 60 m² : quelques ombres passent pour des panneaux, le dire.',
      'Matière probable (niveau C) : déduite de la couleur, de la forme et, quand il existe, du matériau de toiture de la BD TOPO.'
    ]
  };
  var api = { version: '1.0', MATIERES: MATIERES, FORMES: FORMES, lire: lire, GLSL: GLSL, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  if (G.KwFX_SAVOIRS) { try { G.KwFX_SAVOIRS.ajouter(SAVOIR, api); } catch (e) {} }
  G.KwFX_TOITS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
