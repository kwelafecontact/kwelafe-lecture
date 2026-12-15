(function(g){'use strict';
// Runtime diagnostics never authorize release; certification stays in the offline verifier.
function create({runtime,research}={}){if(typeof runtime!=='function'||typeof research!=='function')throw TypeError('quality adapters');let disposed=false;return Object.freeze({prepare(){if(disposed)throw Error('disposed quality');},snapshot(){const blockers=['offlineCertificationRequired'];if(disposed)blockers.push('disposed');else{try{const r=runtime(),s=research();if(r.disposed||r.errors.length||r.modules.some(m=>!m.active))blockers.push('runtimeHealth');if(s.status!=='declared-reviewed'||!s.total||s.missing)blockers.push('researchGate');}catch(e){blockers.push('diagnosticsUnavailable');}}return Object.freeze({approved:false,status:'blocked',blockers:Object.freeze(blockers)});},dispose(){disposed=true;}});}
const api=Object.freeze({create});if(typeof module==='object'&&module.exports)module.exports=api;else g.KwQualityV73=api;
})(globalThis);
