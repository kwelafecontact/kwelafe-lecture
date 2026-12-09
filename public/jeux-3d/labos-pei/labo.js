/* Labos péi · socle commun (Kwélafé Production · kwelafeproduction.com)
 * Curseurs, jauges, cartes « Pourquoi ? », sons synthétisés (Web Audio), letchis, effets KwFX, boucle de rendu.
 * Aucun achat, aucun minuteur qui presse, aucune voix. Modèles pédagogiques simplifiés. */
(function(){
'use strict';
var L=window.Labo={},KEY='kwlabos',S={le:0,snd:1,mode:'trankil',fait:{}};
function sur(f){try{return f()}catch(e){if(window.console)console.warn(e)}}
function charge(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s)for(var k in s)S[k]=s[k]}catch(e){}}
function sauve(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
charge();
L.S=S;L.sauve=sauve;
var $=L.$=function(id){return document.getElementById(id)};
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
L.el=el;L.clamp=function(v,a,b){return v<a?a:v>b?b:v};
L.lerp=function(a,b,t){return a+(b-a)*t};
L.rnd=Math.random;
L.esc=function(s){return String(s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})};

/* ---------- Mode ---------- */
L.mode=function(){return S.mode};
L.modeProbleme=function(){return S.mode==='probleme'};

/* ---------- Letchis (compte commun à tous les jeux) ---------- */
L.letchis=function(n,jeu,raison){
  S.le+=n;sauve();majLe();
  try{window.dispatchEvent(new CustomEvent('kwletchis',{detail:{jeu:jeu||'labos-pei',n:n,total:S.le}}))}catch(e){}
  if(raison)L.toast('+'+n+' letchis : '+raison);
};
function majLe(){var e=$('le');if(e)e.innerHTML='<i></i>'+S.le}

/* ---------- Effets KwFX (moteur commun, non modifié) ---------- */
var fx=null;
function initFx(jeu){sur(function(){if(window.KwFX)fx=KwFX.init({theme:'reunion',public:'enfant',mode:'trankil',support:'web',jeu:jeu,manga:0,conteneur:$('fx'),sonotheque:'kwfx-sons/biblio/'});plaisir();maitre(jeu);perf(jeu)})}
/* KwFX Plaisir (copie locale, aucun moteur modifié) : un éclat doux à chaque toucher, petite fête quand on gagne des étoiles */
var plaisirOk=false;
function plaisir(){if(!fx||plaisirOk)return;function brancher(){if(!window.KwFX_PLAISIR||plaisirOk)return;plaisirOk=true;try{KwFX_PLAISIR.echoToucher(fx,{intensite:.25})}catch(e){}}
  if(window.KwFX_PLAISIR)return brancher();var sc=document.createElement('script');sc.src='kwelafe-fx-plaisir.js';sc.onload=brancher;document.head.appendChild(sc)}
/* iakwfx « Maître de jeu » (moteur commun, non modifié) : mesure le plaisir de jeu et comble les temps morts par de petites réponses douces.
   Pas de barre de niveau ici : les labos s'explorent librement, les jauges et les étapes sont déjà le but visible. */
var maitreOk=false;
function charge2(src,fin){var s=document.createElement('script');s.src=src;s.onload=fin;s.onerror=fin;document.head.appendChild(s)}
function maitre(jeu){if(!fx||maitreOk)return;maitreOk=true;
  charge2('../commun/kwelafe-fx-iakwfx.js?v=1',function(){charge2('../commun/kwelafe-fx-iakwfx-maitre.js?v=1',function(){sur(function(){
    if(!window.KwFX||!KwFX.iakwfx||!KwFX.iakwfx.sur)return;
    var ia=KwFX.iakwfx.sur(fx,{jeu:'labo-'+jeu});
    if(ia&&ia.maitre)ia.maitre({auto:true,journal:false,sans:['barreObjectif']});
    L.ia=ia})})})}
