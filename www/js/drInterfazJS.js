
/* ===== Interfaz de menús 3D en vivo (única desde 19-dic; se quitaron Actual · 3D 2.0 · CSS/SVG) =====
   - Pone sobre cada pantalla pintada una piel responsiva a pantalla completa.
     Los botones nuevos llaman a los botones originales (misma lógica del juego).
   - Paneles con contenido vivo (perfil, accesorios, piezas, mascotas, bitácora) se muestran como
     "ventana" escalada del panel original, para no perder sus marcas, candados y números.
   - La escena 3D solo dibuja mientras se ve un menú; en carrera se detiene y su contexto WebGL se libera. */
(function(){
"use strict";
const KEY="drUIStyle",$=id=>document.getElementById(id),Q=(r,s)=>r&&r.querySelector(s);
const mode="3d";try{localStorage.removeItem(KEY)}catch(e){}

/* ---------- arte original como blob (evita repetir data: gigantes en CSS) ---------- */
const BL=new Map();
function blobURL(src){if(!src||src.slice(0,5)!=="data:")return src||"";let u=BL.get(src);if(u)return u;
 try{const c=src.indexOf(","),mt=src.slice(5,src.indexOf(";")),b=atob(src.slice(c+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);u=URL.createObjectURL(new Blob([a],{type:mt}))}catch(e){u=src}
 BL.set(src,u);return u}
/* recorte de una imagen: r=[x,y,w,h] en % de la imagen */
function crop(src,r,cls){const d=document.createElement("div");d.className="uiCrop "+(cls||"");d.dataset.r=r.join(",");if(src)setCrop(d,src);return d}
function setCrop(d,src){const r=d.dataset.r.split(",").map(Number),u=blobURL(src);if(d.dataset.u===u)return;d.dataset.u=u;
 d.style.backgroundImage="url("+u+")";d.style.backgroundSize=(10000/r[2])+"% "+(10000/r[3])+"%";
 d.style.backgroundPosition=(r[2]>=100?0:r[0]/(100-r[2])*100)+"% "+(r[3]>=100?0:r[1]/(100-r[3])*100)+"%";
 const im=new Image();im.onload=()=>{d.style.aspectRatio=(im.naturalWidth*r[2])/(im.naturalHeight*r[3])};im.src=u}

/* ---------- estilos ---------- */
const css=document.createElement("style");css.id="drUICSS";css.textContent=`
body[data-ui] #drStage{visibility:hidden!important}
body[data-ui] #drHome>.drHBlur{display:none!important}
body[data-ui] #drHome{background:#1d1408 var(--bgHome) 50% 50%/cover no-repeat!important}
body[data-ui] .uiBg{background:#1d1408 var(--bgm) 50% 30%/cover no-repeat}
body[data-ui] .uiSkin[data-s="home"]>.uiBg{background:#1d1408 var(--bgHome) 50% 50%/cover no-repeat}
body[data-ui] #drShop,body[data-ui] #drMis,body[data-ui] #drComp,body[data-ui] #drRed,body[data-ui] #drLevelScreen,body[data-ui] .aScr{background:#1d1408 var(--bgm) 50% 30%/cover no-repeat!important}
body[data-ui] #drComp>img,body[data-ui] #drComp>.drCH,body[data-ui] #drRed>img,body[data-ui] #drRed>.drCH{visibility:hidden!important}
body[data-ui] .aScr>.aBlur,body[data-ui] .aFill{display:none!important}
body[data-ui] .aScr.uiFull>.aStage{visibility:hidden!important}
body[data-ui] .aScr.uiWinS>.aStage{position:absolute!important;left:0!important;top:0!important;margin:0!important;transform-origin:0 0!important;border-radius:0!important;box-shadow:none!important;z-index:3!important}
body[data-ui] #drLevelScreen.uiWinS>#wStage{position:absolute!important;left:0!important;top:0!important;margin:0!important;transform-origin:0 0!important;z-index:3!important;max-width:none!important;max-height:none!important}
body[data-ui] #drLevelScreen.uiWinS>.uiSkin{z-index:1}
body[data-ui] #drLevelScreen.uiWinS>div:not(.uiSkin):not(.wBlur):not(#wStage),body[data-ui] #drLevelScreen.uiWinS>p,body[data-ui] #drLevelScreen.uiWinS>#drLevelBack{visibility:hidden!important}
body[data-ui] #drLevelScreen.uiWinN>.wBlur{display:none!important}
body[data-ui] #drLevelScreen.uiWinN>#wStage,body[data-ui] #drLevelScreen.uiWinN>div:not(.uiSkin):not(.wBlur):not(#wStage),body[data-ui] #drLevelScreen.uiWinN>p,body[data-ui] #drLevelScreen.uiWinN>#drLevelBack{visibility:hidden!important;pointer-events:none!important}
body[data-ui] #drLevelScreen.uiWinN>.uiSkin{z-index:5}
.kWorlds{flex:1 1 0;justify-content:space-evenly;margin:0;gap:calc(var(--u)*1.2);min-height:0}
.kWd{position:relative;display:block;height:19.4%;width:auto;max-width:100%;align-self:center;border-radius:calc(var(--u)*3.2);overflow:hidden;border:0;padding:0;background:none;cursor:pointer;filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*1.6) #000a);touch-action:manipulation}
.kWd:active{transform:scale(.98)}
.kWd .uiCrop{border-radius:calc(var(--u)*3.2)}
.uiSkin{position:absolute;inset:0;z-index:5;overflow:hidden;--u:min(1vw,.5dvh);font-family:'Trebuchet MS','Arial Rounded MT Bold','Roboto',system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.aScr>.uiSkin{z-index:1}
.uiBg{position:absolute;inset:0;overflow:hidden;background:linear-gradient(#2e8fe0,#9bdcff 55%,#5aa43a 56%,#2f6e22)}
.uiBg>canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}
body[data-ui]:not(.ui3dFail) .uiBg>.uiSvg{display:none}
.uiSvg{position:absolute;inset:0;width:100%;height:100%}
.uiSvg svg{position:absolute;left:0;width:100%;display:block}
.uiSvg .sky{top:0;height:100%}.uiSvg .front{bottom:0;height:38%}
.uiFg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:max(env(safe-area-inset-top),calc(var(--u)*2.5)) max(env(safe-area-inset-right),calc(var(--u)*3)) max(env(safe-area-inset-bottom),calc(var(--u)*3)) max(env(safe-area-inset-left),calc(var(--u)*3));box-sizing:border-box;gap:calc(var(--u)*2.2)}
.uiCol{width:100%;max-width:calc(var(--u)*118);display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*2.2);min-height:0}
.uiFlex{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;position:relative}
.uiTop{width:100%;display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u)*2);flex:none}
.uiCrop{background-repeat:no-repeat;max-width:100%;max-height:100%}
.uiTxt{font-weight:900;color:#ffe733;-webkit-text-stroke:calc(var(--u)*.9) #6e3508;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.8) 0 #6e3508,0 calc(var(--u)*1.4) calc(var(--u)*1.5) #0007;line-height:1.02;text-align:center;letter-spacing:.01em}
/* letrero de madera con hojas */
.uiSign{position:relative;flex:none;padding:calc(var(--u)*2.2) calc(var(--u)*7) calc(var(--u)*2.6);border-radius:calc(var(--u)*5);background:linear-gradient(#b8742e,#8a4b1a 55%,#6f3a12);border:calc(var(--u)*.9) solid #4a2209;box-shadow:inset 0 calc(var(--u)*.9) 0 #e7a85d,inset 0 calc(-1*var(--u)*1.2) 0 #4f260b,0 calc(var(--u)*1.6) calc(var(--u)*2.5) #0008;text-align:center;max-width:100%;box-sizing:border-box}
.uiSign:before,.uiSign:after{content:"";position:absolute;top:50%;width:calc(var(--u)*13);height:calc(var(--u)*13);transform:translateY(-55%);background:radial-gradient(ellipse 30% 55% at 30% 50%,#6fd03a 0 60%,transparent 62%),radial-gradient(ellipse 30% 55% at 70% 40%,#3fa12a 0 60%,transparent 62%),radial-gradient(ellipse 28% 50% at 50% 70%,#2f8a22 0 60%,transparent 62%);pointer-events:none;filter:drop-shadow(0 2px 2px #0006)}
.uiSign:before{left:calc(var(--u)*-6)}.uiSign:after{right:calc(var(--u)*-6);transform:translateY(-55%) scaleX(-1)}
.uiSign .uiTxt{font-size:calc(var(--u)*8.5)}
.uiTop .uiSign{flex:0 1 auto;min-width:0;padding-left:calc(var(--u)*5);padding-right:calc(var(--u)*5)}
.uiPad{flex:none;height:calc(var(--u)*3)}
.uiSign small{display:block;color:#fff3cf;font-weight:800;font-size:calc(var(--u)*3.4);text-shadow:0 1px 0 #4a2209;margin-top:calc(var(--u)*.8)}
/* botones */
.uiB{position:relative;display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*2.2);border:calc(var(--u)*.8) solid #4a2209;border-radius:calc(var(--u)*4.5);padding:calc(var(--u)*2.4) calc(var(--u)*4);font:inherit;font-weight:900;font-size:calc(var(--u)*5.6);color:#fff;-webkit-text-stroke:calc(var(--u)*.55) #0006;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.5) 0 #0006;cursor:pointer;box-shadow:inset 0 calc(var(--u)*1.2) 0 #fff6,inset 0 calc(-1*var(--u)*1.4) 0 #0004,0 calc(var(--u)*1.3) 0 #3a1a06,0 calc(var(--u)*2.4) calc(var(--u)*2.4) #0007;transition:transform .1s,filter .1s;box-sizing:border-box;line-height:1.05;text-align:center;flex:none}
.uiB:active{transform:translateY(calc(var(--u)*.9)) scale(.98);filter:brightness(1.12)}
.uiB i{font-style:normal;font-size:1.3em;-webkit-text-stroke:0;filter:drop-shadow(0 2px 1px #0006)}
.uiO{background:linear-gradient(#ffb43a,#f07a12 60%,#d25a06)}.uiG{background:linear-gradient(#8fe04a,#42a822 60%,#2c8216)}.uiBl{background:linear-gradient(#5fd0ff,#1f86e0 60%,#1665b8)}.uiP{background:linear-gradient(#d68bff,#9b3fe0 60%,#7a22c0)}.uiW{background:linear-gradient(#c98a46,#9a5a22 60%,#7a4214)}.uiS{background:linear-gradient(#bcb6a8,#8f897a 60%,#6f6a5d)}
.uiBack{width:calc(var(--u)*13);height:calc(var(--u)*13);padding:0;border-radius:50%;font-size:calc(var(--u)*7)}
.uiRound{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.6);background:none;border:0;padding:0;font:inherit;cursor:pointer;color:#fff}
.uiRound b{display:grid;place-items:center;width:calc(var(--u)*15);height:calc(var(--u)*15);border-radius:50%;font-size:calc(var(--u)*8);background:radial-gradient(circle at 50% 35%,#d08d45,#8a4b1a 70%);border:calc(var(--u)*.8) solid #4a2209;box-shadow:inset 0 calc(var(--u)*.8) 0 #f0b878,0 calc(var(--u)*1.2) calc(var(--u)*1.6) #0008;position:relative}
.uiRound span{font-weight:900;font-size:calc(var(--u)*3.4);padding:calc(var(--u)*.5) calc(var(--u)*2);border-radius:calc(var(--u)*3);background:linear-gradient(#9a5a22,#6f3a12);border:calc(var(--u)*.45) solid #4a2209;text-shadow:0 1px 0 #000a;white-space:nowrap}
.uiRound:active b{transform:scale(.93)}
.uiMid{container-type:size}.uiMid .uiRound b{width:min(calc(var(--u)*15),12.5cqh);height:min(calc(var(--u)*15),12.5cqh);font-size:min(calc(var(--u)*8),6.6cqh)}.uiMid .uiRound span{font-size:min(calc(var(--u)*3.4),3.3cqh)}.uiMid .uiSide{gap:min(calc(var(--u)*1.6),1.2cqh)!important}
.uiDot{position:absolute;right:-8%;top:-8%;min-width:1.5em;height:1.5em;border-radius:1em;background:#e8262b;border:2px solid #fff;font-size:calc(var(--u)*3.2);display:grid;place-items:center;font-weight:900;color:#fff;font-style:normal}
.uiPill{display:flex;align-items:center;gap:calc(var(--u)*1.5);padding:calc(var(--u)*1) calc(var(--u)*1.2) calc(var(--u)*1) calc(var(--u)*1);border-radius:99px;background:linear-gradient(#4a2a10,#2a1606);border:calc(var(--u)*.7) solid #d9a441;box-shadow:0 calc(var(--u)*.8) calc(var(--u)*1.5) #0008;font-weight:900;font-size:calc(var(--u)*5.2);cursor:pointer;color:#fff;font-family:inherit}
.uiPill .co{width:1.25em;height:1.25em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6a8,#ffc21a 45%,#c27a00);border:2px solid #8a5200;display:grid;place-items:center;font-size:.8em;color:#8a5200}
.uiPill .pl{width:1.15em;height:1.15em;border-radius:50%;background:linear-gradient(#8fe04a,#2c8216);display:grid;place-items:center;font-size:.85em;border:2px solid #1d5a0e}
.uiPanel{position:relative;border-radius:calc(var(--u)*5);padding:calc(var(--u)*4);box-sizing:border-box;background:linear-gradient(#2c8fa0,#16606e);border:calc(var(--u)*1.1) solid #4a2209;box-shadow:inset 0 0 0 calc(var(--u)*1) #c98a46,inset 0 calc(var(--u)*2) calc(var(--u)*3) #fff3,0 calc(var(--u)*2) calc(var(--u)*4) #0009;width:100%}
.uiStone{border-radius:calc(var(--u)*3.5);background:linear-gradient(#e0c79a,#b99868);border:calc(var(--u)*.7) solid #6b4a24;box-shadow:inset 0 calc(var(--u)*.8) 0 #fff6,inset 0 calc(-1*var(--u)*.8) 0 #0003;color:#5a3410;text-align:center;padding:calc(var(--u)*2.4)}
.uiHero{position:relative;height:100%;max-width:100%}
.uiHero img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.uiHeroBox{position:relative;height:100%;width:100%;display:flex;align-items:flex-end;justify-content:center}
.uiFade{-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 62%,transparent 100%);mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 62%,transparent 100%)}
.uiFadeB{-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
.uiWinWrap{flex:1 1 0;min-height:0;width:100%;container-type:size;display:grid;place-items:center}
.uiWin{width:min(100cqw,calc(100cqh*var(--ar)));aspect-ratio:var(--ar);border-radius:calc(var(--u)*4);box-shadow:0 calc(var(--u)*2) calc(var(--u)*5) #000a}
.uiCards{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--u)*2.2);width:100%}
.uiCard{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.4);padding:calc(var(--u)*2.4) calc(var(--u)*1.6);border-radius:calc(var(--u)*4);background:linear-gradient(#5cc23a,#2f8a1e);border:calc(var(--u)*.8) solid #4a2209;box-shadow:inset 0 calc(var(--u)*1) 0 #b6ff8a88,0 calc(var(--u)*1.5) calc(var(--u)*2.5) #0008;cursor:pointer;color:#fff;font:inherit;text-align:center}
.uiCard h4{margin:0;font-size:calc(var(--u)*4.2);font-weight:900;line-height:1.05;color:#ffe733;-webkit-text-stroke:calc(var(--u)*.5) #4a2209;paint-order:stroke fill}
.uiCard p{margin:0;font-size:calc(var(--u)*3);font-weight:800;line-height:1.15}
.uiCard .ic{font-size:calc(var(--u)*11);line-height:1}
.uiCard .go{width:100%;padding:calc(var(--u)*1.4) 0;border-radius:calc(var(--u)*2.5);background:linear-gradient(#5ee34a,#1f9a14);border:calc(var(--u)*.6) solid #0e4d08;font-size:calc(var(--u)*5)}
.uiCard:active{transform:scale(.97)}
.uiSmoke{animation:uiSmoke 7s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes uiSmoke{0%{transform:translate(0,0) scale(.5);opacity:0}15%{opacity:.85}100%{transform:translate(30px,-170px) scale(2.4);opacity:0}}
.uiCloud{animation:uiCloud 60s linear infinite}
@keyframes uiCloud{from{transform:translateX(-120px)}to{transform:translateX(520px)}}
.uiFly{animation:uiFly 26s linear infinite}
@keyframes uiFly{0%{transform:translate(-80px,0)}50%{transform:translate(240px,-30px)}100%{transform:translate(520px,10px)}}
.uiFall{animation:uiFall .8s linear infinite}
@keyframes uiFall{to{stroke-dashoffset:-40}}
.uiSway{animation:uiSway 5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
@keyframes uiSway{from{transform:rotate(-2deg)}to{transform:rotate(2.5deg)}}
.uiLava{animation:uiLava 2.4s ease-in-out infinite alternate}
@keyframes uiLava{from{opacity:.65}to{opacity:1}}
@keyframes uiBob{50%{transform:translateY(-2.2%)}}
.uiBob{animation:uiBob 3.2s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){.uiSmoke,.uiCloud,.uiFly,.uiFall,.uiSway,.uiLava,.uiBob{animation:none}}
/* selector en el engranaje */
@media (orientation:landscape) and (min-aspect-ratio:4/3){.uiSkin{--u:min(.5vw,.36dvh)}.uiSvg .front{height:26%}}
`;
document.head.appendChild(css);

/* ---------- fondo SVG (respaldo si el 3D no puede arrancar: body.ui3dFail) ---------- */
/* ---------- arte de referencia (inicio "estilo 3D" que entregó el usuario, 9-dic) ---------- */
const UR=window.DR_UIREF||{};const RW=756,RH=1344;
const urU=k=>UR[k]?blobURL(UR[k]):"";window.drRefURL=urU;
/* fondo de cada piel: paisaje de la referencia a pantalla completa (cover); fuera del inicio va desenfocado */
function refBg(blur){const d=document.createElement("div");d.className="uiSvg uiRefBg"+(blur?" blur":"");d.setAttribute("aria-hidden","true");
 if(!blur){const bb=new Image();bb.alt="";bb.className="uiWide";bb.src=urU("bg");d.appendChild(bb)}const im=new Image();im.alt="";im.decoding="async";im.src=urU("bg");d.appendChild(im);
 if(!blur){const fx=el("div","uiFx");
  fx.innerHTML=[0,1,2,3,4].map(i=>'<i class="uiPuff" style="animation-delay:-'+(i*1.5)+'s"></i>').join("")+
   '<b class="uiFall" style="left:3.6%;top:31.5%;width:11.6%;height:17%"></b><b class="uiFall" style="left:62.5%;top:36.5%;width:8.6%;height:11.5%"></b><b class="uiFall" style="left:86.5%;top:36.5%;width:10%;height:11.5%"></b>'+
   Array.from({length:14},(_,i)=>'<s class="uiFly2" style="left:'+(6+((i*37)%88))+'%;top:'+(44+((i*23)%32))+'%;animation-delay:-'+(i*.83).toFixed(2)+'s;animation-duration:'+(5+(i%5))+'s"></s>').join("");
  d.appendChild(fx)}
 return d}
function placeBg(k,s,ox,oy){for(const e of k.s.querySelectorAll(".uiRefBg:not(.blur)>img:not(.uiWide),.uiRefBg:not(.blur)>.uiFx")){e.style.left=ox+"px";e.style.top=oy+"px";e.style.width=RW*s+"px";e.style.height=RH*s+"px"}}
const cssRef=document.createElement("style");cssRef.textContent=`
.uiRefBg{position:absolute;inset:0;overflow:hidden;background:#3a6a2a}
.uiRefBg>img{position:absolute;left:50%;top:50%;width:100%;height:100%;object-fit:cover;transform-origin:50% 50%;max-width:none}
.uiRefBg>img.uiWide{left:-4%;top:-4%;width:108%;height:108%;filter:blur(10px) brightness(.8)}
.uiRefBg.blur>img{inset:-4%;left:-4%;top:-4%;width:108%;height:108%;filter:blur(7px) saturate(1.08) brightness(.92)}
.uiRefBg>.uiFx{position:absolute;pointer-events:none}
.uiPuff{position:absolute;left:10.2%;top:9.6%;width:5%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#f1e9e0 0,#d9cfc4 45%,transparent 70%);animation:uiPuff 7.5s linear infinite;opacity:0}
@keyframes uiPuff{0%{transform:translate(0,0) scale(.6);opacity:0}12%{opacity:.85}100%{transform:translate(-160%,-420%) scale(3.4);opacity:0}}
.uiFall{position:absolute;display:block;background:repeating-linear-gradient(180deg,#fff0 0 9px,#ffffff70 10px 13px,#fff0 14px 26px);background-size:100% 26px;mix-blend-mode:screen;animation:uiFallM .55s linear infinite;-webkit-mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent);mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent);opacity:.55}
@keyframes uiFallM{to{background-position:0 26px}}
.uiFly2{position:absolute;width:.8%;aspect-ratio:1;border-radius:50%;background:#fffbc8;box-shadow:0 0 6px 3px #fff27a99;animation:uiFly2 6s ease-in-out infinite;text-decoration:none}
@keyframes uiFly2{0%,100%{transform:translate(0,0);opacity:.2}30%{opacity:1}50%{transform:translate(180%,-260%)}75%{opacity:.9;transform:translate(-120%,-120%)}}
body[data-ui]:not(.ui3dFail) .uiRefBg>img{visibility:hidden}
body[data-ui]:not(.ui3dFail) .uiRefBg{background:none}
body[data-ui]:not(.ui3dFail) .uiRefBg .uiFall{display:none}
/* inicio armado con las piezas de la referencia */
.uiHomeR{position:absolute;inset:0}
.uiHomeR>*{position:absolute;box-sizing:border-box}
.uiSpr{background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.uiSpr>img{display:block;width:100%;height:100%;pointer-events:none;-webkit-user-drag:none}
.uiSpr:active{transform:scale(.95);filter:brightness(1.12)}
.uiAlan{pointer-events:none;transform-origin:50% 100%;animation:uiBreath 3.6s ease-in-out infinite}
.uiAlan>img{width:100%;height:100%;display:block}
@keyframes uiBreath{50%{transform:scale(1.012,1.018)}}
.uiCoinV{position:absolute;left:34.5%;top:18%;width:36%;height:62%;display:grid;place-items:center;font-weight:900;color:#fff;-webkit-text-stroke:.09em #3a1f08;paint-order:stroke fill;text-shadow:0 .06em 0 #2a1606;font-family:'Trebuchet MS','Roboto',system-ui,sans-serif;pointer-events:none;white-space:nowrap}
.uiBadge{position:absolute;right:4%;top:2%;width:28%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ff6a5a,#d8221e 70%);border:.12em solid #fff;color:#fff;font-weight:900;display:none;place-items:center;pointer-events:none;box-shadow:0 .1em .2em #0007;font-family:'Trebuchet MS','Roboto',sans-serif}
.uiSm{border-radius:999px;font-weight:900;color:#fff;display:flex;align-items:center;justify-content:center;gap:.35em;cursor:pointer;font-family:'Trebuchet MS','Roboto',system-ui,sans-serif;-webkit-text-stroke:.06em #0006;paint-order:stroke fill;text-shadow:0 .08em 0 #0007;white-space:nowrap;box-shadow:inset 0 .18em 0 #fff6,inset 0 -.2em 0 #0003,0 .14em .3em #000a;padding:0 .6em}
.uiSm.y{background:linear-gradient(#f5d65a,#d4a11c 60%,#b4820e);border:.16em solid #6a4a0e}
.uiSm.t{background:linear-gradient(#5fd0c4,#23978a 60%,#167468);border:.16em solid #0c4a42}
.uiSm.g{background:linear-gradient(#2f5a2a,#1d3d1a);border:.13em solid #b9d77a;font-size:.86em;-webkit-text-stroke:0}
.uiSm:active{transform:scale(.96)}
body[data-ui].uiHomeVis #drAnBtn,body[data-ui].uiHomeVis #drLockBox,body[data-ui].uiHomeVis #drUpdBtn{opacity:0!important;pointer-events:none!important}
/* estilo de las demás pantallas con texturas de la referencia */
.uiB.uiO,.uiB.uiG,.uiB.uiBl,.uiB.uiP{background:none;border:0;box-shadow:none;isolation:isolate}
.uiB.uiO:before,.uiB.uiG:before,.uiB.uiBl:before,.uiB.uiP:before{content:"";position:absolute;inset:0;z-index:-1;border-style:solid;border-width:calc(var(--u)*4.4);border-image:var(--uiBtnImg) 46 fill / calc(var(--u)*4.4) stretch;filter:drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiB.uiG:before{filter:hue-rotate(62deg) saturate(1.1) drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiB.uiBl:before{filter:hue-rotate(158deg) saturate(1.05) drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiB.uiP:before{filter:hue-rotate(245deg) saturate(.95) drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.2) #0008)}
.uiSign{background:linear-gradient(#a8692c,#87501f 55%,#6f3e17) padding-box;border:calc(var(--u)*5) solid transparent;border-image:var(--uiSignImg) 62 72 52 72 / calc(var(--u)*5) calc(var(--u)*6) calc(var(--u)*4.2) calc(var(--u)*6) stretch;box-shadow:none;filter:drop-shadow(0 calc(var(--u)*1.4) calc(var(--u)*2) #0009);border-radius:0;padding:calc(var(--u)*.6) calc(var(--u)*2)}
.uiSign:before,.uiSign:after{display:none}
.uiTop .uiSign{padding-left:calc(var(--u)*1.5);padding-right:calc(var(--u)*1.5)}
.uiSign .uiTxt{color:#8fe04a;-webkit-text-stroke-color:#24400a;text-shadow:0 calc(var(--u)*.7) 0 #24400a,0 calc(var(--u)*1.2) calc(var(--u)*1.2) #0007}
`;document.head.appendChild(cssRef);
document.documentElement.style.setProperty("--uiBtnImg",UR.solo_b?"url("+urU("solo_b")+")":"none");
document.documentElement.style.setProperty("--uiSignImg",UR.sign_b?"url("+urU("sign_b")+")":"none");

/* ---------- KIT 3D (12-dic): piezas modeladas en Blender (blender_ui/kit.py) ----------
   marcos de troncos con corteza, letrero de madera con hojas, botones de piedra "fósil" con huella,
   baldosas de piedra, fondo pintado NÍTIDO (sin desenfoque) con lago y cascadas vivos en modo 3D,
   y el logo oficial de DinoRun arriba en todas las pantallas. Todo se mide en --u (responsivo). */
const UK=window.DR_UIKIT||{};const ukU=k=>UK[k]?blobURL(UK[k]):"";
(function(){const R=document.documentElement.style;
 for(const k of["k_frame","k_inner","k_plaque","k_round_back","k_tile","k_card","k_check","k_lock","k_btn_wood","k_btn_green","k_btn_blue","k_btn_orange","k_btn_purple","k_btn_red","k_btn_stone","bgm"])if(UK[k])R.setProperty("--"+k.replace(/_/g,"-"),"url("+ukU(k)+")");
 if(UR.bg3)R.setProperty("--bgHome","url("+urU("bg3")+")");
 /* precarga: los fondos se decodifican una sola vez al arrancar y quedan en memoria, así ninguna pantalla se abre sobre un fondo vacío */
 window.__drKeep=[];for(const u of[ukU("bgm"),urU("bg3")])if(u){const im=new Image();im.decoding="async";im.src=u;try{im.decode&&im.decode().catch(()=>{})}catch(e){}window.__drKeep.push(im)}
 R.setProperty("--k-logo",UR.sign?"url("+urU("sign")+")":"none");
 if(UK.f_lilita){const st=document.createElement("style");st.textContent="@font-face{font-family:DRLilita;font-weight:400;src:url("+ukU("f_lilita")+");size-adjust:86%}";document.head.appendChild(st)}
 if(window.FontFace&&document.fonts)for(const f of[["DRBaloo","f_baloo8","800"],["DRBaloo","f_baloo6","600"]])if(UK[f[1]]){try{new FontFace(f[0],"url("+ukU(f[1])+")",{weight:f[2]}).load().then(x=>document.fonts.add(x)).catch(()=>{})}catch(e){}}})();
const cssKit=document.createElement("style");cssKit.id="drUIKitCSS";cssKit.textContent=`
.uiSkin{--u:min(1vw,.52dvh);font-family:DRBaloo,'Trebuchet MS',system-ui,sans-serif}
.uiSkin>.uiBg{z-index:-2}
body[data-ui]{background:#1d2a12 var(--bgm) 50% 30%/cover no-repeat fixed}
.uiKitBg{position:absolute;inset:0;overflow:hidden;background:#1d2a12 var(--bgm) 50% 30%/cover no-repeat}
.uiKitBg>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;max-width:none;display:block}
.uiKitBg:after{content:"";position:absolute;inset:0;background:radial-gradient(130% 80% at 50% 40%,#0000 55%,#1a0e0466 100%);pointer-events:none}
.kCol{position:relative;width:100%;max-width:calc(var(--u)*118);flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*2.6)}
.kHdr{width:100%;display:grid;grid-template-columns:calc(var(--u)*15) 1fr calc(var(--u)*15);align-items:start;flex:none}
.kBack{width:calc(var(--u)*15);height:calc(var(--u)*15);border:0;padding:0;margin:0;background:var(--k-round-back) center/contain no-repeat;cursor:pointer;filter:drop-shadow(0 2px 2px #0006);touch-action:manipulation}
.kLogo{justify-self:center;width:calc(var(--u)*62);aspect-ratio:540/330;background:var(--k-logo) center/contain no-repeat;filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*1.2) #0008);margin-top:calc(var(--u)*-1);pointer-events:none}
.kBack:active,.kB:active,.kDn:active{transform:translateY(2px) scale(.98)}
.kPlq{--ph:calc(var(--u)*17);flex:none;margin-top:calc(var(--u)*-3);height:var(--ph);min-width:calc(var(--u)*60);max-width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;border-style:solid;border-width:0;border-image-source:var(--k-plaque);border-image-slice:49.7% 21.7% fill;border-image-width:calc(var(--ph)/2) calc(var(--ph)*.72);border-image-repeat:stretch;padding:0 calc(var(--ph)*.62) calc(var(--ph)*.04);box-sizing:border-box}
.kT{font-family:DRLilita,'Trebuchet MS',sans-serif;font-weight:400;color:#ffe14a;letter-spacing:.01em;line-height:1;text-align:center;-webkit-text-stroke:calc(var(--u)*1.3) #5a2a06;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.7) 0 #5a2a06,0 calc(var(--u)*1.2) calc(var(--u)*1.4) #000a}
.kPlq .kT{font-size:calc(var(--u)*var(--fs,7.4));color:#9be84f;-webkit-text-stroke:calc(var(--u)*1.5) #1f3a08;text-shadow:0 calc(var(--u)*.8) 0 #1f3a08,0 calc(var(--u)*1.4) calc(var(--u)*1.6) #000b;white-space:nowrap}
.kPlq small{font:800 calc(var(--u)*3.2)/1.1 DRBaloo,sans-serif;color:#ffeccb;text-shadow:0 1px 0 #3b1a04;white-space:nowrap}
.kPanel{position:relative;width:100%;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;border-style:solid;border-width:0;border-image-source:var(--k-frame);border-image-slice:24.4%;border-image-width:calc(var(--u)*24);border-image-repeat:stretch;padding:calc(var(--u)*10) calc(var(--u)*9) calc(var(--u)*9);box-sizing:border-box}
.kPanel:before{content:"";position:absolute;inset:calc(var(--u)*5.5);z-index:-1;border-radius:calc(var(--u)*3);background:var(--k-inner) center/cover;box-shadow:inset 0 0 calc(var(--u)*6) #8a4b1366}
.kB{--bh:calc(var(--u)*17);position:relative;display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*3);min-height:var(--bh);border-style:solid;border-width:0;border-image-source:var(--k-btn-wood);border-image-slice:45% 15.6% fill;border-image-width:calc(var(--bh)*.45);border-image-repeat:stretch;background:none;cursor:pointer;padding:0 calc(var(--bh)*.4) calc(var(--bh)*.02);font:400 calc(var(--u)*7.2)/1 DRLilita,'Trebuchet MS',sans-serif;color:#fff;-webkit-text-stroke:calc(var(--u)*1.1) #0006;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.6) 0 #0005;white-space:nowrap;box-sizing:border-box;touch-action:manipulation;flex:none;margin:0}
.kB.g{border-image-source:var(--k-btn-green)}.kB.bl{border-image-source:var(--k-btn-blue)}.kB.o{border-image-source:var(--k-btn-orange)}.kB.p{border-image-source:var(--k-btn-purple)}.kB.r{border-image-source:var(--k-btn-red)}
.kB.s{border-image-source:var(--k-btn-stone);color:#5a2a06;-webkit-text-stroke:0;text-shadow:0 1px 0 #fff8}
.kB.off,.kB:disabled{filter:grayscale(.85) brightness(.85);opacity:.75}
.kB img{height:calc(var(--bh)*.95);margin:calc(var(--bh)*-.25) 0;filter:drop-shadow(0 2px 2px #0007);pointer-events:none}
.kB small{display:block;font:800 calc(var(--u)*3.6)/1.2 DRBaloo,sans-serif;-webkit-text-stroke:0;color:#fff;text-shadow:0 1px 0 #0008,0 0 4px #0006;white-space:normal}
.kBig{--bh:calc(var(--u)*24);width:100%;padding-left:calc(var(--bh)*1.06);padding-right:calc(var(--bh)*.3);font-size:calc(var(--u)*7.4);text-align:center;white-space:normal}
.kBig img{position:absolute;left:calc(var(--bh)*.08);top:50%;transform:translateY(-52%);height:calc(var(--bh)*1);width:calc(var(--bh)*.98);object-fit:contain;margin:0}
.kBig>span{display:block;line-height:1.05;flex:1;min-width:0}
.kBig .ie{position:absolute;left:calc(var(--bh)*.2);top:50%;transform:translateY(-52%);font-size:calc(var(--bh)*.55);-webkit-text-stroke:0;filter:drop-shadow(0 3px 2px #0007)}
.kTile{--th:calc(var(--u)*17);position:relative;display:flex;align-items:center;gap:calc(var(--u)*2);min-height:var(--th);border-style:solid;border-width:0;border-image-source:var(--k-tile);border-image-slice:30% 15% fill;border-image-width:calc(var(--th)*.3);border-image-repeat:stretch;padding:0 calc(var(--u)*3);box-sizing:border-box}
.kTile img{height:calc(var(--th)*.7);max-width:calc(var(--u)*12);object-fit:contain;flex:none;filter:drop-shadow(0 2px 2px #0008)}
.kTile>div{min-width:0;flex:1;display:flex;flex-direction:column;justify-content:center;min-height:calc(var(--th)*.66)}
.kTile .l{font:800 calc(var(--u)*3.1)/1.05 DRBaloo,sans-serif;color:#ffe9c4;text-shadow:0 1px 0 #2a1204}
.kTile .v{font:400 calc(var(--u)*7.2)/1 DRLilita,sans-serif;color:#ffd83a;-webkit-text-stroke:calc(var(--u)*1) #3a1a04;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.5) 0 #3a1a04;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kSub{font:400 calc(var(--u)*6)/1 DRLilita,sans-serif;color:#ffe14a;-webkit-text-stroke:calc(var(--u)*1) #5a2a06;paint-order:stroke fill;text-align:center;text-shadow:0 calc(var(--u)*.5) 0 #5a2a06}
.kTxt{font:600 calc(var(--u)*4.3)/1.3 DRBaloo,sans-serif;color:#4a2306;text-align:center}
.kG2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:calc(var(--u)*2);width:100%}
.kPanel .uiWinWrap{flex:1 1 0}
.kWinP{flex:0 1 auto;margin:auto 0;padding:calc(var(--u)*10.5) calc(var(--u)*10) calc(var(--u)*10)}
.kWinP .uiWinWrap{flex:none;display:block;container-type:normal;width:100%}
.kWinP .uiWin{display:block;margin:0 auto;width:min(100%,calc((100dvh - var(--u)*var(--chrome,92)) * var(--ar)))}
body[data-ui] #drLevelScreen>.uiSkin{position:absolute!important;inset:0}
.uiRkHead{position:absolute;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;pointer-events:none;gap:0}
.uiRkHead .kLogo{width:calc(var(--u)*42);margin:0}
.uiRkHead .kPlq{--ph:calc(var(--u)*14);margin-top:calc(var(--u)*-2.5);min-width:calc(var(--u)*56)}
body:not([data-ui]) .uiRkHead{display:none}
body[data-ui] #drFx .fxB{filter:none!important;inset:0!important;transform:none!important;background:#1d2a12 var(--bgm) 50% 30%/cover no-repeat!important}
.kPanel .uiWin{border-radius:calc(var(--u)*2.5);box-shadow:0 0 0 calc(var(--u)*.8) #6b351266,0 calc(var(--u)*1) calc(var(--u)*2) #0005}
.kHero{width:100%;flex:1 1 0;min-height:calc(var(--u)*30);border-radius:calc(var(--u)*5);background-repeat:no-repeat;-webkit-mask-image:linear-gradient(#000 70%,#0000);mask-image:linear-gradient(#000 70%,#0000)}
.kFoot{width:100%;flex:none}
/* Perfil */
.kPf{padding-top:calc(var(--u)*10);gap:0}
.pfHead{display:grid;grid-template-columns:calc(var(--u)*29) minmax(0,1fr);gap:calc(var(--u)*3);align-items:center;margin-bottom:calc(var(--u)*2)}
.pfAva{width:100%;aspect-ratio:1;border-radius:50%;overflow:visible;position:relative;box-shadow:0 0 0 calc(var(--u)*1.3) #e9a95a,0 0 0 calc(var(--u)*2.4) #6b3512,0 calc(var(--u)*1.5) calc(var(--u)*2) calc(var(--u)*2) #0006}
.pfAvc{position:absolute;inset:0;border-radius:50%;overflow:hidden}
.pfAvs{position:absolute;inset:0;transform:scale(1.1)}
.pfHat{position:absolute;left:-9.12%;top:-8.78%;width:119.9%;transform:scale(1.1);transform-origin:49.3% 123.4%;pointer-events:none;z-index:3;filter:drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1) #0005)}
.pfAvs img{position:absolute;display:block;pointer-events:none}
.pfAvs .base{inset:0;width:100%;height:100%}
.pfAvs .hand{left:66.2%;top:45.9%;width:31.1%}
.pfAvs .bl{inset:0;width:100%;height:100%;opacity:0}
.pfAvs .b1{animation:kBl1 4.6s infinite}.pfAvs .b2{animation:kBl2 4.6s infinite}
@keyframes kBl1{0%,90%{opacity:0}90.5%,92%{opacity:1}92.5%,94.5%{opacity:0}95%,96.5%{opacity:1}97%,100%{opacity:0}}
@keyframes kBl2{0%,92%{opacity:0}92.5%,94.5%{opacity:1}95%,100%{opacity:0}}
.pfNm{display:flex;flex-direction:column;gap:calc(var(--u)*2);min-width:0}
.pfName{--th:calc(var(--u)*13)}
.pfName .v{font-size:calc(var(--u)*6.2);flex:1;min-width:0}
.pfPen{width:calc(var(--u)*10);height:calc(var(--u)*10);border-radius:50%;border:0;flex:none;padding:0;background:radial-gradient(circle at 35% 30%,#ffe27a,#f5a516 60%,#b86a08);box-shadow:inset 0 -3px 0 #0003,0 3px 4px #0006;font-size:calc(var(--u)*5);cursor:pointer}
.pfAlan{--bh:calc(var(--u)*13.5);font-size:calc(var(--u)*5.2);padding:0 calc(var(--bh)*.4)}
.pfSt{gap:calc(var(--u)*1.6)}.pfSt .kTile{--th:calc(var(--u)*14.5)}
.pfCo{grid-column:1/3;justify-self:center;width:70%}
.pfSec{margin:calc(var(--u)*2.4) 0 calc(var(--u)*1)}
.pfDn{display:grid;grid-template-columns:repeat(5,1fr);gap:calc(var(--u)*1.4)}
.kDn{position:relative;border:0;padding:0;background:none;cursor:pointer;touch-action:manipulation}
.kDn img{width:100%;display:block;border-radius:9% / 7%;filter:drop-shadow(0 2px 2px #0007);pointer-events:none}
.kDn .dnL{position:absolute;left:2%;right:2%;bottom:1%;height:22%;display:flex;align-items:center;justify-content:center;border-style:solid;border-width:0;border-image-source:var(--k-btn-wood);border-image-slice:45% 15.6% fill;border-image-width:calc(var(--u)*4.4);border-image-repeat:stretch;font:400 calc(var(--u)*4.7)/1 DRLilita,sans-serif;color:#fff;-webkit-text-stroke:calc(var(--u)*.9) #0006;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.4) 0 #0005;white-space:nowrap;pointer-events:none;padding:0 0 calc(var(--u)*.6)}
.kDn.lk .dnL{filter:grayscale(1) brightness(.7)}
.kDn.lk img{filter:grayscale(1) brightness(.55) drop-shadow(0 2px 2px #0007)}
.kDn.lk:after{content:"";position:absolute;left:30%;top:28%;width:40%;aspect-ratio:1;background:var(--k-lock) center/contain no-repeat}
.kDn.sel:after{content:"";position:absolute;right:-6%;top:-6%;width:38%;aspect-ratio:1;background:var(--k-check) center/contain no-repeat}
.kFoot .kB{--bh:calc(var(--u)*16);font-size:calc(var(--u)*6)}.kFoot .kB img{height:calc(var(--bh)*.85)}
body[data-ui] #drAlanBtn{visibility:hidden!important}
/* Colección */
.kList{width:100%;display:flex;flex-direction:column;gap:calc(var(--u)*6);margin:auto 0}
/* Online / red local / competir (hub de texto) con el mismo kit */
body[data-ui] #drCompHub{background:#1d2a12 var(--bgm) 50% 30%/cover no-repeat;backdrop-filter:none;-webkit-backdrop-filter:none;flex-direction:column;justify-content:flex-start;gap:calc(var(--u)*1);padding:max(env(safe-area-inset-top),calc(var(--u)*3)) calc(var(--u)*3) max(env(safe-area-inset-bottom),calc(var(--u)*3));--u:min(1vw,.52dvh);font-family:DRBaloo,'Trebuchet MS',sans-serif}
body[data-ui] #drCompHub>.kLogo{flex:none;width:calc(var(--u)*56);margin:0}
body[data-ui] #drCompHub .drnCard{position:relative;width:min(100%,calc(var(--u)*118));max-height:none;flex:0 1 auto;min-height:0;overflow:auto;background:none;border-style:solid;border-color:transparent;border-width:0;border-radius:0;border-image-source:var(--k-frame);border-image-slice:24.4%;border-image-width:calc(var(--u)*24);border-image-repeat:stretch;padding:calc(var(--u)*9) calc(var(--u)*9) calc(var(--u)*9);box-shadow:none;color:#4a2306;isolation:isolate}
body[data-ui] #drCompHub .drnCard:before{content:"";position:absolute;inset:calc(var(--u)*5.5);z-index:-1;border-radius:calc(var(--u)*3);background:var(--k-inner) center/cover}
body[data-ui] #drCompHub h2{font:400 calc(var(--u)*8)/1 DRLilita,'Trebuchet MS',sans-serif;color:#9be84f;-webkit-text-stroke:calc(var(--u)*1.4) #1f3a08;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.8) 0 #1f3a08;margin:0 0 calc(var(--u)*2)}
body[data-ui] #drCompHub h3{font-family:DRLilita,sans-serif;font-weight:400;color:#b4560c!important;text-shadow:none}
body[data-ui] #drCompHub p,body[data-ui] #drCompHub label{color:#4a2306;font-weight:600;font-size:calc(var(--u)*4)}
body[data-ui] #drCompHub label{font-weight:800}
body[data-ui] #drCompHub button,body[data-ui] #drCompResult button{--bh:calc(var(--u)*14);min-height:var(--bh);border-style:solid;border-width:0;border-radius:0;border-image-source:var(--k-btn-orange);border-image-slice:45% 15.6% fill;border-image-width:calc(var(--bh)*.45);border-image-repeat:stretch;background:none;padding:0 calc(var(--bh)*.55) calc(var(--bh)*.06);font:400 calc(var(--u)*5)/1.05 DRLilita,'Trebuchet MS',sans-serif;color:#fff;-webkit-text-stroke:calc(var(--u)*.9) #0006;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.5) 0 #0005;box-shadow:none}
body[data-ui] #drCompHub button.blue{border-image-source:var(--k-btn-blue)}
body[data-ui] #drCompHub button.alt,body[data-ui] #drCompResult button.alt{border-image-source:var(--k-btn-green)}
body[data-ui] #drCompHub .drnBack{border-image-source:var(--k-btn-wood)!important;background:none!important;color:#fff!important}
body[data-ui] #drCompHub #drnOnlineStart{border-image-source:var(--k-btn-green)}
body[data-ui] #drCompHub .drnStatus{background:#6b351222;border:calc(var(--u)*.5) solid #a0622a66;color:#4a2306;font-weight:700;font-size:calc(var(--u)*3.8)}
body[data-ui] #drCompHub input,body[data-ui] #drCompHub select,body[data-ui] #drCompHub textarea{border:calc(var(--u)*.6) solid #a0622a;background:#fff7e2;color:#3a1f08;border-radius:calc(var(--u)*2.4)}
body[data-ui] #drCompHub #drnLanHostPane,body[data-ui] #drCompHub #drnLanGuestPane{border-color:#a0622a88;background:#fff3}
/* Mundos y Ranking: fondo nítido + logo (sin desenfoque) */
body[data-ui] #drLevelScreen>.wBlur,body[data-ui] #drRank #rkBg{filter:none!important;inset:0!important;background:#1d2a12 var(--bgm) 50% 30%/cover no-repeat!important}
body[data-ui] .uiTopLogo{position:absolute;left:50%;top:max(env(safe-area-inset-top),calc(var(--u)*1.5));transform:translateX(-50%);z-index:40;--u:min(1vw,.52dvh);width:calc(var(--u)*36)}
@media (orientation:landscape) and (min-aspect-ratio:4/3){.uiSkin,body[data-ui] #drCompHub{--u:min(.5vw,.36dvh)}}
`;document.head.appendChild(cssKit);

/* ---- animaciones del inicio (13-dic): logo con vida, botones que respiran ---- */
const cssAn=document.createElement("style");cssAn.id="drUIAnimCSS";cssAn.textContent=`
.uiLogo{position:absolute;pointer-events:none;animation:lgIn 1.15s cubic-bezier(.2,1.4,.4,1) both;transform-origin:50% 62%}
.uiLogo .lgF{position:absolute;inset:0;animation:lgFloat 4.4s ease-in-out 1.2s infinite;transform-origin:50% 60%}
.uiLogo .lgI{position:absolute;inset:0;width:100%;height:100%;display:block;transform-origin:50% 70%;animation:lgJelly 6.2s ease-in-out 2.2s infinite;filter:drop-shadow(0 .6em .5em #0005)}
.uiLogo .lgS{position:absolute;inset:0;overflow:hidden;-webkit-mask:var(--uiSignMask) center/100% 100% no-repeat;mask:var(--uiSignMask) center/100% 100% no-repeat}
.uiLogo .lgS:after{content:"";position:absolute;top:-10%;bottom:-10%;width:34%;left:-50%;background:linear-gradient(100deg,#fff0 0,#fffb 50%,#fff0 100%);transform:skewX(-16deg);animation:lgShine 5.2s ease-in-out 1.6s infinite}
.uiLogo .lgK{position:absolute;color:#fff6b8;font-size:2.4em;text-shadow:0 0 .4em #ffe36a,0 0 .9em #ffc928;opacity:0;animation:lgTw 3.1s ease-in-out infinite;line-height:1}
.uiLogo .k1{left:6%;top:12%}.uiLogo .k2{right:5%;top:6%;animation-delay:-1s;font-size:1.8em}.uiLogo .k3{left:44%;top:-4%;animation-delay:-2s;font-size:1.5em}.uiLogo .k4{right:14%;bottom:18%;animation-delay:-.5s;font-size:1.6em}
@keyframes lgIn{0%{transform:translateY(-55%) scale(.25) rotate(-10deg);opacity:0}55%{transform:translateY(4%) scale(1.1) rotate(2.5deg);opacity:1}75%{transform:translateY(-1%) scale(.96) rotate(-1deg)}100%{transform:none;opacity:1}}
@keyframes lgFloat{0%,100%{transform:translateY(0) rotate(-.7deg)}50%{transform:translateY(-2.2%) rotate(.7deg)}}
@keyframes lgJelly{0%,86%,100%{transform:scale(1,1)}89%{transform:scale(1.06,.93)}92%{transform:scale(.95,1.07)}95%{transform:scale(1.03,.98)}97.5%{transform:scale(.99,1.01)}}
@keyframes lgShine{0%,55%{left:-50%}85%,100%{left:130%}}
@keyframes lgTw{0%,100%{opacity:0;transform:scale(.3) rotate(0)}45%{opacity:1;transform:scale(1) rotate(25deg)}70%{opacity:0;transform:scale(.4) rotate(50deg)}}
.uiSpr>img{animation:spBob 3.6s ease-in-out infinite;animation-delay:calc(var(--i,0)*-.7s);transform-origin:50% 60%}
.uiSpr[aria-label="Carrera rápida"]>img{animation:spPulse 1.5s ease-in-out infinite;filter:drop-shadow(0 0 .5em #ffd23ccc)}
.uiSpr[aria-label="Modo Historia"]>img,.uiSpr[aria-label="Competir"]>img{animation-duration:3s}
.uiSpr.pop>img{animation:spJelly .5s cubic-bezier(.3,1.6,.5,1)!important}
.uiSpr:active{animation:none}
@keyframes spBob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-2.2%) scale(1.03)}}
@keyframes spPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes spJelly{0%{transform:scale(1)}30%{transform:scale(1.14,.88)}55%{transform:scale(.92,1.1)}80%{transform:scale(1.04,.98)}100%{transform:scale(1)}}
.uiSm{animation:spBob 3.4s ease-in-out infinite}
.uiHsel{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1em;border:0;padding:0;cursor:pointer;color:#fff;font:800 1em/1.05 DRBaloo,'Trebuchet MS',sans-serif;border-radius:22%;background:linear-gradient(#6b3d16cc,#3a1f08cc);box-shadow:0 0 0 .08em #e9b05a,0 .12em .3em #000a;text-shadow:0 1px 0 #000a;touch-action:manipulation}
.uiHsel i{font-style:normal;font-size:2.1em;animation:spBob 2.6s ease-in-out infinite}
.uiHsel span{font-size:.46em;max-width:96%;text-align:center;padding:0 .2em}
.uiHsel.on{background:linear-gradient(#8fe04acc,#2c8216cc)}
.uiHsel:active{transform:scale(.94)}
.kLogo{animation:lgFloat 4.6s ease-in-out infinite;position:relative}
.kLogo:after{content:"";position:absolute;inset:0;-webkit-mask:var(--k-logo) center/contain no-repeat;mask:var(--k-logo) center/contain no-repeat;background:linear-gradient(100deg,#fff0 35%,#fffa 50%,#fff0 65%) -160% 0/60% 100% no-repeat;animation:kLgShine 5.8s ease-in-out 1s infinite}
@keyframes kLgShine{0%,60%{background-position:-160% 0}90%,100%{background-position:260% 0}}
.kB:not(.s):not(.off){animation:kBreath 3.4s ease-in-out infinite}
.kB:nth-child(2){animation-delay:-1.1s}.kB:nth-child(3){animation-delay:-2.2s}
.kB:active,.kBack:active,.kDn:active{animation:none}
.kBack{animation:kBreath 4s ease-in-out infinite}
@keyframes kBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}
@media(prefers-reduced-motion:reduce){.uiLogo,.uiLogo *,.uiSpr>img,.uiSm,.kLogo,.kLogo:after,.kB,.kBack,.uiHsel i{animation:none!important}}
/* ---- Perfil: tabla más arriba y dinosaurios mucho más grandes (13-dic) ---- */
.kPf{margin-top:calc(var(--u)*-6);padding-top:calc(var(--u)*9.5)}
.pfHead{grid-template-columns:calc(var(--u)*25) minmax(0,1fr);margin-bottom:calc(var(--u)*1.4)}
.pfName{--th:calc(var(--u)*11)}.pfName .v{font-size:calc(var(--u)*5.6)}
.pfPen{width:calc(var(--u)*8.4);height:calc(var(--u)*8.4);font-size:calc(var(--u)*4.2)}
.pfAlan{--bh:calc(var(--u)*11.5);font-size:calc(var(--u)*4.6)}
.kG2.pfSt{grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--u)*1.2)}
.pfSt .kTile{--th:calc(var(--u)*11.4);padding:0 calc(var(--u)*1.2);gap:calc(var(--u)*.9)}
.pfSt .kTile img{height:calc(var(--th)*.66);max-width:calc(var(--u)*7.4)}
.pfSt .kTile .l{font-size:calc(var(--u)*2.5);line-height:1}
.pfSt .kTile .v{font-size:calc(var(--u)*5.2)}
.pfSt .pfCo{grid-column:1/4;justify-self:center;width:46%}
.pfSec{margin:calc(var(--u)*1.6) 0 calc(var(--u)*.8);font-size:calc(var(--u)*5)}
.pfDn{grid-template-columns:repeat(6,1fr);gap:calc(var(--u)*1.2) calc(var(--u)*1.4);flex:1;align-content:center}
.pfDn .kDn{grid-column:span 2}.pfDn .kDn:nth-child(4){grid-column:2/4}.pfDn .kDn:nth-child(5){grid-column:4/6}
.pfDn .kDn img{transition:transform .2s}.pfDn .kDn:active img{transform:scale(.95)}


/* ---- Bitácora, piezas, mascotas, accesorios (13-dic) ---- */
.kBt{margin-top:calc(var(--u)*-5);padding:calc(var(--u)*9.5) calc(var(--u)*7) calc(var(--u)*6.5);gap:calc(var(--u)*1.2);justify-content:space-between;overflow:hidden}
.kBt .kSub{font-size:calc(var(--u)*5.2)}
.kBt .pfDn{flex:none;gap:calc(var(--u)*1.2) calc(var(--u)*1.2)}
.kDn .bdSt{position:absolute;left:0;right:0;top:56%;text-align:center;font:800 calc(var(--u)*3)/1 DRBaloo,sans-serif;color:#fff;text-shadow:0 1px 2px #000,0 0 4px #000;pointer-events:none}
.bfG{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:calc(var(--u)*1.2);flex:none}
.bfI{position:relative;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.3);border:calc(var(--u)*.5) solid #a0622a;border-radius:calc(var(--u)*2.2);padding:calc(var(--u)*1) calc(var(--u)*.6) calc(var(--u)*.8);background:linear-gradient(#fff0c2,#e6bd68);box-shadow:inset 0 1px 0 #fff9,0 calc(var(--u)*.5) 0 #7a4410;cursor:pointer;touch-action:manipulation}
.bfI img{width:100%;aspect-ratio:1;object-fit:contain;display:block}
.bfI span{font:800 calc(var(--u)*2.6)/1 DRBaloo,sans-serif;color:#5a2a06;white-space:nowrap}
.bfI i{display:none;position:absolute;left:0;right:0;top:22%;text-align:center;font-style:normal;font-size:calc(var(--u)*6);filter:drop-shadow(0 1px 2px #000a)}
.bfI.lk img{filter:brightness(0) opacity(.5)}.bfI.lk i{display:block}.bfI:active{transform:translateY(2px)}
.bfFoot{--th:calc(var(--u)*11);width:100%;flex:none;margin-top:calc(var(--u)*.5)}.bfFoot>div{align-items:center}.bfFoot .l{font-size:calc(var(--u)*3.8);text-align:center}
.bfM{position:absolute;inset:0;z-index:60;background:#000b;display:grid;place-items:center;animation:bfIn .22s ease-out;padding:calc(var(--u)*3)}
@keyframes bfIn{from{opacity:0}to{opacity:1}}
.bfCard{width:min(94%,calc(var(--u)*108));flex:none!important;min-height:0;max-height:94%;overflow:auto;align-items:center;text-align:center;gap:calc(var(--u)*1.6);padding:calc(var(--u)*11) calc(var(--u)*15) calc(var(--u)*9);animation:bfPop .3s cubic-bezier(.2,1.5,.4,1)}
@keyframes bfPop{from{transform:scale(.7)}to{transform:scale(1)}}
.bfBig{position:relative;width:68%;aspect-ratio:1;max-height:40dvh;display:grid;place-items:center;padding:calc(var(--u)*2);box-sizing:border-box;border-radius:calc(var(--u)*3);background:radial-gradient(#fffbe8,#ecca7c);box-shadow:inset 0 0 0 calc(var(--u)*.8) #a0622a,0 calc(var(--u)*.8) calc(var(--u)*2) #0005}
.bfBig img{max-width:100%;max-height:100%;object-fit:contain;display:block;filter:drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1) #0005)}
.bfBig img[src^="data:image/webp"]{border-radius:calc(var(--u)*2)}.bfBig.lk img{filter:brightness(0) opacity(.45)}.bfBig i{position:absolute;font-style:normal;font-size:calc(var(--u)*16);filter:drop-shadow(0 2px 3px #000a)}
.bfCard .kSub{font-size:calc(var(--u)*6.6)}.bfCard .kTxt{font-size:calc(var(--u)*4.2)}
.bfBar{display:flex;gap:calc(var(--u)*2);width:100%;justify-content:center;margin-top:calc(var(--u)*1)}.bfBar.col{flex-direction:column}.bfBar.col .kB{flex:none;width:100%;white-space:normal;text-align:center;line-height:1.05}.bfBar .kB{flex:1;--bh:calc(var(--u)*13.5);font-size:calc(var(--u)*5)}
.kGp{margin-top:calc(var(--u)*-5);padding:calc(var(--u)*9.5) calc(var(--u)*6) calc(var(--u)*6.5);overflow:hidden}
.kGg{flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:calc(var(--u)*2);align-content:space-evenly;padding:calc(var(--u)*.6)}
.kGg::-webkit-scrollbar{display:none}
.kG{position:relative;border:0;padding:0;margin:0;border-radius:calc(var(--u)*2.6);overflow:hidden;background:#3a1a06;box-shadow:0 calc(var(--u)*.5) calc(var(--u)*1.2) #0006,0 0 0 calc(var(--u)*.55) #6b3512;cursor:pointer;touch-action:manipulation;display:block}
.kG .kCr{display:block;width:100%;max-width:100%;max-height:none}
.kG.lk .kCr{filter:grayscale(.85) brightness(.5)}
.kG .kGl{display:none;position:absolute;left:0;right:0;top:34%;text-align:center;font-style:normal;font-size:calc(var(--u)*9);filter:drop-shadow(0 2px 3px #000)}
.kG.lk .kGl{display:block}
.kG .kGq{position:absolute;right:calc(var(--u)*1);top:calc(var(--u)*1);width:calc(var(--u)*6.4);height:calc(var(--u)*6.4);border-radius:50%;display:grid;place-items:center;font:900 calc(var(--u)*4)/1 sans-serif;color:#fff;background:#4f9a14;border:calc(var(--u)*.5) solid #2f5e0a;box-shadow:0 2px 0 #2f5e0a}
.kG.lk .kGq{display:none}
.kG .kGn{position:absolute;left:1.5%;right:1.5%;bottom:0;height:30%;padding:0 2%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;border-radius:calc(var(--u)*1.6);background:linear-gradient(#9a5a26,#6a3410);box-shadow:inset 0 0 0 calc(var(--u)*.4) #c98a3a;color:#fff;font:400 calc(var(--u)*3.1)/1 DRLilita,sans-serif;text-shadow:0 1px 0 #3a1706}
#aPiezas .kG .kGl,#aMascotas .kG .kGl{top:18%;font-size:calc(var(--u)*8)}
#aPiezas .kG .kGn{height:35%;font-size:calc(var(--u)*2.9)}
@media (min-aspect-ratio:53/100){body[data-ui] #aBitacora .pfDn{grid-template-columns:repeat(5,1fr)!important;grid-template-rows:1fr!important;flex:none!important;height:calc(var(--u)*25)}body[data-ui] #aBitacora .pfDn .kDn{grid-column:auto!important}}
.kInf{flex:none;width:100%;display:grid;grid-template-columns:1fr auto;gap:calc(var(--u)*2);align-items:center;box-sizing:border-box;margin:0 0 calc(var(--u)*2);padding:calc(var(--u)*1.8) calc(var(--u)*2.4);border-radius:calc(var(--u)*3);background:#fff6dcd9;box-shadow:inset 0 0 0 calc(var(--u)*.5) #c98a3a;color:#4a2306;font:700 calc(var(--u)*3.5)/1.2 DRBaloo,sans-serif}.kInf .kB{--bh:calc(var(--u)*10);font-size:calc(var(--u)*3.9);padding:0 calc(var(--u)*3)}
.kG .kGe{display:none;position:absolute;left:0;right:0;top:0;text-align:center;font:400 calc(var(--u)*3)/1 DRLilita,sans-serif;color:#fff;background:linear-gradient(#f5a516,#c97a08);padding:calc(var(--u)*.8) 0;text-decoration:none}
.kG.eq .kGe{display:block}
.kG:active{transform:scale(.97)}

.wBoard{flex:1 1 auto;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;margin-top:calc(var(--u)*-2)}
.wBoard .uiWinWrap{flex:none;display:block;container-type:normal;width:100%}
.wBoard .uiWin{display:block;margin:0 auto;border-radius:0;box-shadow:none;width:min(100%,calc((100dvh - var(--u)*58) * var(--ar)))}

/* Ranking (13-dic): sin la imagen de fondo antigua; se conservan las pestañas SOLO / RED LOCAL / ONLINE */
body[data-ui] #drRank{background:#1d2a12 var(--bgm) 50% 30%/cover no-repeat}
body[data-ui] #drRank #rkSlices,body[data-ui] #drRank #rkBg{display:none}
body[data-ui] #drRank .rkTab{border-radius:calc(var(--u)*34);box-shadow:0 calc(var(--u)*4) calc(var(--u)*8) #0008,0 0 0 calc(var(--u)*2) #6b3512}
body[data-ui] #drRank #rkPanel{background:linear-gradient(#4a1c02,#3a1401);border-radius:calc(var(--u)*8);z-index:1}
body[data-ui] #drRank #rkBody{top:calc(var(--u)*66)}
.rkFrame{position:absolute;pointer-events:none;border-style:solid;border-width:0;border-image-source:var(--k-frame);border-image-slice:24.4%;border-image-width:calc(var(--u)*30);border-image-repeat:stretch;z-index:0}
.rkFrame:before{content:"";position:absolute;inset:calc(var(--u)*8);z-index:-1;background:var(--k-inner) center/cover;border-radius:calc(var(--u)*6)}
.rkHd{position:absolute;left:0;right:0;top:0;height:calc(var(--u)*64);display:grid;grid-template-columns:calc(var(--u)*94) calc(var(--u)*254) calc(var(--u)*120) calc(var(--u)*155) calc(var(--u)*113);align-items:center;text-align:center;font:400 calc(var(--u)*23)/1 DRLilita,sans-serif;color:#ffe9b8;text-shadow:0 calc(var(--u)*2) 0 #2a0f02;border-bottom:calc(var(--u)*3) solid #a0622a;background:linear-gradient(#6b2f08,#4a1c02);border-radius:calc(var(--u)*8) calc(var(--u)*8) 0 0}
.rkHd .two{font-size:calc(var(--u)*17);line-height:1.05}
body[data-ui] #drRank #rkBack{background:none;border-style:solid;border-width:0;border-radius:0;border-image:var(--k-btn-green) 45% 15.6% fill/calc(var(--u)*56) stretch;display:flex;align-items:center;justify-content:center;font:400 calc(var(--u)*50)/1 DRLilita,sans-serif;color:#fff;-webkit-text-stroke:calc(var(--u)*3) #1d5a0e;paint-order:stroke fill;text-shadow:0 calc(var(--u)*3) 0 #1d5a0e}
body[data-ui] #drRank #rkBack:after{content:"⬅ Volver"}
body[data-ui] #drRank #rkBack:active{background:none;box-shadow:none;transform:translateY(2px)}
body[data-ui] #drRank #rkFoot{color:#ffe9b8;font-weight:800;text-shadow:0 1px 2px #000,0 0 4px #000;z-index:2}
`;document.head.appendChild(cssAn);
const cssV2=document.createElement("style");cssV2.id="drUIV2CSS";cssV2.textContent=`
/* botones "mordidos" y fósiles: a cada botón le falta un trocito (mordisco) en una esquina distinta */
.kB:not(.s):not(:has(img)):not(.noBite){--b1:calc(var(--u)*5.4);--b2:calc(var(--u)*2.9);
 -webkit-mask:radial-gradient(circle at 100% 0,#0000 var(--b1),#000 calc(var(--b1) + .6px)),radial-gradient(circle at calc(100% - var(--b1)*1.5) -4%,#0000 var(--b2),#000 calc(var(--b2) + .6px)),radial-gradient(circle at 101% calc(var(--b1)*1.55),#0000 var(--b2),#000 calc(var(--b2) + .6px));
 -webkit-mask-composite:source-in,source-in,source-in;
 mask:radial-gradient(circle at 100% 0,#0000 var(--b1),#000 calc(var(--b1) + .6px)),radial-gradient(circle at calc(100% - var(--b1)*1.5) -4%,#0000 var(--b2),#000 calc(var(--b2) + .6px)),radial-gradient(circle at 101% calc(var(--b1)*1.55),#0000 var(--b2),#000 calc(var(--b2) + .6px));
 mask-composite:intersect}
.kB:nth-of-type(even):not(.s):not(:has(img)):not(.noBite){
 -webkit-mask:radial-gradient(circle at 0 100%,#0000 var(--b1),#000 calc(var(--b1) + .6px)),radial-gradient(circle at calc(var(--b1)*1.5) 104%,#0000 var(--b2),#000 calc(var(--b2) + .6px)),radial-gradient(circle at -1% calc(100% - var(--b1)*1.55),#0000 var(--b2),#000 calc(var(--b2) + .6px));
 -webkit-mask-composite:source-in,source-in,source-in;
 mask:radial-gradient(circle at 0 100%,#0000 var(--b1),#000 calc(var(--b1) + .6px)),radial-gradient(circle at calc(var(--b1)*1.5) 104%,#0000 var(--b2),#000 calc(var(--b2) + .6px)),radial-gradient(circle at -1% calc(100% - var(--b1)*1.55),#0000 var(--b2),#000 calc(var(--b2) + .6px));
 mask-composite:intersect}
.kB.hard{filter:hue-rotate(-14deg) saturate(1.1)}
.kBig .ie svg{width:calc(var(--bh)*.62);height:calc(var(--bh)*.62);display:block;filter:drop-shadow(0 3px 2px #0007)}
/* recortes de los dinos (2,5D) */
.cutS{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center}
.cutS .cw{position:relative;height:100%;max-width:100%;aspect-ratio:var(--ar);animation:cutBob 3.6s ease-in-out infinite;transform-origin:50% 90%}
.cutS .cw>img,.cutS .cw>.cp{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 calc(var(--u)*1.2) calc(var(--u)*1.6) #0008)}
@keyframes cutBob{0%,100%{transform:translateY(0) rotate(-.7deg) scale(1)}50%{transform:translateY(calc(var(--u)*-1.4)) rotate(.7deg) scale(1.012)}}
.cutS .cp.l{clip-path:inset(0 48.5% 0 0);animation:cutL 3.3s ease-in-out infinite;transform-origin:30% 95%}
.cutS .cp.r{clip-path:inset(0 0 0 51.5%);animation:cutR 3.9s ease-in-out infinite;transform-origin:75% 95%}
@keyframes cutL{0%,100%{transform:rotate(-1.2deg) translateY(0)}50%{transform:rotate(1.4deg) translateY(calc(var(--u)*-1.4))}}
@keyframes cutR{0%,100%{transform:rotate(1.2deg) translateY(calc(var(--u)*-1))}50%{transform:rotate(-1.4deg) translateY(calc(var(--u)*.6))}}
.cutS .lid{position:absolute;border-radius:50%;transform:scaleY(0);transform-origin:50% 0;animation:cutBl 4.2s infinite;pointer-events:none}
.cutS .lid.k{background:radial-gradient(#f7c49c,#e69a6c);animation-delay:.6s}.cutS .lid.d{background:radial-gradient(#ff9a3a,#e8571a);animation-delay:2.3s;animation-duration:5.1s}
@keyframes cutBl{0%,92%,100%{transform:scaleY(0)}95%,97%{transform:scaleY(1)}}
.cutS .gl{position:absolute;left:30%;top:6%;width:12%;aspect-ratio:1;background:radial-gradient(#fff,#fff0 70%);border-radius:50%;animation:cutGl 2.6s ease-in-out infinite}
@keyframes cutGl{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:.9;transform:scale(1)}}
/* pausa */
body[data-ui] #pz>*:not(.uiSkin){visibility:hidden!important}
body[data-ui] #pz>.uiSkin{background:linear-gradient(#0a1a0a55,#0a1a0a77),#1d2a12 var(--bgm) 50% 30%/cover no-repeat!important}
body[data-ui] #pz#pz#pz#pz .uiSkin .kB{min-width:0!important;min-height:var(--bh)!important;border-radius:0!important;border-style:solid!important;border-width:0!important;background:none!important;border-image-source:var(--k-btn-wood)!important;border-image-slice:45% 15.6% fill!important;border-image-width:calc(var(--bh)*.45)!important;border-image-repeat:stretch!important;padding:0 calc(var(--bh)*.4) calc(var(--bh)*.02)!important;color:#fff!important;font-family:DRLilita,'Trebuchet MS',sans-serif!important;font-weight:400!important;-webkit-text-stroke:calc(var(--u)*1.1) #0006!important;text-shadow:0 calc(var(--u)*.6) 0 #0005!important}
body[data-ui] #pz#pz#pz#pz .uiSkin .kB.g{border-image-source:var(--k-btn-green)!important}body[data-ui] #pz#pz#pz#pz .uiSkin .kB.o{border-image-source:var(--k-btn-orange)!important}body[data-ui] #pz#pz#pz#pz .uiSkin .kB.bl{border-image-source:var(--k-btn-blue)!important}
body[data-ui] #pz#pz#pz#pz .uiSkin .kB::before,body[data-ui] #pz#pz#pz#pz .uiSkin .kB::after{content:none!important}
body[data-ui] #pz#pz#pz#pz .uiSkin .kB{width:100%!important;height:auto!important;position:relative!important;margin:0!important;inset:auto!important;transform:none!important;float:none!important}
.uiPzP{align-items:center;gap:calc(var(--u)*3.2);flex:0 1 auto!important;padding:calc(var(--u)*9) calc(var(--u)*9) calc(var(--u)*8)!important}
/* config: recuadro Bajo / Medio / Alto */
body[data-ui] #dr2Settings{background:var(--k-inner) center/cover;color:#4a2306;border:solid transparent;border-width:0;border-radius:0;border-image-source:var(--k-frame);border-image-slice:24.4%;border-image-width:26px;border-image-repeat:stretch;padding:22px 22px 18px;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;background-clip:padding-box;font-family:DRBaloo,system-ui,sans-serif;width:min(380px,calc(100vw - 14px))}
body[data-ui] #dr2Settings .dr2Head{background:none;border-bottom:0;margin:-8px -6px 6px;padding:4px 6px}
body[data-ui] #dr2Settings h2{font:400 22px/1 DRLilita,sans-serif;color:#9be84f;-webkit-text-stroke:1.2px #1f3a08;paint-order:stroke fill;text-shadow:0 2px 0 #1f3a08}
body[data-ui] #dr2Settings .dr2Close{border:0;background:var(--k-round-back) center/contain no-repeat;width:36px;height:36px;color:transparent;padding:0}
body[data-ui] #dr2Settings .dr2Group{background:#fff3;border:2px solid #b8812f55;border-radius:14px}
body[data-ui] #dr2Settings h3{font:400 15px/1 DRLilita,sans-serif;color:#b4560c;letter-spacing:.02em;text-transform:none}
body[data-ui] #dr2Settings .dr2Sub,body[data-ui] #dr2Settings .dr2Note,body[data-ui] #dr2Settings .dr2Label{color:#5a3210}
body[data-ui] #drQRow{gap:7px!important}
body[data-ui] #drQRow button{flex:1;position:relative;min-height:62px;padding:8px 4px 10px;border:0;border-style:solid;border-width:0;background:none;border-image-source:var(--k-btn-wood);border-image-slice:45% 15.6% fill;border-image-width:22px;border-image-repeat:stretch;color:#fff;font:400 17px/1 DRLilita,sans-serif;-webkit-text-stroke:1.1px #0006;paint-order:stroke fill;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .15s,filter .15s}
body[data-ui] #drQRow button:before{font-size:22px;-webkit-text-stroke:0;filter:drop-shadow(0 2px 1px #0008)}
body[data-ui] #drQRow button[data-drq=bajo]:before{content:"🌱"}
body[data-ui] #drQRow button[data-drq=medio]:before{content:"🦴"}
body[data-ui] #drQRow button[data-drq=alto]:before{content:"🦖"}
body[data-ui] #drQRow button.on{border-image-source:var(--k-btn-green);transform:translateY(-3px) scale(1.05);filter:drop-shadow(0 0 7px #bdf26a)}
body[data-ui] #drQRow button:not(.on){filter:saturate(.8) brightness(.92)}
body[data-ui] #drAdvRow button{border:0;border-style:solid;border-width:0;border-image-source:var(--k-btn-stone);border-image-slice:45% 15.6% fill;border-image-width:20px;border-image-repeat:stretch;background:none;color:#5a2a06;font:400 14px/1 DRLilita,sans-serif;padding:10px 6px 12px;flex:1}
body[data-ui] #dr2Settings .dr2Actions button,body[data-ui] #dr2QualityTest{border:0;border-style:solid;border-width:0;border-image-source:var(--k-btn-green);border-image-slice:45% 15.6% fill;border-image-width:20px;border-image-repeat:stretch;background:none!important;color:#fff!important;font:400 14px/1 DRLilita,sans-serif;-webkit-text-stroke:.8px #0006;paint-order:stroke fill;padding:10px 8px 12px}

/* Competir local (lobby/resultado): mismo kit que el resto */
body[data-ui] #drL2Lobby,body[data-ui] #drL2Res{--u:min(1vw,.52dvh);font-family:DRBaloo,'Trebuchet MS',sans-serif;font-weight:800}
body[data-ui] #drL2Lobby{background:#2a1608 var(--bgm) 50% 30%/cover!important}
body[data-ui] #drL2Res{background:#080400b0}
body[data-ui] #drL2Lobby .l2bg{display:none}
body[data-ui] #drL2Lobby>.kLogo{flex:none;width:calc(var(--u)*56);margin:calc(var(--u)*2) auto 0;position:relative;z-index:2}
body[data-ui] .l2h{background:none;border:0;box-shadow:none;padding:calc(var(--u)*1.5) calc(var(--u)*3)}
body[data-ui] .l2h h1.l2t{font:400 calc(var(--u)*8)/1 DRLilita,sans-serif;text-transform:none;color:#9be84f;-webkit-text-stroke:calc(var(--u)*1.4) #1f3a08;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.8) 0 #1f3a08;letter-spacing:0}
body[data-ui] .l2back{width:calc(var(--u)*13);height:calc(var(--u)*13);border:0;box-shadow:none;background:var(--k-round-back) center/contain no-repeat;color:transparent;font-size:0}
body[data-ui] .l2p{position:relative;isolation:isolate;background:none;border-style:solid;border-color:transparent;border-width:0;border-radius:0;border-image-source:var(--k-frame);border-image-slice:24.4%;border-image-width:calc(var(--u)*24);border-image-repeat:stretch;box-shadow:none;padding:calc(var(--u)*9) calc(var(--u)*8) calc(var(--u)*8);color:#4a2306;gap:calc(var(--u)*2.5)}
body[data-ui] .l2p:before{content:"";position:absolute;inset:calc(var(--u)*5.5);z-index:-1;border-radius:calc(var(--u)*3);background:var(--k-inner) center/cover}
body[data-ui] .l2c{position:relative;border-style:solid;border-color:transparent;border-width:0;border-radius:0;background:none;border-image-source:var(--k-tile);border-image-slice:30% 15% fill;border-image-width:calc(var(--u)*8);border-image-repeat:stretch;padding:calc(var(--u)*5) calc(var(--u)*7);color:#ffe9c4}
body[data-ui] .l2c.p2{border-image-source:var(--k-tile)}
body[data-ui] .l2c h2.l2t{font:400 calc(var(--u)*7.4)/1 DRLilita,sans-serif;text-transform:none;color:#9be84f;-webkit-text-stroke:calc(var(--u)*1.2) #1f3a08;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.6) 0 #1f3a08}
body[data-ui] .l2c.p2 h2.l2t{color:#7cc8ff;-webkit-text-stroke-color:#0d2a55;text-shadow:0 calc(var(--u)*.6) 0 #0d2a55}
body[data-ui] .l2c input{border:calc(var(--u)*.7) solid #7a4410;background:#fff3d0;border-radius:calc(var(--u)*2.4);font:800 calc(var(--u)*4.6)/1.2 DRBaloo,sans-serif;padding:calc(var(--u)*1.4) calc(var(--u)*3)}
body[data-ui] .l2c small{color:#ffe9c4;font-size:calc(var(--u)*3.2);text-shadow:0 1px 0 #2a1204}
body[data-ui] .l2b,body[data-ui] .l2go{--b1:calc(var(--u)*5);--b2:calc(var(--u)*2.7);border:0;border-style:solid;border-width:0;border-radius:0;background:none;box-shadow:none;border-image-slice:45% 15.6% fill;border-image-width:calc(var(--u)*7);border-image-repeat:stretch;color:#fff;font:400 calc(var(--u)*5.2)/1.05 DRLilita,sans-serif;-webkit-text-stroke:calc(var(--u)*.9) #0006;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.5) 0 #0005;padding:calc(var(--u)*2) calc(var(--u)*5) calc(var(--u)*3);min-height:calc(var(--u)*13);
 -webkit-mask:radial-gradient(circle at 100% 0,#0000 var(--b1),#000 calc(var(--b1) + .6px)),radial-gradient(circle at calc(100% - var(--b1)*1.5) -4%,#0000 var(--b2),#000 calc(var(--b2) + .6px));-webkit-mask-composite:source-in;mask:radial-gradient(circle at 100% 0,#0000 var(--b1),#000 calc(var(--b1) + .6px)),radial-gradient(circle at calc(100% - var(--b1)*1.5) -4%,#0000 var(--b2),#000 calc(var(--b2) + .6px));mask-composite:intersect}
body[data-ui] .l2c .l2b{border-image-source:var(--k-btn-orange)}
body[data-ui] .l2r .l2b[data-a=world]{border-image-source:var(--k-btn-blue)}
body[data-ui] .l2r .l2b[data-a=diff]{border-image-source:var(--k-btn-purple)}
body[data-ui] .l2go{border-image-source:var(--k-btn-green);border-image-width:calc(var(--u)*11);font-size:calc(var(--u)*8);min-height:calc(var(--u)*19)}
body[data-ui] .l2b:active,body[data-ui] .l2go:active{transform:translateY(2px)}
body[data-ui] .l2hint{color:#5a3210;font-size:calc(var(--u)*3.3)}
body[data-ui] .l2s{border-style:solid;border-color:transparent;border-width:0;border-radius:0;background:none;border-image-source:var(--k-tile);border-image-slice:30% 15% fill;border-image-width:calc(var(--u)*8);border-image-repeat:stretch}
body[data-ui] .l2s b{font:400 calc(var(--u)*5.4)/1.1 DRLilita,sans-serif;color:#ffe9c4}body[data-ui] .l2s strong{font-family:DRLilita,sans-serif;font-weight:400;-webkit-text-stroke:calc(var(--u)*1) #3a1a04;paint-order:stroke fill}
body[data-ui] #drL2Res .l2p{background:none}
body[data-ui] .l2c,body[data-ui] .l2c.p1,body[data-ui] .l2c.p2,body[data-ui] .l2s,body[data-ui] .l2s.a,body[data-ui] .l2s.b{background:none!important;box-shadow:none!important;border-radius:0!important;outline:0!important}
body[data-ui] .l2r .l2b{font-size:calc(var(--u)*4.4)}
body[data-ui] .l2b{background:none!important}
body[data-ui] .l2c::before,body[data-ui] .l2c::after,body[data-ui] .l2s::before,body[data-ui] .l2s::after,body[data-ui] .l2p::after{display:none!important;content:none!important}
body[data-ui] #drL2Lobby .l2h h1.l2t,body[data-ui] #drLanN .l2h h1.l2t{color:#9be84f!important;text-shadow:0 calc(var(--u)*.8) 0 #1f3a08!important}
body[data-ui] #drL2Lobby .l2c h2.l2t{color:#9be84f!important;text-shadow:0 calc(var(--u)*.6) 0 #1f3a08!important}
body[data-ui] #drL2Lobby .l2c.p2 h2.l2t{color:#7cc8ff!important;text-shadow:0 calc(var(--u)*.6) 0 #0d2a55!important}
body[data-ui] .l2m{padding:0 calc(var(--u)*3) calc(var(--u)*3)}
body[data-ui] .l2h{padding:0 calc(var(--u)*3)}
body[data-ui] .l2h h1.l2t{font-size:calc(var(--u)*7)}
body[data-ui] .l2c{padding:calc(var(--u)*3.2) calc(var(--u)*5.5);gap:calc(var(--u)*1.2) calc(var(--u)*2)}
body[data-ui] .l2p{padding:calc(var(--u)*7.5) calc(var(--u)*6.5) calc(var(--u)*6.5);gap:calc(var(--u)*1.6)}
body[data-ui] .l2b,body[data-ui] .l2go{min-height:calc(var(--u)*11.5);padding:calc(var(--u)*1.2) calc(var(--u)*4) calc(var(--u)*2.2)}
body[data-ui] .l2go{min-height:calc(var(--u)*16)}

/* sala / lobby: marcos dentro de su caja, textos sin cortes */
body[data-ui] .l2p{border-width:calc(var(--u)*9)!important;border-image-width:calc(var(--u)*9)!important;padding:calc(var(--u)*1.5)!important;gap:calc(var(--u)*2)!important;min-width:0}
body[data-ui] .l2p:before{inset:calc(var(--u)*4.5)!important}
body[data-ui] .l2c,body[data-ui] .l2s{border-width:calc(var(--u)*5.5)!important;border-image-width:calc(var(--u)*5.5)!important;padding:calc(var(--u)*.6) calc(var(--u)*1.2)!important;min-width:0;max-width:100%;overflow:hidden}
body[data-ui] .l2c .l2b{width:100%;min-width:0}
body[data-ui] #drLanN .lnCfg{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:calc(var(--u)*2)}
body[data-ui] #drLanN .lnCfg>div{min-width:0}
body[data-ui] #drLanN .lnCfg .l2b{width:100%;min-width:0;font-size:calc(var(--u)*4);line-height:1.05;white-space:normal;min-height:calc(var(--u)*14)}
body[data-ui] #drLanN .lnCfg label{font:800 calc(var(--u)*3.4)/1.1 DRBaloo,sans-serif;color:#4a2306;text-shadow:0 1px 0 #fff8}
body[data-ui] .l2c .lnQ,body[data-ui] .l2c small{color:#ffe9c4!important;font-size:calc(var(--u)*4)!important;line-height:1.2;text-shadow:0 1px 0 #1c0d04}
body[data-ui] #drLanN .l2c h2.l2t{font-size:calc(var(--u)*6.4)!important;white-space:normal}
body[data-ui] #drLanN .lnSt{color:#fff!important;font-size:calc(var(--u)*3.8)!important;text-shadow:0 1px 0 #102a12,0 0 5px #000c;background:#1d2a12c0;border-radius:calc(var(--u)*3);padding:calc(var(--u)*1.2) calc(var(--u)*3)}
body[data-ui] .l2go{width:100%}
body[data-ui] #drLanN .lnCfg .l2b[data-a=mundo]{border-image-source:var(--k-btn-blue)}
body[data-ui] #drLanN .lnCfg .l2b[data-a=dif]{border-image-source:var(--k-btn-purple)}
body[data-ui] #drLanN .lnCfg .l2b{border-image-width:calc(var(--u)*6);padding:calc(var(--u)*.6) calc(var(--u)*3) calc(var(--u)*1.4);min-height:calc(var(--u)*11)}
body[data-ui] #drLanN .l2p{overflow:auto}
body[data-ui] #drLanN .l2cards{display:flex;flex-direction:column;gap:calc(var(--u)*1.6)}
body[data-ui] #drLanN .l2c .l2b{min-height:calc(var(--u)*10)}
body[data-ui] #drLanN .l2c small{font-size:calc(var(--u)*3.3)!important}
body[data-ui] #drLanN .l2c input{padding:calc(var(--u)*.8) calc(var(--u)*2)}
body[data-ui] #drLanN .l2go{min-height:calc(var(--u)*13);font-size:calc(var(--u)*6.6)}

/* ===== ronda 15-dic: todo dentro de los marcos de piedra ===== */
body[data-ui] .kPanel:not(.bfCard){border-image-width:calc(var(--u)*19)!important}
body[data-ui] .kPanel:not(.bfCard):before{inset:calc(var(--u)*4.4)!important}
body[data-ui] .kPanel:not(.bfCard):not(.uiPzP){padding-left:calc(var(--u)*15.2)!important;padding-right:calc(var(--u)*15.2)!important}
body[data-ui] .kPanel.uiPzP{padding-left:calc(var(--u)*14)!important;padding-right:calc(var(--u)*14)!important}
body[data-ui] .kGp,body[data-ui] .kBt,body[data-ui] .kPf{padding-top:calc(var(--u)*11)!important;padding-bottom:calc(var(--u)*12)!important}
body[data-ui] #drL2Lobby .l2p,body[data-ui] #drLanN .l2p{border-image-width:calc(var(--u)*19)!important;padding:calc(var(--u)*11) calc(var(--u)*15.2) calc(var(--u)*12)!important}
body[data-ui] #drL2Lobby .l2p:before,body[data-ui] #drLanN .l2p:before{inset:calc(var(--u)*4.4)!important}
body[data-ui] .l2go{padding-right:calc(var(--u)*15)!important;font-size:calc(var(--u)*5.4)!important;white-space:nowrap}
body[data-ui] .pfHead{grid-template-columns:calc(var(--u)*22) minmax(0,1fr)!important}
body[data-ui] .pfName .v{font-size:calc(var(--u)*4.8)!important}
body[data-ui] .pfAlan{font-size:calc(var(--u)*3.9)!important;padding:0 calc(var(--bh)*.4)!important;white-space:nowrap}
body[data-ui] .pfDn .kDn .dnL{font-size:calc(var(--u)*3)!important;letter-spacing:-.01em}

body[data-ui] .kPanel:not(.bfCard):not(.uiPzP){margin-left:calc(var(--u)*-3);margin-right:calc(var(--u)*-3);width:calc(100% + var(--u)*6)!important;padding-left:calc(var(--u)*18.5)!important;padding-right:calc(var(--u)*18.5)!important;box-sizing:border-box}
body[data-ui] .kPanel.uiPzP{padding-left:calc(var(--u)*17)!important;padding-right:calc(var(--u)*17)!important}
body[data-ui] .kGp,body[data-ui] .kBt,body[data-ui] .kPf{padding-top:calc(var(--u)*13)!important;padding-bottom:calc(var(--u)*15)!important}
body[data-ui] .kGg{gap:calc(var(--u)*1.6)}
body[data-ui] .pfCol>.kHdr+.kPlq{display:none}
body[data-ui] .kPf{margin-top:calc(var(--u)*-2)}
body[data-ui] .pfDn .kDn .dnL{font-size:calc(var(--u)*3.6);border-image-width:calc(var(--u)*3.4);overflow:hidden}
body[data-ui] .pfDn{gap:calc(var(--u)*2.6) calc(var(--u)*1.6)}
.kIc{width:1.1em;height:1.1em;flex:none;display:block;filter:drop-shadow(0 1px 1px #0009)}
.kBi{display:inline-flex;align-items:center;justify-content:center;gap:calc(var(--u)*1.6)}.kBi .kIc{margin:0}
.kB>span:has(.kIc){display:flex;align-items:center}
/* lobby / sala: marco, tarjetas y botones sin desbordes */
body[data-ui] #drL2Lobby>.kLogo,body[data-ui] #drLanN>.kLogo{width:calc(var(--u)*52)}
body[data-ui] #drL2Lobby .l2m,body[data-ui] #drLanN .l2m{flex:1 1 0;min-height:0;display:flex;padding:0 calc(var(--u)*3) calc(var(--u)*2)!important}
body[data-ui] #drL2Lobby .l2p,body[data-ui] #drLanN .l2p{flex:1 1 0;min-height:0;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;width:calc(100% + var(--u)*6);margin:0 calc(var(--u)*-3);box-sizing:border-box;border-width:0!important;border-image-source:var(--k-frame);border-image-slice:24.4%;border-image-width:calc(var(--u)*24)!important;padding:calc(var(--u)*13) calc(var(--u)*18.5) calc(var(--u)*14)!important;gap:calc(var(--u)*1.4)!important}
body[data-ui] #drL2Lobby .l2p:before,body[data-ui] #drLanN .l2p:before{inset:calc(var(--u)*5.5)!important}
body[data-ui] #drL2Lobby .l2p,body[data-ui] #drLanN .l2p{isolation:auto!important}
body:has(#drL2Lobby[style*="flex"]) #drAnBtn,body:has(#drL2Res[style*="flex"]) #drAnBtn{display:none!important}
body[data-ui] #drL2Lobby .l2cards,body[data-ui] #drLanN .l2cards{display:flex;flex-direction:column;gap:calc(var(--u)*1.4);min-height:0}
body[data-ui] #drL2Lobby .l2c,body[data-ui] #drLanN .l2c{display:flex;flex-direction:column;gap:calc(var(--u)*.8);align-items:stretch;border-width:calc(var(--u)*5)!important;border-image-width:calc(var(--u)*5)!important;padding:calc(var(--u)*.2) calc(var(--u)*1)!important}
body[data-ui] #drL2Lobby .l2c h2.l2t,body[data-ui] #drLanN .l2c h2.l2t{font-size:calc(var(--u)*5.6)!important;margin:0;text-align:left;line-height:1}
body[data-ui] #drL2Lobby .l2c input,body[data-ui] #drLanN .l2c input{width:100%;box-sizing:border-box;font-size:calc(var(--u)*4.2)}
body[data-ui] #drL2Lobby .l2c .l2b,body[data-ui] #drLanN .l2c .l2b{min-height:calc(var(--u)*10)!important;font-size:calc(var(--u)*4.6)}
body[data-ui] #drL2Lobby .l2c small,body[data-ui] #drLanN .l2c small{font-size:calc(var(--u)*3)!important;line-height:1.15}
body[data-ui] #drL2Lobby .l2bot{display:flex;flex-direction:column;gap:calc(var(--u)*1.4)}
body[data-ui] #drL2Lobby .l2r{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:calc(var(--u)*1.6);border-style:solid;border-width:calc(var(--u)*4);border-color:transparent;border-image-source:var(--k-tile);border-image-slice:30% 15% fill;border-image-width:calc(var(--u)*4);padding:calc(var(--u)*.4)}
body[data-ui] #drL2Lobby .l2r .l2b{width:100%;min-width:0;font-size:calc(var(--u)*3.8)!important;line-height:1.05;white-space:normal;min-height:calc(var(--u)*11)!important}
body[data-ui] #drL2Lobby .l2hint{font-size:calc(var(--u)*3)!important;line-height:1.15;color:#4a2306;text-align:center;margin:0}
body[data-ui] .l2go{width:100%}
body[data-ui] .l2go[disabled]{filter:saturate(.55) brightness(.92)!important;opacity:1!important;color:#fff!important}
body[data-ui] #drLanN .lnCfg{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:calc(var(--u)*1.6);border-style:solid;border-width:calc(var(--u)*4);border-color:transparent;border-image-source:var(--k-tile);border-image-slice:30% 15% fill;border-image-width:calc(var(--u)*4);padding:calc(var(--u)*.4)}
body[data-ui] #drLanN .lnCfg label{color:#ffe9c4!important;text-shadow:0 1px 0 #1c0d04;font-size:calc(var(--u)*3)!important}
body[data-ui] #drLanN .lnCfg .l2b{font-size:calc(var(--u)*3.8)!important;min-height:calc(var(--u)*11)!important}
body[data-ui] #drLanN .lnSt{font-size:calc(var(--u)*3.2)!important;padding:calc(var(--u)*.8) calc(var(--u)*2)!important;margin:0}
body[data-ui] #drLanN .l2bot{display:flex;flex-direction:column;gap:calc(var(--u)*1.2)}
/* mundos nuevos */
.kWorlds{gap:calc(var(--u)*1.8)!important;justify-content:space-evenly}
.kWd2{position:relative;display:flex;align-items:center;gap:calc(var(--u)*2.4);width:100%;flex:1 1 0;min-height:0;max-height:calc(var(--u)*26);padding:calc(var(--u)*1.2) calc(var(--u)*7) calc(var(--u)*1.6) calc(var(--u)*2.4);border-style:solid;border-width:0;border-image-source:var(--k-btn-green);border-image-slice:45% 15.6% fill;border-image-width:calc(var(--u)*10) calc(var(--u)*9);border-image-repeat:stretch;background:none;cursor:pointer;text-align:left;color:#fff;touch-action:manipulation;filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*1.4) #0009)}
.kWd2:active{transform:scale(.98)}
.kWd2.w2{border-image-source:var(--k-btn-orange)}.kWd2.w3{border-image-source:var(--k-btn-stone)}.kWd2.w4{border-image-source:var(--k-btn-blue)}.kWd2.w5{border-image-source:var(--k-btn-wood)}
.kWd2 .wIc{flex:none;height:92%;aspect-ratio:1;border-radius:50%;overflow:hidden;box-shadow:0 0 0 calc(var(--u)*.7) #e9c07a,0 0 0 calc(var(--u)*1.5) #4a3a2c,0 calc(var(--u)*.8) calc(var(--u)*1) #0008;background:#0003}
.kWd2.wQm{border-image-source:var(--k-btn-stone);filter:brightness(.82)}.kWd2.wQm .wIc{display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,#7d6448,#2c1f13);font:400 calc(var(--u)*13)/1 DRLilita,sans-serif;color:#ffd84b;-webkit-text-stroke:calc(var(--u)*1.2) #2a1204;paint-order:stroke fill}
.kWd2 .wIc .uiCrop{width:100%;height:100%}
.kWd2 .wTx{flex:1;min-width:0;display:flex;flex-direction:column;gap:calc(var(--u)*.4);-webkit-text-stroke:0}
.kWd2 .wN{font:400 calc(var(--u)*3.2)/1 DRBaloo,sans-serif;font-weight:800;color:#ffe14a;letter-spacing:.06em;text-shadow:0 1px 0 #3b1a04,0 0 4px #0008}
.kWd2 .wT{font:400 calc(var(--u)*5)/1.02 DRLilita,sans-serif;color:#fff;-webkit-text-stroke:calc(var(--u)*.8) #2a1204;paint-order:stroke fill;text-shadow:0 calc(var(--u)*.5) 0 #2a1204}
.kWd2 .wD{font:800 calc(var(--u)*3.3)/1.15 DRBaloo,sans-serif;color:#fff;text-shadow:0 1px 0 #2a1204,0 0 5px #000a}
.kWd2 .wGo{position:absolute;right:calc(var(--u)*3);top:50%;transform:translateY(-50%);width:calc(var(--u)*11);height:calc(var(--u)*11);border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#ffd66a,#f08a10 65%,#b45a06);box-shadow:0 0 0 calc(var(--u)*.8) #5a4636,inset 0 -3px 0 #0003,0 3px 5px #0007}
.kWd2 .wGo svg{width:56%;height:56%;margin-left:8%}

/* ===== ronda 16-dic: marcos más grandes, piezas grandes, botones que sobresalen, dinos en el agua ===== */
body[data-ui] .kPanel:not(.bfCard):not(.uiPzP){margin-left:calc(var(--u)*-7)!important;margin-right:calc(var(--u)*-7)!important;width:calc(100% + var(--u)*14)!important;border-image-width:calc(var(--u)*15.5)!important;padding-left:calc(var(--u)*12.4)!important;padding-right:calc(var(--u)*12.4)!important}
body[data-ui] .kPanel.uiPzP{margin-left:calc(var(--u)*-7)!important;margin-right:calc(var(--u)*-7)!important;width:calc(100% + var(--u)*14)!important;border-image-width:calc(var(--u)*15.5)!important;padding-left:calc(var(--u)*12.4)!important;padding-right:calc(var(--u)*12.4)!important}
body[data-ui] .kPanel:not(.bfCard):before{inset:calc(var(--u)*3.4)!important}
body[data-ui] .kGp,body[data-ui] .kBt,body[data-ui] .kPf{padding-top:calc(var(--u)*9)!important;padding-bottom:calc(var(--u)*10)!important}
/* perfil: cifras completas y dinosaurios más grandes */
body[data-ui] .pfSt{gap:calc(var(--u)*1)!important}
body[data-ui] .pfSt .kTile{--th:calc(var(--u)*11)!important;padding:0 calc(var(--u)*.8)!important;gap:calc(var(--u)*.6)!important}
body[data-ui] .pfSt .kTile img{max-width:calc(var(--u)*6.6)!important}
body[data-ui] .pfSt .kTile .l{font-size:calc(var(--u)*2.2)!important;letter-spacing:-.02em;white-space:nowrap}
body[data-ui] .pfSt .kTile .v{font-size:calc(var(--u)*4.6)!important;white-space:nowrap}
body[data-ui] .pfDn{gap:calc(var(--u)*.8) calc(var(--u)*1)!important}
body[data-ui] .pfDn .kDn{grid-column:span 2}
body[data-ui] .pfHead{grid-template-columns:calc(var(--u)*26) minmax(0,1fr)!important}
/* botones que sobresalen hacia afuera del marco, como en el inicio */
body[data-ui] .kPanel .kB,body[data-ui] .kList .kB,body[data-ui] .kBig{margin-left:calc(var(--u)*-1.8)!important;margin-right:calc(var(--u)*-1.8)!important;filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*1) #000b)}
body[data-ui] .kList{margin-left:calc(var(--u)*-1)!important;margin-right:calc(var(--u)*-1)!important}
body[data-ui] .l2go{margin-left:calc(var(--u)*-3)!important;margin-right:calc(var(--u)*-3)!important;filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*1) #000b)}
body[data-ui] .kFoot .kB{filter:drop-shadow(0 calc(var(--u)*1.2) calc(var(--u)*1.2) #000b)}
/* multijugador: dinos metidos en el agua, base difuminada */
body[data-ui] #drRed .cutS .cw{-webkit-mask:linear-gradient(#000 0,#000 54%,#0000 90%);mask:linear-gradient(#000 0,#000 54%,#0000 90%);transform:translateY(7%)}
body[data-ui] #drRed .cutS:after{content:"";position:absolute;left:0;right:0;bottom:0;height:30%;background:radial-gradient(ellipse 48% 46% at 25% 40%,#9fe6e8aa 0,#9fe6e855 55%,#0000 72%),radial-gradient(ellipse 48% 46% at 75% 40%,#9fe6e8aa 0,#9fe6e855 55%,#0000 72%);pointer-events:none;animation:cutBob 3.6s ease-in-out infinite}
body[data-ui] .kList .kBig,body[data-ui] .kPanel .kBig{width:calc(100% + var(--u)*3.6)!important}

/* ===== ronda 18-dic: perfil (cifras grandes, dinos se ajustan al alto) + configuración avanzada legible ===== */
body[data-ui] .pfSt{gap:calc(var(--u)*1.4) calc(var(--u)*1.2)!important}
body[data-ui] .pfSt .kTile{--th:min(calc(var(--u)*13.6),6.05dvh)!important;min-height:var(--th)!important;padding:0 calc(var(--u)*1)!important}
body[data-ui] .pfSt .kTile img{max-width:calc(var(--u)*8.6)!important;height:calc(var(--th)*.7)!important}
body[data-ui] .pfSt .kTile .l{font-size:calc(var(--u)*2.4)!important;letter-spacing:-.03em!important}
body[data-ui] .pfSt .kTile .v{font-size:calc(var(--u)*6)!important}
body[data-ui] .pfSt .pfCo{width:58%!important}
body[data-ui] .pfDn{flex:1 1 0!important;min-height:0!important;grid-template-rows:1fr 1fr!important;align-content:stretch!important}
body[data-ui] .pfDn .kDn{min-height:0;height:100%;width:auto;justify-self:center;display:block;max-height:calc(var(--u)*33.5)}
body[data-ui] .pfDn .kDn img{height:100%!important;width:auto!important;aspect-ratio:255/313;max-width:100%}
body[data-ui] .pfSec{flex:none}
/* configuración avanzada */
body[data-ui] #dr2Settings{color:#3a1c06!important}
body[data-ui] #dr2Settings :is(label,span,small,p,li,em,b,i,div,td,th){color:#3a1c06!important;text-shadow:none!important}
body[data-ui] #dr2Settings :is(h3,h4,summary,legend){color:#9a3f06!important;text-shadow:none!important}
body[data-ui] #dr2Settings .dr2Head{position:sticky;top:-18px;z-index:6;background:#e8d6a8!important;border-radius:12px;box-shadow:0 3px 8px #0005;margin:-10px -8px 8px!important;padding:8px 10px!important}
body[data-ui] #dr2Settings .dr2Head h2{color:#9be84f!important;text-shadow:0 2px 0 #1f3a08!important}
body[data-ui] #dr2Settings .dr2Group{background:#fff6dccc!important;border:2px solid #b8812f88!important;color:#3a1c06!important}
body[data-ui] #dr2Settings .dr2Actions{display:grid!important;grid-template-columns:1fr 1fr;gap:10px 8px!important}
body[data-ui] #dr2Settings .dr2Actions button,body[data-ui] #dr2QualityTest{width:100%!important;min-height:52px!important;height:auto!important;padding:10px 8px 12px!important;border-image-width:22px!important;font:400 16px/1.05 DRLilita,sans-serif!important;color:#fff!important;-webkit-text-stroke:3px #0b2a05!important;paint-order:stroke fill;text-shadow:0 2px 0 #0b2a05!important;white-space:normal;filter:drop-shadow(0 3px 3px #0008)}
body[data-ui] #dr2Settings .dr2Actions button *{color:#fff!important;-webkit-text-stroke:0}
body[data-ui] #dr2Settings input[type=checkbox]{accent-color:#2f8a14}
body[data-ui] #dr2Settings button:not(.dr2Close):not([data-drq]):not([data-m]):not(#drAdvBtn):not(#drUpdBtn2):not(#drUSm):not(#drUSp):not(#drUSr){border:0!important;border-style:solid!important;border-width:0!important;border-image-source:var(--k-btn-green)!important;border-image-slice:45% 15.6% fill!important;border-image-width:22px!important;border-image-repeat:stretch!important;background:none!important;border-radius:0!important;box-shadow:none!important;min-height:48px;width:100%;padding:10px 10px 12px!important;margin:5px 0;font:400 16px/1.05 DRLilita,sans-serif!important;color:#fff!important;-webkit-text-stroke:3px #0b2a05;paint-order:stroke fill;text-shadow:0 2px 0 #0b2a05!important;white-space:normal;filter:drop-shadow(0 3px 3px #0008)}

/* ===== ronda 19-dic: estadísticas del perfil más grandes (dinos intactos) ===== */
body[data-ui] .pfCol .kLogo{width:calc(var(--u)*50)!important}
body[data-ui] .pfSt{gap:calc(var(--u)*1.6) calc(var(--u)*1.2)!important}
body[data-ui] .pfSt .kTile{--th:min(calc(var(--u)*16.5),7.4dvh)!important;min-height:var(--th)!important;padding:0 calc(var(--u)*1)!important;gap:calc(var(--u)*.8)!important}
body[data-ui] .pfSt .kTile img{max-width:calc(var(--u)*8.4)!important;height:calc(var(--th)*.66)!important}
body[data-ui] .pfSt .kTile>div{min-width:0;flex:1}
body[data-ui] .pfSt .kTile .l{font-size:calc(var(--u)*2.9)!important;line-height:1.02!important;white-space:normal!important;letter-spacing:-.02em!important}
body[data-ui] .pfSt .kTile .v{font-size:calc(var(--u)*6.4)!important;line-height:1!important;white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important}
body[data-ui] .pfSt .kTile .v[data-n="5"]{font-size:calc(var(--u)*5.4)!important}
body[data-ui] .pfSt .kTile .v[data-n="6"]{font-size:calc(var(--u)*4.5)!important}
body[data-ui] .pfSt .kTile .v[data-n="7"]{font-size:calc(var(--u)*3.9)!important}
body[data-ui] .pfSt .pfCo{width:64%!important}
body[data-ui] .pfSt .pfCo .v{font-size:calc(var(--u)*7)!important}
/* perfil (23-dic): nombre arriba a lo ancho; debajo, dibujo y número juntos. Todo centrado y con el mismo tamaño de cifra. */
body[data-ui] .pfSt .kTile{display:grid!important;grid-template-columns:auto auto;grid-template-rows:auto auto;justify-content:center;align-content:center;align-items:center;gap:calc(var(--u)*.5) calc(var(--u)*1.2)!important;padding:0 calc(var(--u)*1)!important}
body[data-ui] .pfSt .kTile>div{display:contents}
body[data-ui] .pfSt .kTile .l{grid-area:1/1/2/3;text-align:center;white-space:nowrap!important}
body[data-ui] .pfSt .kTile img{grid-area:2/1/3/2;height:calc(var(--th)*.46)!important;max-width:calc(var(--u)*7)!important}
body[data-ui] .pfSt .kTile .v,body[data-ui] .pfSt .kTile .v[data-n="5"],body[data-ui] .pfSt .pfCo .v{grid-area:2/2/3/3;font-size:calc(var(--u)*5)!important}
body[data-ui] .pfSt .kTile .v[data-n="6"]{font-size:calc(var(--u)*4.3)!important}
body[data-ui] .pfSt .kTile{padding-top:calc(var(--u)*1)!important}
/* ventanas emergentes: el texto no toca los troncos; botones de dos líneas con aire arriba y abajo */
.bfCard .kTxt{padding:0 calc(var(--u)*2.4)}
.bfBar.col .kB{--bh:calc(var(--u)*15.5);font-size:calc(var(--u)*4.7)}
/* elegir con quién corre Alan */
.bfCard.mtC{padding:calc(var(--u)*10) calc(var(--u)*11) calc(var(--u)*8)}
.mtG{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*2);width:100%}
.mtB{position:relative;border:calc(var(--u)*.7) solid #4a2209;border-radius:calc(var(--u)*3.4);padding:calc(var(--u)*1) calc(var(--u)*1) calc(var(--u)*1.6);background:radial-gradient(circle at 50% 35%,#cfe8a2,#6fae49 75%);box-shadow:inset 0 calc(var(--u)*.8) 0 #ffffff55,0 calc(var(--u)*.9) calc(var(--u)*1.4) #0007;cursor:pointer;touch-action:manipulation;min-width:0}
.mtB img{display:block;height:min(calc(var(--u)*31),17dvh);width:100%;object-fit:contain;pointer-events:none}
.mtB span{display:block;font:400 calc(var(--u)*4.7)/1.05 DRLilita,sans-serif;color:#fff;-webkit-text-stroke:calc(var(--u)*.9) #2b1405;paint-order:stroke fill;white-space:nowrap}
.mtB.sel{border-color:#ffd23a;background:radial-gradient(circle at 50% 35%,#fff3b8,#e2a62c 80%)}
.mtB.sel:after{content:"";position:absolute;right:calc(var(--u)*-1.4);top:calc(var(--u)*-1.4);width:calc(var(--u)*8.5);aspect-ratio:1;background:var(--k-check) center/contain no-repeat}
.mtB:active{transform:translateY(2px) scale(.98)}
`;document.head.appendChild(cssV2);

document.documentElement.style.setProperty("--uiSignMask",UR.sign?"url("+urU("sign")+")":"none");
function kBg(){const d=el("div","uiSvg uiKitBg");d.setAttribute("aria-hidden","true");const im=new Image();im.alt="";im.decoding="async";im.src=ukU("bgm")||urU("bg");d.appendChild(im);return d}
function kCol(fg){const c=el("div","kCol");fg.appendChild(c);return c}
function kHdr(back){const h=el("div","kHdr");h.appendChild(back?btn("kBack","",back,"Volver"):el("span"));const l=el("div","kLogo");l.setAttribute("role","img");l.setAttribute("aria-label","DinoRun");h.appendChild(l);h.appendChild(el("span"));return h}
function kPlq(t,sub,ph){const p=el("div","kPlq");if(ph||sub)p.style.setProperty("--ph","calc(var(--u)*"+(ph||20)+")");const n=t.replace(/<[^>]+>/g,"").length;p.style.setProperty("--fs",String(Math.min(7.4,136/Math.max(n,1)).toFixed(2)));p.innerHTML='<div class="kT">'+t+"</div>"+(sub?"<small>"+sub+"</small>":"");return p}
const BONESTICK='<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="53" rx="25" ry="8" fill="#e9dcb8" stroke="#7a5a2c" stroke-width="3"/><g transform="rotate(-16 32 34)"><rect x="28" y="15" width="8" height="40" rx="3" fill="#f6ecd2" stroke="#7a5a2c" stroke-width="3"/><circle cx="25.5" cy="13" r="7" fill="#f6ecd2" stroke="#7a5a2c" stroke-width="3"/><circle cx="38.5" cy="13" r="7" fill="#f6ecd2" stroke="#7a5a2c" stroke-width="3"/><path d="M24 12q1.5-3 4-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g><circle cx="46" cy="50" r="3.2" fill="#c9b37e" stroke="#7a5a2c" stroke-width="2"/></svg>';
function cutSprite(key,kind){const src=ukU(key);const w=el("div","cutS");const cw=el("div","cw");const ar=kind==="comp"?675/355:936/444;cw.style.setProperty("--ar",String(ar));
 if(kind==="comp"){cw.innerHTML='<img alt="" src="'+src+'">'}
 else{cw.innerHTML='<img class="cp l" alt="" src="'+src+'" style="position:absolute"><img class="cp r" alt="" src="'+src+'" style="position:absolute">'}
 w.appendChild(cw);return w}
function kB(cls,html,fn,aria){return btn("kB "+(cls||""),html,fn,aria)}
const IC={play:'<path d="M15 8l26 16-26 16z" fill="#fff" stroke="#2a1204" stroke-width="3.5" stroke-linejoin="round"/>',
retry:'<path d="M38 24a14 14 0 1 1-4.6-10.4" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M40 6v14H26z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M38 24a14 14 0 1 1-4.6-10.4" fill="none" stroke="#2a1204" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>',
home:'<path d="M24 6L4 24h6v16h10V30h8v10h10V24h6z" fill="#fff" stroke="#2a1204" stroke-width="3" stroke-linejoin="round"/><rect x="21" y="30" width="6" height="10" fill="#c07a3a"/>',
menu:'<g stroke="#2a1204" stroke-width="2.5" fill="#fff"><rect x="6" y="10" width="36" height="6" rx="3"/><rect x="6" y="21" width="36" height="6" rx="3"/><rect x="6" y="32" width="36" height="6" rx="3"/></g>',
sound:'<path d="M6 18h8l10-9v30l-10-9H6z" fill="#fff" stroke="#2a1204" stroke-width="3" stroke-linejoin="round"/><path d="M31 16a11 11 0 0 1 0 16M36 10a19 19 0 0 1 0 28" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
plus:'<path d="M20 6h8v14h14v8H28v14h-8V28H6v-8h14z" fill="#fff" stroke="#2a1204" stroke-width="3" stroke-linejoin="round"/>',
dino:'<path d="M8 34c0-8 4-14 11-14l3-8 8 2-1 6c6 1 10 5 10 11v3h-6l-2-3-3 3h-5l-2 4-4-2-3 4z" fill="#fff" stroke="#2a1204" stroke-width="3" stroke-linejoin="round"/>'};
const icon=n=>'<svg class="kIc" viewBox="0 0 48 48" aria-hidden="true">'+IC[n]+'</svg>';
const kI=k=>'<img alt="" src="'+ukU(k)+'">';

/* INICIO: mismas piezas y posiciones que la referencia; el paisaje cubre la pantalla y los botones se acomodan a los bordes y zonas seguras */
const HR={coins:[18,40,248,126],music:[640,36,736,130],sign:[108,132,648,462],gear:[16,452,106,544],perfil:[620,412,740,536],tienda:[620,539,740,661],mis:[620,662,740,786],mundos:[620,787,740,909],rank:[620,912,740,1034],solo:[20,1042,256,1206],hist:[258,1036,496,1206],comp:[502,1042,738,1206],alan:[248,476,484,1014],desb:[18,1222,262,1288],anal:[520,1222,740,1288],act:[18,1294,176,1334]};
function homeBuild(k){const H=$("drHome"),st=$("drStage"),go=d=>()=>clickO(st,'[data-dr="'+d+'"]');
 const s=el("div","uiSkin");s.dataset.s="home";const bg=el("div","uiBg");bg.appendChild(refBg(false));s.appendChild(bg);
 for(const ev of["pointerdown","pointerup","pointermove","touchstart","touchend"])s.addEventListener(ev,e=>e.stopPropagation());
 const L=el("div","uiHomeR");s.appendChild(L);H.appendChild(s);k.s=s;k.E={};
 let sprN=0;const spr=(key,fn,aria)=>{const b=document.createElement("button");b.type="button";b.className="uiSpr";b.setAttribute("aria-label",aria);b.style.setProperty("--i",String(sprN++));b.innerHTML='<img alt="" src="'+urU(key)+'">';b.addEventListener("click",e=>{e.stopPropagation();try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop");setTimeout(()=>b.classList.remove("pop"),520);fn()});L.appendChild(b);k.E[key]=b;return b};
 const a=el("div","uiAlan");a.innerHTML='<img alt="Alan, el explorador" src="'+urU("alan")+'">';L.appendChild(a);k.E.alan=a;
 const sg=el("div","uiLogo");sg.innerHTML='<div class="lgF"><img class="lgI" alt="DinoRun · Inspirado en el libro Huellas: Dinosaurios chilenos de Marité Villablanca" src="'+urU("sign")+'"><i class="lgS"></i><b class="lgK k1">✦</b><b class="lgK k2">✦</b><b class="lgK k3">✧</b><b class="lgK k4">✦</b></div>';L.appendChild(sg);k.E.sign=sg;
 spr("coins_b",go("coins"),"Monedas").appendChild(el("span","uiCoinV","0"));spr("music",go("music"),"Sonido");
 spr("gear",()=>{const g=$("dr2Gear");if(g)g.click()},"Configuración");
 spr("perfil",go("perfil"),"Mi Perfil");spr("tienda",go("tienda"),"Tienda");spr("mis",go("mis"),"Misiones").appendChild(el("span","uiBadge",""));spr("mundos",go("mundos"),"Mundos");spr("rank",go("rank"),"Ranking");
 spr("solo",go("solo"),"Carrera rápida");/* siempre pasa por la elección de mundo */spr("hist",()=>{if(window.drViaje)window.drViaje();else go("hist")()},"Modo Historia");spr("comp",go("comp"),"Competir");
 const sm=(key,cls,fn)=>{const b=btn("uiSm "+cls,"",fn);L.appendChild(b);k.E[key]=b;return b};
 {const hs=btn("uiHsel","<i>🦖</i><span>Cambiar dino</span>",()=>{const D=U3.dio;if(!D||!D.next)return;D.next();try{const G=window.drGet&&window.drGet();if(G&&G.spI===0&&window.drSetSp)window.drSetSp(0)}catch(e){}const l=Q(hs,"span");l.textContent=D.heroName();hs.classList.add("on");clearTimeout(hs._t);hs._t=setTimeout(()=>{hs.classList.remove("on");l.textContent="Cambiar dino"},2200)},"Elegir qué dino se ve en el inicio");L.appendChild(hs);k.E.hsel=hs}
  sm("desb","y",()=>clickO($("drLockBox"),"button"));sm("anal","t",()=>{const b=$("drAnBtn");if(b)b.click()});sm("act","g",()=>{const b=$("drUpdBtn");if(b)b.click()});
 const pr=el("div");pr.style.cssText="position:absolute;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";s.appendChild(pr);k.probe=pr;
 k.heroSlot=a}
const lbl=e=>e?(e.textContent||"").replace(/^[^\wÁÉÍÓÚáéíóúñÑ¿¡]+/,"").trim():"";
function homeSync(k){const E=k.E,c=$("drCoinFix"),v=Q(E.coins_b,".uiCoinV");if(c&&v.textContent!==c.textContent){v.textContent=c.textContent;k.lk=""}
 const d=Q($("drStage"),".drMisDot"),dt=d&&getComputedStyle(d).display!=="none"?d.textContent.trim():"",bd=Q(E.mis,".uiBadge");if(bd.textContent!==dt){bd.textContent=dt;bd.style.display=dt?"grid":"none"}
 const ex={desb:Q($("drLockBox"),"button"),anal:$("drAnBtn"),act:$("drUpdBtn")};
 for(const x in ex){const o=ex[x],b=E[x],on=!!o&&getComputedStyle(o).display!=="none"&&!(o.parentElement&&getComputedStyle(o.parentElement).display==="none"),t=(x==="desb"?"🔒 ":x==="anal"?"📊 ":"⟳ ")+lbl(o);
  if(b.style.display!==(on?"":"none"))b.style.display=on?"":"none";if(on&&b.textContent!==t)b.textContent=t}
 homeLayout(k)}
function homeLayout(k){const S=k.s,W=S.clientWidth,H=S.clientHeight;if(!W||!H)return;const pc=getComputedStyle(k.probe),sT=parseFloat(pc.paddingTop)||0,sR=parseFloat(pc.paddingRight)||0,sB=parseFloat(pc.paddingBottom)||0,sL=parseFloat(pc.paddingLeft)||0;
 const vis=["desb","anal","act"].map(x=>k.E[x].style.display!=="none").join(""),key=W+"x"+H+"|"+sT+sB+vis;if(k.lk===key)return;k.lk=key;
 const s=H/RH,ox=(W-RW*s)/2,oy=0;k.geo={s,ox,oy,W,H};placeBg(k,s,ox,oy);
 const P=(e,x,y,w,h)=>{e.style.left=x+"px";e.style.top=y+"px";e.style.width=w+"px";e.style.height=h+"px"},R=n=>{const r=HR[n];return[ox+r[0]*s,oy+r[1]*s,(r[2]-r[0])*s,(r[3]-r[1])*s]},E=k.E,m=Math.max(6,W*.015);
 /* Alan y letrero: en la posición del paisaje, achicados si no caben a lo ancho */
 P(E.alan,...R("alan"));let[x,y,w,h]=R("sign");const mw=W-2*m;if(w>mw){const f=mw/w;x=(W-mw)/2;y+=h*(1-f)*.15;h*=f;w=mw}P(E.sign,x,y,w,h);E.sign.style.fontSize=(h*.085)+"px";
 /* barra superior */
 const top=Math.max(sT+4,oy+40*s);[x,y,w,h]=R("coins");P(E.coins_b,Math.max(sL+m,x),top,w,h);{const cv=E.coins_b.querySelector(".uiCoinV"),n=cv.textContent.length;cv.style.fontSize=(h*.42*Math.min(1,4.4/Math.max(n,1)))+"px"}
 [x,y,w,h]=R("music");P(E.music,Math.min(W-sR-m-w,x),Math.max(sT+2,oy+36*s),w,h);
 [x,y,w,h]=R("gear");P(E.gear,Math.max(sL+m*.7,x),y,w,h);{const gx=Math.max(sL+m*.7,x);P(E.hsel,gx-4*s,y+h+14*s,w+8*s,86*s);E.hsel.style.fontSize=(86*s*.3)+"px"}
 /* columna derecha */
 for(const n of["perfil","tienda","mis","mundos","rank"]){[x,y,w,h]=R(n);P(E[n],Math.min(W-sR-m*.6-w,x),y,w,h)}
 E.mis.querySelector(".uiBadge").style.fontSize=(h*.17)+"px";
 /* botones grandes y pequeños: se ajustan al ancho y suben si la parte de abajo queda fuera */
 const kb=Math.min(s,(W-sL-sR-2*m)/720),cx=(sL+W-sR)/2,lastB=E.act.style.display!=="none"?1334:(E.desb.style.display!=="none"||E.anal.style.display!=="none"?1288:1206);
 const dy=Math.min(0,(H-sB-m)-(oy+lastB*s)),RB=n=>{const r=HR[n];return[cx+(r[0]-379)*kb,oy+r[1]*s+dy+(r[3]-r[1])*(s-kb),(r[2]-r[0])*kb,(r[3]-r[1])*kb]};
 for(const n of["solo","hist","comp","desb","anal","act"])P(E[n],...RB(n));for(const n of["desb","anal","act"])E[n].style.fontSize=(HR[n][3]-HR[n][1])*kb*(n==="act"?.42:.36)+"px"}

/* ---------- escena 3D en vivo: el paisaje de la referencia con profundidad (parallax por altura), agua, cascadas, luz y polen ---------- */
const U3={dio:null,ok:null,R:null,sc:null,cam:null,mat:null,clk:null,raf:0,cur:null,idle:0,tex:null,msk:null,pts:null};
function u3Build(){const T=window.THREE;if(!T)return false;if(U3.sc)return true;
 const sc=new T.Scene();U3.sc=sc;U3.clk=new T.Clock();const cam=new T.OrthographicCamera(-1,1,1,-1,0,10);cam.position.z=1;U3.cam=cam;
 const ld=new T.TextureLoader();const tex=ld.load(urU("bg"));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;U3.tex=tex;
 const msk=ld.load(urU("masks"));U3.msk=msk;
 if(UK.bgm){const tb=ld.load(ukU("bgm"));tb.colorSpace=T.SRGBColorSpace;tb.anisotropy=8;tb.minFilter=T.LinearMipmapLinearFilter;U3.texK=tb;U3.mskK=ld.load(ukU("wmask"))}
 const mat=new T.ShaderMaterial({uniforms:{uT:{value:0},uMap:{value:tex},uMsk:{value:msk},uSc:{value:new T.Vector2(1,1)},uOf:{value:new T.Vector2(0,0)},uSway:{value:new T.Vector2(0,0)},uBlur:{value:0}},depthWrite:false,
  vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader:`uniform float uT,uBlur;uniform sampler2D uMap,uMsk;uniform vec2 uSc,uOf,uSway;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 uv=vUv*uSc+uOf;float yTop=1.-uv.y;
   float depth=smoothstep(.30,1.,yTop);uv+=uSway*(.25+depth*.9);
   vec4 M=texture2D(uMsk,uv);float lake=M.r,fall=M.g;
   vec2 w=vec2(sin(uv.y*260.+uT*2.2)*.0011,sin(uv.x*90.+uT*1.7)*.0007)*lake;uv+=w;
   vec3 c=texture2D(uMap,uv,uBlur).rgb;if(uv.x<0.||uv.x>1.){vec2 m=vec2(1.-abs(1.-mod(uv.x,2.)),uv.y);c=texture2D(uMap,m,5.).rgb*.78;}
   float st=n(vec2(uv.x*140.,uv.y*30.-uT*3.2));c+=fall*smoothstep(.55,.95,st)*.38;
   float sp=n(vec2(uv.x*220.+uT*.6,uv.y*600.));c+=lake*smoothstep(.8,.98,sp)*.35;
   float ray=smoothstep(.0,.9,1.-yTop*1.25)*(.5+.5*sin((uv.x*1.3-yTop*.9)*28.+uT*.35));c+=vec3(1.,.86,.6)*ray*.07*(1.-uBlur*.2);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`});U3.mat=mat;
 const q=new T.Mesh(new T.PlaneGeometry(2,2),mat);q.frustumCulled=false;sc.add(q);
 /* polen y luciérnagas */
 const N=70,g=new T.BufferGeometry(),p=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){p[i*3]=Math.random()*2-1;p[i*3+1]=Math.random()*1.4-.9;p[i*3+2]=0;ph[i]=Math.random()*6.3}
 g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("ph",new T.BufferAttribute(ph,1));
 const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:{value:0},uPx:{value:3}},
  vertexShader:"attribute float ph;uniform float uT,uPx;varying float vA;void main(){vec3 q=position;q.x+=sin(uT*.35+ph)*.06;q.y+=sin(uT*.27+ph*1.7)*.05;vA=.45+.55*sin(uT*1.6+ph*3.);gl_Position=vec4(q.xy,0.,1.);gl_PointSize=uPx*(1.+.6*sin(ph));}",
  fragmentShader:"varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vec3(1.,.95,.55)*a*vA,a*vA);}"});
 U3.pts=new T.Points(g,pm);U3.pts.frustumCulled=false;sc.add(U3.pts);return true}
function u3Renderer(){const T=window.THREE;if(U3.R)return U3.R;try{const R=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});R.outputColorSpace=T.SRGBColorSpace;R.domElement.className="ui3dCanvas";R.domElement.style.opacity="0";R.domElement.setAttribute("aria-hidden","true");U3.R=R;return R}catch(e){console.warn("UI3D",e);return null}}
function u3Dispose(){if(!U3.R)return;cancelAnimationFrame(U3.raf);U3.raf=0;try{U3.R.dispose();U3.R.forceContextLoss()}catch(e){}try{U3.R.domElement.remove()}catch(e){}U3.R=null}
function u3Frame(){U3.raf=0;const k=U3.cur;if(!k||!U3.R)return;const T=window.THREE,R=U3.R,cv=R.domElement,slot=cv.parentNode;if(!slot)return;
 const W=slot.clientWidth,H=slot.clientHeight;if(!W||!H){U3.raf=requestAnimationFrame(u3Frame);return}
 const dpr=Math.min(window.devicePixelRatio||1,3);if(R.getPixelRatio()!==dpr)R.setPixelRatio(dpr);const sz=R.getSize(new T.Vector2());if(sz.x!==W||sz.y!==H)R.setSize(W,H,false);
 const dt=Math.min(U3.clk.getDelta(),.05),t=U3.clk.elapsedTime,u=U3.mat.uniforms;u.uT.value=t;const home=k.name==="home",sw=home?.0045:.002;
 /* inicio: tu imagen en capas con profundidad + vida 3D (diorama.js); el Alan pintado se oculta y se usa el GLB */
 if(home&&window.DR_DIO&&U3.dio!==false){if(!U3.dio){try{U3.dio=window.DR_DIO(T)}catch(e){console.warn("DIO",e);U3.dio=false}}
  if(U3.dio){if(U3.dioReset){U3.dioReset=0;try{U3.dio.reset()}catch(e){}}const dd=Math.min(window.devicePixelRatio||1,2);if(R.getPixelRatio()!==dd){R.setPixelRatio(dd);R.setSize(W,H,false)}{const hr=U3.dio.heroReady&&U3.dio.heroReady();if(k.E&&k.E.alan){const v=hr?"hidden":"";if(k.E.alan.style.visibility!==v)k.E.alan.style.visibility=v}}
   U3.dio.update(t,dt,W,H);U3.dio.render(R,W,H);U3.raf=requestAnimationFrame(u3Frame);if(!U3.vis&&U3.dio.ready()){U3.vis=1;cv.style.opacity=""}
   /* arranque: la pantalla de carga se va recién cuando el inicio 3D ya se dibujó completo (paisaje + Alan) */
   if(!window.__drBUI&&k.name==="home"&&U3.dio.ready()&&U3.dio.heroReady&&U3.dio.heroReady()&&(U3.bootN=(U3.bootN||0)+1)>3&&window.drBootUI)window.drBootUI();return}}
 if(k.E&&k.E.alan&&k.E.alan.style.visibility)k.E.alan.style.visibility="";R.toneMapping=T.NoToneMapping;
 /* cover: misma proporción que el arte; el inicio usa exactamente el encuadre de las piezas */
 const ar=W/H,ia=RW/RH;let sx=ar/ia,sy=1;if(!home&&ar>ia){sx=1;sy=ia/ar}u.uSc.value.set(sx,sy);u.uOf.value.set((1-sx)/2,home?(1-sy)/2:(1-sy)*.7);
 /* fuera del inicio: fondo nítido del menú; rocas y selva quietas, solo se mueven el lago y las cascadas */
 const kk=!home&&U3.texK;u.uMap.value=kk?U3.texK:U3.tex;u.uMsk.value=kk?U3.mskK:U3.msk;
 if(home)u.uSway.value.set(Math.sin(t*.31)*sw,Math.sin(t*.23)*sw*.35);else u.uSway.value.set(0,0);u.uBlur.value=home||kk?0:3.2;
 U3.pts.material.uniforms.uT.value=t;U3.pts.material.uniforms.uPx.value=3*dpr;U3.pts.visible=home;
 /* Alan se mueve con el suelo (capa cercana) para que la profundidad se note */
 if(home&&k.E&&k.geo){const px=-u.uSway.value.x*1.15/sx*W,py=u.uSway.value.y*1.15/sy*H;k.E.alan.style.translate=px.toFixed(2)+"px "+py.toFixed(2)+"px";const fx=Q(k.s,".uiFx");if(fx)fx.style.translate=(px*.8).toFixed(2)+"px "+(py*.8).toFixed(2)+"px"}
 if(!u.uMap.value.image){U3.raf=requestAnimationFrame(u3Frame);return}
 R.render(U3.sc,U3.cam);if(!U3.vis){U3.vis=1;cv.style.opacity=""}U3.raf=requestAnimationFrame(u3Frame)}
