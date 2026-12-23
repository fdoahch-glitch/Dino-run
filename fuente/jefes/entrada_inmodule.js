/* ===== ENTRADA DEL JEFE MÁXIMO (23-dic, pedido del usuario) — dentro del módulo del juego =====
   1) TEMBLOR (1,7 s): se sigue corriendo, la pantalla tiembla cada vez más y sale "¡La tierra tiembla!".
   2) PAUSA CON CÁMARA CERCANA (~3,6 s): la carrera se congela (window.drEnt: el paso del juego recibe dt=0), la cámara va a la cara del
      jefe, este irrumpe en grande, ruge y sale su nombre en grande. Desde 0,8 s se puede saltar con un toque.
   3) REGRESO (0,7 s): la cámara vuelve a Alan, el camino cercano queda despejado y Alan es invencible 1,6 s. Ahí empieza la pelea.
   Lo llaman los jefes: drEntrada.run({g,h,foco,ancho,desde,nombre,sub,color,ruge}, alEmpezar). g = grupo del jefe ya puesto en su lugar de pelea.
     desde: altura desde la que irrumpe (negativo = sale del suelo, positivo = baja del cielo) · foco: parte del alto a la que mira la cámara.
   drEntrada.mini(n,nombre,color): cartel corto de los mini jefes, sin pausa.
   Sonido: window.drRugido(nombre), si existe, reemplaza al rugido provisional. Pruebas: drEntrada.estado(). */
