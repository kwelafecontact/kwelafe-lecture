# KwHybrid — orthographic 2.5D (autonomous.006)

Load `KwFX/render2d/kw-2d.js`, `KwFX/hybrid/kw-hybrid.js` and optionally the legacy engine + `moteur/kwfx-unified.js` as classic scripts. This is additive; existing `KwPremiumRender` 2.5D depth scaling is unchanged. No game is automatically migrated.

```js
const h = KwFX.unified.hybrid(); // or global KwHybrid
const r = new Kw2D.Renderer(canvas);
r.resize(800, 450, Math.min(devicePixelRatio, 2));
const camera = h.projection({width:800,height:450,scale:32,target:[0,0,0]});
const scene = h.prepare(camera, [
  {id:'tree',position:[0,0,0],width:2,height:4,image:treeImage}
], [
  {vertices:[[-2,0,1],[2,0,1],[0,2,1]],color:'#675344'}
]);
r.render(scene.sprites,{opaqueTriangles:scene.opaqueTriangles});
const selected = Kw2D.pick(scene.sprites, pointerX, pointerY);
const ground = camera.plane(pointerX,pointerY,{normal:[0,1,0],offset:0});
```

World coordinates are X/Z horizontal, Y up. Camera `yaw` and `elevation` are radians; defaults produce an isometric projection. `scale` is logical pixels per camera-plane world unit. `project([x,y,z])` returns `{x,y,depth}`; larger depth is nearer. `unproject(x,y,depth)` inverts the projection. `plane(x,y,{normal,offset})` intersects an infinite orthographic line with `normal·position=offset`, returning null for parallel/near-parallel lines. This is a geometric query, not rigid-body collision detection.

Camera-facing billboards have constant camera depth over their surface. Their `width` and `height` are world units; the default anchor is bottom-center, and hybrid preparation sets layer=0 and parallax=0 so ordering agrees with the occlusion calculation. Existing Kw2D transforms, meshes and alpha masks remain usable. Use logical viewport coordinates consistently for rendering and picking. Rebuild the scene after camera changes or geometry edits.

Opaque geometry is submitted as world-space triangles with `#RRGGBB` color. Degenerate projected triangles are skipped. They are drawn before billboards, sorted by centroid depth (painter approximation). A triangle crossing a billboard depth is cut at that plane and only its nearer projected polygon masks that sprite. `Kw2D.Renderer` subtracts each polygon with a separate even-odd Canvas clip so overlapping masks remain occluded. `Kw2D.hitTest` and `pick` reject points in the same polygons, including when a front sprite is transparent at that point. Shadows are clipped at their sprite's depth; they are not physical shadows. The triangle-to-triangle ordering remains approximate at intersections, there is no z-buffer, no perspective or 3D GPU integration, and no support for transparent geometry or volumetric sprites. Canvas clipping and antialiasing are not yet verified in real browsers.

`prepare` bounds objects, triangles, candidate pairs, masks, grid entries and query-cell visits. Optional `spatialIndex:false` uses a brute-force reference. `cellSize` defaults to 128 logical pixels, `maxPairs` to 250000, `maxMasks` to 8192, `maxIndexEntries` to 131072 and `maxQueryCells` to 1000000. Shadow-bearing sprites use the full triangle candidate list conservatively. Budgets reject excessive work rather than silently dropping geometry. Host must lower complexity or change profile before retrying. `Kw2D.Renderer` additionally preflights `maxOcclusionMasks` and `maxOpaqueTriangles` (8192 each). These are work-count budgets, not exact RAM or frame-time ceilings.

`selectLOD(pixels,previous,{thresholds:[96,32],hysteresis:.15})` chooses a level from 0 (highest) to thresholds.length (lowest), with a dead band when a previous level is supplied. Host chooses corresponding asset; no automatic asset streaming.

Tests: `node --test native/hybrid-autonomous.test.cjs moteur/unified.test.cjs`. Benchmark: `node native/hybrid-benchmark.cjs` compares preparation against brute force with identical output, 100 interleaved samples per method after warmup. No Canvas rasterization, GPU throughput, mobile FPS or energy measurement.

## Terrain integration (.007)
`const sample = KwHybrid.terrainSurface(stream)` adapts a live KwTerrain RegionalStream. Missing chunks return null. `groundObject(sample, object, {offset,maxSlope,minHeight,maxHeight})` returns a new billboard object anchored to the terrain or null. Slopes are radians. `scatterVegetation(sample,{bounds:[xmin,zmin,xmax,zmax],count,seed,minDistance,maxAttempts,maxSlope,minHeight,maxHeight,object})` returns `{objects,attempts,complete}`; pass `objects` to `prepare`. The supplied sprite template is generic, not a botanical model. `traceGround(sample,[x,z],[x,z],{step,maxSteps,maxRise,maxDrop,maxSlope,offset})` returns the last safe sampled position and stop reason. Rise/drop limits apply per sample; this is discrete point traversal, not continuous or volume collision. `waterDepth(sample,x,z,waterLevel)` returns nonnegative depth or null for missing ground; no water dynamics. Resample after terrain edits. No physical mobile certification.
