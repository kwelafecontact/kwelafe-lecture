/* Labos péi · socle commun (Kwélafé Production · kwelafeproduction.com)
 * Curseurs, jauges, cartes « Pourquoi ? », sons synthétisés (Web Audio), letchis, effets KwFX, boucle de rendu.
 * Aucun achat, aucun minuteur qui presse, aucune voix. Modèles pédagogiques simplifiés. */
(function(){
'use strict';
var L=window.Labo={},KEY='kwlabos',S={le:0,snd:1,mode:'probleme',fait:{}};
function sur(f){try{return f()}catch(e){if(window.console)console.warn(e)}}
function charge(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s)for(var k in s)S[k]=s[k]}catch(e){}}
function sauve(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
charge();/* les labos sont des ateliers : aucun mode de jeu */
L.S=S;L.sauve=sauve;
var $=L.$=function(id){return document.getElementById(id)};
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
L.el=el;L.clamp=function(v,a,b){return v<a?a:v>b?b:v};
L.lerp=function(a,b,t){return a+(b-a)*t};
L.rnd=Math.random;
L.esc=function(s){return String(s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})};

/* ---------- Mode ---------- */

/* ---------- Letchis (compte commun à tous les jeux) ---------- */
L.letchis=function(n,jeu,raison){
  S.le+=n;sauve();majLe();
  try{window.dispatchEvent(new CustomEvent('kwletchis',{detail:{jeu:jeu||'labos-pei',n:n,total:S.le}}))}catch(e){}
  if(raison)L.toast('+'+n+' letchis : '+raison);
};
function majLe(){var e=$('le');if(e)e.innerHTML='<i></i>'+S.le}

/* ---------- Effets KwFX (moteur commun, non modifié) ---------- */
var fx=null;
function initFx(jeu){sur(function(){if(window.KwFX)fx=KwFX.init({theme:'reunion',public:'enfant',mode:'trankil',support:'web',jeu:jeu,manga:0,conteneur:$('fx'),sonotheque:'kwfx-sons/biblio/'});plaisir()})}
/* KwFX Plaisir (copie locale, aucun moteur modifié) : un éclat doux à chaque toucher, petite fête quand on gagne des étoiles */
var plaisirOk=false;
function plaisir(){return;/* effets décoratifs retirés : un atelier n'est pas un jeu */if(!fx||plaisirOk)return;function brancher(){if(!window.KwFX_PLAISIR||plaisirOk)return;plaisirOk=true;try{KwFX_PLAISIR.echoToucher(fx,{intensite:.25})}catch(e){}}
  if(window.KwFX_PLAISIR)return brancher();var sc=document.createElement('script');sc.src='kwelafe-fx-plaisir.js';sc.onload=brancher;document.head.appendChild(sc)}
L.celebre=function(){};/* plus de fête décorative */
L.fxj=function(){};/* plus d'éclats décoratifs */
L.fxe=function(){};
L.banniere=function(){};
L.fxCentre=function(n,i){L.fxj(n,innerWidth/2,innerHeight/2,i)};

