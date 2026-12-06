// Mode créateur de « Marcher sur l'île » : carte de l'île pour se transporter partout, vue dézoomée, panneau de création.
// Activé par ?createur=1 (retenu sur l'appareil) ou par trois touchers rapides sur l'encadré « Jour … ». Les créations sont gardées sur l'appareil.
// Rien ici ne modifie KwWalker ni KwFX : le déplacement passe par un lieu « virtuel » ajouté à host.geo.
export function startCreateur(c){
const {host,S,CR,art,T,KM,W,H,altM,gY,toast,getFX}=c;
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY='kwSurvieCreateur';
const px=x=>x/KM+W/2,pz=z=>z/KM+H/2;
// ---------- lieu virtuel pour se téléporter n'importe où ----------
let cible=[0,0];const geo0=host.geo;host.geo=id=>id==='__cr'?cible:geo0(id);
function aller(x,z){cible=[px(x),pz(z)];window.KwWalker.teleport('__cr');c.cacheReset();}
// ---------- création sauvegardée ----------
let n=0;
function persist(){try{localStorage.setItem(KEY,JSON.stringify({trees:CR.trees,ponds:CR.ponds,anim:CR.anim.filter(a=>!a.dead).map(a=>({id:a.id,kind:a.kind,x:a.x,z:a.z,hd:a.hd}))}));}catch(e){}}
try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');(o.trees||[]).forEach(t=>CR.trees.push(t));(o.ponds||[]).forEach(t=>CR.ponds.push(t));(o.anim||[]).forEach(t=>CR.anim.push(t));n=CR.trees.length+CR.ponds.length+CR.anim.length;}catch(e){}
// ---------- carte ----------
const NOMS=Object.keys(host.places).map(id=>({id,nom:id.replace(/-/g,' ').replace(/^(\w)/,m=>m.toUpperCase()),p:host.geo(id)}));
let terrain=null;
function fabriquerTerrain(){
 if(terrain)return terrain;const S2=2,w=W/S2,h=H/S2,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d'),im=g.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=host.land(i*S2,j*S2),o=(j*w+i)*4;let r,gg,b;
  if(a<=0){r=24;gg=88;b=140;}else{const t=clamp(a/3000,0,1);
   if(a<80){r=190;gg=200;b=120;}else if(a<800){r=70+t*120;gg=140-t*20;b=60;}else if(a<2000){r=120+t*60;gg=110;b=70;}else{r=150+t*80;gg=140+t*80;b=130+t*90;}
   const l=host.land(i*S2+2,j*S2-2);const sh=clamp((a-l)/40,-.3,.3);r*=1+sh;gg*=1+sh;b*=1+sh;}
  im.data[o]=r;im.data[o+1]=gg;im.data[o+2]=b;im.data[o+3]=255;}
 g.putImageData(im,0,0);terrain=cv;return cv;}
