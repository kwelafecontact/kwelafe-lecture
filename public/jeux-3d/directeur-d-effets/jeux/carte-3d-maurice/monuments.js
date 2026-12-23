// Les monuments de Port-Louis, modelés dans Blender (outils/carte-maurice/monuments.py) : Citadelle, cathédrale Saint-Louis, Marché central, théâtre et mosquée Jummah.
// Ils remplacent les bâtiments simples de leur emprise. Longueurs des modèles en mètres, x et -z du modèle = les deux axes du plan OpenStreetMap.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const GENRE={f:1,b:2,l:3,t:4,d:5,s:6,o:0};
// centre [est, nord] en UTM 40 sud, angle du modèle, emprise vidée de ses bâtiments et de ses arbres, murs [x0,x1,y0,y1,haut], paliers où l'on marche
const halle=(L,l,cx,cy)=>{const M=[],c=l*.29;for(const s of[-1,1])M.push([-L/2,L/2,s*(l/2-.15)-.2,s*(l/2-.15)+.2,2.2]);const N=Math.max(1,Math.round(L/5.2)),p=L/N;for(let k=0;k<N;k++)for(const s of[-1,1])for(const q of[c+1.5,c-1.3])M.push([-L/2+(k+.5)*p-(p-1.6)/2,-L/2+(k+.5)*p+(p-1.6)/2,s*q-.65,s*q+.65,1.9]);return M.map(m=>[m[0]+cx,m[1]+cx,m[2]+cy,m[3]+cy,m[4]])};
const AL=1.65,XP=-9.2;
export const MONU=[
  {id:'citadelle',nom:'La Citadelle (Fort Adélaïde)',e:553314,n:7770323,r:-.7224,vide:[[-80,-57,-14,24],[-60,61,-26,29]],
   murs:[[-59.2,-36.6,-12.3,15.3,5.6],[-36.6,XP-1.65,-11.3,-9.9,4.9],[XP+1.65,-3,-11.3,-9.9,4.9],[XP-1.75,XP-1.5,-9.9,-8,3.4],[XP+1.5,XP+1.75,-9.9,-8,3.4],[-36.6,-3,12.9,14.3,4.9],[-3,43.4,-18.7,-12.5,7.2],[-3,-1.8,-18.7,-9.9,7.2],[35,43.4,-18.7,-9.9,7.2],[-3,43.4,15.5,22.1,6.6],[-3,-1.8,12.9,22.1,6.6],[37.1,43.4,12.9,22.1,6.6],[46,59.7,-24.8,28,8.6],[36.2,49.8,-24.8,-9.9,8.6],[38.3,49.8,12.9,28,8.6],[-36.3,-31,10,12.6,2.2],[-43.5,XP+3.3,-15.8,-15.35,-6.6],[XP-3,XP+3.3,-15.8,-15.35,.9],[XP+2.95,XP+3.3,-15.8,-11.3,.9],[-23.4,-21.8,8.4,11.8,1.9],[-17.4,-15.8,8.4,11.8,1.9],[-11.4,-9.8,8.4,11.8,1.9]],
   paliers:[[-37,46,-11.3,15.5,()=>0],[-43.5,XP+3,-15.4,-11.2,x=>-7.8*Math.min(1,Math.max(0,(XP-3-x)/31))]],pose:[-36,46,-10,13,.15]},
  {id:'cathedrale',nom:'La cathédrale Saint-Louis',e:552928-.1,n:7770231+.1,r:-Math.PI/4,decale:26.6,vide:[[-17.5,17.5,-1.5,54],[-3.2,3.2,-23,-16]],
   murs:[[-9.4,9.4,-.5,5.4,17],[-14.3,14.3,5.1,46.2,7],[-16.6,16.6,21.9,35.9,11],[-6.1,6.1,46,52.3,10],[-2.9,2.9,-22.3,-16.7,1.9]],
   paliers:[[-18,18,-8,51,(x,y)=>-1.05*Math.max(0,Math.min(1,Math.max(Math.abs(x)-15.5,-5.5-y,y-48.5)/2.45))]],pose:[-12,12,-6.5,3,.7],libre:[-4,4,-24,-15,-.2]},
  {id:'marche',nom:'Le Marché central',e:552528,n:7770673,r:-.774,vide:[[-79,90,-24,27]],pente:true,garde:[[42,71,-60,-3.6],[-26,-9,-60,60]],
   murs:[...halle(78.6,19,30,-13.1),...halle(78.6,19,30.6,16.5),...halle(42.2,23.6,-46.8,-9.9),...halle(40.3,14.6,-45.9,14.1),...[[-12.6,-4.83],[-3.07,-1.75],[1.75,3.07],[4.83,12.6]].map(([a,b])=>[79.6,81.3,AL+a,AL+b,7]),[-70,-69,AL+.2,AL+1.2,4.6],[-70,-69,AL+4.9,AL+5.9,4.6]],paliers:[]},
  {id:'theatre',nom:'Le théâtre de Port-Louis',e:552701.2,n:7770334.2,r:-.801,vide:[[-10.6,10.6,-6.9,43.5],[-9.5,9.5,-13.5,-6.9]],
   murs:[[-7.35,7.35,0,43,12],[-10.35,10.35,4.6,41,7],...[-7.15,-4.29,-1.43,1.43,4.29,7.15].map(x=>[x-.45,x+.45,-4.2,-3.3,4.2]),[-5.3,-3.9,-11.5,-10.1,3],[-11.9,-11.3,-13.9,-13.3,6]],
   paliers:[[-8.2,8.2,-6.9,.1,(x,y)=>.06-1.19*Math.max(0,Math.min(1,(-4.9-y)/1.96))]],pose:[-8,8,-5,-4,.05],libre:[-14,14,-16,-7.05,0],coule:true},
  {id:'mosquee',nom:'La mosquée Jummah',e:552805,n:7770754.5,r:.795,vide:[[-32.6,32.6,-2,50.5]],
   murs:[[-30.5,-20.8,0,11,9],[-20.8,-18.2,0,10,9],[-15,-12.4,0,10,9],[-12.4,-2.4,0,10,6],[-2.4,30.5,0,14,9],[-30.7,-30.1,11,40.2,4.6],[-30.5,-21,40.2,48.7,8],[-21,30.5,34.3,48.7,4.6],[-5.2,30.5,13.6,34.4,4.6],[-29,-5,31.2,34.4,4.6],[-24.9,-23.4,13.1,13.6,4],[-23.15,-18,20.1,25.15,.75]],
   paliers:[[-30,-2,10,31.3,()=>.02],[-18.3,-14.9,-1,10.5,()=>.02]],pose:[-20,-10,-2,31,.08]}];
