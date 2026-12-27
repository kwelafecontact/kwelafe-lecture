// Trottoirs en relief de la rue de Paris (27 déc. 2026). La place et la hauteur de chaque bordure viennent du relief laser de l'IGN (donnees/lampadaires.json, clé trottoirs,
// outils/papang-aujourdhui/trottoirs.py) ; l'aspect (bordure de béton clair en blocs d'un mètre, dalles gris-beige) de photos libres de mai 2026, regardées et non copiées.
// Une bordure en volume : face, arête arrondie, dessus, puis les dalles jusqu'au pied des murs. Arrondi au coin des rues, bordure abaissée aux passages piétons (supposé).
// Hauteurs en mètres au-dessus du relief du jeu ; la chaussée y est dessinée à 16 cm. ?trottoirs=0 rend les trottoirs peints d'avant.
import * as T from 'three';
const CH=.16,MURS=.195,clamp=(v,a,b)=>v<a?a:v>b?b:v,lisse=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export async function creerTrottoirs({base,passages=[]}){
  if(/[?&]trottoirs=0/.test(location.search))return null;
  let J;try{J=(await(await fetch(base+'lampadaires.json')).json()).trottoirs}catch(e){console.warn('trottoirs',e);return null}
  if(!J)return null;
  const[O,D]=[J.O,J.D],n=J.bord[0].length,S0=J.s0,S1=S0+n-1,loc=(x,z)=>{x=(x-O[0])*1000;z=(z-O[1])*1000;return[x*D[0]+z*D[1],x*D[1]-z*D[0]]},mond=(s,y)=>[O[0]+(s*D[0]+y*D[1])/1000,O[1]+(s*D[1]-y*D[0])/1000];
  const lire=(A,s)=>{const u=clamp(s-S0,0,n-1),i=Math.min(n-2,u|0);return A[i]+(A[i+1]-A[i])*(u-i)};
  // ouvertures : les rues de côté, et les deux bouts de la rue
  const TROUS=[[],[]];for(const[s,c,w]of J.rues){const k=c<0?0:1;if(s<S1-8)TROUS[k].push([s-w/2-.2,s+w/2+.2])}for(const k of[0,1]){TROUS[k].push([-1e9,S0+8],[S1-7,1e9]);TROUS[k].sort((a,b)=>a[0]-b[0])}
  const PP=passages.map(q=>[...loc(q[0],q[1]),q[3],q[4]]).filter(q=>q[0]>S0&&q[0]<S1&&Math.abs(q[1])<3&&q[2]>4.5);
  const bas=s=>{let v=1;for(const q of PP)v=Math.min(v,lisse((Math.abs(s-q[0])-q[3]/2)/1.2));return v};
  // bordure du côté k à l'abscisse s : distance à l'axe, mur, hauteur ; null dans une ouverture
  function coupe(k,s){let y=lire(J.bord[k],s),m=Math.max(lire(J.mur[k],s),y+.5);const h=.05+(lire(J.haut[k],s)-.05)*bas(s);for(const[a,b]of TROUS[k]){if(s>a&&s<b)return null;const R=Math.min(3,m-y-.25),d=s<=a?a-s:s-b;if(d<R)y+=R-Math.sqrt(Math.max(0,R*R-(R-d)*(R-d)))}return{y,m,h}}
  const SEUIL=.9,dessus=(c,a)=>{if(a>c.m)return MURS*Math.max(0,1-(a-c.m)/SEUIL);const t=clamp((a-c.y)/(c.m-c.y),0,1);return CH+c.h+(MURS-CH-c.h)*t}; // le trottoir rejoint le pied des murs ; devant un portail ouvert, une pente douce de 90 cm
  // hauteur (m) dessinée au-dessus du relief : chaussée entre les bordures, trottoir au-delà ; null hors de la rue
  function haut(x,z){const[s,y]=loc(x,z);if(s<S0+8||s>S1-7)return null;const k=y<0?0:1,a=Math.abs(y);if(a>12)return null;const c=coupe(k,s);if(!c)return a<lire(J.bord[k],s)+3?CH:null;if(a<c.y)return CH;return a<c.m+SEUIL?dessus(c,a):null}
  const surTrottoir=(x,z)=>{const[s,y]=loc(x,z),k=y<0?0:1,c=s>S0&&s<S1?coupe(k,s):null,a=Math.abs(y);return!!c&&a>=c.y&&a<=c.m};
  // milieu réel de la chaussée : l'axe de la carte passe jusqu'à 1,50 m à côté ; les lignes peintes le suivent
  const axe=s=>(lire(J.bord[1],s)-lire(J.bord[0],s))/2*lisse((s-S0)/12)*lisse((S1-s)/12);
  function ligne(p){const[a,b]=loc(p[0],p[1]),[c,d]=loc(p[2],p[3]),s=(a+c)/2,y=(b+d)/2;if(s<S0||s>S1)return true;if(Math.abs(y)>5.6||Math.abs(c-a)<Math.abs(d-b)*3){for(const e of[-.3,0,.3])for(const f of[.3,.5,.7]){const p=mond(a+(c-a)*f+e,b+(d-b)*f);if(surTrottoir(p[0],p[1]))return false}return true} // une bande d'une rue de côté qui tomberait sur l'arrondi du trottoir
    const g=axe(s),v=y+g,k=v<0?0:1;if(Math.abs(v)>lire(J.bord[k],s)-.12)return false;
    [p[0],p[1]]=mond(a,b+g);[p[2],p[3]]=mond(c,d+g);return true}
  // un lampadaire relevé : à sa place, mais toujours sur le trottoir
  function lampe(x,z){const[s,y]=loc(x,z);if(s<S0||s>S1||Math.abs(y)>9)return null;const k=y<0?0:1,q=k?1:-1,c=coupe(k,s);if(!c)return null;return mond(s,q*clamp(Math.abs(y),c.y+.42,Math.max(c.y+.45,Math.min(c.m-.3,c.y+1.6))))}
  // pour la matière des chaussées : bordures ouest et est tous les 50 cm (les coins des rues comprises)
  const N=(n-1)*2,px=new Uint16Array(N*4),hf=T.DataUtils.toHalfFloat;for(let i=0;i<N;i++){const s=S0+i/2;for(const k of[0,1]){const c=coupe(k,s);px[i*4+k]=hf(c?c.y:lire(J.bord[k],s)+3);px[i*4+2+k]=hf(c?1:0)}}
  const tex=new T.DataTexture(px,N,1,T.RGBAFormat,T.HalfFloatType);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  // ---------- la géométrie, par morceaux de 60 m ; aB : distance à la bordure (m), abscisse (m), nature (0 face, 1 dessus de la bordure, 2 dalles)
  function* morceaux(sol){for(const k of[0,1]){const q=k?1:-1;for(let u=0;u<TROUS[k].length-1;u++){const a=TROUS[k][u][1],b=TROUS[k][u+1][0];if(b-a<1)continue;const S=[];for(const t of[0,.04,.15,.35,.65,1.05,1.6,2.3,3])S.push(a+t,b-t);for(let s=Math.ceil(a)+3;s<b-3;s++)S.push(s);S.sort((x,y)=>x-y);
      for(let i0=0;i0<S.length-1;i0+=60){const P=[],B=[],I=[];let nb=0,av=null;const[ox,oz]=mond(S[i0],0);
        const v=(s,y,h,d,t)=>{const[x,z]=mond(s,q*y);P.push(x-ox,sol(x,z)+h/1000,z-oz);B.push(d,s,t);return nb++};
        const quad=(a,b,c,d)=>k?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c);
        for(let i=i0;i<=Math.min(S.length-1,i0+60);i++){const s=S[i],c=coupe(k,clamp(s,a+1e-4,b-1e-4))||{y:0,m:1,h:0},hy=CH+c.h,L=c.m-c.y,r=Math.min(.17,L*.5);
          const l=[v(s,c.y,CH-.02,-.12,0),v(s,c.y+.008,hy-.028,-.02,0),v(s,c.y+.008,hy-.028,-.02,1),v(s,c.y+.032,hy-.002,.03,1),v(s,c.y+r,hy+.003,.17,1),v(s,c.y+r,hy,.17,2)];
          for(let j=1;j<=6;j++){const y=c.y+r+(L-r)*j/6;v(s,y,dessus(c,y),y-c.y,2)}
          v(s,c.m+SEUIL,-.02,c.m+SEUIL-c.y,2);
          if(av!==null)for(const j of[0,2,3,5,6,7,8,9,10,11])quad(av+j,av+j+1,l[0]+j,l[0]+j+1);
          // au coin d'une rue, le bout du trottoir a lui aussi sa bordure
          if(i===0||i===S.length-1){const e=[];for(let j=0;j<=4;j++){const y=c.y+(c.m-c.y)*j/4,h=dessus(c,y);e.push(v(s,y,.04,-.12,0),v(s,y,h,-.02,0));if(j){const z=e.length;I.push(e[z-4],e[z-3],e[z-2],e[z-3],e[z-1],e[z-2],e[z-4],e[z-2],e[z-3],e[z-3],e[z-2],e[z-1])}}}
          av=l[0]}
        const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('aB',new T.Float32BufferAttribute(B,3));G.setIndex(I);G.computeVertexNormals();G.computeBoundingSphere();yield{G,ox,oz}}}}}
  function monter({sc,sol,mat}){const M=[];for(const{G,ox,oz}of morceaux(sol)){const m=new T.Mesh(G,mat);m.position.set(ox,0,oz);m.receiveShadow=true;m.name='trottoir';sc.add(m);M.push(m)}
    return{M,voir(x,z){for(const m of M)m.visible=Math.hypot(m.position.x-x,m.position.z-z)<.68}}}
  return{haut,surTrottoir,axe,ligne,lampe,tex,s0:S0,s1:S1,long:N,monter,coupe,mond,loc}}