/* ---------- Sons synthétisés ---------- */
var AC=null,NB=null,boucles={},master=null,armed=false,tampons={},aux=null;
function ac(){
  if(!S.snd||!armed)return null;
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.55;master.connect(AC.destination);
    NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);var d=NB.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null}}
  if(AC&&AC.state==='suspended')AC.resume();
  return AC;
}
function bruit(){var s=AC.createBufferSource();s.buffer=NB;s.loop=true;return s}
var snd=L.snd={};
snd.craque=function(v,f){var a=ac();if(!a)return;var t=a.currentTime,s=bruit(),b=a.createBiquadFilter(),g=a.createGain();b.type='bandpass';b.frequency.value=f||2600+Math.random()*1800;b.Q.value=1.4;g.gain.setValueAtTime((v||.4)*(.6+Math.random()*.6),t);g.gain.exponentialRampToValueAtTime(.001,t+.05+Math.random()*.04);s.connect(b);b.connect(g);g.connect(master);s.start(t,Math.random());s.stop(t+.12)};
snd.pop=function(v,f){var a=ac();if(!a)return;var t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(f||520,t);o.frequency.exponentialRampToValueAtTime((f||520)*.5,t+.09);g.gain.setValueAtTime(v||.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);g.connect(master);o.start(t);o.stop(t+.14)};
snd.goutte=function(v){snd.pop(v||.18,900+Math.random()*300)};
snd.ding=function(v,f){var a=ac();if(!a)return;var t=a.currentTime;[1,2.01,3.02].forEach(function(m,i){var o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=(f||660)*m;g.gain.setValueAtTime((v||.2)/(i+1),t);g.gain.exponentialRampToValueAtTime(.001,t+.9);o.connect(g);g.connect(master);o.start(t);o.stop(t+1)})};
snd.jingle=function(){var n=[523,659,784,1047];n.forEach(function(f,i){setTimeout(function(){snd.ding(.22,f)},i*130)})};
snd.erreur=function(){snd.pop(.25,180);setTimeout(function(){snd.pop(.22,140)},110)};
snd.thud=function(v){var a=ac();if(!a)return;var t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(40,t+.2);g.gain.setValueAtTime(v||.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(master);o.start(t);o.stop(t+.3)};
/* boucles continues : feu, vapeur, abeilles, moulin, tambour, bouillon */
var DEF={
  feu:function(a){var s=bruit(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=380;s.connect(f);return{src:s,out:f,extra:function(l){if(Math.random()<l*.35)snd.craque(.25*l,900+Math.random()*900)}}},
  vapeur:function(a){var s=bruit(),f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=3400;f.Q.value=.5;s.connect(f);return{src:s,out:f}},
  bouillon:function(a){var s=bruit(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=700;s.connect(f);return{src:s,out:f,extra:function(l){if(Math.random()<l*.4)snd.goutte(.12*l)}}},
  moulin:function(a){var s=bruit(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=160;s.connect(f);return{src:s,out:f}},
  tambour:function(a){var s=bruit(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=260;s.connect(f);return{src:s,out:f}},
  abeilles:function(a){var o=a.createOscillator(),lfo=a.createOscillator(),lg=a.createGain(),f=a.createBiquadFilter();o.type='sawtooth';o.frequency.value=210;lfo.frequency.value=7;lg.gain.value=14;lfo.connect(lg);lg.connect(o.frequency);f.type='lowpass';f.frequency.value=700;o.connect(f);lfo.start();return{src:o,out:f}}
};
var ticks={};
snd.boucle=function(nom,niveau){
  var a=ac();if(!a||!DEF[nom])return;
  var b=boucles[nom];
  if(!b){var d=DEF[nom](a),g=a.createGain();g.gain.value=0;d.out.connect(g);g.connect(master);if(d.src.start)d.src.start();b={g:g,d:d};boucles[nom]=b}
  b.g.gain.setTargetAtTime(Math.max(0,niveau),a.currentTime,.15);b.niv=niveau;
  if(b.d.extra&&niveau>0.02)b.d.extra(Math.min(1,niveau*2));
};
/* Bruitages ElevenLabs (sans voix) : fichiers mp3 de kwfx-sons/biblio/labos/, repli silencieux si absents */
function chargeSon(nom,fin){var b=tampons[nom];if(b&&b.buf)return fin(b.buf);if(b&&b.mal)return;if(b&&b.attente){b.attente.push(fin);return}
  tampons[nom]=b={attente:[fin]};
  try{var x=new XMLHttpRequest();x.open('GET','kwfx-sons/biblio/labos/'+nom+'.mp3');x.responseType='arraybuffer';
    x.onload=function(){if(x.status!==200){b.mal=1;return}AC.decodeAudioData(x.response,function(buf){b.buf=buf;(b.attente||[]).forEach(function(f){f(buf)});b.attente=null},function(){b.mal=1})};
    x.onerror=function(){b.mal=1};x.send()}catch(e){b.mal=1}}
snd.fichier=function(nom,vol,boucle){
  var a=ac();if(!a)return;
  chargeSon(nom,function(buf){var src=a.createBufferSource(),g=a.createGain();src.buffer=buf;src.loop=!!boucle;g.gain.value=0;src.connect(g);g.connect(master);src.start();
    g.gain.setTargetAtTime(vol==null?.5:vol,a.currentTime,.08);
    if(boucle){snd.coupe();aux={src:src,g:g}}else{src.onended=function(){try{g.disconnect()}catch(e){}}}})};
snd.coupe=function(){if(!aux||!AC)return;var o=aux;aux=null;try{o.g.gain.setTargetAtTime(0,AC.currentTime,.12);o.src.stop(AC.currentTime+.6)}catch(e){}};
snd.etoile=function(){var a=ac();if(!a)return false;var b=tampons.etoile;if(b&&b.buf){snd.fichier('etoile',.7);return true}chargeSon('etoile',function(){});return false};
snd.precharge=function(){if(ac())chargeSon('etoile',function(){})};
snd.silence=function(){snd.coupe();if(!AC)return;for(var k in boucles)boucles[k].g.gain.setTargetAtTime(0,AC.currentTime,.05)};
function majSon(){var b=$('bSon');if(b)b.textContent=S.snd?'🔊':'🔇'}

/* ---------- Boucle de rendu ---------- */
var hooks=[],last=0,raf=0,vitesse=1,perfs=[];
L.vitesse=function(){return vitesse};
L.setVitesse=function(v){vitesse=v};
L.loop=function(upd,draw){hooks.push({u:upd,d:draw});if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}};
function tick(t){
  raf=requestAnimationFrame(tick);
  var dt=Math.min(.05,(t-last)/1000);last=t;
  if(document.hidden){snd.silence();return}
  hooks.forEach(function(h){sur(function(){h.u&&h.u(dt)});sur(function(){h.d&&h.d()})});
  sur(function(){L.annoter&&L.annoter()});
  perfs.forEach(function(p){sur(function(){p.image(t)})});
}
/* canvas net sur écran dense */
L.fit=function(cv){
  var o={cv:cv,c:cv.getContext('2d'),w:0,h:0,dpr:1},P=null;
  function r(){var b=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1)*(P?P.echelle():1);o.dpr=d;o.w=Math.max(10,b.width);o.h=Math.max(10,b.height);cv.width=Math.round(o.w*d);cv.height=Math.round(o.h*d)}
  r();window.addEventListener('resize',r);if(window.ResizeObserver)new ResizeObserver(r).observe(cv.parentNode);
  /* KwFX Perf : résolution dynamique du canvas (?perf=0 pour couper) */
  try{if(window.KwFX_PERF){P=KwFX_PERF.installer({canvas:cv,nom:'labos',min:.6,surRedim:function(w){o.dpr=w/o.w}});if(P&&P.actif)perfs.push(P);else P=null}}catch(e){P=null}
  if(cv.id==='cv')L.__scene=o;
  o.begin=function(){o.c.setTransform(o.dpr,0,0,o.dpr,0,0);o.c.clearRect(0,0,o.w,o.h);return o.c};
  o.pos=function(ev){var b=cv.getBoundingClientRect();return{x:ev.clientX-b.left,y:ev.clientY-b.top}};
  return o;
};

/* ---------- KwFX dans les labos : un retour doux à chaque geste (ni récompense, ni score) ---------- */
var EFF=['eclat','etincelles','bulles','petales','poussiereOr','feuilles'],effi=0,effT=0,dernierToucher=0;
['pointerdown','input','keydown'].forEach(function(n){document.addEventListener(n,function(){dernierToucher=performance.now()},true)});
L.actif=function(ms){return performance.now()-dernierToucher<(ms||1800)};
L.touche=function(inp){var t=performance.now();if(t-effT<160)return;effT=t;var b=inp.getBoundingClientRect(),f=(inp.value-inp.min)/((inp.max-inp.min)||1);L.fxj(EFF[effi++%EFF.length],b.left+b.width*f,b.top+b.height/2,.35)};
/* ---------- Composants d'interface ---------- */
L.curseur=function(parent,o){
  var d=el('div','curs'),id='cu_'+o.id;
  d.innerHTML='<label for="'+id+'">'+o.label+'<span id="'+id+'v"></span></label><input type="range" id="'+id+'" min="'+o.min+'" max="'+o.max+'" step="'+(o.step||1)+'" value="'+o.val+'">'+(o.aide?'<small>'+o.aide+'</small>':'');
  parent.appendChild(d);
  var inp=d.querySelector('input'),sp=d.querySelector('span');
  function f(v){return o.fmt?o.fmt(+v):String(v)}
  function maj(){sp.textContent=f(inp.value)}
  inp.addEventListener('input',function(){maj();L.touche(inp);o.on&&o.on(+inp.value)});
  maj();
  return{get:function(){return +inp.value},set:function(v){inp.value=v;maj()},el:d,inp:inp};
};
L.barre=function(parent,o){
  var d=el('div','barre'),z='';
  (o.zones||[]).forEach(function(q){var a=(q[0]-o.min)/(o.max-o.min)*100,b=(q[1]-o.min)/(o.max-o.min)*100;z+='<div class="z '+q[2]+'" style="left:'+a+'%;width:'+(b-a)+'%"></div>'});
  d.innerHTML='<div class="t">'+o.label+'<span></span></div><div class="rail">'+z+'<div class="cur" style="left:0"></div></div>'+(o.aide?'<small>'+o.aide+'</small>':'');
  parent.appendChild(d);
  var cur=d.querySelector('.cur'),sp=d.querySelector('.t span');
  return{set:function(v){var p=L.clamp((v-o.min)/(o.max-o.min),0,1)*100;cur.style.left=p+'%';sp.textContent=o.fmt?o.fmt(v):Math.round(v);
    },el:d};
};
L.pourquoi=function(parent,items){
  items.forEach(function(it,i){
    var c=el('div','carte');
    c.innerHTML='<button>'+it.q+'</button><div class="corps">'+it.r+(it.src?'<em>Sources : '+it.src+'</em>':'')+'</div>';
    c.querySelector('button').addEventListener('click',function(){c.classList.toggle('on');snd.pop(.1,700)});
    parent.appendChild(c);
  });
};
L.toast=function(t,ms){var e=$('toast');if(!e)return;e.innerHTML=t;e.classList.add('on');clearTimeout(L._tt);L._tt=setTimeout(function(){e.classList.remove('on')},ms||3200)};
L.bilan=function(o){
  var v=$('voile');
  var h='<div class="boite"><h2>'+o.titre+'</h2><table>';
  o.lignes.forEach(function(r){h+='<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>'});
  h+='</table><p class="doux">'+(o.texte||'')+'</p><div class="ligne"><button class="btn gros" id="bRej">Rejouer</button><button class="btn" id="bFerme">Continuer à explorer</button><a class="btn" href="index.html" style="text-decoration:none">Autres labos</a></div></div>';
  v.innerHTML=h;v.classList.add('on');
  $('bRej').onclick=function(){v.classList.remove('on');o.rejouer&&o.rejouer()};
  $('bFerme').onclick=function(){v.classList.remove('on')};
};
L.fait=function(jeu,etoiles){var a=S.fait[jeu]||0;if(etoiles>a){S.fait[jeu]=etoiles;sauve()}};

/* ---------- Mise en page commune ---------- */
L.init=function(o){var pn=document.querySelector('.panneau');if(pn)pn.setAttribute('data-kw-menu','labo');
  L.jeuId=o.jeu;
  /* Décor immersif commun : chaque atelier est replacé dans un paysage péi logique.
     Le décor est une couche indépendante du canvas afin de ne jamais casser les interactions existantes. */
  (function(){
    var sc=document.querySelector('.scene'); if(!sc||sc.querySelector('.kw-decor'))return;
    var k=o.jeu||'', type='hauts', title='Les Hauts de La Réunion', note='Reliefs volcaniques, végétation et savoir-faire se répondent.';
    var mer=['sel','saline','bichique','zourit','boucane'].indexOf(k)>=0;
    var cuisine=['cari','rougail','zourit','patate','manioc','bouchons','samoussas','bonbonspiments','achards','confiture','coco','bibasse','jus'].indexOf(k)>=0;
    var plantation=['canne','vanille','cafe','letchi','ananas','curcuma','vetiver','ylang','the','miel','geranium','vin','lentille'].indexOf(k)>=0;
    var atelier=['kayamb','rouler','bob','malbar','vacoa','ferblantier','bardeaux','broderie','jouets','objets-lontan','pilon'].indexOf(k)>=0;
    if(mer){type='littoral';title=k==='sel'||k==='saline'?'Pointe au Sel':'Lagon et côte réunionnaise';note='Le vent, la lumière et l’océan Indien influencent chaque geste.'}
    else if(cuisine){type='case';title='Cuisine d’une case créole';note='Varangue, bois, marmites et produits péi : un atelier du quotidien.'}
    else if(plantation){type='plantation';title=k==='canne'?'Domaine sucrier réunionnais':'Jardin et plantation des Hauts';note='Un climat, une altitude et un sol volcaniques donnent leur caractère au produit.'}
    else if(atelier){type='atelier';title='Atelier lontan sous la varangue';note='Les matières locales sont préparées avec patience et précision.'}
    else if(k==='flore'){type='foret';title='Forêt de bois de couleurs';note='Des forêts humides aux landes d’altitude, l’île change d’étage.'}
    var detail={
      vanille:['kw-vanille','Domaine du Grand Hazier','liane, tuteur vivant, gousses et claies de séchage'],
      cafe:['kw-cafe','Plantation de café des Hauts','café Bourbon pointu, sac en toile et torréfacteur'],
      canne:['kw-canne','Domaine sucrier réunionnais','rangées de cannes, moulin et cuve de vesou'],
      saline:['kw-saline','Pointe au Sel de Saint-Leu','bassins, vent marin, cristaux et récolte manuelle'],
      sel:['kw-saline','Saline de Saint-Leu','bassins d’évaporation et cristaux de sel'],
      kayamb:['kw-kayamb','Varangue de maloya','tiges de canne, graines et cadre tressé'],
      vacoa:['kw-vacoa','Atelier de tressage du Sud','feuilles de vacoa, fibres fendues et panier'],
      cari:['kw-cari','Cuisine d’une case créole','pilon, marmite, épices et feu doux'],
      miel:['kw-miel','Rucher fleuri des Hauts','ruches, abeilles et rayons de miel réunionnais'],
      letchi:['kw-letchi','Verger de letchis de La Réunion','grappes rouges, feuillage et récolte en saison'],
      ananas:['kw-ananas','Champ d’ananas Victoria','plants en rosette, fruit mûr et sol volcanique'],
      rougail:['kw-rougail','Cuisine familiale réunionnaise','tomates, pilon, piments et marmite sur la varangue'],
      bouchons:['kw-bouchons','Cuisine de quartier à La Réunion','pâte fine, farce, panier vapeur et table de préparation'],
      samoussas:['kw-samoussas','Marché et cuisine réunionnaise','pliage triangulaire, farce épicée et friture'],
      zourit:['kw-zourit','Côte rocheuse de La Réunion','zourit, marmite, agrumes et feu doux'],
      geranium:['kw-geranium','Les Hauts et l’alambic à géranium','feuilles odorantes, alambic cuivre et vapeur'],
      vetiver:['kw-vetiver','Plaine des Palmistes et vétiver','racines, bottes séchées et distillation'],
      curcuma:['kw-curcuma','Jardin créole de curcuma','rhizomes orange, feuilles larges et séchage'],
      bois:['kw-bois','Forêt de bois de couleurs','tronc, feuillage endémique et atelier de bois'],
      the:['kw-the','Thé de Grand Coude','plantation fraîche, feuilles et panier de cueillette'],
      vin:['kw-vin','Terrasses de Cilaos','vignes, raisins et cuve de fermentation'],
      biere:['kw-biere','Brasserie réunionnaise','orge, houblon, cuve inox et fraîcheur des Hauts'],
      coco:['kw-coco','Cuisine de varangue','noix de coco râpée, sirop et bonbons façonnés'],
      arrange:['kw-arrange','Rhum arrangé dans la case','bocal, fruits péi, épices et macération'],
      confiture:['kw-confiture','Cuisine des vergers péi','letchis, sucre, marmite et pots'],
      achards:['kw-achards','Marché et cuisine créole','légumes croquants, curcuma et bocal'],
      liqueur:['kw-liqueur','Atelier de macération','vanille Bourbon, rhum et flacon ambré'],
      jus:['kw-jus','Champ de canne et presse artisanale','canne fraîche, presse et jus à boire'],
      tisane:['kw-tisane','Jardin médicinal créole','feuilles, plantes aromatiques et tasse fumante'],
      flore:['kw-foret','Forêt réunionnaise par étages','littoral, forêt humide, landes et sommets'],
      'objets-lontan':['kw-objets','Kaze créole lontan','lampe à pétrole, moulin à café et fer à braises']
    }[k];
    if(detail){type=detail[0].replace('kw-','');title=detail[1];note=detail[2]}
    var d=document.createElement('div');d.className='kw-decor kw-'+type;d.setAttribute('aria-hidden','true');
    d.innerHTML='<div class="kw-horizon"></div><div class="kw-montagnes"></div><div class="kw-vapeur"></div><div class="kw-objet kw-objet-'+k+'"></div><div class="kw-plaque"><b>'+title+'</b><small>'+note+'</small></div><div class="kw-feuilles"></div>';
    sc.insertBefore(d,sc.firstChild);sc.setAttribute('data-kw-decor',type);
    var info=document.createElement('button');info.className='kw-decor-info';info.type='button';info.textContent='i';info.title='À propos du décor';info.setAttribute('aria-label','À propos du décor');
    info.onclick=function(){L.toast(title+' : '+note,4800);snd.pop(.08,620)};sc.appendChild(info);
  })();
  initFx('labo-'+o.jeu);
  var le=$('le');if(le&&!$('ltPastille')){var w=el('span');w.id='ltPastille';w.setAttribute('data-letchi','');w.style.display='contents';le.parentNode.insertBefore(w,le);w.appendChild(le)}
  majLe();majSon();
  var bs=$('bSon');if(bs)bs.addEventListener('click',function(){S.snd=S.snd?0:1;armed=true;if(!S.snd)snd.silence();else ac();sauve();majSon()});
  document.addEventListener('pointerdown',function(){armed=true;ac()},{once:false,passive:true});
  var tabs=document.querySelectorAll('.onglets button'),vols=document.querySelectorAll('.volet');
  tabs.forEach(function(b){b.addEventListener('click',function(){tabs.forEach(function(x){x.classList.toggle('on',x===b)});vols.forEach(function(v){v.classList.toggle('on',v.id===b.dataset.v)});snd.pop(.1,600)})});
  /* vitesse du temps : une liste déroulante au lieu de trois boutons (moins de boutons à l'écran) */
  (function(){var bs=[].slice.call(document.querySelectorAll('.vit button[data-v]'));if(bs.length<2)return;var c=el('select','vsel');c.id='bVit';c.setAttribute('aria-label','Vitesse du temps');
    bs.forEach(function(b,i){var op=el('option');op.value=i;op.textContent='⏱ '+b.textContent.trim();c.appendChild(op)});
    function lab(){var i=bs.findIndex(function(b){return b.classList.contains('on')});c.value=i<0?0:i}
    c.addEventListener('change',function(){bs[+c.value].click()});
    bs[0].parentNode.insertBefore(c,bs[0]);lab();setTimeout(lab,0)})();
  /* vitesse du temps */
  var vit=document.querySelectorAll('.vit button[data-v]');
  vit.forEach(function(b){b.addEventListener('click',function(){vit.forEach(function(x){x.classList.toggle('on',x===b)});L.setVitesse(+b.dataset.v);o.onVitesse&&o.onVitesse(+b.dataset.v)})});
  function majMode(){o.onMode&&o.onMode()}
  majMode();
  document.addEventListener('visibilitychange',function(){if(document.hidden){snd.silence();sur(function(){window.KwPerf&&AC&&KwPerf.endormirAudio(AC)})}else sur(function(){window.KwPerf&&AC&&KwPerf.reveillerAudio(AC)})});
  window.__labo={S:S};L.kwfx=function(){return{fx:!!fx,perf:perfs.length>0,plaisir:plaisirOk,coeur:!!window.KwFX_COEUR}};
};
/* petite icône de letchi rouge (le vrai, jamais le doré) */
L.letchiDessin=function(g,x,y,r){g.save();g.fillStyle='#d42a35';g.beginPath();g.ellipse(x,y,r,r*.95,0,0,7);g.fill();g.fillStyle='#9d1822';for(var i=0;i<7;i++){var a=i*.9+.3;g.beginPath();g.arc(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.5,r*.14,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(x-r*.32,y-r*.35,r*.3,r*.22,0,0,7);g.fill();g.restore()};
})();
