/*!
 * KwFX v5.7 « Marine » — la mer vivante : houle, écume, météo, bateau, orage, pluie, pêche, caméra, audio.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Intégration du pack « KwFX Marine RC1 » (consolidation RC10.1) dans le moteur d'effets, en module à part, comme les cinq
 * autres : aucune ligne du cœur n'est remplacée, aucun jeu existant ne change. Chargement sur demande (jamais par défaut) :
 *
 *   KwFX.v5(['marine']).then(() => { const mer = fx.marine(); ... })      // ou  <script src="kwelafe-fx-marine.js">
 *
 *   const mer = fx.marine({ perf: 'auto' });                  // perf : auto, ultra, premium, balanced, battery, safe
 *   mer.etape(dt, t);                                          // météo + bateau + écume avancent d'un pas (dt en secondes)
 *   mer.meteo.label; mer.meteo.rough; mer.meteo.wind;          // « Mer calme », « Orage au large »... états lissés
 *   mer.bateau.heave; mer.bateau.roll; mer.bateau.pitch;       // pilonnement, roulis, tangage du bateau (flottabilité)
 *   mer.hauteur(x, z, t);                                      // hauteur de la houle en un point
 *   mer.champ(x, z, t, out);                                   // hauteur, pente, déplacement de Gerstner (tableau out de 8)
 *   mer.perf.due(performance.now());                           // cadenceur 30/60 FPS, remontée auto après 8 fenêtres stables
 *   mer.liberer();
 *
 * Les autres briques sont accessibles brutes : mer.ciel, mer.orage, mer.pluie, mer.embruns, mer.coque, mer.endurance,
 * mer.combat, mer.canne, mer.prise, mer.tactile, mer.camera, mer.audio (voir KwFX.marine.classes).
 *
 * Fonctions de dessin Canvas 2D (ciel, mer, pont, pluie...) : elles prennent le contexte du jeu en paramètre et restent dans les
 * classes. Les dessins qui lisent des variables globales du jeu (KwMarineGPU, KwOceanPerspective, KwLighting, adaptateur
 * multitouch, interface mobile) ne sont PAS repris ici : ils restent dans le HTML de référence Peche-au-gros-KwFX-Marine-RC1.html.
 *
 * Statut du pack : WebGL2, Safari, Android, autonomie et endurance 30 min non certifiés. Ne pas passer en production sans test
 * sur iPhone et iPad.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || typeof KwFX.extension !== 'function') { try { console.warn('[KwFX Marine] KwFX doit être chargé avant ce module.'); } catch (e) { /* rien */ } return; }

  /* ---- KwGerstner-RC2 ---- */
  // RC2: shared Gerstner displacement; horizontal compression bounded below folding.
  const gerstnerWaves=[[.18,.98,.55,.72,.65],[-.58,.815,.91,.39,.89],[.85,.527,1.75,.17,1.35],[-.91,.414,3.4,.073,2.1],[.32,.947,6.8,.033,3.4],[.76,.65,13.5,.012,5.1]].map(([x,z,k,a,v])=>{const n=Math.hypot(x,z);return [x/n,z/n,k,a,v]});
  function gerstnerParam(x,z,t,rough,wind,detail,out){let h=0,ux=0,uz=0,hx=0,hz=0,jxx=1,jxz=0,jzz=1;for(let i=0;i<detail;i++){const [dx,dz,k,A,v]=gerstnerWaves[i],a=A*(i<2?.45+rough*.38:.38+wind*.035),q=.105/(k*a),ph=k*(dx*x+dz*z)-t*v,si=Math.sin(ph),co=Math.cos(ph);h+=a*si;ux+=q*a*dx*co;uz+=q*a*dz*co;hx+=a*k*dx*co;hz+=a*k*dz*co;jxx-=.105*dx*dx*si;jxz-=.105*dx*dz*si;jzz-=.105*dz*dz*si;}out[0]=h;out[1]=hx;out[2]=hz;out[3]=ux;out[4]=uz;out[5]=jxx;out[6]=jxz;out[7]=jzz;return out;}
  function oceanField(x,z,t,rough,wind,detail,out){let u=x,v=z;for(let i=0;i<2;i++){gerstnerParam(u,v,t,rough,wind,detail,out);u=x-out[3];v=z-out[4];}gerstnerParam(u,v,t,rough,wind,detail,out);const a=out[1],b=out[2],det=out[5]*out[7]-out[6]*out[6];out[1]=(out[7]*a-out[6]*b)/det;out[2]=(out[5]*b-out[6]*a)/det;return out;}

  /* ---- KwFoam-RC4 ---- */
  // RC4: persistent advected foam field, world-space periodic grid.
  class KwFoamField {
   constructor(n=96){this.n=n;this.a=new Float32Array(n*n);this.b=new Float32Array(n*n);this.last=null;}
   sample(x,z,arr=this.a){const n=this.n,u=((x% n)+n)%n,v=((z%n)+n)%n,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,k=(i+1)%n,l=(j+1)%n;return (arr[j*n+i]*(1-f)+arr[j*n+k]*f)*(1-g)+(arr[l*n+i]*(1-f)+arr[l*n+k]*f)*g;}
   step(t,rough,wind,rain,field){if(this.last===null||t<this.last){this.last=t;this.a.fill(0);return;}const dt=t-this.last;if(dt<.11)return;this.last=t;const d=Math.min(.25,dt),n=this.n,fade=Math.exp(-d*(.47+rain*.35)),strength=Math.max(0,Math.min(1,(rough-.85)/1.4)),v=[0,0,0];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*.8,z=j*.8;field(x,z,t,rough,wind,3,v);const compression=Math.max(0,1-(v[5]*v[7]-v[6]*v[6])),crest=Math.max(0,Math.min(1,(v[0]-.32)*2.2)),source=crest*Math.max(0,Math.min(1,(compression-.055)*5))*strength;const old=this.sample(i-wind*.025*d,j-.65*d);this.b[j*n+i]=Math.min(1,old*fade+source*d*2.7);}const a=this.a;this.a=this.b;this.b=a;}
  }
  function foamLace(x,z){return .35+.65*Math.pow(.5+.5*Math.sin(x*8.1+Math.sin(z*5.7)*2.4)*Math.cos(z*7.3+Math.sin(x*4.1)),2);}
  const oceanFoam=new KwFoamField(64);
  // RC3: linear-light ocean shading, dielectric Schlick Fresnel, GGX distribution and Smith visibility.
  function oceanFresnel(v){return .0204+.9796*Math.pow(1-Math.max(0,Math.min(1,v)),5)}
  function oceanGGX(nh,nv,nl,r){const a=r*r,a2=a*a,d=nh*nh*(a2-1)+1,k=(r+1)*(r+1)/8;return a2/(Math.PI*d*d)*nv/(nv*(1-k)+k)*nl/(nl*(1-k)+k)/(4*Math.max(.035,nv*nl));}
  function oceanTone(x){x=Math.max(0,x);return Math.sqrt(Math.min(1,x*(2.51*x+.03)/(x*(2.43*x+.59)+.14)))*255;}
  function fastOceanField(x,z,t,rough,wind,detail,out){gerstnerParam(x,z,t,rough,wind,detail,out);gerstnerParam(x-out[3],z-out[4],t,rough,wind,detail,out);const a=out[1],b=out[2],det=out[5]*out[7]-out[6]*out[6];out[1]=(out[7]*a-out[6]*b)/det;out[2]=(out[5]*b-out[6]*a)/det;return out;}

  /* ---- KwMobilePerformance ---- */
  class KwMobilePerformance {
   constructor(){this.mode='auto';this.scale=.75;this.target=60;this.reset();}
   select(mode){this.mode=['ultra','premium','balanced','battery','safe','auto'].includes(mode)?mode:'auto';this.scale=({ultra:1,premium:1,balanced:.75,battery:.65,safe:.5,auto:.75})[this.mode];this.target=['battery','safe'].includes(this.mode)?30:60;this.reset();}
   observe(fps){if(this.mode!=='auto'||!Number.isFinite(fps)||fps<0)return false;const old=this.scale,oldTarget=this.target;if(fps<this.target*.90){this.bad++;this.good=0;}else if(fps>this.target*.96){this.good++;this.bad=0;}else{this.bad=this.good=0;}if(this.bad>=2){if(this.scale>.5)this.scale=Math.max(.5,this.scale-.125);else this.target=30;this.bad=0;}if(this.good>=8){if(this.target===30){this.target=60;}else{this.scale=Math.min(1,this.scale+.125);}this.good=0;}return old!==this.scale||oldTarget!==this.target;}
   due(now){if(!Number.isFinite(now))return false;const interval=1000/this.target;if(this.nextDraw===null||now<this.lastDraw||now-this.lastDraw>250){this.nextDraw=now;}if(now+1<this.nextDraw)return false;this.lastDraw=now;this.nextDraw+=interval;if(this.nextDraw<now-interval)this.nextDraw=now+interval;return true;}
   budget(n){return Math.max(0,Math.round(Math.max(0,Number.isFinite(n)?n:0)*(this.target===30?.5:this.scale)));}
   reset(){this.lastDraw=0;this.nextDraw=null;this.bad=this.good=0;}
  }

  /* ---- KwBoatBuoyancy-RC5 ---- */
  // Lightweight rigid-body hydrostatic approximation; SI-inspired virtual units.
  class KwBoatBuoyancy {
   constructor(){this.mass=1250;this.inertiaRoll=900;this.inertiaPitch=3100;this.points=[];for(const z of [-2,-1,0,1,2])for(const x of [-.83,.83])this.points.push([x*(1-.22*Math.abs(z)/2),z]);this.reset();}
   reset(){this.heave=0;this.roll=0;this.pitch=0;this.v=0;this.vr=0;this.vp=0;this.yaw=0;this.drift=0;this.vd=0;this.impact=0;this.last=null;}
   step(dt,t,rough,wind,field){if(this.last!==null&&t<this.last)this.reset();this.last=t;dt=Math.max(0,Math.min(.1,dt));const out=[];for(let left=dt;left>1e-8;){const h=Math.min(left,1/120);left-=h;let force=-this.mass*9.81,tor=0,tip=0,impact=0;for(const [x,z] of this.points){field(x,z,t-left,rough,wind,2,out);const surface=out[0];const depth=.28+surface-this.heave-x*this.roll-z*this.pitch;const speed=this.v+x*this.vr+z*this.vp;const k=this.mass*9.81/(.28*this.points.length);const f=Math.max(0,Math.min(k*1.2,k*depth-900*speed));force+=f;tor+=f*x;tip+=f*z;impact=Math.max(impact,Math.max(0,depth-.55));}const gust=wind*wind*.14*(1+.25*Math.sin(t*1.7));tor+=gust-1800*this.roll;tip-=3000*this.pitch;this.v+=(force/this.mass-1.1*this.v)*h;this.vr+=(tor/this.inertiaRoll-2.1*this.vr)*h;this.vp+=(tip/this.inertiaPitch-2.3*this.vp)*h;this.heave+=this.v*h;this.roll+=this.vr*h;this.pitch+=this.vp*h;for(const [p,v,lim] of [['heave','v',1.7],['roll','vr',.48],['pitch','vp',.34]])if(Math.abs(this[p])>lim){this[p]=Math.sign(this[p])*lim;this[v]*=-.15;}this.vd+=(gust/this.mass-.65*this.vd)*h;this.drift+=this.vd*h;this.yaw+=(Math.min(.12,gust/5000)-this.yaw)*h*.4;this.impact+=(Math.min(1,impact*2)-this.impact)*Math.min(1,h*5); }return this;}
  }

  /* ---- KwWeatherDynamic ---- */
  class KwWeatherDynamic {
   constructor(){this.reset()}
   reset(){this.time=0;this.hour=6;this.index=0;this.rough=0;this.rain=0;this.cloud=.18;this.wind=9;this.light=1;this.flash=0;this.mode='auto';this.closed=false;this.presets=[['Mer calme',0,0,.18,9],['Alizés',1,0,.3,22],['Ciel couvert',.7,0,.85,17],['Averse tropicale',1.7,.85,.95,28],['Houle soutenue',2.6,.15,.6,37],['Orage au large',3,1,1,48]];}
   step(dt,mode='auto'){dt=Math.max(0,Math.min(.25,dt));this.time+=dt;this.hour=(6+this.time/18)%24;this.index=mode==='auto'?Math.floor(this.time/48)%6:Math.max(0,Math.min(5,Number(mode)||0));const p=this.presets[this.index],k=1-Math.exp(-dt*.35);for(const [key,v] of [['rough',p[1]],['rain',p[2]],['cloud',p[3]],['wind',p[4]]])this[key]+=(v-this[key])*k;this.light=Math.max(.13,Math.sin((this.hour-6)*Math.PI/12)*.85+.15);this.flash=this.index===5&&this.time%11<.12? .35:0;this.closed=this.index===5;return this;}
   get label(){return this.presets[this.index][0]}
   sky(c,w,hor,t,yaw){const light=this.light,cl=this.cloud;const g=c.createLinearGradient(0,0,0,Math.max(1,hor));const rgb=(a,b,d)=>`rgb(${Math.round(a)},${Math.round(b)},${Math.round(d)})`;g.addColorStop(0,rgb(12+45*light+cl*24,22+114*light,48+144*light-cl*25));g.addColorStop(1,rgb(25+177*light,35+181*light,66+161*light));c.fillStyle=g;c.fillRect(-50,-50,w+100,hor+52);const twilight=Math.max(0,1-Math.min(Math.abs(this.hour-6),Math.abs(this.hour-18))/2);if(twilight){const a=c.createLinearGradient(0,0,0,hor);a.addColorStop(0,'rgba(255,145,66,0)');a.addColorStop(1,`rgba(255,157,77,${twilight*.55})`);c.fillStyle=a;c.fillRect(-50,0,w+100,hor);}const night=1-light;if(night>.6){for(let i=0;i<65;i++){c.fillStyle=`rgba(235,244,255,${night*(1-cl)*.8})`;c.fillRect((i*137.7)%w,(i*43.9)%Math.max(1,hor*.8),1.3,1.3);}}const sx=w*(.15+.7*((this.hour%12)/12))-yaw*w*.25,sy=hor*(.82-.65*Math.max(0,Math.sin((this.hour-6)*Math.PI/12)));if(light>.16){c.fillStyle=`rgba(255,239,180,${1-cl*.8})`;c.beginPath();c.arc(sx,sy,Math.max(8,w*.018),0,7);c.fill();}else{c.fillStyle=`rgba(222,236,255,${1-cl*.8})`;c.beginPath();c.arc(w*.72,hor*.25,Math.max(6,w*.012),0,7);c.fill();}for(let i=0;i<12;i++){const x=((i*173+t*this.wind*.45-yaw*w)%(w+260)+w+260)%(w+260)-130,y=hor*(.14+.19*(i%3)),r=45+cl*65;for(let j=0;j<4;j++){c.fillStyle=rgb(80+135*light-cl*42,91+139*light-cl*45,110+126*light-cl*42);c.globalAlpha=cl*.28;c.beginPath();c.ellipse(x+j*r*.36,y+Math.sin(j*2+i)*7,r,9+cl*13,0,0,7);c.fill();}}c.globalAlpha=1;}
   water(c,w,h,hor,t,reduced){c.save();c.beginPath();c.rect(-50,hor,w+100,h-hor+60);c.clip();c.fillStyle=`rgba(7,19,48,${(1-this.light)*.64})`;c.fillRect(-50,hor,w+100,h-hor+60);const twilight=Math.max(0,1-Math.min(Math.abs(this.hour-6),Math.abs(this.hour-18))/2);for(let i=0;i<38;i++){const q=(i+1)/39,y=hor+(h-hor)*q*q,x=w*.52+Math.sin(i*2.4+t*2)*w*q*.15;c.fillStyle=twilight>.2?`rgba(255,183,90,${twilight*(1-this.cloud)*.35})`:`rgba(191,222,249,${(1-this.light)*(1-this.cloud)*.20})`;c.fillRect(x,y,3+q*25,1+q*2);}if(!reduced&&this.rain>.08){c.strokeStyle=`rgba(215,239,250,${this.rain*.32})`;for(let i=0;i<40;i++){const q=(i*37%101)/101,age=(t*1.2+i*.19)%1;c.beginPath();c.ellipse(i*173%w,hor+(h-hor)*q,age*(3+q*16),age*(1+q*4),0,0,7);c.stroke();}}c.restore();}
   lens(c,w,h,t,reduced){if(reduced)return;if(this.rain>.1){c.strokeStyle=`rgba(222,242,255,${this.rain*.36})`;c.beginPath();for(let i=0;i<100;i++){const x=(i*97+t*this.wind*4)%(w+80)-40,y=(i*53+t*420)%h;c.moveTo(x,y);c.lineTo(x-this.wind*.5,y+22);}c.stroke();for(let i=0;i<7;i++){const x=(i*187+45)%w,y=(i*71+t*9)%h,r=3+i%3*2;c.strokeStyle=`rgba(230,247,255,${this.rain*.35})`;c.beginPath();c.ellipse(x,y,r,r*1.3,0,0,7);c.stroke();}}if(this.flash){c.fillStyle=`rgba(220,235,255,${this.flash})`;c.fillRect(0,0,w,h);}}
  }

  /* ---- KwSky-RC8 ---- */
  class KwVolumetricSky {
   constructor(){this.last=-Infinity;this.key='';this.canvas=null;}
   static clamp(x){return Math.max(0,Math.min(1,x));}
   static noise(x,y){const h=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return (h(a,b)*(1-u)+h(a+1,b)*u)*(1-v)+(h(a,b+1)*(1-u)+h(a+1,b+1)*u)*v;}
   static density(x,y,t,cloud,wind){let n=0,a=.55;for(let i=0;i<4;i++){n+=a*this.noise(x+t*wind*.0008,y);x=x*2.03+13;y=y*2.03+7;a*=.5;}return this.clamp((n-(.73-cloud*.53))*3.2);}
   draw(c,w,hor,t,yaw,env,wind,scale,reduced){const C=KwVolumetricSky,sw=Math.max(120,Math.round(240*scale)),sh=Math.max(56,Math.round(100*scale)),key=sw+':'+sh;if(!this.canvas)this.canvas=document.createElement('canvas');if(key!==this.key){this.canvas.width=sw;this.canvas.height=sh;this.img=this.canvas.getContext('2d').createImageData(sw,sh);this.key=key;this.last=-Infinity;}if(t<this.last||t-this.last>.16){const d=this.img.data,light=env.light,cl=env.cloud,storm=env.rain,tw=Math.max(0,1-Math.min(Math.abs(env.hour-6),Math.abs(env.hour-18))/2),sx=.15+.7*((env.hour%12)/12)-yaw*.25,sy=.82-.65*Math.max(0,Math.sin((env.hour-6)*Math.PI/12));for(let j=0;j<sh;j++){const y=j/(sh-1),alt=1-y;for(let i=0;i<sw;i++){const x=i/(sw-1),xx=(x-.5)*8+yaw*2,zz=alt*4;let r=10+light*(39+142*y),g=21+light*(94+105*y),b=43+light*(155+25*y);r+=tw*y*65;g+=tw*y*9;b-=tw*y*45;const dist=Math.hypot((x-sx)*2,y-sy),halo=Math.exp(-dist*dist*14)*light*(1-cl*.6);r+=halo*65;g+=halo*46;b+=halo*12;let trans=1, cr=0,cg=0,cb=0;for(let layer=0;layer<3;layer++){const px=xx*(1+layer*.42)+layer*19,py=zz*(1+layer*.33)+layer*11;const den=C.density(px,py,t,cl,wind*(1+layer*.25))*Math.min(1,alt*8+.1);const shadow=C.density(px-.19,py+.25,t,cl,wind*(1+layer*.25));const opacity=1-Math.exp(-den*(.75+cl*.9));const lit=C.clamp(.28+(1-shadow)*.72+halo*.3);const base=(45+light*185)*(1-storm*.48)*lit+(!reduced?env.flash*160:0);cr+=trans*opacity*(base+tw*20);cg+=trans*opacity*(base+4);cb+=trans*opacity*(base+12);trans*=1-opacity;}const k=(j*sw+i)*4;d[k]=r*trans+cr;d[k+1]=g*trans+cg;d[k+2]=b*trans+cb;d[k+3]=255;}}this.canvas.getContext('2d').putImageData(this.img,0,0);this.last=t;}c.drawImage(this.canvas,-100,-100,w+200,hor+102);const sx=w*(.15+.7*((env.hour%12)/12))-yaw*w*.25,sy=hor*(.82-.65*Math.max(0,Math.sin((env.hour-6)*Math.PI/12)));c.save();if(env.light<.17){c.fillStyle=`rgba(235,245,255,${(1-env.cloud)*.8})`;for(let i=0;i<65;i++)c.fillRect(i*137.7%w,i*43.9%(hor*.8),1,1);c.beginPath();c.arc(w*.72,hor*.25,7,0,Math.PI*2);c.fill();}else if(env.cloud<.75){c.fillStyle=`rgba(255,240,195,${1-env.cloud})`;c.beginPath();c.arc(sx,sy,Math.max(5,w*.012),0,Math.PI*2);c.fill();}c.restore();}
  }

  /* ---- KwStorm-RC9 ---- */
  /* KwOcean RC9: bounded arcade storm controller; no external assets. */
  class KwStormDirector {
   constructor(seed=9029){this.seed0=seed;this.reset();}
   reset(){this.seed=this.seed0;this.intensity=0;this.time=0;this.next=2;this.age=99;this.bolt=[];this.branches=[];this.flash=0;this.thunder=false;this.thunderAt=Infinity;this.dangerTime=0;this.closed=false;this.stage='calme';this.surge=0;this.deckWater=0;}
   random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
   strike(){let x=.2+this.random()*.6,y=.04;this.bolt=[[x,y]];this.branches=[];for(let i=1;i<=9;i++){x=Math.max(.08,Math.min(.92,x+(this.random()-.5)*.11));y=.04+i*.089;this.bolt.push([x,y]);if(i===3||i===6){let bx=x,by=y,branch=[[bx,by]],dir=this.random()<.5?-1:1;for(let j=0;j<3;j++){bx+=dir*(.025+this.random()*.025);by+=.035+this.random()*.045;branch.push([bx,by]);}this.branches.push(branch);}}this.age=0;this.thunderAt=this.time+.65+this.random()*1.7;this.next=this.time+9+this.random()*7;}
   step(dt,index,impact=0){dt=Math.max(0,Math.min(.25,Number(dt)||0));this.time+=dt;this.thunder=false;let target=index===5?1:index===4?.36:index===3?.24:0;this.intensity+=(target-this.intensity)*(1-Math.exp(-dt*.32));const s=this.intensity;this.closed=index===5||s>.62;this.stage=s>.82?'Orage intense':s>.45?'Front orageux':s>.12?'Mer agitée':'Mer calme';this.dangerTime=s>.91?this.dangerTime+dt:0;this.surge=s*s*(.62+.38*Math.sin(this.time*.73)**2);this.age+=dt;if(index===5&&s>.55&&this.time>=this.next&&this.age>2)this.strike();if(this.time>=this.thunderAt){this.thunder=true;this.thunderAt=Infinity;}this.flash=this.age<.42?Math.min(.34,.34*Math.exp(-this.age*9)):0;this.deckWater=Math.max(0,Math.min(1,this.deckWater+dt*(s*s*Math.max(0,impact-.18)*.9-.48*this.deckWater)));return this;}
   targets(p){let a=this.surge;return [p[1]+a*.95,p[2],Math.min(1,p[3]+a*.12),p[4]+a*11];}
   shouldReturn(mode){return mode==='auto'&&this.dangerTime>=12;}
   drawSky(c,w,hor,t,reduced){if(reduced||this.intensity<.08)return;const s=this.intensity; c.save();let g=c.createLinearGradient(0,0,0,hor);g.addColorStop(0,`rgba(8,21,35,${s*.48})`);g.addColorStop(.63,`rgba(18,34,48,${s*.30})`);g.addColorStop(1,'rgba(40,54,67,0)');c.fillStyle=g;c.fillRect(-120,-100,w+240,hor+100);if(this.flash>0&&this.bolt.length){const alpha=Math.min(1,this.flash*3);const path=(a)=>{c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x*w,y*hor):c.moveTo(x*w,y*hor));c.stroke();};c.lineJoin='round';c.lineCap='round';c.strokeStyle=`rgba(157,198,255,${alpha*.35})`;c.lineWidth=7;path(this.bolt);c.strokeStyle=`rgba(235,247,255,${alpha})`;c.lineWidth=1.6;path(this.bolt);c.lineWidth=.85;for(const b of this.branches)path(b);}c.restore();}
   drawSea(c,w,h,hor,t,reduced,budget){if(reduced||this.intensity<.2)return;const s=this.intensity;c.save();c.beginPath();c.rect(-100,hor,w+200,h-hor+100);c.clip();const mist=c.createLinearGradient(0,hor,0,hor+(h-hor)*.48);mist.addColorStop(0,`rgba(130,152,168,${s*.24})`);mist.addColorStop(1,'rgba(130,152,168,0)');c.fillStyle=mist;c.fillRect(-100,hor,w+200,h-hor);if(this.flash>0&&this.bolt.length){let x=this.bolt.at(-1)[0]*w;c.strokeStyle=`rgba(210,234,255,${this.flash*.65})`;c.lineWidth=1.6;for(let i=0;i<budget(24);i++){let q=(i+1)/25,y=hor+(h-hor)*q*q,dx=Math.sin(i*2.7+t*8)*q*w*.045;c.beginPath();c.moveTo(x+dx-q*12,y);c.lineTo(x+dx+q*12,y);c.stroke();}}c.restore();}
   drawDeck(c,w,h,t,reduced,budget){if(reduced||this.deckWater<.025)return;const a=this.deckWater;c.save();c.beginPath();c.moveTo(0,h*.79);c.lineTo(w*.19,h*.84);c.lineTo(w*.81,h*.84);c.lineTo(w,h*.79);c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.clip();const g=c.createLinearGradient(0,h*.79,0,h);g.addColorStop(0,`rgba(185,221,233,${a*.55})`);g.addColorStop(1,`rgba(64,129,154,${a*.65})`);c.fillStyle=g;c.fillRect(0,h*.78,w,h*.23);c.strokeStyle=`rgba(230,246,250,${a*.65})`;for(let i=0;i<budget(18);i++){let x=(i*.618%1)*w,y=h*(.82+((i*.37+t*.6)%1)*.18);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y-3,x+30,y);c.stroke();}c.restore();}
  }

  /* ---- KwTropicalRain-RC6 ---- */
  class KwTropicalRain {
   constructor(){this.seed=1729;this.drops=Array.from({length:420},()=>({x:this.random(),z:this.random(),phase:this.random(),speed:.65+this.random()*.8}));}
   random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
   visibility(r){return Math.exp(-2.1*Math.max(0,Math.min(1,r)));}
   impact(d,t,wind){const cycle=t*d.speed+d.phase,age=cycle-Math.floor(cycle),n=Math.floor(cycle);return {x:((d.x+n*.381966+wind*.0007*t)%1+1)%1,z: .08+.85*d.z*d.z,age};}
   draw(c,w,h,hor,t,rain,wind,flash,budget,reduced){if(rain<.025)return;const r=Math.min(1,rain),vis=this.visibility(r),span=h-hor;c.save();let fog=c.createLinearGradient(0,Math.max(0,hor-span*.42),0,hor+span*.42);fog.addColorStop(0,'rgba(134,157,171,0)');fog.addColorStop(.5,`rgba(139,160,172,${(1-vis)*.52})`);fog.addColorStop(1,'rgba(134,157,171,0)');c.fillStyle=fog;c.fillRect(-100,hor-span*.42,w+200,span*.84);if(reduced){c.restore();return;}
   // Distance-dependent rain curtains, three layers of falling drops.
   for(let i=0;i<9;i++){let x=((i*131+t*wind*.8)%(w+240))-120;let g=c.createLinearGradient(x,0,x+85,0);g.addColorStop(0,'rgba(159,180,191,0)');g.addColorStop(.5,`rgba(159,180,191,${r*.055})`);g.addColorStop(1,'rgba(159,180,191,0)');c.fillStyle=g;c.fillRect(x,0,85,hor+span*.15);}
   const count=Math.min(this.drops.length,budget(Math.round(420*r)));c.beginPath();c.rect(-80,hor,w+160,span+100);c.clip();for(let i=0;i<count;i++){const d=this.drops[i],a=this.impact(d,t,wind),x=a.x*w,y=hor+span*a.z,p=a.age,rad=(1+18*a.z)*p,alpha=r*(1-p)*(.12+.48*a.z);c.strokeStyle=`rgba(211,235,240,${alpha})`;c.lineWidth=.45+a.z*.7;c.beginPath();c.ellipse(x,y,Math.max(.1,rad),Math.max(.1,rad*(.09+.36*a.z)),0,0,Math.PI*2);c.stroke();if(p<.15&&a.z>.35){let lift=(1-p/.15)*a.z*7;c.beginPath();c.moveTo(x-3*a.z,y);c.quadraticCurveTo(x-2*a.z,y-lift,x,y);c.quadraticCurveTo(x+2*a.z,y-lift,x+3*a.z,y);c.stroke();}}c.restore();
   c.save();for(let layer=0;layer<3;layer++){let n=budget(Math.round(r*(55+layer*32)));c.strokeStyle=`rgba(190,215,230,${r*(.10+layer*.075)+flash*.10})`;c.lineWidth=.5+layer*.35;c.beginPath();for(let i=0;i<n;i++){const d=this.drops[(i+layer*113)%420],y=((d.z+t*(.65+layer*.5)*d.speed)%1)*h,x=((d.x+t*wind*.002*(1+layer*.5))%1)*w,len=5+layer*9;c.moveTo(x,y);c.lineTo(x+len*wind*.012,y+len);}c.stroke();}c.restore();}
   deck(c,w,h,t,r,budget,reduced){if(reduced||r<.03)return;c.save();c.strokeStyle=`rgba(220,240,247,${r*.42})`;c.lineWidth=.7;for(let i=0;i<budget(Math.round(38*r));i++){let a=this.impact(this.drops[i],t,0),x=a.x*w,y=h*(.86+a.z*.13);if(a.age>.32)continue;c.beginPath();c.ellipse(x,y,1+a.age*9,.4+a.age*2,0,0,7);c.stroke();}c.restore();}
  }

  /* ---- KwWindSpray-RC7 ---- */
  class KwWindSpray {
   constructor(){this.reset();this.seeds=Array.from({length:180},(_,i)=>[(i*.61803398875)%1,(i*.754877666)%1,(i*.414213562)%1]);}
   reset(){this.speed=9;this.angle=.65;this.gust=0;this.cross=0;this.last=-1;}
   step(dt,t,base,rough){if(t<this.last)this.reset();this.last=t;dt=Math.max(0,Math.min(.25,dt));const target=Math.max(0,base)*(1+.22*Math.sin(t*.37)+.12*Math.sin(t*1.17+1.8));const k=1-Math.exp(-dt*2);this.speed+=(target-this.speed)*k;this.angle+=(.65+.48*Math.sin(t*.11)+.17*Math.sin(t*.51)-this.angle)*k;this.gust=Math.max(0,this.speed-base);this.cross=this.speed*Math.sin(this.angle);return this;}
   draw(c,w,h,hor,t,rough,flash,budget,reduced){if(reduced)return;const span=h-hor, strength=Math.max(0,Math.min(1,(this.speed-8)/40)), dir=Math.sin(this.angle);c.save();c.beginPath();c.rect(-100,hor,w+200,span+100);c.clip();c.lineCap='round';let n=Math.min(180,budget(Math.round(180*strength)));for(let i=0;i<n;i++){const [u,v,p]=this.seeds[i],age=(t*(.45+p*.9)+p)%1,z=.07+.85*v*v,x=((u*w+t*this.cross*(.2+z)*2+100)%(w+200)+(w+200))%(w+200)-100,y=hor+span*z,fade=Math.sin(Math.PI*age);c.strokeStyle=`rgba(216,239,245,${strength*fade*(.08+.28*z)})`;c.lineWidth=.4+z*.8;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dir*10*z,y-z*2,x+dir*(12+this.speed*.8)*z,y+z*2);c.stroke();if(rough>1.2&&i%2===0){const a=age,flight=4*a*(1-a),sx=x+dir*a*this.speed*z*1.8,sy=y-flight*(7+rough*12)*z;c.fillStyle=`rgba(226,244,251,${strength*fade*z*(.45+flash*.25)})`;c.beginPath();c.ellipse(sx,sy,.6+z*1.6,.4+z*.8,dir*.3,0,Math.PI*2);c.fill();}}c.restore();}
   lineOffset(slack){return this.cross*.85*Math.max(.12,Math.min(1,slack+.12));}
  }

  /* ---- KwHull-RC10 ---- */
  // Arcade hull/water contact. Coordinates in virtual metres; bounded particle pool.
  class KwHullInteraction {
   constructor(){this.points=[[-.72,2.2],[.72,2.2],[-.9,.7],[.9,.7],[-.85,-1.3],[.85,-1.3],[0,-2.2]];this.reset();}
   reset(){this.contacts=this.points.map(()=>null);this.foam=new Float32Array(7);this.particles=[];this.wet=0;this.impact=0;this.cooldown=0;this.event=0;this.seed=431;this.last=null;}
   random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
   step(dt,t,boat,rough,wind,field){if(this.last!==null&&t<this.last)this.reset();this.last=t;dt=Math.max(0,Math.min(.1,dt));if(!dt)return;this.cooldown=Math.max(0,this.cooldown-dt);this.event=0;let peak=0;const out=[];for(let i=0;i<this.points.length;i++){const [x,z]=this.points[i];field(x,z,t,rough,wind,3,out);const depth=out[0]-boat.heave-x*boat.roll-z*boat.pitch+.18;const old=this.contacts[i];this.contacts[i]=depth;const speed=old===null?0:Math.max(0,(depth-old)/dt);const hit=Math.min(1,Math.max(0,depth)*speed*.55);peak=Math.max(peak,hit);this.foam[i]=Math.min(1,this.foam[i]*Math.exp(-dt*1.2)+dt*Math.max(0,depth)*(.35+speed)*1.8);if(hit>.22&&this.cooldown===0){this.event=Math.max(this.event,hit);if(depth>.42)this.wet=Math.min(1,this.wet+hit*.15);for(let j=0;j<Math.ceil(hit*13)&&this.particles.length<96;j++)this.particles.push({side:x<0?-1:1,z,age:0,life:.45+this.random()*.55,vx:.08+this.random()*.18,vy:.35+this.random()*.45,offset:this.random()*.06});}}if(this.event)this.cooldown=.24;this.impact+=(peak-this.impact)*(1-Math.exp(-dt*9));this.wet*=Math.exp(-dt*.25);for(const p of this.particles)p.age+=dt;this.particles=this.particles.filter(p=>p.age<p.life);}
   drawWater(c,w,h,budget,reduced){c.save();for(let i=0;i<7;i++){const f=this.foam[i];if(f<.01)continue;const [x,z]=this.points[i],side=x<0?-1:1,cx=w*(.5+side*(.28+.11*Math.abs(x))),cy=h*(.72+z*.014);for(let j=0;j<Math.min(12,budget(12));j++){const a=j*2.399+i,r=5+j*2;c.fillStyle=`rgba(222,245,246,${f*.46*(1-j/15)})`;c.beginPath();c.ellipse(cx+Math.cos(a)*r*2,cy+Math.sin(a)*r*.35,3+j*.65,1+j*.12,side*.15,0,7);c.fill();}}c.restore();}
   drawDeck(c,w,h,budget,reduced){c.save();if(this.wet>.005){c.fillStyle=`rgba(92,158,183,${this.wet*.45})`;c.beginPath();c.moveTo(0,h*.82);c.quadraticCurveTo(w*.5,h*(.98-this.wet*.1),w,h*.82);c.lineTo(w,h);c.lineTo(0,h);c.fill();}if(!reduced){for(const p of this.particles.slice(0,budget(96))){const a=p.age,x=w*(.5+p.side*(.41+p.offset-p.vx*a)),y=h*(.75-p.vy*a+1.15*a*a);c.fillStyle=`rgba(230,249,255,${.8*(1-a/p.life)})`;c.beginPath();c.ellipse(x,y,1.3+a*2,2.4+a*3,p.side*.4,0,7);c.fill();}}c.restore();}
  }

  /* ---- KwFishingEndurance ---- */
  class KwFishingEndurance {
   constructor(){this.reset();this.mode='normal';}
   reset(){this.energy=100;this.muscle=0;this.grip=100;this.balance=100;this.heat=0;this.wear=0;this.rhythm=0;this.surge=0;this.surgeDone=false;this.cooldown=0;this.braceTime=0;}
   pump(){if(this.energy<12)return false;this.energy-=12;this.muscle=Math.min(100,this.muscle+8);return true;}
   brace(){if(this.cooldown>0)return false;this.cooldown=1.2;this.braceTime=2;this.balance=Math.min(100,this.balance+24);return true;}
   step(dt,i){dt=Math.max(0,Math.min(.05,dt));const clamp=(v)=>Math.max(0,Math.min(100,v));const d={debutant:.65,normal:1,expert:1.35}[this.mode]||1;this.cooldown=Math.max(0,this.cooldown-dt);this.braceTime=Math.max(0,this.braceTime-dt);if(i.progress>=.88&&!this.surgeDone){this.surgeDone=true;this.surge=2.4;}const surge=this.surge>0;this.surge=Math.max(0,this.surge-dt);const effort=i.reel?(i.pull?12:5)*d:0;this.energy=clamp(this.energy+dt*(i.reel?-effort:13));this.muscle=clamp(this.muscle+dt*(i.reel?effort*.65:-9));this.grip=clamp(this.grip+dt*(i.reel&&i.tension>.72?-12*d:7));this.balance=clamp(this.balance+dt*(i.pull&&this.braceTime===0?-(4+i.weather*4)*d:10));this.heat=clamp(this.heat+dt*(i.reel?7*d:-12));this.wear=clamp(this.wear+dt*Math.max(0,i.tension-.78)*14*d);this.rhythm=clamp(this.rhythm+dt*(i.reel&&!i.pull&&i.tension>=.35&&i.tension<=.75?12:-5));return {force:(surge?1.25:1)*(1+(100-this.balance)*.002+this.wear*.0015),reelFactor:Math.max(.45,1-this.muscle*.003-this.heat*.002-(100-this.energy)*.002-(100-this.grip)*.001+this.rhythm*.0015),surge};}
   cue(){if(this.surge>0)return 'Dernier rush ! Relâche et contrôle le frein.';if(this.balance<60)return 'Stabilise tes appuis (R).';if(this.energy<30||this.heat>75||this.grip<50)return 'Relâche pour récupérer et refroidir le moulinet.';return '';}
  }

  /* ---- KwAdvancedCombat ---- */
  // RC4: interactive counters and mandatory landing, arcade coefficients.
  class KwAdvancedCombat {
   constructor(){this.reset()}
   reset(){this.active=false;this.attack='';this.direction=1;this.counter=false;this.score=0;this.attempts=0;this.ready=false;this.landed=false;this.lastBeat='';this.notice='';this.elapsed=0;this.finalSurge=false;}
   observe(phase,attack,pull,progress){if(!this.active)return; if(phase==='warning'&&this.lastBeat!=='warning'){this.attack=attack;this.direction=this.attempts%2?1:-1;this.counter=false;this.attempts++;} if(progress>=.88&&!this.finalSurge){this.finalSurge=true;this.notice='Dernière résistance : gardez le contrôle.';}this.lastBeat=phase;}
   respond(k,phase,tension){if(!this.active)return false;if(k==='land'){if(this.ready&&phase!=='attack'&&tension>=.18&&tension<=.82){this.landed=true;this.score+=2;return true;}return false;}if(this.counter||!['warning','attack'].includes(phase))return false;const expected=this.attack==='escape'?(this.direction<0?'left':'right'):this.attack==='dive'?'loose':this.attack==='rush'?'release':'brace';if(k!==expected)return false;this.counter=true;this.score++;return true;}
   cue(phase,tension){if(this.ready&&phase!=='attack')return tension<.18?'Reprends un peu de tension avant l’épuisette.':tension>.82?'Relâche la tension avant l’épuisette.':'À portée ! Appuie sur Épuisette (F).';if(['warning','attack'].includes(phase)){if(this.counter)return 'Contre réussi — relâche le moulinet pendant la traction.';return ({escape:'Oriente la canne '+(this.direction<0?'à gauche (Q)':'à droite (D)'),dive:'Plongée : desserre le frein (A)',rush:'Accélération : relâche le moulinet',jump:'Secousse : stabilise tes appuis (R)'})[this.attack]||'Relâche la tension';}return 'Récupère du fil ou pompe la canne.';}
   gate(physics,r){if(r.broken||r.escaped){this.ready=false;return r;}this.ready=physics.progress>=.94;if(!this.landed){physics.progress=Math.min(.96,physics.progress);r.caught=false;}else if(this.ready){physics.progress=1;r.caught=true;}return r;}
  }

  /* ---- KwRodReel ---- */
  // KwRodReel RC3: normalized arcade mechanics, independent of historical KwFX.
  class KwRodReel {
   constructor(){this.reset()}
   reset(){this.lift=0;this.angle=0;this.spin=0;this.slack=0;this.cycle=0;this.phase='ready';this.timer=0;this.perfect=0;this.vibration=0;}
   pump(tension,attack,energy){if(this.phase!=='ready'||attack||energy<12||tension>.79)return false;this.phase='lift';this.timer=.55;return true;}
   step(dt,{combat,reel,tension,attack,side,drag,spool}){dt=Math.max(0,Math.min(.05,dt));if(!combat){this.reset();return 0}let bonus=0;this.timer=Math.max(0,this.timer-dt);if(this.phase==='lift'&&!this.timer){this.phase='lower';this.timer=1.25;}if(this.phase==='lower'){if(reel&&!attack&&tension>=.28&&tension<=.82){bonus=dt*.065;this.cycle+=dt;}if(!this.timer){if(this.cycle>=.35)this.perfect++;this.cycle=0;this.phase='ready';}}this.lift+=((this.phase==='lift'?1:0)-this.lift)*(1-Math.exp(-dt*9));this.angle+=(side-this.angle)*(1-Math.exp(-dt*8));this.spin=spool;this.slack+=(Math.max(0,.32-tension)*2-this.slack)*(1-Math.exp(-dt*6));this.vibration+=( (attack?tension:0)-this.vibration)*(1-Math.exp(-dt*12));return bonus;}
   draw(c,w,h,yaw,pitch,bend,t,reduced){const x=w*.78,y=h*1.015,tx=w*.57+this.angle*w*.095-yaw*w*.22,ty=h*(.40+pitch*.28+Math.min(1.2,bend)*.15-this.lift*.13)+(reduced?0:Math.sin(t*42)*this.vibration*2.8);const pts=[];for(let i=0;i<=24;i++){const u=i/24;pts.push([x+(tx-x)*u+Math.sin(u*Math.PI)*w*.055, y+(ty-y)*u-Math.sin(u*Math.PI)*h*.045]);}c.save();c.lineCap='round';for(let i=1;i<pts.length;i++){const u=i/24;for(const [col,mul] of [['#14272d',1],['#a2b5b5',.25]]){c.strokeStyle=col;c.lineWidth=(11-8*u)*mul;c.beginPath();c.moveTo(...pts[i-1]);c.lineTo(...pts[i]);c.stroke();}if(i%5===0){c.strokeStyle='#c9d3d5';c.lineWidth=1.5;c.beginPath();c.ellipse(pts[i][0]+4,pts[i][1],4,2,-.5,0,Math.PI*2);c.stroke();}}const rx=w*.73,ry=h*.86,r=Math.max(12,Math.min(24,w*.024));c.fillStyle='#172c35';c.beginPath();c.ellipse(rx,ry,r*1.25,r,0,0,7);c.fill();const g=c.createLinearGradient(rx-r,ry-r,rx+r,ry+r);g.addColorStop(0,'#eef4f3');g.addColorStop(.45,'#59747f');g.addColorStop(1,'#d5b66e');c.fillStyle=g;c.beginPath();c.arc(rx,ry,r*.83,0,7);c.fill();c.save();c.translate(rx,ry);c.rotate(this.spin);c.strokeStyle='#253f49';c.lineWidth=3;for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);c.beginPath();c.moveTo(0,0);c.lineTo(r*.7,0);c.stroke();}c.beginPath();c.moveTo(0,0);c.lineTo(r*1.5,0);c.stroke();c.fillStyle='#172c35';c.beginPath();c.arc(r*1.5,0,5,0,7);c.fill();c.restore();c.restore();return [tx,ty];}
  }

  /* ---- KwCatchCinematic ---- */
  class KwCatchCinematic {
   constructor(){this.reset()}
   reset(){this.active=false;this.elapsed=0;this.fish=null;this.records={}}
   begin(f,score,previous){if(this.active)return false;this.active=true;this.elapsed=0;this.fish={...f,score,record:f.kg>(previous||0)};return true}
   step(dt){if(this.active)this.elapsed+=Math.max(0,Math.min(.1,dt));return this.elapsed}
   revealed(reduced=false){return this.active&&(reduced||this.elapsed>=.9)}
   close(){this.active=false;this.fish=null}
  }

  /* ---- KwMobileMultitouch-RC10 ---- */
  /* RC10: independent pointer ownership and gesture adapter. */
  class KwTouchDirector {
   constructor(){this.owners=new Map();}
   claim(id,role){if(this.owners.has(id)||[...this.owners.values()].includes(role))return false;this.owners.set(id,role);return true;}
   release(id){const role=this.owners.get(id);this.owners.delete(id);return role;}
   clear(){this.owners.clear();}
   static angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
  }

  /* ---- KwFirstPersonCamera ---- */
  // RC1: damped camera, separate world and cockpit coordinates.
  class KwFirstPersonCamera {
   constructor(){this.reset()}
   reset(){this.yaw=0;this.pitch=0;this.roll=0;this.heave=0;this.target=0;this.look=0;}
   step(dt,t,rough,reduced,follow,side,combat){const a=1-Math.exp(-dt*5);const yaw=cap(this.target+(follow&&combat?side*.08:0),-.36,.36);this.yaw+=(yaw-this.yaw)*a;this.pitch+=(this.look-this.pitch)*a;this.roll+=((reduced?0:Math.sin(t*1.35)*rough*.009)-this.roll)*a;this.heave+=((reduced?0:Math.sin(t*1.1)*rough*3)-this.heave)*a;}
   point(x,y,w,h){const dx=x-w/2,dy=y-h*.5;return [w/2+dx*Math.cos(this.roll)-dy*Math.sin(this.roll),h*.5+dx*Math.sin(this.roll)+dy*Math.cos(this.roll)];}
  }

  /* ---- KwFishingAudioImmersion ---- */
  /* RC8 — standalone audio director; no historical KwFX changes. */
  class KwFishingAudioImmersion {
   constructor(){this.volume=.55;this.muted=true;this.active=false;this.voices=0;this.last={};this.clock=0;this.haptics=true;}
   async unlock(){try{if(!this.ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return false;const c=this.ctx=new C();this.master=c.createGain();this.master.gain.value=0;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-18;limiter.ratio.value=5;this.master.connect(limiter).connect(c.destination);this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;this.layers={};for(const [k,f,q] of [['sea',350,.7],['wind',800,.8],['rain',3200,.7],['reel',1900,5],['drag',650,4],['line',3100,9],['hull',110,1.5]]){const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(this.master);s.start(0,Math.random());this.layers[k]={g,b};}}await this.ctx.resume();this.active=this.ctx.state==='running';this.mix();return this.active;}catch{return false;}}
   gain(node,v){if(node&&this.ctx)node.gain.setTargetAtTime(v,this.ctx.currentTime,.06);}
   mix(){this.gain(this.master,this.active&&!this.muted?this.volume*.65:0);}
   settings(v,m){this.volume=Math.max(0,Math.min(1,Number(v)||0));this.muted=!!m;this.mix();if(this.muted)this.pause();}
   pause(){this.active=false;this.mix();if(this.ctx?.state==='running')this.ctx.suspend().catch(()=>{});}
   tick(){} // legacy simulation hook; frame director owns continuous mix
   static levels(s){const n=(v)=>Math.max(0,Math.min(1,Number(v)||0));const t=n(s.tension),r=n(s.rain),w=n(s.wind/48),q=n(s.rough/3),combat=!!s.combat, reel=combat&&s.reel,pull=combat&&s.pull;return {sea:s.paused?0:.055+.045*q,wind:s.paused?0:.055*w,rain:s.paused?0:.09*r,hull:s.paused?0:.035*(.5+q)*(1+.5*Math.sin(s.time*2)),reel:!s.paused&&reel?.07+.05*t:0,drag:!s.paused&&pull?.12*t:0,line:!s.paused&&combat?.035*Math.pow(t,3):0};}
   update(s){if(!this.active||this.muted||!this.ctx)return;const c=this.ctx;if(c.currentTime-this.clock<.045)return;this.clock=c.currentTime;for(const [k,v] of Object.entries(KwFishingAudioImmersion.levels(s)))this.gain(this.layers[k]?.g,v);if(this.layers.reel)this.layers.reel.b.frequency.setTargetAtTime(1300+1400*Math.max(0,Math.min(1,s.tension||0)),c.currentTime,.1);if(s.paused)return;if(s.flash&&!this.flash)this.event('thunder');this.flash=!!s.flash;}
   pulse(freq,end,duration,amp,pan=0,noise=false){if(!this.active||this.muted||!this.ctx||this.voices>=12)return;const c=this.ctx,t=c.currentTime,s=noise?c.createBufferSource():c.createOscillator(),g=c.createGain();let filter=null;if(noise){s.buffer=this.noise;filter=c.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.8;s.connect(filter).connect(g);}else{s.type='sine';s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(Math.max(30,end),t+duration);s.connect(g);}g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+duration);let p=null;if(c.createStereoPanner){p=c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p).connect(this.master);}else g.connect(this.master);this.voices++;s.onended=()=>{this.voices=Math.max(0,this.voices-1);s.disconnect();filter?.disconnect();g.disconnect();p?.disconnect();};s.start();s.stop(t+duration+.02);}
   event(name,pan=0,combo=1){if(!this.active||this.muted||!this.ctx)return;const t=this.ctx.currentTime;if(t-(this.last[name]??-100)<.14)return;this.last[name]=t;switch(name){case 'bite':this.pulse(1000,500,.13,.13,pan,true);break;case 'hook':this.pulse(230,75,.22,.16,pan);break;case 'attack':this.pulse(550,120,.28,.13,pan,true);break;case 'warning':this.pulse(480,290,.19,.13,pan);break;case 'pump':this.pulse(900,300,.18,.10,0,true);break;case 'brake':this.pulse(2100,800,.10,.10,0,true);break;case 'brace':this.pulse(150,80,.13,.11);break;case 'rush':this.pulse(160,70,.65,.16,0,true);break;case 'thunder':this.pulse(90,45,1.3,.12,pan,true);break;case 'mastery':this.pulse(480+Math.min(5,combo)*45,760,.19,.12);break;case 'reveal':this.pulse(392,392,.65,.11);this.pulse(523,523,.85,.10);this.pulse(659,784,1,.08);break;case 'record':this.pulse(784,1046,.8,.10);break;case 'loss':this.pulse(220,140,.23,.055);break;case 'catch':case 'rare':break;}}
  }

  var CLASSES = {
    vagues: { gerstnerParam: gerstnerParam, oceanField: oceanField, fastOceanField: fastOceanField, ondes: gerstnerWaves },
    ecume: KwFoamField, perf: KwMobilePerformance, bateau: KwBoatBuoyancy, meteo: KwWeatherDynamic, ciel: KwVolumetricSky,
    orage: KwStormDirector, pluie: KwTropicalRain, embruns: KwWindSpray, coque: KwHullInteraction, endurance: KwFishingEndurance,
    combat: KwAdvancedCombat, canne: KwRodReel, prise: KwCatchCinematic, tactile: KwTouchDirector, camera: KwFirstPersonCamera,
    audio: KwFishingAudioImmersion
  };

  function creer(fx, opt) {
    opt = opt || {};
    var m = { _mort: false }, tmp = [0, 0, 0, 0, 0, 0, 0, 0];
    m.perf = new KwMobilePerformance(); m.perf.select(opt.perf || 'auto');
    m.meteo = new KwWeatherDynamic();
    m.bateau = new KwBoatBuoyancy();
    m.ecume = new KwFoamField(opt.ecume || 64);
    m.ciel = new KwVolumetricSky();
    m.orage = new KwStormDirector(opt.graine);
    m.pluie = new KwTropicalRain();
    m.embruns = new KwWindSpray();
    m.coque = new KwHullInteraction();
    m.endurance = new KwFishingEndurance();
    m.combat = new KwAdvancedCombat();
    m.canne = new KwRodReel();
    m.prise = new KwCatchCinematic();
    m.tactile = new KwTouchDirector();
    m.camera = new KwFirstPersonCamera();
    m.audio = new KwFishingAudioImmersion();
    m.champ = function (x, z, t, out) { var s = m.meteo; return oceanField(x, z, t, s.rough, s.wind, 6, out || tmp); };
    m.hauteur = function (x, z, t) { var s = m.meteo; gerstnerParam(x, z, t, s.rough, s.wind, 6, tmp); return tmp[0]; };
    /* un pas de simulation : la météo (mode 'auto' ou un indice 0 à 5), puis le bateau et l'écume sur la houle qu'elle décrit */
    m.etape = function (dt, t, mode) {
      if (m._mort) return m;
      var s = m.meteo; s.step(dt, mode == null ? 'auto' : mode);
      m.bateau.step(dt, t, s.rough, s.wind, gerstnerParam);
      m.ecume.step(t, s.rough, s.wind, s.rain, gerstnerParam);
      return m;
    };
    m.etat = function () { var s = m.meteo; return { meteo: s.label, rough: s.rough, wind: s.wind, pluie: s.rain, ciel: s.cloud, heure: s.hour, fps: m.perf.target, echelle: m.perf.scale }; };
    m.liberer = function () { m._mort = true; try { if (m.audio && m.audio.stop) m.audio.stop(); } catch (e) { /* rien */ } if (fx && fx._marine === m) fx._marine = null; };
    return m;
  }

  KwFX.marine = { version: '5.7', pack: 'KwFX Marine RC1 (RC10.1)', classes: CLASSES, certifie: false };
  KwFX.extension('marine', function (fx) {
    fx.marine = function (opt) {
      if (fx._marine && !fx._marine._mort) return fx._marine;
      var m = fx._marine = creer(fx, opt), det = fx.detruire;
      fx.detruire = function () { try { m.liberer(); } catch (e) { /* rien */ } return det.apply(fx, arguments); };
      return m;
    };
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = KwFX.marine;
})(typeof window !== 'undefined' ? window : this);
