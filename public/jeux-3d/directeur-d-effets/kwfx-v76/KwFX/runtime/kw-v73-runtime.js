(function(g){'use strict';
const slots=Object.freeze(['color','light','material','vegetation','motion','atmosphere','animal','character','research','quality']);
function create({mode,legacyRender}={}){
 if(!['2d','2.5d','3d'].includes(mode)||typeof legacyRender!=='function')throw TypeError('runtime adapter');
 const modules=new Map();let disposed=false,frames=0;const errors=[];
 function record(id,e){errors.push({id,message:String(e)});if(errors.length>32)errors.shift();}
 return Object.freeze({mode,register(id,adapter){if(disposed||!slots.includes(id)||modules.has(id)||typeof adapter?.prepare!=='function')throw Error('invalid module registration');modules.set(id,adapter);},render(frame={}){if(disposed)throw Error('disposed runtime');for(const id of slots){const m=modules.get(id);if(m)try{m.prepare(frame)}catch(e){record(id,e);modules.delete(id);try{m.dispose?.()}catch(e){record(id,e)}}}const result=legacyRender(frame);frames++;return result;},snapshot(){return {mode,frames,disposed,modules:slots.map(id=>({id,active:modules.has(id)})),errors:errors.map(e=>({...e}))};},dispose(){if(disposed)return;disposed=true;for(const [id,m] of [...modules].reverse())try{m.dispose?.()}catch(e){record(id,e)}modules.clear();}});
}
const api=Object.freeze({create,slots});if(typeof module==='object'&&module.exports)module.exports=api;else g.KwV73Runtime=api;
})(globalThis);
