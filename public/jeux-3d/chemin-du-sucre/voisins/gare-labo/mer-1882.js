/* La mer de 1880 sur la carte du sucre (chemin.js) : l'eau du Barachois (barachois.js), calme dans le bassin et vive au large, sans son miroir ; ici elle renvoie le ciel. Repère du Barachois. */
/* vive : l'eau d'un jeu, vue de près : plus claire et plus bleue dans le bassin, de petites rides, le fond qui danse au soleil, des moutons plus doux de loin */
export function creerMer({ THREE, scene, groupe, terrain, y, vive = false }) {
  const BRUIT = 'float h_(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}\n';
  function carteDuFond(T) {   /* r : distance au bord (0 à 1 pour 20 m), g : 0 dans le bassin, 1 au large */
  const w = 268, h = 265, K = 2, P = T.geometry.attributes.position, m = new Float32Array(w * h).fill(9), v = new THREE.Vector3(); T.updateMatrix();
  const D = new Float32Array(w * h).fill(1e3), po = (x, z) => { const i = Math.round((x + 460) / K - .5), j = Math.round((z + 470) / K - .5); if (i >= 0 && j >= 0 && i < w && j < h) D[j * w + i] = 0; };
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(T.matrix); if (v.y > .02) po(v.x, v.z); }
  const seg = (L, e = 0) => { for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], n = Math.ceil(Math.hypot(c - a, d - b)); for (let k = 0; k <= n; k++) for (let u = 0; u <= e; u += 1.5) { const q = Math.hypot(c - a, d - b); po(a + (c - a) * k / n - (d - b) / q * u, -(b + (d - b) * k / n + (c - a) / q * u)); } } };
  const BAS = [[-66.2, 172], [-35, 153.8], [-10, 142.2], [4.7, 131.4], [24.6, 101.9], [35.6, 84.5], [50, 61], [56, 46]]; seg(BAS, 14); seg([[-89.4, 178.2], [-81.6, 181]], 12);
  for (let t = 0; t < 2; t++) for (let j0 = 0; j0 < h; j0++) for (let i0 = 0; i0 < w; i0++) { const j = t ? h - 1 - j0 : j0, i = t ? w - 1 - i0 : i0, s = t ? 1 : -1; let d = D[j * w + i]; const f = (a, b, c) => { if (a >= 0 && b >= 0 && a < w && b < h) d = Math.min(d, D[b * w + a] + c); }; f(i + s, j, 2); f(i, j + s, 2); f(i + s, j + s, 2.83); f(i - s, j + s, 2.83); D[j * w + i] = d; }
  const dans = (x, y) => { const G = [[-76, 90], [-78, 122], [-90, 180], [-74, 178], ...BAS, [20, 50], [-40, 60]]; let r = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) if ((G[i][1] > y) !== (G[j][1] > y) && x < (G[j][0] - G[i][0]) * (y - G[i][1]) / (G[j][1] - G[i][1]) + G[i][0]) r = !r; return r; };
  const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; d.set([Math.min(255, D[k] / 20 * 255), dans(-460 + K * (i + .5), 470 - K * (j + .5)) ? 0 : 255, 0, 255], k * 4); }
  const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
  const U = { uT: { value: 0 }, uB: { value: carteDuFond(terrain) }, uZ: { value: new THREE.Matrix4() }, uO: { value: new THREE.Vector3() }, uCh: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e5, 0, 1, 0)) }, uCv: { value: [0, 1, 2, 3].map(() => new THREE.Vector2()) } };
  groupe.updateMatrixWorld(true); U.uZ.value.copy(groupe.matrixWorld).invert();
  const m = new THREE.MeshStandardMaterial({ roughness: .12, metalness: 0, envMapIntensity: 1.5 }), local = s => s.replaceAll('cameraPosition', 'uO');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = 'uniform mat4 uZ;varying vec3 w_;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nw_=(uZ*modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'uniform mat4 uZ;uniform vec3 uO;varying vec3 w_;uniform float uT;uniform sampler2D uB;uniform vec4 uCh[4];uniform vec2 uCv[4];vec2 pe_;float ec_;\n' + BRUIT + `vec3 B_(){vec2 u=(w_.xz-vec2(-460.,-470.))/vec2(536.,530.);return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec3(1.,1.,1.):texture2D(uB,u).rgb;}
