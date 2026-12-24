// Murs de clôture, portails, et tout ce qui arrête le marcheur au ras du sol (garde-corps, murs, poteaux, parapets).
// Imaginé : quelle cour a un mur, sa hauteur, son enduit et la place du portail. OpenStreetMap n'a que 186 murs pour toute l'île ; les photos de rue
// (outils/carte-maurice/rue-references.json) montrent des murs d'enduit, de parpaing ou de basalte devant la plupart des maisons de ville.
import * as T from 'three';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export const PEINTS=[[226,218,196],[214,208,196],[232,226,214],[206,188,160],[222,206,166],[196,204,204],[214,186,172],[190,200,182]],FERS=[[.030,.032,.036],[.40,.41,.42],[.09,.20,.13],[.20,.055,.04],[.05,.10,.22]];
// ---------- ce qui arrête : des segments larges, rangés par cases de 4 m, dalle par dalle
export function creerObstacles(dalleEn){const G=.004,cl=(u,v)=>u*65536+v;
  function ranger(d){const M=new Map();d.obs.forEach((s,i)=>{const r=s[4]+.0004,u0=Math.floor((Math.min(s[0],s[2])-r-d.x)/G)+99,u1=Math.floor((Math.max(s[0],s[2])+r-d.x)/G)+99,v0=Math.floor((Math.min(s[1],s[3])-r-d.z)/G)+99,v1=Math.floor((Math.max(s[1],s[3])+r-d.z)/G)+99;for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){const c=cl(u,v);let L=M.get(c);if(!L)M.set(c,L=[]);L.push(i)}});d.obG=M}
  function touche(x,z,corps=.00022){const vu=[];for(const a of[-.02,.02])for(const b of[-.02,.02]){const d=dalleEn(x+a,z+b);if(!d||vu.includes(d))continue;vu.push(d);if(d.obG){const L=d.obG.get(cl(Math.floor((x-d.x)/G)+99,Math.floor((z-d.z)/G)+99));if(L)for(const i of L){const s=d.obs[i],dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(s[0]+dx*t-x,s[1]+dz*t-z)<s[4]+corps)return true}}
      if(d.pot)for(let i=0;i<d.pot.length;i+=2)if(Math.abs(d.pot[i]-x)<.0005&&Math.abs(d.pot[i+1]-z)<.0005&&Math.hypot(d.pot[i]-x,d.pot[i+1]-z)<.00016+corps)return true}return false}
  return{ranger,touche}}
