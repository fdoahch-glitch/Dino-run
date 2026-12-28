/* ===== ENTRADA DEL JEFE MÁXIMO (23-dic, pedido del usuario) — dentro del módulo del juego =====
   1) TEMBLOR (1,7 s): se sigue corriendo, la pantalla tiembla cada vez más y sale "¡La tierra tiembla!".
   2) PAUSA CON CÁMARA CERCANA (~3,6 s): la carrera se congela (window.drEnt: el paso del juego recibe dt=0), la cámara va a la cara del
      jefe, este irrumpe en grande, ruge y sale su nombre en grande. Desde 0,8 s se puede saltar con un toque.
   3) REGRESO (0,7 s): la cámara vuelve a Alan, el camino cercano queda despejado y Alan es invencible 1,6 s. Ahí empieza la pelea.
   Lo llaman los jefes: drEntrada.run({g,h,foco,ancho,desde,nombre,sub,color,ruge}, alEmpezar). g = grupo del jefe ya puesto en su lugar de pelea.
     desde: altura desde la que irrumpe (negativo = sale del suelo, positivo = baja del cielo) · foco: parte del alto a la que mira la cámara.
   drEntrada.mini(n,nombre,color): cartel corto de los mini jefes, sin pausa.
   DERROTA (23-dic): drEntrada.derrota({g,h,ancho,foco,nombre,color,libre,mundo}) al vencer al jefe máximo: la carrera se congela, la cámara va al
     jefe, este cae con su propia animación (estado "dead" de cada jefe) y se deshace en piezas de su mundo (un solo dibujo, InstancedMesh);
     a los 4,6 s (o con un toque desde 1 s) pasa a la pantalla de victoria (drVictoria, progreso_ui.js) y al tocar "Seguir corriendo" vuelve la cámara.
   Sonido: window.drRugido(nombre), si existe, reemplaza al rugido provisional. Pruebas: drEntrada.estado(). */