/* KwFX Perf : la résolution des canvas suit la fluidité de l'appareil (jamais sous 70 %) */
var echPerf=null,fits=[],nImg=0,echVue=1;
function perf(jeu){charge2('../commun/kwelafe-fx-perf.js',function(){sur(function(){if(window.KwFX_PERF)echPerf=KwFX_PERF.installer({nom:'labo-'+jeu,min:.7,max:1})})})}
L.echelle=function(){return echPerf&&echPerf.echelle?echPerf.echelle():1};
/* lumières chaudes qui dérivent sur la scène (par-dessus le dessin du labo, très légères) */
function ambiance(f,t){var c=f.cv.getContext('2d');c.save();c.setTransform(f.dpr,0,0,f.dpr,0,0);
  for(var i=0;i<6;i++){var ph=t*.05+i*.167,u=(ph*(1+i*.13))%1,x=u*f.w+Math.sin(t*.5+i)*30,y=f.h*(.15+.7*((Math.sin(t*.23+i*1.9)+1)/2)),r=Math.min(f.w,f.h)*(.16+.05*(i%3)),g=c.createRadialGradient(x,y,0,x,y,r);
    var col=['255,210,74','255,150,98','165,235,134','127,214,255'][i%4];g.addColorStop(0,'rgba('+col+',.42)');g.addColorStop(1,'rgba('+col+',0)');c.globalAlpha=1;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  c.restore()}
var derTic=0;L.tic=function(){var t=Date.now();if(t-derTic<110)return;derTic=t;snd.pop(.05,520+Math.random()*380)};
/* décor vivant : de petites lumières chaudes dérivent doucement derrière l'interface (CSS seul, aucun toucher) */
L.decorVivant=function(){if($('vieDecor'))return;var d=el('div','');d.id='vieDecor';d.setAttribute('aria-hidden','true');
  var cols=['#ffd24a','#ff8a5c','#9be37a','#6fd0ff'],h='';for(var i=0;i<9;i++){var c=cols[i%4];h+='<i style="left:'+(6+i*11)+'%;width:'+(7+i%3*3)+'px;height:'+(7+i%3*3)+'px;background:'+c+';animation-duration:'+(11+i*1.7)+'s;animation-delay:-'+(i*2.3)+'s"></i>'}
  d.innerHTML=h;document.body.appendChild(d)};
/* micro-récompenses : une petite réponse à chaque découverte, au plus une toutes les ~1,4 s pour les curseurs */
var derBonne=0,derPause=1200;
var VAR=['bonne','pepite','trouve','coupe'],iv=0;
L.petite=function(x,y){var t=Date.now();if(t-derBonne<derPause)return;derBonne=t;derPause=900+Math.random()*1800;L.fxe(VAR[iv++%VAR.length],x==null?innerWidth*(.3+Math.random()*.4):x,y==null?innerHeight*(.3+Math.random()*.3):y)};
L.celebre=function(){if(fx&&window.KwFX_PLAISIR)try{KwFX_PLAISIR.celebrer(fx,'livraison',innerWidth/2,innerHeight/2)}catch(e){}};
L.fxj=function(n,x,y,i){sur(function(){fx&&fx.joue(n,{x:x,y:y,intensite:i||.6})})};
L.fxe=function(t,x,y){sur(function(){fx&&fx.evenement(t,{x:x,y:y})})};
L.banniere=function(t,i){sur(function(){fx&&fx.joue('banniere',{texte:t,intensite:i||.6})})};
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
var hooks=[],last=0,raf=0,vitesse=1;
L.vitesse=function(){return vitesse};
L.setVitesse=function(v){vitesse=v};
L.loop=function(upd,draw){hooks.push({u:upd,d:draw});if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}};
function tick(t){
  raf=requestAnimationFrame(tick);
  var dt=Math.min(.05,(t-last)/1000);last=t;
  if(document.hidden){snd.silence();return}
  if(echPerf)echPerf.image(t);if(++nImg%45===0){var e=L.echelle();if(Math.abs(e-echVue)>.04){echVue=e;fits.forEach(function(f){f.r()})}}
  hooks.forEach(function(h){sur(function(){h.u&&h.u(dt)});sur(function(){h.d&&h.d()})});
  fits.forEach(function(f){sur(function(){ambiance(f,t/1000)})});
}
/* canvas net sur écran dense */
L.fit=function(cv){
  var o={cv:cv,c:cv.getContext('2d'),w:0,h:0,dpr:1};
  function r(){var b=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1)*L.echelle();o.dpr=d;o.w=Math.max(10,b.width);o.h=Math.max(10,b.height);cv.width=Math.round(o.w*d);cv.height=Math.round(o.h*d)}
  o.r=r;fits.push(o);r();window.addEventListener('resize',r);if(window.ResizeObserver)new ResizeObserver(r).observe(cv.parentNode);
  o.begin=function(){o.c.setTransform(o.dpr,0,0,o.dpr,0,0);o.c.clearRect(0,0,o.w,o.h);return o.c};
  o.pos=function(ev){var b=cv.getBoundingClientRect();return{x:ev.clientX-b.left,y:ev.clientY-b.top}};
  return o;
};

