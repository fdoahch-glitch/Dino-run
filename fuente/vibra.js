/* ===== VIBRACIÓN DEL TELÉFONO (23-dic) — va en el <head>, antes que todo =====
   Todos los módulos llaman a navigator.vibrate(...). Aquí se envuelve una sola vez para que:
   1) la opción "Vibración del teléfono" de Configuración (localStorage drVibra) los apague a todos;
   2) un toque suave (moneda, paso de carril) no corte a uno fuerte que todavía suena (golpe, fase de jefe);
   3) ningún pulso quede tan corto que el motor del teléfono no alcance a moverse: menos de 15 ms casi no se siente. */
(function(){
 const real=navigator.vibrate&&navigator.vibrate.bind(navigator);
 const V=window.drVibra={on:true,hasta:0,peso:0};
 try{V.on=localStorage.getItem("drVibra")!=="0"}catch(e){}
 V.pon=v=>{V.on=!!v;try{localStorage.setItem("drVibra",v?"1":"0")}catch(e){}if(!v&&real)real(0)};
 if(!real)return;
 const envuelta=function(p){const L=[].concat(p).map(x=>Math.max(0,+x||0));let dur=0,peso=0;
  for(let i=0;i<L.length;i++){if(i%2===0&&L[i]>0){L[i]=Math.max(15,L[i]);peso+=L[i]}dur+=L[i]}
  if(!peso){V.hasta=0;return real(0)}
  if(!V.on)return false;
  const t=performance.now();if(t<V.hasta&&peso<V.peso)return false;
  V.hasta=t+dur;V.peso=peso;return real(L)};
 try{Object.defineProperty(navigator,"vibrate",{configurable:true,writable:true,value:envuelta})}catch(e){}
})();
