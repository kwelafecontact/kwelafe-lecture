// Les passages sous les bâtiments (31 déc. 2026, demande de KWélafé : « les rues qui butent sur un bâtiment »).
// L'IGN fait passer de vraies rues sous des immeubles : le jeu les bouchait par un mur plein. Et quand la rue et une maison ne s'accordent pas, la rue butait sur la maison.
// Règle 6, pour toutes les villes, celles d'aujourd'hui et les prochaines : une rue n'est jamais coupée par un bâtiment.
//   - maison basse en travers : elle s'écarte ou son coin est taillé (gardes.js) ; sinon elle est relevée au-dessus de la rue ;
//   - bâtiment assez haut : il garde sa place, la rue passe dessous par un porche (murs, plafond) où l'on roule et où l'on marche ;
//   - une rue qui finit dans un bâtiment (garage, cour) s'arrête à son mur ;
//   - un monument modelé à la main n'est jamais percé.
// Calcul pur, sans rendu : tests/papang-passages.test.cjs. Le bilan se lit dans __pap.ville.interne.GARDES.passages.
export const LIBRE=4.3,DALLE=.4,JEU=.4; // hauteur libre sous le porche, épaisseur du plafond, marge de chaque côté de la chaussée (m)
export const dans=(e,x,z)=>{let r=false;for(let i=0,n=e.length/2,j=n-1;i<n;j=i++){const a=e[i*2+1],b=e[j*2+1];if((a>z)!==(b>z)&&x<(e[j*2]-e[i*2])*(z-a)/(b-a)+e[i*2])r=!r}return r};
const plein=(b,x,z)=>{if(!dans(b.a[0],x,z))return false;for(let i=1;i<b.a.length;i++)if(dans(b.a[i],x,z))return false;return true};

/* chaque rue au sol dont l'axe traverse un bâtiment : Map(bâtiment -> [{B,hw,P:[x,z,y,...]}]), en mètres dans la dalle du bâtiment ; y : altitude de la chaussée */
export function croiser({BAT,DX,X0,Z0,LX,LZ,BORDS}){const M=new Map(),G=new Map(),C=20;
  BAT.forEach((L,k)=>{const wx=k%DX*LX*1000,wz=(k/DX|0)*LZ*1000;for(const b of L){if(b.absent||!b.a[0]||b.a[0].length<6)continue;for(let u=Math.floor((wx+b.bb[0])/C);u<=Math.floor((wx+b.bb[2])/C);u++)for(let v=Math.floor((wz+b.bb[1])/C);v<=Math.floor((wz+b.bb[3])/C);v++){const c=u*65536+v,g=G.get(c);if(g)g.push(b,wx,wz);else G.set(c,[b,wx,wz])}}});
  const bouts=new Map(),cb=(x,z)=>Math.round(x/3)*65536+Math.round(z/3);
  for(const B of BORDS){if(B.r.t>4||B.r.pos||B.n<2)continue;for(const i of[0,B.n-1]){const x=(B.X[i]-X0)*1000,z=(B.Z[i]-Z0)*1000,c=cb(x,z);(bouts.get(c)||bouts.set(c,[]).get(c)).push([x,z,B])}}
  const suite=(x,z,B)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of bouts.get((Math.round(x/3)+a)*65536+Math.round(z/3)+b)||[])if(q[2]!==B&&Math.hypot(q[0]-x,q[1]-z)<2.5)return true;return false};
  let finit=0;const E=[];
  for(const B of BORDS){const r=B.r;if(r.t>4||r.pos||B.n<2)continue;let Q=null;const vus=new Map();let s=0;
    const point=(i,t)=>[(B.X[i]+(B.X[i+1]-B.X[i])*t-X0)*1000,(B.Z[i]+(B.Z[i+1]-B.Z[i])*t-Z0)*1000,(B.Y[i]+(B.Y[i+1]-B.Y[i])*t)*1000];
    for(let i=0;i<B.n-1;i++){const n=Math.max(1,Math.ceil(Math.hypot(B.X[i+1]-B.X[i],B.Z[i+1]-B.Z[i])*1000));for(let q=0;q<n+(i===B.n-2?1:0);q++,s++){const p=point(i,q/n),g=G.get(Math.floor(p[0]/C)*65536+Math.floor(p[1]/C));if(!g)continue;for(let h=0;h<g.length;h+=3)if(plein(g[h],p[0]-g[h+1],p[1]-g[h+2])){const v=vus.get(g[h]);if(v)v.b=s;else vus.set(g[h],{a:s,b:s,wx:g[h+1],wz:g[h+2]})}}}
    if(!vus.size)continue;Q=[];for(let i=0;i<B.n-1;i++){const n=Math.max(1,Math.ceil(Math.hypot(B.X[i+1]-B.X[i],B.Z[i+1]-B.Z[i])*1000));for(let q=0;q<n+(i===B.n-2?1:0);q++)Q.push(point(i,q/n))}
    for(const[b,v]of vus)E.push({b,v,Q,B})}
  // une rue qui finit dans le bâtiment s'arrête à son mur, sauf si elle y rejoint une autre rue
  const par=new Map();for(const e of E)(par.get(e.b)||par.set(e.b,[]).get(e.b)).push(e);const rejoint=(e,p)=>par.get(e.b).some(o=>{if(o.B===e.B)return false;for(let i=o.v.a;i<=o.v.b;i++)if(Math.hypot(o.Q[i][0]-p[0],o.Q[i][1]-p[1])<2.5)return true;return false});
  for(const e of E){const{b,v,Q,B}=e,r=B.r;{const f=Q.length-1;if(v.a===0&&!suite(Q[0][0],Q[0][1],B)&&!rejoint(e,Q[0])||v.b===f&&!suite(Q[f][0],Q[f][1],B)&&!rejoint(e,Q[f])){finit++;continue}
      const P=[],a=Math.max(0,v.a-9),z=Math.min(f,v.b+9);for(let i=a;i<=z;i++)P.push(Q[i][0]-v.wx,Q[i][1]-v.wz,Q[i][2]);let y=-1e9;for(let i=v.a;i<=v.b;i++)y=Math.max(y,Q[i][2]);
      // la rue s'arrête à un carrefour au ras du bâtiment : on prolonge l'axe pour que l'ouverture traverse bien le mur
      for(const[t,i,j]of[[v.a<9,0,3],[v.b+9>f,P.length-3,P.length-6]])if(t&&P.length>=6){const l=Math.hypot(P[i]-P[j],P[i+1]-P[j+1])||1,q=[P[i]+(P[i]-P[j])/l*4,P[i+1]+(P[i+1]-P[j+1])/l*4,P[i+2]];if(i)P.push(...q);else P.unshift(...q)}
      (M.get(b)||M.set(b,[]).get(b)).push({hw:r.w*500+JEU,P,y,long:v.b-v.a+1})}}
  M.finit=finit;return M}

