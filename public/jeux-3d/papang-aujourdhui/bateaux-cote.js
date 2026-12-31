// Les bateaux de pêche du labo « Véhicules péi » dans toutes les villes de la côte (31 déc. 2026, demande de KWélafé) : barque, vedette, palangrier et kayak, au mouillage devant la ville.
// À Saint-Denis et Sainte-Marie, ce sont lontan.js et port-bateaux.js qui s'en chargent ; ailleurs il n'y a ni train imaginé ni port relevé, seulement l'eau, le mouillage et la bouée au large.
// L'endroit du mouillage est imaginé. La pêche elle-même (peche.js, pecher.js) ne change pas. Mètres dans le repère de vehicules.js. ?bateaux=0 les retire.
import * as T from 'three';
import {MER} from './lontan.js';
import {PECHEURS,flotter as flotterCoque} from './port-bateaux.js';
export function creerCote({K,Cd,P,J,sc,bx,bz,mx,mz,kx,kz,ville,sol,corps,dansBat,rive,charger}){
  const V=K.VEHICULES,G=new T.Group();G.scale.setScalar(.001);G.position.set(bx,0,bz);sc.add(G);const sil=P.sillage();G.add(sil.maille);
  const eauY=(x,z)=>MER.hauteur?MER.hauteur(kx(x),kz(z),x,z):.05*Math.sin(x*.4+J.t*1.2),fond=(x,z)=>{const h=sol(kx(x),kz(z))*1000;return h>.12||ville.terreA(kx(x),kz(z))>=200?Math.max(h,.15):-2.6},eau={y:eauY,fond},brut=id=>K.brut(V[id].base),B=[],x0=mx(rive.x),z0=mz(rive.z),s0=Math.sin(rive.cap),c0=Math.cos(rive.cap);
  const vent={v:7.5,cap:Math.atan2(-.95,-.31)},monde={eau,vent,sol:(x,z,o)=>{o.y=Math.max(fond(x,z),eauY(x,z));o.nx=o.nz=0;o.ny=1;o.mou=0;o.mu=1;o.freine=0;return o},heurts:(x,z,r)=>B.filter(v=>v!==J.v&&v.visible&&Math.hypot(v.x-x,v.z-z)<r+7).map(corps)},flotter=v=>flotterCoque(v,brut(v.id),eauY);
  // toute la coque est sur l'eau
  const surEau=(x,z,cap,k)=>{const s=Math.sin(cap),c=Math.cos(cap);for(let j=-3;j<=3;j++)for(const i of[-1,0,1])if(fond(x+c*i*(k.W/2+.15)+s*j/3*(k.L/2+.2),z-s*i*(k.W/2+.15)+c*j/3*(k.L/2+.2))>-1)return false;return true};
  // le mouillage : la barque et le kayak tout près du bord, les grands plus au large, côte à côte, le nez vers le large
  let lu=null,tic=0;const poser=()=>{[['barque',0,1.5],['kayak-peche',-5,1.5],['vedette',11,14],['palangrier',-17,26]].forEach(([id,lat,d0],n)=>{const k=brut(id),C=V[id].couleurs;let x,z,ok=false;for(let d=d0;d<90&&!ok;d+=.4){x=x0+s0*(d+k.L/2)+c0*lat;z=z0+c0*(d+k.L/2)-s0*lat;ok=surEau(x,z,rive.cap,k)}if(!ok)return;const v=P.ajouter(id,{x,z,cap:rive.cap,couleur:C?C[(n*2+1)%C.length]:V[id].couleur});v.eau=true;v.ferlee=true;v.phares=0;v.borde=0;v.chez=[x,z,rive.cap];flotter(v);B.push(v)})};
  const BP={B,vent,ponton:()=>0,charge:()=>lu||(lu=charger(PECHEURS).then(poser).catch(e=>{lu=null;throw e})),pour:id=>B.find(v=>v.id===id)||B[0],rentrer(v){[v.x,v.z,v.cap]=v.chez;v.quat=null;flotter(v)},
    maj(x,z){if(!B.length)return;const vu=Math.hypot(x-x0,z-z0)<1500;tic++;P.regler({vent:Cd.alize({vent},J.t)});for(let i=0;i<B.length;i++){const v=B[i];v.visible=vu||v===J.v;if(!v.visible||v===J.v&&J.c)continue;const e=Math.hypot(v.x-x,v.z-z);if(e>420&&(v.x!==v.chez[0]||v.z!==v.chez[1]))BP.rentrer(v);if(e<160||(i+tic)%24===0)flotter(v)}}};
  // un coin de terre où mettre le pied, au plus près du bateau
  function terre(v){for(let r=1.5;r<=18;r+=.75)for(let a=0;a<6.28;a+=.35){const x=v.x+Math.cos(a)*r,z=v.z+Math.sin(a)*r,h=sol(kx(x),kz(z))*1000;if(h>.45&&h<9&&!dansBat(kx(x),kz(z))&&!ville.bute(kx(x),kz(z)))return[x,z]}return null}
  const L={G,B,eauY,eau,monde,flotter,terre,vider:()=>sil.vider(),lumiere(){},bute:()=>false,rame:()=>null,libre:()=>true,R:{T:null,vs:[],nom:null},absente(){},brancherPort(){},surBouffee(){},barqueLibre:(x,z,id)=>BP.pour(id),
    maj(dt,cx,cz,haut){G.visible=haut<.9;if(J.c&&J.c.bateau&&J.etat==='volant')sil.suivre(J.v,J.c,dt)}};
  return{L,BP};
}
