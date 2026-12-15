const {test}=require('node:test'),a=require('node:assert/strict'),e=require('./world-environment.js');
test('instance packing',()=>{const b=e.batches([{id:'tree',offset:[1,2,3],scale:2},{id:'tree',offset:[4,5,6],scale:1}]);a.equal(b[0].count,2);a.deepEqual([...b[0].data],[1,2,3,2,4,5,6,1]);});
test('frustum sphere',()=>{const p=[[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]];a.equal(e.visible([0,0,0],.1,p),true);a.equal(e.visible([3,0,0],.1,p),false);});
test('LOD hysteresis',()=>{a.equal(e.lod(21,0),0);a.equal(e.lod(21,1),1);a.equal(e.lod(17,1),0);});
test('wave bounded',()=>{for(let i=0;i<1000;i++)a.ok(Math.abs(e.wave(i,i/3,i/7))<=.18000001);});
test('texture deterministic',()=>{a.deepEqual(e.texture(32,42),e.texture(32,42));a.equal(e.texture(32,42).length,4096);a.throws(()=>e.texture(513,42));});
