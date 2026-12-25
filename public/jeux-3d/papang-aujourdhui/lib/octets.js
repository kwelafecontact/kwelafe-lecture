// Lit les données rangées dans un PNG sans perte (RVB, 8 bits) sans passer par une image ni un canevas.
// Pourquoi : l'iPhone refuse un canevas de plus de 16 777 216 points (modeles.png en a 20,9 millions depuis le 24 décembre 2026,
// le jeu restait bloqué sur « Monuments »), et l'image décodée prend quatre fois la place des données en mémoire.
const decoder=async(url)=>{
  const r=await fetch(url);if(!r.ok)throw new Error(url+' : '+r.status);const b=new Uint8Array(await r.arrayBuffer()),v=new DataView(b.buffer);
  if(v.getUint32(0)!==0x89504e47)throw new Error(url+" n'est pas un PNG");
  const l=v.getUint32(16),h=v.getUint32(20);if(b[24]!==8||b[25]!==2||b[28])return parBandes(b,l,h);
  const D=[];for(let i=8;i<b.length;){const n=v.getUint32(i),t=v.getUint32(i+4);if(t===0x49444154)D.push(b.subarray(i+8,i+8+n));i+=n+12}
  if(typeof DecompressionStream==='undefined')return parBandes(b,l,h);
  const o=new Uint8Array(l*h*3),W=l*3,lit=new Blob(D).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  let y=0,x=-1,f=0;
  const finir=()=>{const a=y*W,u=a-W;let i=a;const e=a+W;
    if(f===1)for(i+=3;i<e;i++)o[i]+=o[i-3];
    else if(f===2){if(y)for(let j=u;i<e;i++,j++)o[i]+=o[j]}
    else if(f===3)for(let j=u,k=0;i<e;i++,j++,k++)o[i]+=((k>2?o[i-3]:0)+(y?o[j]:0))>>1;
    else if(f===4)for(let j=u,k=0;i<e;i++,j++,k++){const A=k>2?o[i-3]:0,B=y?o[j]:0,C=k>2&&y?o[j-3]:0,p=A+B-C,pa=Math.abs(p-A),pb=Math.abs(p-B),pc=Math.abs(p-C);o[i]+=pa<=pb&&pa<=pc?A:pb<=pc?B:C}
    y++;x=-1};
  for(;;){const {done,value:c}=await lit.read();if(done)break;let i=0;while(i<c.length&&y<h){if(x<0){f=c[i++];x=0;continue}const n=Math.min(W-x,c.length-i);o.set(c.subarray(i,i+n),y*W+x);x+=n;i+=n;if(x===W)finir()}}
  if(y<h)throw new Error(url+' : fichier incomplet');
  return{o,l,h};
};
// secours (navigateur sans DecompressionStream) : l'image est relue par bandes, jamais d'un seul bloc
async function parBandes(b,l,h){
  const B=new Blob([b],{type:'image/png'});let im;try{im=await createImageBitmap(B,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch(e){im=await createImageBitmap(B)}
  const H=Math.max(1,Math.min(h,Math.floor(2e6/l))),c=document.createElement('canvas');c.width=l;c.height=H;const g=c.getContext('2d',{willReadFrequently:true}),o=new Uint8Array(l*h*3);let j=0;
  for(let y=0;y<h;y+=H){const n=Math.min(H,h-y);g.clearRect(0,0,l,H);g.drawImage(im,0,-y);const p=g.getImageData(0,0,l,n).data;for(let i=0;i<p.length;i+=4){o[j++]=p[i];o[j++]=p[i+1];o[j++]=p[i+2]}}
  im.close&&im.close();c.width=c.height=1;return{o,l,h};
}
// un fichier à la fois : la mémoire de travail ne s'additionne pas
let file=Promise.resolve();const lire=url=>{const p=file.then(()=>decoder(url));file=p.catch(()=>{});return p};
/** points sur quatre octets, comme une image relue : { p, l, h, n } */
export async function octets(url){const{o,l,h}=await lire(url),n=l*h,p=new Uint8ClampedArray(n*4);for(let i=0,j=0,k=0;i<n;i++){p[k++]=o[j++];p[k++]=o[j++];p[k++]=o[j++];p[k++]=255}return{p,l,h,n}}
/** paquet : longueur sur 4 octets puis les données */
export async function paquet(url){const{o}=await lire(url);return new DataView(o.buffer,4,new DataView(o.buffer).getUint32(0,true))}
export async function donnees(url){const d=await paquet(url);return new Uint8Array(d.buffer,d.byteOffset,d.byteLength)}
