/*!
 * KwFX Paysages v1.1 « Paysages péi » : à quoi ressemble vraiment La Réunion, zone par zone, et les matières three.js qui vont avec.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Né de Papang News (22 décembre 2026), à la demande de KWélafé : se guider sur les panoramas de l'île pour la représenter dans tous les projets.
 * Les paysages ont été REGARDÉS sur les panoramas de randopitons.re (site de Jean Paul Goursaud). Ses images ne sont pas libres de droits :
 * aucune n'est copiée, ni ici, ni en texture, ni en référence embarquée. Ce fichier ne contient que des constats écrits (roche, couleur,
 * végétation, eau, air) et des couleurs choisies à l'œil : ce sont des repères, pas des mesures.
 *
 *   const P = KwFX_PAYSAGES;
 *   P.zones                      // les dix paysages : ce qu'on voit, palette, fautes à éviter
 *   P.vues                       // les points de vue de contrôle : d'où l'on regarde, ce qui doit être à gauche, au centre, à droite
 *   P.zone({ lat, lon, alt, pente })   // quel paysage à cet endroit
 *   // jeu three.js en WebGLRenderer (matériau du relief qui fournit kwGroundPosition, kwGN et kwNoise, comme Papang) :
 *   const T1 = P.terrain(THREE, materiau, { xz, metre: .001, exageration: 1.35, petit });
 *   P.gorge(THREE, materiauDeGorge, { ... });  P.riviere(THREE, materiauEau, { petit });
 *   const C = P.voile(THREE, { chemin: [[x,y,z]...], large, haut, brins, petit, sol });   // C.eau, C.roche (deux maillages), C.maj(t, nuit)
 *   // carte de l'île entière (labos, atlas, simulations), en kilomètres, sans autre matériau :
 *   const K = P.carte(THREE, { relief: { H, l, h, m }, km: [WK, HK], fond, rivieres, uv: (lat, lon) => [u, v], petit });   // K.mat, K.large, K.ciel
 *   K.regler({ heure: 8.5, soleil: 1, gris: 0 });  K.regler({ t });  P.eauCarte(THREE, K);  P.chute({ sol, x, z, rivieres })
 *
 * Aucun moteur modifié, rien n'agit au chargement. Coût non mesuré sur iPhone et iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.1';
  var PREUVE = 'repère (observé à l\'œil sur des panoramas, à confirmer sur place)';

  /* ============================================================ le savoir : dix paysages */
  var ZONES = [
    { id: 'rempart-humide', nom: 'Remparts au vent (Salazie, Bélouve, Takamaka, Rivière du Mât)', voir: 'Parois presque entièrement vertes, plissées de ravines verticales serrées. La roche sombre ne perce que sur les arêtes et dans les cassures. Brume accrochée à mi-hauteur.', palette: { roche: '#4a4c4b', vert: '#2f5a2a', vertClair: '#5f8a3a' }, eviter: 'Une falaise nue et beige, à bandes horizontales : c\'est un canyon d\'Amérique, pas Salazie.' },
    { id: 'rempart-sec', nom: 'Remparts de Mafate et de Cilaos', voir: 'Roche gris-brun mise à nu en larges pans, vert olive sur les vires et dans les couloirs. Crêtes en lame, pitons isolés. Au loin, les parois deviennent bleues.', palette: { roche: '#6b655c', vert: '#56683a', lointain: '#5d7fa6' }, eviter: 'Un orange uniforme. La teinte chaude reste discrète et locale.' },
    { id: 'ilet', nom: 'Îlets et fonds de cirque', voir: 'Petits plateaux vert clair, cases dispersées, bordés de ravines profondes et boisées.', palette: { herbe: '#7c9a45', bois: '#3c5e2c' }, eviter: 'Un fond de cirque plat et vide.' },
    { id: 'foret-hauts', nom: 'Forêts des Hauts (Bébour, Bélouve, Plaine des Lianes)', voir: 'Tapis de cimes serrées, vert profond et irrégulier, sans sol visible. Plis doux, entaille sombre des gorges (Trou de Fer).', palette: { cime: '#39602f', creux: '#1f3a1f', lumiere: '#6f9440' }, eviter: 'Une pente de terre brune avec quelques buissons.' },
    { id: 'hautes-plaines', nom: 'Hautes plaines et sommets (Plaine des Cafres, Maïdo, Bénares)', voir: 'Pâturages vert tendre en bas, puis fourrés bas olive et gris-vert où la roche affleure.', palette: { pre: '#87a04a', fourre: '#6d6f46' }, eviter: 'La même forêt haute jusqu\'aux sommets.' },
    { id: 'plaine-des-sables', nom: 'Plaine des Sables', voir: 'Grande étendue lisse de gravier volcanique brun-gris sombre, lavée de larges nappes rouille. Cônes doux et réguliers. Rempart gris à l\'arrière. Presque pas de plantes.', palette: { lapilli: '#4b423e', rouille: '#8a4a34' }, eviter: 'Des taches orange vif en camouflage, des buissons vert pomme.' },
    { id: 'enclos', nom: 'Enclos Fouqué et Piton de la Fournaise', voir: 'Cône gris-brun aux flancs réguliers, rayé de langues de lave plus noires. Sol de laves grises craquelées. Rempart sombre et droit tout autour.', palette: { ancienne: '#7a7268', recente: '#2f2c2c' }, eviter: 'Un volcan beige et lisse, ou vert.' },
    { id: 'grand-brule', nom: 'Grand Brûlé et coulées du littoral', voir: 'Champs de lave noir-brun et rugueux qui descendent jusqu\'à la mer. Une fine reprise verte sur les coulées plus vieilles. Nuages posés sur les Grandes Pentes.', palette: { lave: '#3a302b', reprise: '#6f8040' }, eviter: 'De la lave rouge partout : une coulée refroidie est noire.' },
    { id: 'riviere', nom: 'Rivières et ravines', voir: 'Lit large de galets et de blocs gris, bien plus large que l\'eau. Filets clairs entre les pierres, bassins vert profond, parois sombres et moussues.', palette: { galet: '#8d8f8d', bloc: '#565a5b', eau: '#4f8478', bassin: '#1d5a50' }, eviter: 'Un ruban bleu vif entre deux berges lisses.' },
    { id: 'cascade', nom: 'Cascades', voir: 'Plusieurs filets blancs qui se séparent et se rejoignent, en paliers sur le basalte. Roche noire et luisante autour, mousse et fougères sur les bords, bassin vert et embruns au pied.', palette: { ecume: '#f2f6f5', mouille: '#26292a', mousse: '#466b2c' }, eviter: 'Une bande blanche unique, à bords droits et coupée net en bas.' }
  ];

  /* ============================================================ les points de vue de contrôle (noms de lieux : faits géographiques) */
  var VUES = [
    { id: 'maido', nom: 'Belvédère du Maïdo', lat: -21.0712, lon: 55.3868, vers: [-21.080, 55.456], gauche: 'Morne de Fourche et Gros Morne', centre: 'cirque de Mafate et Grand Bénare', droite: 'Brûlé de Saint-Paul' },
    { id: 'cap-noir', nom: 'Kiosque de Cap Noir', lat: -20.9905, lon: 55.3850, vers: [-21.060, 55.450], gauche: 'Cimendef', centre: 'Gros Morne, Piton des Neiges et Piton Cabris', droite: 'Îlet Alcide' },
    { id: 'bellecombe', nom: 'Pas de Bellecombe', lat: -21.2185, lon: 55.6872, vers: [-21.244, 55.7085], gauche: 'Nez Coupé de Sainte-Rose et Formica Leo', centre: 'Piton de la Fournaise', droite: 'Nez Coupé du Tremblet' },
    { id: 'pas-des-sables', nom: 'Pas des Sables', lat: -21.2170, lon: 55.6540, vers: [-21.233, 55.672], gauche: 'Piton Haüy et Demi-Piton', centre: 'Piton Chisny et Piton de la Fournaise', droite: 'Plaine des Sables' },
    { id: 'cap-anglais', nom: 'Cap Anglais', lat: -21.0700, lon: 55.5330, vers: [-21.048, 55.502], gauche: 'vers Grand Sable', centre: 'Hell-Bourg et Piton d\'Anchaing', droite: 'Mare à Poule d\'Eau' },
    { id: 'piton-des-neiges', nom: 'Sommet du Piton des Neiges', lat: -21.0989, lon: 55.4778, vers: [-21.135, 55.470], gauche: 'coteau Kerveguen et Piton de la Fournaise', centre: 'cirque de Cilaos', droite: 'arête des Salazes et Grand Bénare' },
    { id: 'rn2-2007', nom: 'Route nationale 2, coulées de 2007', lat: -21.2830, lon: 55.7950, vers: [-21.256, 55.760], gauche: 'Grandes Pentes', centre: 'coulées de 2007', droite: 'océan' }
  ];

  var LIEUX = { fournaise: [-21.2440, 55.7085], sables: [-21.2290, 55.6620], grandBrule: [-21.2460, 55.7800] };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  /* distance en km entre deux points (petites distances) */
  function km(a, b) { var dy = (a[0] - b[0]) * 110.7, dx = (a[1] - b[1]) * 111.32 * Math.cos(a[0] * Math.PI / 180); return Math.hypot(dx, dy); }
  /* 0 = versant sous le vent (ouest, sec), 1 = versant au vent (est, arrosé) */
  function humidite(lat, lon) { return ss(55.38, 55.53, lon + (lat + 21.1) * .22); }

  function zone(o) {
    var p = [o.lat, o.lon], alt = o.alt || 0, pente = o.pente || 0, h = humidite(o.lat, o.lon);
    if (o.eau === 'cascade' || o.eau === 'riviere') return trouver(o.eau);
    var dF = km(p, LIEUX.fournaise), dS = km(p, LIEUX.sables);
    if (alt >= 1700 && dS < 3.2 && dS < dF) return trouver('plaine-des-sables');
    if (alt >= 1700 && dF < 4.6) return trouver('enclos');
    if (alt < 1700 && km(p, LIEUX.grandBrule) < 5.6 && o.lon > 55.735) return trouver('grand-brule');
    if (pente > 38) return trouver(h > .5 ? 'rempart-humide' : 'rempart-sec');
    if (alt >= 1900) return trouver('hautes-plaines');
    if (alt >= 1450 && h < .5) return trouver('hautes-plaines');
    if (alt >= 1100 && h > .55) return trouver('foret-hauts');
    return trouver('ilet');
  }
  function trouver(id) { for (var i = 0; i < ZONES.length; i++) if (ZONES[i].id === id) return ZONES[i]; return null; }

  /* ============================================================ GLSL commun */
  var BRUIT = 'float pyH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n'
    + 'float pyN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pyH(i),pyH(i+vec2(1,0)),f.x),mix(pyH(i+vec2(0,1)),pyH(i+vec2(1,1)),f.x),f.y);}\n';
  /* galets ronds de tailles inégales : x = bombé de la pierre (0 entre les pierres), y = teinte de la pierre */
  var GALETS = 'vec2 pyGalet(vec2 p){vec2 i=floor(p),f=fract(p);float m=0.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float k=pyH(i+g+5.1);vec2 r=g+vec2(pyH(i+g),pyH(i+g+17.3))*.9+.05-f;r.x*=.75+.5*pyH(i+g+29.7);float ry=.24+.36*k*k;float d=1.-dot(r,r)/(ry*ry);if(d>m){m=d;id=pyH(i+g+41.9);}}return vec2(m,id);}\n';

  /* ============================================================ le relief */
  function terrain(T, mat, o) {
    o = o || {};
    var petit = !!o.petit, xz = o.xz, M = (o.metre || .001) * (o.exageration || 1);
    var f = xz(LIEUX.fournaise[0], LIEUX.fournaise[1]), s = xz(LIEUX.sables[0], LIEUX.sables[1]), g = xz(LIEUX.grandBrule[0], LIEUX.grandBrule[1]);
    var a = xz(-21.1, 55.38), b = xz(-21.1, 55.53);
    var U = {
      pyAmt: { value: o.montant == null ? 1 : o.montant }, pyNuit: { value: 0 }, pyVolc: { value: new T.Vector4(f[0], f[1], s[0], s[1]) }, pyBrule: { value: new T.Vector2(g[0], g[1]) },
      pyVent: { value: new T.Vector2(a[0], b[0]) }, pyM: { value: M }, pyAir: { value: o.air == null ? 1 : o.air }
    };
    var ENTETE = '#define KW_PAYSAGES\nuniform float pyAmt,pyM,pyAir;uniform vec4 pyVolc;uniform vec2 pyBrule,pyVent;uniform float pyNuit;float pyRel=0.,pyRelP=0.;\n' + BRUIT + 'float pyD(vec2 a,vec2 b,float k){if(k<.02)return pyN(a);if(k>.98)return pyN(b);return mix(pyN(a),pyN(b),k);}\n';
    var SOL = [
      '{',
      ' vec3 gp=kwGroundPosition,gn=normalize(kwGN);float al=gp.y/pyM,sec=smoothstep(3.,16.,al)*pyAmt;',
      ' if(sec>.001){',
      ' float dm=distance(cameraPosition,gp),pente=1.-abs(gn.y);vec3 base=diffuseColor.rgb;',
      ' float hum=smoothstep(pyVent.x,pyVent.y,gp.x-gp.z*.22);',
      ' float lave=texture2D(kwLava,vec2(gp.x/kwLavaSize.x+.5,gp.z/kwLavaSize.y+.5)).r;',
      ' float vertSat=smoothstep(-.01,.06,base.g-max(base.r,base.b));',
      // plis verticaux : la même ravine lue sur les deux faces, mélangée selon l'orientation de la paroi
      ' float bx=smoothstep(.35,.65,abs(gn.x)/(abs(gn.x)+abs(gn.z)+1e-4));float ond=pyN(gp.xz*.8)*1.6;',
      ' vec3 gq=gp;{float w1=pyN(gp.xz*1.7+gp.y*1.3),w2=pyN(vec2((gp.x+gp.z)*5.3+gp.y*3.1,gp.y*4.7-(gp.x-gp.z)*2.9));gq.xz+=vec2(.23,-.19)*gp.y+(w1-.5)*.17+(w2-.5)*.05;gq.y+=(gp.x*.31-gp.z*.27)+(w1-.5)*.30+(w2-.5)*.10;}',
      ' float n1=pyD(vec2(gp.x*3.4+ond,gp.y*.7),vec2(gp.z*3.4+ond,gp.y*.7+7.),bx);',
      ' float n2=pyD(vec2(gq.x*12.+n1*2.5,gq.y*2.2),vec2(gq.z*12.+n1*2.5,gq.y*2.2+3.),bx);',
      ' float vf=1.-smoothstep(3.,14.,dm);',
      ' float n3=vf<.01?.5:mix(.5,pyD(vec2(gq.x*41.+gq.y*5.,gq.y*9.-gq.x*7.),vec2(gq.z*41.-gq.y*5.,gq.y*9.+gq.z*7.),bx),vf);',
      (petit ? ' float n4=.5,n5=.5;' : ' float vp=1.-smoothstep(.6,3.5,dm),vq=1.-smoothstep(.15,1.2,dm);vec2 fa=mix(gp.xy,gp.zy,step(.5,bx));float n4=vp<.01?.5:mix(.5,pyN(fa*vec2(210.,120.)),vp),n5=vq<.01?.5:mix(.5,pyN(fa*vec2(560.,430.))*.6+pyN(fa*vec2(1500.,1250.))*.4,vq);'),
      ' float creux=n1*.40+n2*.29+n3*.17+n4*.09+n5*.05;',
      ' vec2 dv=gp.xz-pyVolc.xy,ds=gp.xz-pyVolc.zw;float rv=length(dv),rs=length(ds);',
      ' float sommet=smoothstep(1550.,1900.,al);',
      ' float zS=(1.-smoothstep(2.4,3.5,rs+n1*.5))*sommet*smoothstep(-.5,.5,rv-rs+.6);',
      ' float zE=(1.-smoothstep(4.2,5.3,rv+n1*.5))*sommet*(1.-zS);',
      ' vec2 db=gp.xz-pyBrule;float zB=(1.-smoothstep(4.7,5.8,abs(db.y)+(n1-.5)*.8))*smoothstep(-5.5,-4.2,db.x)*(1.-smoothstep(1300.,1750.,al));',
      ' float volc=clamp(zS+zE,0.,1.);',
      // --- pentes douces : forêt des Hauts, fourrés d'altitude, îlets
      ' float grain=pyD(gp.xz*46.,gp.xz*170.,1.-smoothstep(.8,2.6,dm)),cime=pyN(gp.xz*24.+n1*3.),gros=pyN(gp.xz*2.1+vec2(3.,8.));',
      ' float foret=smoothstep(.25,.7,hum)*smoothstep(420.,820.,al)*(1.-smoothstep(1750.,2050.,al))*smoothstep(.22,.42,gros+smoothstep(700.,1500.,al)*.45);',
      ' foret=max(foret,smoothstep(900.,1250.,al)*(1.-smoothstep(1750.,2000.,al))*smoothstep(.35,.6,gros)*.85)*(1.-volc)*(1.-zB);',
      ' vec3 cCime=mix(vec3(.014,.042,.015),vec3(.080,.158,.044),smoothstep(.12,.88,cime*.35+grain*.35+n5*.30));',
      ' cCime=mix(cCime,cCime*vec3(1.35,1.12,.8),smoothstep(.55,.8,gros)*.6);',
      ' float fourre=smoothstep(1650.,2000.,al)*(1.-volc);',
      ' vec3 cFour=mix(vec3(.080,.090,.040),vec3(.175,.170,.085),grain*.6+n2*.4);cFour=mix(cFour,vec3(.150,.140,.125),smoothstep(.6,.8,cime)*.55);',
      ' vec3 c=mix(base,cCime,foret*.92);c=mix(c,cFour,fourre*.85);',
      // brun nu des pentes moyennes humides : il devient herbe et fougères
      ' float brun=(1.-vertSat)*smoothstep(.15,.6,hum)*smoothstep(60.,220.,al)*(1.-fourre)*(1.-volc)*(1.-zB);',
      ' c=mix(c,mix(vec3(.055,.095,.025),vec3(.150,.200,.055),grain*.5+gros*.5),brun*(1.-foret)*.72);',
      // pentes moyennes au vent : herbe et fougères par-dessus la vieille matière en écailles
      ' {float moyen=smoothstep(.035,.10,pente)*(1.-smoothstep(.16,.30,pente))*smoothstep(.10,.45,hum)*smoothstep(40.,160.,al)*(1.-fourre)*(1.-volc)*(1.-zB);c=mix(c,mix(vec3(.040,.085,.022),vec3(.125,.190,.052),grain*.55+gros*.45),moyen*(1.-foret)*.78);}',
      // --- plaine des Sables : gravier brun-gris, larges nappes rouille, transitions douces
      ' if(zS>.002){float nap=pyN(gp.xz*.85+vec2(1.,4.))*.55+pyN(gp.xz*2.6+n1)*.3+pyN(gp.xz*7.)*.15;',
      ' vec3 cSab=mix(vec3(.052,.050,.052),vec3(.128,.066,.052),smoothstep(.46,.78,nap));',
      ' cSab*=.80+.40*mix(.5,texture2D(kwSolTex,gp.xz/(pyM/1.35)/6.).a,1.-smoothstep(.15,1.2,dm))+.12*(grain-.5);',
      ' c=mix(c,cSab,zS*.97);}',
      // --- Enclos : laves grises, langues noires qui rayonnent depuis le cône
      ' if(zE>.002){float ang=atan(dv.y,dv.x);float lang=pyN(vec2(ang*5.5+pyN(gp.xz*1.4)*1.1,rv*.55))*.6+pyN(vec2(ang*15.+pyN(gp.xz*3.)*1.6,rv*1.2+4.))*.4;',
      ' vec3 cEnc=mix(vec3(.108,.108,.110),vec3(.026,.026,.029),smoothstep(.44,.62,lang));cEnc*=.82+.36*mix(.5,pyN(gp.xz*60.)*.6+pyN(gp.xz*210.)*.4,1.-smoothstep(1.,6.,dm));',
      ' cEnc=mix(cEnc,cEnc*vec3(1.28,1.0,.88),smoothstep(.5,.75,gros)*(1.-smoothstep(1.2,2.2,rv))*.6);',
      ' c=mix(c,cEnc,zE*.97);}',
      // --- Grand Brûlé : lave sombre et rugueuse, reprise verte sur les coulées anciennes
      ' if(zB>.002){float cou=pyN(vec2(gp.z*2.3+pyN(gp.xz*.9)*1.4,gp.x*.35))*.65+pyN(vec2(gp.z*7.,gp.x*.8))*.35;',
      ' vec3 cBru=mix(vec3(.022,.021,.022),vec3(.066,.060,.056),grain*.6+n5*.4);vec3 cRep=mix(vec3(.040,.075,.020),vec3(.130,.165,.050),grain);',
      ' c=mix(c,mix(cBru,cRep,smoothstep(.44,.60,cou)*(.75+.25*cime)),zB*.93);}',
      // --- parois : basalte gris tapissé de vert
      ' float mur=smoothstep(.13,.30,pente),tapis=0.;if(mur>.002){',
      ' float assise=pyN(vec2(gq.y*13.,(gq.x+gq.z)*.9+n1*2.))*.65+pyN(vec2(gq.y*31.+3.,(gq.x-gq.z)*2.1))*.35;',
      ' vec3 roc=mix(vec3(.040,.045,.049),vec3(.170,.182,.190),n2*.34+n3*.30+n4*.20+n5*.16);',
      ' roc*=mix(1.,.72+.46*assise,.5)*(.80+.40*n5);roc=mix(roc,roc*vec3(1.12,1.02,.90),(1.-hum)*(.20+.5*n1));',
      ' roc*=1.-.42*smoothstep(.58,.80,n2*.5+n3*.5)*hum;',                    // coulures sombres et mouillées au vent
      ' float seuil=mix(.545,.330,hum)+smoothstep(.40,.78,pente)*.17+smoothstep(1750.,2500.,al)*.16+volc*.30+zB*.10;',
      ' tapis=smoothstep(seuil-.05,seuil+.09,creux+(n4-.5)*.16+(n5-.5)*.14);',
      ' vec3 vH=mix(vec3(.016,.046,.016),vec3(.072,.148,.044),n3*.30+n4*.40+n5*.30),vS=mix(vec3(.040,.060,.026),vec3(.135,.160,.070),n3*.35+n4*.35+n5*.30);',
      ' vec3 paroi=mix(roc,mix(vS,vH,hum),tapis);',
      ' {float cs=kwCloud.y*kwCloud.z;if(cs>.01){vec2 cq=gp.xz*.16+vec2(kwCloud.x*.0045,kwCloud.x*.0021);float cn=pyN(cq)*.65+pyN(cq*2.1+vec2(7.,3.))*.35;paroi*=1.-.30*smoothstep(.46,.66,cn+(cs-.5)*.3)*cs;}}',
      ' c=mix(c,paroi,mur*(1.-zS*.55*step(rs,2.2)));}',
      ' if(lave>.01)c=mix(c,mix(vec3(.020,.020,.022),vec3(.075,.070,.068),pyN(gp.xz*31.)*.4+grain*.35+n5*.25),lave*.96);',
      ' c*=mix(vec3(1.),vec3(2.1,2.5,3.1),pyNuit);',
      ' diffuseColor.rgb=mix(base,c,sec);',
      ' pyRel=(1.-tapis*.45)*creux+tapis*.25*cime;pyRelP=mur*sec;',
      ' }}'
    ].join('\n');
    var BOSSE = '#include <normal_fragment_maps>\n{float fd=1.-smoothstep(2.,9.,distance(cameraPosition,kwGroundPosition));if(pyRelP*fd>.01){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);vec2 dh=clamp(vec2(dFdx(pyRel),dFdy(pyRel)),-.35,.35);normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*R1+dh.y*R2)*.030*pyRelP*fd);}}';
    var avant = mat.onBeforeCompile, manque = [];
    mat.onBeforeCompile = function (sh, rr) {
      if (avant) avant.call(mat, sh, rr);
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = ENTETE + sh.fragmentShader;
      function mettre(motif, par, nom) { if (sh.fragmentShader.indexOf(motif) < 0) { manque.push(nom); return; } sh.fragmentShader = sh.fragmentShader.replace(motif, function () { return par; }); }
      mettre('#include <alphatest_fragment>', SOL + '\n#include <alphatest_fragment>', 'sol');
      mettre('#include <normal_fragment_maps>', BOSSE, 'relief fin');
      // air bleu : les crêtes lointaines passent en silhouettes bleues avant de se fondre dans l'horizon
      mettre('float kwFf=', '{float py=(1.-exp(-max(0.,vFogDepth-.8)*.085))*pyAir;vec3 bleu=fogColor*vec3(.50,.68,.90);gl_FragColor.rgb=mix(gl_FragColor.rgb,bleu,py*.72);}float kwFf=', 'air');
    };
    var cle = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = function () { return cle + '|kwPays4' + (petit ? 'p' : ''); };
    mat.needsUpdate = true;
    return { uniforms: U, manque: manque, regler: function (r) { r = r || {}; if (r.montant != null) U.pyAmt.value = r.montant; if (r.air != null) U.pyAir.value = r.air; if (r.nuit != null) U.pyNuit.value = r.nuit; return this; } };
  }

  /* ============================================================ la gorge : lit de galets gris, blocs sombres, mousse, bord fondu dans le sol */
  function gorge(T, mat, o) {
    o = o || {};
    var petit = !!o.petit, avant = mat.onBeforeCompile;
    mat.map = null; mat.vertexColors = true; mat.flatShading = false; mat.transparent = true; mat.depthWrite = true;
    mat.onBeforeCompile = function (sh, rr) {
      if (avant) avant.call(mat, sh, rr);
      sh.vertexShader = 'varying vec3 pyP;varying vec2 pyUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npyP=position;pyUv=uv;');
      sh.fragmentShader = 'varying vec3 pyP;varying vec2 pyUv;float pyRel=0.;\n' + BRUIT + GALETS + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', [
        '#include <color_fragment>',
        '{float ombre=clamp(vColor.g*1.15,.25,1.1);float c=abs(pyUv.x-.5)*2.,dm=distance(cameraPosition,pyP);',   // c : 0 au fond, .1 pied de paroi, .7 lèvre, 1 bord du tablier
        ' float hum=.55;vec2 q=pyP.xz;float n=pyN(q*60.),m=pyN(q*17.),fin=1.-smoothstep(.25,1.4,dm);',
        ' float gros=smoothstep(.42,.62,pyN(q*34.+7.));vec2 g1=pyGalet(q*mix(230.,115.,step(.5,gros)));float joint=smoothstep(.0,.18,g1.x)*(1.-smoothstep(.9,2.6,dm)*.6);',
        (petit ? ' vec2 g2=vec2(.3,.5);' : ' vec2 g2=pyGalet(q*560.);'),
        ' vec3 pierre=mix(vec3(.080,.088,.094),vec3(.262,.280,.288),g1.y*.8+n*.2)*(.62+.50*sqrt(max(g1.x,0.)));pierre=mix(pierre,pierre*vec3(1.14,1.,.88),step(.88,g1.y));',
        ' vec3 gravier=mix(vec3(.070,.078,.084),vec3(.176,.188,.194),n*.5+g2.y*.5*step(.01,g2.x))*(.7+.5*sqrt(max(g2.x,0.)));pierre=mix(gravier,pierre,joint);',
        ' vec3 blocs=mix(vec3(.032,.037,.040),vec3(.128,.140,.146),m*.5+pyN(vec2(pyUv.y*9.,pyP.y*160.))*.5);',
        ' float mousse=smoothstep(.45,.72,m*.6+n*.4)*smoothstep(.18,.55,c)*.85;',
        ' vec3 vert=mix(vec3(.030,.065,.018),vec3(.110,.170,.045),n);',
        ' float pente=smoothstep(.10,.30,c)*(1.-smoothstep(.62,.78,c));',
        ' vec3 col=mix(pierre,blocs,pente*.72);col=mix(col,vert,mousse*(1.-.4*pente));',
        ' float bord=smoothstep(.70,1.,c);col=mix(col,mix(pierre,vert,smoothstep(.35,.62,m)),bord);',
        ' diffuseColor.rgb=col*mix(ombre,1.,.35);',
        ' diffuseColor.a*=1.-smoothstep(.90,.995,c+(n-.5)*.09);',
        ' pyRel=joint*sqrt(max(g1.x,0.))*.8+g2.x*fin*.25;}'
      ].join('\n'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);vec2 dh=clamp(vec2(dFdx(pyRel),dFdy(pyRel)),-.4,.4);float fd=1.-smoothstep(.2,1.6,distance(cameraPosition,pyP));normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*R1+dh.y*R2)*.0035*fd);}');
    };
    mat.customProgramCacheKey = function () { return 'kwPaysGorge3' + (petit ? 'p' : ''); };
    mat.needsUpdate = true;
    return mat;
  }

  /* ============================================================ l'eau des rivières : claire sur les galets, vert profond dans les creux, blanche dans les rapides */
  var FRAG_RIV = 'uniform float uTime;uniform float uNuit;varying vec2 vUv;varying float vVit;varying float vEcume;\n#include <fog_pars_fragment>\n' + BRUIT + GALETS
    + 'float coule(vec2 uv,float vit,float ph){float s=uv.y-ph*vit*1.1;return pyN(vec2(uv.x*8.,s*40.))*.42+pyN(vec2(uv.x*19.+4.,s*110.))*.33+pyN(vec2(uv.x*44.+9.,s*260.))*.25;}\n'
    + 'void main(){float u=vUv.x*2.-1.,bord=abs(u);float t=uTime*.55,p0=fract(t),p1=fract(t+.5),w=abs(2.*p0-1.);\n'
    + ' float n=mix(coule(vUv,vVit,p1),coule(vUv,vVit,p0),w);\n'
    + ' float creux=pyN(vec2(vUv.y*7.,3.))*.7+pyN(vec2(vUv.y*19.,9.))*.3;float prof=clamp((1.-bord*bord)*(.35+1.1*creux)*(1.-vEcume*.8),0.,1.);\n'
    + ' vec2 g=pyGalet(vec2(vUv.x*5.,vUv.y*120.)+(n-.5)*.35);vec3 fond=mix(vec3(.27,.31,.30),mix(vec3(.26,.30,.30),vec3(.58,.61,.58),g.y)*(.72+.35*sqrt(max(g.x,0.))),smoothstep(0.,.15,g.x));\n'
    + ' vec3 eau=mix(vec3(.38,.52,.46),vec3(.075,.255,.225),smoothstep(.12,.72,prof));vec3 col=mix(fond*vec3(.78,.95,.90),eau,smoothstep(.05,.55,prof)*.88+.10);\n'
    + ' col+=vec3(.30,.38,.40)*smoothstep(.60,.90,n)*(.18+.20*vVit);\n'
    // blanc : dans les rapides, derrière les pierres ; un mince liseré sur la rive, jamais une bande continue
    + ' float rap=smoothstep(.58-.16*vEcume,.82-.14*vEcume,n)*(.14+.80*vEcume);float rive=smoothstep(.80,.97,bord+(n-.5)*.4)*smoothstep(.45,.75,pyN(vec2(vUv.y*46.,u*2.)))*.55;\n'
    + ' col=mix(col,vec3(.93,.96,.95),clamp(rap+rive,0.,1.));\n'
    + ' col*=1.-.6*uNuit;float a=(1.-smoothstep(.80,1.,bord+(pyN(vec2(vUv.y*30.,u*3.))-.5)*.25))*mix(.80,.97,smoothstep(.05,.5,prof+rap));gl_FragColor=vec4(col,a);\n#include <fog_fragment>\n}';
  function riviere(T, mat) { mat.fragmentShader = FRAG_RIV; mat.needsUpdate = true; return mat; }

  /* ============================================================ la cascade : voile en plusieurs filets et roche mouillée derrière */
  function adoucir(P, n) { for (var k = 0; k < n; k++) { var b = [P[0]]; for (var i = 0; i < P.length - 1; i++) { var p = P[i], q = P[i + 1]; b.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25, p[2] * .75 + q[2] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75, p[2] * .25 + q[2] * .75]); } b.push(P[P.length - 1]); P = b; } return P; }
  /* bande le long du chemin : COL points en travers, largeur donnée par larg(v) ; la descente ne remonte jamais. */
  function bande(chemin, larg, col, haut) {
    var P = adoucir(chemin, chemin.length > 24 ? 1 : 2), n = P.length, L = 0, pos = [], uv = [], idx = [], i, j, D = [0];
    for (i = 1; i < n; i++) { P[i][1] = Math.min(P[i][1], P[i - 1][1]); L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); D.push(L); }
    for (i = 0; i < n; i++) {
      var a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], dx = b[0] - a[0], dz = b[2] - a[2], m = Math.hypot(dx, dz) || 1, v = D[i] / (L || 1), w = larg(v); dx /= m; dz /= m;
      for (j = 0; j < col; j++) { var u = j / (col - 1), k = u * 2 - 1, bombe = haut * (1 - k * k); pos.push(P[i][0] - dz * w * k + dx * bombe * .4, P[i][1] + bombe, P[i][2] + dx * w * k + dz * bombe * .4); uv.push(u, v); }
      if (i) for (j = 0; j < col - 1; j++) { var c = (i - 1) * col + j; idx.push(c, c + 1, c + col, c + 1, c + col + 1, c + col); }
    }
    return { pos: pos, uv: uv, idx: idx, long: L };
  }
  var VS = 'varying vec2 vUv;varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FS_VOILE = 'uniform float uT,uOp,uNuit,uBrins,uLong,uPh;varying vec2 vUv;varying vec3 vW;\n#include <fog_pars_fragment>\n' + BRUIT
    + 'void main(){float x=vUv.x,v=vUv.y,y=v*uLong*9.;\n'                                                       // y : longueur de chute en unités de motif
    + ' float X=x*uBrins+(pyN(vec2(x*2.3+uPh,y*.30))-.5)*1.5+(pyN(vec2(y*.9,x*5.+uPh))-.5)*.35;\n'            // les filets se penchent, se rejoignent, se séparent
    + ' float s=pyN(vec2(X*1.05+uPh,y*.15))*.48+pyN(vec2(X*2.7+3.,y*.36-uT*.22))*.30+pyN(vec2(X*6.8,y*.9-uT*1.1))*.22;\n'
    + ' float marche=smoothstep(.60,.86,pyN(vec2(y*.62+uPh*2.,x*1.6)));\n'                                    // paliers : par endroits l'eau s'étale et blanchit
    + ' float c=pyN(vec2(X*4.6,y*1.3-uT*1.9))*.45+pyN(vec2(X*11.,y*2.7-uT*3.3))*.33+pyN(vec2(X*24.,y*5.2-uT*5.2))*.22;\n'
    + ' float filet=smoothstep(.40,.63,s+marche*.13);float k=abs(x*2.-1.)+(pyN(vec2(y*.8+uPh,4.))-.5)*.42;\n'
    + ' float bord=1.-smoothstep(.55,.98,k),haut=smoothstep(0.,.045,v),pied=smoothstep(.80,1.,v+(pyN(vec2(x*9.,uT*.3))-.5)*.08);\n'
    + ' float a=(filet*(.52+.48*c)+(1.-filet)*.30*smoothstep(.40,.75,c))*bord*haut*(1.-pied)*uOp;a=max(a,(1.-smoothstep(.3,.95,abs(x*2.-1.)))*pied*(1.-smoothstep(.90,1.,v))*.5*c);\n'
    + ' vec3 col=mix(vec3(.60,.69,.72),vec3(.965,.985,.98),smoothstep(.22,.70,c*.65+filet*.30+marche*.15));col*=1.-.55*uNuit;if(a<.01)discard;gl_FragColor=vec4(col,a);\n#include <fog_fragment>\n}';
  var FS_ROCHE = 'uniform float uT,uNuit,uLong,uPh,uRoche;varying vec2 vUv;varying vec3 vW;\n#include <fog_pars_fragment>\n' + BRUIT
    + 'void main(){float k=abs(vUv.x*2.-1.),y=vUv.y*uLong*9.;float n=pyN(vec2(vUv.x*9.+uPh,y*1.2)),m=pyN(vec2(vUv.x*26.,y*3.6)),f=pyN(vec2(vUv.x*70.,y*11.));\n'
    + ' vec3 roc=mix(vec3(.085,.10,.115),vec3(.31,.34,.36),n*.35+m*.4+f*.25);roc*=.72+.4*smoothstep(.35,.6,sin(y*2.6+n*4.)*.5+.5);\n'
    + ' vec3 mousse=mix(vec3(.13,.23,.09),vec3(.36,.47,.18),m*.6+f*.4);float mo=smoothstep(.30,.78,k*.75+n*.5-.12);vec3 col=mix(roc,mousse,mo);\n'
    + ' col+=vec3(.30,.34,.36)*smoothstep(.72,.95,f)*(1.-smoothstep(.25,.7,k))*.5;\n'                             // luisant près de l'eau
    + ' col*=mix(1.,.16,uNuit);float a=(1.-smoothstep(.62,1.,k+(n-.5)*.55))*smoothstep(0.,.07,vUv.y+(m-.5)*.05)*(1.-smoothstep(.93,1.,vUv.y+(m-.5)*.06));if(a<.01)discard;gl_FragColor=vec4(col,a*.96*uRoche);\n#include <fog_fragment>\n}';
  function matVoile(T, fs, u, f) {
    return new T.ShaderMaterial({ uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, u]), vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, side: T.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });
  }
  function maille(T, b, mat, nom, ordre) {
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.idx); g.computeBoundingSphere();
    var m = new T.Mesh(g, mat); m.name = nom; m.renderOrder = ordre; return m;
  }
  /* chemin : points [x, y, z] du haut vers le bas, déjà posés sur le relief. large : demi-largeur de l'eau. */
  function voile(T, o) {
    var petit = !!o.petit, l = o.large, ph = o.graine || 0, brins = o.brins || 4;
    var bE = bande(o.chemin.map(function (p) { return p.slice(); }), function (v) { return l * (.72 + .75 * v); }, petit ? 5 : 7, l * .10);
    var bR = bande(o.chemin.map(function (p) { return [p[0], p[1] - l * .05, p[2]]; }), function (v) { return l * ((o.berge || 2) + .9 * v); }, petit ? 5 : 7, l * .02);
    var long = Math.max(.6, bE.long / Math.max(.02, l * 9));
    var mE = matVoile(T, FS_VOILE, { uT: { value: 0 }, uOp: { value: o.opacite == null ? .97 : o.opacite }, uNuit: { value: 0 }, uBrins: { value: brins }, uLong: { value: long }, uPh: { value: ph } }, -4);
    var mR = matVoile(T, FS_ROCHE, { uT: { value: 0 }, uNuit: { value: 0 }, uLong: { value: long }, uPh: { value: ph + 3.1 }, uRoche: { value: o.roche == null ? 1 : o.roche } }, -2);
    if (o.sol) [[bE, .10], [bR, .03]].forEach(function (b) { for (var i = 0; i < b[0].pos.length; i += 3) b[0].pos[i + 1] = Math.max(b[0].pos[i + 1], o.sol(b[0].pos[i], b[0].pos[i + 2]) + l * b[1]); });   // posé sur le relief, bords compris
    var eau = maille(T, bE, mE, 'cascade-voile', 3), roche = maille(T, bR, mR, 'cascade-roche', 2);
    return { eau: eau, roche: roche, long: bE.long, brins: brins, maj: function (t, nuit) { mE.uniforms.uT.value = t; mE.uniforms.uNuit.value = nuit || 0; mR.uniforms.uNuit.value = nuit || 0; } };
  }

  /* ============================================================ la carte : l'île entière vue de haut (labos, atlas, simulations), en kilomètres */
  /* couleur #rrggbb en linéaire, pour que les palettes des dix paysages servent telles quelles dans le shader */
  function lin(h, k) { var n = parseInt(h.slice(1), 16); return [16, 8, 0].map(function (d) { var v = ((n >> d) & 255) / 255; return (v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)) * (k || 1); }); }
  function v3(h, k) { return 'vec3(' + lin(h, k).map(function (v) { return v.toFixed(4); }).join(',') + ')'; }
  function pal(id, c, k) { return v3(trouver(id).palette[c], k); }

  /* place du soleil à La Réunion (heure de l'île, UTC+4) : [est, haut, sud]. Formule courte, à quelques minutes près ; pour l'heure exacte, KwFX_OMBRES_ILE. */
  function soleil(heure, date) {
    var d = date || new Date(), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5), r = Math.PI / 180;
    var B = 2 * Math.PI * (n - 81) / 364, eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.44 * r * Math.sin(2 * Math.PI * (284 + n) / 365), la = -21.13 * r;
    var H = (heure - 12 + (55.53 - 60) / 15 + eq / 60) * 15 * r;
    return [-Math.cos(dec) * Math.sin(H), Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H), -(Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(H))];
  }
  function flou(A, l, h, r) {   // moyenne en carré, deux passes, coût indépendant du rayon
    var B = new Float32Array(l * h), C = new Float32Array(l * h), x, y, s, k = 1 / (2 * r + 1);
    for (y = 0; y < h; y++) { s = A[y * l] * (r + 1); for (x = 1; x <= r; x++) s += A[y * l + Math.min(l - 1, x)]; for (x = 0; x < l; x++) { if (x) s += A[y * l + Math.min(l - 1, x + r)] - A[y * l + Math.max(0, x - r - 1)]; B[y * l + x] = s * k; } }
    var S = new Float32Array(l); for (x = 0; x < l; x++) S[x] = B[x] * (r + 1); for (y = 1; y <= r; y++) for (x = 0; x < l; x++) S[x] += B[Math.min(h - 1, y) * l + x];
    for (y = 0; y < h; y++) { if (y) { var a = Math.min(h - 1, y + r) * l, b = Math.max(0, y - r - 1) * l; for (x = 0; x < l; x++) S[x] += B[a + x] - B[b + x]; } for (x = 0; x < l; x++) C[y * l + x] = S[x] * k; }
    return C;
  }
  /* o.H : altitudes en mètres, ligne 0 au nord ; o.l, o.h : taille ; o.m : mètres par point.
     pix : rouge et vert = pente (normale est et sud), bleu = creux et bosses (0,5 à plat), alpha = altitude fine de 0 à 40 m, pour le trait de côte */
  function champs(o) {
    var H = o.H, l = o.l, h = o.h, m = o.m, L = l >> 1, K = h >> 1, D = new Float32Array(L * K), x, y, i;
    for (y = 0; y < K; y++) for (x = 0; x < L; x++) { i = 2 * y * l + 2 * x; D[y * L + x] = Math.max(0, (H[i] + H[i + 1] + H[i + l] + H[i + l + 1]) * .25); }
    var A = flou(D, L, K, 2), B = flou(flou(D, L, K, 9), L, K, 9), P = new Uint8Array(l * h * 4);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - 1) * l, y1 = Math.min(h - 1, y + 1) * l, yd = Math.min(K - 1, y >> 1) * L;
      for (x = 0; x < l; x++) {
        var a = y * l + x, z = H[a], gx = (Math.max(0, H[y * l + Math.min(l - 1, x + 1)]) - Math.max(0, H[y * l + Math.max(0, x - 1)])) / (2 * m), gy = (Math.max(0, H[y1 + x]) - Math.max(0, H[y0 + x])) / (2 * m), n = 1 / Math.sqrt(gx * gx + gy * gy + 1), d = yd + Math.min(L - 1, x >> 1);
        var c = .5 + (Math.max(0, z) - A[d]) / 90 * .30 + (A[d] - B[d]) / 260 * .30; i = a * 4;
        P[i] = clamp(-gx * n * .5 + .5, 0, 1) * 255 + .5; P[i + 1] = clamp(-gy * n * .5 + .5, 0, 1) * 255 + .5; P[i + 2] = clamp(c, 0, 1) * 255; P[i + 3] = clamp(z / 40, 0, 1) * 255;
      }
    }
    return { pix: P, l: l, h: h, demi: { H: D, l: L, h: K, m: m * 2 } };
  }
  /* ombre portée du relief : on balaie la carte en s'éloignant du soleil, en gardant la hauteur de la nappe d'ombre. 255 = au soleil. */
  function ombres(D, dir, sortie) {
    var l = D.l, h = D.h, H = D.H, S = D.nappe || (D.nappe = new Float32Array(l * h)), O = sortie || new Uint8Array(l * h), sx = dir[0], sz = dir[2], q = Math.hypot(sx, sz) || 1e-6, x, y, i, k;
    if (dir[1] <= .01) { O.fill(0); return O; }
    var tan = dir[1] / q, vert = Math.abs(sz) >= Math.abs(sx), pas = vert ? Math.abs(sz) : Math.abs(sx), dec = (vert ? sx : sz) / pas, chute = q / pas * D.m * tan, flouM = 26;
    var N = vert ? h : l, M = vert ? l : h, sens = (vert ? sz : sx) > 0 ? -1 : 1, dep = sens > 0 ? 0 : N - 1;   // on part du bord qui regarde le soleil
    for (k = 0; k < N; k++) {
      var li = dep + sens * k, prec = li - sens, base = Math.floor(dec), f = dec - base;
      for (i = 0; i < M; i++) {
        var a = vert ? li * l + i : i * l + li, z = H[a], s = -1e9;
        if (k) { var j = i + base, j1 = j + 1; if (j >= 0 && j1 < M) { var p = vert ? prec * l + j : j * l + prec, p1 = vert ? p + 1 : p + l; s = S[p] * (1 - f) + S[p1] * f - chute; } }
        S[a] = s > z ? s : z; var v = s > z ? 1 - (s - z) / flouM : 1; O[a] = v <= 0 ? 0 : v * 255;
      }
    }
    return O;
  }
  /* lits des rivières : une image de l'île où chaque tracé est peint à sa largeur (255 au milieu du lit, 0 au bord).
     o.rivieres : [classes][tracés] en [u,v,u,v...] ; o.demi(classe, pente) : demi-largeur du lit en km ; o.haut(u, v) : altitude en km */
  function lits(o) {
    var L = o.l, K = o.h, wk = o.km[0], hk = o.km[1], R = new Uint8Array(L * K), kx = wk / L, ky = hk / K;
    o.rivieres.forEach(function (classe, ci) {
      classe.forEach(function (w) {
        for (var i = 2; i + 1 < w.length; i += 2) {
          var x0 = w[i - 2] * wk, y0 = w[i - 1] * hk, x1 = w[i] * wk, y1 = w[i + 1] * hk, dx = x1 - x0, dy = y1 - y0, dd = dx * dx + dy * dy || 1e-9;
          var j = Math.max(0, i - 8), j2 = Math.min(w.length - 2, i + 8), lo = Math.hypot((w[j2] - w[j]) * wk, (w[j2 + 1] - w[j + 1]) * hk) || 1e-6, pe = Math.max(0, o.haut(w[j], w[j + 1]) - o.haut(w[j2], w[j2 + 1])) / lo, r = o.demi(ci, pe), force = (ci > 1 ? .30 : 1) * (1 - .62 * ss(.07, .22, pe));   // sur une forte pente, le lit est une entaille sombre, pas une plage de galets

          var X0 = Math.max(0, Math.floor((Math.min(x0, x1) - r) / kx)), X1 = Math.min(L - 1, Math.ceil((Math.max(x0, x1) + r) / kx)), Y0 = Math.max(0, Math.floor((Math.min(y0, y1) - r) / ky)), Y1 = Math.min(K - 1, Math.ceil((Math.max(y0, y1) + r) / ky));
          for (var y = Y0; y <= Y1; y++) for (var x = X0; x <= X1; x++) { var px = (x + .5) * kx - x0, py = (y + .5) * ky - y0, t = clamp((px * dx + py * dy) / dd, 0, 1), d = Math.hypot(px - dx * t, py - dy * t), v = (1 - d / r) * 255 * force; if (v > R[y * L + x]) R[y * L + x] = v; }
        }
      });
    });
    return R;
  }
  /* les quartiers : là où les petites rues sont serrées. o.rues : tracés en [u,v,...]. Rend une densité 0..255 (l x h). */
  function quartiers(o) {
    var l = o.l, h = o.h, A = new Float32Array(l * h), kx = o.km[0] / l, ky = o.km[1] / h, i;
    (o.rues || []).forEach(function (w) { for (i = 2; i + 1 < w.length; i += 2) { var x0 = w[i - 2] * l, y0 = w[i - 1] * h, x1 = w[i] * l, y1 = w[i + 1] * h, lg = Math.hypot((x1 - x0) * kx, (y1 - y0) * ky), n = Math.max(1, Math.ceil(lg / .04)); for (var k = 0; k < n; k++) { var x = x0 + (x1 - x0) * (k + .5) / n | 0, y = y0 + (y1 - y0) * (k + .5) / n | 0; if (x >= 0 && y >= 0 && x < l && y < h) A[y * l + x] += lg / n; } } });
    var B = flou(flou(A, l, h, 1), l, h, 1), R = new Uint8Array(l * h), aire = kx * ky; for (i = 0; i < l * h; i++) R[i] = ss(4, 15, B[i] / aire) * 255;   // km de rue par km² de sol
    return R;
  }
  function demiLit(ci, pente) { var plat = 1 - ss(.012, .075, pente); return ci === 0 ? .030 + .085 * plat : ci === 1 ? .017 + .034 * plat : .011 + .006 * plat; }

  /* une seule image de bruit, qui se répète sans couture : rouge = grandes nappes, vert = cimes d'arbres, bleu = grain, alpha = parcelles (0 sur les haies) */
  function bruitCarte(n) {
    n = n || 256; var P = new Uint8Array(n * n * 4), g = 7;
    function al() { g = (g * 16807) % 2147483647; return g / 2147483647; }
    function nappe(freqs) { var S = new Float32Array(n * n), tot = 0; freqs.forEach(function (f, k) { var T = new Float32Array(f * f), i, x, y, p = Math.pow(.56, k); tot += p; for (i = 0; i < f * f; i++) T[i] = al(); for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var u = x * f / n, v = y * f / n, a = u | 0, b = v | 0, s = u - a, t = v - b, a1 = (a + 1) % f, b1 = (b + 1) % f; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t); S[y * n + x] += p * ((T[b * f + a] * (1 - s) + T[b * f + a1] * s) * (1 - t) + (T[b1 * f + a] * (1 - s) + T[b1 * f + a1] * s) * t); } });
      var lo = 1e9, hi = -1e9; for (var q = 0; q < n * n; q++) { S[q] /= tot; lo = Math.min(lo, S[q]); hi = Math.max(hi, S[q]); } for (q = 0; q < n * n; q++) S[q] = (S[q] - lo) / (hi - lo); return S; }
    function cellules(f) { var T = [], i; for (i = 0; i < f * f; i++) T.push([al(), al(), al()]); return function (x, y) { var u = x * f / n, v = y * f / n, a = Math.floor(u), b = Math.floor(v), d1 = 9, d2 = 9, id = 0; for (var j = -1; j < 2; j++) for (var k = -1; k < 2; k++) { var c = T[((b + j + f) % f) * f + (a + k + f) % f], ex = a + k + c[0] - u, ey = b + j + c[1] - v, d = Math.sqrt(ex * ex + ey * ey); if (d < d1) { d2 = d1; d1 = d; id = c[2]; } else if (d < d2) d2 = d; } return [d1, d2, id]; }; }
    var A = nappe([4, 8, 16, 32, 64]), B = nappe([24, 48, 96, 192]), C = cellules(26), F = cellules(11);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var i = y * n + x, c = C(x + .5, y + .5), p = F(x + .5, y + .5); P[i * 4] = A[i] * 255; P[i * 4 + 1] = clamp(1 - c[0] * c[0] * 1.9, 0, 1) * (.55 + .45 * c[2]) * 255; P[i * 4 + 2] = B[i] * 255; P[i * 4 + 3] = p[1] - p[0] < .055 ? 30 : 90 + p[2] * 165; }
    return { pix: P, n: n };
  }

  var LARGE = v3('#0c3370');
  var CARTE_COMMUN = 'uniform vec3 kSol,kLum,kAmb,kHor,kZen;uniform float kT,kAir,kHoule,kSansMer;\n'
    // air : la brume est dense en bas et rare en haut ; vue de très haut, l'île reste nette ; de la vallée, les crêtes bleuissent
    + 'vec3 brume(vec3 c,vec3 P,float d){float dy=P.y-cameraPosition.y,b=.55,I=abs(dy)<.02?exp(-b*max(0.,P.y)):(exp(-b*max(0.,cameraPosition.y))-exp(-b*max(0.,P.y)))/(b*dy);float f=1.-exp(-.052*kAir*max(0.,d-.6)*max(0.,I));return mix(c,mix(vec3(.105,.215,.43)*(kLum+kAmb)*.72,kHor,smoothstep(.25,.95,f)),f);}\n';
  /* la mer : le fond de carte donne le lagon et les récifs ; au large, une seule couleur jusqu'à l'horizon */
  var CARTE_MER = 'vec3 surfaceMer(vec3 fond,vec2 g,float d,vec3 vue){vec4 a=texture2D(kBruit,g*.043+vec2(kT*.0011,kT*.0007)),b=texture2D(kBruit,g.yx*.31+vec2(-kT*.006,kT*.004)),c=texture2D(kBruit,g*2.3+vec2(kT*.035,-kT*.022));float pr=1.-smoothstep(3.,26.,d);\n'
    + ' float H=kHoule,p1=dot(g,vec2(.8,.6))*62.-kT*2.1+a.g*5.,p2=dot(g,vec2(.45,.89))*118.-kT*3.3+b.g*6.,pv=1.-smoothstep(.6,6.,d);vec3 n=normalize(vec3((b.r-.5)*.10*(1.+2.*H)+(c.b-.5)*.22*pr*(1.+1.4*H)+(cos(p1)*.20+cos(p2)*.07)*H*pv,1.,(b.b-.5)*.10*(1.+2.*H)+(c.r-.5)*.22*pr*(1.+1.4*H)+(cos(p1)*.15+cos(p2)*.14)*H*pv));float fr=pow(1.-clamp(-dot(vue,n),0.,1.),5.);vec3 r=reflect(vue,n);r.y=abs(r.y);\n'
    + ' vec3 ciel=mix(kHor,kZen,sqrt(clamp(r.y,0.,1.)));vec3 col=fond*(kLum*.62+kAmb)*(.86+.28*a.r);col=mix(col,ciel*.82,.02+.62*fr);\n'
    + ' col+=kLum*vec3(1.,.95,.84)*pow(max(0.,dot(r,kSol)),180.)*.55*(1.-.8*H);\n'
    // par mauvais temps : l'eau tourne au gris vert, les creux s'assombrissent et les crêtes moutonnent
    + ' if(H>0.){col=mix(col,vec3(.055,.105,.115)*(kLum+kAmb),.45*H);col*=1.+.22*H*pv*sin(p1);float m=smoothstep(.80-.20*H,.98-.14*H,b.g*.45+c.g*.55+.14*sin(p1)*pv);col=mix(col,vec3(.80,.86,.87)*(kLum*.55+kAmb),m*H*.75*(1.-smoothstep(8.,40.,d)));}return col;}\n';
  /* récifs frangeants de l'ouest et du sud-ouest [lat, lon] ; ailleurs, l'eau est profonde dès le rivage. Repère : lagons connus de la côte sous le vent. */
  var RECIFS = [[-21.035, 55.222], [-21.070, 55.219], [-21.105, 55.243], [-21.172, 55.284], [-21.268, 55.333], [-21.345, 55.470], [-21.352, 55.492], [-21.372, 55.548]];
  var CARTE_VS = 'varying vec2 vC;varying vec3 vP;void main(){vC=vec2(uv.x,1.-uv.y);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  function fragCarte(petit) {
    return [
      'uniform sampler2D kFond,kChamp,kLit,kBruit,kOmbre,kVm;uniform vec4 kVr;uniform float kNuit;uniform vec4 kVolc;uniform vec2 kBrule,kVent,kRecif[8];varying vec2 vC;varying vec3 vP;', CARTE_COMMUN, CARTE_MER,
      'void main(){',
      ' vec2 g=vP.xz;float d=distance(cameraPosition,vP);vec3 vue=(vP-cameraPosition)/d;vec4 ch=texture2D(kChamp,vC);float cote=ch.a*40.;',
      ' if(kVr.z>0.){vec2 q=(g-kVr.xy)*kVr.zw;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec2 m=texture2D(kVm,q).rg;cote=mix(cote,max(0.,1.2-m.g*6.),1.-smoothstep(.35,.65,m.r));}}',
      ' vec3 fond=texture2D(kFond,vec2(vC.x,1.-vC.y)).rgb;vec2 e=min(vC,1.-vC);fond=mix(' + LARGE + ',fond,smoothstep(.0,.075,min(e.x,e.y)));',
      ' float terre=smoothstep(1.2,4.5,cote);vec3 col=vec3(0.);',
      ' if(terre<.999){float la=0.;for(int i=0;i<8;i++){vec2 q=g-kRecif[i];la=max(la,exp(-dot(q,q)*.16));}',
      '  float bas=smoothstep(.035,.36,fond.g),brun=smoothstep(.0,.10,fond.r-fond.b)*(1.-smoothstep(.05,.5,cote));fond=mix(fond,vec3(.03,.33,.42),brun);vec3 nue=mix(' + LARGE + ',vec3(.016,.120,.185),bas);fond=mix(nue,fond,mix(.10,.92,la)*step(.001,bas)+(1.-step(.001,bas)));',
      '  if(terre<.001&&distance(g,cameraPosition.xz)<kSansMer)discard;col=surfaceMer(fond,g,d,vue);vec4 ec=texture2D(kBruit,g*1.7+vec2(kT*.004,-kT*.003));float houle=kHoule*(1.-.65*la);float vague=smoothstep(.02,.30,cote)*(1.-smoothstep(1.2+3.*houle,2.8+6.*houle,cote+(ec.r-.5)*1.4))*smoothstep(.38,.66,ec.b*.55+ec.r*.45+.10*sin(kT*.5+g.x*2.+g.y));col=mix(col,vec3(.86,.92,.92)*(kLum*.55+kAmb),min(1.,vague*mix(.75,.30,la)*(1.+.8*houle)));}',
      ' if(terre>.001){',
      '  float al=max(vP.y*1000.,cote*step(cote,39.));vec3 n;n.xz=ch.rg*2.-1.;n.y=sqrt(max(.03,1.-dot(n.xz,n.xz)));float pente=1.-n.y,creux=ch.b;vec2 ov=texture2D(kOmbre,vC).rg;',
      '  float hum=smoothstep(kVent.x,kVent.y,g.x-g.y*.22);',
      '  vec4 t1=texture2D(kBruit,g*.21),t2=texture2D(kBruit,mat2(.80,.60,-.60,.80)*g*.67+.31),t3=texture2D(kBruit,mat2(.52,-.85,.85,.52)*g*2.5+.17);',
      (petit ? '  vec4 t4=vec4(.5);' : '  vec4 t4=texture2D(kBruit,g.yx*9.1);'),
      '  float gros=texture2D(kBruit,g*.064+.4).r,n1=t1.r,n2=t2.r,grain=t3.b*.6+t4.b*.4,cime=t3.g*.45+t2.g*.22+t4.g*.12+t3.b*.21;',
      // où est-on ? les mêmes limites que le relief de Papang News
      '  vec2 dv=g-kVolc.xy,ds=g-kVolc.zw,db=g-kBrule;float rv=length(dv),rs=length(ds),sommet=smoothstep(1550.,1900.,al);',
      '  float zS=(1.-smoothstep(2.4,3.5,rs+n1*.5))*sommet*smoothstep(-.5,.5,rv-rs+.6),zE=(1.-smoothstep(4.2,5.3,rv+n1*.5))*sommet*(1.-zS);',
      '  float zB=(1.-smoothstep(4.7,5.8,abs(db.y)+(n1-.5)*.8))*smoothstep(-5.5,-4.2,db.x)*(1.-smoothstep(1300.,1750.,al)),volc=clamp(zS+zE,0.,1.),nu=(1.-volc)*(1.-zB);',
      // bas de l'île : herbes et bois, savane dorée à l'ouest, champs en parcelles
      '  vec3 c=mix(mix(vec3(.105,.115,.040),vec3(.215,.205,.080),n2),mix(vec3(.040,.085,.022),vec3(.120,.185,.050),n2*.6+grain*.4),smoothstep(.05,.6,hum));',
      '  float sec=(1.-smoothstep(.04,.30,hum))*(1.-smoothstep(260.,520.,al+n1*160.));c=mix(c,mix(vec3(.225,.185,.085),vec3(.085,.105,.036),smoothstep(.40,.70,t3.g*.34+t2.b*.36+n1*.42)),sec*.78);',
      '  float champ=(1.-smoothstep(.018,.050,pente))*smoothstep(12.,60.,al)*(1.-smoothstep(560.,860.,al))*smoothstep(.36,.52,gros*.55+n1*.45)*(1.-sec)*(1.-ov.g)*nu;',
      '  vec3 canne=mix(vec3(.105,.165,.040),vec3(.235,.255,.085),smoothstep(.35,1.,t2.a));canne=mix(canne,vec3(.150,.105,.062),step(.90,t2.a)*.7);canne=mix(vec3(.045,.075,.022),canne,smoothstep(.12,.33,t2.a));c=mix(c,canne*(.86+.28*grain),champ*.80);',
      // quartiers : toits clairs, tôles rouges et jardins
      '  float ville=ov.g*(1.-smoothstep(.06,.16,pente))*nu;if(ville>.01){vec4 v=texture2D(kBruit,g*5.3+.13);float id=smoothstep(.30,1.,v.a);vec3 to=mix(vec3(.46,.45,.42),vec3(.62,.60,.56),step(.45,id));to=mix(to,vec3(.300,.115,.075),step(.80,id));to=mix(to,vec3(.070,.115,.036),step(id,.24));to=mix(vec3(.080,.105,.045),to,smoothstep(.12,.34,v.a));c=mix(c,mix(to,vec3(.055,.095,.030),smoothstep(.52,.70,t3.b)*.75),ville*.88);}',
      // forêt des Hauts, îlets, pâturages et fourrés d'altitude
      '  float foret=smoothstep(.25,.7,hum)*smoothstep(380.,820.,al)*(1.-smoothstep(1750.,2050.,al))*smoothstep(.20,.40,gros+smoothstep(700.,1500.,al)*.45);',
      '  foret=max(foret,smoothstep(850.,1250.,al)*(1.-smoothstep(1800.,2100.,al))*smoothstep(.33,.56,gros)*.9)*nu;',
      '  vec3 cCime=mix(' + pal('foret-hauts', 'creux', .62) + ',' + pal('foret-hauts', 'lumiere', .92) + ',clamp(cime*.85+n2*.40-.18,0.,1.));cCime=mix(cCime,' + pal('foret-hauts', 'cime') + ',.35)*mix(.66,1.26,smoothstep(.22,.78,gros*.45+n1*.55));c=mix(c,cCime,foret*.94);',
      '  float pre=smoothstep(1050.,1350.,al)*(1.-smoothstep(1650.,1850.,al))*(1.-smoothstep(.02,.07,pente))*(1.-foret)*nu;c=mix(c,mix(' + pal('hautes-plaines', 'pre', .62) + ',' + pal('hautes-plaines', 'pre') + ',grain),pre*.8);',
      '  float fourre=smoothstep(1650.,2050.,al)*(1.-volc);vec3 cF=mix(' + pal('hautes-plaines', 'fourre', .55) + ',' + pal('hautes-plaines', 'fourre', 1.05) + ',grain*.55+n2*.45);cF=mix(cF,vec3(.165,.155,.140),smoothstep(.56,.80,t2.b)*.6);c=mix(c,cF,fourre*.90);',
      // plaine des Sables, Enclos, Grand Brûlé
      '  if(zS>.002){vec3 s=mix(' + pal('plaine-des-sables', 'lapilli') + ',' + pal('plaine-des-sables', 'rouille', .60) + ',smoothstep(.42,.88,t1.r*.55+gros*.30+n2*.22)*.36);c=mix(c,s*(.82+.36*grain),zS*.97);}',
      '  if(zE>.002){vec2 dc=dv-vec2(.57,-.03);float rc=length(dc),an=atan(dc.y,dc.x)+(n1-.5)*.55+(n2-.5)*.26,la=texture2D(kBruit,vec2(an*.9549,rc*.17)).r*.55+texture2D(kBruit,vec2(an*1.9099+.2,rc*.34+.4)).r*.30+t2.b*.15;',
      '   vec3 s=mix(' + pal('enclos', 'ancienne', .92) + ',' + pal('enclos', 'recente', 1.15) + ',smoothstep(.42,.60,la));s=mix(s,s*vec3(1.32,1.,.84),smoothstep(.42,.70,n2)*(1.-smoothstep(1.1,2.2,rc))*.7);float cra=1.-smoothstep(.34,.52,rc+(n2-.5)*.14);s=mix(s,mix(vec3(.050,.047,.046),vec3(.135,.110,.098),texture2D(kBruit,vec2(an*.3,vP.y*3.1)).b),cra*.8);c=mix(c,s*(.76+.48*grain),zE*.97);}',
      '  if(zB>.002){float co=texture2D(kBruit,vec2(g.x*.045,g.y*.19+(n1-.5)*.16+(gros-.5)*.2)).r*.50+texture2D(kBruit,vec2(g.x*.13+.3,g.y*.52+(n2-.5)*.12)).r*.30+n2*.20;vec3 s=mix(' + pal('grand-brule', 'lave', .55) + ',' + pal('grand-brule', 'lave', 1.35) + ',grain),v=mix(vec3(.045,.085,.024),' + pal('grand-brule', 'reprise', .85) + ',t2.b);',
      '   c=mix(c,mix(s,v,smoothstep(.41,.55,co)*.94),zB*.94);}',
      // parois : basalte gris plissé, tapissé de vert ; plus nu sous le vent et vers les sommets
      '  float mur=smoothstep(.13,.29,pente);if(mur>.002){float bx=smoothstep(.35,.65,abs(n.x)/(abs(n.x)+abs(n.z)+1e-4));',
      '   float f1=mix(texture2D(kBruit,vec2(g.x*.62,vP.y*.20)).r,texture2D(kBruit,vec2(g.y*.62,vP.y*.20+.4)).r,bx),f2=mix(texture2D(kBruit,vec2(g.x*1.9,vP.y*.62)).b,texture2D(kBruit,vec2(g.y*1.9,vP.y*.62+.4)).b,bx);',
      '   vec3 roc=mix(vec3(.052,.056,.059),vec3(.265,.268,.262),f2*.55+t3.b*.25+t4.b*.20);roc=mix(roc,roc*vec3(1.14,1.02,.88),(1.-hum)*(.25+.5*f1));roc*=1.-.35*smoothstep(.55,.80,f2)*hum;',
      '   float seuil=mix(.545,.300,hum)+smoothstep(.34,.66,pente)*.20+smoothstep(1750.,2500.,al)*.16+volc*.30+zB*.10;float tapis=smoothstep(seuil-.07,seuil+.10,f1*.50+f2*.28+t3.b*.22+(.5-creux)*.35);',
      '   vec3 vH=mix(' + pal('rempart-humide', 'vert', .45) + ',' + pal('rempart-humide', 'vertClair', .85) + ',t3.g*.45+f2*.55),vS=mix(' + pal('rempart-sec', 'vert', .45) + ',' + pal('rempart-sec', 'vert', 1.1) + ',t3.g*.4+f2*.6);',
      '   c=mix(c,mix(roc,mix(vS,vH,hum),tapis),mur*(1.-zS*.55*step(rs,2.2)));}',
      // lits de rivière : galets gris bien plus larges que l'eau, bras secs et graviers
      '  float li=texture2D(kLit,vC).r;if(li>.004){float b=smoothstep(.04,.30,li+(t3.b-.5)*.30)*(1.-smoothstep(.16,.34,pente));vec3 ga=mix(' + pal('riviere', 'bloc', .9) + ',' + pal('riviere', 'galet', 1.25) + ',t4.g*.5+grain*.5);ga=mix(ga,ga*vec3(1.08,1.02,.92),n2*.6);c=mix(c,ga,b*.92);creux=mix(creux,.42,b*.5);}',
      // relief fin puis lumière : soleil du moment, ombre des montagnes, ciel, creux plus sombres
      '  float rel=mix(cime*foret*.9+grain*.35,grain*.8+t3.r*.4,max(mur,volc)),fd=1.-smoothstep(2.,20.,d);if(fd>.01){vec3 sx=dFdx(vP),sy=dFdy(vP),R1=cross(sy,n),R2=cross(n,sx);float dt=dot(sx,R1);vec2 dh=clamp(vec2(dFdx(rel),dFdy(rel)),-.35,.35);n=normalize(abs(dt)*n-sign(dt)*(dh.x*R1+dh.y*R2)*.010*fd);}',
      '  float nd=max(0.,dot(n,kSol)),om=ov.r,ao=clamp(.10+1.80*creux,.25,1.22);om=mix(1.,om,smoothstep(0.,.10,kSol.y));',
      '  vec3 l=kLum*nd*om+kAmb*(.55+.45*n.y)*ao;c*=l*mix(1.,ao,.35);',
      '  if(kNuit>.01&&ov.g>.02){vec4 v=texture2D(kBruit,g*7.7+.6);float pt=smoothstep(.70,.95,t4.g)*step(.45,v.a)+.16*smoothstep(3.,14.,d);c+=vec3(1.,.66,.30)*pt*ov.g*kNuit*1.5;}',
      '  col=mix(col,c,terre);}',
      ' col=brume(col,vP,d);gl_FragColor=vec4(col,1.);',
      ' #include <colorspace_fragment>',
      '}'
    ].join('\n');
  }
  /* o.relief {H, l, h, m} ; o.km [largeur, hauteur] ; o.fond : texture du fond de mer (image nord en haut) ; o.rivieres ; o.uv(lat, lon) -> [u, v] ; o.petit : téléphone */
  function carte(T, o) {
    var km = o.km, C = champs(o.relief), B = bruitCarte(256), R = o.relief;
    function xz(la, lo) { var p = o.uv(la, lo); return [(p[0] - .5) * km[0], (p[1] - .5) * km[1]]; }
    function tex(d, l, h, f, rep) { var t = new T.DataTexture(d, l, h, f, T.UnsignedByteType); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = o.anisotropie || 4; t.needsUpdate = true; return t; }
    var LL = o.petit ? 2176 : 4352, LH = o.petit ? 2048 : 4096;
    var haut = function (u, v) { var x = clamp(u * R.l | 0, 0, R.l - 1), y = clamp(v * R.h | 0, 0, R.h - 1); return Math.max(0, R.H[y * R.l + x]) / 1000; };
    var ligne = lits({ rivieres: o.rivieres || [], l: LL, h: LH, km: km, haut: haut, demi: o.demiLit || demiLit });
    var nd = C.demi.l * C.demi.h, O = new Uint8Array(nd).fill(255), Q = quartiers({ rues: o.rues, l: C.demi.l, h: C.demi.h, km: km }), RG = new Uint8Array(nd * 2), tO = tex(RG, C.demi.l, C.demi.h, T.RGFormat);
    function poserOmbre() { for (var i = 0; i < nd; i++) { RG[2 * i] = O[i]; RG[2 * i + 1] = Q[i]; } tO.needsUpdate = true; } poserOmbre();
    var f = xz(LIEUX.fournaise[0], LIEUX.fournaise[1]), s = xz(LIEUX.sables[0], LIEUX.sables[1]), g = xz(LIEUX.grandBrule[0], LIEUX.grandBrule[1]), a = xz(-21.1, 55.38), b = xz(-21.1, 55.53);
    var U = { kVm: { value: tex(new Uint8Array([255, 0]), 1, 1, T.RGFormat) }, kVr: { value: new T.Vector4(0, 0, 0, 0) }, kNuit: { value: 0 }, kKm: { value: new T.Vector2(km[0], km[1]) }, kSol: { value: new T.Vector3(.4, .7, -.3).normalize() }, kLum: { value: new T.Color(1, 1, 1) }, kAmb: { value: new T.Color(.3, .3, .3) }, kHor: { value: new T.Color(.5, .7, .9) }, kZen: { value: new T.Color(.1, .24, .55) }, kT: { value: 0 }, kAir: { value: 1 }, kHoule: { value: 0 }, kSansMer: { value: 0 }, kBruit: { value: tex(B.pix, B.n, B.n, T.RGBAFormat, true) },
      kFond: { value: o.fond }, kChamp: { value: tex(C.pix, C.l, C.h, T.RGBAFormat) }, kLit: { value: tex(ligne, LL, LH, T.RedFormat) }, kOmbre: { value: tO }, kVolc: { value: new T.Vector4(f[0], f[1], s[0], s[1]) }, kBrule: { value: new T.Vector2(g[0], g[1]) }, kRecif: { value: RECIFS.map(function (q) { var c = xz(q[0], q[1]); return new T.Vector2(c[0], c[1]); }) }, kVent: { value: new T.Vector2(a[0] - a[1] * .22, b[0] - b[1] * .22) } };
    var mat = new T.ShaderMaterial({ uniforms: U, vertexShader: CARTE_VS, fragmentShader: fragCarte(!!o.petit) });
    // le large, jusqu'à l'horizon, et le ciel
    var large = new T.Mesh(new T.RingGeometry(.1, 480, 96, 10).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, vertexShader: CARTE_VS, fragmentShader: 'uniform sampler2D kBruit;varying vec2 vC;varying vec3 vP;' + CARTE_COMMUN + CARTE_MER + 'void main(){if(abs(vP.x)<' + (km[0] / 2 - .2).toFixed(3) + '&&abs(vP.z)<' + (km[1] / 2 - .2).toFixed(3) + ')discard;if(distance(vP.xz,cameraPosition.xz)<kSansMer)discard;float d=distance(cameraPosition,vP);vec3 c=surfaceMer(' + LARGE + ',vP.xz,d,(vP-cameraPosition)/d);c=brume(c,vP,d);c=mix(c,kHor,smoothstep(150.,430.,length(vP.xz)));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
    large.name = 'paysages-large'; large.position.y = -.004; large.renderOrder = -5;
    var dome = new T.Mesh(new T.SphereGeometry(485, 32, 20), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,0.,cameraPosition.z),1.);}', fragmentShader: 'varying vec3 vD;uniform sampler2D kBruit;' + CARTE_COMMUN + 'void main(){vec3 d=normalize(vD);float h=max(0.,d.y);vec3 c=mix(kHor,kZen,pow(h,.55));float s=max(0.,dot(d,kSol));c+=kLum*(pow(s,900.)*3.+pow(s,14.)*.10)*step(0.,d.y);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
    dome.name = 'paysages-ciel'; dome.renderOrder = -10; dome.frustumCulled = false;
    var etat = { heure: null };
    /* heure : heure de l'île ; soleil : 0..1 (caché par les nuages) ; gris : 0..1 (ciel couvert) ; teinte : couleur de l'heure, en linéaire ; ombre : false garde les ombres du relief déjà calculées (l'horloge ne les refait que si le soleil a vraiment tourné) */
    function regler(r) {
      r = r || {}; if (r.t != null) U.kT.value = r.t; if (r.air != null) U.kAir.value = r.air; if (r.houle != null) U.kHoule.value = Math.max(0, Math.min(1, r.houle));
      if (r.heure == null) return API2;
      var dir = soleil(r.heure, r.date), so = r.soleil == null ? 1 : r.soleil, gris = r.gris || 0, jour = ss(-.02, .16, dir[1]), D = jour > .02 ? dir : [.45, .62, -.55];
      var n = Math.hypot(D[0], D[1], D[2]); U.kSol.value.set(D[0] / n, Math.max(.02, D[1] / n), D[2] / n);
      var bas = 1 - ss(.05, .45, dir[1]); U.kLum.value.setRGB(1.86, 1.77 - .12 * bas, 1.60 - .34 * bas).multiplyScalar(so * (jour > .02 ? 1 : .8)); U.kAmb.value.setRGB(.33, .40, .51).multiplyScalar(1 + (1 - so) * .75);
      U.kNuit.value = 1 - ss(-.12, .06, dir[1]);
      U.kHor.value.setRGB(.50 - .10 * gris, .665 - .20 * gris, .86 - .32 * gris); U.kZen.value.setRGB(.085 + .22 * gris, .215 + .13 * gris, .53 - .10 * gris);
      if (r.teinte) [U.kLum, U.kAmb, U.kHor, U.kZen].forEach(function (x) { x.value.r *= r.teinte[0]; x.value.g *= r.teinte[1]; x.value.b *= r.teinte[2]; });   // lumière de l'heure, en linéaire
      if (r.ombre !== false) { ombres(C.demi, [D[0] / n, D[1] / n, D[2] / n], O); poserOmbre(); } etat.heure = r.heure; etat.dir = dir; return API2;
    }
    /* côte relevée : sur le rectangle [x0, z0, x1, z1] (km), masque (l x h) dit où est la terre (255) et la mer (0).
       La carte y dessine alors la mer jusqu'au vrai rivage, avec son écume, au lieu de sa propre côte à 100 m près. */
    function cote(masque, l, h, rect) {
      var n = l * h, d = new Float32Array(n), i, x, y, px = (rect[2] - rect[0]) / (l - 1) * 1000, t = new Uint8Array(n * 2);
      for (i = 0; i < n; i++) d[i] = masque[i] >= 128 ? 0 : 1e4;
      for (y = 0; y < h; y++) for (x = 0; x < l; x++) { i = y * l + x; if (x && d[i - 1] + 1 < d[i]) d[i] = d[i - 1] + 1; if (y && d[i - l] + 1 < d[i]) d[i] = d[i - l] + 1; }
      for (y = h - 1; y >= 0; y--) for (x = l - 1; x >= 0; x--) { i = y * l + x; if (x < l - 1 && d[i + 1] + 1 < d[i]) d[i] = d[i + 1] + 1; if (y < h - 1 && d[i + l] + 1 < d[i]) d[i] = d[i + l] + 1; }
      for (i = 0; i < n; i++) { t[2 * i] = masque[i]; t[2 * i + 1] = Math.min(255, d[i] * px * 4); } /* G : mètres jusqu'à la terre, fois 4 */
      var T2 = new T.DataTexture(t, l, h, T.RGFormat, T.UnsignedByteType); T2.magFilter = T2.minFilter = T.LinearFilter; T2.unpackAlignment = 1; T2.needsUpdate = true; U.kVm.value.dispose(); U.kVm.value = T2;
      var ex = (l - 1) / l, ey = (h - 1) / h, dx = (rect[2] - rect[0]) / (l - 1), dz = (rect[3] - rect[1]) / (h - 1);
      U.kVr.value.set(rect[0] - dx * .5, rect[1] - dz * .5, 1 / (dx * l), 1 / (dz * h));
    }
    var API2 = { cote: cote, mat: mat, large: large, ciel: dome, uniforms: U, champs: C, etat: etat, regler: regler, xz: xz, liberer: function () { [U.kBruit, U.kChamp, U.kLit, U.kOmbre].forEach(function (x) { x.value.dispose(); }); mat.dispose(); large.geometry.dispose(); large.material.dispose(); dome.geometry.dispose(); dome.material.dispose(); } };
    return API2;
  }
  /* l'eau d'une carte : rubans qui gardent une largeur lisible de loin (attributs off et raide), clairs sur les galets, blancs là où la pente est forte */
  function eauCarte(T, C, o) {
    o = o || {};
    return new T.ShaderMaterial({ uniforms: Object.assign({}, C.uniforms, { wMin: { value: o.mini || .1 }, t: { value: 0 }, kLoin: { value: o.loin == null ? .72 : o.loin } }), transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
      vertexShader: 'attribute vec2 off;attribute float raide;varying vec2 vUv;varying float vD,vR;varying vec3 vP;uniform float wMin;void main(){vUv=uv;vR=raide;vec3 p=position;float d=distance(cameraPosition,p);p.xz+=off*max(1.,d*wMin);vD=d;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float t,kLoin;uniform vec2 kKm;uniform sampler2D kBruit,kOmbre;varying vec2 vUv;varying float vD,vR;varying vec3 vP;' + CARTE_COMMUN
        + 'void main(){float k=abs(vUv.x*2.-1.),pr=1.-smoothstep(3.,16.,vD);vec4 a=texture2D(kBruit,vec2(vUv.x*.16,vUv.y*.075-t*.055*(1.+vR))),b=texture2D(kBruit,vec2(vUv.x*.42+.3,vUv.y*.21-t*.13*(1.+vR)));float n=a.r*.55+b.b*.45;\n'
        + ' vec3 c=mix(' + pal('riviere', 'eau', .72) + ',' + pal('riviere', 'bassin', .80) + ',smoothstep(.40,.70,a.r)*(1.-vR));c=mix(c,vec3(.80,.86,.85),smoothstep(.62-.14*vR,.86-.12*vR,n)*(.25+.65*vR)*mix(.45,1.,pr));c=mix(c,vec3(.36,.50,.54),(1.-pr)*.55);\n'
        + ' c*=kLum*.62*(.25+.75*texture2D(kOmbre,vP.xz/kKm+.5).r)+kAmb;c=brume(c,vP,vD);float al=(1.-smoothstep(.62+.2*n*pr,1.,k))*mix(kLoin,.94,1.-smoothstep(3.,11.,vD));gl_FragColor=vec4(c,al);\n#include <colorspace_fragment>\n}' });
  }
  /* chemin d'une chute sur le relief affiché : on suit le cours d'eau le plus proche et on garde son tronçon le plus raide ; sans cours d'eau, la ligne de plus grande pente.
     o.sol(x, z) : hauteur en km ; o.x, o.z ; o.rivieres : tracés déjà en km [[x, z]...] amont vers aval. Rend [x, y, z] du haut vers le bas. */
  function chute(o) {
    var pas = .02, L = [], best = null, bd = o.rayon || .14, i, k;
    (o.rivieres || []).forEach(function (w) { for (var j = 0; j < w.length; j++) { var d = Math.hypot(w[j][0] - o.x, w[j][1] - o.z); if (d < bd) { bd = d; best = [w, j]; } } });
    if (best) {
      var w = best[0], av = [], ap = [];
      (function (sens, S) { var r = 0, q = w[best[1]]; S.push(q); for (var j = best[1] + sens; j >= 0 && j < w.length && r < .55; j += sens) { var p = w[j], l = Math.hypot(p[0] - q[0], p[1] - q[1]), m = Math.max(1, Math.ceil(l / pas)); for (var e = 1; e <= m; e++) S.push([q[0] + (p[0] - q[0]) * e / m, q[1] + (p[1] - q[1]) * e / m]); r += l; q = p; } return S; })(-1, av);
      (function (sens, S) { var r = 0, q = w[best[1]]; for (var j = best[1] + sens; j >= 0 && j < w.length && r < .55; j += sens) { var p = w[j], l = Math.hypot(p[0] - q[0], p[1] - q[1]), m = Math.max(1, Math.ceil(l / pas)); for (var e = 1; e <= m; e++) S.push([q[0] + (p[0] - q[0]) * e / m, q[1] + (p[1] - q[1]) * e / m]); r += l; q = p; } return S; })(1, ap);
      L = av.reverse().concat(ap);
      if (o.sol(L[0][0], L[0][1]) < o.sol(L[L.length - 1][0], L[L.length - 1][1])) L.reverse();
    }
    if (L.length < 6) {
      L = [[o.x, o.z]];
      [1, -1].forEach(function (s) { var x = o.x, z = o.z; for (var q = 0; q < 14; q++) { var bh = o.sol(x, z) * s, bx = null; for (var a = 0; a < 16; a++) { var X = x + Math.cos(a * Math.PI / 8) * pas * 1.5, Z = z + Math.sin(a * Math.PI / 8) * pas * 1.5, h = o.sol(X, Z) * s; if (h < bh) { bh = h; bx = [X, Z]; } } if (!bx) break; x = bx[0]; z = bx[1]; if (s > 0) L.push(bx); else L.unshift(bx); } });
    }
    var H = L.map(function (p) { return o.sol(p[0], p[1]); }), D = [0]; for (i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    if (L.length < 3) return null;
    var c = 0, cr = -1; for (i = 0; i < L.length; i++) { var u = Math.max(0, i - 3), v = Math.min(L.length - 1, i + 3), r = (H[u] - H[v]) / ((D[v] - D[u]) || 1) - Math.abs(D[i] - D[L.length >> 1]) * .35; if (r > cr) { cr = r; c = i; } }
    var u0 = c, u1 = c, lim = o.longMax || .34; function pente(p, q) { return (H[p] - H[q]) / ((D[q] - D[p]) || 1); }
    for (k = 0; k < 60; k++) { var g = u0 > 0 ? pente(u0 - 1, u0) : -1, h = u1 < L.length - 1 ? pente(u1, u1 + 1) : -1, court = D[u1] - D[u0] < .10; if (D[u1] - D[u0] > lim) break; if (g >= h && (g > .30 || (court && g > -1))) u0--; else if (h > .30 || (court && h > -1)) u1++; else break; }
    if (u1 - u0 < 2) return null;
    var P = []; for (i = u0; i <= u1; i++) P.push([L[i][0], H[i], L[i][1]]); for (i = 1; i < P.length; i++) P[i][1] = Math.min(P[i][1], P[i - 1][1]);
    return { chemin: P, chute: P[0][1] - P[P.length - 1][1], long: D[u1] - D[u0] };
  }

  /* ============================================================ le savoir, pour iakwfx */
  var SAVOIR = {
    sujet: 'paysages', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-paysages.js',
    resume: 'Représenter La Réunion telle qu\'on la voit : dix paysages (remparts au vent et sous le vent, îlets, forêts des Hauts, hautes plaines, plaine des Sables, Enclos, Grand Brûlé, rivières, cascades), chacun avec ce qu\'on y voit, sa palette et la faute à éviter, sept points de vue pour contrôler une carte 3D, et la matière d\'une carte de l\'île entière (relief, lits de rivières, quartiers, lagons, ombre du soleil, cascades).',
    regles: [
      'Un rempart réunionnais est en basalte gris, plissé de ravines verticales et tapissé de vert ; jamais une falaise beige à bandes horizontales.',
      'L\'est est presque tout vert, l\'ouest et les cirques de Mafate et de Cilaos montrent plus de roche : lire la position et l\'altitude avant de choisir la matière.',
      'Une rivière est un lit de galets gris plus large que l\'eau ; l\'eau est claire ou verte, blanche seulement dans les rapides.',
      'Une cascade est faite de plusieurs filets, avec de la roche mouillée et de la mousse autour ; elle ne se termine jamais par un bord droit.',
      'La plaine des Sables est brun-gris avec de larges nappes rouille, presque sans plantes ; l\'Enclos est gris rayé de langues noires.',
      'Le lointain bleuit : les crêtes deviennent des silhouettes bleues avant de se fondre dans le ciel.',
      'Contrôler toute carte 3D depuis KwFX_PAYSAGES.vues : ce qui est à gauche, au centre et à droite doit correspondre.',
      'Une lumière réchauffée ou refroidie à chaque image repart toujours de sa couleur de base : sinon l\'écart s\'accumule et toute l\'île change de teinte en quelques secondes.',
      'La lumière dorée est pour l\'aube et le soir, jamais pour midi : à midi le basalte est gris et la brume est blanche.',
      'La nuit, garder assez de clarté pour jouer : le terrain gagne sa part de lumière (regler({ nuit })).',
      'Sur une coulée de lave récente et sur la plaine des Sables, pas de fougères, de troncs ni de mousse.',
      'Une carte de l\'île entière prend carte() : la couleur se calcule d\'après l\'altitude, la pente et le versant, l\'ombre d\'après le vrai soleil ; ne pas repartir d\'une image satellite aux ombres déjà peintes.',
      'Le lagon turquoise n\'existe qu\'à l\'ouest et au sud-ouest ; à l\'est et au sud, l\'eau est profonde et bleue dès le rivage, avec une ligne d\'écume.',
      'À midi en décembre le soleil est presque au zénith et le relief s\'aplatit : ouvrir une carte vers 8 h 30.',
      'Les panoramas de randopitons.re se regardent pour apprendre ; ils ne sont pas libres de droits et ne se copient pas sans l\'accord écrit de leur auteur.'
    ],
    sources: [{ titre: 'Randopitons, panoramas de La Réunion (images non libres de droits, regardées et non copiées)', url: 'https://randopitons.re/panoramas', apport: 'aspect des remparts, forêts, laves, rivières et cascades ; points de vue et sommets visibles' }],
    preuve: PREUVE
  };

  var API = { version: VERSION, zones: ZONES, vues: VUES, lieux: LIEUX, preuve: PREUVE, zone: zone, trouver: trouver, humidite: humidite, terrain: terrain, gorge: gorge, riviere: riviere, voile: voile, carte: carte, eauCarte: eauCarte, chute: chute, soleil: soleil, champs: champs, ombres: ombres, lits: lits, demiLit: demiLit, quartiers: quartiers, recifs: RECIFS, bruitCarte: bruitCarte, _test: { bande: bande, adoucir: adoucir, km: km, flou: flou, lin: lin, fragCarte: fragCarte }, savoir: SAVOIR };
  global.KwFX_PAYSAGES = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
