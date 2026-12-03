/* RC10: independent pointer ownership and gesture adapter. */
class KwTouchDirector {
 constructor(){this.owners=new Map();}
 claim(id,role){if(this.owners.has(id)||[...this.owners.values()].includes(role))return false;this.owners.set(id,role);return true;}
 release(id){const role=this.owners.get(id);this.owners.delete(id);return role;}
 clear(){this.owners.clear();}
 static angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
}
if(typeof module!=='undefined')module.exports=KwTouchDirector;
