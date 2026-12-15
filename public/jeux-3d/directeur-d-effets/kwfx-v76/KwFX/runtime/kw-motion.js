(function(g){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function pose(time,speed,wind){if(![time,speed,wind].every(Number.isFinite))throw TypeError('motion state');speed=Math.max(0,speed);wind=clamp(wind,0,1);return {bob:Math.abs(Math.sin(time/.09))*.015*Math.min(1,speed/4),flag:Math.sin(time/.12)*(.25+wind*.5)*Math.min(1,speed/3+wind)};}
function create({read,apply,restore}={}){if(![read,apply,restore].every(f=>typeof f==='function'))throw TypeError('motion adapter');let last=null,time=0,disposed=false;return {prepare(){if(disposed)return;const s=read();if(!Number.isFinite(s.now))throw TypeError('motion clock');const dt=last===null?0:clamp((s.now-last)/1000,0,.1);last=s.now;time+=dt;if(s.active)apply(pose(time,s.speed,s.wind));},dispose(){if(disposed)return;disposed=true;restore();},snapshot(){return {time,disposed}}};}
const api={create,pose};if(typeof module==='object'&&module.exports)module.exports=api;else g.KwMotionV73=api;
})(globalThis);
