/* ---------- MEDIDOR GLOBAL (lo usa el botón 📊) ----------
   Se instala antes que el juego. Solo mide; no cambia nada del juego.
   Por cada cuadro registra qué código corrió y cuánto tardó: bucles de animación, temporizadores,
   subidas de texturas y búferes a la GPU, compilación de shaders, dibujo de canvas, lectura de modelos,
   guardado en memoria del teléfono, imágenes y sonidos cargados, cambios en pantalla (DOM),
   objetos que aparecen en la pista y los "cuadros largos" que reporta Chrome (con archivo y función). */
window.drRunning=function(){try{const g=window.drGameState&&window.drGameState();return!!g&&g.state==="play"&&!g.paused&&!g.inMenu}catch(e){return false}};
(function(){
const now=()=>performance.now();
const M={on:false,umbral:100,cur:null,lastTs:0,frz:[],loaf:[],ev:[],tot:{},progs:0,progNames:[],frameN:0};window.drMed=M;
function nuevo(){return{items:{},gl:{tex:0,texN:0,texPx:0,mip:0,buf:0,bufN:0,bufKB:0,sh:0,shN:0,sync:0},render:0,dom:0,t0:now()}}
M.cur=nuevo();
function add(k,d){const c=M.cur;c.items[k]=(c.items[k]||0)+d;if(M.on)M.tot[k]=(M.tot[k]||0)+d}
M.add=add;
function ev(txt){if(!M.on)return;const t=now();M.ev.push([t,txt]);if(M.ev.length>400)M.ev.splice(0,100)}
M.evento=ev;
const nm=new WeakMap;
function nombre(f,pre){if(!f)return pre+"?";let n=nm.get(f);if(n)return n;n=f.name;if(!n){try{n=String(f).slice(0,70).replace(/\s+/g," ")}catch(e){n="anónima"}}n=pre+n;nm.set(f,n);return n}
/* ---- bucles de animación ---- */
const rAF0=window.requestAnimationFrame.bind(window);
/* tope fijo de 60 FPS: en pantallas de más Hz se saltan cuadros de forma pareja (la app Android además pide 60 Hz). Con «Desbloquear FPS» window.drFpsCap es Infinity: el tope queda en 0 ms y no se salta ninguno */
let CAP=1000/60,capT=-1,capTs=-1,capOk=true;
let capLast=-1;/* pantalla igual o más lenta que el tope (intervalo ≥75 % del tope): nunca se salta un cuadro */
function capDecide(ts){CAP=1000/(window.drFpsCap||60);if(ts===capTs)return capOk;capTs=ts;const dt=capLast<0?99:ts-capLast;capLast=ts;if(dt>=CAP*.75||capT<0||ts-capT>CAP*2){capT=ts;capOk=true;return true}if(ts>=capT+CAP-Math.min(4,CAP*.25)){capT+=CAP;capOk=true}else capOk=false;return capOk}
/* medidor en pantalla: Hz reales de la pantalla (sin tope), cuadros que pasan el tope, bloqueos del hilo principal */
const HZ={raw:0,app:0,lt:0,n:0,t:0,f0:0,l0:0,hist:[]};window.drHz=HZ;
(function tick(ts){HZ.n++;if(!HZ.t)HZ.t=ts;if(ts-HZ.t>=1000){HZ.raw=Math.round(HZ.n*1000/(ts-HZ.t));HZ.app=Math.round((M.frameN-HZ.f0)*1000/(ts-HZ.t));HZ.f0=M.frameN;HZ.n=0;HZ.t=ts;HZ.hist.push([HZ.raw,HZ.app,HZ.lt-HZ.l0]);HZ.l0=HZ.lt;if(HZ.hist.length>600)HZ.hist.shift()}rAF0(tick)})(0);
try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.duration>=80)HZ.lt++}).observe({type:"longtask",buffered:true})}catch(e){}
window.drWxTag=()=>" · pantalla "+HZ.raw+" Hz · juego "+HZ.app+" · bloqueos "+HZ.lt;
const cAF0=window.cancelAnimationFrame.bind(window),IDS=new Map;let idN=0;
window.cancelAnimationFrame=function(id){const n=IDS.get(id);if(n!==undefined){IDS.delete(id);cAF0(n)}else cAF0(id)};
window.requestAnimationFrame=function(cb){const id=++idN;const run=function(ts){if(!capDecide(ts)){IDS.set(id,rAF0(run));return}IDS.delete(id);return inner(cb,ts)};IDS.set(id,rAF0(run));return id};
function inner(cb,ts){{
 if(ts!==M.lastTs){const w=now();if(M.on&&M.lastW&&w-M.lastW>M.umbral)cerrar(w-M.lastW,M.lastW,w);M.cur=nuevo();M.lastTs=ts;M.lastW=w;M.frameN++;
  try{const R=window.drR;if(R&&R.info&&R.info.programs){const n=R.info.programs.length;if(n>M.progs&&M.progs){const nu=R.info.programs.slice(M.progs).map(p=>p.name||p.cacheKey&&String(p.cacheKey).slice(0,40)||"?");ev("shader nuevo: "+nu.join(", "));M.cur.progNew=nu}M.progs=n}}catch(e){}}
 if(!M.on)return cb(ts);const t=now();try{return cb(ts)}finally{const d=now()-t;if(d>1)add(nombre(cb,"animación: "),d)}}}
