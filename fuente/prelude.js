/* Visibilidad: algunas apps (p. ej. el visor de Claude en Android) informan la página como "oculta" aunque se esté viendo.
   Si la pantalla sigue dibujando cuadros, la página está visible. */
(function(){try{const D=Document.prototype,dh=Object.getOwnPropertyDescriptor(D,"hidden"),dv=Object.getOwnPropertyDescriptor(D,"visibilityState");if(!dh||!dv)return;
 let last=performance.now();const tick=()=>{last=performance.now();requestAnimationFrame(tick)};requestAnimationFrame(tick);
 document.addEventListener("visibilitychange",()=>{if(dh.get.call(document))last=-1e9},true);
 const hid=d=>dh.get.call(d)&&performance.now()-last>1000;
 const hd={configurable:true,get(){return hid(this)}},vd={configurable:true,get(){return hid(this)?dv.get.call(this):"visible"}};
 Object.defineProperty(D,"hidden",hd);Object.defineProperty(D,"visibilityState",vd);
 try{Object.defineProperty(document,"hidden",hd);Object.defineProperty(document,"visibilityState",vd)}catch(e){}
 ["pointerdown","touchstart","keydown"].forEach(t=>addEventListener(t,()=>{last=performance.now()},{capture:true,passive:true}));
}catch(e){}})();

/* Modelos 3D embebidos como "data:": el original los pedía con fetch, que el visor de Claude (y algunos navegadores o APK) bloquea.
   Sin esto faltaban las montañas nevadas del fondo, los pinos nevados, el huevo fósil, el alien y los arcos. Se decodifican aquí mismo. */
(function(){let C;function fix(K){try{if(!K||!K.prototype||K.prototype._drData)return;const o=K.prototype.load;
 K.prototype.load=function(url,ok,pr,er){if(typeof url==="string"&&url.slice(0,5)==="data:"&&url.indexOf(";base64,")>0){const L=this;
  setTimeout(()=>{try{const b=atob(url.slice(url.indexOf(";base64,")+8)),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);L.parse(u.buffer,"",ok,er)}catch(e){if(er)er(e);else console.warn(e)}},0);return}
  return o.apply(this,arguments)};K.prototype._drData=1}catch(e){}}
 try{Object.defineProperty(window,"GLTFLoaderLocal",{configurable:true,enumerable:true,get(){return C},set(v){C=v;fix(v)}})}catch(e){}})();

/* decodificación base64 → bytes rápida (el Uint8Array.from con función tarda 10× más en GLB grandes) */
window.drB64=function(s){var b=atob(s),n=b.length,u=new Uint8Array(n);for(var i=0;i<n;i++)u[i]=b.charCodeAt(i);return u};

/* resolución interna elegida por el botón Analizar: 1,5 (base, nunca menos) o 1,75 si el teléfono la sostiene a 60 FPS */
window.drPR1=(function(){try{return localStorage.getItem("drPR")==="1.75"?1.75:1.5}catch(e){return 1.5}})();
