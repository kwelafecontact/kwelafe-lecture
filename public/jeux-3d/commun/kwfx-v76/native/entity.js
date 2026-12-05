(function(root){'use strict';
function copy(v){if(v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)))return v;if(Array.isArray(v))return v.map(copy);if(v&&Object.getPrototypeOf(v)===Object.prototype)return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,copy(x)]));throw Error('component must be JSON data');}
function create(graph){if(!graph||typeof graph.world!=='function')throw Error('SceneGraph required');const entities=new Map(),index=new Map(),systems=new Map();let running=false;
const get=id=>{if(!entities.has(id))throw Error('unknown entity');return entities.get(id);};
function set(id,type,value){const e=get(id);if(typeof type!=='string'||!type)throw Error('component type');const v=copy(value);e.set(type,v);if(!index.has(type))index.set(type,new Set());index.get(type).add(id);}
function unset(id,type){get(id).delete(type);const s=index.get(type);if(s){s.delete(id);if(!s.size)index.delete(type);}}
function add(node,components={}){const entries=Object.entries(components).map(([k,v])=>{if(!k)throw Error('component type');return [k,copy(v)];});graph.add(node);entities.set(node.id,new Map());for(const [k,v] of entries)set(node.id,k,v);return node.id;}
function sync(){const live=new Set(graph.serialize().nodes.map(n=>n.id));for(const [id,e] of entities)if(!live.has(id)){for(const k of e.keys())unset(id,k);entities.delete(id);}}
function remove(id){get(id);graph.remove(id);sync();}
function query(...types){sync();if(!types.length)return [...entities.keys()];const sets=types.map(t=>index.get(t));if(sets.some(s=>!s))return [];sets.sort((a,b)=>a.size-b.size);return [...sets[0]].filter(id=>sets.every(s=>s.has(id)));}
function register(name,types,fn){if(typeof name!=='string'||!name||systems.has(name)||!Array.isArray(types)||types.some(t=>typeof t!=='string'||!t)||typeof fn!=='function')throw Error('system');systems.set(name,{types:[...types],fn});return ()=>systems.delete(name);}
function tick(dt){if(running||!Number.isFinite(dt)||dt<0)throw Error('tick');running=true;const errors=[];try{for(const [name,s] of [...systems]){try{for(const id of query(...s.types)){if(!entities.has(id)||!s.types.every(t=>get(id).has(t)))continue;s.fn(id,Math.min(dt,100),api);}}catch(e){errors.push({system:name,message:String(e)});}}}finally{running=false;}return errors;}
const api={add,set,unset,remove,query,register,tick,sync,get:(id,type)=>{const e=get(id);return e.has(type)?copy(e.get(type)):undefined;},world:id=>graph.world(id),update:(id,o)=>{get(id);graph.update(id,o);},serialize(){sync();return {version:1,scene:graph.serialize(),entities:[...entities].map(([id,e])=>({id,components:Object.fromEntries([...e].map(([k,v])=>[k,copy(v)]))}))};}};return api;}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.KwEntity=api;
})(globalThis);