let mapEl=null,view={s:1,x:0,y:0},mark=null,cvs=null,ctx2=null;
function dessiner(){
 if(!cvs)return;const w=cvs.width,h=cvs.height;ctx2.fillStyle='#0b2236';ctx2.fillRect(0,0,w,h);ctx2.imageSmoothingEnabled=true;
 const T0=fabriquerTerrain(),k=view.s;ctx2.save();ctx2.translate(view.x,view.y);ctx2.scale(k*w/W,k*w/W);ctx2.drawImage(T0,0,0,W,H);
 // éléments créés
 ctx2.fillStyle='#ffd24a';for(const t of CR.trees){ctx2.beginPath();ctx2.arc(px(t.x),pz(t.z),4/k*W/w*2,0,7);ctx2.fill();}
 ctx2.fillStyle='#4fc3ff';for(const t of CR.ponds){ctx2.beginPath();ctx2.arc(px(t.x),pz(t.z),4/k*W/w*2,0,7);ctx2.fill();}
 ctx2.fillStyle='#ff7a5a';for(const t of CR.anim){if(t.dead)continue;ctx2.beginPath();ctx2.arc(px(t.x),pz(t.z),4/k*W/w*2,0,7);ctx2.fill();}
 // noms de lieux
 const fs=Math.max(8,13/k)*W/w,fz=clamp(k,.6,3);ctx2.font=`600 ${fs}px system-ui`;ctx2.textAlign='center';ctx2.lineWidth=fs/5;
 for(const l of NOMS){if(k<1.6&&!/^(saint-denis|saint-pierre|saint-paul|saint-benoit|volcan|cilaos|salazie|le-tampon)$/.test(l.id))continue;ctx2.strokeStyle='#0b2236';ctx2.strokeText(l.nom,l.p[0],l.p[1]-6*W/w/k*1.2);ctx2.fillStyle='#fff';ctx2.fillText(l.nom,l.p[0],l.p[1]-6*W/w/k*1.2);ctx2.beginPath();ctx2.arc(l.p[0],l.p[1],2.5*W/w/k*1.5,0,7);ctx2.fill();}
 // joueur
 const p=window.KwWalker.state();ctx2.fillStyle='#e23b3b';ctx2.strokeStyle='#fff';ctx2.lineWidth=3*W/w/k;ctx2.beginPath();ctx2.arc(px(p.x),pz(p.z),7*W/w/k,0,7);ctx2.fill();ctx2.stroke();
 if(mark){ctx2.strokeStyle='#fff3a0';ctx2.lineWidth=3*W/w/k;ctx2.beginPath();ctx2.arc(mark[0],mark[1],11*W/w/k,0,7);ctx2.moveTo(mark[0]-16*W/w/k,mark[1]);ctx2.lineTo(mark[0]+16*W/w/k,mark[1]);ctx2.moveTo(mark[0],mark[1]-16*W/w/k);ctx2.lineTo(mark[0],mark[1]+16*W/w/k);ctx2.stroke();}
 ctx2.restore();
 const info=$('crmi');if(info){if(mark){const a=Math.round(host.land(mark[0],mark[1]));info.textContent=a<=0?'En mer : le point sera ramené sur la côte':`Altitude ${a} m · ${a<60?'littoral':a<1100?'forêt':a<2000?'hauts':'sommets'}`;}else info.textContent='Touche la carte pour choisir un point';}
}
function ajuster(){if(!cvs)return;const r=cvs.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cvs.width=Math.round(r.width*d);cvs.height=Math.round(r.height*d);fit();dessiner();}
function fit(){const w=cvs.width,h=cvs.height,sc=Math.min(w/W,h/H)*1.0;view.s=sc*W/w;view.x=(w-W*sc)/2;view.y=(h-H*sc)/2;}
function ouvrirCarte(){
 if(mapEl)return;mapEl=document.createElement('div');mapEl.id='crmap';
 mapEl.innerHTML=`<div class="crh"><b>🗺 Carte de l'île</b><span id="crmi"></span><button id="crgo" class="pri">Y aller</button><select id="crlieu"><option value="">Lieux…</option>${NOMS.map(l=>`<option value="${l.id}">${l.nom}</option>`).join('')}</select><button id="crx">✕</button></div><canvas id="crcv"></canvas>`;
 $('sv').appendChild(mapEl);cvs=$('crcv');ctx2=cvs.getContext('2d');ajuster();
 let ptrs=new Map(),last=null,moved=0,pinch=0;
 const toMap=(ex,ey)=>{const r=cvs.getBoundingClientRect(),d=cvs.width/r.width,sc=view.s*cvs.width/W;return[((ex-r.left)*d-view.x)/sc,((ey-r.top)*d-view.y)/sc];};
 const zoomAt=(ex,ey,f)=>{const r=cvs.getBoundingClientRect(),d=cvs.width/r.width,mx=(ex-r.left)*d,my=(ey-r.top)*d,k0=view.s,k1=clamp(k0*f,fit0(),fit0()*14);view.x=mx-(mx-view.x)*k1/k0;view.y=my-(my-view.y)*k1/k0;view.s=k1;};
 const fit0=()=>Math.min(cvs.width/W,cvs.height/H)*W/cvs.width;
 cvs.onpointerdown=e=>{cvs.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved=0;last=[e.clientX,e.clientY];};
 cvs.onpointermove=e=>{if(!ptrs.has(e.pointerId))return;const o=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===2){const [a,b]=[...ptrs.values()],dd=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,dd/pinch);pinch=dd;moved=99;}
  else{const d=cvs.width/cvs.getBoundingClientRect().width;view.x+=(e.clientX-o[0])*d;view.y+=(e.clientY-o[1])*d;moved+=Math.abs(e.clientX-o[0])+Math.abs(e.clientY-o[1]);}dessiner();};
 cvs.onpointerup=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=0;if(moved<8&&ptrs.size===0){mark=toMap(e.clientX,e.clientY);dessiner();}};
 cvs.onwheel=e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.25:.8);dessiner();};
 $('crx').onclick=fermerCarte;
 $('crlieu').onchange=e=>{const l=NOMS.find(q=>q.id===e.target.value);if(l){mark=[l.p[0],l.p[1]];dessiner();}};
 $('crgo').onclick=()=>{if(!mark){toast('Choisis d\'abord un point sur la carte.');return;}aller((mark[0]-W/2)*KM,(mark[1]-H/2)*KM);fermerCarte();toast('Te voilà sur place.');};
 addEventListener('resize',ajuster);}