export async function creerMonuments({sc,gl,air,paquet,sol,W2,H2,fichier='monuments.png'}){
  const B=await paquet(fichier),t=4+B.getUint32(0,true),D=JSON.parse(new TextDecoder().decode(new Uint8Array(B.buffer,B.byteOffset+4,t-4)));
  const mat=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'monu',{tete:'attribute vec3 aP;attribute vec4 aG;varying vec3 vP;flat varying vec4 vG;\n',corps:'vP=aP;vG=aG;'},{tete:`varying vec3 vP;flat varying vec4 vG;
    float hm(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*7.13);}
    float bm(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hm(i),hm(i+vec2(1,0)),f.x),mix(hm(i+vec2(0,1)),hm(i+vec2(1,1)),f.x),f.y);}\n`,couleur:`
    {float g=floor(vG.w+.5);vec3 n=normalize(vG.xyz);bool plat=abs(n.y)>.6;vec2 q=plat?vP.xz:vec2(vP.x*n.z-vP.z*n.x,vP.y);vec2 w=max(fwidth(q),vec2(1e-4));float px=max(w.x,w.y);vec3 c=diffuseColor.rgb;
    float b1=bm(q*.35),b2=bm(q*2.3);
    if(g>.5&&g<2.5||g>4.5&&g<5.5){float f=g<1.5?1.:0.,h=g>4.5?.62:f>.5?.46:.40,l=g>4.5?.95:f>.5?1.05:.92,ra=floor(q.y/h),de=hm(vec2(ra,3.))*.8,x=q.x/l+de+ra*.5,bl=floor(x),s=hm(vec2(bl,ra)+7.);
      float jx=min(fract(x),1.-fract(x))*l,jy=min(fract(q.y/h),1.-fract(q.y/h))*h,e=f>.5?.016:.010,j=max(1.-smoothstep(e,e+w.x*1.2,jx),1.-smoothstep(e,e+w.y*1.2,jy));
      float loin=1.-smoothstep(.10,.45,px);c*=mix(1.,.80+.42*s,loin)*(.84+.30*b1)*(.93+.14*b2);
      if(f>.5&&!plat){float co=bm(vec2(q.x*1.3,q.y*.12)),bl2=smoothstep(.70,.86,bm(vec2(q.x*.9+5.,q.y*.28)))*smoothstep(.35,.7,b1);c*=1.-.45*smoothstep(.45,.85,co);c=mix(c,vec3(.50,.49,.46),bl2*.55);c=mix(c,vec3(.56,.55,.52),j*loin*.80);c+=vec3(.035)*(1.-loin);}
      else if(g>4.5)c*=1.-.42*j*loin;
      else{c=mix(c,c*1.5+.02,j*loin*.38);c*=1.-.34*smoothstep(.55,.9,bm(vec2(q.x*1.1,q.y*.10)));}}
    else if(g>2.5&&g<3.5){float y=fract(q.y/.115),k=1.-smoothstep(.03,.10,w.y);c*=mix(.80,.50+.62*y,k);}
    else if(g>3.5&&g<4.5){float k=1.-smoothstep(.03,.10,px);vec2 r=vec2(vP.x,vP.z);float o=.5+.5*sin((abs(vG.x)>abs(vG.z)?r.y:r.x)*41.);c*=mix(1.,.76+.28*o,k)*(.86+.22*b1);}
    else if(g>5.5){float co=bm(vec2(q.x*1.7,q.y*.16));c*=(.93+.10*b1)*(.965+.07*b2);if(!plat)c*=1.-.13*smoothstep(.55,.95,co)*smoothstep(.3,.7,b1);}
    diffuseColor.rgb=c;}`});
  const L=[];for(const m of MONU){const d=D[m.id];if(!d)continue;const g=await gl.parseAsync(new Uint8Array(B.buffer,B.byteOffset+t+d[0],d[1]).slice().buffer,''),A=[];g.scene.updateMatrixWorld(true);
    const cs=Math.cos(m.r),sn=Math.sin(m.r),dc=m.decale||0;let ox=(m.e-528000)/1000-W2,oz=(7806000-m.n)/1000-H2;
    // repère du plan (x, y) en mètres vers la carte ; decale : le modèle part de la façade, pas du centre
    const vers=(x,y)=>{const Y=y-dc;return[ox+(x*cs-Y*sn)/1000,oz+(-x*sn-Y*cs)/1000]},de=(X,Z)=>{const a=(X-ox)*1000,b=(Z-oz)*1000;return[a*cs-b*sn,-(a*sn+b*cs)+dc]};
    let y0=0;if(m.pose){const[a,b,c,e,h]=m.pose;y0=-1e9;for(let i=0;i<=20;i++)for(let j=0;j<=12;j++){const[X,Z]=vers(a+(b-a)*i/20,c+(e-c)*j/12);y0=Math.max(y0,sol(X,Z))}y0+=h/1000}
    let yl=0;if(m.libre){const[a,b,c,e,h]=m.libre,[X,Z]=vers((a+b)/2,(c+e)/2);yl=sol(X,Z)+h/1000-y0} // une pièce à part, posée sur son propre terrain
    g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.clone();q.applyMatrix4(o.matrixWorld);const P=q.attributes.position,N=q.attributes.normal,n=P.count,G=new Float32Array(n*4),C=new Float32Array(n*3),W=new Float32Array(n*3),V=new Float32Array(n*3),k=GENRE[o.material.name[0]]||0,c=o.material.color;
      for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),e=N.getZ(i),[X,Z]=vers(x,-z);W[i*3]=X-ox;W[i*3+1]=(m.pente||m.coule&&-z<m.libre[3]&&-z>m.libre[2]?sol(X,Z):y0)+(m.libre&&!m.coule&&-z<m.libre[3]&&-z>m.libre[2]?yl:0)+y/1000;W[i*3+2]=Z-oz;V[i*3]=a*cs+e*sn;V[i*3+1]=b;V[i*3+2]=-a*sn+e*cs;G.set([a,b,e,k],i*4);C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}
      const h=new T.BufferGeometry();h.setAttribute('aP',P);h.setAttribute('aG',new T.BufferAttribute(G,4));h.setAttribute('position',new T.BufferAttribute(W,3));h.setAttribute('normal',new T.BufferAttribute(V,3));h.setAttribute('color',new T.BufferAttribute(C,3));h.setIndex(q.index);A.push(h)});
    const M=new T.Mesh(mergeGeometries(A),mat);M.position.set(ox,0,oz);M.castShadow=M.receiveShadow=true;M.visible=false;sc.add(M);L.push({...m,ox,oz,y0,vers,de,mesh:M})}
  const dans=(R,p,d=0)=>R.some(r=>p[0]>r[0]-d&&p[0]<r[1]+d&&p[1]>r[2]-d&&p[1]<r[3]+d),pres=(X,Z)=>L.filter(m=>Math.abs(X-m.ox)<.13&&Math.abs(Z-m.oz)<.13);
  return{L,
    retire:(X,Z)=>pres(X,Z).some(m=>{const p=m.de(X,Z);return dans(m.vide,p)&&!(m.garde&&dans(m.garde,p)&&!dans(m.murs,p,1))}),
    emprise:(X,Z)=>pres(X,Z).some(m=>dans(m.vide,m.de(X,Z),1.5)),
    haut:(X,Z)=>{let h=-1;for(const m of pres(X,Z)){const p=m.de(X,Z);for(const r of m.murs)if(p[0]>r[0]&&p[0]<r[1]&&p[1]>r[2]&&p[1]<r[3])h=Math.max(h,(m.pente?sol(X,Z):m.y0)+r[4]/1000)}return h},
    palier:(X,Z)=>{let h=sol(X,Z);for(const m of pres(X,Z)){const p=m.de(X,Z);for(const r of m.paliers)if(p[0]>r[0]&&p[0]<r[1]&&p[1]>r[2]&&p[1]<r[3])h=Math.max(h,m.y0+r[4](p[0],p[1])/1000);if(m.pente&&dans(m.vide,p))h+=.00003}return h},
    nom:(X,Z)=>{const m=pres(X,Z).find(m=>dans(m.vide,m.de(X,Z),14));return m?m.nom:''},
    montrer:(x,z,h,v)=>{for(const m of L)m.mesh.visible=v&&Math.hypot(x-m.ox,z-m.oz,h)<9}};
}
