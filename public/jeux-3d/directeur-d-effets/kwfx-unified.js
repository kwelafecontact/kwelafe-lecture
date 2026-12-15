(function(root){'use strict';
const legacy=root.KwFX;if(!legacy||typeof legacy.init!=='function')throw Error('Charger kwelafe-fx.js avant kwfx-unified.js');
if(legacy.unified)return;
const api=Object.freeze({version:'7.6.0-rc.7.1.5-autonomous.011',legacyVersion:legacy.version,
createRenderer(canvas,options){if(!root.KwFXIntegration)throw Error('Pipeline moderne non chargé');return root.KwFXIntegration.create(canvas,options);},
createSession(canvas,options){if(!root.KwFXSession)throw Error("Session non chargée");return root.KwFXSession.create(canvas,options);},
createSceneGraph(document){if(!root.KwSceneGraph)throw Error('SceneGraph non chargé');return document===undefined?root.KwSceneGraph.create():root.KwSceneGraph.restore(document);},
createEntitySystem(graph){if(!root.KwEntity)throw Error('KwEntity non chargé');return root.KwEntity.create(graph);},
createCamera(options){if(!root.KwCamera)throw Error("KwCamera non chargé");return root.KwCamera.create(options);},
createResourceManager(options){if(!root.KwResource)throw Error("KwResource non chargé");return root.KwResource.create(options);},
createRenderPipeline(options){if(options?.backend==='webgl2'){if(!root.KwSceneGPU)throw Error('GPU scene non chargé');return root.KwSceneGPU.create(options);}if(!root.KwRenderPipeline)throw Error('Pipeline non chargé');return root.KwRenderPipeline.create(options);},
createArtDirection(options){if(!root.KwArtDirection)throw Error("KwArtDirection non chargé");return root.KwArtDirection.create(options);},
createMaterialDirector(options){if(!root.KwMaterialDirector)throw Error("KwMaterialDirector non chargé");return root.KwMaterialDirector.create(options);},
createArtSupervisor(options){if(!root.KwArtSupervisor)throw Error('KwArtSupervisor non chargé');return root.KwArtSupervisor.create(options);},
createMaterialLibrary(options){if(!root.KwMaterialLibrary)throw Error("KwMaterialLibrary non chargé");return root.KwMaterialLibrary.create(options);},
render3D(){if(!root.Kw3D)throw Error("Kw3D non chargé");return root.Kw3D;},
unrealBridge(){if(!root.KwUnreal)throw Error("KwUnreal non chargé");return root.KwUnreal;},
hybrid(){if(!root.KwHybrid)throw Error("KwHybrid non chargé");return root.KwHybrid;},
render2D(){if(!root.Kw2D)throw Error("Kw2D non chargé");return root.Kw2D;},
terrain(){if(!root.KwTerrain)throw Error("KwTerrain non chargé");return root.KwTerrain;},
procedural(){if(!root.KwProcedural)throw Error("KwProcedural non chargé");return root.KwProcedural;},
generateTexture(options){if(!root.KwProceduralTexture)throw Error("KwProceduralTexture non chargé");return root.KwProceduralTexture.generate(options);},
generateNormalMap(height,size,options){if(!root.KwProceduralTexture)throw Error("KwProceduralTexture non chargé");return root.KwProceduralTexture.normalMap(height,size,options);},
createCore(options){if(!root.KwFXV73)throw Error('Core moderne non chargé');return root.KwFXV73.create(options);},
loadLegacyModules(names){return legacy.v5(names);},
status(){return {version:this.version,legacy:legacy.sante(),modern:!!root.KwFXIntegration,core:!!root.KwFXV73};}});
Object.defineProperty(legacy,'unified',{value:api,enumerable:true});
})(globalThis);