/* ---------- Composants d'interface ---------- */
L.curseur=function(parent,o){
  var d=el('div','curs'),id='cu_'+o.id;
  d.innerHTML='<label for="'+id+'">'+o.label+'<span id="'+id+'v"></span></label><input type="range" id="'+id+'" min="'+o.min+'" max="'+o.max+'" step="'+(o.step||1)+'" value="'+o.val+'">'+(o.aide?'<small>'+o.aide+'</small>':'');
  parent.appendChild(d);
  var inp=d.querySelector('input'),sp=d.querySelector('span');
  function f(v){return o.fmt?o.fmt(+v):String(v)}
  function maj(){sp.textContent=f(inp.value)}
  inp.addEventListener('input',function(){maj();L.tic();L.petite();o.on&&o.on(+inp.value)});
  maj();
  return{get:function(){return +inp.value},set:function(v){inp.value=v;maj()},el:d,inp:inp};
};
L.barre=function(parent,o){
  var d=el('div','barre'),z='';
  (o.zones||[]).forEach(function(q){var a=(q[0]-o.min)/(o.max-o.min)*100,b=(q[1]-o.min)/(o.max-o.min)*100;z+='<div class="z '+q[2]+'" style="left:'+a+'%;width:'+(b-a)+'%"></div>'});
  d.innerHTML='<div class="t">'+o.label+'<span></span></div><div class="rail">'+z+'<div class="cur" style="left:0"></div></div>'+(o.aide?'<small>'+o.aide+'</small>':'');
  parent.appendChild(d);
  var cur=d.querySelector('.cur'),sp=d.querySelector('.t span');
  return{set:function(v){var p=L.clamp((v-o.min)/(o.max-o.min),0,1)*100;cur.style.left=p+'%';sp.textContent=o.fmt?o.fmt(v):Math.round(v)},el:d};
};
L.pourquoi=function(parent,items){
  items.forEach(function(it,i){
    var c=el('div','carte');
    c.innerHTML='<button>'+it.q+'</button><div class="corps">'+it.r+(it.src?'<em>Sources : '+it.src+'</em>':'')+'</div>';
    c.querySelector('button').addEventListener('click',function(){c.classList.toggle('on');snd.pop(.1,700);if(c.classList.contains('on'))L.fxe('trouve',innerWidth/2,innerHeight*.5)});
    parent.appendChild(c);
  });
};
L.toast=function(t,ms){var e=$('toast');if(!e)return;e.innerHTML=t;e.classList.add('on');clearTimeout(L._tt);L._tt=setTimeout(function(){e.classList.remove('on')},ms||3200)};
L.bilan=function(o){
  var v=$('voile');
  var h='<div class="boite"><h2>'+o.titre+'</h2><div class="etoiles">'+('★'.repeat(o.etoiles)+'☆'.repeat(3-o.etoiles))+'</div><table>';
  o.lignes.forEach(function(r){h+='<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>'});
  h+='</table><p class="doux">'+(o.texte||'')+'</p><div class="ligne"><button class="btn gros" id="bRej">Rejouer</button><button class="btn" id="bFerme">Continuer à explorer</button><a class="btn" href="index.html" style="text-decoration:none">Autres labos</a></div></div>';
  v.innerHTML=h;v.classList.add('on');L.fxVictoire&&L.fxVictoire();
  $('bRej').onclick=function(){v.classList.remove('on');o.rejouer&&o.rejouer()};
  $('bFerme').onclick=function(){v.classList.remove('on')};
};
L.fait=function(jeu,etoiles){var a=S.fait[jeu]||0;if(etoiles>a){S.fait[jeu]=etoiles;sauve()}};
L.fxVictoire=function(){L.fxe('victoire',innerWidth/2,innerHeight/2)};

/* ---------- Mise en page commune ---------- */
L.init=function(o){
  L.jeuId=o.jeu;
  initFx('labo-'+o.jeu);
  majLe();majSon();L.decorVivant();
  var bs=$('bSon');if(bs)bs.addEventListener('click',function(){S.snd=S.snd?0:1;armed=true;if(!S.snd)snd.silence();else ac();sauve();majSon()});
  var EC=['eclat','etoiles','poussiereOr'],ie=0,derEc=0;
  document.addEventListener('pointerdown',function(ev){armed=true;ac();var t=Date.now();if(t-derEc<140)return;derEc=t;L.fxj(EC[ie++%EC.length],ev.clientX||innerWidth/2,ev.clientY||innerHeight/2,.45);L.tic()},{once:false,passive:true});
  var tabs=document.querySelectorAll('.onglets button'),vols=document.querySelectorAll('.volet');
  tabs.forEach(function(b){b.addEventListener('click',function(){tabs.forEach(function(x){x.classList.toggle('on',x===b)});vols.forEach(function(v){v.classList.toggle('on',v.id===b.dataset.v)});snd.pop(.1,600)})});
  /* vitesse du temps */
  var vit=document.querySelectorAll('.vit button');
  vit.forEach(function(b){b.addEventListener('click',function(){vit.forEach(function(x){x.classList.toggle('on',x===b)});L.setVitesse(+b.dataset.v);o.onVitesse&&o.onVitesse(+b.dataset.v)})});
  /* mode */
  var mb=document.querySelectorAll('.mode button');
  function majMode(){mb.forEach(function(b){b.classList.toggle('on',b.dataset.m===S.mode)});o.onMode&&o.onMode(S.mode)}
  mb.forEach(function(b){b.addEventListener('click',function(){S.mode=b.dataset.m;sauve();majMode()})});
  majMode();
  document.addEventListener('visibilitychange',function(){if(document.hidden)snd.silence()});
  window.__labo={S:S};
};
/* petite icône de letchi rouge (le vrai, jamais le doré) */
L.letchiDessin=function(g,x,y,r){g.save();g.fillStyle='#d42a35';g.beginPath();g.ellipse(x,y,r,r*.95,0,0,7);g.fill();g.fillStyle='#9d1822';for(var i=0;i<7;i++){var a=i*.9+.3;g.beginPath();g.arc(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.5,r*.14,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(x-r*.32,y-r*.35,r*.3,r*.22,0,0,7);g.fill();g.restore()};
})();
