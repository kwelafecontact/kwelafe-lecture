# KwFX V7.0 Preview 3 — Premium 2D Rendering foundation
Load `render2d/kw-2d.js` as a classic script; global `Kw2D` is additive. No dependencies. Host manages frame loop, image loading and CSS canvas size.

```js
const r = new Kw2D.Renderer(canvas);
r.resize(800, 450, Math.min(devicePixelRatio, 2));
const particles = new Kw2D.Particles(256, 42);
const q = new Kw2D.Quality();
// each frame: dt in seconds (clamp to .25), elapsed in seconds
particles.step(dt);
r.render([{x:100,y:100,w:64,h:64,image:loadedImage,layer:1,rotation:Kw2D.wind(100,elapsed),shadow:{blur:6}}], {
  particles, lights:[{x:100,y:100,radius:80,color:'#ffe5b0',intensity:.15}]
});
// q.sample(frameMilliseconds) returns a scale; resize only when scale or viewport changes.
```
Sprites: x/y, w/h, layer, depth (defaults to y), sx/sy, rotation radians, alpha, anchorX/Y (default .5; use anchors between 0 and 1), parallax (default 1), shadow, image or atlas/frame or color. Camera x/y in logical pixels. Atlas accepts loaded images and pixel rectangles. `spring({x,v},target,dt,options)` returns a new state; use paired scale factors to animate squash/stretch. `frameAt` selects animation frames. `Particles.emit` returns accepted count; pooled objects are bounded. Lights are additive screen-space radial gradients, not normal-map lighting or occlusion. Shadows are Canvas2D shadow effects, not physical projected shadows. Culling is conservative with default bounded anchors, but does not account for shadow extent. No GPU batching, liquid shader, per-pixel normals, mesh deformation or browser/mobile performance certification in this release. Canvas draw calls tested using mock context only. Existing engine files are unchanged. No deployment.

Run `node tests/render2d.test.cjs` and all four previous test suites. Quality targets are not measured FPS guarantees.

## Interactive sprite deformation (autonomous.003)

- `sprite.deformation={factor:1.4,axis:'x'}` applies area-preserving squash/stretch on top of existing scale, with consistent culling and hit testing. Factor range .2–5; default axis x. `Kw2D.squashStretch(factor,axis)` also returns a scale pair for custom animation.
- `Kw2D.hitTest(sprite,x,y,camera)` returns local pixel and normalized UV coordinates, or null; `Kw2D.pick(sprites,x,y,camera)` returns the topmost interactive sprite according to the renderer's sorting rules. Coordinates are logical canvas pixels, not device pixels. Rectangle hit testing only: transparent image pixels and shadows are not tested. Sprites with `interactive:false` or alpha <= 0 are ignored.
- `Kw2D.flipbook([{frame:'idle',duration:.2},{frame:'bounce',duration:.08}],{loop:true})` compiles variable frame durations (seconds), with `at(timeSeconds)` returning a frame key. Assign the returned key to the sprite's `frame` for atlas rendering.
- When the classic script is loaded, `KwFX.unified.render2D()` returns the same Kw2D API. This does not migrate existing games automatically. Browser visual rendering and physical mobile performance are not certified.

## Premium sprite meshes (autonomous.004)

- `Kw2D.spriteMesh({columns:2,rows:2,offsets})` compiles a regular UV grid (1–32 cells per axis). Offsets are normalized pairs in row-major vertex order, length `2*(columns+1)*(rows+1)`. Meshes are immutable and can be shared. Degenerate or inverted triangles are rejected. Assign to `sprite.mesh` for Canvas2D triangle clipping and affine texture mapping, with deformed bounds and matching inverse UV picking. This is piecewise affine, not GPU rendering; anti-aliased seams and self-overlap across nonadjacent triangles are not ruled out. Rebuilding meshes each frame incurs CPU cost. `Renderer(canvas,{maxMeshTriangles:8192})` bounds visible mesh draw work, rejecting a frame before drawing when exceeded; lower the limit on mobile as needed.
- `Kw2D.alphaMask(frameRGBA,w,h,{threshold:128})` packs alpha occupancy into one bit per pixel. Use `{rgba:false}` for standalone alpha bytes. Assign to `sprite.alphaMask` to let transparent pixels pass through picking, including meshes. Supply the mask for the current atlas frame; there is no automatic texture readback or mask refresh.
- `sprite.contactShadow={radius:24,height:7,opacity:.25,x:0,y:20}` renders a soft screen-plane ellipse before its sprite, independently of squash/stretch; not a physical light projection. Defaults place the shadow at the untransformed bottom of the sprite. A mesh with the older `shadow` property may produce per-triangle shadows.
- `Kw2D.flipbookPlayer(frames,{loop:false,rate:1})` maintains per-instance animation time, `step(dt)`, `seek(t)`, `pause()`, `play()`, `setRate(v)`, `status()`. Assign `status().frame` to the sprite. No automatic game migration or device certification.