function u3Run(k){if(U3.ok===false)return false;if(!u3Build()){U3.ok=false;document.body.classList.add("ui3dFail");window.drBootUI&&window.drBootUI();return false}const R=u3Renderer();if(!R){U3.ok=false;document.body.classList.add("ui3dFail");window.drBootUI&&window.drBootUI();return false}U3.ok=true;
 const slot=Q(k.s,".uiBg");if(R.domElement.parentNode!==slot){R.domElement.style.opacity="0";U3.vis=0;slot.insertBefore(R.domElement,slot.firstChild)}U3.cur=k;if(!U3.raf){U3.clk.getDelta();U3.raf=requestAnimationFrame(u3Frame)}return true}
function u3Stop(){U3.dioReset=1;if(U3.raf){cancelAnimationFrame(U3.raf);U3.raf=0}if(U3.cur&&U3.cur.E&&U3.cur.E.alan){U3.cur.E.alan.style.translate="";const D=U3.dio;if(!(D&&D.heroReady&&D.heroReady()))U3.cur.E.alan.style.visibility=""}U3.cur=null}

/* ---------- utilidades de pieles ---------- */
const vis=e=>!!e&&e.isConnected&&getComputedStyle(e).display!=="none";
const clickO=(root,sel)=>{const b=Q(root,sel);if(b){b.click();return true}return false};
function btn(cls,html,fn,aria){const b=document.createElement("button");b.type="button";b.className=cls;b.innerHTML=html;if(aria)b.setAttribute("aria-label",aria);b.addEventListener("click",e=>{e.stopPropagation();try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}fn()});return b}
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
function sign(t,sub,size){const s=el("div","uiSign");s.innerHTML='<div class="uiTxt" style="font-size:calc(var(--u)*'+(size||8.5)+')">'+t+"</div>"+(sub?"<small>"+sub+"</small>":"");return s}
function topBar(back,right){const t=el("div","uiTop");t.appendChild(back?btn("uiB uiW uiBack","⬅",back,"Volver"):el("span"));if(right)t.appendChild(right);else t.appendChild(el("span","",'<span style="display:inline-block;width:calc(var(--u)*13)"></span>'));return t}
function skinBase(host,name){const s=el("div","uiSkin");s.dataset.s=name;const bg=el("div","uiBg");bg.appendChild(kBg());s.appendChild(bg);const fg=el("div","uiFg");s.appendChild(fg);
 for(const ev of["pointerdown","pointerup","pointermove","touchstart","touchend"])s.addEventListener(ev,e=>e.stopPropagation());host.appendChild(s);return{s,bg,fg}}