function fermerCarte(){if(!mapEl)return;removeEventListener('resize',ajuster);mapEl.remove();mapEl=null;cvs=null;}
// ---------- vue dézoomée ----------
function vue(v){ // v : 0 (normale) .. 100 (très haut), échelle logarithmique de 4,8 à 7000
 const dist=4.8*Math.pow(7000/4.8,v/100),elev=v<8?.3:Math.min(1.45,.3+v/100*1.3);
 window.KwWalker.setCamera(undefined,elev,dist);CR.far=v>5;return Math.round(dist);}
// ---------- panneau ----------
const css=document.createElement('style');
css.textContent=`#crmap{position:fixed;inset:0;background:#0b2236;display:flex;flex-direction:column;pointer-events:auto;z-index:5}
#crmap .crh{display:flex;gap:6px;align-items:center;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 8px calc(10px + env(safe-area-inset-left));background:#102b36;flex-wrap:wrap}
#crmap .crh b{white-space:nowrap}#crmap .crh span{flex:1 1 140px;font-weight:500;opacity:.9;font-size:12px}
#crmap button,#crmap select,#svcr button,#svcr select{pointer-events:auto;touch-action:manipulation;border:0;border-radius:10px;background:#e8f0e9;color:#173b38;font:700 13px system-ui,sans-serif;padding:8px 12px;min-height:40px}
#crmap .pri,#svcr .pri{background:#2f8a6a;color:#fff}#crcv{flex:1;width:100%;touch-action:none;min-height:0}
#svcr{position:fixed;z-index:4;background:#102b36f2;border:1px solid #ffffff2e;border-radius:16px;box-shadow:0 12px 34px #0008;pointer-events:auto;display:flex;flex-direction:column;overflow:hidden;color:#eef6ef;font:600 13px system-ui,sans-serif;
 left:calc(10px + env(safe-area-inset-left));top:calc(156px + env(safe-area-inset-top));width:min(330px,calc(100vw - 100px));bottom:calc(10px + env(safe-area-inset-bottom))}
@media (orientation:portrait){#svcr{left:calc(8px + env(safe-area-inset-left));right:calc(8px + env(safe-area-inset-right));width:auto;top:auto;bottom:calc(8px + env(safe-area-inset-bottom));height:46vh}}
#svcr .tb{display:flex;gap:4px;padding:6px;background:#0c2029}#svcr .tb button{flex:1;padding:6px 2px;font-size:12px;white-space:nowrap;background:#ffffff18;color:#eef6ef}#svcr .tb button.on{background:#2f8a6a}
#svcr .bd{flex:1;overflow:auto;padding:8px 10px;-webkit-overflow-scrolling:touch}#svcr .rw{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #ffffff14}
#svcr .rw label{flex:1;min-width:0}#svcr input[type=range]{flex:1.4;min-width:90px}#svcr .bt{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0}
#svcr h3{margin:8px 0 2px;font-size:12px;opacity:.75;text-transform:uppercase;letter-spacing:.04em}#svcr .tb .x{flex:0 0 40px;background:#ffffff30}`;
document.head.appendChild(css);
let panel=null,tab='monde';
const OBJETS=[['tortue','🐢 Tortue géante'],['solitaire','🐦 Solitaire'],['oiseau','🐦 Oiseau bleu'],['palmiste','🌴 Palmiste'],['latanier','🌿 Latanier'],['tamarin','🌳 Tamarin des Hauts'],['arbre','🌲 Arbre de forêt'],['mare','💧 Mare']];
const METEOS=[['','Automatique'],['soleil','Beau temps'],['pluie','Pluie'],['orage','Orage']];
function front(d=.004){host.c.getWorldDirection(c.V);const hl=Math.hypot(c.V.x,c.V.z)||1,p=window.KwWalker.state();return[p.x+c.V.x/hl*d,p.z+c.V.z/hl*d];}
function poser(k,x,z){
 if(altM(x,z)<=3&&k!=='mare'){toast('Pose plutôt sur la terre.');return false;}
 if(['tortue','solitaire','oiseau'].includes(k)){const e={id:'cr'+Date.now()+(n++),kind:k,x,z,hd:Math.random()*6.28};CR.anim.push(e);c.addAnimal(e);}
 else if(k==='mare')CR.ponds.push({id:'cm'+Date.now()+(n++),x,z,r:.0028});
 else CR.trees.push({t:k,x,z,sz:1,rot:Math.random()*6.28,c:Math.random()});
 persist();c.refresh();return true;}
