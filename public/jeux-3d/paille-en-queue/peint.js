// Style « peint » de Papang (option ?peint=1) : couleurs plus saturées et plus franches, grain réduit, ciel à gros cumulus (voir ciel.js).
// Tout est réversible : sans ?peint=1, rien ne change.
export function appliquerPeint(host){
 if(new URLSearchParams(location.search).get('peint')!=='1')return false;
 const cv=host.r&&host.r.domElement;
 if(cv){cv.style.filter='saturate(1.32) contrast(1.07) brightness(1.02)';}
 if(host.cine&&host.cine.regler){try{host.cine.regler({grain:.004,vignette:.16});}catch(e){}}
 return true;
}