const SK=[];/* {name,host(),build(),sync(),view,hero,win} */
const aScr=id=>()=>$(id);
const aOn=id=>()=>{const e=$(id);return!!e&&e.classList.contains("on")};

/* INICIO */
SK.push({name:"home",z:19,host:()=>$("drHome"),on:()=>{const h=$("drHome");return!!h&&h.style.display!=="none"&&vis(h)},build:homeBuild,sync:homeSync});

/* PERFIL (nativo con datos vivos: Alan pestañea y saluda; "Correr con Alan" bajo el nombre) */
const PF=[["best","ic_trofeo","Puntuación"],["fos","ic_amonite","Fósiles"],["eggs","ic_huevo","Huevos"],["gold","ic_huevo_esp","Huevos dorados"],["tracks","ic_huella","Huellas"],["mins","ic_mineral","Minerales"],["coins","ic_monedas","Monedas"]];
const PDTH=["th0","th1","th4","th2","th3"],PDN=["Chilesaurus","Stegouros","Gonkoken","Arackar","Atacamatitán"];
SK.push({name:"perfil",z:9e9,host:aScr("aPerfil"),on:aOn("aPerfil"),
 build(k){const H=$("aPerfil"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"perfil");H.classList.add("uiFull");
  const c=kCol(fg);c.classList.add("pfCol");c.append(kHdr(go("back")),kPlq("Mi Perfil"));
  const p=el("div","kPanel kPf");c.appendChild(p);
  const hd=el("div","pfHead");hd.innerHTML='<div class="pfAva"><div class="pfAvc"><div class="pfAvs"><img class="base" alt="Alan" src="'+ukU("av_sq")+'">'+(window.DR_HAND?'<img class="hand" alt="" src="'+blobURL(window.DR_HAND)+'">':"")+'<img class="bl b1" alt="" src="'+ukU("blink_h")+'"><img class="bl b2" alt="" src="'+ukU("blink_c")+'"></div></div><img class="pfHat" alt="" src="'+ukU("av_hat")+'"></div>';
  const nm=el("div","pfNm"),nt=el("div","kTile pfName",'<span class="v">Jugador</span>');nt.appendChild(btn("pfPen","✏️",go("ren"),"Cambiar nombre"));nm.appendChild(nt);
  const pickAlan=window.drCorrerCon;
  const al=kB("g pfAlan","🏃 Correr con Alan",()=>elegirMonta(k.s,pickAlan));nm.appendChild(al);hd.appendChild(nm);p.appendChild(hd);
  const st=el("div","kG2 pfSt");for(const x of PF){const t=el("div","kTile"+(x[0]==="coins"?" pfCo":""),kI(x[1])+'<div><div class="l">'+x[2]+'</div><div class="v" data-k="'+x[0]+'">0</div></div>');st.appendChild(t)}p.appendChild(st);
  p.appendChild(el("div","kSub pfSec","Mis Dinosaurios"));const dn=el("div","pfDn");k.dn=[];
  for(let i=0;i<5;i++){const b=btn("kDn",'<img alt="'+PDN[i]+'" src="'+ukU(PDTH[i])+'"><span class="dnL">'+PDN[i]+'</span>',go("pd"+i),PDN[i]);dn.appendChild(b);k.dn.push(b)}p.appendChild(dn);
  const f=el("div","kFoot kG2");f.append(kB("",kI("ic_col")+"Colección",go("cole")),kB("s",kI("ic_bita")+"Bitácora",go("bita")));c.appendChild(f);c.appendChild(el("div","uiPad"));
  k.v={nm:Q(nt,".v"),st,al}},
 sync(k){const H=$("aPerfil"),g=t=>((Q(H,'.aT[data-t="'+t+'"]')||{}).textContent||"").trim();const n=g("name")||"Jugador";if(k.v.nm.textContent!==n)k.v.nm.textContent=n;
  for(const x of PF){const e=Q(k.v.st,'[data-k="'+x[0]+'"]'),y=g(x[0])||"0";if(e.textContent!==y){e.textContent=y;e.setAttribute("data-n",String(Math.min(7,y.length)))}}
  const lk=H.querySelectorAll(".aV"),sl=H.querySelectorAll(".aSel");k.dn.forEach((b,i)=>{b.classList.toggle("lk",!!lk[i]&&lk[i].classList.contains("on"));b.classList.toggle("sel",!!sl[i]&&sl[i].classList.contains("on"))});
  const a=$("drAlanBtn"),G=window.drGet&&window.drGet(),mt=window.drMonta&&window.drMonta(),t=G&&G.spI===0?(mt?"✓ Montas al "+window.DR_MONTAS[mt].n:"✓ Corres con Alan"):"🏃 Correr con Alan";if(k.v.al.textContent!==t)k.v.al.textContent=t}});

