/* Reference-driven scene placement, not an ML model or a geographic survey. */
(function(g){'use strict';
const templates=Object.freeze({
  'littoral':Object.freeze(['vacoa','vacoa','vanille','paille-en-queue','paille-en-queue','panier-vacoa','kaz-lambrequins','kaz-varangue']),
  'foret-des-hauts':Object.freeze(['tamarin-des-hauts','tamarin-des-hauts','tamarin-des-hauts','papang','tang']),
  'village':Object.freeze(['kaz-lambrequins','kaz-varangue','vacoa','pilon','panier-vacoa','alambic','letchi','tang'])
});
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function compose(catalog,{habitat='village',seed=42,columns=7,rows=4,count=18,spacing=5}={}){
 const rules=Object.prototype.hasOwnProperty.call(templates,habitat)&&templates[habitat];
 if(!rules||!Number.isSafeInteger(seed)||!Number.isInteger(columns)||!Number.isInteger(rows)||
    columns<1||rows<1||columns*rows>2048||!Number.isInteger(count)||count<0||count>columns*rows||
    !Number.isFinite(spacing)||spacing<1||spacing>100)throw RangeError('Habitat or scene budget');
 const random=rng(seed),unique=[...new Set(rules)],assets=new Map(unique.map(id=>[id,catalog.get(id)]));
 // Use a conservative uniform cell large enough for the largest supplied footprint.
 const step=Math.max(spacing,...[...assets.values()].map(a=>a.worldWidthM*1.12));
 const cells=Array.from({length:columns*rows},(_,i)=>i);
 for(let i=cells.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
 let lastKaz=null;
 return cells.slice(0,count).map(i=>{
   let id=rules[Math.floor(random()*rules.length)];
   if(assets.get(id).category==='kaz'){
    if(id===lastKaz){const alt=unique.find(key=>key!==id&&assets.get(key).category==='kaz');if(alt)id=alt;}
    lastKaz=id;
   }
   const a=assets.get(id),jitter=step*.04;
   const x=(i%columns+.5)*step+(random()*2-1)*jitter,z=(Math.floor(i/columns)+.5)*step+(random()*2-1)*jitter;
   const airborne=a.tags.includes('oiseau')||a.tags.includes('rapace');
   return {id,cell:i,x,z,elevation:airborne?3+random()*5:0,widthM:a.worldWidthM,anchor:[...a.anchor]};
 });
}
const api=Object.freeze({habitats:Object.freeze(Object.keys(templates)),compose});g.KwPeiComposer=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
