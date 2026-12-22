// Les arbres réagissent à la météo : vent (balancement plus ample, plus rapide, rafales, inclinaison sous le vent) et pluie (feuillage détrempé, plus sombre, branches qui plient).
// Valeurs écrites par meteo.js (ST.cur.vent / ST.cur.pluie), lues par les shaders de flore-3d.js et arbres3d.js. `?meteoarbres=0` pour couper.
export const ARBRES_METEO={vent:{value:.3},pluie:{value:0},actif:!/[?&]meteoarbres=0\b/.test(location.search)};
export function patchMeteo(sh,uT,cle){
  sh.uniforms.kwT=uT;sh.uniforms.kwV=ARBRES_METEO.vent;sh.uniforms.kwP=ARBRES_METEO.pluie;
  sh.vertexShader='uniform float kwT;uniform float kwV;uniform float kwP;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float kwy=position.y*position.y;float kwa=instanceMatrix[3].x*40.+instanceMatrix[3].z*31.;
 float kwr=1.+.55*sin(kwT*.43+kwa*.05)*kwV;                       // rafales
 float kwS=sin(kwT*(1.3+2.4*kwV)+kwa)*kwy*(.05+.17*kwV)*kwr;
 float kwS2=sin(kwT*(1.9+3.1*kwV)+kwa*1.7)*kwy*.04*kwV;
 // onde de vent (10 déc. 2026) : une vague commune traverse la forêt d'est en ouest (les alizés), longueur d'onde d'environ 2,6 km : les cimes ondulent ensemble
 float kwW=.5+.5*sin(kwT*(.8+.9*kwV)+instanceMatrix[3].x*2.4+instanceMatrix[3].z*.7);
 transformed.x-=kwW*kwy*(.03+.11*kwV);transformed.z+=kwW*kwy*.012*kwV;
 transformed.x+=kwS+kwV*.07*kwy;transformed.z+=kwS*.6+kwS2;       // balancement + inclinaison sous le vent
 transformed.y-=kwP*.035*kwy;}`);
  sh.fragmentShader='uniform float kwP;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=1.-.3*kwP;');
}