/* COLECCIÓN (nativa: botones grandes con íconos recortados y conteo) */
const cnt=id=>{const s=$(id),a=s?s.querySelectorAll(".drT"):[];let n=0;for(const t of a)if(t.classList.contains("si"))n++;return a.length?n+" de "+a.length:""};
SK.push({name:"cole",z:9e9,host:aScr("aColeccion"),on:aOn("aColeccion"),
 build(k){const H=$("aColeccion"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"cole");H.classList.add("uiFull");
  const c=kCol(fg);c.append(kHdr(go("cBack")),kPlq("Mi Colección","de Explorador",20));const L=el("div","kList");L.style.cssText="flex:1 1 0;justify-content:space-evenly;margin:0";k.sub={};
  for(const r of[["cAcc","ic_mochila","Ropa de Alan","","ropa",""],["cPie","ic_cristal","Piezas<br>especiales","bl","aPiezas","conseguidas"],["cMas","ic_trex","Mis mascotas","o","aMascotas","conseguidas"],["cObj","ex_cof","Objetos<br>especiales","g","obj",""]]){
   const b=kB("kBig "+r[3],(r[4]==="obj"?'<img alt="" class="icCof">':kI(r[1]))+'<span>'+r[2]+'<small data-c="'+r[4]+'" data-w="'+r[5]+'"></small></span>',r[4]==="obj"?()=>window.drOpenObj&&window.drOpenObj():r[4]==="ropa"?()=>window.drOpenRop&&window.drOpenRop():go(r[0]),r[2].replace("<br>"," "));b.style.cssText="--bh:calc(var(--u)*22.5);font-size:calc(var(--u)*6.6)";L.appendChild(b)}
  c.appendChild(L);const tb=$("drTb");if(tb){const t=kB("p","🛒 Tienda",()=>tb.click());t.style.cssText="--bh:calc(var(--u)*15);font-size:calc(var(--u)*6);width:70%";c.appendChild(t)}c.appendChild(el("div","uiPad"));k.L=L},
 sync(k){const ic=Q(k.L,".icCof");if(ic&&!ic.src&&window.DR_REG_ICO)ic.src=window.DR_REG_ICO.cof2;/* los íconos se cargan después de esta pantalla */
  for(const s of k.L.querySelectorAll("small[data-c]")){const v=s.dataset.c==="obj"?(window.drObjCnt?window.drObjCnt():""):s.dataset.c==="ropa"?(window.drRopCnt?window.drRopCnt():""):cnt(s.dataset.c),t=v?(v+" "+s.dataset.w).trim():"";if(s.textContent!==t)s.textContent=t}}});