## Sprite lighting, vegetation and parallax (autonomous.005)

- `Kw2D.normalMap2D(height,w,h,{strength:2,wrap:false})` creates RGBA8 normals from normalized height samples (0–1). Axes: +X right, +Y down, +Z toward viewer. `wrap:true` uses periodic edge sampling; the default clamps at edges.
- `Kw2D.lightSpriteRGBA(albedo,normal,w,h,{direction:[-.4,-.5,1],ambient:.35,intensity:.65,color:[1,1,1],out})` bakes diffuse directional lighting in linear RGB, returning sRGB RGBA8 with unchanged alpha. Optional `out` is a distinct, correctly sized `Uint8ClampedArray` for reuse. Upload it explicitly to an offscreen Canvas with `putImageData(new ImageData(out,w,h),0,0)`, then assign that canvas as the sprite image. Recompute only when needed; no automatic readback, transform-aware light vectors, specular lighting or GPU shader.
- `Kw2D.vegetationMesh({columns:2,rows:4,x:worldX,time:seconds,amplitude:.08,frequency:1,phase:0,windStrength:1})` creates a root-anchored bending mesh. Assign to `sprite.mesh`; rendering, culling and picking then use the same deformation. Regenerate at an appropriate animation cadence for the device. It is a synthetic wind model, not a species-specific botanical simulation.
- `r.render(sprites,{parallaxLayers:[{image:sky,w:800,h:450,parallax:0},{image:hills,w:800,h:450,parallaxX:.35,parallaxY:.1,repeatX:true,repeatY:false}]})` draws ordered background layers before sprites. Horizontal repetition defaults to true, vertical repetition to false. Negative camera coordinates are supported. `Kw2D.parallaxTiles(layer,camera,w,h,maxTiles)` returns logical-screen tile rectangles. `Renderer(canvas,{maxParallaxTiles:4096})` preflights the combined tile budget; use smaller limits or larger tile images for mobile. Layers are decorative and not interactive. Background images should be authored to tile seamlessly.
- A screen-space radial light can specify `parallax` to move with the corresponding sprite plane. It remains an additive Canvas gradient, not occluded illumination.

Tests: `node --test native/render2d-lighting.test.cjs` from the engine root. Benchmark: `node native/render2d-lighting-benchmark.cjs` (CPU work and geometry only; no physical mobile tests).

Lighting uses a 64 KiB linear-to-sRGB lookup table (16-bit input quantization). The automated transfer-function comparison allows at most one 8-bit output code of difference over the sampled ambient intensities. This is a CPU optimization, not GPU acceleration; the table is allocated once per script context.

## Hybrid depth masks (autonomous.006)

`Kw2D.Renderer` accepts `opaqueTriangles` in render options, each with three logical-screen `points` and an opaque `#RRGGBB` color; drawn in supplied order after backgrounds. A sprite may supply `occlusionPolygons` (3–4 logical-screen points per polygon); masks are applied as successive even-odd clip paths and are shared with hit testing. `maxOpaqueTriangles` and `maxOcclusionMasks` preflight the work. Use the `KwHybrid.prepare` API to generate depth-correct masks for camera-facing billboards; see `KwFX/hybrid/README.md`. This is a Canvas fallback, not a hardware z-buffer. Existing sprites without masks continue to use their prior drawing path.
