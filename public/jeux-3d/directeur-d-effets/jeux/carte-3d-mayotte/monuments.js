// Les monuments de Mayotte, modelés dans Blender (outils/carte-mayotte/monuments.py) : la mosquée de Tsingoni, avec ses deux mausolées.
// Ils remplacent les bâtiments simples de leur emprise. Longueurs des modèles en mètres ; x et -z du modèle = est et nord du bâtiment. Repris de jeux/carte-3d-maurice/monuments.js, en plus court.
// Le minaret de 1994, œuvre protégée d'un architecte, n'est pas reproduit : une tour simple tient sa place, à la bonne hauteur. La salle de prière est fermée et n'est pas montrée.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const GENRE={f:1,b:2,l:3,t:4,d:5,s:6,h:7,g:8,o:0};
// centre [est, nord] en EPSG:4471, angle du modèle, emprise vidée de ses bâtiments et de ses arbres, murs [x0,x1,y0,y1,haut], pose : où prendre le niveau du sol
export const MONU=[
  {id:'tsingoni',nom:'La mosquée de Tsingoni',e:511569.9,n:8586105.2,r:.105,vide:[[-28.6,6.5,-13.4,17.6],[-5.6,-.2,17,23],[2.8,9.4,6,11.6]],
   murs:[[-4.6,5.9,-6.6,6.1,3.6],[.4,2.2,6,7.3,2.6],[-5.1,3.7,-13,-6.6,3],[-28.1,-4.8,-9.7,17.1,7.4],[-5.1,-.7,18,22.4,18],[3.2,6.2,7.9,10.9,2.6],[5.8,8.9,8,11.1,2.6]],pose:[-4,8,-6,16,.06]}];
export async function creerMonuments({sc,gl,air,paquet,sol,fichier='monuments.png'}){
  const B=await paquet(fichier),t=4+B.getUint32(0,true),D=JSON.parse(new TextDecoder().decode(new Uint8Array(B.buffer,B.byteOffset+4,t-4)));
  const faire=o=>air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...o}),'monu',{tete:'attribute vec3 aP;attribute vec4 aG;varying vec3 vP;flat varying vec4 vG;\n',corps:'vP=aP;vG=aG;'},{tete:`varying vec3 vP;flat varying vec4 vG;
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
    else if(g>7.5){float l=1.-smoothstep(.02,.10,px);c*=(.84+.24*b1)*(.92+.16*b2);c*=1.+(hm(floor(q*34.))-.5)*.45*l;}
    else if(g>6.5){float l=1.-smoothstep(.03,.14,px);c=mix(c,vec3(.34,.33,.13),smoothstep(.45,.85,bm(q*.09))*.5);c*=(.74+.44*b1)*(.84+.32*b2);c*=1.+(hm(floor(q*vec2(26.,19.)))-.5)*.5*l;}
    else if(g>5.5){float co=bm(vec2(q.x*1.7,q.y*.16));c*=(.93+.10*b1)*(.965+.07*b2);if(!plat)c*=1.-.13*smoothstep(.55,.95,co)*smoothstep(.3,.7,b1);}
    diffuseColor.rgb=c;}`});
  const mat=faire({}),L=[];
  for(const m of MONU){const d=D[m.id];if(!d)continue;const g=await gl.parseAsync(new Uint8Array(B.buffer,B.byteOffset+t+d[0],d[1]).slice().buffer,''),A=[];g.scene.updateMatrixWorld(true);
    const cs=Math.cos(m.r),sn=Math.sin(m.r),ox=m.e/1000-511,oz=8587-m.n/1000;
    const vers=(x,y)=>[ox+(x*cs-y*sn)/1000,oz+(-x*sn-y*cs)/1000],de=(X,Z)=>{const a=(X-ox)*1000,b=(Z-oz)*1000;return[a*cs-b*sn,-(a*sn+b*cs)]};
    const H=[];g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.clone();q.applyMatrix4(o.matrixWorld);const P=q.attributes.position,N=q.attributes.normal,n=P.count,G=new Float32Array(n*4),C=new Float32Array(n*3),W=new Float32Array(n*3),V=new Float32Array(n*3),k=GENRE[o.material.name[0]]||0,c=o.material.color;
      for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),e=N.getZ(i),[X,Z]=vers(x,-z);W[i*3]=X-ox;W[i*3+1]=y/1000;W[i*3+2]=Z-oz;V[i*3]=a*cs+e*sn;V[i*3+1]=b;V[i*3+2]=-a*sn+e*cs;G.set([a,b,e,k],i*4);C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}
      const h=new T.BufferGeometry();h.setAttribute('aP',P);h.setAttribute('aG',new T.BufferAttribute(G,4));h.setAttribute('position',new T.BufferAttribute(W,3));h.setAttribute('normal',new T.BufferAttribute(V,3));h.setAttribute('color',new T.BufferAttribute(C,3));h.setIndex(q.index);A.push(h)});
    const M=new T.Mesh(mergeGeometries(A),mat);M.position.set(ox,0,oz);M.castShadow=M.receiveShadow=true;M.visible=false;sc.add(M);L.push({...m,ox,oz,y0:0,vers,de,mesh:M,cale:false})}
  // le relief fin arrive avec le carré de 5 km : le niveau du monument se relit à ce moment-là
  function caler(){for(const m of L){const[a,b,c,e,h]=m.pose;let y=-1e9;for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){const[X,Z]=m.vers(a+(b-a)*i/12,c+(e-c)*j/12);y=Math.max(y,sol(X,Z))}m.y0=y+h/1000;m.mesh.position.y=m.y0}}
  caler();
  const dans=(R,p,d=0)=>R.some(r=>p[0]>r[0]-d&&p[0]<r[1]+d&&p[1]>r[2]-d&&p[1]<r[3]+d),pres=(X,Z)=>L.filter(m=>Math.abs(X-m.ox)<.06&&Math.abs(Z-m.oz)<.06);
  return{L,caler,
    retire:(X,Z)=>pres(X,Z).some(m=>dans(m.vide,m.de(X,Z))),
    emprise:(X,Z)=>pres(X,Z).some(m=>dans(m.vide,m.de(X,Z),1.5)),
    haut:(X,Z)=>{let h=-1;for(const m of pres(X,Z)){const p=m.de(X,Z);for(const r of m.murs)if(p[0]>r[0]&&p[0]<r[1]&&p[1]>r[2]&&p[1]<r[3])h=Math.max(h,m.y0+r[4]/1000)}return h},
    nom:(X,Z)=>{const m=pres(X,Z).find(m=>dans(m.vide,m.de(X,Z),12));return m?m.nom:''},
    montrer:(x,z,h,v)=>{for(const m of L)m.mesh.visible=v&&Math.hypot(x-m.ox,z-m.oz,h)<7}};
}