/* BITÁCORA, ACCESORIOS, PIEZAS y MASCOTAS: pantallas nativas (13-dic). Cada elemento usa su dibujo pintado, a tamaño grande y
   sin recortes; al tocarlo se abre una ficha con la imagen completa y datos reales. La lógica sigue siendo la del juego. */
const ORDF=[4,3,2,1,5],NMF=["Chilesaurus","Stegouros","Arackar","Atacamatitán","Gonkoken"];
const FXI=[10.2,27.0,43.9,60.5,77.2],FYI=[62.9,74.5];
const FOSX=["Los cráneos permiten estudiar la forma de los dientes, el tamaño de los ojos e incluso las cavidades del cerebro y del oído.",
 "Los ammonites eran moluscos marinos emparentados con calamares y pulpos. Se extinguieron hace unos 66 millones de años, igual que los dinosaurios no avianos.",
 "Un hueso se fosiliza cuando los minerales del agua subterránea reemplazan poco a poco su interior hasta volverlo piedra.",
 "Las huellas son icnofósiles: no son parte del animal sino el rastro de su paso. Muestran su tamaño, cómo caminaba y a qué velocidad.",
 "El esmalte es la parte más dura del cuerpo, por eso los dientes se conservan muy bien. Su forma (hoja, cono o sierra) indica la dieta.",
 "En los saurópodos las vértebras eran enormes y tenían cavidades de aire que aligeraban el peso del cuello y la cola.",
 "Los huevos fósiles permiten saber cómo nacían los dinosaurios y a veces conservan embriones en su interior.",
 "Una garra era un hueso cubierto de queratina. La queratina casi nunca se fosiliza, por eso suele hallarse solo el hueso interno.",
 "Los coprolitos son excrementos fosilizados. Al estudiarlos se descubren restos de plantas, huesos o escamas de lo que comió el animal.",
 "Cuando aparecen varios huesos de un mismo animal juntos se puede reconstruir mejor su esqueleto, como ocurrió con el Chilesaurus."];