/* ---- temporizadores ---- */
for(const k of["setTimeout","setInterval"]){const o=window[k].bind(window);window[k]=function(f,ms,...a){if(typeof f!=="function")return o(f,ms,...a);return o(function(){if(!M.on)return f.apply(this,arguments);const t=now();try{return f.apply(this,arguments)}finally{const d=now()-t;if(d>1)add(nombre(f,(k==="setInterval"?"intervalo ":"temporizador ")+(ms|0)+"ms: "),d)}},ms,...a)}}
/* ---- WebGL: texturas, búferes, shaders ---- */
function envolverGL(gl,etq){if(!gl||gl.__drMed)return gl;gl.__drMed=1;
 const w=(fn,cb)=>{const o=gl[fn];if(typeof o!=="function")return;gl[fn]=function(){if(!M.on)return o.apply(this,arguments);const t=now();try{return o.apply(this,arguments)}finally{cb(now()-t,arguments)}}};
 const px=a=>{for(const x of a){if(x&&typeof x==="object"&&x.width){return x.width*(x.height||1)}}const n=a.length;return n>=9&&typeof a[3]==="number"&&typeof a[4]==="number"?a[3]*a[4]:0};
 for(const f of["texImage2D","texSubImage2D","texImage3D","texSubImage3D","compressedTexImage2D","compressedTexSubImage2D","texStorage2D"])w(f,(d,a)=>{const g=M.cur.gl;g.tex+=d;g.texN++;g.texPx+=px(a);if(d>20)ev("textura subida a GPU "+Math.round(d)+" ms ("+f+")")});
 w("generateMipmap",d=>{M.cur.gl.mip+=d;M.cur.gl.tex+=d});
 for(const f of["bufferData","bufferSubData"])w(f,(d,a)=>{const g=M.cur.gl;g.buf+=d;g.bufN++;const x=a[1];g.bufKB+=x&&x.byteLength?x.byteLength/1024:(typeof x==="number"?x/1024:0)});
 for(const f of["compileShader","linkProgram"])w(f,d=>{const g=M.cur.gl;g.sh+=d;g.shN+=f==="linkProgram"?1:0});
 for(const f of["getProgramParameter","getShaderParameter","getProgramInfoLog","getShaderInfoLog"])w(f,d=>{M.cur.gl.sh+=d;if(d>20)ev("espera de shader "+Math.round(d)+" ms")});
 for(const f of["readPixels","finish","getError","clientWaitSync"])w(f,d=>{M.cur.gl.sync+=d});
 return gl}