(()=>{const E={on:false};window.drEntrada=E;window.drEnt=false;
 const TA=1.7,TB=3.6,TC=.7;let fase="",t=0,o=null,fin=null,last=0,raf=0,y0=0,rug=false,dT=0;
 const css=document.createElement("style");css.textContent=
  "body.drEntCine #drPorque{display:none!important}#drEntr{position:fixed;inset:0;z-index:70;display:none;overflow:hidden;font-family:'Trebuchet MS',sans-serif;text-align:center;touch-action:none}#drEntr.on{display:block}#drEntr.libre{pointer-events:none}"+
  "#drEntr i{position:absolute;left:0;right:0;height:14%;background:#0b0705;transition:transform .35s ease-out}#drEntr .a{top:0;transform:translateY(-101%)}#drEntr .b{bottom:0;transform:translateY(101%)}#drEntr.cine .a,#drEntr.cine .b{transform:none}"+
  "#drEntr .tm{position:absolute;left:6%;right:6%;top:30%;font-weight:900;font-size:clamp(24px,8vmin,44px);color:#fff3c4;text-shadow:0 3px 0 #5a1a04,0 0 14px #000;opacity:0}#drEntr.tiembla .tm{opacity:1;animation:drEntT .09s linear infinite alternate}@keyframes drEntT{from{transform:translate(-3px,2px) rotate(-.6deg)}to{transform:translate(3px,-2px) rotate(.6deg)}}"+
  "#drEntr .nm{position:absolute;left:4%;right:4%;bottom:17%;opacity:0}#drEntr .nm b{display:block;font-weight:900;font-size:clamp(26px,min(14vmin,calc(118vmin / var(--n))),96px);line-height:.98;color:#fff;text-transform:uppercase;letter-spacing:1px;-webkit-text-stroke:2px #1a0d06;paint-order:stroke fill;text-shadow:0 5px 0 var(--c),0 9px 22px #000}#drEntr .nm small{display:inline-block;margin-top:12px;padding:5px 14px;border-radius:8px;background:#0b0705d9;font-weight:800;font-size:clamp(14px,4.2vmin,24px);color:#ffe9b0}"+
  "#drEntr.nombre .nm{opacity:1;animation:drEntN .42s cubic-bezier(.2,1.5,.4,1)}@keyframes drEntN{from{opacity:0;transform:scale(2.6)}to{opacity:1;transform:none}}"+
  "#drEntr .sk{position:absolute;right:5%;bottom:4.5%;color:#ffffffb8;font-weight:700;font-size:14px;opacity:0;transition:opacity .3s}#drEntr.salta .sk{opacity:1}"+
  "#drMiniB{position:fixed;left:0;right:0;top:25%;z-index:58;pointer-events:none;text-align:center;font-family:'Trebuchet MS',sans-serif;opacity:0;color:#fff;text-shadow:0 3px 5px #000}#drMiniB b{display:block;font-weight:900;font-size:clamp(26px,8.4vmin,50px);line-height:1.05;-webkit-text-stroke:1.5px #1a0d06;paint-order:stroke fill;text-shadow:0 3px 0 var(--c),0 6px 12px #000}#drMiniB small{font-weight:800;font-size:15px;color:#ffe9b0}#drMiniB.on{animation:drMiniB 2.3s ease-out forwards}@keyframes drMiniB{0%{opacity:0;transform:translateX(-60%)}14%{opacity:1;transform:none}82%{opacity:1;transform:none}100%{opacity:0;transform:translateX(40%)}}";
 document.head.appendChild(css);
 const el=document.createElement("div");el.id="drEntr";el.innerHTML='<i class="a"></i><i class="b"></i><div class="tm">¡La tierra tiembla!</div><div class="nm"><b></b><small></small></div><div class="sk">Toca para seguir</div>';document.body.appendChild(el);
 const mb=document.createElement("div");mb.id="drMiniB";document.body.appendChild(mb);
 const clase=c=>{el.className=c;document.body.classList.toggle("drEntCine",/cine/.test(c))};
 const corta=()=>{if(fase==="cerca"&&t>.8)t=Math.max(t,TB)};
 for(const k of["pointerdown","pointerup","touchstart","touchmove","touchend","click"])el.addEventListener(k,e=>{e.stopPropagation();if(k==="pointerdown")corta()},{passive:true});
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 const temblor=()=>dr2Cfg.shake?1:0;
 /* rugido provisional (código) hasta que esté el archivo de sonido real */
 const rugido=()=>{try{if(window.drRugido&&window.drRugido(o.nombre)!==false)return;const s=window.drSfx;if(s){s.golpe(110,34,1.5,.3,"sawtooth");s.aire(260,900,.5,.2,.7);s.aire(900,140,1.5,.22,.7)}}catch(e){}};
 /* despeja la pista entre Alan y el jefe: nada tapa la cámara y al volver no hay un golpe injusto */
 const despeja=z=>{for(const k in pools)for(const q of pools[k]){if(q.on&&q.z>2&&q.z<z){q.on=false;q.m.visible=false}}};
 E.mini=(n,nombre,color)=>{mb.style.setProperty("--c",color||"#7a2a08");mb.innerHTML="<small>MINI JEFE "+n+" DE 3</small><b></b>";mb.querySelector("b").textContent=nombre;mb.className="";void mb.offsetWidth;mb.className="on";shake=Math.max(shake,.3);vib([40,30,60])};
 E.run=(op,cb)=>{E.stop();o=op;fin=cb;E.on=true;fase="tiembla";t=0;dT=0;rug=false;y0=o.g.position.y;o.g.visible=false;el.style.setProperty("--c",o.color||"#7a2a08");el.style.setProperty("--n",Math.max(...o.nombre.split(" ").map(x=>x.length)));el.querySelector(".nm b").textContent=o.nombre;el.querySelector("small").textContent=o.sub||"";
  clase("on libre tiembla");last=performance.now();if(!raf)raf=requestAnimationFrame(tick)};
 E.stop=()=>{if(!E.on)return;E.on=false;window.drEnt=false;fase="";fin=null;clase("");if(o)o.g.position.y=y0;o=null};
 const cierra=()=>{const f=fin;fin=null;o.g.position.y=y0;E.on=false;window.drEnt=false;fase="";o=null;clase("");inv=Math.max(inv,1.6);alza=true;try{f&&f()}catch(e){console.warn("entrada",e)}};
 function tick(now){raf=0;if(!E.on)return;raf=requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state!=="play"){E.stop();return}
  el.style.visibility=paused?"hidden":"";if(paused)return;tt.style.opacity=0;/* sin avisos encima */t+=dt;
  if(fase==="tiembla"){shake=Math.max(shake,.12+.4*t/TA);dT-=dt;if(dT<=0){dT=.42;vib(60);try{window.drSfx&&window.drSfx.golpe(70+t*12,28,.42,.14+.08*t,"sine")}catch(e){}}
   if(t>=TA){fase="cerca";t=0;window.drEnt=true;shake=0;try{window.drVanguardia&&window.drVanguardia.stop()}catch(e){}despeja(o.g.position.z+12);o.g.visible=true;clase("on cine")}}
  else if(fase==="cerca"){const k=Math.min(1,t/.55),e=1-(1-k)*(1-k)*(1-k);o.g.position.y=y0+(o.desde||0)*(1-e);
   if(!rug&&t>=.5){rug=true;try{o.ruge&&o.ruge()}catch(e){}rugido();vib([120,40,120,40,320]);try{window.drSen&&window.drSen.destello()}catch(e){}clase("on cine nombre")}
   if(t>.8&&!el.classList.contains("salta"))el.classList.add("salta");
   if(t>=TB){fase="vuelve";t=0;clase("on")}}
  else if(fase==="vuelve"&&t>=TC)cierra()}
 /* cámara: después de que el juego la coloca detrás de Alan */
 let t0=0,alza=false,ka=0;const p1=new T.Vector3,q0=new T.Quaternion,p0=new T.Vector3,suave=x=>x*x*(3-2*x);
 const cerca=u=>{const a=cam.aspect||.5,H=o.h,W=o.ancho||H,f=Math.tan(cam.fov*Math.PI/360),d=Math.max(H*.42/f,W*.36/(f*a))*(1.12-.2*u),yy=y0+H*(o.foco||.66);
  p1.set(o.g.position.x+W*.1*(1-u*1.6),Math.max(1.2,yy-H*.3),Math.max(-6,o.g.position.z-d));
  const tb=temblor()*(t<.5?.12:Math.max(0,.55-(t-.5)*.32));cam.position.set(p1.x+rnd(-tb,tb),p1.y+rnd(-tb,tb),p1.z);cam.lookAt(o.g.position.x,yy-H*.06,o.g.position.z)};
 const _fc=window.drFxCam;window.drFxCam=function(dt){_fc&&_fc(dt);
  /* durante la pelea con el jefe máximo la cámara mira un poco más arriba: la barra de vida no le tapa la cara */
  if(alza&&(state!=="play"||!window.drBossOn()))alza=false;ka+=((alza?1:0)-ka)*Math.min(1,dt*2.5);if(ka>.002)cam.rotateX(.14*ka);
  if(!E.on||!o||fase==="tiembla")return;
  if(fase==="cerca"){cerca(suave(Math.min(1,t/TB)));return}
  p0.copy(cam.position);q0.copy(cam.quaternion);const k=suave(Math.min(1,t/TC));t0=t;t=TB;cerca(1);t=t0;cam.position.lerp(p0,k);cam.quaternion.slerp(q0,k)};
 const _rr=window.drReviveReset;window.drReviveReset=function(){E.stop();mb.className="";return _rr&&_rr.apply(this,arguments)};
 E.estado=()=>({on:E.on,fase,t:Math.round(t*100)/100});
})();
