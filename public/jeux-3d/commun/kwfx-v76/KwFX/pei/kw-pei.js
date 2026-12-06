/* KwFX Péi catalog + decoded bitmap cache. No network dependencies. */
(function(g){'use strict';
const categories=Object.freeze(['objet','kaz','faune','flore']);
const freeze=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))freeze(v);Object.freeze(x);}return x;};
const value=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
function validate(input){
 if(!input||typeof input.version!=='string'||!Array.isArray(input.assets)||!Array.isArray(input.models)||!input.sources)throw TypeError('Invalid catalog');
 const ids=new Set();
 for(const a of [...input.assets,...input.models]){
  if(!a||!/^[a-z][a-z0-9-]{1,63}$/.test(a.id)||ids.has(a.id)||!categories.includes(a.category)||typeof a.name!=='string'||!a.name.length)throw Error('Invalid or duplicate asset');
  ids.add(a.id);
  if(a.sprite===undefined){if(!/^models\/[A-Za-z0-9_-]+\.glb$/.test(a.file)||!Number.isSafeInteger(a.bytes)||a.bytes<=0)throw Error(a.id);continue;}
  if(!/^assets\/[a-z0-9-]+\.svg$/.test(a.sprite)||![a.width,a.height].every(n=>Number.isInteger(n)&&value(n,1,4096))||
     !Array.isArray(a.anchor)||a.anchor.length!==2||!a.anchor.every(n=>value(n,0,1))||
     !value(a.worldWidthM,.00001,1000)||!Array.isArray(a.tags)||!a.tags.every(t=>typeof t==='string')||
     (a.reference&&!Object.prototype.hasOwnProperty.call(input.sources,a.reference)))throw Error(a.id);
  if(a.hitbox&&(!Array.isArray(a.hitbox)||a.hitbox.length!==4||!a.hitbox.every(n=>value(n,0,1))||
      a.hitbox[2]<=0||a.hitbox[3]<=0||a.hitbox[0]+a.hitbox[2]>1||a.hitbox[1]+a.hitbox[3]>1))throw Error('Invalid hitbox '+a.id);
 }
 return true;
}
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function loadImage(url){
 return new Promise((ok,no)=>{
  const img=new Image(),fail=()=>{img.onload=null;img.onerror=null;no(new Error('Sprite unavailable: '+url));};
  img.onload=()=>{img.onload=null;img.onerror=null;ok(img);};img.onerror=fail;img.src=url;
 });
}
function create({data=g.KwPeiData,base='./',maxBytes=6*1024*1024,loader=loadImage}={}){
 validate(data);
 if(!Number.isSafeInteger(maxBytes)||!value(maxBytes,1,256*1024*1024)||typeof loader!=='function')throw RangeError('Invalid image budget');
 const db=freeze(JSON.parse(JSON.stringify(data))),map=new Map(db.assets.map(a=>[a.id,a])),cache=new Map(),pending=new Map();
 let bytes=0,epoch=0;
 const url=relative=>base.replace(/\/?$/,'/')+relative;
 function get(id){const a=map.get(id);if(!a)throw Error('Unknown sprite: '+id);return a;}
 function image(id){
  const a=get(id),b=cache.get(id);if(b){cache.delete(id);cache.set(id,b);return Promise.resolve(b.image);}
  if(pending.has(id))return pending.get(id);
  const old=epoch,task=Promise.resolve().then(()=>loader(url(a.sprite))).then(image=>{
   const w=image?.naturalWidth??image?.width,h=image?.naturalHeight??image?.height;
   if(w!==a.width||h!==a.height)throw Error('Dimension mismatch: '+id);
   const size=w*h*4;
   if(old===epoch&&size<=maxBytes){
    while(bytes+size>maxBytes){const key=cache.keys().next().value;bytes-=cache.get(key).size;cache.delete(key);}
    cache.set(id,{size,image});bytes+=size;
   }
   return image;
  }).finally(()=>{if(pending.get(id)===task)pending.delete(id);});
  pending.set(id,task);return task;
 }
 function list({category,query=''}={}){
  const words=normalize(query).trim().split(/\s+/).filter(Boolean);
  return db.assets.filter(a=>(!category||category===a.category)&&words.every(w=>normalize([a.name,a.id,a.scientificName,...a.tags].join(' ')).includes(w)));
 }
 async function sprite(id,{x=0,y=0,width=128,layer=0,...rest}={}){
  if(![x,y,width,layer].every(Number.isFinite)||width<=0||width>16384)throw RangeError('Sprite dimensions');
  const a=get(id);return {...rest,x,y,w:width,h:width*a.height/a.width,layer,anchorX:a.anchor[0],anchorY:a.anchor[1],image:await image(id)};
 }
 return Object.freeze({get,list,image,sprite,models:()=>db.models,source:id=>db.sources[id]??null,url:id=>url(get(id).sprite),
  clear(){epoch++;cache.clear();pending.clear();bytes=0;},stats:()=>({bytes,maxBytes,cached:cache.size,pending:pending.size})});
}
const api=Object.freeze({categories,validate,create});g.KwPei=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
