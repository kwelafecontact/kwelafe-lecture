/* Aides communes aux labos 5 à 8 (sel, vanille, rhum, vétiver). Complète labo.js sans le modifier. */
(function(){
'use strict';
var L=window.Labo;
L.rr=function(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
L.fond=function(c,w,h,a,b){var g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h)};
L.etiq=function(c,t,x,y,col){c.fillStyle=col||'#fff';c.font='600 12.5px system-ui';c.textAlign='center';c.fillText(t,x,y);c.textAlign='left'};
L.seed=function(s){return function(){s=(s*16807)%2147483647;return s/2147483647}};
/* navigation par étapes : boutons #etapes button[data-e], #bPrec, #bSuiv, blocs #e1..#eN */
L.wizard=function(n,onGo){
  var cur=1,self={};
  function go(k){cur=L.clamp(k,1,n);for(var i=1;i<=n;i++){var e=L.$('e'+i);if(e)e.style.display=i===cur?'block':'none'}
    document.querySelectorAll('#etapes button').forEach(function(b){b.classList.toggle('on',+b.dataset.e===cur)});
    var p=L.$('bPrec'),s=L.$('bSuiv');if(p)p.disabled=cur===1;if(s)s.disabled=cur===n;
    L.snd.pop(.1,650);L.fxe('trouve',innerWidth/2,innerHeight*.4);L.sonEtape&&L.sonEtape(cur);onGo&&onGo(cur)}
  document.querySelectorAll('#etapes button').forEach(function(b){b.addEventListener('click',function(){go(+b.dataset.e)})});
  var p=L.$('bPrec'),s=L.$('bSuiv');if(p)p.onclick=function(){go(cur-1)};if(s)s.onclick=function(){go(cur+1)};
  self.go=go;self.cur=function(){return cur};return self;
};
/* étoiles + letchis : une seule fois par étoile gagnée, 3 par étoile en « Mi rode problèm », 2 au total sinon */
L.gagner=function(jeu,et,raison){
  var K='kwpay_'+jeu,prev=0;try{prev=+localStorage.getItem(K)||0}catch(e){}
  L.fait(jeu,et);
  if(et>prev){var pb=L.modeProbleme(),gain=pb?(et-prev)*3:(prev?0:2);
    try{localStorage.setItem(K,String(et))}catch(e){}
    if(gain>0){L.letchis(gain,'labo-'+jeu,raison||'bien joué');L.fxVictoire();if(!L.snd.etoile())L.snd.jingle();L.fxCentre('confettis',.7);L.celebre&&L.celebre()}}
};
L.tuilesEtoiles=function(et){return '<div class="etoiles">'+('★'.repeat(et)+'☆'.repeat(3-et))+'</div>'};

/* ---------- Faune de La Réunion : petit animal dans un coin de la scène (dessin procédural) ---------- */
var FAITS={
 paille:['Paille-en-queue (phaéton à bec jaune)','Plumage blanc, petit masque noir devant l\'œil, deux très longs filets à la queue, bec jaune vif. Envergure de 90 à 95 cm.'],
 tectec:['Tec-tec (tarier de La Réunion)','Petit oiseau endémique de 12 à 13 cm. Le mâle a la tête noire et un sourcil blanc. Son cri « tec-tec » lui a donné son nom.'],
 tchitrec:['Tchitrec des Mascareignes (oiseau la Vierge)','Dos roux, ventre gris clair, bec bleu à pointe noire. Cet oiseau de forêt est le célèbre « oiseau la Vierge ».'],
 blanc:['Oiseau blanc (zostérops de Bourbon)','Endémique de La Réunion. Son plumage va du gris au brun selon les individus et son croupion est blanc.'],
 gecko:['Gecko vert de Bourbon','Vert avec de petites taches rouges, il se nourrit d\'insectes, de fruits et de nectar. Il est classé « en danger ».'],
 papangue:['Papangue (busard de Maillard)','Le seul rapace qui niche à La Réunion, endémique et protégé. Le mâle est noir, blanc et gris, avec des pattes jaunes.']
};
L.faune=function(sp){
  setTimeout(function(){
    var cvEl=document.getElementById('cv');if(!cvEl)return;var c=cvEl.getContext('2d'),pos={x:0,y:0,r:0},t0=performance.now();
    function bec(c,x,y,s,col){c.fillStyle=col;c.beginPath();c.moveTo(x,y-2*s);c.lineTo(x+7*s,y);c.lineTo(x,y+2*s);c.closePath();c.fill()}
    function branche(c,x,y,len){c.strokeStyle='#5a3a1a';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x-len*.1,y);c.quadraticCurveTo(x+len*.5,y-3,x+len,y+2);c.stroke();c.strokeStyle='#3f7a35';c.lineWidth=2;c.beginPath();c.moveTo(x+len*.4,y);c.lineTo(x+len*.5,y-14);c.stroke();c.fillStyle='#4a9a3a';c.beginPath();c.ellipse(x+len*.52,y-16,7,4,-.6,0,7);c.fill()}
    function perche(c,x,y,s,t,kind){ /* oiseau posé qui regarde à droite */
      var bob=Math.sin(t*3)*(kind==='tectec'?1.6:.8)*s;c.save();c.translate(x,y+bob);c.scale(s,s);
      if(kind==='tectec'){c.fillStyle='#3a2a20';c.beginPath();c.ellipse(0,-9,10,8,.2,0,7);c.fill();c.fillStyle='#d8884a';c.beginPath();c.ellipse(2,-6,7,6,0,0,7);c.fill();c.fillStyle='#17140f';c.beginPath();c.arc(6,-16,6,0,7);c.fill();c.fillStyle='#fff';c.fillRect(2,-20,9,2);c.fillStyle='#fff';c.beginPath();c.arc(8,-16,1.2,0,7);c.fill();bec(c,11,-15,.7,'#222');c.strokeStyle='#3a2a20';c.lineWidth=2;c.beginPath();c.moveTo(-8,-6);c.lineTo(-17,-3+Math.sin(t*5)*1.5);c.stroke()}
      else if(kind==='tchitrec'){c.fillStyle='#8a8f96';c.beginPath();c.ellipse(1,-9,10,8,.1,0,7);c.fill();c.fillStyle='#c8602a';c.beginPath();c.ellipse(-2,-12,9,5,.2,0,7);c.fill();c.fillStyle='#202840';c.beginPath();c.arc(6,-19,6.5,0,7);c.fill();c.beginPath();c.moveTo(1,-22);c.lineTo(-3,-29);c.lineTo(5,-24);c.fill();c.fillStyle='#2a6ad0';c.beginPath();c.arc(8,-19,2.4,0,7);c.stroke();bec(c,12,-18,.8,'#3a7ae0');c.strokeStyle='#c8602a';c.lineWidth=4;c.beginPath();c.moveTo(-9,-8);c.lineTo(-24,-2+Math.sin(t*3)*2);c.stroke()}
      else{c.fillStyle='#8a7560';c.beginPath();c.ellipse(0,-8,8,7,.2,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(-6,-9,2.5,0,7);c.fill();c.fillStyle='#7a6a58';c.beginPath();c.arc(5,-14,5,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(7,-14,1.1,0,7);c.fill();bec(c,10,-13,.6,'#444');c.strokeStyle='#6a5a48';c.lineWidth=2;c.beginPath();c.moveTo(-6,-6);c.lineTo(-13,-2);c.stroke()}
      c.restore()}
    function gecko(c,x,y,s,t){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#5ab04a';c.beginPath();c.ellipse(0,-5,16,5,0,0,7);c.fill();c.beginPath();c.ellipse(15,-6,7,5,0,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(18,-8,1.3,0,7);c.fill();c.fillStyle='#d03a2a';for(var i=0;i<7;i++){c.beginPath();c.arc(-12+i*4+(i>4?2:0),-8+(i%2)*2,1.1-(i>3?.4:0),0,7);c.fill()}c.strokeStyle='#3a9a8a';c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(-15,-5);c.quadraticCurveTo(-27,-1+Math.sin(t*2)*3,-33,-8+Math.sin(t*2.4)*4);c.stroke();c.strokeStyle='#4a9a3a';c.lineWidth=2;for(var k=0;k<2;k++){c.beginPath();c.moveTo(-5+k*14,-2);c.lineTo(-7+k*14,3);c.moveTo(-3+k*14,-2);c.lineTo(-1+k*14,3);c.stroke()}if(Math.sin(t*1.3)>.92){c.strokeStyle='#e86a8a';c.lineWidth=1.5;c.beginPath();c.moveTo(21,-6);c.lineTo(27,-6);c.stroke()}c.restore()}
    function vole(c,x,y,s,t,kind,dir){c.save();c.translate(x,y);c.scale(dir*s,s);var fl=Math.sin(t*(kind==='papangue'?2:9));
      if(kind==='paille'){c.shadowColor='rgba(40,60,80,.55)';c.shadowBlur=5;c.strokeStyle='#fff';c.lineWidth=1.6;c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(-40,8+fl*2,-70,4+fl*3);c.moveTo(-10,0);c.quadraticCurveTo(-36,12,-64,10+fl*2);c.stroke();c.fillStyle='#fff';c.beginPath();c.ellipse(0,0,15,5,0,0,7);c.fill();c.beginPath();c.ellipse(13,-1,6,4,0,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.ellipse(15,-2,3,1,-.3,0,7);c.fill();bec(c,18,-.5,.9,'#ffc000');c.fillStyle='#fff';c.strokeStyle='#cfd4d8';c.lineWidth=.8;c.beginPath();c.moveTo(-3,-1);c.quadraticCurveTo(-4,-20-fl*14,-22,-24-fl*16);c.quadraticCurveTo(-14,-10,-12,0);c.closePath();c.fill();c.stroke();c.fillStyle='#161616';c.fillRect(-12,-9-fl*5,8,3)}
      else{ /* papangue */c.fillStyle='#2a2a30';c.beginPath();c.ellipse(0,0,12,4,0,0,7);c.fill();c.beginPath();c.ellipse(11,-1,4,3,0,0,7);c.fill();c.fillStyle='#e8e8e8';c.beginPath();c.ellipse(6,1,5,2,0,0,7);c.fill();c.fillStyle='#8a8f96';c.beginPath();c.moveTo(-2,-1);c.quadraticCurveTo(-10,-22-fl*4,-30,-16-fl*3);c.quadraticCurveTo(-18,-6,-10,2);c.closePath();c.fill();c.beginPath();c.moveTo(2,1);c.quadraticCurveTo(-4,22+fl*3,-26,20+fl*3);c.quadraticCurveTo(-16,8,-8,2);c.closePath();c.fill();c.fillStyle='#161616';c.beginPath();c.moveTo(-30,-16-fl*3);c.lineTo(-36,-17-fl*3);c.lineTo(-24,-9);c.fill();c.fillStyle='#e8c030';c.fillRect(-4,5,2,6);c.fillRect(1,5,2,6);c.fillStyle='#8a8f96';c.beginPath();c.moveTo(-10,0);c.lineTo(-24,3);c.lineTo(-24,-3);c.closePath();c.fill()}
      c.restore()}
    function dessin(){var w=cvEl.clientWidth,h=cvEl.clientHeight;if(w<50)return;var t=(performance.now()-t0)/1000,s=Math.max(.8,Math.min(1.5,Math.min(w,h)/420));
      var vols=(sp==='paille'||sp==='papangue');
      if(vols){var per=sp==='papangue'?44:34,k=(t%per)/per,x=w*(1.15-1.4*k);var y=h*(.24+.06*Math.sin(t*(sp==='papangue'?.6:.9)))+(sp==='paille'?Math.sin(t*3)*5:0);vole(c,x,y,s*(sp==='papangue'?1.6:1.6),t,sp,1);pos={x:x,y:y,r:34*s}}
      else if(sp==='gecko'){var bx=w*.03,by=h*.25;branche(c,bx,by,w*.15);var gx=bx+w*.07+Math.sin(t*.25)*w*.03;gecko(c,gx,by-3,s*1.5,t);pos={x:gx,y:by-10,r:30*s}}
      else{var bx2=w*.03,by2=h*.25,per2=30,k2=t%per2;branche(c,bx2,by2,w*.14);var px=bx2+w*.05;
        if(k2>22&&k2<26){var f=(k2-22)/4;px=bx2+w*.05+f*w*.9;vole(c,px,by2-30-Math.sin(f*Math.PI)*40,s*1.1,t,'paille',1);pos={x:px,y:by2-30,r:30*s}}
        else{perche(c,px,by2,s*1.6,t,sp);pos={x:px,y:by2-16*s,r:24*s}}}}
    L.loop(null,dessin);
    cvEl.addEventListener('pointerdown',function(ev){var b=cvEl.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top;if(Math.hypot(x-pos.x,y-pos.y)<pos.r&&FAITS[sp]){L.toast('🐦 '+FAITS[sp][0]+' : '+FAITS[sp][1],6000);L.snd.pop(.15,900)}});
  },0)};
})();
(function(){
var L=window.Labo;
/* Bruitages ElevenLabs par étape (jeu -> étape -> [fichier, volume, boucle]) : sans voix, coupés au changement d'étape */
var SONS={cari:{1:['pilon',.5],2:['melange',.35,1],3:['mijotage',.3,1],4:['mijotage',.35,1]},chocolat:{1:['cueillette',.5],2:['torrefaction',.35,1],3:['broyage',.35,1],4:['broyage',.3,1]},bonbonspiments:{1:['versement',.5],2:['broyage',.35,1],3:['melange',.35,1],4:['friture',.4,1]},
 arrange:{1:['versement',.5],2:['cueillette',.5],3:['fermentation',.25,1]},jus:{1:['cueillette',.5],2:['presse',.4,1],3:['versement',.5]},
 samoussas:{3:['pliage',.6],4:['friture',.4,1]},bouchons:{3:['pliage',.6],4:['vapeur',.35,1]},rougail:{4:['mijotage',.3,1]},
 confiture:{3:['mijotage',.3,1]},achards:{2:['mijotage',.3,1]},liqueur:{4:['versement',.5]},tisane:{3:['versement',.5]},
 vanille:{1:['cueillette',.5],2:['versement',.5],3:['vapeur',.3,1],4:['sechage',.3,1]},
 rhum:{2:['fermentation',.3,1],3:['vapeur',.35,1]},
 vetiver:{1:['cueillette',.5],2:['vapeur',.35,1]},
 curcuma:{1:['cueillette',.5],2:['mijotage',.3,1],3:['sechage',.3,1],4:['broyage',.35,1]},
 bois:{2:['scie',.4,1],3:['sechage',.25,1]},
 savon:{3:['melange',.4,1]},
 the:{1:['cueillette',.5],2:['sechage',.25,1],4:['sechage',.25,1]},
 vin:{1:['cueillette',.5],2:['presse',.35,1],3:['fermentation',.3,1]},
 biere:{2:['melange',.35,1],4:['fermentation',.3,1]},
 coco:{2:['mijotage',.3,1],3:['melange',.3,1]},
 cafe:{1:['cueillette',.5],2:['sechage',.3,1],3:['torrefaction',.35,1]},
 canne:{1:['presse',.35,1],3:['vapeur',.3,1],4:['mijotage',.3,1]},
 miel:{1:['abeilles',.3,1],3:['versement',.5]}};
L.sonEtape=function(k){var d=SONS[L.jeuId],e=d&&d[k];L.snd.precharge();L.snd.coupe();if(e)L.snd.fichier(e[0],e[1],e[2])};
/* Labos sans assistant d'étapes : cafe, canne, miel (boutons #etapes) et géranium (Démarrer / Stop) */
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('#etapes button[data-e]');
 if(b&&!L.wizardActif&&{cafe:1,canne:1,miel:1}[L.jeuId])L.sonEtape(+b.getAttribute('data-e'));
 if(L.jeuId==='sel'&&!L._selSon){L._selSon=1;L.snd.precharge();L.snd.fichier('sechage',.2,1)}
 var g=ev.target.closest&&ev.target.closest('#bStart,#bStop');
 if(g&&L.jeuId==='geranium'){L.snd.precharge();L.snd.coupe();if(g.id==='bStart')L.snd.fichier('vapeur',.3,1)}},true);
})();