const PETX={m1:"No era un dinosaurio: era un pterosaurio, un reptil volador del Cretácico Tardío.",m2:"Tenía tres cuernos y una gola ósea. Vivió al final del Cretácico en Norteamérica.",m3:"Era del tamaño de un pavo y tenía plumas. Vivió en Asia hace unos 75 millones de años.",m4:"Tenía dos crestas sobre la cabeza. Vivió en el Jurásico Temprano en Norteamérica.",m5:"Fue uno de los primeros dinosaurios descritos (1825). Tenía una espina en lugar de pulgar.",m6:"Tenía placas en el lomo y cuatro púas en la cola. Vivió en el Jurásico Tardío.",m7:"Su cresta hueca le servía para emitir sonidos graves. Vivió en el Cretácico Tardío.",m8:"Tenía el cráneo en forma de cúpula, con hueso muy grueso. Vivió en el Cretácico Tardío.",m9:"Tenía armadura de placas y una maza en la cola. Vivió en el Cretácico Tardío.",m10:"Saurópodo gigante del Jurásico Tardío, de más de 20 m de largo.",m11:"Tenía una gran vela en el lomo y cazaba cerca del agua. Vivió en el Cretácico, en el norte de África.",m12:"Vivió al final del Cretácico en Norteamérica y medía unos 12 m. Tenía una mordida muy potente."};
const fosIc=(()=>{const C={};return i=>{const N=window.DR_FOSILES_IMG;if(N&&N[i])return N[i];/* hechos en Blender (fuente/fosiles) */if(C[i])return C[i];const im=Q($("aBitacora"),".aStage>img");if(!im||!im.complete||!im.naturalWidth)return"";
 const W=im.naturalWidth,H=im.naturalHeight,x=FXI[i%5]/100*W,y=FYI[(i/5)|0]/100*H,w=.149*W,h=.105*H*.74,c=document.createElement("canvas");c.width=c.height=240;
 try{c.getContext("2d").drawImage(im,x+w*.06,y+h*.06,w*.88,h*.94,0,0,240,240);return C[i]=c.toDataURL("image/webp",.92)}catch(e){return""}}})();
