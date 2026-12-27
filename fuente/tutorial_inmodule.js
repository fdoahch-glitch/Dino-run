/* ===== PRIMEROS 60 SEGUNDOS GUIADOS (23-dic, pedido del usuario) — dentro del módulo del juego =====
   Se aprende jugando: la primera carrera parte con una pista fija que enseña, en orden, cambiar de carril, saltar, agacharse,
   juntar monedas y fruta y esquivar a un atacante; después una práctica sin ayuda y sigue la carrera normal desde 0 m.
   - Cuando un obstáculo está por llegar y falta el gesto, el tiempo casi se detiene hasta que el jugador lo hace.
   - Mientras dura no se pierden corazones: si se golpea, el mismo paso vuelve a venir (máximo 2 veces; 1 en la práctica).
   - Sale solo en carreras de un jugador, una sola vez (localStorage drTutorial="1"); quien ya jugó antes no lo ve.
     Se deja con el botón "Omitir" y se repite desde Configuración (drTutorial="0", progreso_ui.js).
   - Pruebas: window.drTuto.estado(), window.drTuto.repetir(). */
(()=>{const KEY="drTutorial",solo=()=>window.drCarreraSolo(),S=()=>window.drSfx||{},pop=(t,c)=>{try{window.drPop&&window.drPop(t,c)}catch(e){}};
 const lee=()=>{try{return localStorage.getItem(KEY)}catch(e){return"1"}},guarda=v=>{try{localStorage.setItem(KEY,v)}catch(e){}};
 const toca=()=>{const v=lee();if(v==="1")return false;if(v==="0")return true;const t=SV.tot||{};if((t.runs|0)>0||(t.m|0)>0){guarda("1");return false}return true};
 /* pista del tutorial: at = metros desde la partida; paso = lección a la que pertenece */
 const TODOS=[0,1,2];
 const PISTA=()=>[
  {at:62,paso:0,k:"boulder",en:[1,2],libre:0},
  {at:98,paso:0,k:"boulder",en:[0,2],libre:1},
  {at:146,paso:1,k:"log",en:TODOS},
  {at:194,paso:2,k:"vine",en:TODOS},
  {at:232,paso:3,premio:1},
  {at:278,paso:4,ataca:1},
  {at:330,paso:5,k:"log",en:TODOS},{at:362,paso:5,k:"boulder",en:[0,1],libre:2},{at:394,paso:5,k:"vine",en:TODOS},{at:424,paso:5,k:"boulder",en:[1,2],libre:0},{at:456,paso:5,k:"log",en:TODOS}];
 const PASOS=6;
 const TXT=[["Cambia de carril","Desliza el dedo hacia el lado libre"],["¡Salta!","Desliza hacia arriba"],["¡Agáchate!","Desliza hacia abajo"],["Junta monedas y fruta",""],["¡Viene un atacante!",""],["Ahora tú solo","Después, cada golpe quita un corazón"]];
 let on=false,td=0,filas=[],paso=-1,espera=null,v0=0,vT=11,rampa=0,juntos=0,fin=false,atk=null,golpes=0;

 /* ---------- cartel, mano que muestra el gesto y botón Omitir: #drTut no se ve, carrera.js (diseño jurásico) lo copia ---------- */
 const ui=document.createElement("div");ui.id="drTut";
 ui.innerHTML='<div class="ca" role="status"><h3></h3><p></p><div class="pu">'+"<i></i>".repeat(PASOS)+'</div></div><div class="ma" aria-hidden="true"><i class="gi"></i></div><button id="drTutX" type="button">Omitir ›</button>';
 document.body.appendChild(ui);
 const q=s=>ui.querySelector(s),h3=q("h3"),p_=q("p"),ma=q(".ma"),gi=q(".gi"),pu=[...ui.querySelectorAll(".pu i")],bX=q("#drTutX");
 for(const e of["pointerdown","pointermove","pointerup"])bX.addEventListener(e,x=>x.stopPropagation());
 bX.addEventListener("click",()=>{if(on&&!paused)termina(true)});
 const cartel=(a,b)=>{h3.textContent=a;p_.textContent=b||""};
 let gesto="";const mano=g=>{if(g===gesto)return;gesto=g;ma.classList.toggle("on",!!g);if(!g)return;const d={l:180,r:0,u:-90,d:90}[g];gi.style.transform="rotate("+d+"deg)"};
 const entra=n=>{if(n===paso)return;paso=n;let b=TXT[n][1];
  if(n===3){const N=window.drNivel();b=(N.maxF|0)>0?(N.fruta||60)+" frutas curan un corazón":"Sirven para comprar en la tienda"}
  if(n===4)b=(window.drPos|0)===1?"Agáchate o cambia de carril":"Sáltalo o cambia de carril";
  cartel(TXT[n][0],b);pu.forEach((x,i)=>{x.className=i<n?"ok":i===n?"ya":""})};

 /* ---------- empezar y terminar ---------- */
 const limpia=()=>{on=false;espera=null;rampa=0;atk=null;mano("");ui.classList.remove("on");document.body.classList.remove("drTutOn");window.drVanguardiaOff=vgOff;if(window.drVanguardia)window.drVanguardia.alFrente=false;if(dReal){window.drBossAPI.dist=dReal;dReal=null}};
 /* el atacante avanza según los metros: durante el tutorial usa los de su pista (los de la carrera están en 0) */
 let vgOff=window.drVanguardiaOff,dReal=null;const metros=()=>{const A=window.drBossAPI;if(A&&!dReal){dReal=A.dist;A.dist=()=>td}};
 function empieza(){vgOff=window.drVanguardiaOff;window.drVanguardiaOff=true;guarda("0");/* si sale a la mitad, vuelve a empezar en la próxima carrera */metros();on=true;fin=false;td=0;golpes=0;juntos=0;paso=-1;espera=null;atk=null;filas=PISTA();v0=speed;speed=vT;cur=0;
  document.body.classList.add("drTutOn");ui.classList.add("on");entra(0)}
 /* PASO DEL TUTORIAL A LA HISTORIA (24-dic). La primera vez que se termina (u omite) el tutorial en Modo Historia queda SV.hi=1.
    ANIMACIÓN INICIAL (27-dic): window.drHistoriaIntro=function(sigue){…} vive en jurasico/cuento.js; se llama una sola
    vez, con la carrera congelada (drEspera), y debe llamar a sigue() al terminar u omitirse. Sin ella la historia sigue de inmediato. */
 function historia(){if(!window.drHist||SV.hi)return false;SV.hi=1;try{save()}catch(e){}
  const f=window.drHistoriaIntro;if(typeof f!=="function")return false;
  let ya=false;const sigue=()=>{if(ya)return;ya=true;window.drEspera=false;inv=Math.max(inv,1.2)};window.drEspera=true;
  try{f(sigue)}catch(e){console.warn("historia",e);sigue()}return true}
 /* FINAL DEL CUENTO (27-dic): al vencer al T-Rex se deja ver su caída y el premio; después, con la carrera congelada, salen los cinco libres y los agradecimientos.
    Si el jugador está en pausa o cayó, espera a que siga corriendo o a que llegue al inicio. Solo la primera vez. */
 {const fw=window.drFinalWin;let pend=0;window.drFinalWin=function(){const r=fw&&fw.apply(this,arguments);if(!pend&&window.drCuento)pend=setTimeout(function va(){
   const corre=state==="play"&&!paused&&!window.drEspera&&!window.drEnt,casa=document.body.classList.contains("drHomeOn");
   if(!corre&&!casa){pend=setTimeout(va,700);return}pend=0;if(window.drCuento.visto("f"))return;
   if(corre)window.drEspera=true;window.drCuento.ver(["final"],()=>{if(corre){window.drEspera=false;inv=Math.max(inv,1.5)}})},7200);return r}}
 function termina(salta){guarda("1");if(atk&&window.drVanguardia)window.drVanguardia.stop();limpia();dist=0;bonus=0;rampa=4;inv=Math.max(inv,salta?2:1.2);window.drTS=1;
  if(salta){/* quedan en la pista las filas que ya se ven; el resto ya es carrera normal */toast("¡A correr!",1.6)}
  else{toast(window.drHist?"¡Listo! Ahora empieza la historia":"¡Listo! Ahora empieza la carrera",2.4);const s=S();s.nota&&[523,659,784,1047].forEach((f,i)=>s.nota(f,.22,.07,"triangle",i*.08))}
  if(historia())return;
  try{const m=window.drMetas(window.drPos|0)[0];if(m)setTimeout(()=>{if(state==="play"&&!on)window.drMetaBanner(m)},2600)}catch(e){}}

 /* ---------- pista ---------- */
 const pon=(f,z)=>{f.puesta=true;
  if(f.k)for(const l of f.en)put(f.k,l,z);
  if(f.premio){for(let i=0;i<4;i++)put("coin",1,z+i*2.2,.8);for(let i=0;i<4;i++)put("food",0,z+11+i*2.2,.7);for(let i=0;i<4;i++)put("coin",1,z+22+i*2.2,.8)}
  else if(f.k==="log")for(let i=-1;i<=1;i++)put("coin",1,z+i*1.8,i?2.1:2.5)};
 const _sr=spawnRow;spawnRow=function(z){if(!on)return _sr(z);
  /* la carrera normal empieza justo donde acaba el tutorial, con las reglas de los primeros metros */
  if(z<filas[filas.length-1].at-td+30)return;const d=dist;dist=0;try{return _sr(z)}finally{dist=d}};
 /* golpe: no quita corazón; todo lo que viene se corre hacia adelante y el paso se repite */
 const _hurt=hurt;hurt=function(o){if(!on||!solo())return _hurt(o);if(inv>0)return;
  const f=filas.find(f=>f.k&&f.puesta&&Math.abs(f.at-td)<3)||(atk&&atk.f);
  inv=.9;shake=Math.max(shake,.25);beep(140,.25,"sawtooth");try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
  if(o){o.on=false;o.m.visible=false}golpes++;pop("¡Casi!","#ffd28a");
  if(!f||(f.veces|0)>=(f.paso===5?1:2))return;f.veces=(f.veces|0)+1;const MAS=52;
  for(const x of all)if(x.on&&x.z>3){x.z+=MAS;x.m.position.z=x.z}cur+=MAS;
  for(const g of filas)if(g!==f&&g.at>f.at)g.at+=MAS;
  if(f.ataca){f.at=td+14;f.lanza=0;f.visto=0;atk=null}else{for(const x of all)if(x.on&&x.y1>0&&x.z<=3){x.on=false;x.m.visible=false}f.at=td+MAS;f.puesta=false;f.lista=0}};
 const _col=collect;collect=function(o){_col(o);if(on)juntos++};

 /* ---------- gestos: durante la espera solo cuenta el que se está enseñando ---------- */
 const _act=act;act=function(a){if(on&&espera&&!paused&&state==="play"){const k=espera.k;if(k==="log"&&a==="d")return;if(k==="vine"&&(a==="u"||a==="t"))return}
  return _act(a)};

 /* ¿el jugador ya hizo lo que pide esta fila? */
 const hecho=f=>f.k==="log"?py>.02||vy>1:f.k==="vine"?duckT>.12&&py<.3:!f.en.includes(lane);
 const gestoDe=f=>f.k==="log"?"u":f.k==="vine"?"d":lane>f.libre?"l":lane<f.libre?"r":"";
 const suelta=()=>{espera=null;window.drTS=1;mano("");const s=S();s.nota&&s.nota(880,.12,.05,"triangle")};

 /* ---------- cada cuadro ---------- */
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){_ft&&_ft(dt);if(state!=="play"||paused)return;try{
  if(rampa>0){/* después del tutorial la velocidad vuelve de a poco a la de la dificultad elegida */rampa-=dt;const falta=v0-speed;if(Math.abs(falta)>.05)speed+=falta*Math.min(1,dt/Math.max(.1,rampa))}
  if(!on)return;if(!solo()){limpia();return}
  td+=speed*dt;speed=vT;
  /* nada de la carrera normal interrumpe: ni depredador, ni meteoritos, ni reglas del mundo, ni jefe */
  chSt=0;chT=Math.max(chT,40);chase=0;rexT=0;meteorT=Math.max(meteorT,12);if(window.drMundos)window.drMundos.reg.t=0;dist=0;/* los metros empiezan a contar al terminar */
  let act_=null;
  for(const f of filas){const z=f.at-td;
   if(!f.puesta&&!f.ataca&&z<=SPAWN)pon(f,z);
   if(f.ataca){if(!act_&&!f.lista)act_=f;continue}
   if(z<(f.premio?-30:-1.3)){if(!f.lista){f.lista=1;if(f.k&&f.paso<5&&!f.veces)pop("¡Bien!","#a6f07a");else if(f.k&&f.paso<5)pop("¡Eso!","#a6f07a")}}else if(!act_)act_=f}
  if(!act_){if(!fin){fin=true;termina(false)}return}
  if(act_.at-td<46||paso<0)entra(act_.paso);
  if(act_.ataca)ataque(act_);
  /* espera: el tiempo casi se detiene hasta que llega el gesto (en la práctica final no) */
  if(act_.k&&act_.paso<5){const z=act_.at-td,aire=PK.jump*2/38,zE=act_.k==="log"?Math.max(3,vT*aire*.5):act_.k==="vine"?3.4:6.5;
   const ok=hecho(act_),salto=act_.k==="log",agacha=act_.k==="vine";
   /* quien se adelanta no falla: el salto planea un poco y la agachada dura hasta pasar el obstáculo */
   if(salto&&vy<0&&py>.4&&py<1.7&&z>-1&&z<vT*aire)vy=Math.max(vy,-.4);
   if(agacha&&duckT>0&&z>-1.2&&z<vT*.7+1)duckT=Math.max(duckT,.2);
   /* en el salto y la agachada la mano recién aparece cuando toca hacerlo; en el cambio de carril se puede desde lejos */
   mano(ok||z>(salto||agacha?zE+.6:26)||z<.6?"":gestoDe(act_));
   if(!ok&&z<=zE&&z>.9)espera=act_;else if(espera&&ok)suelta()}
  else if(!act_.ataca){espera=null;mano("")}
  if(espera)window.drTS=.03;
 }catch(e){if(!window._drTutErr){window._drTutErr=1;console.warn("tutorial",e)}limpia()}};

 /* un atacante real del mundo, de frente y por el carril del jugador */
 function ataque(f){const V=window.drVanguardia,z=f.at-td;if(!V||!V.estado){f.lista=1;return}
  if(!f.lanza){if(z>40)return;entra(4);f.lanza=1;f.t0=td;V.alFrente=true;V.suelto(1);return}
  const A=V.estado().activas;if(A.length){f.visto=1;const a=A[0],zz=a.z,vuela=(window.drPos|0)===1,ok=a.l!==lane||(vuela&&duckT>.12)/* los que corren ya no se saltan (24-dic) */;atk={f};
   const otro=lane===1?"l":lane===0?"r":"l";mano(ok||zz>34||zz<1?"":vuela?"d":otro);
   if(!ok&&zz<=8&&zz>1)espera=f;else if(espera&&ok)suelta()}
  else if(f.visto||td-f.t0>160){if(f.visto&&!f.veces)pop("¡Esquivado!","#a6f07a");f.lista=1;espera=null;atk=null;mano("");V.alFrente=false}}

 const _st=start;start=function(){const r=_st.apply(this,arguments);try{if(state==="play"&&!on&&toca()&&solo()&&!window.drDiario)empieza()}catch(e){console.warn("tutorial",e);limpia()}return r};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();if(on||rampa>0)limpia()};
 window.drTuto={repetir:()=>guarda("0"),pide:()=>{const f=filas.find(f=>!f.lista&&f.k);return f&&!hecho(f)?gestoDe(f):""},saltar:()=>on&&termina(true),estado:()=>({on,paso,td:+td.toFixed(1),espera:!!espera,gesto,golpes,juntos,velocidad:+speed.toFixed(1),lane,py:+py.toFixed(2),z:filas.filter(f=>!f.lista).map(f=>+(f.at-td).toFixed(1)).slice(0,3)})};
})();
