/* ===== PANTALLAS DE PROGRESIÓN (22-dic): marcador de poderes, avisos, metas al terminar,
   celebraciones de desbloqueo y "El viaje de Alan" (Modo Historia). Los datos salen de progreso_inmodule.js y poderes_inmodule.js. */
(function(){
const $=i=>document.getElementById(i),K=()=>window.drKit,fmt=n=>Math.floor(+n||0).toLocaleString("es-CL");
const mk=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const TH={4:0,3:1,2:2,1:3,5:4};/* índice del dino → miniatura th0..th4 */
const st=mk("style");st.textContent=`
/* marcador de poderes */
#pw{display:none!important}body.drL2On #pw:not(:empty){display:block!important}
#drPod{position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + var(--hudH,29vw) + 8px);z-index:17;display:flex;flex-direction:column;gap:5px;pointer-events:none;opacity:0;transition:opacity .2s}#drPod.on{opacity:1}body.drJefe #drMeta{opacity:0!important}
/* 25-dic (pedido del dueño): mientras hay jefes, arriba queda despejado. Los poderes bajan a una fila chica junto al borde de abajo y el botón de cámara queda en su icono */
body.drJefe #drPod{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 50px);right:8px;margin-top:0!important;flex-direction:row;flex-wrap:wrap-reverse}
body.drJefe #drPod .pd{height:28px;gap:4px;padding-right:8px}body.drJefe #drPod .pd img{width:32px;height:32px}body.drJefe #drPod .pd i{width:26px;height:7px}body.drJefe #drPod .pd span{font-size:13px}body.drJefe #drPod .pd .ie{width:26px;font-size:16px;line-height:28px}
body.drJefe #drPorque{top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 88px);margin-top:0!important}
body.drJefe #cb2{margin-top:38px;font-size:0!important;opacity:.6;min-width:0!important;padding:6px 8px!important}body.drJefe #cb2::before{content:"🎥";font-size:15px}
body.drJefe #drPops{top:58%}
/* los avisos cortos también bajan: antes caían justo sobre la cara del jefe */
body.drJefe.drJefe #drTT{top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 92px);margin-top:0!important}body.drJefe.drPqOn #drTT{bottom:calc(env(safe-area-inset-bottom,0px) + 140px)}
/* cámara cercana del jefe (entrada y derrota): solo el jefe */
body.drEntCine :is(#drPod,#drMeta,#drMJ,#cb2,#drPops){visibility:hidden!important}
#drPod .pd{display:flex;align-items:center;gap:6px;height:34px;padding-right:9px;border-radius:17px;background:linear-gradient(#5c2f10ee,#36190aee);box-shadow:0 0 0 2px #d9a441,0 3px 6px #0007;animation:pdIn .25s cubic-bezier(.2,1.6,.4,1)}
#drPod .pd img{width:38px;height:38px;margin:-2px 0 -2px -3px;flex:none}
#drPod .pd i{display:block;width:52px;height:9px;border-radius:5px;background:#1c0c04;overflow:hidden;box-shadow:inset 0 0 0 1px #0008}
#drPod .pd i b{display:block;height:100%;width:100%;border-radius:5px;background:linear-gradient(#fff08a,#f2a11c);transform-origin:0 50%}
#drPod .pd.fin i b{background:linear-gradient(#ff9a7a,#e0301a)}#drPod .pd.fin img{animation:pdF .4s infinite alternate}
#drPod .pd span{font:800 14px/1 DRBaloo,'Trebuchet MS',sans-serif;color:#fff4cf;text-shadow:0 1px 2px #000}
#drPod .pd.casi{box-shadow:0 0 0 2px #ff6a7a,0 0 12px #ff5a6acc;animation:pdF .45s infinite alternate}#drPod .pd .ie{width:32px;text-align:center;font-size:20px;line-height:34px}
@keyframes pdIn{from{transform:translateX(-30px) scale(.6);opacity:0}}@keyframes pdF{to{transform:scale(1.14)}}
#drPops{position:fixed;left:0;right:0;top:38%;z-index:17;pointer-events:none;height:0}
#drPops b{position:absolute;left:0;right:0;text-align:center;font:400 clamp(19px,6.2vw,30px)/1.1 DRLilita,'Trebuchet MS',sans-serif;-webkit-text-stroke:5px #2a1204;paint-order:stroke fill;animation:pops 1s ease-out forwards}
@keyframes pops{0%{transform:translateY(16px) scale(.5);opacity:0}18%{transform:translateY(0) scale(1.14);opacity:1}30%{transform:scale(1)}75%{opacity:1}100%{transform:translateY(-46px);opacity:0}}
/* 22-dic: la meta es una cinta baja de dos líneas justo bajo el marcador (antes ocupaba media pantalla y tapaba la pista) y los avisos del juego bajan para no encimarse */
#drMeta{position:fixed;left:10px;width:max-content;max-width:min(calc(100vw - 102px),420px);top:calc(env(safe-area-inset-top,0px) + var(--hudH,29vw) + 8px);z-index:18;transform:translateY(-20px) scale(.9);opacity:0;transition:.35s cubic-bezier(.2,1.4,.4,1);pointer-events:none;display:flex;align-items:center;gap:8px;box-sizing:border-box;padding:5px 14px 5px 9px;border-radius:14px;background:linear-gradient(#8a4a1eee,#54230dee);box-shadow:0 0 0 2px #f1c15a,0 4px 10px #0007;color:#ffe9a8;text-align:left}
body.drMetaOn #drPod{margin-top:58px}body.drMetaOn #drTT{top:calc(env(safe-area-inset-top,0px) + var(--hudH,29vw) + 68px)!important}
#drMeta.on{opacity:1;transform:none}#drMeta em{font-style:normal;font-size:22px;line-height:1}#drMeta b{display:block;font:400 16px/1.15 DRLilita,'Trebuchet MS',sans-serif;color:#fff}#drMeta small{display:block;font:700 12px/1.2 DRBaloo,'Trebuchet MS',sans-serif}
.rsD{width:100%;box-sizing:border-box;flex:none;padding:calc(var(--u)*2.6) calc(var(--u)*4);border-radius:calc(var(--u)*4);background:#2a1608d9;box-shadow:0 0 0 2px #d9a441;color:#ffe9a8;text-align:center;font:700 calc(var(--u)*4)/1.3 DRBaloo,'Trebuchet MS',sans-serif}.rsD:empty{display:none}
/* resultados */
.rsB{width:100%;display:flex;flex-direction:column;gap:calc(var(--u)*1.6)}
.rsB .g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--u)*1.4)}
.rsT{--th:calc(var(--u)*13)!important;padding:0 calc(var(--u)*1)!important;gap:calc(var(--u)*1)!important;min-width:0;justify-content:center}
.rsT img{height:calc(var(--u)*8)!important;width:auto!important;max-width:calc(var(--u)*8.5)!important;flex:none;object-fit:contain}
.rsT .l{font-size:calc(var(--u)*3)!important;line-height:1.05!important;letter-spacing:-.02em;white-space:nowrap}
.rsT .v{font-size:calc(var(--u)*5)!important;line-height:1!important;white-space:nowrap}
.rsM{display:grid;grid-template-columns:calc(var(--u)*9) 1fr auto;align-items:center;column-gap:calc(var(--u)*1.4);padding:calc(var(--u)*1.2) calc(var(--u)*2.4) calc(var(--u)*1.4) calc(var(--u)*1.4);border-radius:calc(var(--u)*3);background:#4a2306e6;box-shadow:inset 0 0 0 calc(var(--u)*.5) #c98a3a;color:#fff3cf;text-align:left}
.rsM .rsF{grid-column:2/4;font:700 calc(var(--u)*3.1)/1.2 DRBaloo,sans-serif;color:#ffd98a}.rsM em{grid-row:1/4;font-style:normal;font-size:calc(var(--u)*6.4);line-height:1;text-align:center}
.rsM b{font:800 calc(var(--u)*3.9)/1.1 DRBaloo,sans-serif;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rsM span{font:800 calc(var(--u)*3.5)/1.1 DRBaloo,sans-serif;color:#ffe07a;white-space:nowrap}
.rsM i{grid-column:2/4;display:block;height:calc(var(--u)*2.8);border-radius:9px;background:#1c0c04;overflow:hidden;margin-top:calc(var(--u)*.6)}
.rsM i u{display:block;height:100%;border-radius:9px;background:linear-gradient(#c6f25a,#4f9a14);animation:rsG .9s ease-out}
@keyframes rsG{from{width:0}}
.rsN{font:800 calc(var(--u)*4)/1.15 DRBaloo,sans-serif;color:#2f6a10;text-align:center}
/* textos que se salían de su marco */
body[data-ui] .pfSt .kTile .v[data-n="5"]{font-size:calc(var(--u)*4.7)!important}body[data-ui] .pfSt .kTile .v[data-n="6"]{font-size:calc(var(--u)*4)!important}
body[data-ui] .pfCol .kFoot .kB{font-size:calc(var(--u)*4.7)!important;padding-left:calc(var(--u)*1.6)!important;padding-right:calc(var(--u)*4)!important;gap:calc(var(--u)*1)!important}body[data-ui] .pfCol .kFoot .kB img{height:calc(var(--bh)*.76)!important}
.kDn .bdSt{top:63%!important;font-size:calc(var(--u)*3.6)!important}
/* tarjetas de mundos */
.kWd2 .wD{font-size:calc(var(--u)*3.1)!important;line-height:1.12!important;white-space:normal!important;padding-right:calc(var(--u)*5)}.kWd2.cerr .wIc img{filter:grayscale(.85) brightness(.6)}
/* celebración */
#drCel{position:fixed;inset:0;z-index:2147483646;display:none;overflow:hidden;--u:min(1vw,.52dvh);background:radial-gradient(circle at 50% 42%,#3f8a2a,#12300c 75%);place-items:center}
#drCel.on{display:grid}#drCel .ry{position:absolute;left:50%;top:42%;width:240vmax;height:240vmax;margin:-120vmax;background:repeating-conic-gradient(#ffe27a2e 0 9deg,#0000 9deg 20deg);animation:cRy 36s linear infinite}
@keyframes cRy{to{transform:rotate(1turn)}}
#drCel .cx{position:relative;width:calc(var(--u)*92);display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*3);animation:cIn .55s cubic-bezier(.2,1.5,.35,1)}@keyframes cIn{from{transform:scale(.3);opacity:0}}
#drCel .im{width:calc(var(--u)*62);height:calc(var(--u)*62);border-radius:50%;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle,#fff6c8,#f0b92f 60%,#a8620c);box-shadow:0 0 0 calc(var(--u)*2) #6b3410,0 0 0 calc(var(--u)*3) #f1c15a,0 0 calc(var(--u)*16) #ffe27a;font-size:calc(var(--u)*34)}
#drCel .im img{width:100%;height:100%;object-fit:cover}
#drCel h2{margin:0;font:400 calc(var(--u)*10)/1 DRLilita,sans-serif;color:#ffe14a;-webkit-text-stroke:calc(var(--u)*1.6) #5a2a06;paint-order:stroke fill;text-align:center}
#drCel h3{margin:0;font:400 calc(var(--u)*8)/1.05 DRLilita,sans-serif;color:#fff;-webkit-text-stroke:calc(var(--u)*1.4) #1f3a08;paint-order:stroke fill;text-align:center}
#drCel p{margin:0;font:700 calc(var(--u)*4.6)/1.3 DRBaloo,sans-serif;color:#fffbe6;text-align:center;text-shadow:0 1px 3px #000}
#drCel .kB{width:78%;--bh:calc(var(--u)*17);font-size:calc(var(--u)*6.6)}
/* viaje de Alan */
#drVia{position:fixed;inset:0;z-index:2147483600;display:none}#drVia.on{display:block}
#drVia .vL{width:100%;flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column;gap:calc(var(--u)*3);padding:calc(var(--u)*1.5) calc(var(--u)*1.5) calc(var(--u)*6);box-sizing:border-box;scrollbar-width:none}
#drVia .vC{flex:none;border-radius:calc(var(--u)*4);background:var(--k-inner) center/cover,#e6cf9f;box-shadow:0 0 0 calc(var(--u)*1.1) #6b3410,0 0 0 calc(var(--u)*1.7) #d9a441,0 calc(var(--u)*2) calc(var(--u)*3) #0008;padding:calc(var(--u)*3);display:grid;grid-template-columns:calc(var(--u)*25) 1fr;gap:calc(var(--u)*2.4);color:#4a2306}
#drVia .vC.no{background:linear-gradient(#5b4632,#38291b);color:#f3dfb4}#drVia .vC.no h4{color:#ffe7a6}#drVia .vC.no h4 small{color:#d9b878}
#drVia .vQ{width:100%;aspect-ratio:1;border-radius:calc(var(--u)*3);box-shadow:0 0 0 calc(var(--u)*.7) #2a1c10;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,#7d6448,#2c1f13);font:400 calc(var(--u)*17)/1 DRLilita,sans-serif;color:#ffd84b;-webkit-text-stroke:calc(var(--u)*1.2) #2a1204;paint-order:stroke fill}
#drVia .vI{position:relative;align-self:start}#drVia .vI>img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:calc(var(--u)*3);box-shadow:0 0 0 calc(var(--u)*.7) #6b3410}
#drVia .vI .dn{position:absolute;right:calc(var(--u)*-1.4);bottom:calc(var(--u)*-1.4);width:calc(var(--u)*9);height:calc(var(--u)*9);border-radius:50%;display:grid;place-items:center;font-size:calc(var(--u)*5);background:#fff3d0;box-shadow:0 0 0 calc(var(--u)*.6) #6b3410}
#drVia h4{margin:0;font:400 calc(var(--u)*5.6)/1.05 DRLilita,sans-serif;color:#7a3208}#drVia h4 small{display:block;font:800 calc(var(--u)*3.3)/1.2 DRBaloo,sans-serif;color:#8a5a20;text-transform:uppercase}
#drVia ul{list-style:none;margin:calc(var(--u)*1.2) 0 0;padding:0;display:flex;flex-direction:column;gap:calc(var(--u)*.9)}
#drVia li{font:700 calc(var(--u)*3.9)/1.2 DRBaloo,sans-serif;display:grid;grid-template-columns:calc(var(--u)*5.4) 1fr;align-items:start}#drVia li.ok{color:#2f6a10}
/* mundo al 100 % */
#drVia .vP{grid-column:1/3;border-radius:calc(var(--u)*3);background:#fff6dccc;box-shadow:inset 0 0 0 calc(var(--u)*.5) #c98a3a;padding:calc(var(--u)*2.2) calc(var(--u)*2.6)}
#drVia .vP>b{display:flex;justify-content:space-between;align-items:baseline;font:400 calc(var(--u)*5)/1.1 DRLilita,sans-serif;color:#7a3208}#drVia .vP>b q{quotes:none;font-size:calc(var(--u)*7);color:#c4560c}#drVia .vP.ok>b q{color:#3f8a14}
#drVia .vP i{display:block;height:calc(var(--u)*3);border-radius:99px;background:#5a2f1233;overflow:hidden}#drVia .vP i u{display:block;height:100%;border-radius:99px;background:linear-gradient(#ffd84b,#ee8a1c)}#drVia .vP.ok i u,#drVia .vM .ok i u{background:linear-gradient(#a6e05a,#4f9a14)}
#drVia .vP p{margin:calc(var(--u)*1.2) 0;font:700 calc(var(--u)*3.7)/1.2 DRBaloo,sans-serif}
#drVia .vM{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*1.8) calc(var(--u)*3)}#drVia .vM div{min-width:0;font:800 calc(var(--u)*3.5)/1.2 DRBaloo,sans-serif}#drVia .vM span{display:flex;justify-content:space-between;color:#7a4a1c}#drVia .vM .ok span{color:#2f6a10}#drVia .vM i{height:calc(var(--u)*1.8)}
#drVia .vR{display:flex;align-items:center;gap:calc(var(--u)*2.4);margin-top:calc(var(--u)*2)}#drVia .vR img{flex:none;width:calc(var(--u)*17);height:calc(var(--u)*17);object-fit:contain;filter:drop-shadow(0 2px 2px #0005)}#drVia .vR p{margin:0;flex:1}#drVia .vR .kB{--bh:calc(var(--u)*11);font-size:calc(var(--u)*4.4);padding:0 calc(var(--u)*4)}
#drVia .vB{grid-column:1/3}#drVia .vB .kB{width:100%;--bh:calc(var(--u)*13.5);font-size:calc(var(--u)*5.6)}
#drVia .vT{flex:none;text-align:center;font:700 calc(var(--u)*4.2)/1.3 DRBaloo,sans-serif;color:#fffbe6;text-shadow:0 1px 3px #000,0 0 6px #000}
#drVia .vD .kB{width:100%;--bh:calc(var(--u)*19);font-size:calc(var(--u)*6.2)}
#drVia .vL.bv{justify-content:center}
#drVia .vW{flex:none;border-radius:calc(var(--u)*4);background:var(--k-inner) center/cover,#e6cf9f;box-shadow:0 0 0 calc(var(--u)*1.1) #6b3410,0 0 0 calc(var(--u)*1.7) #d9a441,0 calc(var(--u)*2) calc(var(--u)*3) #0008;padding:calc(var(--u)*5) calc(var(--u)*4.5);display:flex;flex-direction:column;gap:calc(var(--u)*3.4);color:#4a2306;text-align:center}
#drVia .vW h3{margin:0;font:400 calc(var(--u)*7)/1.1 DRLilita,sans-serif;color:#7a3208}#drVia .vW p{margin:0;font:700 calc(var(--u)*4.7)/1.3 DRBaloo,sans-serif}
#drVia .vW .in{padding:calc(var(--u)*2.6) calc(var(--u)*3);border-radius:calc(var(--u)*3);background:#6b34101f;font-size:calc(var(--u)*4.3)}#drVia .vW .in b{display:block;color:#8a4a12}
#drVia .vW .kB{width:100%;--bh:calc(var(--u)*17);font-size:calc(var(--u)*6.6)}
#drPru,#drTutR{width:100%;margin-top:8px}
`;document.head.appendChild(st);

/* ---------- marcador de poderes ---------- */
const pod=mk("div");pod.id="drPod";const pops=mk("div");pops.id="drPops";const meta=mk("div");meta.id="drMeta";
const filas={};
function fila(k,ico){let f=filas[k];if(!f){f=filas[k]=mk("div","pd",(ico||'<img alt="" src="'+window.drIcoPoder(k)+'">')+(k==="racha"||k==="shield"?"":"<i><b></b></i>")+"<span></span>");f.b=f.querySelector("i b");f.s=f.querySelector("span:last-child")}if(!f.parentNode)pod.appendChild(f);return f}
function pinta(){const d=window.drPodEstado&&window.drPodEstado();const on=!!d&&!document.body.classList.contains("drHomeOn");pod.classList.toggle("on",on);document.body.classList.toggle("drJefe",on&&!!(window.drBossOn&&window.drBossOn()));if(!on){if(meta.classList.contains("on")&&!d)meta.classList.remove("on");return}
 const ya={};for(const x of d.L){ya[x.k]=1;const f=fila(x.k);if(f.b)f.b.style.transform="scaleX("+x.p.toFixed(3)+")";const t=x.s?x.s+" s":"";if(f.s.textContent!==t)f.s.textContent=t;f.classList.toggle("fin",x.s>0&&x.s<=2)}
 if(d.fr>0){ya.fruta=1;const f=fila("fruta",'<span class="ie">🍎</span>');f.b.style.transform="scaleX("+(d.fr/d.meta).toFixed(3)+")";const t=d.fr+"/"+d.meta;if(f.s.textContent!==t)f.s.textContent=t;f.classList.toggle("casi",d.fr>=d.meta*.8)}
 if(d.racha>1){ya.racha=1;const f=fila("racha",'<span class="ie">🔥</span>'),t="Racha ×"+d.racha;if(f.s.textContent!==t)f.s.textContent=t}
 for(const k in filas)if(!ya[k]&&filas[k].parentNode)filas[k].remove()}
window.drPop=(t,c)=>{while(pops.children.length>1)pops.firstChild.remove();const b=mk("b");b.textContent=t;b.style.color=c||"#fff";pops.appendChild(b);setTimeout(()=>b.remove(),1050)};
window.drMetaBanner=m=>{meta.innerHTML="<em>"+m.ic+"</em><div><b>"+m.t+"</b><small>"+m.s+(m.k==="mundo"||m.k==="dino"||m.k==="fos"?": "+fmt(m.v)+" de "+fmt(m.n):"")+"</small></div>";meta.classList.add("on");document.body.classList.add("drMetaOn");clearTimeout(meta._t);meta._t=setTimeout(()=>{meta.classList.remove("on");document.body.classList.remove("drMetaOn")},3600)};

/* ---------- resultados de la carrera ---------- */
window.drResPinta=(box,conTotales)=>{const r=window.drRunRes;if(!r){if(box.childNodes.length)box.textContent="";box._r=null;return}if(box._r===r)return;box._r=r;const kI=K().kI;
 let h="";if(conTotales)h+='<div class="g3">'+[["ic_huevo","Huevos",r.h],["ic_amonite","Fósiles",r.f],["ic_monedas","Monedas",r.c]].map(x=>'<div class="kTile rsT">'+kI(x[0])+'<div><div class="l">'+x[1]+'</div><div class="v">+'+fmt(x[2])+"</div></div></div>").join("")+"</div>";
 if(r.diario)h+='<div class="rsN">📅 Reto diario: tu mejor marca de hoy es '+fmt(r.diario.best)+" m</div>";
 h+=r.metas.slice(0,2).map(m=>'<div class="rsM"><em>'+m.ic+"</em><b>"+m.t+"</b><span>"+(m.k==="ext"||m.k==="hist"?"":m.k==="jefe"||m.k==="fin"?m.v+" %":fmt(m.v)+" / "+fmt(m.n))+'</span>'+(m.k==="jefe"||m.k==="fin"?'<small class="rsF">'+m.s+"</small>":"")+'<i><u style="width:'+Math.min(100,m.v/m.n*100).toFixed(1)+'%"></u></i></div>').join("");
 if(!r.metas.length)h+='<div class="rsN">'+(window.DR_MODO_PRUEBA&&!window.drHist?"Modo prueba: todo está abierto":"✓ Completaste todo en este mundo")+"</div>";box.innerHTML=h};

/* ---------- celebraciones ---------- */
const cel=mk("div");cel.id="drCel";let ahora=null;
const TAP=e=>{for(const v of["pointerdown","pointerup","pointermove","touchstart","touchend","click","keydown"])e.addEventListener(v,x=>x.stopPropagation())};TAP(cel);
function celebra(o){ahora=o;if(window.drJur&&window.drJur.on&&window.drJur.premio){window.drJur.premio(o,()=>{ahora=null;if(o.fin)o.fin()});return}const k=K();cel.innerHTML='<div class="ry"></div>';const c=mk("div","cx");
 const im=mk("div","im",o.k==="dino"?'<img alt="" src="'+k.ukU("th"+TH[o.d])+'">':o.k==="mundo"||o.k==="jefe"?'<img alt="" src="'+k.urU("wd"+o.p)+'">':o.k==="ropa"?'<img alt="" style="object-fit:contain;padding:12%;box-sizing:border-box" src="'+((window.DR_ROPA_ICO||{})[o.id]||"")+'">':o.k==="final"?"🏆":"☠️");
 c.append(mk("h2","",o.t),im,mk("h3","",o.s),mk("p","",o.l));const fin=()=>{cel.classList.remove("on");ahora=null;if(o.fin)o.fin()};
 if(o.k==="dino")c.append(k.kB("g","📖 Ver su ficha",()=>{fin();window.drOpenFicha&&window.drOpenFicha(o.d)}));if(o.k==="ropa"&&window.drOpenRop)c.append(k.kB("g","👕 Ponérsela",()=>{fin();window.drRopa.pon(o.id,true);window.drOpenRop(o.id)}));c.append(k.kB("o",o.b||"¡Seguir!",fin));cel.appendChild(c);cel.classList.add("on");
 try{navigator.vibrate&&navigator.vibrate([40,40,40,40,120])}catch(e){}}
/* pantalla de victoria al vencer al jefe máximo (la llama entrada_inmodule.js al terminar la derrota); la carrera sigue congelada hasta tocar el botón */
window.drVictoria=function(o,sigue){if(!K()){sigue();return}const r=window.drBossPremio||{},p=o.mundo,premio=()=>celebra({k:"jefe",p,t:"¡VICTORIA!",s:"Venciste al "+o.nombre,l:"<b>"+o.libre+"</b><br>+"+fmt(r.c)+" monedas · +"+fmt(r.g)+(r.g===1?" huevo dorado":" huevos dorados")+(r.nf?"<br>+"+fmt(r.nf)+(r.nf===1?" fósil":" fósiles"):"")+(r.first&&window.drCapitulo?"<br>Nuevo poder: "+window.drCapitulo(p).poder:""),b:"🏃 Seguir corriendo",fin:sigue});
 /* 27-dic: la primera vez, antes del premio se ve a Alan con el dinosaurio que quedó libre (jurasico/cuento.js) */
 if(!(window.drCuento&&window.drCuento.libera(p,premio)))premio()};
const abierta=i=>{const e=$(i);return!!e&&e.classList.contains("on")};

/* ---------- El viaje de Alan ---------- */
const via=mk("div","uiSkin");via.id="drVia";TAP(via);
function li(ok,t){return'<li class="'+(ok?"ok":"")+'"><span>'+(ok?"✅":"⬜")+"</span><span>"+t+"</span></li>"}
/* avance del mundo y sus 6 misiones. Solo se llama con el guardián ya vencido: antes no se adelanta nada */
function cien(p){const x=window.drM100&&window.drM100.ver(p);if(!x||!x.abierto)return null;const R=window.drRopa,r=R&&R.de("w"+p),d=mk("div","vP"+(x.prenda?" ok":"")),ico=(window.DR_ROPA_ICO||{})["w"+p]||"";
 d.innerHTML="<b>Mundo completado<q>"+x.pct+" %</q></b><i><u style=\"width:"+x.pct+"%\"></u></i><p>Cada misión suma 5 % y paga "+fmt(x.premio.c)+" 🪙 y "+x.premio.f+" 🦴. Se juntan entre todas tus carreras.</p><div class=\"vM\">"+x.lista.map(m=>"<div class=\""+(m.ok?"ok":"")+"\">"+m.ic+" "+m.t+"<span><q style=\"quotes:none\">"+fmt(m.v)+" / "+fmt(m.n)+"</q>"+(m.ok?"✓":"")+"</span><i><u style=\"width:"+(m.v/m.n*100).toFixed(1)+"%\"></u></i></div>").join("")+"</div>";
 if(r){const f=mk("div","vR",'<img alt="" src="'+ico+'"><p>'+(x.prenda?"<b>"+r.n+"</b><br>Es tuya para siempre.":"Premio al 100 %:<br><b>"+r.n+"</b>, solo para Alan.")+"</p>");f.appendChild(K().kB(x.prenda?"g":"s","Ver",()=>{via.classList.remove("on");window.drOpenRop(r.id,()=>window.drViaje())}));d.appendChild(f)}
 return d}
window.drViaje=function(){const k=K();if(!k||!window.drCapitulo)return;via.innerHTML="";const bg=mk("div","uiBg");bg.appendChild(k.kBg());const fg=mk("div","uiFg");via.append(bg,fg);const c=k.kCol(fg),cierra=()=>via.classList.remove("on");
 c.append(k.kHdr(cierra),k.kPlq("El viaje de Alan","Modo Historia",21));const L=mk("div","vL");c.appendChild(L);
 /* 23-dic: SIN ADELANTOS. Se ven los capítulos ya ganados y el actual; todo lo que falta es una sola tarjeta misteriosa,
    sin nombre, imagen ni cantidad. La pelea final recién se nombra cuando se gana. */
 const cap=window.drCap(),g=!!(window.drSV||{}).rexFinal;
 /* Alan parte corriendo desde el inicio y recién ahí empieza la carrera */
 const ir=(p,nivel)=>{cierra();let ya=0;const f=()=>{if(ya)return;ya=1;const h=$("drHome");if(h)h.style.display="none";window.drCapituloIr(p,nivel)},D=window.drDioGet&&window.drDioGet();try{if(D&&D.play&&D.play(f)){setTimeout(f,2400);return}}catch(e){}f()};
 /* 24-dic (pedido del dueño): hasta vencer al primer guardián solo hay una bienvenida, sin nombre ni dino del primer mundo.
    La primera vez el botón pregunta la dificultad (Fácil, Difícil o Extremo) y sigue con el tutorial; al terminarlo sigue la historia (animación inicial: ver window.drHistoriaIntro
    en tutorial_inmodule.js). El reto diario sigue en Misiones. */
 if(window.drCap()===0){const nueva=!(window.drSV||{}).hi,d=mk("div","vW",'<h3>¡Te damos la bienvenida!</h3><p>Acompaña a Alan en un viaje lleno de aventuras y descubre, paso a paso, los secretos de los dinosaurios de Chile.</p><p class="in"><b>Cómo jugar</b>Desliza el dedo para cambiar de carril, saltar y agacharte.'+(nueva?" Primero practicarás un momento y después empieza la historia.":"")+"</p>");
  d.appendChild(k.kB("g",nueva?"Comenzar historia":"Continuar historia",()=>{if(nueva&&window.drTuto)window.drTuto.repetir();ir(0)}));L.classList.add("bv");L.appendChild(d);via.classList.add("on");return}
 L.appendChild(mk("div","vT","Los dinosaurios de Chile están atrapados. Ayuda a Alan a encontrarlos: cada capítulo revela el siguiente."));
 const boton=(d,c,t,p)=>{const b=mk("div","vB");b.appendChild(k.kB(c,t,()=>ir(p)));d.appendChild(b)};
 let actual=null;for(let p=0;p<=Math.min(4,cap);p++){const x=window.drCapitulo(p,true),d=mk("div","vC");
  d.innerHTML='<div class="vI"><img alt="" src="'+k.urU("wd"+p)+'"><span class="dn">'+(x.dinoOK?"✅":"🔒")+'</span></div><div><h4><small>Capítulo '+(p+1)+(p===cap?" · Estás aquí":"")+"</small>"+x.mundo+"</h4><ul>"+li(x.jefeOK,"Vence al "+x.jefe+(x.jefeOK?"":". Antes junta en una carrera: "+(window.drMetaJ?window.drMetaJ.pideTxt(p):fmt(x.jefeM)+" m")))+li(x.dinoOK,"Rescata al "+x.dinoN+(x.dinoOK?"":": "+fmt(Math.min(x.m,x.mDino))+" / "+fmt(x.mDino)+" m y "+Math.min(x.f,x.fDino)+" / "+x.fDino+" fósiles"))+(x.jefeOK?li(true,"Poder: "+x.poder)+li(x.extremo,"Medalla ☠️: véncelo en Extremo"):"")+"</ul></div>";
  const m1=cien(p);if(m1)d.appendChild(m1);
  boton(d,x.jefeOK?"bl":"g",x.jefeOK?"Volver a jugar":"Jugar capítulo "+(p+1),p);if(p===cap)actual=d;L.appendChild(d)}
 const f=mk("div","vC"+(g?"":" no"));
 if(g)f.innerHTML='<div class="vI"><img alt="" src="'+k.ukU("ic_trex")+'" style="object-fit:contain;background:#7a2a12"></div><div><h4><small>Final</small>Tiranosaurio Rex</h4><ul>'+li(true,"Ganaste la pelea final")+"</ul></div>";
 else if(cap===5){f.innerHTML='<div class="vI"><div class="vQ">?</div></div><div><h4><small>Final</small>El último desafío</h4><ul><li><span>⚔️</span><span>Algo muy grande espera a Alan. Premio: 1.000 monedas y 5 huevos dorados.</span></li></ul></div>';boton(f,"o","Enfrentar el desafío",4);actual=f}
 else f.innerHTML='<div class="vI"><div class="vQ">?</div></div><div><h4><small>Próximo capítulo</small>¿Qué habrá más allá?</h4><ul><li><span>🔒</span><span>Vence al guardián de este capítulo para descubrirlo.</span></li></ul></div>';
 L.appendChild(f);
 const D=(window.drSV||{}).diario,hoy=window.drHoy&&window.drHoy(),mio=D&&D.d===hoy?D:null,dd=mk("div","vD");dd.appendChild(k.kB("p",'<span>📅 Reto diario<small>'+(mio?"Tu marca de hoy: "+fmt(mio.best)+" m"+(mio.ok?" ✓":""):"Misma pista todo el día · 1.000 m = premio")+"</small></span>",()=>{cierra();const h=$("drHome");if(h)h.style.display="none";window.drDiarioIr()}));L.insertBefore(dd,L.children[1]);
 via.classList.add("on");if(actual)setTimeout(()=>{L.scrollTop=Math.max(0,actual.offsetTop-L.offsetTop-60)},60)};

/* ---------- Configuración: modo prueba / progreso real ---------- */
function ajustes(){const r=$("drAdvRow");if(!r||$("drPru"))return;const real=!window.DR_MODO_PRUEBA,b=mk("button");b.type="button";b.id="drPru";b.textContent=real?"🔓 Volver al modo prueba (Carrera rápida con todo abierto)":"🗺️ Jugar con progreso real (desde cero)";
 b.onclick=()=>{try{localStorage.setItem("drModo",real?"prueba":"real")}catch(e){}location.reload()};r.insertAdjacentElement("afterend",b);
 /* 23-dic: volver a ver el tutorial de la primera carrera (tutorial_inmodule.js) */
 if(window.drTuto){const t=mk("button");t.type="button";t.id="drTutR";t.textContent="🎓 Repetir el tutorial";t.onclick=()=>{window.drTuto.repetir();t.textContent="✅ Saldrá en tu próxima carrera"};b.insertAdjacentElement("afterend",t)}}

function monta(){document.body.append(pod,pops,meta,via,cel);setInterval(pinta,100);
 setInterval(()=>{ajustes();if(window.drSyncTxt)window.drSyncTxt();if(ahora||!(window.drCola||[]).length||!K())return;if(abierta("aDefeat")||abierta("aRecord")||document.body.classList.contains("drHomeOn"))celebra(window.drCola.shift())},400)}
document.body?monta():addEventListener("DOMContentLoaded",monta);
})();