/* ce qu'il faut de hauteur au toit au-dessus de la base du bâtiment pour que la rue passe dessous */
export const besoin=(b,T)=>Math.max(...T.map(t=>t.y))+LIBRE+DALLE-b.y;

/* perce les bâtiments traversés. b.passe : ses passages ; b.h monte si le toit est trop bas */
export function percer(o){const st={n:0,releves:0,max:0,modeles:0,finit:0},M=croiser(o),{X0,Z0,DX,LX,LZ,BAT}=o,G=new Map();st.finit=M.finit;
  BAT.forEach((L,k)=>{const wx=k%DX*LX*1000,wz=(k/DX|0)*LZ*1000;for(const b of L){const T=M.get(b);if(!T)continue;if(b.cache||b.nu){st.modeles++;continue}
    const h=besoin(b,T);if(b.h<h){st.releves++;st.max=Math.max(st.max,h-b.h);b.h=h}b.passe=T;st.n++;
    for(const t of T)for(let i=0;i<t.P.length;i+=3){const x=t.P[i]+wx,z=t.P[i+1]+wz;for(let u=Math.floor((x-t.hw-2)/20);u<=Math.floor((x+t.hw+2)/20);u++)for(let v=Math.floor((z-t.hw-2)/20);v<=Math.floor((z+t.hw+2)/20);v++){const c=u*65536+v,g=G.get(c);if(!g)G.set(c,[[b,wx,wz]]);else if(!g.some(q=>q[0]===b))g.push([b,wx,wz])}}}});
  /* altitude (km) du plafond quand le point (km) est dans un passage, sinon null */
  const plafond=(x,z)=>{if(!G.size)return null;const X=(x-X0)*1000,Z=(z-Z0)*1000,g=G.get(Math.floor(X/20)*65536+Math.floor(Z/20));if(g)for(const[b,wx,wz]of g){const y=sous(b,X-wx,Z-wz);if(y!=null&&plein(b,X-wx,Z-wz))return(y+LIBRE)/1000}return null};
  return{st,plafond}}

