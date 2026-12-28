/* ===== CÁMARA DE LA DERROTA (26-dic, pedido del dueño) — dentro del módulo del juego, al final de los demás =====
   La tabla de «¡Buen intento!» o «¡Nuevo récord!» tapaba al T-Rex con Alan o el dinosaurio atrapado. La tabla no cambia: cuando se abre, la cámara baja a la
   altura de ellos y la imagen se corre hacia arriba, de modo que quedan centrados entre el cartel y la tabla (se miden en pantalla, sirve para cualquier celular).
   Al revivir, repetir o salir, vuelve sola a la cámara de la carrera. Solo corre con la tabla abierta: en la pista no hace nada. */
(()=>{const D=window.drDerrota={k:0},ez=x=>x<=0?0:x>=1?1:x*x*(3-2*x),p1=new T.Vector3,q0=new T.Quaternion,q1=new T.Quaternion;q1.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 let u=0,on=false,pan=null,med=0,arr=.16,aba=.53,solo=false;
 const mide=()=>{const t=pan.querySelector(".tit"),b=pan.querySelector(".tab");if(!t||!b)return;const H=innerHeight,a=t.getBoundingClientRect(),c=b.getBoundingClientRect();if(a.height&&c.height){arr=Math.max(0,a.bottom/H);aba=c.top/H}};
 const quita=()=>{on=false;u=0;D.k=0;cam.clearViewOffset();if(solo){solo=false;rexM.g.rotation.set(0,0,0)}};
 const _f=window.drFxCam;window.drFxCam=function(dt){_f&&_f.apply(this,arguments);
  if(state!=="over"){if(on)quita();return}
  if(!on){pan=pan||document.getElementById("j-p-fin");if(!pan||!pan.classList.contains("si")||!dino||!dino.g)return;on=true;med=0}
  if((med-=dt)<=0){med=.4;try{mide()}catch(e){}}
  u=Math.min(1,u+dt/.8);const k=D.k=ez(u),d=dino.g.position,r=rexM.g,atr=!!(window.drRexCatch&&window.drRexCatch.busy);let x=d.x,z=d.z,h=2.5;
  if(atr){x=(d.x+r.position.x)/2;z=Math.min(d.z,r.position.z);h=3.8}
  else if(r.visible){/* perdió por un golpe con el T-Rex encima: se para detrás del corredor, mirando a la cámara, en vez de taparlo */
   solo=true;r.position.x+=(d.x+1.1-r.position.x)*k;r.position.z+=(d.z+1.9-r.position.z)*k;r.rotation.set(0,Math.PI*k,0);x=d.x+.5*k;h=3.8}
  /* un dinosaurio solo (sin Alan) cae de lado y es largo: se mira desde más lejos */
  if(!atr&&!dino.g.getObjectByName("R_Upperarm")){x=d.x-.5*k;z-=1.2;h=4.9}
  /* nuevo récord: Alan y su dinosaurio bailan juntos detrás de la tabla (baile/baile_inmodule.js) */
  const par=window.drBaila?window.drBaila.par():0;if(par){x=d.x+par;z=d.z-1.2;h=4.7}
  const esp=Math.max(.12,aba-arr),al=Math.min(.31,esp*.8),pie=aba-Math.min(.012,esp*.05),tan=Math.tan(cam.fov*Math.PI/360),dis=h/(2*al*tan),ojo=h*.86;
  /* cámara derecha, a la altura de la cabeza; el horizonte queda en «pie - alto de los ojos» y la imagen se corre hasta ahí */
  p1.set(x,ojo,z-dis);cam.position.lerp(p1,k);q0.copy(cam.quaternion);cam.quaternion.slerpQuaternions(q0,q1,k);
  const hor=pie-al*ojo/h;cam.setViewOffset(innerWidth,innerHeight,0,(.5-hor)*innerHeight*k,innerWidth,innerHeight)};
})();
