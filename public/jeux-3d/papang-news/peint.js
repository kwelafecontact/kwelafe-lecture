/* Style « dessin peint » (12 déc. 2026) : variante visuelle du jeu, choisie par ?textures=peint.
   Rien ne change au relief, aux collisions ni au gameplay : seules les couleurs sont retravaillées
   (aplats doux, saturation, ombres fraîches et lumières chaudes, grain de toile). ?textures=ancien ou rien : jeu d'origine. */
(function(){
 var q=new URLSearchParams(location.search),v=(q.get('textures')||'').toLowerCase();
 var actif=v==='peint'||v==='peinture';
 window.KW_PEINT=actif;
 if(!actif)return;
 // Fonction de couleur partagée par tous les shaders du jeu (sol, mer, arbres, plantes, matériaux de la scène).
 var CORPS='vec3 kc=CIN;float kl=dot(kc,vec3(.299,.587,.114));kc=mix(vec3(kl),kc,1.55);kc=mix(kc,kc*vec3(.86,1.10,.82),smoothstep(.06,.4,kc.g-kc.r*.6)*.5);float kl2=pow(kl,.78)*1.12;kc*=(kl2+.02)/(kl+.02);kl=clamp(kl2,0.,1.);kc=mix(kc*vec3(.82,.95,1.15)+vec3(0.,.025,.07),kc*vec3(1.10,1.04,.90),smoothstep(.2,.7,kl));kc=clamp(kc,0.,1.);kc=kc*kc*(3.-2.*kc)*.35+kc*.65;kc=clamp(kc*.97+.02,0.,1.);';
 window.KW_PEINT_GLSL='vec3 kwPeint(vec3 cin){'+CORPS.replace('CIN','cin')+' return kc;}\n';
 // Grain de toile : un calque fixe au-dessus du rendu, sans coût GPU ni effet sur les boutons.
 function toile(){
  var t=document.createElement('canvas'),S=256;t.width=t.height=S;var g=t.getContext('2d'),im=g.createImageData(S,S),d=im.data;
  function h(x,y){var n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
  for(var y=0;y<S;y++)for(var x=0;x<S;x++){
   var fil=(Math.sin((x+h(0,y)*3)*1.7)*.5+.5)*.5+(Math.sin((y+h(x,0)*3)*1.7)*.5+.5)*.5;       /* trame de toile */
   var br=h(x>>1,y>>1)*.35+h(x,y)*.15+fil*.5;                                                  /* irrégularité du pigment */
   var k=Math.round(255-br*46),i=4*(y*S+x);d[i]=k;d[i+1]=k-2;d[i+2]=k-6;d[i+3]=255;}
  g.putImageData(im,0,0);
  var el=document.createElement('div');el.id='kwToile';
  el.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;mix-blend-mode:multiply;opacity:.45;background-image:url('+t.toDataURL('image/png')+');background-size:256px 256px;';
  document.body.appendChild(el);
 }
 if(document.body)toile();else document.addEventListener('DOMContentLoaded',toile);
 // Applique la fonction de couleur à tous les matériaux de base de three.js (lambert, standard, points, sprites…).
 window.KW_PEINT_CHUNK=function(T){
  if(!T||!T.ShaderChunk||T.ShaderChunk.__kwPeint)return;
  // Bloc autonome (aucune fonction) : il marche aussi dans les shaders sur mesure qui incluent fog_fragment sans le chunk common.
  var bloc='{vec3 kv=gl_FragColor.rgb;'+CORPS.replace('CIN','kv')+'gl_FragColor.rgb=mix(gl_FragColor.rgb,kc,smoothstep(.5,.98,gl_FragColor.a));}\n';
  T.ShaderChunk.fog_fragment=bloc+T.ShaderChunk.fog_fragment;
  T.ShaderChunk.__kwPeint=true;
 };
})();
