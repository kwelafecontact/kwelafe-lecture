// Les bateaux du port de Sainte-Marie (29 décembre 2026) : ceux du labo « Véhicules péi », posés aux places d'amarrage de ville.port.places(). ?bateaux=0 pour le port vide.
// Les places, les quais et les pontons viennent du relevé (port.js, non modifié) ; quel bateau est à quelle place, sa couleur et les places vides sont imaginés.
// Tout compte en mètres dans le repère de vehicules.js, sauf amarrer(), qui parle en kilomètres comme ville.port.
export const SANS=/[?&]bateaux=0/.test(typeof location==='undefined'?'':location.search);
export const FLOTTE=['kano','barque','vedette','voilier','kata'];
export const PECHEURS=['barque','vedette','palangrier','kayak-peche'];
const PHI=(1+Math.sqrt(5))/2,MARGE=.2;
const coins=(b,m)=>{const s=Math.sin(b.cap),c=Math.cos(b.cap),w=b.W/2+m,l=b.L/2+m;return[[w,l],[-w,l],[-w,-l],[w,-l]].map(([p,q])=>[b.x*1000+c*p+s*q,b.z*1000-s*p+c*q])};
// deux coques se touchent-elles ? (axes séparateurs)
export function croise(a,b,m=0){const A=coins(a,m/2),B=coins(b,m/2);for(const o of[a,b])for(const t of[0,Math.PI/2]){const x=Math.sin(o.cap+t),z=Math.cos(o.cap+t);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of A){const d=p[0]*x+p[1]*z;a0=Math.min(a0,d);a1=Math.max(a1,d)}for(const p of B){const d=p[0]*x+p[1]*z;b0=Math.min(b0,d);b1=Math.max(b1,d)}if(a1<b0||b1<a0)return false}return true}
// toute la coque est-elle sur l'eau, ni sur un quai, ni sur un ponton ?
export function surEau(port,b,m=.1){const s=Math.sin(b.cap),c=Math.cos(b.cap),w=b.W/2+m,l=b.L/2+m;for(let j=-6;j<=6;j++){const q=j/6,e=w*(q>.45?1-(q-.45)*1.45:1);/* l'étrave est fine */for(const i of[-1,-.5,0,.5,1]){const x=b.x+(c*e*i+s*l*q)/1000,z=b.z+(-s*e*i+c*l*q)/1000;if(port.sol(x,z)!==-1||port.etage(x,z,.0018)>0||port.etage(x,z,.0008)>0)return false}}return true}
// qui dort où : la suite du nombre d'or choisit, puis on vérifie qu'il tient ; sinon plus petit, sinon la place reste vide
export function amarrer(port,cotes){const R=[],n={};
  for(const p of port.places()){const i=n[p.ponton]=(n[p.ponton]||0)+1,u=(i/PHI+p.ponton.length*.13+(+p.ponton.slice(1))*.29)%1;if(u<.18)continue;
    const L=p.l<5.5?['kano']:u<.36?['voilier','barque','kano']:u<.54?['vedette','barque','kano']:u<.64?['kata','barque','kano']:u<.92?['barque','kano']:['kano'];
    pose:for(const id of L){const k=cotes(id),r=(k.L-p.l)/2/1000;/* un large prend deux places, entre deux bras du ponton */for(const e of k.W>p.w?[1.1,-1.1,1.3,-1.3,1.5,-1.5,1.7,-1.7]:[0]){const b={id,x:p.x-Math.sin(p.cap)*r+Math.cos(p.cap)*e/1000,z:p.z-Math.cos(p.cap)*r-Math.sin(p.cap)*e/1000,cap:p.cap,L:k.L,W:k.W,ponton:p.ponton,rang:R.length};if(surEau(port,b)&&!R.some(q=>Math.hypot(q.x-b.x,q.z-b.z)<.016&&croise(q,b,MARGE))){R.push(b);break pose}}}}
  return R}
// une coque suit l'eau : même calcul que dans le labo
export function flotter(v,p,eauY){const s=Math.sin(v.cap),c=Math.cos(v.cap),l=p.L*.345,w=Math.min(.5,p.W*.34)+Math.max(0,p.W-1.5)*.3,a=eauY(v.x+s*l,v.z+c*l),b=eauY(v.x-s*l,v.z-c*l),g=eauY(v.x+c*w,v.z-s*w),d=eauY(v.x-c*w,v.z+s*w);v.y=(a+b)/2-p.tirant*(p.tirant>.25?1:.9);v.pente=Math.atan2(a-b,l*2)*.7;v.devers=Math.atan2(g-d,w*2)*.5;v.sol=v.y-9;v.ecoute=null;v.borde=0;v.nage=0}
export function creerBateaux({K,Cd,P,J,port,mx,mz,eauY,charger}){
  const B=[],cx=mx(port.o[0]),cz=mz(port.o[1]),brut=id=>K.brut(K.VEHICULES[id].base);let lu=null,tic=0;
  const poser=()=>{for(const b of amarrer(port,brut)){const V=K.VEHICULES[b.id],C=V.couleurs,v=P.ajouter(b.id,{x:mx(b.x),z:mz(b.z),cap:b.cap,couleur:C[Math.floor(((b.rang+1)/PHI%1)*C.length)]});v.eau=true;v.ferlee=true; /* au port, les voiles sont pliées ; elles se hissent quand on part */v.phares=0;v.chez=[v.x,v.z,v.cap];v.borde=0;flotter(v,brut(v.id),eauY);B.push(v)}};
  // le bateau choisi au large : celui du port s'il y en a un, sinon un nouveau ; il est hors de B tant qu'il n'a pas de place à quai
  const LARGE={};
  const pour=id=>{const b=B.find(v=>v.id===id);if(b)return b;if(!LARGE[id]){const v=LARGE[id]=P.ajouter(id,{x:cx,z:cz,cap:0,couleur:K.VEHICULES[id].couleur});v.eau=true;v.ferlee=true;v.phares=0;v.borde=0;v.large=true;v.visible=false}return LARGE[id]};
  const rentrer=v=>{if(v.large)v.visible=false;else{[v.x,v.z,v.cap]=v.chez;v.quat=null;flotter(v,brut(v.id),eauY)}};
  return{B,pour,rentrer,charge:()=>lu||(lu=charger().then(poser).catch(e=>{lu=null;console.warn('bateaux du port',e)})),
    maj(x,z){const d=Math.hypot(x-cx,z-cz);if(!B.length){if(d<1300)this.charge();return}const vu=d<1500;tic++;
      P.regler({vent:Cd.alize({vent:this.vent},J.t)});
      for(let i=0;i<B.length;i++){const v=B[i];v.visible=vu;if(!vu||v===J.v&&J.c)continue;const e=Math.hypot(v.x-x,v.z-z);if(e>420&&(v.x!==v.chez[0]||v.z!==v.chez[1])){[v.x,v.z,v.cap]=v.chez;v.quat=null}if(e<160||(i+tic)%24===0)flotter(v,brut(v.id),eauY)}},
    vent:{v:7.5,cap:Math.atan2(-.95,-.31)}, // l'alizé d'est-sud-est pousse vers l'ouest-nord-ouest
    ponton:(X,Z)=>{const a=port.etage(X,Z,.0018);return a>0?a*1000:0}}}