(()=>{const E={on:false};window.drEntrada=E;window.drEnt=false;
 const TA=1.7,TB=3.6,TC=.7,TD=4.6;let fase="",t=0,o=null,fin=null,last=0,raf=0,y0=0,rug=false,dT=0;
 const css=document.createElement("style");css.textContent=
  "body.drEntCine :is(#drPorque,#drFaseBan,#drCLBar,#drGABar,#drABar,#drGBar,#drJFBar){display:none!important}#drEntr{position:fixed;inset:0;z-index:70;display:none;overflow:hidden;font-family:'Trebuchet MS',sans-serif;text-align:center;touch-action:none}#drEntr.on{display:block}#drEntr.libre{pointer-events:none}"+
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
 const corta=()=>{if(fase==="cerca"&&t>.8)t=Math.max(t,TB);else if(fase==="cae"&&t>1)t=Math.max(t,TD)};
 for(const k of["pointerdown","pointerup","touchstart","touchmove","touchend","click"])el.addEventListener(k,e=>{e.stopPropagation();if(k==="pointerdown")corta()},{passive:true});
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 const temblor=()=>dr2Cfg.shake?1:0;
 /* rugido provisional (código) hasta que esté el archivo de sonido real */
 const rugido=()=>{try{if(window.drRugido&&window.drRugido(o.nombre)!==false)return;const s=window.drSfx;if(s){s.golpe(110,34,1.5,.3,"sawtooth");s.aire(260,900,.5,.2,.7);s.aire(900,140,1.5,.22,.7)}}catch(e){}};
 /* despeja la pista entre Alan y el jefe: nada tapa la cámara y al volver no hay un golpe injusto */
 const despeja=z=>{for(const k in pools)for(const q of pools[k]){if(q.on&&q.z>2&&q.z<z){q.on=false;q.m.visible=false}}};
 E.mini=(n,nombre,color)=>{mb.style.setProperty("--c",color||"#7a2a08");mb.innerHTML="<small>MINI JEFE "+n+" DE 3</small><b></b>";mb.querySelector("b").textContent=nombre;mb.className="";void mb.offsetWidth;mb.className="on";shake=Math.max(shake,.3);vib([40,30,60])};
 E.run=(op,cb)=>{E.stop();try{lista(window.drPos|0)}catch(e){}o=op;fin=cb;E.on=true;fase="tiembla";t=0;dT=0;rug=false;y0=o.g.position.y;o.g.visible=false;el.style.setProperty("--c",o.color||"#7a2a08");el.style.setProperty("--n",Math.max(...o.nombre.split(" ").map(x=>x.length)));el.querySelector(".nm b").textContent=o.nombre;el.querySelector("small").textContent=o.sub||"";
  clase("on libre tiembla");last=performance.now();if(!raf)raf=requestAnimationFrame(tick)};
 E.stop=()=>{if(!E.on)return;E.on=false;window.drEnt=false;fin=null;clase("");if(o&&!o.cae)o.g.position.y=y0;fase="";o=null;if(IM)IM.visible=false};
 const cierra=()=>{const f=fin;fin=null;if(!o.cae)o.g.position.y=y0;if(IM)IM.visible=false;E.on=false;window.drEnt=false;fase="";o=null;clase("");inv=Math.max(inv,1.6);alza=!!f;try{f&&f()}catch(e){console.warn("entrada",e)}};
 function tick(now){raf=0;if(!E.on)return;raf=requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state!=="play"){E.stop();return}
  el.style.visibility=paused?"hidden":"";if(paused)return;tt.style.opacity=0;/* sin avisos encima */t+=dt;
  if(fase==="tiembla"){shake=Math.max(shake,.12+.4*t/TA);dT-=dt;if(dT<=0){dT=.42;vib(60);try{window.drSfx&&window.drSfx.golpe(70+t*12,28,.42,.14+.08*t,"sine")}catch(e){}}
   if(t>=TA){fase="cerca";t=0;window.drEnt=true;shake=0;try{window.drVanguardia&&window.drVanguardia.stop()}catch(e){}despeja(o.g.position.z+12);o.g.visible=true;clase("on cine")}}
  else if(fase==="cerca"){const k=Math.min(1,t/.55),e=1-(1-k)*(1-k)*(1-k);o.g.position.y=y0+(o.desde||0)*(1-e);
   if(!rug&&t>=.5){rug=true;try{o.ruge&&o.ruge()}catch(e){}rugido();vib([120,40,120,40,320]);try{window.drSen&&window.drSen.destello()}catch(e){}clase("on cine nombre")}
   if(t>.8&&!el.classList.contains("salta"))el.classList.add("salta");
   if(t>=TB){fase="vuelve";t=0;clase("on")}}
  else if(fase==="cae"){shake=0;piezas(dt);if(!rug&&t>=.55){rug=true;clase("on cine nombre")}
   if(t>1&&!el.classList.contains("salta"))el.classList.add("salta");
   if(t>=TD){fase="victoria";t=0;clase("on libre cine");const sigue=()=>{if(!E.on||fase!=="victoria")return;fase="vuelve";t=0;clase("on")};
    const vic=()=>{if(!E.on||fase!=="victoria")return;if(window.drVictoria)try{window.drVictoria(o,sigue)}catch(e){console.warn("victoria",e);sigue()}else sigue()};
    /* primero bailan Alan y su dinosaurio (baile/baile_inmodule.js); después, el premio */
    if(window.drBaila)window.drBaila.show("jefe",vic);else vic()}}
  else if(fase==="victoria")piezas(dt);
  else if(fase==="vuelve"){if(o.cae)piezas(dt);if(t>=TC)cierra()}}
 /* ---------- derrota: piezas de cada mundo ----------
    modo: "roca" cae y rebota · "sube" brasas que suben en remolino · "hoja" vuela y cae despacio · "agua" chorro que cae y no rebota.
    a/b: segundos entre los que se desprenden · c: colores */
 const NP=150,PZ=[
  {m:"roca",g:()=>new T.DodecahedronGeometry(.48,0),a:.7,b:3,c:[0x3b3230,0x54463f,0x2b2422,0x6a5a50,0xff7a1c,0xffb03a],s:[.5,1.5]},
  {m:"sube",g:()=>new T.OctahedronGeometry(.34,0),a:.9,b:3.6,c:[0xff7a1c,0xffb63a,0xffe08a,0xd8431a,0x7a5a48],s:[.4,1.2],luz:1},
  {m:"hoja",g:()=>new T.CircleGeometry(.55,6).scale(1,.5,1),a:.3,b:3.4,c:[0x5f9a2c,0x86b83a,0xc9b23a,0xd98a2a,0x4a7a24,0xb4551f],s:[.6,1.5],luz:1},
  {m:"agua",g:()=>new T.IcosahedronGeometry(.4,1),a:.3,b:3.5,c:[0x4ab4f0,0x8fdcff,0xe8faff,0x2a86dc],s:[.4,1.3],brillo:1},
  {m:"roca",g:()=>new T.DodecahedronGeometry(.48,0),a:1.5,b:2.2,c:[0x9a9a92,0xb4b2a6,0x84887c,0x74746e,0x9a9a92,0xa8a598,0x7d8a62,0x5ff0de],s:[.5,1.7]}];
 /* las piezas van dentro de un grupo: cada mundo oculta al dibujar los InstancedMesh ajenos que cuelgan directo de la escena */
 const caja=new T.Group;sc.add(caja);
 let IM=null,ip=-1,Q=[];const ob=new T.Object3D,co=new T.Color,az=(a,b)=>a+Math.random()*(b-a);
 /* se prepara durante la entrada del jefe, así no hay tirón al vencerlo */
 function lista(p){const z=PZ[p]||PZ[0];if(ip!==p){if(IM){caja.remove(IM);IM.geometry.dispose();IM.material.dispose();IM.dispose()}ip=p;
   IM=new T.InstancedMesh(z.g(),z.luz?new T.MeshBasicMaterial({side:T.DoubleSide}):z.brillo?new T.MeshPhongMaterial({shininess:90,specular:0xffffff,emissive:0x1c4a66}):new T.MeshLambertMaterial({flatShading:true}),NP);IM.frustumCulled=false;IM.castShadow=false;
   for(let i=0;i<NP;i++)IM.setColorAt(i,co.setHex(z.c[i%z.c.length]));caja.add(IM)}
  ob.scale.setScalar(0);ob.position.set(0,-50,0);ob.updateMatrix();for(let i=0;i<NP;i++)IM.setMatrixAt(i,ob.matrix);IM.instanceMatrix.needsUpdate=true;IM.visible=true}
 function suelta(){const z=PZ[ip],H=o.h,W=o.ancho||H;Q=[];for(let i=0;i<NP;i++){const u=i/NP,d=z.a+(z.b-z.a)*u,al=Math.max(.06,1-u*.85);
   Q.push({d,x:o.px+az(-.36,.36)*W,y:H*al*az(.35,1),z:o.pz-az(0,W*.22),s:az(z.s[0],z.s[1]),v:z.m==="sube"?[az(-1.5,1.5),az(2,6),az(-3,0)]:z.m==="hoja"?[az(-4,4),az(0,3.5),az(-6,-1)]:z.m==="agua"?[az(-5,5),az(3,11),az(-6,0)]:[az(-6,6),az(1,7),az(-8,-1)],r:[az(0,6),az(0,6),az(0,6)],w:[az(-6,6),az(-6,6),az(-4,4)],f:az(0,6),e:z.m==="roca"?az(.55,.95):1,l:z.m==="roca"?az(.7,1.25):1})}}
 function piezas(dt){if(!IM||!Q.length)return;const m=PZ[ip].m;tp+=dt;for(let i=0;i<NP;i++){const q=Q[i],e=tp-q.d;if(e<0)continue;let k=Math.min(1,e*6);
   if(m==="sube"){q.v[0]+=Math.sin(tp*3+q.f)*dt*7;q.v[1]+=dt*1.5;k*=Math.max(0,1-e/3)}
   else if(m==="hoja"){q.v[0]+=Math.sin(tp*2.4+q.f)*dt*10;q.v[1]=Math.max(-2.2,q.v[1]-dt*4)}
   else q.v[1]-=dt*20;
   q.x+=q.v[0]*dt;q.y+=q.v[1]*dt;q.z+=q.v[2]*dt;const p=.18*q.s;
   if(q.y<p&&q.v[1]<0){q.y=p;if(m==="agua")k*=0,q.s=0;else{q.v[1]*=m==="roca"?-.32:0;if(Math.abs(q.v[1])<1)q.v[1]=0;q.v[0]*=.6;q.v[2]*=.6;for(let j=0;j<3;j++)q.w[j]*=.5}}
   for(let j=0;j<3;j++)q.r[j]+=q.w[j]*dt;ob.position.set(q.x,q.y,q.z);ob.rotation.set(q.r[0],q.r[1],q.r[2]);const g=Math.max(0,q.s*k);ob.scale.set(g,g*q.e,g*q.l);ob.updateMatrix();IM.setMatrixAt(i,ob.matrix)}
  IM.instanceMatrix.needsUpdate=true}
 let tp=0;
 E.derrota=op=>{E.stop();o=op;o.cae=true;o.px=op.g.position.x;o.pz=op.g.position.z;fin=null;E.on=true;fase="cae";t=0;tp=0;rug=false;y0=0;window.drEnt=true;shake=0;inv=Math.max(inv,3);
  try{window.drVanguardia&&window.drVanguardia.stop()}catch(e){}despeja(o.pz+12);try{lista(op.mundo);suelta()}catch(e){console.warn("piezas",e)}window.drBaila&&window.drBaila.prepara();
  el.style.setProperty("--c",o.color||"#7a2a08");el.style.setProperty("--n",10);el.querySelector(".nm b").textContent="¡Derrotado!";el.querySelector("small").textContent=o.nombre;
  {const b=document.getElementById("drFaseBan");if(b)b.classList.remove("on")}/* si no, el cartel de fase vuelve a salir tras la victoria */
  clase("on cine");last=performance.now();if(!raf)raf=requestAnimationFrame(tick)};
 /* cámara: después de que el juego la coloca detrás de Alan */
 let t0=0,alza=false,ka=0;const p1=new T.Vector3,q0=new T.Quaternion,p0=new T.Vector3,suave=x=>x*x*(3-2*x);
 const p2=new T.Vector3,q1=new T.Quaternion;
 const caida=u=>{const a=cam.aspect||.5,H=o.h,W=o.ancho||H,f=Math.tan(cam.fov*Math.PI/360),d=Math.max(H*.42/f,W*.36/(f*a))*(1.05+.4*u),yy=H*((o.foco||.66)-.3*u),tb=temblor()*(fase==="cae"?.32*Math.max(0,1-t/3.4):0);
  cam.position.set(o.px+W*.12*(1-u*2)+rnd(-tb,tb),Math.max(1.6,yy-H*.12)+rnd(-tb,tb),Math.max(-7,o.pz-d));cam.lookAt(o.px,yy-H*.05,o.pz)};
 const cerca=u=>{const a=cam.aspect||.5,H=o.h,W=o.ancho||H,f=Math.tan(cam.fov*Math.PI/360),d=Math.max(H*.42/f,W*.36/(f*a))*(1.12-.2*u),yy=y0+H*(o.foco||.66);
  p1.set(o.g.position.x+W*.1*(1-u*1.6),Math.max(1.2,yy-H*.3),Math.max(-6,o.g.position.z-d));
  const tb=temblor()*(t<.5?.12:Math.max(0,.55-(t-.5)*.32));cam.position.set(p1.x+rnd(-tb,tb),p1.y+rnd(-tb,tb),p1.z);cam.lookAt(o.g.position.x,yy-H*.06,o.g.position.z)};
 const _fc=window.drFxCam;window.drFxCam=function(dt){if(E.on&&o&&o.cae)shake=0;_fc&&_fc(dt);
  /* durante la pelea con el jefe máximo la cámara mira un poco más arriba: la barra de vida no le tapa la cara */
  if(alza&&(state!=="play"||!window.drBossOn()))alza=false;ka+=((alza?1:0)-ka)*Math.min(1,dt*2.5);if(ka>.002)cam.rotateX(.14*ka);
  if(!E.on||!o||fase==="tiembla")return;
  if(fase==="cerca"){cerca(suave(Math.min(1,t/TB)));return}
  /* derrota: se acerca en 0,55 s y luego baja y se aleja un poco mientras el jefe se deshace */
  if(o.cae){p0.copy(cam.position);q0.copy(cam.quaternion);const u=fase==="cae"?suave(Math.min(1,t/TD)):1,k=fase==="cae"?suave(Math.min(1,t/.55)):fase==="vuelve"?1-suave(Math.min(1,t/TC)):1;caida(u);p2.copy(cam.position);cam.position.lerpVectors(p0,p2,k);q1.copy(cam.quaternion);cam.quaternion.slerpQuaternions(q0,q1,k);return}
  p0.copy(cam.position);q0.copy(cam.quaternion);const k=suave(Math.min(1,t/TC));t0=t;t=TB;cerca(1);t=t0;cam.position.lerp(p0,k);cam.quaternion.slerp(q0,k)};
 const _rr=window.drReviveReset;window.drReviveReset=function(){E.stop();mb.className="";return _rr&&_rr.apply(this,arguments)};
 E.estado=()=>({on:E.on,fase,t:Math.round(t*100)/100});
})();
