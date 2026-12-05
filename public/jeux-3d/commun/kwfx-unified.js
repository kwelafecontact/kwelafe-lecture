(function(root){'use strict';
const legacy=root.KwFX;if(!legacy||typeof legacy.init!=='function')throw Error('Charger kwelafe-fx.js avant kwfx-unified.js');
if(legacy.unified)return;
const api=Object.freeze({version:'7.5.0-rc.1',legacyVersion:legacy.version,
createRenderer(canvas,options){if(!root.KwFXIntegration)throw Error('Pipeline moderne non chargé');return root.KwFXIntegration.create(canvas,options);},
createCore(options){if(!root.KwFXV73)throw Error('Core moderne non chargé');return root.KwFXV73.create(options);},
loadLegacyModules(names){return legacy.v5(names);},
status(){return {version:this.version,legacy:legacy.sante(),modern:!!root.KwFXIntegration,core:!!root.KwFXV73};}});
Object.defineProperty(legacy,'unified',{value:api,enumerable:true});
})(globalThis);