const FOSN=()=>window.DR_FOSILES||[];
/* ventana emergente de una pieza (la imagen se ve completa) */
function openCard(sk,o){let m=Q(sk,".bfM");if(m)m.remove();m=el("div","bfM");const card=el("div","kPanel bfCard");
 card.innerHTML=(o.img||o.lock?'<div class="bfBig'+(o.lock?" lk":"")+'">'+(o.img?'<img alt="" src="'+o.img+'">':"")+(o.lock?'<i>🔒</i>':"")+"</div>":"")+"<div class=\"kSub\">"+o.title+"</div>"+o.lines.map(l=>'<div class="kTxt">'+l+"</div>").join("");
 const bar=el("div","bfBar"+(o.col?" col":""));for(const b of(o.btns||[])){const x=kB(b.c||"",b.t,()=>{if(b.f)b.f();if(b.keep)return;m.remove()});bar.appendChild(x)}bar.appendChild(kB("s","Cerrar",()=>m.remove()));card.appendChild(bar);m.appendChild(card);
 m.addEventListener("click",e=>{if(e.target===m)m.remove()});sk.appendChild(m)}
/* ¿Con quién corre Alan? A pie o montado en uno de los cinco dinos (24-dic: todos abiertos; dibujos de dinos/montas) */
/* cambia el corredor de Alan (a pie o montado) en el inicio y en la carrera */
window.drCorrerCon=h=>{try{localStorage.setItem("drHomeHero",h)}catch(e){}const D=U3.dio;try{if(D&&D.setHero)D.setHero(h)}catch(e){}if(window.drSetSp)window.drSetSp(0)};
function elegirMonta(sk,pick){const G=window.drGet&&window.drGet(),va=G&&G.spI===0?(window.drMonta()||"alan"):"";
 openCard(sk,{title:"Correr con Alan",lines:["¿Con quién quieres correr?"]});const card=Q(sk,".bfM .bfCard"),g=el("div","mtG");card.classList.add("mtC");
 for(const h of["alan",...Object.keys(window.DR_MONTAS)]){const n=h==="alan"?"Alan a pie":window.DR_MONTAS[h].n;
  const b=btn("mtB"+(h===va?" sel":""),'<img alt="" src="'+(window.DR_MONTA_IMG||{})[h]+'"><span>'+n+"</span>",()=>{pick(h);const m=Q(sk,".bfM");if(m)m.remove()},n);g.appendChild(b)}
 card.insertBefore(g,Q(card,".bfBar"))}
SK.push({name:"bita",z:9e9,host:aScr("aBitacora"),on:aOn("aBitacora"),
 build(k){const H=$("aBitacora");const{fg}=skinBase(H,"bita");H.classList.add("uiFull");
  const c=kCol(fg);c.append(kHdr(()=>clickO(H,'.aH[data-h="bBack"]')),kPlq("Bitácora","Aquí anotas tus descubrimientos",21));
  const p=el("div","kPanel kBt");c.appendChild(p);
  p.appendChild(el("div","kSub","Mis Dinosaurios"));const dn=el("div","pfDn");k.dn=[];
  ORDF.forEach((fi,i)=>{const b=btn("kDn",'<img alt="'+NMF[i]+'" src="'+ukU("th"+i)+'"><span class="dnL">'+NMF[i]+'</span><span class="bdSt"></span>',()=>clickO(H,'.aH[data-h="bd'+i+'"]'),NMF[i]);dn.appendChild(b);k.dn.push(b)});p.appendChild(dn);
  p.appendChild(el("div","kSub","Mis Fósiles"));const fi=el("div","kInf","<span></span>");k.fi=Q(fi,"span");fi.appendChild(kB("o noBite","¿Cómo se ganan?",()=>comoFosil(k.s)));p.appendChild(fi);const fg2=el("div","bfG");k.fo=[];
  FOSN().forEach((f,i)=>{const b=btn("bfI",'<img alt="" src=""><span>'+f.n+"</span><i>🔒</i>",()=>{const has=window.drFosHas?window.drFosHas(i):true,n=window.drFosCount?window.drFosCount(i):0;
   openCard(k.s,{img:fosIc(i),lock:!has,title:f.n,lines:has?[f.t,FOSX[i]||"",n?"Lo has encontrado "+n+(n===1?" vez":" veces")+" en la pista.":"Desbloqueado por el modo prueba."]:["Aún no lo encuentras. Sale en la pista, en los cofres o al vencer a un guardián. Los que te faltan aparecen más seguido."],btns:has?[]:[{c:"o",t:"¿Cómo se ganan?",f:()=>setTimeout(()=>comoFosil(k.s),0)}]})},f.n);fg2.appendChild(b);k.fo.push(b)});p.appendChild(fg2);
  const ft=el("div","kTile bfFoot",'<div><div class="l"></div></div>');ft.addEventListener("click",()=>{if(window.drExp&&window.drExp.tengo("libreta"))window.drOpenLib()});k.ft=Q(ft,".l");c.appendChild(ft);c.appendChild(el("div","uiPad"))},
 sync(k){const s=window.drSV||{},nf=FOSN().filter((_,i)=>window.drFosHas?window.drFosHas(i):true).length,ti='<b>'+nf+' de '+FOSN().length+' descubiertos</b><br>Tienes '+Math.max(0,(s.fos|0)-(s.fosSp|0))+' 🦴 para gastar';if(k.ti!==ti){k.ti=ti;k.fi.innerHTML=ti}
  const lb=window.drExp&&window.drExp.tengo("libreta")?"✍️ Escribir en mi libreta de campo":"¡Descubre, colecciona y completa tu bitácora!";if(k.ft.textContent!==lb)k.ft.textContent=lb;ORDF.forEach((fi,i)=>{const b=k.dn[i],ok=window.drFichaOK?window.drFichaOK(fi):true,w=window.drFichaWait?Math.ceil(window.drFichaWait(fi)/60):0;b.classList.toggle("lk",!ok);b.classList.toggle("sel",ok);
   const st=Q(b,".bdSt"),t=ok?"":Math.round((window.drDinoPct?window.drDinoPct(fi):0)*100)+" %";if(st.textContent!==t)st.textContent=t});
  k.fo.forEach((b,i)=>{const has=window.drFosHas?window.drFosHas(i):true;b.classList.toggle("lk",!has);const im=Q(b,"img");if(!im.dataset.s){const u=fosIc(i);if(u){im.src=u;im.dataset.s="1"}}})}});

function gridScreen(name,id,title,sub,cols,kind){SK.push({name,z:9e9,host:aScr(id),on:aOn(id),
 build(k){const H=$(id);const{fg}=skinBase(H,name);H.classList.add("uiFull");const c=kCol(fg);c.append(kHdr(()=>clickO(H,'.aH[data-h="sBack"]')),kPlq(title,sub,20));
  const p=el("div","kPanel kGp");if(kind==="pie"){const fi=el("div","kInf","<span></span>");k.fi=Q(fi,"span");fi.appendChild(kB("o noBite","¿Cómo se ganan?",()=>comoPieza(k.s)));p.appendChild(fi)}const g=el("div","kGg");g.style.setProperty("--cols",String(cols));p.appendChild(g);c.appendChild(p);c.appendChild(el("div","uiPad"));k.g=g;k.items=[];k.built=false},
 sync(k){const H=$(id),st=Q(H,".aStage"),im=st&&Q(st,":scope>img");if(!im)return;const ts=st.querySelectorAll(".drT");
  if(!k.built){if(!ts.length||!im.complete||!im.naturalWidth)return;k.built=true;
   ts.forEach(t=>{const r=[parseFloat(t.style.left),parseFloat(t.style.top),parseFloat(t.style.width),parseFloat(t.style.height)];const b=btn("kG","",()=>{},t.dataset.id);b.innerHTML="";const cr=crop(im.src,r,"kCr");cr.style.width="100%";b.appendChild(cr);b.appendChild(el("s","kGn",((window.drShopIT||[]).find(x=>x[0]===t.dataset.id)||[])[2]||""));if(b.lastChild.textContent.split(" ").some(w=>w.length>14))b.lastChild.style.fontSize="calc(var(--u)*2.7)";b.appendChild(el("i","kGl","🔒"));b.appendChild(el("b","kGq","✓"));b.appendChild(el("u","kGe","EQUIPADA"));
    b.onclick=()=>{try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}cardFor(k,t,r,im.src)};k.g.appendChild(b);k.items.push({b,t,r,cr})})}
  if(k.fi){const f=window.drFrag?window.drFrag():{n:0,de:6},P=(((window.DR_CFG||{}).economia||{}).premios||{}).piezas||{},ti="Tesoros de la prehistoria. Con las 10 ganas "+(+P.monedas||0).toLocaleString("es-CL")+" 🪙 y "+(P.oro|0)+" 🌟.<br><b>Fragmentos 🧩 "+f.n+" de "+f.de+"</b>";if(k.ti!==ti){k.ti=ti;k.fi.innerHTML=ti}}
  k.items.forEach(x=>{setCrop(x.cr,im.src);const own=x.t.classList.contains("si");x.b.classList.toggle("lk",!own);const eq=[...st.querySelectorAll(".drEqB.on")].some(e=>e.style.left===x.t.style.left&&e.style.top===x.t.style.top);x.b.classList.toggle("eq",eq)})}});
 /* ficha de cada pieza */
 function cardFor(k,t,r,src){const id=t.dataset.id,it=(window.drShopIT||[]).find(x=>x[0]===id)||[],own=t.classList.contains("si"),name=it[2]||id;
  const cr=document.createElement("canvas");const base={img:"",lock:false,title:name,lines:[],btns:[]};
  /* la imagen del elemento, completa */
  const imgEl=Q($(k.host?k.host().id:id),".aStage>img");let dataUrl="";
  if(imgEl&&imgEl.complete&&imgEl.naturalWidth){const W=imgEl.naturalWidth,Hh=imgEl.naturalHeight,sx=r[0]/100*W,sy=r[1]/100*Hh,sw=r[2]/100*W,sh=r[3]/100*Hh;cr.width=Math.round(sw);cr.height=Math.round(sh);try{cr.getContext("2d").drawImage(imgEl,sx,sy,sw,sh,0,0,cr.width,cr.height);dataUrl=cr.toDataURL("image/webp",.92)}catch(e){}}
  base.img=dataUrl;base.big=1;
  if(kind==="pie"){const pi=window.drPieInfo&&window.drPieInfo(id);base.title=pi?pi.name:name;base.lines=own?["¡Ya es parte de tu colección!","Vale "+(pi?pi.fos:it[3])+" 🦴 en la Tienda."]:["Cómo conseguirla:","🏆 Haz "+(pi?pi.pts.toLocaleString("es-CL"):"?")+" puntos en una carrera","🛒 Cómprala por "+(pi?pi.fos:it[3])+" 🦴 fósiles","🧩 Junta fragmentos en Misiones o búscala en los cofres"];base.lock=!own;if(!own)base.btns.push({c:"o",t:"Ir a la Tienda",f:irTie})}
  else if(kind==="pet"){const eq=[...Q(k.s.parentNode,".aStage").querySelectorAll(".drEqB.on")].some(e=>e.style.left===t.style.left&&e.style.top===t.style.top);base.lines=[PETX[id]||"",own?(eq?"Está equipada: te acompaña en la próxima carrera.":"Equípala para que te acompañe en la carrera."):"Se compra en la Tienda por "+(+it[3]||0).toLocaleString("es-CL")+" monedas 🪙."];base.lock=!own;
   if(!own)base.btns.push({c:"o",t:"Ir a la Tienda",f:()=>window.drOpenShop&&window.drOpenShop("pet",id)});
   if(own)base.btns.push({c:eq?"o":"g",t:eq?"Guardar":"Equipar",f:()=>t.click()})}
  openCard(k.s,base)}}
/* cómo se consiguen los fósiles y las piezas: los números salen de la configuración, así el texto nunca miente */
const irMis=()=>window.drOpenMis&&window.drOpenMis("h"),irTie=()=>window.drOpenShop&&window.drOpenShop("pie");
function comoFosil(sk){const j=((window.DR_CFG||{}).economia||{}).jefeFosiles||[3,1];openCard(sk,{title:"Cómo se ganan los fósiles",col:1,lines:["🏃 <b>En la pista:</b> pasa por encima de los que brillan sobre el camino.","🎁 <b>En los cofres:</b> el de Arenisca trae 1, el de Ammonites 3 y el del Depredador 6.","⚔️ <b>Venciendo guardianes:</b> "+j[0]+" la primera vez y "+j[1]+" las siguientes.","Sirven para completar tu bitácora, comprar piezas especiales y desbloquear dinosaurios."],btns:[{c:"o",t:"Ganar cofres en Misiones",f:irMis}]})}
function comoPieza(sk){const f=window.drFrag?window.drFrag():{n:0,de:6};openCard(sk,{title:"Cómo se ganan las piezas",col:1,lines:["🧩 <b>Con fragmentos:</b> las 3 misiones de hoy dan 1 y el cofre de la semana da 2. Con "+f.de+" armas una pieza.","🏆 <b>Con puntaje:</b> cada pieza pide una marca en una sola carrera.","🎁 <b>En los cofres:</b> mientras más grande el cofre, más probable.","💎 <b>En la pista:</b> muy de vez en cuando brilla una.","🛒 <b>En la Tienda:</b> se compran con fósiles 🦴."],btns:[{c:"o",t:"Ver misiones",f:irMis},{c:"p",t:"Ir a la Tienda",f:irTie}]})}
gridScreen("pie","aPiezas","Piezas especiales","Mi colección de explorador",3,"pie");
gridScreen("mas","aMascotas","Mis mascotas","Mi colección de explorador",3,"pet");

/* GAME OVER */
SK.push({name:"defeat",z:9e9,host:aScr("aDefeat"),on:aOn("aDefeat"),
 build(k){const H=$("aDefeat"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"defeat");H.classList.add("uiFull");
  /* 22-dic: el panel mide lo que ocupa su contenido (antes se estiraba y dejaba huecos); arriba, el cráneo de la lámina y abajo un dato para leer */
  const c=kCol(fg);c.appendChild(kHdr(null));const hb=el("div","uiFlex"),im=Q(H,".aStage>img"),cr=crop(im&&im.src,[20,.6,62,13.6],"uiFade");cr.style.cssText+=";height:100%;max-width:100%";hb.style.marginBottom="calc(var(--u)*-3)";hb.appendChild(cr);c.append(hb,kPlq("¡Game Over!"));
  const p=el("div","kPanel");p.style.cssText="flex:none;align-items:center;gap:calc(var(--u)*3)";
  const res=el("div","rsB");p.style.padding="calc(var(--u)*11) calc(var(--u)*10) calc(var(--u)*10)";
  const sc=el("div","kTile",kI("ic_trofeo")+'<div><div class="l">Tu puntuación</div><div class="v">0</div></div>');sc.style.cssText="--th:calc(var(--u)*16);width:100%";p.append(sc,res);
  const b1=kB("o",'<span class="kBi">'+icon("retry")+"Volver a jugar</span>",go("dRetry")),b2=kB("p",'<span class="kBi">'+icon("plus")+'<span>Revivir<small>🪙 <span class="k">100</span> monedas</small></span></span>',go("dRev")),b3=kB("bl",'<span class="kBi">'+icon("home")+"Menú principal</span>",go("dHome"));
  for(const b of[b1,b2,b3]){b.style.width="100%";b.style.setProperty("--bh","calc(var(--u)*17)");b.style.fontSize="calc(var(--u)*6.6)";p.appendChild(b)}c.appendChild(p);const da=el("div","rsD");c.append(da,el("div","uiPad"));k.v={sc:Q(sc,".v"),k:Q(b2,".k"),res,b2,da,cr,im}},
 sync(k){const a=($("drDefeatScore")||{}).textContent||"0",cc=($("drReviveCost")||{}).textContent||"100";if(k.v.sc.textContent!==a)k.v.sc.textContent=a;if(k.v.k.textContent!==cc)k.v.k.textContent=cc;const qd=window.drReviveQueda?window.drReviveQueda():1;k.v.b2.style.display=qd>0?"":"none";if(window.drResPinta)window.drResPinta(k.v.res,true);if(k.v.im&&k.v.im.src)setCrop(k.v.cr,k.v.im.src);const rr=window.drRunRes||1;if(k.v.rr!==rr){k.v.rr=rr;k.v.da.textContent=window.drDato?window.drDato():""}}});