const gc0=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(t,o){const c=gc0.call(this,t,o);if(c&&/webgl/.test(t))envolverGL(c,t);return c};
/* ---- canvas 2D: dibujar imágenes (decodificación), leer/escribir píxeles ---- */
const C2=CanvasRenderingContext2D.prototype;
for(const f of["drawImage","getImageData","putImageData"]){const o=C2[f];C2[f]=function(){if(!M.on)return o.apply(this,arguments);const t=now();try{return o.apply(this,arguments)}finally{const d=now()-t;if(d>.5){add("canvas: "+f,d);if(d>20){const c=this.canvas;ev(f+" "+Math.round(d)+" ms en canvas "+(c?c.width+"x"+c.height:"")+(c&&c.id?" #"+c.id:""))}}}}}
for(const f of["toDataURL","toBlob"]){const o=HTMLCanvasElement.prototype[f];HTMLCanvasElement.prototype[f]=function(){if(!M.on)return o.apply(this,arguments);const t=now();try{return o.apply(this,arguments)}finally{const d=now()-t;add("canvas: "+f,d);ev(f+" "+Math.round(d)+" ms ("+this.width+"x"+this.height+")")}}}
/* ---- guardado (localStorage) ---- */
const si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(!M.on)return si.call(this,k,v);const t=now();try{return si.call(this,k,v)}finally{const d=now()-t;add("guardar: "+k,d);ev("guardar "+k+" ("+Math.round(String(v).length/1024)+" KB, "+d.toFixed(1)+" ms)")}};
/* ---- imágenes y sonidos ---- */
try{const D=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");Object.defineProperty(HTMLImageElement.prototype,"src",{configurable:true,enumerable:D.enumerable,get(){return D.get.call(this)},set(v){if(M.on){const s=String(v);ev("imagen cargada "+(s.startsWith("data:")?"(embebida "+Math.round(s.length/1024)+" KB)":s.slice(-50)))}D.set.call(this,v)}})}catch(e){}
try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){const o=AC.prototype.decodeAudioData;AC.prototype.decodeAudioData=function(b){ev("sonido decodificado ("+Math.round((b&&b.byteLength||0)/1024)+" KB)");return o.apply(this,arguments)}}
 const pl=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){const t=now();try{return pl.apply(this,arguments)}finally{const d=now()-t;if(M.on){add("sonido: play()",d);if(d>5)ev("play() de audio "+Math.round(d)+" ms")}}}}catch(e){}
/* ---- red / archivos ---- */
try{const f0=window.fetch;window.fetch=function(u){if(M.on)ev("descarga "+String(u&&u.url||u).slice(-60));return f0.apply(this,arguments)}}catch(e){}
/* ---- cuadros largos de Chrome (con archivo y función responsables) ---- */
try{new PerformanceObserver(l=>{if(!M.on)return;for(const e of l.getEntries()){if(e.duration<M.umbral)continue;M.loaf.push({ini:e.startTime,dur:Math.round(e.duration),bloq:Math.round(e.blockingDuration||0),render:e.renderStart?Math.round(e.startTime+e.duration-e.renderStart):0,estilo:e.styleAndLayoutStart?Math.round(e.startTime+e.duration-e.styleAndLayoutStart):0,
 scripts:(e.scripts||[]).filter(s=>s.duration>5).map(s=>({ms:Math.round(s.duration),tipo:s.invokerType,quien:String(s.invoker||"").slice(0,80),archivo:String(s.sourceURL||"").split("/").pop(),funcion:s.sourceFunctionName||"",pos:s.sourceCharPosition,layout:Math.round(s.forcedStyleAndLayoutDuration||0),pausa:Math.round(s.pauseDuration||0)}))});if(M.loaf.length>300)M.loaf.shift()}}).observe({type:"long-animation-frame",buffered:false});M.loafOK=true}catch(e){M.loafOK=false;try{new PerformanceObserver(l=>{if(!M.on)return;for(const e of l.getEntries())if(e.duration>=M.umbral)M.loaf.push({ini:e.startTime,dur:Math.round(e.duration),scripts:[]})}).observe({type:"longtask"})}catch(_){}}
/* ---- cambios en pantalla (DOM) ---- */
function domObs(){if(!document.body){setTimeout(domObs,200);return}new MutationObserver(ms=>{if(!M.on)return;M.cur.dom+=ms.length;for(const m of ms){if(m.target&&m.target.id==="drTT"&&m.type==="childList"){const tx=(m.target.textContent||"").trim();if(tx)ev("aviso: "+tx.slice(0,60))}}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]})}
domObs();
/* ---- render de Three.js y lectura de modelos (cuando el juego los expone) ---- */
const iv=setInterval(()=>{const R=window.drR;if(R&&!R.__drMed){R.__drMed=1;const r0=R.render;R.render=function(){if(!M.on)return r0.apply(this,arguments);const t=now();try{return r0.apply(this,arguments)}finally{M.cur.render+=now()-t}};try{M.progs=R.info.programs.length}catch(e){}}
 const GL=window.GLTFLoaderLocal;if(GL&&GL.prototype&&!GL.prototype.__drMed){GL.prototype.__drMed=1;const p0=GL.prototype.parse;GL.prototype.parse=function(){if(!M.on)return p0.apply(this,arguments);const t=now();try{return p0.apply(this,arguments)}finally{const d=now()-t;add("modelo 3D (GLTF parse)",d);ev("modelo 3D leído "+Math.round(d)+" ms")}}}
 if(R&&R.__drMed&&GL&&GL.prototype.__drMed)clearInterval(iv)},300);
