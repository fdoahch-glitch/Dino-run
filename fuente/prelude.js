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

/* resolución interna BASE de Bajo/Medio/Alto: fija en 1,5 (regla del dueño, 21-dic). Solo el nivel Extremo puede subirla (drExt.pr) */
window.drPR1=1.5;

/* Nivel EXTREMO (opcional, para teléfonos potentes): resolución 1,5-2,0, suavizado ×4/×8, sombras y nitidez nativa.
   Se guarda en localStorage "drExt". Bajo/Medio/Alto ignoran todo esto (1,5×). */
window.drExt=(function(){var d={pr:1.75,ms:4,sh:0,nat:0};try{var j=JSON.parse(localStorage.getItem("drExt")||"{}");
 if(j.pr===1.5||j.pr===1.75||j.pr===2)d.pr=j.pr;if(j.ms===4||j.ms===8)d.ms=j.ms;d.sh=j.sh?1:0;d.nat=j.nat?1:0}catch(e){}return d})();
window.drExtSave=function(){try{localStorage.setItem("drExt",JSON.stringify(window.drExt))}catch(e){}};
window.drExtOn=(function(){try{return localStorage.getItem("drQual")==="extremo"}catch(e){return false}})();
/* FPS (28-dic): 60 fijos en todos los niveles. «Desbloquear FPS» (Ajustes > Avanzado, apagado de fábrica, localStorage "drFpsLibre")
   quita el tope: el juego dibuja a los Hz reales de cada pantalla (90, 120, 144…). medidor.js lee drFpsCap; ver extremo.js. */
window.drFpsLibre=(function(){try{return localStorage.getItem("drFpsLibre")==="1"}catch(e){return false}})();
window.drFpsCap=window.drFpsLibre?Infinity:60;

/* Azar de los duelos (23-dic): cada tirada del juego tiene su propia serie, sacada de la semilla de la carrera. En un duelo los dos teléfonos
   reciben los mismos números aunque dibujen a distinto ritmo; fuera de un duelo es el azar de siempre. DR_RED_V: huella del juego (la pone patch.py). */
(function(){let S=1,N={};
 const H=window.drAzarH=(k,n)=>{let h=(2166136261^S)>>>0;k+=":"+n;for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;return(h>>>0)/4294967296};
 window.drAzarIni=s=>{S=s>>>0;N={}};
 window.drAzar=k=>{if(!window.drEnDuelo||!window.drEnDuelo())return Math.random();return H(k,N[k]=(N[k]|0)+1)};
 window.DR_RED_V="@@HUELLA@@";
})();