/* NUEVO RÉCORD */
SK.push({name:"record",z:9e9,host:aScr("aRecord"),on:aOn("aRecord"),hero3d:true,
 build(k){const H=$("aRecord"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"record");H.classList.add("uiFull");
  const c=kCol(fg);c.append(kHdr(null),kPlq("¡Nuevo Récord!"));const hb=el("div","uiFlex uiHeroSlot");const img=Q(H,".aStage>img");const cr=crop(img&&img.src,[4,0,92,35.5],"uiFade ui3dHide");cr.style.height="100%";hb.appendChild(cr);c.appendChild(hb);
  const p=el("div","kPanel");p.style.cssText="flex:none;gap:calc(var(--u)*2);padding:calc(var(--u)*9) calc(var(--u)*8) calc(var(--u)*8)";
  const sc=el("div","kTile",kI("ic_trofeo")+'<div><div class="l">Puntaje</div><div class="v">0</div></div>');sc.style.setProperty("--th","calc(var(--u)*17)");p.appendChild(sc);
  const st=el("div","kG2");st.style.gridTemplateColumns="repeat(3,minmax(0,1fr))";st.innerHTML=[["eggs","ic_huevo","Huevos"],["fos","ic_amonite","Fósiles"],["coins","ic_monedas","Monedas"]].map(x=>'<div class="kTile rsT">'+kI(x[1])+'<div><div class="l">'+x[2]+'</div><div class="v" data-k="'+x[0]+'">0</div></div></div>').join("");const res=el("div","rsB");p.append(st,res);c.appendChild(p);
  const f=el("div","kFoot kG2");f.append(kB("o",'<span class="kBi">'+icon("retry")+"Otra vez</span>",go("rRetry")),kB("bl",'<span class="kBi">'+icon("home")+"Menú</span>",go("rHome")));c.appendChild(f);c.appendChild(el("div","uiPad"));k.heroSlot=hb;k.v={sc:Q(sc,".v"),st,res}},
 sync(k){const H=$("aRecord"),g=t=>((Q(H,'.aT[data-t="'+t+'"]')||{}).textContent||"0");const v=g("score");if(k.v.sc.textContent!==v)k.v.sc.textContent=v;for(const x of["eggs","fos","coins"]){const e=Q(k.v.st,'[data-k="'+x+'"]'),y=g(x);if(e.textContent!==y)e.textContent=y}if(window.drResPinta)window.drResPinta(k.v.res,false)}});

/* NUEVA FICHA */
SK.push({name:"ficha",z:9e9,host:aScr("aFicha"),on:aOn("aFicha"),hero3d:true,
 build(k){const H=$("aFicha");const{fg}=skinBase(H,"ficha");H.classList.add("uiFull");
  const c=kCol(fg);c.append(kHdr(null),kPlq("¡Nueva ficha!","de dinosaurio",20));
  const hb=el("div","uiFlex uiHeroSlot");const img=Q(H,".aStage>img");const cr=crop(img&&img.src,[8,20,84,54],"uiFade ui3dHide");cr.style.height="100%";hb.appendChild(cr);c.appendChild(hb);
  const b=kB("o","🐾 Desbloquear dinosaurio",()=>clickO(H,'.aH[data-h="fGo"]'));b.style.cssText="width:100%;--bh:calc(var(--u)*19);font-size:calc(var(--u)*6.2)";c.appendChild(b);
  c.appendChild(el("div","uiPad"));k.heroSlot=hb}});

/* COMPETIR (arte de los dinos arriba, nítido; tres botones fósil) */
SK.push({name:"comp",z:24,host:()=>$("drComp"),on:()=>{const e=$("drComp");return!!e&&e.style.display==="flex"},
 build(k){const H=$("drComp"),go=d=>()=>clickO(H,'.drCH[data-c="'+d+'"]');const{fg}=skinBase(H,"comp");
  const c=kCol(fg);c.append(kHdr(go("back")),kPlq("Competir","Elige cómo quieres jugar",20));
  const hb=el("div","uiFlex");hb.style.cssText="margin-bottom:calc(var(--u)*-9)";hb.appendChild(cutSprite("cut_comp","comp"));c.appendChild(hb);
  const L=el("div","kList");L.style.cssText="gap:calc(var(--u)*3.2);margin:0;position:relative;z-index:2";
  for(const x of[["local",BONESTICK,"Competir local","En este mismo dispositivo","g"],["red","📶","Red local","Juega por Wi-Fi","bl"],["online","🌐","Multijugador online","Juega con amigos","o"]]){
   const b=kB("kBig "+x[4],'<span class="ie">'+x[1]+'</span><span>'+x[2]+"<small>"+x[3]+"</small></span>",go(x[0]),x[2]);b.style.cssText="--bh:calc(var(--u)*19);font-size:calc(var(--u)*6.6)";L.appendChild(b)}
  c.appendChild(L);c.appendChild(el("div","uiPad"))}});

/* MULTIJUGADOR (red local): las dos crías de dino quedan arriba, nítidas */
SK.push({name:"red",z:24,host:()=>$("drRed"),on:()=>{const e=$("drRed");return!!e&&e.style.display==="flex"},
 build(k){const H=$("drRed"),go=d=>()=>clickO(H,'.drCH[data-r="'+d+'"]');const{fg}=skinBase(H,"red");
  const c=kCol(fg);c.append(kHdr(go("volver")),kPlq("Multijugador","Elige qué quieres hacer",20));
  const hb=el("div","uiFlex");hb.style.cssText="margin-bottom:calc(var(--u)*-12)";hb.appendChild(cutSprite("cut_red","red"));c.appendChild(hb);
  const L=el("div","kList");L.style.cssText="gap:calc(var(--u)*3.4);margin:0;position:relative;z-index:2";
  for(const x of[["crear",BONESTICK,"Crear sala","o"],["unir","👥","Unirse a sala","bl"]]){const b=kB("kBig "+x[3],'<span class="ie">'+x[1]+"</span><span>"+x[2]+"</span>",go(x[0]),x[2]);b.style.cssText="--bh:calc(var(--u)*"+(x[0]==="crear"?27:21)+");font-size:calc(var(--u)*"+(x[0]==="crear"?9:7.6)+")";L.appendChild(b)}
  c.appendChild(L);const b3=kB("","⬅ Volver",go("volver"));b3.style.width="60%";c.appendChild(b3);c.appendChild(el("div","uiPad"))}});


/* ELIGE TU DESAFÍO: cuatro botones de piedra con los íconos de la lámina pintada */
SK.push({name:"diff",z:9e9,host:aScr("aDiff"),on:aOn("aDiff"),
 build(k){const H=$("aDiff"),go=d=>()=>clickO(H,'.aH[data-h="'+d+'"]');const{fg}=skinBase(H,"diff");H.classList.add("uiFull");
  const c=kCol(fg);c.append(kHdr(null),kPlq("Elige tu desafío","¿Qué tan difícil será tu recorrido?",23));
  const L=el("div","kList");L.style.cssText="gap:calc(var(--u)*3.4);margin:0;flex:1 1 0;justify-content:center";k.ic=[];
  const im=Q(H,".aStage>img"),src=im&&im.src;
  for(const x of[["easy","Fácil","g",37.8,"Para aprender: ayudas seguidas y puedes revivir 3 veces"],["medium","Medio","o",48.8,"Menos ayudas. Cada golpe te quita fruta. Revives 2 veces"],["hard","Difícil","o hard",59.8,"Rápido y con pocas ayudas. Revives una sola vez"],["extreme","Extremo","r",70.8,"Sin revivir y casi sin ayudas. Gana medallas únicas"]]){
   const b=kB("kBig "+x[2],"<span>"+x[1]+"<small>"+x[4]+"</small></span>",go(x[0]),x[1]);b.style.cssText="--bh:calc(var(--u)*27);font-size:calc(var(--u)*7.6)";
   const ic=crop(src,[16.9,x[3]-.7,15.2,10.2],"");ic.style.cssText+=";position:absolute;left:calc(var(--bh)*.1);top:50%;transform:translateY(-50%);height:calc(var(--bh)*.86);border-radius:50%;filter:drop-shadow(0 3px 2px #0007)";b.appendChild(ic);k.ic.push(ic);L.appendChild(b)}
  c.appendChild(L);const bb=kB("s","⬅ Volver",go("back"));bb.style.cssText="width:56%;align-self:center";c.appendChild(bb);c.appendChild(el("div","uiPad"))},
 sync(k){const im=Q($("aDiff"),".aStage>img");if(im&&im.src)for(const ic of k.ic)setCrop(ic,im.src)}});

/* PAUSA: panel de troncos sobre el juego, con botones de piedra */
SK.push({name:"pausa",z:16,no3d:1,host:()=>$("pz"),on:()=>{const e=$("pz");return!!e&&!e.hidden&&getComputedStyle(e).display!=="none"},
 build(k){const H=$("pz"),go=d=>()=>clickO(H,'[data-a="'+d+'"]');const{s,fg}=skinBase(H,"pausa");const bg0=Q(s,".uiBg");if(bg0)bg0.remove();
  const c=kCol(fg);c.style.justifyContent="center";
  const p=el("div","kPanel uiPzP");p.appendChild(kPlq("Pausa"));
  const sc=el("div","kTile",kI("ic_trofeo")+'<div><div class="l">Puntos</div><div class="v">0</div></div>');sc.style.cssText="--th:calc(var(--u)*17);width:92%";p.appendChild(sc);
  for(const x of[["g",'<span class="kBi">'+icon("play")+"Continuar</span>","go"],["o",'<span class="kBi">'+icon("retry")+"Reiniciar</span>","re"],["",'<span class="kBi">'+icon("menu")+"Menú</span>","mn"],["bl",'<span class="kBi">'+icon("sound")+"Sonido</span>","sn"]]){const b=kB(x[0],x[1],go(x[2]),x[1].replace(/<[^>]+>/g,"").trim());b.style.cssText="width:100%;--bh:calc(var(--u)*16);font-size:calc(var(--u)*7.4)";p.appendChild(b)}
  c.appendChild(p);k.v=Q(sc,".v")},
 sync(k){const m=((($("pzs")||{}).textContent)||"").match(/\d[\d.,]*/),v=m?m[0]:"0";if(k.v.textContent!==v)k.v.textContent=v}});

/* MUNDOS: la lámina pintada de mundos (con sus candados) dentro del marco, con logo y letrero */
/* 20-dic: mundos por AÑO DE HALLAZGO del fósil. Cada tarjeta lleva el dinosaurio y el lugar (no "Mundo N"). La imagen de la tarjeta sale de la casilla del escenario (drSLOT). */
const WORLDS2=[["ARACKAR · 1993","Humedal de Hornitos","¿Qué guarda este lugar?"],["ATACAMATITÁN · 2001","Quebrada del Tolar","¿Qué guarda este lugar?"],["CHILESAURUS · 2004","Valle del Toqui","¿Qué guarda este lugar?"],["GONKOKEN · 2013","Loma Koken","¿Qué guarda este lugar?"],["STEGOUROS · 2018","Cerro Guido","¿Qué guarda este lugar?"]];
SK.push({name:"mundos",z:30,host:()=>$("drLevelScreen"),on:()=>{const e=$("drLevelScreen");return!!e&&getComputedStyle(e).display!=="none"&&e.getClientRects().length>0},
 build(k){const H=$("drLevelScreen");const{fg}=skinBase(H,"mundos");H.classList.add("uiWinN");
  const c=kCol(fg);c.append(kHdr(()=>{const b=$("drLevelBack");if(b)b.click()}),kPlq("Carrera rápida","Elige tu mundo",21));
  const L=el("div","kList kWorlds");c.appendChild(L);c.appendChild(el("div","uiPad"));k.L=L;k.items=[]},
 sync(k){const H=$("drLevelScreen"),st=$("wStage"),im=st&&Q(st,":scope>img");if(!im||!im.complete||!im.naturalWidth)return;const qs=st.querySelectorAll(".wQ");if(!qs.length)return;
  /* 19-dic: cada mundo usa solo su versión 2.0 hecha en Blender (Aysén, Atacama, Toqui, Hornitos, Magallanes): 5 tarjetas, sin duplicados ni selector.
     Los módulos drM2..drM6 están siempre activos y cada uno se enciende solo en su mundo (WIN). */
  const SL=window.drSLOT||[0,1,2,3,4];if(!k.items.length){[0,1,2,3,4].forEach(i=>{const q=qs[SL[i]];if(!q)return;const r=[parseFloat(q.style.left),parseFloat(q.style.top),parseFloat(q.style.width),parseFloat(q.style.height)],w=WORLDS2[i]||["MUNDO "+(i+1),"",""];
    const b=btn("kWd2 w"+(i+1),'<span class="wIc"></span><span class="wTx"><span class="wN">'+w[0]+'</span><span class="wT">'+w[1]+'</span><span class="wD">'+w[2]+'</span></span><span class="wGo"><svg viewBox="0 0 48 48"><path d="M12 6l30 18-30 18z" fill="#fff" stroke="#6b2a00" stroke-width="3" stroke-linejoin="round"/></svg></span>',()=>{const t=st.querySelector('.wHot[data-world="'+i+'"]')||st.querySelectorAll(".wQ")[i];if(t)t.click()},w[1]+" ("+w[0]+")");
    const ic=document.createElement("img");ic.src=urU("wd"+i);ic.alt="";ic.draggable=false;ic.style.cssText="width:100%;height:100%;object-fit:cover;display:block";b.querySelector(".wIc").appendChild(ic);k.L.appendChild(b);k.items.push(b)})}
  if(window.drCapitulo)k.items.forEach((b,i)=>{const c=window.drCapitulo(i,false),d=Q(b,".wD"),t=(c.jefeOK&&window.drM100?"Mundo al "+window.drM100.pct(i)+" % · ":"")+(c.dinoOK?"✓ "+c.dinoN+" rescatado":(c.jefeOK?"✓ Jefe · Rescate: ":"Rescate del "+c.dinoN+": ")+Math.round(window.drDinoPct(c.dino)*100)+" %");if(d.textContent!==t)d.textContent=t;b.style.display=c.abierto?"":"none"});
  /* 23-dic: los mundos que faltan no se muestran: una sola tarjeta misteriosa que lleva al Modo Historia */
  if(!k.mis){k.mis=btn("kWd2 wQm",'<span class="wIc">?</span><span class="wTx"><span class="wN">MODO HISTORIA</span><span class="wT">Mundo por descubrir</span><span class="wD">🔒 Se abre al avanzar en la historia</span></span>',()=>{const b=$("drLevelBack");if(b)b.click();if(window.drViaje)window.drViaje()},"Mundo por descubrir: se abre en Modo Historia");k.L.appendChild(k.mis)}
  k.mis.style.display=window.drCapitulo&&!window.drCapitulo(4,false).abierto?"":"none"}});

/* ---------- ventana: coloca el panel original dentro del hueco responsivo ---------- */
function fitWin(k){const H=k.host(),st=Q(H,k.stSel||".aStage"),w=k.winEl;if(!st||!w)return;const[x,y,ww,hh]=k.win.rect;
 if(!k.win.W){const im=Q(st,"img");if(!im||!im.naturalWidth)return;k.win.W=im.naturalWidth;k.win.H=im.naturalHeight}
 w.style.setProperty("--ar",String((k.win.W*ww)/(k.win.H*hh)));
 const r=w.getBoundingClientRect(),hr=H.getBoundingClientRect(),sw=st.offsetWidth,sh=st.offsetHeight;if(!sw||!sh||!r.width)return;
 const s=r.width/(sw*ww/100),tx=r.left-hr.left-sw*x/100*s,ty=r.top-hr.top-sh*y/100*s;
 const tf="translate("+tx.toFixed(2)+"px,"+ty.toFixed(2)+"px) scale("+s.toFixed(5)+")",cp="inset("+y+"% "+(100-x-ww)+"% "+(100-y-hh)+"% "+x+"% round "+(2.2/s).toFixed(2)+"%)";
 if(k.feather){const mk2="linear-gradient(to bottom,transparent "+y+"%,#000 "+(y+3.5)+"%,#000 "+(y+hh-3.5)+"%,transparent "+(y+hh)+"%)";if(st.style.webkitMaskImage!==mk2){st.style.webkitMaskImage=mk2;st.style.maskImage=mk2}}
  if(st.style.transform!==tf)st.style.transform=tf;if(st.style.clipPath!==cp){st.style.clipPath=cp;st.style.webkitClipPath=cp}}

/* ---------- ciclo: construir pieles, sincronizar, mover la escena 3D ---------- */
function ensure(k){if(k.s)return true;const H=k.host();if(!H)return false;try{k.build(k);k.s=Q(H,'.uiSkin[data-s="'+k.name+'"]')}catch(e){console.warn("UI skin",k.name,e);k.s=null;return false}return!!k.s}
const FLO=["drAnBtn","drLockBox","drAlanBtn"];
function reserve(k){const H=innerHeight;let need=0;for(const id of FLO){const e=$(id);if(!e||!e.getClientRects().length)continue;const r=e.getBoundingClientRect();if(r.height<4||r.top<H*.6||getComputedStyle(e).visibility==="hidden")continue;const tp=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!tp||!(e===tp||e.contains(tp)))continue;need=Math.max(need,H-r.top+6)}
 const p=Q(k.s,".uiPad");if(!p)return;const fg=Q(k.s,".uiFg"),pb=parseFloat(getComputedStyle(fg).paddingBottom)||0,v=Math.max(0,need-pb)+"px";if(p.style.height!==v)p.style.height=need?v:""}
function hubLogo(){for(const id of["drL2Lobby","drLanN"]){const h=$(id);if(h&&!Q(h,":scope>.kLogo")){const l=el("div","kLogo");l.setAttribute("role","img");l.setAttribute("aria-label","DinoRun");const hd=Q(h,".l2h");h.insertBefore(l,hd||h.firstChild)}}
 const h=$("drCompHub");if(h&&!Q(h,":scope>.kLogo")){const l=el("div","kLogo");l.setAttribute("role","img");l.setAttribute("aria-label","DinoRun");h.insertBefore(l,h.firstChild)}
  const r=$("drRank");if(r&&r.style.display!=="none"&&r.clientHeight)rkLayout(r)}
function rkLayout(r){const st=Q(r,"#rkStage");if(!st)return;const u=parseFloat(st.style.getPropertyValue("--u"))||0;if(!u)return;const H=r.clientHeight;
  let hd=Q(r,":scope>.uiRkHead");if(!hd){hd=el("div","uiRkHead");hd.append(el("div","kLogo"),kPlq("Ranking global"));r.appendChild(hd)}
  const fr=Q(st,".rkFrame")||(()=>{const f=el("div","rkFrame");st.insertBefore(f,Q(st,"#rkPanel"));return f})(),pn=Q(st,"#rkPanel");
  if(pn&&!Q(pn,".rkHd")){const h=el("div","rkHd","<span>POS.</span><span>JUGADOR</span><span>PUNTOS</span><span>MUNDO</span><span>DINO</span>");pn.insertBefore(h,pn.firstChild)}
  const headH=Math.min(300*u,H*.23),tTop=headH+2*u,tH=161*u,pTop=tTop+tH+26*u,bH=125*u,pBot=H-bH-56*u-6,pH=Math.max(160*u,pBot-pTop);
  const key=[u.toFixed(4),H].join("|");if(st.dataset.lk===key&&Q(st,".rkTab").style.getPropertyPriority("top")==="important"&&pn.style.getPropertyPriority("top")==="important")return;st.dataset.lk=key;
  const S=(e,p,v)=>{if(e)e.style.setProperty(p,v,"important")};
  st.querySelectorAll(".rkTab").forEach(b=>S(b,"top",tTop+"px"));
  S(pn,"top",pTop+"px");S(pn,"height",pH+"px");
  S(fr,"left",(40*u)+"px");S(fr,"top",(pTop-12*u)+"px");S(fr,"width",(760*u)+"px");S(fr,"height",(pH+24*u)+"px");
  S(Q(st,"#rkFoot"),"top",(pBot+10*u)+"px");S(Q(st,"#rkBack"),"top",(pBot+46*u)+"px");
  const b=headH,uu=Math.min(innerWidth*.01,innerHeight*.0052,b/33),cs="left:"+st.offsetLeft+"px;top:0px;width:"+st.offsetWidth+"px;height:"+b+"px;--u:"+uu.toFixed(3)+"px;padding-top:"+Math.max(0,Math.min(b*.06,8)).toFixed(1)+"px";if(hd.dataset.st!==cs){hd.dataset.st=cs;hd.style.cssText=cs}}
function tick(){
 /* 26-dic: con el diseño jurásico (jurasico/) estas pieles no se arman ni dibujan; quedan por si el diseño nuevo no puede encender */
 if(window.drJur&&window.drJur.on){if(U3.R){u3Stop();u3Dispose()}return}
 try{hubLogo()}catch(e){}
 const G=window.drGet&&window.drGet();let top=null;
 let homeV=false;for(const k of SK){if(!ensure(k))continue;let on=false;try{on=k.on()}catch(e){}if(k.name==="home")homeV=on;if(!on)continue;if(!top||k.z>=top.z)top=k;try{k.sync&&k.sync(k)}catch(e){}try{reserve(k)}catch(e){}if(k.win)fitWin(k)}
 document.body.classList.toggle("uiHomeVis",homeV);
 if(top&&!top.no3d&&!(window.drF3Open&&window.drF3Open())&&!(G&&G.state==="play"&&!top)){U3.idle=0;if(U3.cur!==top||!U3.raf)u3Run(top)}
 else if(U3.R){u3Stop();if(G&&G.state==="play"&&++U3.idle>8)u3Dispose()}}
/* el lienzo 3D vive mientras haya menús (así volver al inicio, tienda o mundos es inmediato); solo se libera al correr. Ciclo rápido en menús, lento en carrera */
let iv=0;function startLoop(){if(iv)return;const lp=()=>{iv=setTimeout(()=>{try{tick()}catch(e){}lp()},(window.drGet&&(window.drGet()||{}).state==="play")?250:70)};lp()}
function setMode(){document.body.dataset.ui=mode;document.body.classList.remove("ui3dFail");U3.ok=U3.ok===false?null:U3.ok;startLoop();tick()}
window.drKit={el,btn,kB,kI,kPlq,kHdr,kCol,kBg,ukU,urU,openCard,Q};window.drDioGet=()=>U3.dio;window.drBlobURL=blobURL;window.drUIStyle=()=>mode;
addEventListener("resize",()=>{setTimeout(tick,60)});
{const w=setInterval(()=>{if(!document.body)return;clearInterval(w);setMode()},100)}
})();

