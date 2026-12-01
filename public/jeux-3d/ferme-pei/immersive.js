// Rendu Canvas local : aucun changement au moteur KwFX partagé.
export function lumiere(ms, meteo='soleil') {
  const d=new Date(ms+4*3600000), h=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600;
  const nuit=.34*Math.max(0,Math.min(1,(6.5-h)/2,(h<12?1:0))) + .34*Math.max(0,Math.min(1,(h-18)/2));
  const dore=Math.max(0,1-Math.abs(h-6.5)/1.5,1-Math.abs(h-17.5)/1.5)*.12;
  return {h,nuit,dore,brume:({nuages:.06,pluie:.11,orage:.16,vent:.025})[meteo]||0};
}
export function profil({mobile=false,reduit=false,zoom=1}={}) {
  return {pas:reduit?4:mobile||zoom<.55?3:1,anime:!reduit,reflets:!mobile&&zoom>=.55};
}
export function vent(t,x,meteo,reduit=false){return reduit?0:Math.sin(t*1.1+x*.017)*({vent:.045,orage:.035,pluie:.018}[meteo]||.009);}
export function eclairage(c,w,h,l){
  if(w<=0||h<=0)return;
  c.save();
  if(l.brume){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,`rgba(194,213,218,${l.brume})`);g.addColorStop(1,'rgba(194,213,218,0)');c.fillStyle=g;c.fillRect(0,0,w,h);}
  if(l.dore){const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,`rgba(255,199,119,${l.dore})`);g.addColorStop(1,'rgba(255,199,119,0)');c.fillStyle=g;c.fillRect(0,0,w,h);}
  if(l.nuit){c.fillStyle=`rgba(14,26,78,${l.nuit})`;c.fillRect(0,0,w,h);}
  c.restore();
}
export function vagues(c,points,visible,t,p){
  c.save();c.lineCap='round';
  for(let i=0;i<points.length;i+=p.pas){const [x,y]=points[i];if(!visible(x,y,60))continue;const o=p.anime?Math.sin(t*1.2+x*.013)*7:0;const a=p.anime?.55+.25*Math.sin(t*.8+y*.02):.55;
    c.globalAlpha=a;c.strokeStyle='rgba(233,255,248,.65)';c.lineWidth=2.4;c.beginPath();c.moveTo(x-25+o,y);c.quadraticCurveTo(x-12+o,y-5,x+o,y);c.quadraticCurveTo(x+12+o,y+5,x+25+o,y);c.stroke();
    if(p.reflets){c.globalAlpha=.22;c.strokeStyle='#d3fff2';c.lineWidth=1.5;c.beginPath();c.moveTo(x-13+o,y+5);c.lineTo(x+10+o,y+5);c.stroke();}
  }c.restore();
}