/* ---- cierre de un cuadro largo ---- */
function cerrar(ms,ini,fin){const c=M.cur,g=c.gl;const items=Object.entries(c.items).sort((a,b)=>b[1]-a[1]);const js=items.filter(x=>/^(animación|intervalo|temporizador)/.test(x[0])).reduce((s,x)=>s+x[1],0);
 const r={t:+((fin-M.t0)/1000).toFixed(1),ms:Math.round(ms),ini,fin,js:Math.round(js),render:Math.round(c.render),
  gpu:{texturas_ms:Math.round(g.tex),texturas_n:g.texN,texturas_mpx:+(g.texPx/1e6).toFixed(2),mipmaps_ms:Math.round(g.mip),buffers_ms:Math.round(g.buf),buffers_n:g.bufN,buffers_KB:Math.round(g.bufKB),shaders_ms:Math.round(g.sh),shaders_n:g.shN,espera_gpu_ms:Math.round(g.sync)},
  shadersNuevos:c.progNew||[],dom:c.dom,codigo:items.slice(0,8).map(x=>[x[0],Math.round(x[1])]),
  antes:M.ev.filter(e=>e[0]>=ini-1500&&e[0]<=fin).map(e=>"-"+Math.max(0,Math.round(fin-e[0]))+" ms: "+e[1]).slice(-15)};
 if(typeof M.extra==="function")try{Object.assign(r,M.extra())}catch(e){}
 r.culpable=culpable(r);M.frz.push(r);if(M.frz.length>200)M.frz.shift()}
function culpable(r){const g=r.gpu,c=[["compilar shaders",g.shaders_ms],["subir texturas a la GPU",g.texturas_ms],["subir geometría a la GPU",g.buffers_ms],["esperar a la GPU",g.espera_gpu_ms]];
 for(const [k,v] of r.codigo){if(/^canvas|^guardar|^modelo|^sonido/.test(k))c.push([k,v])}
 const glTot=g.shaders_ms+g.texturas_ms+g.buffers_ms+g.espera_gpu_ms;c.push(["dibujar la escena (render)",Math.max(0,r.render-glTot)]);
 for(const [k,v] of r.codigo.slice(0,4)){if(/^animación/.test(k))c.push([k+" (lógica del juego)",Math.max(0,v-r.render-glTot)]);else if(/^(intervalo|temporizador)/.test(k))c.push([k,v])}
 c.push(["fuera de los bucles del juego (toques/eventos, limpieza de memoria GC, navegador o sistema: ver \"chrome\")",Math.max(0,r.ms-r.js-16)]);
 c.sort((a,b)=>b[1]-a[1]);return c.filter(x=>x[1]>=5).slice(0,3).map(x=>x[0]+" ~"+Math.round(x[1])+" ms")}
M.empezar=function(){M.on=true;M.t0=now();M.frz=[];M.loaf=[];M.ev=[];M.tot={};M.cur=nuevo();M.lastTs=0;M.lastW=0};
M.parar=function(){M.on=false};
M.resumen=function(){for(const f of M.frz){if(f._r)continue;f._r=1;f.chrome=M.loaf.filter(l=>l.ini<f.fin&&l.ini+l.dur>f.ini-5);
 const ld=f.chrome.reduce((s,l)=>s+l.dur,0),ls=f.chrome.reduce((s,l)=>s+l.scripts.reduce((a,x)=>a+x.ms,0),0),est=f.chrome.reduce((s,l)=>s+(l.estilo||0),0);
 const i=f.culpable.findIndex(x=>/^fuera de los bucles/.test(x));if(i<0||!M.loafOK)continue;const v=+(f.culpable[i].match(/~(\d+) ms/)||[0,0])[1];
 let lab;if(ld<f.ms*.5)lab="GPU o pantalla: el código estaba libre pero el cuadro no salía (GPU trabajando: shaders/texturas en el proceso gráfico)";
 else if(ls>ld*.5)lab="eventos/toques u otro código fuera de los bucles (ver líneas Chrome)";
 else if(est>ld*.4)lab="Chrome recalculando estilos y diseño de la página (DOM/CSS)";
 else lab="Chrome ocupado sin código del juego (limpieza de memoria GC o dibujo de la página)";
 f.culpable[i]=lab+" ~"+v+" ms"}return M}
})();
