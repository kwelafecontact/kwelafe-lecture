// La lumière dans la maison de Boisvilliers : le soleil du jeu entre par les fenêtres (carte d'ombres cadrée par KwFX Ombres),
// les meubles et les objets posent une ombre douce, et le soir les lampes à pétrole et les lustres éclairent et font leurs ombres.
// Tout est calculé dans le repère de la maison, en mètres ; les cartes ne sont refaites que si le soleil change.
const LAMPES=12;
export function eclairer(T,ren,BVI,dehors,plan){
  const O=window.KwFX_OMBRES,[F0,F1]=plan.F,dedans=BVI.o.geometry,petit=Math.min(screen.width,screen.height)<700;
  const sc=new T.Scene(),rien=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});sc.overrideMaterial=rien;
  const corps=[dedans,dehors].map(g=>{const m=new T.Mesh(g,rien);m.scale.setScalar(1000);m.frustumCulled=false;sc.add(m);return m});
  const cible=(l,h,ombre)=>{const t=new T.WebGLRenderTarget(l,h,{depthBuffer:true});t.depthTexture=new T.DepthTexture(l,h,T.UnsignedIntType);
    if(ombre){t.depthTexture.compareFunction=T.LessEqualCompare;t.depthTexture.magFilter=t.depthTexture.minFilter=T.LinearFilter}return t};
  const rendre=(t,cam)=>{const av=ren.getRenderTarget();ren.setRenderTarget(t);ren.clear();ren.render(sc,cam);ren.setRenderTarget(av)};
  // ---------- ce qui dépasse sous chaque plafond (vu d'en haut) : les ombres des meubles et des objets
  const X0=-8.2,X1=7.6,Z0=-17.8,Z1=1,HAUT=3.02,PROF=3.2;
  const H=[F0,F1].map(F=>{const c=new T.OrthographicCamera(-(X1-X0)/2,(X1-X0)/2,(Z1-Z0)/2,-(Z1-Z0)/2,0,PROF);c.up.set(0,0,-1);c.position.set((X0+X1)/2,F+HAUT,(Z0+Z1)/2);c.lookAt((X0+X1)/2,0,(Z0+Z1)/2);
    const t=cible(petit?384:512,petit?448:600);rendre(t,c);return t});
  // ---------- le soleil
  const taille=petit||matchMedia('(pointer:coarse)').matches?1024:2048,MAP=cible(taille,taille,true),cs=new T.OrthographicCamera(-1,1,1,-1,.5,60);
  const lampes=[0,1].map(n=>(plan.lampes||[]).filter(l=>(l[2]>F1-.05?1:0)===n).map(l=>new T.Vector3(l[0],l[2],-l[1])));
  const tableau=n=>Array.from({length:LAMPES},(_,i)=>lampes[n][i]||new T.Vector3(0,-99,0));
  const U={uSun:{value:MAP.depthTexture},uMs:{value:new T.Matrix4()},uL:{value:new T.Vector3(0,1,0)},uCs:{value:new T.Color(0,0,0)},uNu:{value:0},uNb:{value:new T.Vector2()},
    uBas:{value:H[0].depthTexture},uEt:{value:H[1].depthTexture},uLb:{value:tableau(0)},uLe:{value:tableau(1)},uT:{value:1/taille}};
  const mat=BVI.o.material;
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='varying vec3 vLm;varying vec3 vNm;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLm=position*1000.;vNm=normal;');
    s.fragmentShader=`varying vec3 vLm;varying vec3 vNm;
uniform highp sampler2DShadow uSun;uniform sampler2D uBas,uEt;uniform mat4 uMs;uniform vec3 uL,uCs,uLb[${LAMPES}],uLe[${LAMPES}];uniform float uNu,uT;uniform vec2 uNb;
float dessus(float et,vec2 q,float F){vec2 uv=vec2((q.x-(${X0.toFixed(2)}))/${(X1-X0).toFixed(2)},(${Z1.toFixed(2)}-q.y)/${(Z1-Z0).toFixed(2)});
 float d=et>.5?texture2D(uEt,uv).x:texture2D(uBas,uv).x;return F+${HAUT}-d*${PROF};}
float soleilVu(vec3 p,vec3 n){vec4 q=uMs*vec4(p+n*.025,1.);vec3 c=q.xyz/q.w;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.)return 1.;
 float s=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i-(i/3)*3-1),float(i/3-1));s+=texture(uSun,vec3(c.xy+o*uT*1.4,c.z-.0004));}return s/9.;}
// ombre douce de ce qui est posé juste au-dessus : pieds de table, sièges, objets
float posee(float et,vec3 p,float F){float s=0.;for(int i=0;i<12;i++){float a=float(i)*2.39996,r=.05+.022*float(i);
 float dh=dessus(et,p.xz+vec2(cos(a),sin(a))*r,F)-p.y;s+=smoothstep(.015,.09,dh)*(1.-smoothstep(.7,1.5,dh));}return s/12.;}
// une lampe : on remonte vers la flamme, ce qui dépasse en chemin (mur, meuble) fait de l'ombre
float vers(float et,vec3 p,vec3 l,float F){float v=1.;vec3 d=l-p;float L=length(d.xz);
 for(int i=1;i<=9;i++){float t=float(i)/10.;if((1.-t)*L<.28)break;vec3 q=p+d*t;float dh=dessus(et,q.xz,F)-q.y;if(dh>.04&&q.y<F+2.7)v*=.3;}return v;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{vec3 p=vLm,n=normalize(vNm);if(!gl_FrontFacing)n=-n;float et=p.y>${(F1-.08).toFixed(2)}?1.:0.,F=et>.5?${F1.toFixed(2)}:${F0.toFixed(2)};
 float occ=posee(et,p+n*.05,F);
 vec3 lum=diffuse*mix(.7,1.,uNu*.35)*(1.-.5*occ);
 float nd=dot(n,uL);if(nd>0.&&uCs.r+uCs.g+uCs.b>.001)lum+=uCs*sqrt(nd)*soleilVu(p,n);
 if(uNu>0.){float e=0.;for(int i=0;i<${LAMPES};i++){vec3 l=et>.5?uLe[i]:uLb[i];if(l.y<-9.)break;vec3 d=l-p;float D=length(d);if(D>5.5)continue;
   float a=(1.-smoothstep(3.,5.5,D))/(1.+D*D*.45)*(.3+.7*max(dot(n,d/D),0.));if(a>.02)e+=a*vers(et,p+n*.06,l,F);}
  lum+=vec3(1.,.62,.28)*min(e,1.25)*uNu*(1.-.35*occ);}
 diffuseColor.rgb=vColor.rgb*lum;}`);
  };
  mat.needsUpdate=true;
  const v=new T.Vector3(),boite={min:[X0,0,Z0],max:[X1,9,Z1]},biais=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  let avant='';
  return{
    // dir : vers le soleil, repère du monde ; couleur : celle du soleil du jeu ; nu : 0 le jour, 1 la nuit
    soleil(dir,couleur,nu){v.copy(dir).normalize().applyAxisAngle(new T.Vector3(0,1,0),-plan.r);
      U.uNu.value=nu;const force=Math.max(0,1-nu*1.15)*Math.min(1,Math.max(0,v.y)*4),m=Math.max(couleur.r,couleur.g,couleur.b)||1;
      U.uCs.value.setRGB(couleur.r/m,couleur.g/m*.95,couleur.b/m*.86).multiplyScalar(.9*force);U.uL.value.copy(v);
      const cle=v.toArray().map(a=>a.toFixed(3)).join();if(cle===avant)return;avant=cle; // même sans soleil la carte est rendue une fois : vide, elle ne se lirait pas
      const k=O.cadrer(boite,v.toArray(),taille,.02,6);
      cs.left=cs.bottom=-k.demi;cs.right=cs.top=k.demi;cs.near=k.pres;cs.far=k.loin;cs.position.fromArray(k.position);cs.up.set(0,1,0);cs.lookAt(k.cible[0],k.cible[1],k.cible[2]);cs.updateProjectionMatrix();cs.updateMatrixWorld();
      rendre(MAP,cs);U.uMs.value.copy(biais).multiply(cs.projectionMatrix).multiply(cs.matrixWorldInverse)},
    etat:()=>({nu:U.uNu.value,soleil:U.uCs.value.r,lampes:lampes.map(l=>l.length),vers:U.uL.value.toArray().map(a=>+a.toFixed(2))}),
  };
}
