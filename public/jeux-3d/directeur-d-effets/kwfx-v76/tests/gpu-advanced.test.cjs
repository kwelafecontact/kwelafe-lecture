const {test}=require('node:test'),a=require('node:assert/strict'),g=require('./gpu-advanced.js');
test('material and light validation',()=>{a.equal(g.params().roughness,.5);for(const p of [{roughness:0},{metallic:2},{wind:1},{light:[0,0,0]},{tint:[1,2,0]}])a.throws(()=>g.params(p));});
test('pixel budget',()=>{for(const w of [320,1920,3840,10000])for(const h of [240,1080,2160,10000]){const [x,y]=g.size(w,h);a.ok(x*y<=2073600&&x<=4096&&y<=4096);}a.throws(()=>g.size(0,1));});
test('GPU unavailable',()=>a.throws(()=>g.create({getContext:()=>null}),/unavailable/));