function rangee(lab,id,min,max,val,step,fmt,fn){return `<div class="rw"><label>${lab} <b id="${id}v">${fmt(val)}</b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;}
function contenu(){
 const p=window.KwWalker.state();
 if(tab==='monde'){const h=(S.min/60)%24;return `<h3>Temps</h3>${rangee('Heure','crh',0,23.9,h,.1,v=>Math.floor(v)+' h '+String(Math.floor((v%1)*60)).padStart(2,'0'),null)}
  <div class="rw"><label>Vitesse du temps</label><select id="crtm">${[[0,'Arrêté'],[1,'Normal'],[4,'×4'],[12,'×12'],[40,'×40']].map(([v,t])=>`<option value="${v}"${CR.tm===v?' selected':''}>${t}</option>`).join('')}</select></div>
  <div class="rw"><label>Météo</label><select id="crmet">${METEOS.map(([v,t])=>`<option value="${v}"${(CR.meteo||'')===v?' selected':''}>${t}</option>`).join('')}</select></div>
  <h3>Île</h3>${rangee('Équilibre','crbal',0,100,Math.round(S.bal),1,v=>Math.round(v),null)}${rangee('Densité des animaux','cram',0,4,CR.am,.25,v=>'×'+v,null)}
  <div class="bt"><button id="crreg">Régénérer les animaux</button></div>`;}
 if(tab==='joueur'){return `<h3>Vue</h3>${rangee('Hauteur de vue','crvue',0,100,c.vue,1,v=>v<5?'normale':Math.round(4.8*Math.pow(7000/4.8,v/100))+' m',null)}
  <div class="bt"><button id="crcarte" class="pri">🗺 Carte de l'île</button></div>
  <h3>Joueur</h3><div class="rw"><label>Invincible (besoins gardés)</label><input type="checkbox" id="crinv"${CR.inv?' checked':''}></div>
  <div class="bt"><button id="crfull">Besoins au maximum</button><button id="crsac">+10 au sac</button></div>
  <div class="rw"><label>Personnage</label><select id="crwho"><option value="homme">Homme</option><option value="femme">Femme</option></select></div>
  <div class="rw"><label>Peau</label><select id="crskin">${[0,1,2,3,4,5].map(i=>`<option value="${i}">Teinte ${i+1}</option>`).join('')}</select></div>
  <h3>Gestes (articulations)</h3><div class="bt">${art.gestes.map(g=>`<button data-g="${g}">${g}</button>`).join('')}</div>`;}
 if(tab==='placer'){return `<h3>Poser devant toi</h3><div class="bt">${OBJETS.map(([k,t])=>`<button data-p="${k}">${t}</button>`).join('')}</div>
  <h3>Poser sur la carte</h3><div class="bt"><button id="crpm">Choisir un point sur la carte</button></div>
  <p style="opacity:.8;margin:6px 0">${CR.trees.length} arbres · ${CR.ponds.length} mares · ${CR.anim.filter(a=>!a.dead).length} animaux posés</p>
  <div class="bt"><button id="crclr">Tout effacer</button></div>`;}
 return `<h3>Équipement</h3><div class="bt"><button id="crfeu">🔥 Feu ici</button><button id="crabri">🛖 Abri ici</button></div>
  <h3>Carnet</h3><div class="bt"><button id="crcarn">Tout débloquer</button></div>
  <p style="opacity:.8">Position : ${Math.round(host.land(px(p.x),pz(p.z)))} m d'altitude.</p>`;}
let poserCarte=null;
function monter(){
 if(!panel)return;const bd=panel.querySelector('.bd'),top=bd.scrollTop;bd.innerHTML=contenu();bd.scrollTop=top;
 panel.querySelectorAll('.tb button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
 const R=(id,fn)=>{const e=$(id);if(e)e.oninput=e.onchange=()=>fn(e);};
 R('crh',e=>{const h=+e.value,d=Math.floor(S.min/1440);S.min=d*1440+h*60;$('crhv').textContent=Math.floor(h)+' h '+String(Math.floor((h%1)*60)).padStart(2,'0');});
 R('crtm',e=>{CR.tm=+e.value;});R('crmet',e=>{CR.meteo=e.value||null;});
 R('crbal',e=>{S.bal=+e.value;$('crbalv').textContent=e.value;});R('cram',e=>{CR.am=+e.value;$('cramv').textContent='×'+e.value;});
 const b=(id,fn)=>{const e=$(id);if(e)e.onclick=fn;};
 b('crreg',()=>{c.regen();toast('Animaux régénérés.');});
 R('crvue',e=>{c.vue=+e.value;const d=vue(c.vue);$('crvuev').textContent=c.vue<5?'normale':d+' m';});
 b('crcarte',ouvrirCarte);
 R('crinv',e=>{CR.inv=e.checked;});
 b('crfull',()=>{S.soif=S.faim=S.energie=S.vie=100;toast('Besoins au maximum.');});
 b('crsac',()=>{for(const k in S.inv)S.inv[k]=Math.min(30,S.inv[k]+10);toast('+10 de chaque au sac.');});
 R('crwho',e=>{try{window.KwWalker.setCharacter(e.value);}catch(x){}});R('crskin',e=>{try{window.KwWalker.setSkin(+e.value);}catch(x){}});
 panel.querySelectorAll('[data-g]').forEach(e=>e.onclick=()=>art.jouer(e.dataset.g));
 panel.querySelectorAll('[data-p]').forEach(e=>e.onclick=()=>{const [x,z]=front();if(poser(e.dataset.p,x,z))toast('Posé devant toi.');monter();});
 b('crpm',()=>{ouvrirCarte();toast('Choisis un point puis « Y aller » ou ferme la carte et utilise Poser.');});
 b('crclr',()=>{CR.trees.length=0;CR.ponds.length=0;CR.anim.forEach(a=>a.dead=true);CR.anim.length=0;c.removeAnimals();persist();c.refresh();monter();toast('Créations effacées.');});
 b('crfeu',()=>{S.inv.bois=Math.max(S.inv.bois,3);window.KwSurvie.craft('feu');});
 b('crabri',()=>{S.inv.bois=Math.max(S.inv.bois,4);S.inv.feuille=Math.max(S.inv.feuille,4);window.KwSurvie.craft('abri');});
 b('crcarn',()=>{c.unlockAll();toast('Carnet complet.');});
}
function ouvrirPanneau(){
 if(panel){panel.remove();panel=null;$('sbcr')&&$('sbcr').classList.remove('on');return;}
 panel=document.createElement('div');panel.id='svcr';
 panel.innerHTML=`<div class="tb"><button data-t="monde">🌍 Monde</button><button data-t="joueur">🧍 Joueur</button><button data-t="placer">🧱 Poser</button><button data-t="outils">🛠 Outils</button><button class="x" id="crclose">✕</button></div><div class="bd"></div>`;
 $('sv').appendChild(panel);panel.querySelectorAll('.tb button').forEach(e=>e.onclick=()=>{tab=e.dataset.t;monter();});$('crclose').onclick=ouvrirPanneau;
 $('sbcr')&&$('sbcr').classList.add('on');monter();}
// ---------- bouton ----------
function bouton(){
 if($('sbcr'))return;const bt=document.createElement('button');bt.id='sbcr';bt.innerHTML='<em>🛠</em>Créer';$('svr').appendChild(bt);bt.onclick=ouvrirPanneau;
 const bm=document.createElement('button');bm.id='sbmap';bm.innerHTML='<em>🗺</em>Carte';$('svr').appendChild(bm);bm.onclick=ouvrirCarte;}
function activer(v=true){CR.on=v;try{localStorage.setItem('kwCreateur',v?'1':'0');}catch(e){}if(v){bouton();toast('Mode créateur activé.');}else{$('sbcr')&&$('sbcr').remove();$('sbmap')&&$('sbmap').remove();if(panel)ouvrirPanneau();fermerCarte();CR.inv=false;CR.tm=1;CR.meteo=null;CR.am=1;vue(0);}}
// trois touchers rapides sur l'encadré « Jour … » : active ou coupe le mode
let taps=[];$('svt').style.pointerEvents='auto';$('svt').addEventListener('pointerdown',()=>{const t=performance.now();taps=taps.filter(x=>t-x<900);taps.push(t);if(taps.length>=3){taps=[];activer(!CR.on);}});
let on=false;try{on=/[?&]createur(=1)?(&|$)/.test(location.search)||localStorage.getItem('kwCreateur')==='1';}catch(e){}
c.vue=0;if(on){CR.on=true;bouton();}
return{activer,ouvrirCarte,aller,vue,poser,panneau:ouvrirPanneau};
}
