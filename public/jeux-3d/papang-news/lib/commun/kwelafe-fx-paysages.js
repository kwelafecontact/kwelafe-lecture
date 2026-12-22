/*!
 * KwFX Paysages v1.0 « Paysages péi » : à quoi ressemble vraiment La Réunion, zone par zone, et les matières three.js qui vont avec.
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
 *   const C = P.voile(THREE, { chemin: [[x,y,z]...], large, haut, brins, petit });   // C.eau, C.roche (deux maillages), C.maj(t, nuit)
 *
 * Aucun moteur modifié, rien n'agit au chargement. Coût non mesuré sur iPhone et iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';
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
  var FS_ROCHE = 'uniform float uT,uNuit,uLong,uPh,uJour;varying vec2 vUv;varying vec3 vW;\n#include <fog_pars_fragment>\n' + BRUIT
    + 'void main(){float k=abs(vUv.x*2.-1.),y=vUv.y*uLong*9.;float n=pyN(vec2(vUv.x*9.+uPh,y*1.2)),m=pyN(vec2(vUv.x*26.,y*3.6)),f=pyN(vec2(vUv.x*70.,y*11.));\n'
    + ' vec3 roc=mix(vec3(.085,.10,.115),vec3(.31,.34,.36),n*.35+m*.4+f*.25);roc*=.72+.4*smoothstep(.35,.6,sin(y*2.6+n*4.)*.5+.5);\n'
    + ' vec3 mousse=mix(vec3(.13,.23,.09),vec3(.36,.47,.18),m*.6+f*.4);float mo=smoothstep(.30,.78,k*.75+n*.5-.12);vec3 col=mix(roc,mousse,mo);\n'
    + ' col+=vec3(.30,.34,.36)*smoothstep(.72,.95,f)*(1.-smoothstep(.25,.7,k))*.5;\n'                             // luisant près de l'eau
    + ' col*=mix(1.,.16,uNuit);float a=(1.-smoothstep(.62,1.,k+(n-.5)*.55))*smoothstep(0.,.07,vUv.y+(m-.5)*.05)*(1.-smoothstep(.93,1.,vUv.y+(m-.5)*.06));if(a<.01)discard;gl_FragColor=vec4(col,a*.96);\n#include <fog_fragment>\n}';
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
    var bR = bande(o.chemin.map(function (p) { return [p[0], p[1] - l * .05, p[2]]; }), function (v) { return l * (2.0 + .9 * v); }, petit ? 5 : 7, l * .02);
    var long = Math.max(.6, bE.long / Math.max(.02, l * 9));
    var mE = matVoile(T, FS_VOILE, { uT: { value: 0 }, uOp: { value: o.opacite == null ? .97 : o.opacite }, uNuit: { value: 0 }, uBrins: { value: brins }, uLong: { value: long }, uPh: { value: ph } }, -4);
    var mR = matVoile(T, FS_ROCHE, { uT: { value: 0 }, uNuit: { value: 0 }, uLong: { value: long }, uPh: { value: ph + 3.1 }, uJour: { value: 1 } }, -2);
    var eau = maille(T, bE, mE, 'cascade-voile', 3), roche = maille(T, bR, mR, 'cascade-roche', 2);
    return { eau: eau, roche: roche, long: bE.long, brins: brins, maj: function (t, nuit) { mE.uniforms.uT.value = t; mE.uniforms.uNuit.value = nuit || 0; mR.uniforms.uNuit.value = nuit || 0; } };
  }

  /* ============================================================ le savoir, pour iakwfx */
  var SAVOIR = {
    sujet: 'paysages', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-paysages.js',
    resume: 'Représenter La Réunion telle qu\'on la voit : dix paysages (remparts au vent et sous le vent, îlets, forêts des Hauts, hautes plaines, plaine des Sables, Enclos, Grand Brûlé, rivières, cascades), chacun avec ce qu\'on y voit, sa palette et la faute à éviter, et sept points de vue pour contrôler une carte 3D.',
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
      'Les panoramas de randopitons.re se regardent pour apprendre ; ils ne sont pas libres de droits et ne se copient pas sans l\'accord écrit de leur auteur.'
    ],
    sources: [{ titre: 'Randopitons, panoramas de La Réunion (images non libres de droits, regardées et non copiées)', url: 'https://randopitons.re/panoramas', apport: 'aspect des remparts, forêts, laves, rivières et cascades ; points de vue et sommets visibles' }],
    preuve: PREUVE
  };

  var API = { version: VERSION, zones: ZONES, vues: VUES, lieux: LIEUX, preuve: PREUVE, zone: zone, trouver: trouver, humidite: humidite, terrain: terrain, gorge: gorge, riviere: riviere, voile: voile, _test: { bande: bande, adoucir: adoucir, km: km }, savoir: SAVOIR };
  global.KwFX_PAYSAGES = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
