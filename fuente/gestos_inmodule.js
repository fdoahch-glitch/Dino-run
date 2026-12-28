/* ===== REACCIONES DE ALAN EN LA CARRERA (25-dic, pedido del dueño) — dentro del módulo del juego, al final de los demás =====
   Decide CUÁNDO reacciona; los movimientos están en gestos.js. Vale para Alan a pie y montado en cualquier dino. No cambia choques, velocidad ni puntaje.
     al partir: levanta los brazos y mira hacia atrás · supera un obstáculo: festeja (con descanso, no en cada salto) · se salva por poco: susto y mira atrás
     golpe: se sacude · le queda un solo corazón: pánico · lo persigue el T-Rex: mira hacia atrás · premio, mini jefe o T-Rex que se va: festeja
     guardián vencido: gran festejo · pierde: se da vuelta y se toma la cabeza (si lo atrapa el T-Rex, manda la escena de trex.js).
   Una reacción importante corta a una menor, nunca al revés. Agachado no hace gestos. Pruebas: drReac.ultimo, drReac.pon(nombre, seg). */
(()=>{const gs=()=>dino&&dino.g&&dino.g.userData.gs||null,az=a=>a[Math.floor(Math.random()*a.length)];
 const R=window.drReac={ultimo:"",n:{}};let pr=0,des=0,nuevo=false,pers=0,ob=null;
 const pon=(n,d,p,otro)=>{const g=gs();if(!g||(g.en()&&p<pr))return false;g.pon(n,d);pr=p;if(otro)g.cola(otro[0],otro[1]);R.ultimo=n;R.n[n]=(R.n[n]|0)+1;return true};
 R.pon=(n,d)=>pon(n,d||2,9);
 /* pasa: una fila de obstáculos quedó atrás sin golpe ("s" saltada, "e" esquivada). La llama metas_inmodule.js */
 R.pasa=k=>{if(des>0)return;if(k==="s"){if(pon(...az([["puno",1.3],["arriba",1.4],["festeja",2.3]]),1))des=5}else if(Math.random()<.4&&pon("mira",1.1,1))des=6};
 R.porPoco=()=>{if(pon("susto",.85,3,["mira",1.1]))des=3};
 R.mini=()=>pon("festeja",2.6,5);
 const _h=hurt;hurt=function(){const L=lives,s=shield,r=_h.apply(this,arguments);if(state==="play"){if(lives<L)lives===1?pon("panico",2.6,6):pon("golpe",1.6,6);else if(s&&!shield)pon("susto",.8,3)}return r};
 const _c=collect;collect=function(o){const k=o&&o.k,r=_c.apply(this,arguments);if(k==="relic")pon("festeja",2.2,4);else if((k==="gegg"||k==="fossil"||k==="gbone")&&des<3&&pon("puno",1.4,2))des=4;return r};
 const _b=window.drBossEsc;window.drBossEsc=function(){const r=_b.apply(this,arguments);r?pon("gana",5.2,8):pon("festeja",2.6,5);return r};
 /* al perder por un golpe: Alan se queda en la pista, se da vuelta y se toma la cabeza 1,5 s antes de la pantalla de derrota (antes el corredor caía de lado y ni se veía) */
 const atrapa=()=>!!(window.drRexCatch&&window.drRexCatch.anim);let espera=0,giro=false;
 R.derrota=_s=>function(){const g=gs();let solo=true;try{solo=window.drCarreraSolo()}catch(e){}
  if(espera)return;
  /* nuevo récord: se levanta y baila (baile/baile_inmodule.js); la tabla sale al terminar */
  if(state==="over"&&solo&&window.drBaila&&window.drBaila.esRecord()){const atr=atrapa();msg.hidden=true;lockT=performance.now()+15e3;window.drBaila.prepara();if(!atr&&g){pon("golpe",1.2,9);giro=true}
   espera=setTimeout(()=>{if(state!=="over"){espera=0;return}window.drBaila.show("record",()=>{espera=0;if(state==="over")_s()})},atr?60:850);return}
  if(state!=="over"||!g||atrapa()||!solo)return _s.apply(this,arguments);
  pon("pierde",30,9);giro=true;msg.hidden=true;lockT=performance.now()+2600;espera=setTimeout(()=>{if(state==="over")_s();espera=0},1500)};
 /* derrota(): envuelve la ÚLTIMA versión de showDefeatMenu, al final del módulo (patch.py, paso 78) */
 /* lo llama step() mientras dura la derrota; false: sigue la caída de siempre (dinos sin Alan) */
 R.cae=(g,dt,w)=>{if(!giro)return false;dino.anim(w,false,0);g.rotation.y+=(2.75-g.rotation.y)*Math.min(1,dt*7);g.rotation.z*=Math.max(0,1-dt*10);return true};
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){_ft&&_ft.apply(this,arguments);if(state!=="play"||paused)return;if(giro){giro=false;dino.g.rotation.y=0}const g=gs();if(!g)return;
  if(g!==ob){ob=g;pr=0}if(!g.en())pr=0;g.calla=duckT>0&&py<=.02;des-=dt;
  if(nuevo&&!window.drEspera&&drLoadingEl.hidden){nuevo=false;pon("arranca",2.8,2);des=4}
  if(chSt>0||rexT>0){if((pers-=dt)<=0){if(pers<-50)pon("susto",.8,3,["mira",1.3]);else pon("mira",1.3,2);pers=3.4}}else pers=-99};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr.apply(this,arguments);const g=gs();if(g)g.corta();if(giro){giro=false;dino.g.rotation.y=0}clearTimeout(espera);espera=0;pr=0;des=4;pers=-99;nuevo=true};
})();
