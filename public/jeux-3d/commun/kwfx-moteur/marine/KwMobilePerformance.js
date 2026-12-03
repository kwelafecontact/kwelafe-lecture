class KwMobilePerformance {
 constructor(){this.mode='auto';this.scale=.75;this.target=60;this.reset();}
 select(mode){this.mode=['ultra','premium','balanced','battery','safe','auto'].includes(mode)?mode:'auto';this.scale=({ultra:1,premium:1,balanced:.75,battery:.65,safe:.5,auto:.75})[this.mode];this.target=['battery','safe'].includes(this.mode)?30:60;this.reset();}
 observe(fps){if(this.mode!=='auto'||!Number.isFinite(fps)||fps<0)return false;const old=this.scale,oldTarget=this.target;if(fps<this.target*.90){this.bad++;this.good=0;}else if(fps>this.target*.96){this.good++;this.bad=0;}else{this.bad=this.good=0;}if(this.bad>=2){if(this.scale>.5)this.scale=Math.max(.5,this.scale-.125);else this.target=30;this.bad=0;}if(this.good>=8){if(this.target===30){this.target=60;}else{this.scale=Math.min(1,this.scale+.125);}this.good=0;}return old!==this.scale||oldTarget!==this.target;}
 due(now){if(!Number.isFinite(now))return false;const interval=1000/this.target;if(this.nextDraw===null||now<this.lastDraw||now-this.lastDraw>250){this.nextDraw=now;}if(now+1<this.nextDraw)return false;this.lastDraw=now;this.nextDraw+=interval;if(this.nextDraw<now-interval)this.nextDraw=now+interval;return true;}
 budget(n){return Math.max(0,Math.round(Math.max(0,Number.isFinite(n)?n:0)*(this.target===30?.5:this.scale)));}
 reset(){this.lastDraw=0;this.nextDraw=null;this.bad=this.good=0;}
}

if(typeof module!=="undefined")module.exports=KwMobilePerformance;