// ---------- le plan des murs d'une dalle : [x0,z0,x1,z1,haut (m),genre,r,g,b,départ (m)]
export function planMurs(d,{chaque,pave,toitEn,batEn,sol,MO,TR,vieux,interdit}){
  if(d.murs)return d.murs;const S=[],P=[],pas=.0012,ville=d.bat.length>60;d.murs={S,P};
  const voie=(x,z,moi,m=.0007)=>chaque(x,z,.012,(r,D)=>r!==moi&&r.t<7&&D<r.w/2+m+(pave(r)?TR/1000:0)),libre=(x,z,moi)=>sol(x,z)>.0008&&toitEn(x,z)<0&&!MO.emprise(x,z)&&!voie(x,z,moi);
  // les troncs, rangés par cases de 10 m : un mur s'interrompt autour d'un arbre
  const AR=new Map(),ck=(x,z)=>Math.floor((x-d.x)*100+500)*2000+Math.floor((z-d.z)*100+500);for(const e of d.voisins||[d])if(e.arbL)for(const a of e.arbL){if(a.x<d.x-.03||a.z<d.z-.03||a.x>d.x+.53||a.z>d.z+.53)continue;const c=ck(a.x,a.z),L=AR.get(c);if(L)L.push(a);else AR.set(c,[a])}
  const tronc=(ax,az,bx,bz)=>{const mx=(ax+bx)/2,mz=(az+bz)/2;for(const u of[-.0011,.0011])for(const v of[-.0011,.0011])for(const a of AR.get(ck(mx+u,mz+v))||[]){const dx=bx-ax,dz=bz-az,t=clamp(((a.x-ax)*dx+(a.z-az)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(ax+dx*t-a.x,az+dz*t-a.z)<.00045)return true}return false};
  const pan=(ax,az,bx,bz,g,s)=>{if(!tronc(ax,az,bx,bz))S.push([ax,az,bx,bz,g.h,g.k,...g.c,s])};
  for(const r of d.ru){if(r.t!==0||r.im<3||r.im>6||r.L<.014||r.haut||interdit&&interdit(r))continue;const o=r.w/2+(pave(r)?TR/1000+.0004:.0009),n=Math.floor((r.L-.008)/pas);
    for(const c of[-1,1]){const A=[];let i=1;
      for(let q=0;q<=n;q++){const s=.004+q*pas;while(i<r.S.length-1&&r.S[i]<s)i++;const f=clamp((s-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),0,1),dx=r.X[i]-r.X[i-1],dz=r.Z[i]-r.Z[i-1],l=Math.hypot(dx,dz)||1,nx=-dz/l*c,nz=dx/l*c,x=r.X[i-1]+dx*f+nx*o,z=r.Z[i-1]+dz*f+nz*o,p={x,z,nx,nz,b:null,ok:libre(x,z,r)};A.push(p);
        if(p.ok)for(let g=.0008;g<.0135;g+=.0012){const X=x+nx*g,Z=z+nz*g,b=batEn(X,Z);if(b){if(g>.0018&&!b.k&&(b.us===0||b.us===5||b.us===6)&&Math.abs(b.S)>34){p.b=b;p.g=g}else p.ok=b.k?false:p.ok;break}if(voie(X,Z,r,0))break}}
      // la façade de chaque cour : on réunit les points d'une même maison, puis on partage l'espace libre avec la voisine
      const R=[];for(let q=0;q<A.length;q++){const b=A[q].b;if(!b)continue;const l=R[R.length-1];if(l&&l.b===b&&A.slice(l.q1,q).every(p=>p.ok))l.q1=q;else R.push({b,q0:q,q1:q})}
      R.forEach((u,k)=>{const v=R[k+1];u.a=u.q0;u.e=u.q1;const w=R[k-1];if(!w||w.partage===undefined){for(let t=0;t<3&&u.a>0&&A[u.a-1].ok&&!A[u.a-1].b;t++)u.a--}else u.a=w.partage;
        if(v&&v.q0-u.q1<10&&A.slice(u.q1,v.q0).every(p=>p.ok)){u.partage=Math.round((u.q1+v.q0)/2);u.e=u.partage}else for(let t=0;t<3&&u.e<A.length-1&&A[u.e+1].ok&&!A[u.e+1].b;t++)u.e++});
      const garde=u=>{const h=hash(u.b.bb[0]*3.1+u.b.h,d.k);return h<(ville?.80:.46)};
      R.forEach((u,k)=>{if(u.e-u.a<3||!garde(u))return;const h=hash(u.b.bb[1]*1.7,d.k+u.b.h),h2=hash(u.b.bb[2],d.k*1.3),vi=vieux(A[u.a].x,A[u.a].z),g={k:h<(vi?.34:.10)?2:h<(vi?.48:.34)?1:h<.62?3:0,h:1.05+.95*Math.pow(h2,.8),c:PEINTS[Math.floor(hash(u.b.bb[3],d.k)*PEINTS.length)]};if(g.k===2)g.h=Math.min(g.h,1.45);
        // le portail : deux vantaux, un reste ouvert pour laisser passer
        const L=(u.e-u.a)*pas*1000,large=L>6.5?2:L>3.4?1:0,m=Math.round(u.a+(u.e-u.a)*(h2<.5?.28:.70)),dq=large===2?1.32:large?.78:0,fer=FERS[Math.floor(h*37)%5];let s=0;
        const pt=q=>{const a=A[Math.floor(q)],b=A[Math.min(A.length-1,Math.floor(q)+1)],f=q-Math.floor(q);return[a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f]};
        const suite=(a,b)=>{let p=pt(a);for(let q=Math.floor(a)+1;q<=Math.ceil(b)&&p;q+=1){const e=Math.min(q,b),w=pt(e),l=Math.hypot(w[0]-p[0],w[1]-p[1]);if(l>1e-6)pan(p[0],p[1],w[0],w[1],g,s);s+=l*1000;p=w}};
        if(large&&m-dq>u.a+.3&&m+dq<u.e-.3){suite(u.a,m-dq);suite(m+dq,u.e);const a=pt(m-dq),b=pt(m+dq),p=A[m],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,cap=Math.atan2(-tz,tx);P.push({a,b,tx,tz,nx:p.nx,nz:p.nz,cap,l:l*1000,deux:large===2,h:clamp(g.h+.25,1.35,2.1),fer,g})}else suite(u.a,u.e);
        // les murs entre voisins partent de la rue vers le fond, jusqu'à la maison
        const cote=(q,v)=>{const p=A[q];if(!p||!p.ok)return;let l=0,q0=[p.x,p.z],s=0;const max=Math.min(.016,Math.max(u.b?A[u.q0].g||.006:.006,.005)+.007);for(l=.0012;l<max;l+=.0012){const x=p.x+p.nx*l,z=p.z+p.nz*l;if(toitEn(x,z)>0||toitEn(x+p.nx*.0005,z+p.nz*.0005)>0||toitEn(x+p.nz*.0006,z-p.nx*.0006)>0||toitEn(x-p.nz*.0006,z+p.nx*.0006)>0||voie(x,z,r)||sol(x,z)<.0008||MO.emprise(x,z))break;pan(q0[0],q0[1],x,z,g,s);s+=1.2;q0=[x,z]}};
        cote(u.a);if(u.partage===undefined||!R[k+1]||!garde(R[k+1]))cote(u.e)})}}
  return d.murs}
// ---------- le dessin : enduit, parpaing, basalte ou claustra, dans une seule matière
export function creerMurs({air,bru,sol}){
  const mat=air(new T.MeshLambertMaterial({side:T.DoubleSide}),'mur',{tete:'attribute vec4 aR;attribute vec3 aM;varying vec4 vR;varying vec3 vM;\n',corps:'vR=aR;vM=aM;'},{tete:'varying vec4 vR;varying vec3 vM;uniform sampler2D uBr;float hm(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n',couleur:`
    {float u=vR.x,v=vR.y,H=vR.z,k=vR.w;vec2 fw=max(fwidth(vec2(u,v)),vec2(1e-4));float px=max(fw.x,fw.y),pr=1.-smoothstep(.02,.12,px),n=texture2D(uBr,vec2(u,v)*.21).r,n2=texture2D(uBr,vec2(u*.35,v*.9)*.5).g,n3=texture2D(uBr,vec2(u,v)*1.7).b;vec3 c=vM;
     if(k<.5||k>2.5){c=vM*(.90+.14*n+.08*(n3-.5));if(k>2.5){float y=v-(H-.42);if(y>.02&&y<.36){vec2 q=vec2(fract(u/.30)-.5,fract(y/.17)-.5);float t=1.-smoothstep(.30,.34+px*2.,max(abs(q.x),abs(q.y)*1.1));t*=step(.10,abs(abs(q.x)+abs(q.y)-.22));c=mix(c,vec3(.035,.034,.030),t*pr);c*=mix(.80,1.,pr);}}}
     else if(k<1.5){vec2 g=vec2(u/.40,v/.20);g.x+=.5*step(1.,mod(g.y,2.));vec2 f=abs(fract(g)-.5);float j=max(smoothstep(.47,.49,f.x),smoothstep(.44,.48,f.y))*pr;c=vec3(.235,.228,.212)*(.80+.28*hm(floor(g))+.20*(n3-.5));c=mix(c,vec3(.30,.29,.265),j*.7);}
     else{vec2 g=vec2(u/.52+.35*sin(floor(v/.27)*3.7),v/.27);g.x+=.22*sin(v*9.+floor(g.x)*2.);vec2 f=abs(fract(g)-.5);float j=max(smoothstep(.43,.48,f.x),smoothstep(.40,.47,f.y))*pr;c=vec3(.105,.102,.096)*(.62+.75*hm(floor(g))+.45*(n3-.5));c=mix(c,vec3(.24,.23,.205),j);}
     float ha=smoothstep(H-.075,H-.068,v);c=mix(c,(k>1.5&&k<2.5?vec3(.21,.205,.19):vec3(.34,.33,.305))*(.85+.25*n),ha);
     c*=1.-.42*smoothstep(.46,.78,n2)*smoothstep(H-.95,H-.05,v)*(1.-ha*.5);c=mix(c,vec3(.10,.085,.06)*(.7+.6*n),(1.-smoothstep(.02,.34+.22*n,v))*.62);c=mix(c,c*vec3(.72,.86,.60),smoothstep(.60,.80,texture2D(uBr,vec2(u,v)*.11+.4).g)*.28);diffuseColor.rgb=c;}`});mat.userData.u={uBr:{value:bru}};
  const li=v=>Math.pow(v/255,2.2);
  function maille(d,L,CORPS=[]){if(!L.length&&!CORPS.length)return null;const P=[],N=[],R=[],C=[],I=[];let n=0;const e=.000075;
    const q=(p,no,uv,h,k,c)=>{for(let i=0;i<4;i++){P.push(p[i][0]-d.x,p[i][1],p[i][2]-d.z);N.push(no[0]*127,no[1]*127,no[2]*127);R.push(uv[i][0],uv[i][1],h,k);C.push(...c)}I.push(n,n+1,n+2,n,n+2,n+3);n+=4};
    for(const[ax,az,bx,bz,h,k,r,g,b,s]of L){const l=Math.hypot(bx-ax,bz-az)||1,tx=(bx-ax)/l,tz=(bz-az)/l,nx=-tz,nz=tx,ya=sol(ax,az),yb=sol(bx,bz),H=h/1000,c=[li(r),li(g),li(b)],D=l*1000,x=e*.55,A=(o,y)=>[ax-tx*x+nx*o,ya+y,az-tz*x+nz*o],B=(o,y)=>[bx+tx*x+nx*o,yb+y,bz+tz*x+nz*o],uv=[[s,-.35],[s+D,-.35],[s+D,h],[s,h]];
      for(const m of[1,-1])q([A(e*m,-.00035),B(e*m,-.00035),B(e*m,H),A(e*m,H)],[nx*m,0,nz*m],uv,h,k,c);const f=e*1.55,y0=H-.00007,y1=H+.00001,t=[[s,h],[s+D,h],[s+D,h],[s,h]];q([A(-f,y1),B(-f,y1),B(f,y1),A(f,y1)],[0,1,0],t,h,k,c);for(const m of[1,-1])q([A(f*m,y0),B(f*m,y0),B(f*m,y1),A(f*m,y1)],[nx*m,0,nz*m],t,h,k,c);
      q([A(-e,-.00035),A(e,-.00035),A(e,H),A(-e,H)],[-tx,0,-tz],[[0,-.35],[.15,-.35],[.15,h],[0,h]],h,k,c);q([B(-e,-.00035),B(e,-.00035),B(e,H),B(-e,H)],[tx,0,tz],[[0,-.35],[.15,-.35],[.15,h],[0,h]],h,k,c)}
    for(const o of CORPS)q(o.p,o.n,o.uv,99,o.k,o.c);
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),3,true));G.setAttribute('aR',new T.Float32BufferAttribute(R,4));G.setAttribute('aM',new T.Float32BufferAttribute(C,3));G.setIndex(I);G.computeBoundingSphere();const m=new T.Mesh(G,mat);m.position.set(d.x,0,d.z);m.castShadow=m.receiveShadow=true;return m}
  return{maille,mat}}