/* altitude (m) de la chaussée si le point est dans le couloir d'un passage de b, sinon null ; `sauf` : un passage à ne pas compter */
export function sous(b,x,z,sauf){let m=null,dm=1e9;for(const t of b.passe||[]){if(t===sauf)continue;const P=t.P;for(let i=3;i<P.length;i+=3){const ax=P[i-3],az=P[i-2],u=P[i]-ax,v=P[i+1]-az,k=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v||1))),d=Math.hypot(ax+u*k-x,az+v*k-z);if(d<=t.hw&&d<dm){dm=d;m=P[i-1]+(P[i+2]-P[i-1])*k}}}return m}

/* ouvertures d'un mur, du point a au point b : [[début, fin, bas, haut]] en mètres le long du mur et en altitude */
export function trous(b,ax,az,bx,bz){if(!b.passe)return[];const D=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(D/.12)),R=[];let c=null;for(let i=0;i<=n;i++){const t=i/n,y=sous(b,ax+(bx-ax)*t,az+(bz-az)*t);if(y!=null){if(!c)R.push(c=[t*D,t*D,y,y]);c[1]=t*D;c[2]=Math.min(c[2],y);c[3]=Math.max(c[3],y)}else c=null}return R.filter(q=>q[1]-q[0]>.3).map(q=>[q[0]<.15?0:q[0],q[1]>D-.15?D:q[1],q[2]-.25,q[3]+LIBRE])}

/* l'intérieur du porche : murs [ax,az,ya,bx,bz,yb,nx,nz] (y : chaussée, n vers la rue) et plafond [4 coins x,z, y] */
export function interieur(b){if(b.dedans)return b.dedans;const murs=[],plaf=[],N=4;for(const t of b.passe||[]){const P=t.P,n=P.length/3,C=[],fin={};
    for(let i=0;i<n;i++){const a=Math.max(0,i-1),e=Math.min(n-1,i+1);let u=P[e*3]-P[a*3],v=P[e*3+1]-P[a*3+1];const l=Math.hypot(u,v)||1;u/=l;v/=l;C.push([P[i*3],P[i*3+1],P[i*3+2],-v,u])}
    const pt=(c,f)=>[c[0]+c[3]*t.hw*f,c[1]+c[4]*t.hw*f];
    for(let i=1;i<n;i++){const A=C[i-1],E=C[i],S=5;for(let q=0;q<S;q++){const m=(q+.5)/S,mel=k=>A.map((w,j)=>w+(E[j]-w)*k),p0=mel(q/S),p1=mel((q+1)/S),pm=mel(m);
        for(const f of[1,-1]){const c=pt(pm,f);if(!plein(b,c[0],c[1])||sous(b,c[0],c[1],t)!=null)continue;const g=pt(p0,f),d=pt(p1,f);const o=fin[f],m=[g[0],g[1],p0[2],d[0],d[1],p1[2],-pm[3]*f,-pm[4]*f]; // les tranches d'un même côté se réunissent : par morceaux de 17 cm, une voiture s'accrochait à leurs arêtes
          if(o&&Math.hypot(o[3]-m[0],o[4]-m[1])<.02&&o[6]*m[6]+o[7]*m[7]>.9998&&Math.hypot(o[0]-m[3],o[1]-m[4])<8){o[3]=m[3];o[4]=m[4];o[5]=m[5]}else murs.push(fin[f]=m)}
        for(let w=0;w<N;w++){const f0=-1+2*w/N,f1=f0+2/N,c=pt(pm,(f0+f1)/2);if(!plein(b,c[0],c[1]))continue;plaf.push([...pt(p0,f0),...pt(p1,f0),...pt(p1,f1),...pt(p0,f1),pm[2]])}}}}
  return b.dedans={murs,plaf}}

/* les murs qui arrêtent un véhicule : le contour, ouvertures comprises, puis les côtés du porche. [[ax,az,bx,bz]] */
export function solides(b){const S=[],e=b.a[0],n=e.length/2;for(let i=0,j=n-1;i<n;j=i++){const ax=e[j*2],az=e[j*2+1],bx=e[i*2],bz=e[i*2+1],D=Math.hypot(bx-ax,bz-az)||1,p=u=>[ax+(bx-ax)*u/D,az+(bz-az)*u/D];let u=0;for(const t of trous(b,ax,az,bx,bz)){if(t[0]>u+.05)S.push([...p(u),...p(t[0])]);u=t[1]}if(D>u+.05)S.push([...p(u),bx,bz])}if(b.passe)for(const m of interieur(b).murs)S.push([m[0],m[1],m[3],m[4]]);return S}
