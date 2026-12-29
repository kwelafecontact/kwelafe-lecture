// Les sons de l'île (29 déc. 2026) : le fond du jour ou de la nuit, puis de temps en temps une bête qui se fait entendre, à sa place quand on la voit.
// Bruitages déjà faits pour le Bestiaire et la Basse-cour, réutilisés tels quels ; ce ne sont pas des enregistrements de terrain. Aucune voix. `?sonsile=0` les retire.
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// nom, fichiers, envie selon l'heure (matin, midi, soir, nuit), pause moyenne en secondes, distance quand on ne voit pas la bête (m), force, genre de bête à l'image, temps le plus fort supporté (indice de TEMPS)
export const CRIS=[
  ['merle',['merle-chant'],[1,.6,.8,0],9,[8,40],.5,'merle-maurice',1],
  ['cardinal',['cardinal-chant','cardinal-cri'],[1,.7,.5,0],13,[7,30],.42,null,0],
  ['tectec',['tectec-chant'],[.8,.5,.5,0],24,[10,35],.4,null,0],
  ['coq',['kok-chant'],[1,.3,.1,0],34,[45,130],.62,'coq',1],
  ['poule',['poule-glousse'],[1,1,.7,0],15,null,.9,'poule-rousse',1],
  ['pigeon',['pigeon-roucoule'],[1,.8,.7,0],19,null,.5,'pigeon',1],
  ['chien',['shien-aboie'],[.5,.35,.8,.7],38,[50,150],.6,'chien-fauve',2],
  ['chat',['chat-miaule'],[.3,.2,.6,.6],55,null,.34,'chat',1],
  ['paille',['paille-cri'],[1,1,.8,0],17,null,.7,'paille-en-queue',2],
  ['gecko',['gecko-cri'],[0,0,.4,1],16,[3,12],.32,null,1],
  ['grenouille',['grenouille-chant-1','grenouille-chant-2'],[0,0,.35,1],8,[18,60],.4,null,2]];
export function creerSonsIle({contexte,sonOui,vivant,cam,base='sons/ile/'}){
  let g=97;const h=()=>(g=(g*16807)%2147483647)/2147483647,B={},st={joues:{},fond:'',dernier:0};let bus=null,sort=null,fonds={},T=0;const att=CRIS.map(c=>c[3]*(.2+h()*.7));
  const lire=(ac,n)=>B[n]||(B[n]={b:null,p:fetch(base+n+'.mp3').then(r=>{if(!r.ok)throw new Error(n+' : '+r.status);return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>{B[n].b=b}).catch(e=>console.warn('sons de l’île',e))});
  function ouvrir(ac){if(bus&&bus.context===ac)return;bus=ac.createGain();bus.gain.value=0;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=4;bus.connect(c);c.connect(ac.destination);sort=ac;fonds={}}
  // un fond : des passages qui se fondent l'un dans l'autre, pour qu'aucune boucle ne claque
  function fond(ac,n,v){let F=fonds[n];if(!F){if(v<.01)return;F=fonds[n]={g:ac.createGain(),fin:0};F.g.gain.value=0;F.g.connect(bus)}F.g.gain.setTargetAtTime(v,ac.currentTime,1.1);if(v<.01)return;const x=lire(ac,n);if(!x.b)return;const c=ac.currentTime;
    if(c>F.fin-2.4){const s=ac.createBufferSource(),e=ac.createGain(),d=x.b.duration-.12,t=Math.max(c+.02,F.fin-1.6);s.buffer=x.b;s.connect(e);e.connect(F.g);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+1.5);e.gain.setValueAtTime(1,t+d-1.6);e.gain.linearRampToValueAtTime(0,t+d);s.start(t,.06,d);F.fin=t+d}}
  function cri(ac,n,x,y,z,force){const b=lire(ac,n);if(!b.b)return false;const s=ac.createBufferSource(),v=ac.createGain(),f=ac.createBiquadFilter(),p=ac.createStereoPanner?ac.createStereoPanner():null,m=cam.matrixWorld.elements,dx=x,dz=z,d=Math.hypot(x,y,z);
    s.buffer=b.b;s.playbackRate.value=.94+h()*.12;v.gain.value=force/(1+Math.pow(d/16,1.35));f.type='lowpass';f.frequency.value=clamp(15000-d*85,2200,15000);s.connect(f);f.connect(v);if(p){p.pan.value=clamp((dx*m[0]+dz*m[2])/(Math.hypot(dx,dz)+2.5),-1,1)*.8;v.connect(p);p.connect(bus)}else v.connect(bus);s.start();st.joues[n]=(st.joues[n]||0)+1;st.dernier=T;return true}
  // o : actif, etouffe (0 dehors, 1 dans une pièce ou un véhicule), hi, temps, pluie, haut (m au-dessus du sol), vert (0..1), oeil {x,y,z} en mètres du repère des bêtes
  function maj(dt,o){T+=dt;const ac=contexte();if(!ac)return;if(!o.actif){if(bus&&sort===ac)bus.gain.setTargetAtTime(0,ac.currentTime,.12);return}if(ac.state!=='running')return;ouvrir(ac);
    const loin=1/(1+Math.max(0,o.haut-6)/45),calme=[1,.55,.25,.2,0][o.temps];bus.gain.setTargetAtTime(sonOui()?.85*(1-.72*o.etouffe):0,ac.currentTime,.25);if(!sonOui())return;
    const nuit=o.hi===3?1:o.hi===2?.45:0,vert=.35+.65*o.vert;fond(ac,'ambiance-jardin',(1-nuit)*calme*loin*vert*.34);fond(ac,'ambiance-nuit',nuit*Math.max(calme,.15)*loin*vert*.34);st.fond=nuit>.5?'nuit':'jour';
    for(let i=0;i<CRIS.length;i++){const[nom,F,H,P,D,force,qui,max]=CRIS[i];if(!H[o.hi]||o.temps>max||(nom==='grenouille'&&o.vert<.3&&!o.pluie))continue;att[i]-=dt*H[o.hi];if(att[i]>0)continue;if(T-st.dernier<.9){att[i]=.6;continue}
      let x,y,z;const L=qui&&vivant()?vivant().toutes().filter(b=>b.id===qui||qui==='chien-fauve'&&b.id==='chien-noir'):[];if(L.length){const b=L[Math.floor(h()*L.length)];x=b.x-o.oeil.x;y=b.y-o.oeil.y;z=b.z-o.oeil.z}else if(D){const a=h()*6.283,d=D[0]+(D[1]-D[0])*h();x=Math.sin(a)*d;y=Math.min(0,-o.haut)+4;z=Math.cos(a)*d}else{att[i]=4;continue}
      const n=F[Math.floor(h()*F.length)];if(!B[n]||!B[n].b){lire(ac,n);att[i]=1;continue}if(cri(ac,n,x,y,z,force*(nom==='paille'?1:Math.max(.15,loin))))att[i]=P*(.45+h()*1.1);else att[i]=2}}
  return{maj,etat:()=>({...st,charges:Object.keys(B).filter(n=>B[n].b).length,gain:bus?+bus.gain.value.toFixed(2):0}),get bus(){return bus}}
}
