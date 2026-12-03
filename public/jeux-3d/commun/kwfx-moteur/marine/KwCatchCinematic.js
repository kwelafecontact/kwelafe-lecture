class KwCatchCinematic {
 constructor(){this.reset()}
 reset(){this.active=false;this.elapsed=0;this.fish=null;this.records={}}
 begin(f,score,previous){if(this.active)return false;this.active=true;this.elapsed=0;this.fish={...f,score,record:f.kg>(previous||0)};return true}
 step(dt){if(this.active)this.elapsed+=Math.max(0,Math.min(.1,dt));return this.elapsed}
 revealed(reduced=false){return this.active&&(reduced||this.elapsed>=.9)}
 close(){this.active=false;this.fish=null}
}
if(typeof module!=='undefined')module.exports=KwCatchCinematic;
