// RC1: damped camera, separate world and cockpit coordinates.
class KwFirstPersonCamera {
 constructor(){this.reset()}
 reset(){this.yaw=0;this.pitch=0;this.roll=0;this.heave=0;this.target=0;this.look=0;}
 step(dt,t,rough,reduced,follow,side,combat){const a=1-Math.exp(-dt*5);const yaw=cap(this.target+(follow&&combat?side*.08:0),-.36,.36);this.yaw+=(yaw-this.yaw)*a;this.pitch+=(this.look-this.pitch)*a;this.roll+=((reduced?0:Math.sin(t*1.35)*rough*.009)-this.roll)*a;this.heave+=((reduced?0:Math.sin(t*1.1)*rough*3)-this.heave)*a;}
 point(x,y,w,h){const dx=x-w/2,dy=y-h*.5;return [w/2+dx*Math.cos(this.roll)-dy*Math.sin(this.roll),h*.5+dx*Math.sin(this.roll)+dy*Math.cos(this.roll)];}
}