export const GLSL_BORD=`uniform sampler2D uTB;uniform vec4 uTL;vec4 kwBord(vec2 w){vec2 q=(w-uTL.xy)*1000.;vec2 r=vec2(q.x*.3153+q.y*.949,q.x*.949-q.y*.3153);float t=(r.x-uTL.z)*2./uTL.w;if(uTL.w<1.||t<.012||t>.988||abs(r.y)>12.)return vec4(0.,r,0.);vec4 b=texture2D(uTB,vec2(t,.5));vec4 b2=texture2D(uTB,vec2(t+1./uTL.w,.5));float y=r.y<0.?b.r:b.g,p=((r.y<0.?b2.r:b2.g)-y)*2.;return vec4(abs(r.y)+(y-abs(r.y))/sqrt(1.+p*p),r,r.y<0.?b.b:b.a);}\n`;
// la matière : bordure en blocs d'un mètre et dalles (grain photographié CC0, grain-route.webp) ; vPw est la place du point dans la scène, en kilomètres
export const MATIERE={sommet:'attribute vec3 aB;varying vec3 vB;\n',tete:'varying vec3 vB;uniform sampler2D uBr,uGr;uniform float uMou;vec2 kwU;float kwRel=0.,kwTy=0.;\n',couleur:`
    {float a=vB.x,s=vB.y,d=distance(cameraPosition,vPw)*1000.,pr=1.-smoothstep(25.,90.,d);float n=texture2D(uBr,vec2(a,s)*.31).r,n2=texture2D(uBr,vec2(a,s)*.045).g,n3=texture2D(uBr,vec2(s,a)*1.3).b,bl=floor(s),al=fract(sin(bl*12.9898)*43758.5);vec3 c;
      if(vB.z<1.5){ // blocs de béton d'un mètre, beige clair, salis au pied et usés à l'arête
        float gv=texture2D(uGr,vec2(s,a+vPw.y*1000.)/.62).r;c=vec3(.285,.258,.208)*(.86+.12*al+.16*n3)*(1.+(gv-.502)*.7*pr);float j=smoothstep(.484,.496,abs(fract(s)-.5));c*=1.-.5*j*pr;
        if(vB.z<.5){float h=smoothstep(-.12,-.02,a);c*=mix(.42,.92,h)*(1.-.25*n*(1.-h));}else{c*=1.+.16*(1.-smoothstep(.0,.045,a));c*=1.-.32*smoothstep(.155,.17,a)*pr;}
        kwU=vec2(s,a);kwTy=1.;kwRel=.35;}
      else{vec2 q=vec2(s,a);float da=texture2D(uGr,q/2.).g/.502,ta=texture2D(uBr,vec2(a,s)*.11).g;c=vec3(.232,.206,.170)*mix(1.,da,mix(.35,1.,pr))*(.80+.35*n2);c*=mix(1.,.74,smoothstep(.52,.78,ta))*(.93+.14*n);c*=1.-.30*(1.-smoothstep(.17,.21,a))*pr;kwU=vec2(a,s);kwTy=3.;kwRel=.6;}
      c*=1.-uMou*.36;diffuseColor.rgb=c;}`};
