importScripts('../procedural/kw-spatial.js','../procedural/kw-procedural.js','../universal/kw-universal.js','kw-terrain.js');
function buffers(value,out=new Set()){if(ArrayBuffer.isView(value))out.add(value.buffer);else if(value&&typeof value==='object')for(const v of Object.values(value))buffers(v,out);return out;}
let hydroStream=null, hydroConfig='', terrainSync=null;
function synchronize(m){if(!m.sync)return;const {version,base,patches}=m.sync;if(!Number.isSafeInteger(version))throw Error('Sync version');if(m.regions){terrainSync={version,regions:m.regions};return;}if(!terrainSync||terrainSync.version!==base||patches.length!==terrainSync.regions.length)throw Error('Sync base mismatch');for(let k=0;k<patches.length;k++){const {indices,heights}=patches[k],data=terrainSync.regions[k].grid.data;if(indices.length!==heights.length||indices.some(i=>i>=data.length)||heights.some(v=>!Number.isFinite(v)))throw Error('Invalid terrain patch');}for(let k=0;k<patches.length;k++){const {indices,heights}=patches[k];indices.forEach((i,j)=>terrainSync.regions[k].grid.data[i]=heights[j]);}terrainSync.version=version;m.regions=terrainSync.regions;}
function solveHydrology(m){
 synchronize(m);
 const budget=m.workerCacheBytes??0;
 if(!Number.isInteger(budget)||budget<0||budget>536870912)throw RangeError('Worker hydrology cache budget');
 const key=JSON.stringify([budget,m.solver??'incremental']);
 if(key!==hydroConfig){hydroStream?.clear();hydroStream=budget?new KwTerrain.RegionalStream({bytes:Math.max(1024,budget),hydrologyCacheBytes:budget,hydrologySolver:m.solver??'incremental'}):null;hydroConfig=key;}
 return hydroStream?hydroStream.cachedHydrology(m.mode==='persistent'?'persistent':'active',m.regions,m.options):KwTerrain.crossHydrology(m.regions,m.options);
}
self.onmessage=({data:m})=>{try{let result;switch(m.type){case 'crossHydrology':result=solveHydrology(m);break;case 'caveVolume':result=KwTerrain.densityVolume(m.options);break;case 'caveMesh':result=KwTerrain.meshDensity(KwTerrain.densityVolume(m.options),m.meshOptions);break;case 'region':result=KwTerrain.region(m.options);break;case 'chunk':result=KwTerrain.generate(m.options);break;case 'erosion':result=KwTerrain.erosion(m.grid,m.options);break;case 'rivers':result=KwTerrain.rivers(m.grid,m.options);break;default:throw Error('Unknown terrain operation');}self.postMessage({id:m.id,result,syncVersion:m.sync?.version},[...buffers(result)]);}catch(e){self.postMessage({id:m.id,error:String(e.message)});}};
