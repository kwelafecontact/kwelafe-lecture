# KwFX V7.0 Preview 2 — Advanced Procedural Terrain Engine

Load classic scripts in order: `procedural/kw-spatial.js`, `procedural/kw-procedural.js`, `universal/kw-universal.js`, `terrain/kw-terrain.js`. No existing API is replaced. All terrain shapes are synthetic, not GIS reconstructions of Réunion.

```js
const terrain = KwTerrain.generate({seed:42, style:'island', cx:0, cz:0, resolution:32, span:128});
// Local XYZ positions, world origin in terrain.origin; Uint32 indices, normals, UVs.
// weights RGBA = sand, rock, vegetation, soil; biomes 0 water, 1 coast, 2 rock, 3 wet, 4 woodland.
const seamless = KwTerrain.stitch(terrain,{east:2}); // adjacent chunk has half the resolution
const stream = new KwTerrain.Stream({seed:42,radius:2,resolution:32,bytes:8*1024*1024});
stream.update(0,0); stream.step(1); // call progressively; stream.active contains unstitched chunks
const eroded = KwTerrain.erosion(terrain,{thermalSteps:4,hydraulicSteps:8});
const rivers = KwTerrain.rivers(eroded,{threshold:12,spacing:4});
```

Worker: `new Worker('/KwFX/terrain/kw-terrain-worker.js')` then post `{id:1,type:'chunk',options:{seed:42}}`. Reply `{id,result}` or `{id,error}`. Operations: chunk, erosion (grid/options), rivers (grid/options). Transferable result buffers. Caller controls scheduling, cancellation (terminate worker), scene integration, and stitch ratios. `rivers` returns grid-index X/Z coordinates, convert using chunk spacing/origin. `erosion` returns a separate heightfield; no automatic mesh rebuild or seam preservation after erosion. `caveDensity` is a scalar field only. `treeMesh` generates open branch tubes without leaves, normals or UVs. Stream active and cache pools each have the configured byte budget (combined upper bound 2x, excluding transient allocations and JS overhead); insufficient budget may omit chunks. Coordinate sampling is bounded to +/-10 million units; no literal infinite world. No GPU renderer, physical mobile benchmarks or visual seam certification in this release.

Tests: `node tests/terrain.test.cjs`, plus previous spatial/procedural/universal tests. Browser worker runtime still untested; syntax checked only. Do not deploy to production without certification.

## Reactive terrain (4.5.18)

`stream.editTerrain('0:0', [{index: 18, height: 100}])` applies validated interior changes to the region grid, dependent mesh vertices, normals, material weights, biome labels and regional D8 network. `result.inverse` can be passed back to the same API to undo the changes before eviction. `stream.sculptTerrain(key,{x,z,radius,mode:'raise',amount:10})` supports raise/lower, flatten (`target`, `amount` 0..1) and smooth (`amount` 0..1). `stream.surfaceAt(x,z)` returns triangle height, geometric normal, cell and triangle number, or null outside active regions. `KwTerrain.mutateRegion`, `terrainBrush`, `sampleSurface` are the corresponding standalone functions. Outer region boundaries and mixed LOD are not editable by these APIs; internal chunk seams are updated. Mutations are not journaled across eviction/regeneration. The regional hydrological solve is still synchronous and full-grid; no physics-engine collider or GPU upload is updated automatically. Existing low-level `editHydrologyAltitude` only changes the hydrology grid, not the mesh. Use the new API for coherent terrain edits. Browser and mobile certification are pending.

## Underground volumes and cave meshes (4.7.1)

```js
const volume = KwTerrain.densityVolume({seed:974, field:'tunnel', origin:[-24,-16,-16], cells:[48,32,32], spacing:1, parameters:{radius:5,meander:8}});
const mesh = KwTerrain.meshDensity(volume,{normalDirection:'void',maxTriangles:150000});
```

Negative density is void, positive is rock. `densityVolume` supports the legacy cave field, a continuous winding synthetic tunnel or a custom synchronous `density(x,y,z)` callback. Samples are Float32; at most 262144 samples. `meshDensity` uses indexed marching tetrahedra, removes degenerate triangles and produces local XYZ coordinates, Uint32 triangle indices and area-weighted normals. Default normals face increasing density (`rock`); choose `void` for the interior-facing geometry. Meshes are open at volume boundaries where the field intersects the boundary; neighbouring equal-spacing volumes use the same triangulation, but normals are computed independently. No terrain boolean excavation, UVs, actual geological model, collision or GPU upload is supplied. Synthetic tunnels are not identified as real Réunion lava tubes. Worker operations `caveVolume` and `caveMesh` accept serializable `options`; `caveMesh` also accepts `meshOptions`. Custom callback density is not transferable.

## Terrain edit journal

Pass `terrainJournalBytes` (default 0) to `RegionalStream` or `AsyncRegionalStream` to reserve a logical in-memory budget for `editTerrain` changes. Edits replay when a region is regenerated after eviction; repeated writes to one cell replace the previous value. Journal overflow rejects edits atomically instead of losing previously accepted changes. Accounting estimates 8 bytes per cell plus 32 per region; JS Map overhead and temporary allocation are not included. `clear()` deletes this volatile journal; direct low-level altitude writes are not journaled. No disk persistence, mixed LOD or cross-region boundary editing yet.

## Analytical geology and excavation (autonomous.003)

`generate`, `region`, `sampler` and stream configuration now accept `relief:'volcanic'` (shield profile with crater and adjustable rift ridge) and `relief:'bathymetric'` (emergent island, shallow shelf, deep slope). Optional `geology` properties include `center:[x,z]`, `radius`, `roughness`, `calderaRadius`, `calderaDepth` (relative amplitude), `riftAngle` (radians), `riftHeight` (relative amplitude), `shelfWidth`, `shelfDepth`, `deepDepth`, `slopeLength`. The legacy default is unchanged. Shapes are analytical and synthetic, not surveyed Réunion topography, volcanic simulations or true bathymetry. Shelf heights are continuous but slope changes at the shelf edge. Volcanic profile is flat at sea level beyond its radius; use bathymetric relief for an underwater slope.

`densityVolume({field:'excavated',seed:974,origin:[-16,-16,-16],cells:[32,32,32],parameters:{terrain:{relief:'volcanic',amplitude:10},tunnel:{centerY:4,radius:5,meander:0}}})` combines analytical ground with a tunnel by taking the minimum of the two signed fields. Use `meshDensity(volume,{normalDirection:'void'})` for the exposed rock surface. The combined mesh is separate from the heightfield renderer: do not draw overlapping heightfield geometry over cave entrances. No automatic terrain mesh replacement or physical collider. `sampleDensity(volume,x,y,z)` returns trilinearly interpolated density, gradient, normal (null if gradient zero) and void flag at an in-volume world position. It is not a true signed-distance field or the exact triangulated mesh. The `caveMesh` Worker operation supports serializable excavation parameters.
