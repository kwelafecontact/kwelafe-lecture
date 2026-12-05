(function(root){'use strict';
function create({species=[],corpus={records:[]}}={}){
const records=new Map();for(const r of species){if(!r.id||records.has(r.id)||!r.facts||!r.sources?.length||!r.sources.every(s=>typeof s==='string'&&s.startsWith('https://')))throw Error('Fiche invalide');records.set(r.id,JSON.parse(JSON.stringify(r)));}
const copy=x=>JSON.parse(JSON.stringify(x));
function check(id,key,value){const r=records.get(id);if(!r||!Object.hasOwn(r.facts,key))return {status:'undocumented',certified:false};return {status:JSON.stringify(r.facts[key])===JSON.stringify(value)?'consistent':'conflict',sources:copy(r.sources),certified:false};}
function lifeProfile(id){const r=records.get(id);if(!r||!['diurne','nocturne'].includes(r.facts.activity))return null;return {kind:'animal',nocturnal:r.facts.activity==='nocturne'};}
function references(){return corpus.records.map(r=>({id:r.id,source:r.source,author:r.auteur,license:r.licence_affichee,trainingAuthorized:false,productionAuthorized:false}));}
function review(claims){const checks=claims.map(c=>check(c.id,c.key,c.value));return {checks,readyForHumanReview:checks.length>0&&checks.every(c=>c.status==='consistent'),certified:false};}
return {get:id=>records.has(id)?copy(records.get(id)):null,check,lifeProfile,references,review};}
const api={create,version:'7.1-rc6'};if(typeof module==='object'&&module.exports)module.exports=api;else root.KwKnowledge=api;
})(globalThis);