float hv(vec2 p,float c){float t=uT;return (n_(p*.9+vec2(t*.35,t*.2))*.5+n_(p*2.3-vec2(t*.5,-t*.3))*.24)*mix(.16,1.,c)+(n_(p*.17+vec2(-t*.11,t*.08))*2.2+n_(p*.052+t*.03)*3.4)*c;}\n` + s.fragmentShader
      .replace('#include <color_fragment>', local(`float si=0.;for(int i=0;i<4;i++){vec4 q=uCh[i];vec2 d=w_.xz-q.xy;float x=dot(d,vec2(q.z,-q.w)),z=abs(dot(d,vec2(q.w,q.z))),t=x/4.6,a=abs(t);if(a<1.&&z<1.6){float g=t>0.?pow(1.-pow(a,2.6),.8):1.-.2*pow(a,3.2),v=pow(clamp((.567-uCv[i].y)/(1.35+.35*t*t),0.,1.),.8);if(z<1.5*g*pow(sin(pow(v,.72)*1.5708),.62)${vive ? '+.05' : '-.03'})discard;}
/* le sillage : deux plis d'écume qui s'ouvrent, un remous derrière */
float ar=-x-3.6;if(ar>0.&&ar<26.){float e=exp(-ar/8.)*uCv[i].x*.55,b=n_(w_.xz*2.3)*.6+n_(w_.xz*6.1)*.4;si+=e*smoothstep(.30,.75,b)*(1.-smoothstep(.0,.55+.05*ar,abs(z-1.0-.20*ar))+.7*(1.-smoothstep(.2,1.0+.04*ar,z)));}else if(x<5.&&x>-4.6)si+=uCv[i].x*.35*smoothstep(.45,.8,n_(w_.xz*4.))*(1.-smoothstep(.05,.5,abs(z-1.55*sqrt(max(0.,1.-a*a*a)))));}
vec3 bb=B_();float loin=length(w_.xz-cameraPosition.xz);float large=bb.g;vec3 fo=mix(${vive ? 'vec3(.022,.118,.122),vec3(.012,.080,.118)' : 'vec3(.060,.088,.078),vec3(.020,.070,.095)'},large);
float bas=1.-smoothstep(0.,.42,bb.r);fo=mix(fo,vec3(.17,.155,.115),bas*.75);fo*=.86+.28*n_(w_.xz*.016+uT*.004);${vive ? '{vec2 q=w_.xz*2.3;q+=.35*vec2(n_(q*1.7+uT*.31),n_(q*1.7-uT*.27+9.));float a=abs(n_(q+uT*.13)-.5),b=abs(n_(q*1.31-uT*.11+4.)-.5),c=pow(clamp(1.-4.*min(a,b),0.,1.),3.);fo+=vec3(.014,.042,.036)*c*(1.-smoothstep(10.,46.,loin))*(1.-.6*large);fo*=mix(1.12,.86,n_(w_.xz*.21+3.));}' : ''}
float ec=smoothstep(.52,.80,n_(w_.xz*1.1+uT*.12)*.55+n_(w_.xz*3.7-uT*.2)*.45+.42*(1.-smoothstep(0.,.11+.05*sin(uT*.55+w_.x*.05),bb.r))*mix(.0,1.,large)-.12);ec*=1.-smoothstep(.10,.26,bb.r);ec=max(ec,clamp(si,0.,.8)/mix(.35,1.,large));
float mo=smoothstep(.80,.90,n_(w_.xz*vec2(.05,.16)+uT*.06)*.5+n_(w_.xz*vec2(.31,.8)-uT*.1)*.5)*large*smoothstep(70.,260.,loin)*(1.-smoothstep(${vive ? '220.,620.' : '900.,2600.'},loin))*.35;
diffuseColor.rgb=mix(fo,vec3(.74,.75,.72),clamp(ec*mix(.35,1.,large)+mo,0.,1.));ec_=clamp(ec*mix(.35,1.,large)+mo,0.,1.);`)).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.05,.16,large),.9,ec)+.16*smoothstep(150.,1800.,loin);')
      .replace('#include <normal_fragment_maps>', local(`{float e=.12+loin*.0012;vec2 p=w_.xz;float h0=hv(p,large);vec2 d=vec2(hv(p+vec2(e,0.),large)-h0,hv(p+vec2(0.,e),large)-h0)/e;d*=mix(${vive ? '.17' : '.045'},.075,large)*(1.-.72*smoothstep(120.,1500.,loin));pe_=d;normal=normalize((viewMatrix*vec4(normalize(vec3(-d.x,1.,-d.y)),0.)).xyz);}`).replace('vec4(normalize(vec3(-d.x,1.,-d.y)),0.)', 'vec4(transpose(mat3(uZ))*normalize(vec3(-d.x,1.,-d.y)),0.)'));
  };
  const M = new THREE.Mesh(new THREE.CircleGeometry(24000, 96).rotateX(-Math.PI / 2), m); M.position.y = y; M.receiveShadow = true; scene.add(M);
  return { maille: M, U, oeil(v) { U.uO.value.copy(v).applyMatrix4(U.uZ.value); } };
}
