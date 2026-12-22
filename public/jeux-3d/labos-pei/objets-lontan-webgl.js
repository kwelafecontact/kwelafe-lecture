/* Pont WebGL pour les maillages historiques. Les mêmes pièces et états
   que le dessin technique sont utilisés, sans remplacer ses commandes. */
import * as T from '../commun/three.module.js';
const host=document.querySelector('.scene'), cover=document.getElementById('cv');
let renderer;
const canvas=document.createElement('canvas');
canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
host.insertBefore(canvas,cover);
try {renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});}catch(e){canvas.remove();}
if(renderer){
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,2000),room=new T.Group(),pieces=new T.Group();scene.add(room,pieces);
 scene.background=new T.Color(0xc8d7ce);
 const hemi=new T.HemisphereLight(0xffeed7,0x69745a,2.1);scene.add(hemi);
 const sun=new T.DirectionalLight(0xfff0d7,2.3);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00015;sun.shadow.normalBias=.10;
 const fill=new T.DirectionalLight(0xb7d8ea,.7);scene.add(fill);
 let active=true, key='', last=0,w0=0,h0=0,ray=new T.Raycaster(), materials=new Map();
 function mat(c,rough=.8,metal=0){return new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal})}
 function box(g,w,h,d,x,y,z,m){let o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o}
 function cyl(g,r,h,x,y,z,m){let o=new T.Mesh(new T.CylinderGeometry(r,r,h,32),m);o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o}
 function clear(g,doMat){while(g.children.length){let o=g.children.pop();o.traverse(m=>{if(m.geometry)m.geometry.dispose();if(doMat&&m.material){if(m.material.map)m.material.map.dispose();m.material.dispose();}})}}
 const wood=mat(0x855b36),lightWood=mat(0xb18a57),wall=mat(0xe4d8bd),shutter=mat(0x548078),green=mat(0x527e45),steel=mat(0x9ca7a9,.4,.6),cream=mat(0xf1e8d2);
 const wt=document.createElement('canvas');wt.width=512;wt.height=256;let wg=wt.getContext('2d');wg.fillStyle='#b49b81';wg.fillRect(0,0,512,256);let rseed=37;function rand(){rseed=rseed*16807%2147483647;return rseed/2147483647}for(let j=0;j<450;j++){let y=rand()*256;wg.strokeStyle=rand()>.5?'rgba(65,39,20,.14)':'rgba(255,230,204,.16)';wg.lineWidth=rand()+.25;wg.beginPath();wg.moveTo(0,y);wg.bezierCurveTo(170,y+rand()*5,360,y-rand()*5,512,y);wg.stroke()}let woodTex=new T.CanvasTexture(wt);woodTex.colorSpace=T.SRGBColorSpace;wood.map=woodTex;wood.bumpMap=woodTex;wood.bumpScale=.05;
 function scenery(k){clear(room,false);let g=new T.Group();room.add(g);
   // All dimensions in units of one object height; wall remains behind the viewing angle.
   box(g,4,.16,2.7,0,-.12,-.22,wood);
   for(let j=0;j<12;j++)box(g,.006,.006,2.7,-1.95+j*.35,-.036,-.22,lightWood);
   box(g,6,3.2,.12,0,1.5,-1.6,wall);
   const accent={lampe:0x63877a,fer:0x90a99e,moulin:0x727d55,gramo:0x809291,horloge:0x6a8072}[k];
   const accentM=mat(accent);box(g,6,.48,.06,0,.24,-1.51,accentM);
   // Window in a Creole room. Exterior ridges and foliage are separate geometry.
   let x=k==='horloge'?-.95:-.8;box(g,1.7,1.55,.02,x,1.62,-1.50,mat(0xb7d5da));
   for(let j=0;j<9;j++){let ridge=box(g,.22,.35+(j%3)*.10,.025,x-.75+j*.18,1.16,-1.47,mat(j%2?0x7d9d81:0x6d906f));ridge.rotation.z=(j%3-1)*.32;}
   for(let s of [-1,1]){box(g,.55,1.55,.08,x+s*1.14,1.62,-1.45,shutter);
     for(let yy of [1.01,2.22])box(g,.55,.055,.05,x+s*1.14,yy,-1.39,lightWood);
     let brace=box(g,.05,1.34,.05,x+s*1.14,1.62,-1.39,lightWood);brace.rotation.z=s*.35;
     box(g,.06,1.65,.08,x+s*.86,1.62,-1.36,wood);
   }box(g,1.85,.08,.14,x,2.44,-1.36,wood);box(g,1.85,.10,.30,x,.82,-1.36,wood);
   for(let j=0;j<18;j++){let l=box(g,.11,.11,.06,-2.1+j*.25,2.65,-1.41,cream);l.rotation.z=Math.PI/4;}
   if(k==='lampe'){box(g,1.2,.1,.76,1.24,.15,-1.1,wood);for(let j=0;j<4;j++)box(g,.23,.48,.30,.87+j*.23,.42,-1.12,mat([0x95764b,0x95584c,0x566e60,0xb7a583][j]));}
   if(k==='fer'){box(g,1.45,.07,.85,1.32,.08,-1.1,cream);for(let j=0;j<5;j++)box(g,1.25,.04,.5,1.32,.13+j*.04,-1.11,mat(j%2?0xc0ad8e:0xe9e0cc));}
   if(k==='moulin'){box(g,1.25,.08,.32,1.08,1.03,-1.91,wood);for(let j=0;j<3;j++){cyl(g,.13,.32,.72+j*.36,1.23,-1.83,cream);cyl(g,.14,.045,.72+j*.36,1.42,-1.83,steel);}}
   if(k==='gramo'){box(g,1.2,1.1,.42,1.3,.55,-1.65,wood);for(let j=0;j<8;j++){let m=box(g,.055,.55,.38,.98+j*.08,.84,-1.40,mat(j%2?0xa9987b:0x3f4339));m.rotation.z=.09;}}
   if(k==='horloge'){box(g,.65,.7,.42,1.25,.36,-1.6,wood);cyl(g,.19,.28,1.25,.84,-1.6,cream);for(let j=0;j<7;j++){let l=new T.Mesh(new T.SphereGeometry(.12,12,8),green);l.position.set(1.25+.18*Math.sin(j),1.08+j*.05,-1.6+.1*Math.cos(j));l.scale.set(1,.35,1.45);g.add(l);}}
 }
 function getMat(m){let id=m.c.join(',')+'|'+(m.a??1)+'|'+m.ks+'|'+(m.emis?1:0);if(!materials.has(id)){let c=new T.Color().setRGB(...m.c.map(x=>Math.max(0,Math.min(255,x))/255),T.SRGBColorSpace);materials.set(id,new T.MeshStandardMaterial({color:c,roughness:m.veine?.83:m.ks>.5?.32:.65,metalness:m.ks>.38&&m.a==null?.55:0,side:T.DoubleSide,transparent:m.a!=null,opacity:m.a??1,depthWrite:m.a==null,emissive:m.emis?c:0,emissiveIntensity:m.emis?1.4:0}));}return materials.get(id)}
 function rebuild(faces,bridge,state){
   clear(pieces,false);let buckets=new Map();
   for(let f of faces){
    if(!f.p||f.p.length<3)continue;
    let m=getMat(f.m);let id=m.uuid+'|'+f.pc;let b=buckets.get(id);if(!b){b={p:[],n:[],m,name:f.pc};buckets.set(id,b);}
    for(let i=1;i<f.p.length-1;i++){
      let q=[f.p[0],f.p[i],f.p[i+1]],a=new T.Vector3(...q[1]).sub(new T.Vector3(...q[0])),v=new T.Vector3(...q[2]).sub(new T.Vector3(...q[0])),nn=new T.Vector3(...f.n);if(a.cross(v).dot(nn)<0)q=[q[0],q[2],q[1]];
      for(let pt of q){b.p.push(...pt);let ix=f.p.indexOf(pt);let ns=f.o&&f.o.n0?(ix===0||ix===3?f.o.n0:f.o.n1):f.n;b.n.push(...ns)}
    }
   }
   for(let b of buckets.values()){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));geo.computeBoundingSphere();let m=new T.Mesh(geo,b.m);m.userData.piece=b.name;m.castShadow=!b.m.transparent;m.receiveShadow=true;pieces.add(m)}
   // Dials and clock movement originally drawn with Canvas: turn them into textured physical planes.
   for(let f of faces){if(!f.detail)continue;let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d');g.translate(128,128);g.scale(10,10);try{bridge.paint(g,f.detail)}catch(e){continue}let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
      let m=new T.Mesh(new T.PlaneGeometry(25.6,25.6),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(...f.w);m.position.z+=.08;m.userData.piece=f.pc;m.userData.ownMat=true;pieces.add(m);}
   if(state.k==='lampe'&&state.s.niv>6&&state.s.meche>0){let f=state.s.meche/9;let flame=new T.Mesh(new T.SphereGeometry(1,20,12),new T.MeshBasicMaterial({color:0xffae3e}));flame.position.set(0,31.2+17*state.V.E,0);flame.scale.set(.5,.8+f*.9,.27);flame.userData.piece='La flamme';pieces.add(flame);}
 }
 // Dispose per-frame canvas materials only; shared metal/wood material cache stays alive.
 function cleanupOwn(){for(let m of pieces.children)if(m.userData.ownMat){m.material.map?.dispose();m.material.dispose();}else if(m.userData.piece==='La flamme'&&m.material.isMeshBasicMaterial)m.material.dispose();}
 const btn=document.createElement('button');btn.className='btn';btn.textContent='Vue technique 2,5D';document.getElementById('vue').appendChild(btn);
 btn.onclick=()=>{active=!active;btn.textContent=active?'Vue technique 2,5D':'Vue 3D immersive';canvas.style.display=active?'block':'none';last=0;};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;canvas.style.display='none';btn.textContent='Vue 3D indisponible';});
 window.KWObjetsGL={
   draw(faces,state,bridge){if(!active)return false;
    const V=state.V,H=state.o.haut,now=performance.now();if(V.w<2||V.h<2||V.s<=0)return false;
    canvas.style.display='block';if(V.w!==w0||V.h!==h0){w0=V.w;h0=V.h;renderer.setSize(w0,h0,false)}
    if(state.k!==key){key=state.k;scenery(key);last=0;}let unit=Math.max(H,state.o.larg*.85);room.scale.setScalar(unit);room.rotation.y=-V.yaw;
    let y=(V.gy-V.h*.5)/(V.s*Math.cos(V.pitch)),halfW=V.w/(2*V.s),halfH=V.h/(2*V.s),d=unit*4;
    cam.left=-halfW;cam.right=halfW;cam.top=halfH;cam.bottom=-halfH;cam.near=.1;cam.far=unit*18;
    cam.position.set(-Math.sin(V.yaw)*Math.cos(V.pitch)*d,y+Math.sin(V.pitch)*d,Math.cos(V.yaw)*Math.cos(V.pitch)*d);cam.lookAt(0,y,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    sun.position.set(-unit*1.2,unit*2.7,unit*2);sun.target.position.set(0,H*.4,0);let sh=sun.shadow.camera;sh.left=-unit;sh.right=unit;sh.top=unit;sh.bottom=-unit;sh.near=.1;sh.far=unit*8;sh.updateProjectionMatrix();fill.position.set(unit,unit,unit);
    if(now-last>65||last===0){cleanupOwn();rebuild(faces,bridge,state);last=now;}
    renderer.render(scene,cam);return true;
   },
   pick(x,y,V){if(!active)return null;ray.setFromCamera(new T.Vector2(x/V.w*2-1,-y/V.h*2+1),cam);let h=ray.intersectObjects(pieces.children,false).find(a=>a.object.userData.piece);return h?h.object.userData.piece:null;}
 };
}
