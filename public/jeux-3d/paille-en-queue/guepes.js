// Trois guêpes de La Réunion (orangée, rayée, jaune) : modèles Blender de KWélafé allégés (guepes-data.js).
// Insectes : toujours bien plus petits que les oiseaux (tec-tec = .007), ailes qui battent, vol en 8 près du papangue. ?guepes=0 pour couper.
import {GUEPES} from './guepes-data.js';
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};
export function creerGuepes({T,scene,E,solKm}){
  const TAILLE=.0040; // ≈ 57 % d'un tec-tec : visible, jamais plus gros qu'un oiseau
  const noms=['orangee','rayee','jaune'];
  const matAile=new T.MeshStandardMaterial({color:0xe6d9b0,transparent:true,opacity:.38,roughness:.3,side:T.DoubleSide,depthWrite:false});
  const liste=noms.map((nom,k)=>{
    const D=GUEPES[nom],nv=D.nv;
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3);
    const p16=new Int16Array(b64(D.pos)),n8=new Int8Array(b64(D.nor)),c8=new Uint8Array(b64(D.col));
    for(let i=0;i<nv*3;i++){pos[i]=p16[i]/20000;nor[i]=n8[i]/127;col[i]=Math.pow(c8[i]/255,2.2);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(new Uint16Array(b64(D.idx)),1));
    const corps=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.05,side:T.DoubleSide}));
    corps.frustumCulled=false;
    const racine=new T.Group();racine.add(corps);
    const ailes=D.wings.map((w,j)=>{
      const wp=new Int16Array(b64(w.pos)),n=w.nv,P=new Float32Array(n*3);let mx=0;
      for(let i=0;i<n*3;i++)P[i]=wp[i]/20000;for(let i=0;i<n;i++)mx+=P[i*3];
      const wg=new T.BufferGeometry();wg.setAttribute('position',new T.BufferAttribute(P,3));wg.setIndex(new T.BufferAttribute(new Uint16Array(b64(w.idx)),1));wg.computeVertexNormals();
      const m=new T.Mesh(wg,matAile);m.frustumCulled=false;m.position.fromArray(w.root);
      const cote=Math.abs(mx/n)>.002?Math.sign(mx/n):(j%2?-1:1);
      racine.add(m);return {m,cote,paire:j>>1};
    });
    const o=new T.Group();o.add(racine);o.scale.setScalar(TAILLE);o.visible=false;scene.add(o);
    return {o,racine,ailes,k,etat:'absent',t:Math.random()*10,minut:12+k*14+Math.random()*10,tv:0,duree:50+Math.random()*40,x:0,y:0,z:0,vx:0,vz:0,ph:k*2.1,rx:.05+k*.018,w:.7+k*.23};
  });
  const tmp=new T.Vector3();
  function tick(dt){
    if(dt<=0)return;
    for(const g of liste){
      g.t+=dt;
      if(g.etat==='absent'){g.minut-=dt;if(g.minut<=0){g.etat='visite';g.tv=0;const fx=Math.sin(E.cap),fz=Math.cos(E.cap);g.x=E.x+fx*.4+fz*(g.k-1)*.2;g.z=E.z+fz*.4-fx*(g.k-1)*.2;g.y=E.y+.02;g.o.visible=true;}else continue;}
      g.tv+=dt;
      const fx=Math.sin(E.cap),fz=Math.cos(E.cap),a=g.t*g.w+g.ph;
      // vol en 8 devant le papangue, chacune sa taille d'orbite
      const av=.16+Math.sin(a*2)*g.rx*.5,co=(g.k-1)*.07+Math.cos(a)*g.rx;
      let tx=E.x+fx*av+fz*co,tz=E.z+fz*av-fx*co,ty=E.y+.015+Math.sin(a*1.7)*.012;
      if(g.etat==='depart'){g.x+=g.vx*dt;g.z+=g.vz*dt;g.y+=.02*dt;tmp.set(g.x-E.x,0,g.z-E.z);if(tmp.length()>.8){g.o.visible=false;g.etat='absent';g.minut=50+Math.random()*70;continue;}}
      else{const kk=Math.min(1,dt*1.6);g.vx=(tx-g.x)/Math.max(dt,.001)*kk;g.vz=(tz-g.z)/Math.max(dt,.001)*kk;g.x+=(tx-g.x)*kk;g.z+=(tz-g.z)*kk;g.y+=(ty-g.y)*kk;
        if(g.tv>g.duree){g.etat='depart';const s=g.k%2?1:-1;g.vx=fz*s*.35+fx*.1;g.vz=-fx*s*.35+fz*.1;}}
      const sol=solKm(g.x,g.z);if(g.y<sol+.006)g.y=sol+.006;
      g.o.position.set(g.x,g.y,g.z);
      const v=Math.hypot(g.vx,g.vz);if(v>.01)g.o.rotation.y=Math.atan2(g.vx,g.vz);
      g.racine.rotation.x=Math.min(.5,v*1.2); // penche en avançant
      const bat=Math.sin(g.t*110+g.k);   // battement rapide (≈ 17 Hz perçus)
      for(const w of g.ailes){w.m.rotation.z=w.cote*(.15+.85*bat*(w.paire?.85:1));}
    }
  }
  return {tick,liste};
}
