// Le bruit du marché couvert de Mamoudzou : un brouhaha où aucune parole ne se comprend, et quatre gestes d'étal (couteau, cagette, étoffe, bassine) entendus de là où ils se font.
// Bruitages fabriqués (outils/carte-mayotte/sons/ranger.py), jamais présentés comme un enregistrement du vrai marché.
// Rien ne se charge ni ne joue avant un toucher. À pied dans la halle seulement : sous le préau le son baisse, dehors il se coupe, et le lecteur s'arrête pour ne rien coûter.
const DOU={couteau:/^comptoir$/,cagette:/^etal$/,etoffe:/^(tissus|habits|tapis)/,bassine:/^bassines$/};
export function creerBruit({plan,rond,regle,base='sons/'}){
  const LIEUX=plan.pose.map(([n,x,y])=>{const g=Object.keys(DOU).find(k=>DOU[k].test(n));return g?{g,x,y}:null}).filter(Boolean),E={joues:{},cible:0,abri:0};
  let c=null,g=null,B={},pret=null,voulu=true,touche=false,dehors=0,suite=2.5;try{voulu=localStorage.getItem('kw_mayotte_son')!=='0'}catch(e){}
  // le brouhaha se referme sur lui-même : sa fin est fondue dans son début
  function boucle(b){const f=2*b.sampleRate|0,n=b.length-f,o=c.createBuffer(1,n,b.sampleRate),a=b.getChannelData(0),d=o.getChannelData(0);d.set(a.subarray(0,n));for(let i=0;i<f;i++){const u=i/f*Math.PI/2;d[i]=a[i]*Math.sin(u)+a[n+i]*Math.cos(u)}return o}
  async function charger(){const lire=async n=>{const r=await fetch(base+n+'.mp3');if(!r.ok)throw new Error(n+' : '+r.status);return c.decodeAudioData(await r.arrayBuffer())};
    const h=boucle(await lire('halle'));for(const[p,d]of[[-.6,0],[.6,h.duration*.47]]){const s=c.createBufferSource(),q=c.createStereoPanner?c.createStereoPanner():c.createGain();if(q.pan)q.pan.value=p;s.buffer=h;s.loop=true;s.connect(q);q.connect(g);s.start(0,d)}E.halle=true;
    await Promise.all(Object.keys(DOU).map(async n=>{B[n]=await lire(n)}))}
  // après un toucher : le navigateur n'autorise le son qu'à ce moment-là
  function lancer(){touche=true;if(!voulu)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!c){try{c=new C()}catch(e){return}g=c.createGain();g.gain.value=0;g.connect(c.destination)}c.resume()}
  function geste(a,cap){let L=LIEUX.map(l=>({...l,d:Math.hypot(l.x-a.x,l.y-a.y)})).filter(l=>l.d<17&&l.d>1&&B[l.g]);if(!L.length)return;const G=[...new Set(L.map(l=>l.g))],q=G[Math.random()*G.length|0];L=L.filter(l=>l.g===q);const l=L[Math.random()*L.length|0],s=c.createBufferSource(),v=c.createGain(),f=c.createBiquadFilter();
    s.buffer=B[q];s.playbackRate.value=.93+.14*Math.random();v.gain.value=.75/(1+(l.d/4)**2);f.type='lowpass';f.frequency.value=11000/(1+l.d/5);s.connect(f);f.connect(v);
    if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=.85*(-(l.x-a.x)*Math.cos(cap)-(l.y-a.y)*Math.sin(cap))/l.d;v.connect(p);p.connect(g);s.onended=()=>p.disconnect()}else v.connect(g);s.start();E.joues[q]=(E.joues[q]||0)+1;E.dernier={g:q,x:l.x,y:l.y,d:l.d}}
  // a : { k : 1 dans la halle, 0,35 sous le préau ; x, y } ou rien, dehors ; cap : où regarde le marcheur
  function maj(dt,a,cap){const k=a?a.k:0,v=voulu&&!document.hidden?k:0;E.abri=k;rond.hidden=!k;if(!c)return;
    if(v&&!pret)pret=charger().catch(e=>{console.warn('son du marché',e)});
    if(v!==E.cible){const t=c.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.setTargetAtTime(v,t,v>E.cible?.45:.16);E.cible=v;if(v&&c.state!=='running')c.resume()}
    if(v){dehors=0;if(k===1&&c.state==='running'&&(suite-=dt)<0){suite=2+4.5*Math.random();geste(a,cap)}}else if((dehors+=dt)>1.2&&c.state==='running')c.suspend()}
  function regler(v){voulu=v;try{localStorage.setItem('kw_mayotte_son',v?'1':'0')}catch(e){}regle.textContent='Bruit du marché : '+(v?'oui':'non');regle.classList.toggle('non',!v);rond.classList.toggle('non',!v);rond.setAttribute('aria-pressed',v);rond.setAttribute('aria-label',v?'Couper le bruit du marché':'Remettre le bruit du marché');if(v&&touche)lancer()}
  regle.onclick=rond.onclick=()=>{touche=true;regler(!voulu)};regler(voulu);
  document.addEventListener('visibilitychange',()=>{if(c&&document.hidden){g.gain.cancelScheduledValues(0);g.gain.value=0;E.cible=0;c.suspend()}});
  addEventListener('pointerdown',()=>{if(c&&E.cible&&c.state!=='running')c.resume()});
  return{lancer,maj,regler,E,noeuds:()=>({c,g}),pret:()=>pret};
}
