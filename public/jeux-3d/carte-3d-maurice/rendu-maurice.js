/* Le sol de la carte de l'île Maurice : vraies couleurs du sol et du lagon (image Sentinel-2 du projet ESA WorldCover, CC BY 4.0) sous le vrai soleil de l'heure choisie.
 * KwFX_PAYSAGES.carte fournit le relief, l'ombre des montagnes, la mer du large, le ciel et la brume ; seul le shader du sol est remplacé ici, car le sien décrit La Réunion
 * (volcan, plaine des Sables, cirques). Aucun module n'est modifié. */
(function (global) {
  'use strict';
  function sol(T, K, o) {
    var commun = K.large.material.fragmentShader, i = commun.indexOf('void main(){'); commun = commun.slice(commun.indexOf('uniform vec3 kSol'), i);   // lumière, brume et mer du module
    var U = Object.assign({}, K.uniforms, { kMasque: { value: o.masque } });
    var frag = [
      'uniform sampler2D kFond,kChamp,kLit,kBruit,kOmbre,kMasque;uniform float kNuit;varying vec2 vC;varying vec3 vP;', commun,
      'const vec3 GRAND=vec3(.0037,.0331,.1620);',
      'void main(){',
      ' vec2 g=vP.xz;float d=distance(cameraPosition,vP);vec3 vue=(vP-cameraPosition)/d;vec3 m=texture2D(kMasque,vC).rgb;vec3 im=texture2D(kFond,vec2(vC.x,1.-vC.y)).rgb;',
      ' float terre=smoothstep(.40,.60,m.r),lac=smoothstep(.35,.65,m.g)*terre;vec3 col=vec3(0.);',
      ' if(terre<.999){',
      // le lagon vient de l'image ; au large, la couleur commune jusqu'à l'horizon
      '  float clair=smoothstep(.038,.085,im.g);vec3 lag=im*vec3(.80,1.02,1.02);vec3 fond=mix(GRAND,lag,clair);',
      '  col=surfaceMer(fond,g,d,vue);vec4 a=texture2D(kBruit,g*1.3+vec2(kT*.010,-kT*.006));float brise=smoothstep(.34,.62,im.r);col+=vec3(.55,.60,.60)*(kLum*.4+kAmb*.5)*brise*smoothstep(.45,.80,a.b*.6+a.r*.4+.12*sin(kT*.8+g.x*1.3+g.y));',
      ' }',
      ' if(terre>.001){',
      '  vec4 ch=texture2D(kChamp,vC);vec3 n;n.xz=ch.rg*2.-1.;n.y=sqrt(max(.03,1.-dot(n.xz,n.xz)));float pente=1.-n.y,creux=ch.b;vec2 ov=texture2D(kOmbre,vC).rg;',
      '  vec4 t2=texture2D(kBruit,mat2(.80,.60,-.60,.80)*g*.67+.31),t3=texture2D(kBruit,mat2(.52,-.85,.85,.52)*g*2.5+.17);',
      (o.petit ? '  vec4 t4=vec4(.5);' : '  vec4 t4=texture2D(kBruit,g.yx*9.1);'),
      '  float pres=1.-smoothstep(4.,26.,d),grain=t3.b*.6+t4.b*.4,cime=t3.g*.40+t4.g*.35+t3.b*.25;',
      '  vec3 c=im*vec3(1.12,1.04,.92);float gris=dot(c,vec3(.3,.5,.2));c=max(vec3(0.),mix(vec3(gris),c,1.20));',
      '  float bois=m.b;c*=mix(1.,mix(.92+.16*grain,.66+.68*cime,bois),.35+.65*pres);',
      // parois raides : basalte entre les plantes
      '  float mur=smoothstep(.20,.42,pente);if(mur>.002){float f=mix(texture2D(kBruit,vec2(g.x*1.3,vP.y*1.1)).r,texture2D(kBruit,vec2(g.y*1.3,vP.y*1.1+.4)).r,step(abs(n.z),abs(n.x)));vec3 roc=mix(vec3(.050,.052,.052),vec3(.200,.190,.175),t3.b*.5+t4.b*.5);c=mix(c,roc,mur*smoothstep(.40,.66,f*.6+t3.b*.4)*.75);}',
      // quartiers, vus de près : toits et jardins, à la teinte moyenne relevée par le satellite
      '  float ville=ov.g*(1.-smoothstep(.05,.14,pente))*pres;if(ville>.01){vec4 v=texture2D(kBruit,g*5.3+.13);float id=smoothstep(.30,1.,v.a);vec3 to=mix(vec3(.30),vec3(.46,.45,.43),step(.45,id));to=mix(to,vec3(.24,.10,.07),step(.86,id));to=mix(to,vec3(.060,.095,.032),step(id,.30));to=mix(vec3(.070,.085,.045),to,smoothstep(.12,.34,v.a));c=mix(c,to*(.55+1.6*gris),ville*.55);}',
      '  float li=texture2D(kLit,vC).r;c=mix(c,mix(vec3(.045,.060,.030),vec3(.110,.105,.085),t4.g),smoothstep(.05,.45,li)*.55);',
      // petit relief des cimes et des champs, de près
      '  float rel=mix(grain*.35,cime,bois),fd=1.-smoothstep(2.,18.,d);if(fd>.01){vec3 sx=dFdx(vP),sy=dFdy(vP),R1=cross(sy,n),R2=cross(n,sx);float dt=dot(sx,R1);vec2 dh=clamp(vec2(dFdx(rel),dFdy(rel)),-.35,.35);n=normalize(abs(dt)*n-sign(dt)*(dh.x*R1+dh.y*R2)*mix(.009,.0042,bois)*fd);}',
      '  float nd=max(0.,dot(n,kSol)),ao=clamp(.10+1.80*creux,.30,1.20),om=mix(1.,ov.r,smoothstep(0.,.10,kSol.y));',
      '  vec3 l=kLum*nd*om+kAmb*(.55+.45*n.y)*ao;c*=l*mix(1.,ao,.35);',
      '  if(kNuit>.01&&ov.g>.02){vec4 v=texture2D(kBruit,g*7.7+.6);float pt=smoothstep(.52,.90,t3.g*.4+t4.g*.6)*(.4+.6*step(.45,v.a))+.10+.30*smoothstep(6.,30.,d);c+=vec3(1.,.56,.20)*pt*ov.g*kNuit*2.6;}',
      '  if(lac>.001)c=mix(c,surfaceMer(vec3(.014,.050,.058),g,d,vue),lac);',
      '  col=mix(col,c,terre);}',
      ' col=brume(col,vP,d);gl_FragColor=vec4(col,1.);',
      ' #include <colorspace_fragment>',
      '}'
    ].join('\n');
    return new T.ShaderMaterial({ uniforms: U, vertexShader: K.mat.vertexShader, fragmentShader: frag });
  }
  /* KwFX_PAYSAGES.soleil est écrit pour La Réunion ; Maurice est 2,02 degrés plus à l'est : midi solaire y tombe 8 minutes plus tôt. L'écart de latitude (0,9 degré) est négligé. */
  global.KwMaurice = { sol: sol, decalage: (57.55 - 55.53) / 15 };
})(window);
