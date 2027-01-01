// Le temps qu'il fait dans Papang (25 décembre 2026) : les mêmes cinq temps et les mêmes bruits que « Véhicules péi ».
// La scène compte en kilomètres, le vent en mètres par seconde.
export const TEMPS=[ // nom sur le bouton, route mouillée, vent km/h, pluie 0..1, ciel couvert 0..1
  ['Beau',0,0,0,0,0],['Pluie',.75,25,.5,.45,.2],['Averse',1,45,1,.7,.35],['Grand vent',0,90,0,.35,.7],['Cyclone',1,130,1,1,1]]; // en dernier : la houle 0..1
export function creerMeteo({T,sc,cam,E,sonOui,abri,bord=()=>0,changer,info,bouton}){
  const air={v:0,cap:-1.963};/* vers où il souffle : l'alizé vient de l'est-sud-est, comme pour les éoliennes */let i=0,t=0,pluie=null,ac=null,bus=null;const voix={};
  const clamp=(v,a,b)=>v<a?a:v>b?b:v,mod=(a,l)=>((a%l)+l)%l;
  function audio(){if(ac){if(ac.state==='suspended')ac.resume();return}if(!sonOui())return;try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}bus=ac.createGain();bus.gain.value=0;bus.connect(ac.destination);
    // les quatre boucles de « Véhicules péi » et leur durée utile (le fichier a 0,15 s de marge au début)
    Object.entries({pluie:7.985034,toit:8.026236,vent:8.023764,cyclone:8.009615,mer:0}).forEach(([n,duree])=>fetch('sons/meteo/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>{const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=b;s.loop=true;if(duree){s.loopStart=.15;s.loopEnd=.15+duree}f.type='lowpass';f.frequency.value=9000;g.gain.value=0;s.connect(f);f.connect(g);g.connect(bus);s.start(0,duree?.15:0);voix[n]={g,f}}).catch(e=>console.warn('météo',e)))}
  // le tonnerre (KwFX Spectacle donne la distance et le retard) : les deux bruitages de la sonothèque, jamais créés ici
  const TONNERRE={};function tonnerres(){if(!ac||TONNERRE.lu)return;TONNERRE.lu=true;for(const n of['proche','lointain'])fetch('sons/meteo/tonnerre-'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>{TONNERRE[n]=b}).catch(e=>console.warn('tonnerre',e))}
  function tonnerre(dist,delai){if(!ac||!sonOui()||document.hidden)return;const b=TONNERRE[dist<2200?'proche':'lointain'];if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=clamp(1.15-dist/6000,.25,.9)*(abri()?.4:1);s.connect(g);g.connect(ac.destination);s.start(ac.currentTime+Math.min(12,delai))}
  function sons(actif){if(!ac)return;const c=ac.currentTime,[,,w,f]=TEMPS[i],sous=actif?abri():null,raf=1+.22*Math.sin(t*.7)*Math.sin(t*.23),et=sous?.35:1;
    bus.gain.setTargetAtTime(actif&&sonOui()&&!document.hidden?.8:0,c,.1);
    const G={pluie:f*(sous?.12:.55),toit:sous?f*.7:0,vent:clamp(w/80,0,1)*.55*raf*et,cyclone:clamp((w-70)/60,0,1)*.7*raf*et};
    G.mer=actif?bord()*(.14+.6*TEMPS[i][5])*et:0; // le bruit des vagues, près du rivage, plus fort avec la houle
    for(const n in G){const v=voix[n];if(!v)continue;v.g.gain.setTargetAtTime(G[n],c,.25);v.f.frequency.setTargetAtTime(sous&&n!=='toit'?900:9000,c,.2)}}
  // la pluie : des traits autour de l'œil, couchés par le vent ; rien sous un toit
  const N=2600,D=[];for(let k=0;k<N;k++)D.push([((k*.6180339887)%1)*44-22,((k*.7548776662)%1)*18,((k*.5698402909)%1)*44-22]);
  function traits(dt){const f=TEMPS[i][3];if(!f&&!pluie)return;if(!pluie){const p=new Float32Array(N*6),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));const m=new T.LineSegments(g,new T.LineBasicMaterial({color:0xd3dde6,transparent:true,opacity:.4,depthWrite:false,fog:false}));m.frustumCulled=false;m.renderOrder=10;sc.add(m);pluie={m,p}}
    pluie.m.visible=f>0&&!abri();if(!pluie.m.visible)return;const vx=Math.sin(air.cap)*air.v,vz=Math.cos(air.cap)*air.v,n=Math.round(N*f),L=.045,K=.001,cx=cam.position.x*1000,cz=cam.position.z*1000,cy=cam.position.y*1000;
    for(let k=0;k<n;k++){const q=D[k],x=mod(q[0]+vx*t-cx,44)-22,z=mod(q[2]+vz*t-cz,44)-22,y=mod(q[1]-11*t-cy,18)-9;
      // positions comptées depuis l'œil (l'objet le suit) : en kilomètres loin du centre, les traits trembleraient
      pluie.p.set([x*K,y*K,z*K,(x-vx*L)*K,(y+11*L)*K,(z-vz*L)*K],k*6)}
    pluie.m.position.copy(cam.position);pluie.m.geometry.setDrawRange(0,n*2);pluie.m.geometry.attributes.position.needsUpdate=true}
  function choisir(k,muet){i=mod(k,TEMPS.length);const [nom,,w]=TEMPS[i];air.v=w/3.6;audio();tonnerres();bouton.textContent=nom;changer();if(!muet)info(i===0?'Le beau temps revient.':i===4?'Cyclone, essai de jeu : en vrai, on reste chez soi.':nom+(w?', vent à '+w+' km/h.':'.'))}
  bouton.onclick=()=>choisir(i+1);
  addEventListener('pointerdown',()=>{if(bord()>0)audio()},{passive:true});
  return{air,choisir,audio,tonnerre,contexte:()=>ac,
    get temps(){return i},vent:()=>TEMPS[i][2],mouille:()=>TEMPS[i][1],couvert:()=>TEMPS[i][4],pluie:()=>TEMPS[i][3],houle:()=>TEMPS[i][5],allure:()=>1-.2*TEMPS[i][1]-Math.min(.35,TEMPS[i][2]/300),
    // le papangue en vol : porté par le vent et secoué par les rafales, sans jamais perdre la main
    porter(dt,place){if(!air.v)return;const r=air.v*(1+.26*Math.sin(t*.73)+.16*Math.sin(t*2.11+1.3)),k=(place?.08:.3)*.001*dt;E.x=clamp(E.x+Math.sin(air.cap)*r*k,-37,37);E.z=clamp(E.z+Math.cos(air.cap)*r*k,-35,35);E.roulis+=Math.sin(t*3.4)*air.v*.0009*Math.min(1,dt*30)},
    maj(dt,actif){t+=dt;traits(dt);sons(actif)},
    etat:()=>({temps:TEMPS[i][0],vent:air.v,sons:Object.keys(voix).length,pluie:!!(pluie&&pluie.m.visible)})}}
