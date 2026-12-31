// Ponts et passerelles de Saint-Denis relevés (27 déc. 2026, demande de KWélafé : « réalisation à l'identique des ponts, passerelles… sans rien inventer »).
// Fiches : donnees/ponts.png (outils/kwfx-voirie/ponts/papang.py) : axe, largeur et hauteur du tablier tous les 2 m, hauteur des garde-corps de chaque côté
// (LiDAR HD de l'IGN, classe 17 « tablier ») ; type et couleur des garde-corps lus sur une photo Panoramax (etalab-2.0) quand il y en a une ;
// poutres en treillis relevées au laser. Estimé, et écrit dans chaque fiche : l'épaisseur du tablier (d'après la portée) et les appuis que le laser ne voit pas.
// Garde-corps : modules de 2 m faits dans Blender (outils/kwfx-voirie/ponts/garde_corps.py), rangés dans modeles.png (gc-*).
// La chaussée reste celle des rues de Papang (geoPont, qui ne dessine plus que la route là où un ouvrage est relevé). ?ponts=0 rend les ponts d'avant.
import * as T from 'three';
import {paquet} from './lib/octets.js';
const KM=1/1000;
export async function creerOuvrages({sc,sol,RU,base,air,MOD}){
  if(/[?&]ponts=0/.test(location.search))return null;
  const B=await paquet(base+'ponts.png'),n=B.getUint32(0,true),O=JSON.parse(new TextDecoder().decode(new Uint8Array(B.buffer,B.byteOffset+4,n)));
  const ponts=RU.flat().filter(r=>r.pos>0&&r.t<8);
  // la chaussée de Papang au-dessus du tablier relevé (même calcul que geoPont), sinon l'altitude relevée
  let RUEA=null;function chausseeA(x,z,w,seule){let best=null,bd=w/2+.003;RUEA=null;for(const r of seule?[seule]:ponts){if(Math.abs(r.X[0]-x)>.5)continue;for(let j=1;j<r.X.length;j++){const ax=r.X[j-1],az=r.Z[j-1],dx=r.X[j]-ax,dz=r.Z[j]-az,l2=dx*dx+dz*dz||1e-12;let t=((x-ax)*dx+(z-az)*dz)/l2;t=t<0?0:t>1?1:t;const d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<bd){bd=d;RUEA=r;best=Math.max(r.Y[j-1]+(r.Y[j]-r.Y[j-1])*t,sol(ax+dx*t,az+dz*t)+.00004)+.00012}}}return best}
  // emprise : pour que geoPont ne dessine plus ni muret ni flancs ni piles là où l'ouvrage relevé les remplace
  const EMP=O.map(o=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;o.X.forEach((x,i)=>{const r=o.W[i]/2000+.002;x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);z0=Math.min(z0,o.Z[i]-r);z1=Math.max(z1,o.Z[i]+r)});return{o,x0,x1,z0,z1}});
  function couvre(x,z){for(const e of EMP){if(x<e.x0||x>e.x1||z<e.z0||z>e.z1)continue;const o=e.o;for(let i=1;i<o.X.length;i++){const ax=o.X[i-1],az=o.Z[i-1],dx=o.X[i]-ax,dz=o.Z[i]-az,l2=dx*dx+dz*dz||1e-12;let t=((x-ax)*dx+(z-az)*dz)/l2;if(t<-.05||t>1.05)continue;t=t<0?0:t>1?1:t;if(Math.hypot(ax+dx*t-x,az+dz*t-z)<(o.W[i-1]+(o.W[i]-o.W[i-1])*t)/2000+.0015)return o}}return null}
  const mat=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'ouvrage');
  const matK=air(new T.MeshLambertMaterial({vertexColors:true}),'ouvragekit');
  const KIT={barreaux:'gc-barreaux',lisses:'gc-lisses',glissiere:'gc-glissiere',grille:'gc-grille',basalte:'gc-basalte',tube:'gc-tube'};
  const BETON=[.60,.59,.55],BETON2=[.50,.49,.46],DESSOUS=[.36,.35,.33],TROTTOIR=[.31,.305,.29],BASALTE=[.17,.165,.155];
  const groupes=[],sansRue=[];  // passerelles qu'aucune rue de Papang ne porte : le marcheur y monte (solPasserelle)
  for(const o of O){
    const N=o.X.length;if(N<2)continue;
    // repère local : tangente, normale, abscisse
    const tx=[],tz=[],S=[0];for(let i=0;i<N;i++){const a=Math.max(0,i-1),b=Math.min(N-1,i+1);let x=o.X[b]-o.X[a],z=o.Z[b]-o.Z[a];const l=Math.hypot(x,z)||1;tx.push(x/l);tz.push(z/l);if(i)S.push(S[i-1]+Math.hypot(o.X[i]-o.X[i-1],o.Z[i]-o.Z[i-1])*1000)}
    // une seule rue par ouvrage : sur deux tabliers jumeaux, la rue d'à côté est parfois la plus proche et le tablier sautait d'une chaussée à l'autre
    const rues=new Map();o.X.forEach((x,i)=>{if(chausseeA(x,o.Z[i],o.W[i]*KM)!=null)rues.set(RUEA,(rues.get(RUEA)||0)+1)});const rueO=[...rues].sort((a,b)=>b[1]-a[1])[0]?.[0];
    const Y=o.X.map((x,i)=>(rueO?chausseeA(x,o.Z[i],o.W[i]*KM,rueO):null)??chausseeA(x,o.Z[i],o.W[i]*KM)??(o.Y[i]*KM+.00004)),hw=o.W.map(w=>w/2*KM),ep=o.ep*KM;
    const P=[],C=[],I=[];let nv=0;const v=(x,y,z,c)=>{P.push(x,y,z);C.push(c[0],c[1],c[2]);return nv++},q4=(a,b,c,d)=>I.push(a,b,c,a,c,d);
    const pt=(i,f,dy)=>[o.X[i]-tz[i]*f,Y[i]+dy,o.Z[i]+tx[i]*f];  // f > 0 : à gauche dans le sens de l'axe
    // bande le long de l'ouvrage entre deux profils (f,dy) → (f,dy)
    const bande=(f1,d1,f2,d2,c,i0=0,i1=N-1)=>{let av=null;for(let i=i0;i<=i1;i++){const a=pt(i,typeof f1==='function'?f1(i):f1,typeof d1==='function'?d1(i):d1),b=pt(i,typeof f2==='function'?f2(i):f2,typeof d2==='function'?d2(i):d2),l=[v(a[0],a[1],a[2],c),v(b[0],b[1],b[2],c)];if(av)q4(av[0],l[0],l[1],av[1]);av=l}};
    const bord=i=>hw[i],bordIn=i=>hw[i]-.0003;
    // tablier : dessus pleine largeur (trottoirs) juste sous la chaussée, corniche, flancs, intrados
    bande(i=>-bord(i),-.00005,i=>bord(i),-.00005,TROTTOIR);
    // galerie suspendue (dessous.py) : sous le bord du tablier, côté sgG (le relevé compte vers la droite, pt() vers la gauche)
    const GA=o.galerie,sgG=GA?-GA.c:0,gI=GA?GA.int*KM:0,gP=GA?GA.plafond*KM:0,gS=GA?GA.sol*KM:0;
    for(const sg of[-1,1]){
      bande(i=>sg*bord(i),.00015,i=>sg*bord(i),-.00045,BETON);                  // corniche : 15 cm au-dessus du trottoir, 45 cm sous lui
      bande(i=>sg*bord(i),.00015,i=>sg*bordIn(i),.00015,BETON);                 // dessus de la corniche
      bande(i=>sg*(bord(i)-.00012),-.00045,i=>sg*(bord(i)-.00012),sg===sgG?gP:-ep,BETON2);  // flanc de la poutre (au-dessus d'une galerie : bord de l'encorbellement)
      bande(i=>sg*bord(i),-.00045,i=>sg*(bord(i)-.00012),-.00045,BETON2);       // goutte d'eau sous la corniche
    }
    if(GA){
      bande(i=>-sgG*(bord(i)-.00012),-ep,()=>sgG*gI,-ep,DESSOUS);              // dessous du caisson
      bande(()=>sgG*gI,gP,i=>sgG*(bord(i)-.00012),gP,BETON);                    // plafond de la galerie (dessous de l'encorbellement)
      bande(()=>sgG*gI,gP,()=>sgG*gI,-ep,BETON);                                // âme du caisson : mur intérieur de la galerie
    }else bande(i=>-(bord(i)-.00012),-ep,i=>bord(i)-.00012,-ep,DESSOUS);
    // culées : mur du bout de l'ouvrage jusqu'au sol, s'il y a de la hauteur
    for(const i of[0,N-1]){const g=[-1,1].map(sg=>{const p=pt(i,sg*bord(i),0);return sol(p[0],p[2])});if(Math.max(Y[i]-ep-g[0],Y[i]-ep-g[1])<.0005)continue;const sens=i?1:-1,a=[];
      for(const sg of[-1,1]){const p=pt(i,sg*bord(i),-ep),gx=p[0]+tx[i]*sens*.0008,gz=p[2]+tz[i]*sens*.0008;a.push(v(p[0],p[1],p[2],BETON2),v(p[0],sol(p[0],p[2])-.0006,p[2],BETON2),v(gx,p[1],gz,BETON2),v(gx,sol(gx,gz)-.0006,gz,BETON2))}
      q4(a[0],a[1],a[5],a[4]);q4(a[0],a[4],a[6],a[2]);q4(a[0],a[2],a[3],a[1]);q4(a[4],a[5],a[7],a[6])}
    // appuis relevés (voiles de béton)
    for(const p of o.piles){let i=0;while(i<N-1&&S[i+1]<p.s)i++;const e=Math.max(.8,p.e)*KM/2,lg=p.m?p.lg*KM/2:Math.min(hw[i]*1.6,Math.max(p.lg*KM,hw[i]*1.2))/2,c=pt(i,0,-ep);const g=sol(c[0],c[2])-.0005;
      const cs=[[-e,-lg],[e,-lg],[e,lg],[-e,lg]].map(([a,b])=>[c[0]+tx[i]*a-tz[i]*b,c[2]+tz[i]*a+tx[i]*b]),bas=cs.map(q=>v(q[0],g,q[1],BETON2)),ht=cs.map(q=>v(q[0],c[1],q[1],BETON2));for(let k=0;k<4;k++)q4(bas[k],bas[(k+1)%4],ht[(k+1)%4],ht[k])}
    // murets pleins (parapet de béton, ou socle sous un garde-corps) : hauteur relevée de chaque côté, interrompue là où le laser ne voit rien
    const G=o.gc,cote=[o.gL.h,o.gR.h];
    const plein=G.t==='parapet',socle=G.bas||0;
    for(const [k,sg] of[[0,1],[1,-1]]){const H=cote[k];let i=0;
      while(i<N){if(!(H[i]>0)){i++;continue}let j=i;while(j+1<N&&H[j+1]>0)j++;if(j>i){
        const hh=q=>(plein?(G.h||H[q]):socle)*KM,f0=q=>sg*(bord(q)-.00003),f1=q=>sg*(bord(q)-.00028),col=G.basalte?BASALTE:BETON;
        if(plein||socle){bande(f0,.00015,f0,hh,col,i,j);bande(f1,.00015,f1,hh,col,i,j);bande(f0,hh,f1,hh,BETON,i,j)}}
        i=j+1}}
    // galerie : plancher (main courante vue au laser 1,1 m plus haut), nervures sous le plafond et poteaux (photos du dessous)
    const galMods=[];
    if(GA){let i0=0,i1=N-1;while(i0<N-1&&S[i0]<GA.s0)i0++;while(i1>0&&S[i1]>GA.s1)i1--;const gE=GA.ext*KM,ASPH=[.16,.16,.17],ep2=.0003;
      bande(()=>sgG*gI,gS,()=>sgG*gE,gS,ASPH,i0,i1);bande(()=>sgG*gI,gS-ep2,()=>sgG*gE,gS-ep2,BETON2,i0,i1);bande(()=>sgG*gE,gS,()=>sgG*gE,gS-ep2,BETON2,i0,i1);
      const lieu=(s,f,dy)=>{let i=i0;while(i<i1-1&&S[i+1]<s)i++;const t=Math.max(0,Math.min(1,(s-S[i])/((S[i+1]-S[i])||1))),a=pt(i,f,dy),b=pt(i+1,f,dy);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
      const ep3=.000125,nf=6,bordG=i=>bord(i)-.00012;let k=0;
      for(let s=S[i0]+GA.nervure/2;s<S[i1];s+=GA.nervure,k++){let i=i0;while(i<i1-1&&S[i+1]<s)i++;const fe=bordG(i),w=fe-gI,lig=[];
        for(const ds of[-ep3,ep3]){const r=[];for(let q=0;q<=nf;q++){const fq=gI+w*q/nf,d=.00045*(1-q/nf)**1.6+.00012;r.push([v(...lieu(s+ds*1000,sgG*fq,gP),BETON),v(...lieu(s+ds*1000,sgG*fq,gP-d),BETON)])}lig.push(r)}
        for(let q=0;q<nf;q++){q4(lig[0][q][0],lig[0][q+1][0],lig[0][q+1][1],lig[0][q][1]);q4(lig[1][q][1],lig[1][q+1][1],lig[1][q+1][0],lig[1][q][0]);q4(lig[0][q][1],lig[0][q+1][1],lig[1][q+1][1],lig[1][q][1])}
        if(k%4===0){const c=lieu(s,sgG*(gE-.00012),0),h=.00006,cs=[[-h,-h],[h,-h],[h,h],[-h,h]],bas=cs.map(([a,b])=>v(c[0]+a,c[1]+gS,c[2]+b,[.22,.23,.24])),ht=cs.map(([a,b])=>v(c[0]+a,c[1]+gP,c[2]+b,[.22,.23,.24]));for(let m=0;m<4;m++)q4(bas[m],bas[(m+1)%4],ht[(m+1)%4],ht[m])}}
      for(let i=i0;i<i1;i++){const L=S[i+1]-S[i];if(L<.3)continue;const n2=Math.max(1,Math.round(L/2));for(let m=0;m<n2;m++){const f=m/n2,g=(m+1)/n2,lerp=(a,b,t)=>a+(b-a)*t,a=pt(i,sgG*(gE-.00015),gS),b=pt(i+1,sgG*(gE-.00015),gS);
        galMods.push({A:[lerp(a[0],b[0],f),0,lerp(a[2],b[2],f)],Bq:[lerp(a[0],b[0],g),0,lerp(a[2],b[2],g)],ya:lerp(a[1],b[1],f),yb:lerp(a[1],b[1],g),h:1.1,sg:sgG})}}}
    // poutres en treillis (laser : plans, hauteur, travées, motif des montants)
    if(o.treillis&&o.treillis.travees){const Tr=o.treillis,c=Tr.c,H=Tr.h*KM,demi=Tr.motif?Tr.motif/2:Tr.h,poutre=(a,b,lg,ht)=>{ // barre de section lg × ht entre deux points
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1e-9,u=[dx/l,dy/l,dz/l];let w=[-u[2],0,u[0]];const lw=Math.hypot(w[0],w[2])||1;w=lw<.2?[1,0,0]:[w[0]/lw,0,w[2]/lw];const h=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
        const cn=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[w[0]*s*lg+h[0]*t*ht,w[1]*s*lg+h[1]*t*ht,w[2]*s*lg+h[2]*t*ht]),A=cn.map(q=>v(a[0]+q[0],a[1]+q[1],a[2]+q[2],c)),Bq=cn.map(q=>v(b[0]+q[0],b[1]+q[1],b[2]+q[2],c));for(let k=0;k<4;k++)q4(A[k],A[(k+1)%4],Bq[(k+1)%4],Bq[k])};
      const ou=s=>{let i=0;while(i<N-2&&S[i+1]<s)i++;const f=Math.max(0,Math.min(1,(s-S[i])/((S[i+1]-S[i])||1)));return[i,f]},P3=(s,t,dy)=>{const[i,f]=ou(s),a=pt(i,t*KM,dy),b=pt(Math.min(N-1,i+1),t*KM,dy);return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]};
      for(const [s0,s1] of Tr.travees){const np=Math.max(2,Math.round((s1-s0)/demi)),pas=(s1-s0)/np;
        for(const t of Tr.plans){const tt=-t; // le relevé compte t vers la droite de l'axe, pt() vers la gauche
          for(let k=0;k<np;k++){const a=s0+k*pas,b=a+pas,haut=k>0&&k<np-1||np<3;
            poutre(P3(a,tt,.0002),P3(b,tt,.0002),.00018,.00022);                       // membrure basse
            if(k>0&&k<np-1)poutre(P3(a,tt,H),P3(b,tt,H),.0002,.00018);                 // membrure haute
            if(k>0)poutre(P3(a,tt,.0002),P3(a,tt,H),.00012,.00012);                    // montant
            poutre(k%2?P3(a,tt,H):P3(a,tt,.0002),k%2?P3(b,tt,.0002):P3(b,tt,H),.00011,.00011)} // diagonale (motif en W)
          poutre(P3(s0,tt,.0002),P3(s0+pas,tt,H),.0002,.00018);poutre(P3(s1,tt,.0002),P3(s1-pas,tt,H),.0002,.00018)} // montants d'about inclinés
        if(Tr.plans.length===2)for(let k=1;k<np;k+=2){const a=s0+k*pas;poutre(P3(a,-Tr.plans[0],H),P3(a,-Tr.plans[1],H),.00009,.00012)}}} // entretoises hautes
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setIndex(I);geo.computeVertexNormals();geo.computeBoundingSphere();
    const gr=new T.Group();const corps=new T.Mesh(geo,mat);corps.castShadow=corps.receiveShadow=true;gr.add(corps);
    // garde-corps : modules de 2 m (Blender), à la hauteur relevée, sur le socle s'il y en a un ; de loin, une seule lisse
    const proche=new T.Group(),loin=[],nom=KIT[G.t];const mods=[];
    if(nom&&MOD[nom]){
      for(const [k,sg] of[[0,1],[1,-1]]){const H=cote[k];
        for(let i=0;i<N-1;i++){if(!(H[i]>0&&H[i+1]>0))continue;const L=S[i+1]-S[i];if(L<.3)continue;
          const n2=Math.max(1,Math.round(L/2));for(let m=0;m<n2;m++){const f=m/n2,g=(m+1)/n2,lerp=(a,b,t)=>a+(b-a)*t,hh=lerp(H[i],H[i+1],f)-socle,f0=sg*(lerp(bord(i),bord(i+1),f)-.00015);
            const a=pt(i,f0,0),b=pt(i+1,sg*(bord(i+1)-.00015),0);const A=[lerp(a[0],b[0],f),0,lerp(a[2],b[2],f)],Bq=[lerp(a[0],b[0],g),0,lerp(a[2],b[2],g)];
            const ya=lerp(Y[i],Y[i+1],f)+.00015+socle*KM,yb=lerp(Y[i],Y[i+1],g)+.00015+socle*KM;
            mods.push({A,Bq,ya,yb,h:Math.max(.5,G.t==='basalte'?(G.h||hh+socle):hh),sg})}}}
      const inst=new T.InstancedMesh(MOD[nom],matK,mods.length),M=new T.Matrix4(),col=new T.Color(...(G.t==='basalte'||G.t==='glissiere'?[1,1,1]:G.c));
      mods.forEach((q,k)=>{const sens=q.sg>0?1:-1,[A,Bq]=sens>0?[q.A,q.Bq]:[q.Bq,q.A],ya=sens>0?q.ya:q.yb,yb=sens>0?q.yb:q.ya,dx=Bq[0]-A[0],dz=Bq[2]-A[2],l=Math.hypot(dx,dz)||1e-9,dy=yb-ya;
        // X le long du bord (longueur réelle / 2 m), Y vers le haut (hauteur relevée), Z vers la chaussée (+z du module)
        const xa=new T.Vector3(dx/2*1000,dy/2*1000,dz/2*1000),ya_=new T.Vector3(0,q.h,0),za=new T.Vector3(-dz/l,0,dx/l);M.makeBasis(xa,ya_,za).setPosition(A[0],ya,A[2]);inst.setMatrixAt(k,M);inst.setColorAt(k,col)});
      inst.castShadow=true;inst.computeBoundingSphere();proche.add(inst);
      // de loin : la main courante, une simple barre à la bonne hauteur
      const Pl=[],Cl=[],Il=[];let m2=0;for(const q of mods){const t=q.h*KM,a=[q.A[0],q.ya+t,q.A[2]],b=[q.Bq[0],q.yb+t,q.Bq[2]];for(const p of[[a,0],[b,0],[b,-.00007],[a,-.00007]]){Pl.push(p[0][0],p[0][1]+p[1],p[0][2]);Cl.push(...(G.t==='basalte'?BASALTE:G.c))}Il.push(m2,m2+1,m2+2,m2,m2+2,m2+3);m2+=4}
      if(m2){const gl=new T.BufferGeometry();gl.setAttribute('position',new T.Float32BufferAttribute(Pl,3));gl.setAttribute('color',new T.Float32BufferAttribute(Cl,3));gl.setIndex(Il);gl.computeVertexNormals();gl.computeBoundingSphere();const ml=new T.Mesh(gl,mat);loin.push(ml);gr.add(ml)}}
    // garde-corps de la galerie : barreaudage sombre (photos du dessous)
    if(galMods.length&&MOD['gc-barreaux']){const inst=new T.InstancedMesh(MOD['gc-barreaux'],matK,galMods.length),M=new T.Matrix4(),col=new T.Color(.2,.21,.22);
      galMods.forEach((q,k)=>{const sens=q.sg>0?1:-1,[A,Bq]=sens>0?[q.A,q.Bq]:[q.Bq,q.A],ya=sens>0?q.ya:q.yb,yb=sens>0?q.yb:q.ya,dx=Bq[0]-A[0],dz=Bq[2]-A[2],l=Math.hypot(dx,dz)||1e-9;
        M.makeBasis(new T.Vector3(dx/2*1000,(yb-ya)/2*1000,dz/2*1000),new T.Vector3(0,q.h,0),new T.Vector3(-dz/l,0,dx/l)).setPosition(A[0],ya,A[2]);inst.setMatrixAt(k,M);inst.setColorAt(k,col)});
      inst.castShadow=true;inst.computeBoundingSphere();proche.add(inst)}
    // main courante sur un parapet plein (photo)
    if(plein&&G.tube&&MOD['gc-tube']){const tm=[];for(const [k,sg] of[[0,1],[1,-1]]){const H=cote[k];for(let i=0;i<N-1;i++){if(!(H[i]>0&&H[i+1]>0))continue;const a=pt(i,sg*(bord(i)-.00015),0),b=pt(i+1,sg*(bord(i+1)-.00015),0);tm.push({A:[a[0],0,a[2]],Bq:[b[0],0,b[2]],ya:Y[i]+(G.h||H[i])*KM,yb:Y[i+1]+(G.h||H[i+1])*KM,sg})}}
      const inst=new T.InstancedMesh(MOD['gc-tube'],matK,tm.length),M=new T.Matrix4(),col=new T.Color(...G.tube);tm.forEach((q,k)=>{const dx=q.Bq[0]-q.A[0],dz=q.Bq[2]-q.A[2],l=Math.hypot(dx,dz)||1e-9;M.makeBasis(new T.Vector3(dx/2*1000,(q.yb-q.ya)/2*1000,dz/2*1000),new T.Vector3(0,1,0),new T.Vector3(-dz/l*q.sg,0,dx/l*q.sg)).setPosition(q.A[0],q.ya,q.A[2]);inst.setMatrixAt(k,M);inst.setColorAt(k,col)});inst.computeBoundingSphere();proche.add(inst)}
    // grille haute (photo) au-dessus du garde-corps côté relevé le plus haut
    if(G.grille&&MOD['gc-grille']){const k=Math.max(...o.gL.h)>=Math.max(...o.gR.h)?0:1,sg=k?-1:1,H=cote[k],tm=[];for(let i=0;i<N-1;i++){if(!(H[i]>0&&H[i+1]>0))continue;const a=pt(i,sg*(bord(i)-.00035),0),b=pt(i+1,sg*(bord(i+1)-.00035),0);tm.push({A:[a[0],0,a[2]],Bq:[b[0],0,b[2]],ya:Y[i]+.00015,yb:Y[i+1]+.00015})}
      const inst=new T.InstancedMesh(MOD['gc-grille'],matK,tm.length),M=new T.Matrix4(),col=new T.Color(...G.c);tm.forEach((q,kk)=>{const dx=q.Bq[0]-q.A[0],dz=q.Bq[2]-q.A[2],l=Math.hypot(dx,dz)||1e-9;M.makeBasis(new T.Vector3(dx/2*1000,(q.yb-q.ya)/2*1000,dz/2*1000),new T.Vector3(0,Math.max(...H)+.2,0),new T.Vector3(-dz/l*sg,0,dx/l*sg)).setPosition(q.A[0],q.ya,q.A[2]);inst.setMatrixAt(kk,M);inst.setColorAt(kk,col)});inst.computeBoundingSphere();proche.add(inst)}
    gr.add(proche);sc.add(gr);
    const cx=o.X[N>>1],cz=o.Z[N>>1],cy=Y[N>>1],r=S[N-1]*KM/2;
    corps.onBeforeRender=(re,sce,cam)=>{if(!cam.isPerspectiveCamera)return; // la caméra des ombres ne compte pas
      const d=Math.hypot(cam.position.x-cx,cam.position.y-cy,cam.position.z-cz)-r,pres=d<.32;proche.visible=pres;for(const m of loin)m.visible=!pres};
    if(chausseeA(o.X[N>>1],o.Z[N>>1],o.W[N>>1]*KM)==null)sansRue.push({o,X:o.X,Z:o.Z,Y:Y.map(y=>y-.00005),hw,x0:Math.min(...o.X)-.003,x1:Math.max(...o.X)+.003,z0:Math.min(...o.Z)-.003,z1:Math.max(...o.Z)+.003});
    groupes.push({o,gr,proche})}
  // sol du marcheur sur une passerelle sans rue : le dessus du tablier, seulement s'il arrive à sa hauteur (par un bout) ; dessous, on passe
  function solPasserelle(x,z,y){for(const q of sansRue){if(x<q.x0||x>q.x1||z<q.z0||z>q.z1)continue;const{X,Z,Y,hw}=q;for(let i=1;i<X.length;i++){const ax=X[i-1],az=Z[i-1],dx=X[i]-ax,dz=Z[i]-az,l2=dx*dx+dz*dz||1e-12;let t=((x-ax)*dx+(z-az)*dz)/l2;if(t<0||t>1)continue;
      if(Math.hypot(ax+dx*t-x,az+dz*t-z)>hw[i-1]+(hw[i]-hw[i-1])*t)continue;const ys=Y[i-1]+(Y[i]-Y[i-1])*t;if(y==null||(y>ys-.0007&&y<ys+.003))return ys}}return 0}
  return{couvre,groupes,fiches:O,solPasserelle,sansRue:()=>sansRue.map(q=>q.o.k),
    // pour le marcheur et les tests : une passerelle que les rues de Papang n'ont pas
    vus:()=>groupes.filter(g=>g.proche.visible).length}
}
