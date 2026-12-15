(function(root){'use strict';
function create({budget=Infinity}={}){if(!(budget>=0))throw Error('budget');const entries=new Map();let used=0,closed=false,epoch=0,lost=false,clock=0;
function drop(e){entries.delete(e.id);used-=e.bytes;if(e.ready&&!lost)e.destroy(e.value);}
function trim(){for(const e of [...entries.values()].filter(e=>e.refs===0&&e.ready).sort((a,b)=>a.last-b.last)){if(used<=budget)break;drop(e);}return used<=budget;}
async function acquire(id,{load,destroy=()=>{},bytes=0}={}){if(closed||lost||typeof id!=='string'||!id||typeof load!=='function'||typeof destroy!=='function'||!Number.isSafeInteger(bytes)||bytes<0)throw Error('resource');let e=entries.get(id);if(e){e.refs++;e.last=++clock;return e.promise;}const generation=epoch;e={id,load,destroy,bytes,refs:1,last:++clock,ready:false};entries.set(id,e);used+=bytes;e.promise=Promise.resolve().then(load).then(value=>{if(closed||generation!==epoch||entries.get(id)!==e){if(!lost)e.destroy(value);throw Error('stale resource');}e.value=value;e.ready=true;trim();return value;},err=>{if(entries.get(id)===e){entries.delete(id);used-=bytes;}throw err;});return e.promise;}
function release(id){const e=entries.get(id);if(!e||!e.refs)return false;e.refs--;e.last=++clock;trim();return true;}
function invalidate(){if(closed)return;lost=true;epoch++;entries.clear();used=0;}
function restore(){if(closed)throw Error('closed');lost=false;}
function dispose(){if(closed)return;closed=true;epoch++;const errors=[];for(const e of [...entries.values()]){try{drop(e);}catch(err){errors.push(String(err));}}return errors;}
return {acquire,release,trim,invalidate,restore,dispose,setBudget(n){if(!(n>=0))throw Error('budget');budget=n;return trim();},status(){return {used,budget,count:entries.size,lost,closed,overBudget:used>budget};}};}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.KwResource=api;
})(globalThis);
