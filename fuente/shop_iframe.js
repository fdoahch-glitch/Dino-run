(function(){var C=parent.DR_CFG||{},T=C.tienda||{};
IT.forEach(function(i){var c=T[i[0]];if(c){if(c.precio!=null)i[3]=+c.precio;if(c.mundo!=null)i[5]=+c.mundo;if(c.nombre)i[2]=c.nombre;if(c.texto)i[6]=c.texto}});
/* la ropa de Alan viene de ropa/ropa.js: mismos precios e íconos que el Ropero */
var RP=parent.drRopa;if(RP){IT=IT.filter(function(i){return i[1]!="acc"});var Z=IT.findIndex(function(i){return i[1]=="pie"});RP.R.filter(function(r){return !r.o}).forEach(function(r,j){IT.splice(Z+j,0,[r.id,"acc",r.n,r.p,r.m,0,r.tx]);IMG[r.id]=(parent.DR_ROPA_ICO||{})[r.id]})}
CAT.acc="Ropa de Alan";
/* mascotas y piezas: las tarjetas hechas en Blender (tienda/) reemplazan a los dibujos */
var TJ=parent.DR_TARJETAS||{};for(var id in TJ)IMG[id]=TJ[id]})();
function cu(k){return k=="c"?"🪙":k=="g"?"🌟":"🦴"}
function bal(k){var v=V();return k=="c"?(v.coins|0):k=="g"?(v.gold|0):((v.fos|0)-(v.fosSp|0))}
function has(id){return V().shopOwn.indexOf(id)>=0}
function wlock(it){return it[4]=="c"&&((V().story|0)-1)<(it[5]|0)}
function buy(id){var it=info(id),k=it[4];if(has(id)||bal(k)<it[3]||wlock(it))return;
 if(k=="c")V().coins-=it[3];else if(k=="g")V().gold-=it[3];else V().fosSp=(V().fosSp|0)+it[3];
 V().shopOwn.push(id);if(P.drSyncPets)P.drSyncPets();P.drSave();if(P.drShopChanged)P.drShopChanged();sel=id;draw()}
/* nombre en español sobre la madera de la tarjeta (los dibujos traían nombres en inglés o mal escritos) y precio siempre a la vista */
function pic(it){var ro=it[1]=="acc";return '<div class="img'+(ro?" ropa":(it[1]=="pie"?" pie":"")+((parent.DR_TARJETAS||{})[it[0]]?" tj":""))+'" onclick="'+(ro&&tab=="alm"?'ropero(&quot;'+it[0]+'&quot;)':'pick(&quot;'+it[0]+'&quot;)')+'"><img alt="'+it[2]+'" src="'+((function(){try{return parent.drEdShopImg&&parent.drEdShopImg(it[0])}catch(e){return null}})()||IMG[it[0]])+'"><span class="nm"><span>'+it[2].replace("T-Rex",'<span style="white-space:nowrap">T-Rex</span>')+'</span></span>'+(tab=="alm"?"":'<span class="pz">'+fmt(it[3])+' '+cu(it[4])+'</span>')+'</div>'}
function ropero(id){if(P.drOpenRop)P.drOpenRop(id,draw)}
function card(it){var o=has(it[0]),k=it[4],sh=bal(k)<it[3],wl=wlock(it),b;
 if(o)b=it[1]=="pet"&&P.drEquipPet?(P.drPetSel&&P.drPetSel()==it[0]?'<div class="own eq">✓ EQUIPADA</div>':'<button class="buy" onclick="eqp(&quot;'+it[0]+'&quot;)">EQUIPAR</button>'):'<div class="own">✓ TUYO</div>';
 else if(wl)b='<button class="buy" disabled>🔒 Mundo '+((it[5]|0)+1)+'</button>';
 else b='<button class="buy" '+(sh?"disabled":"")+' onclick="buy(&quot;'+it[0]+'&quot;)">COMPRAR</button>';
 return '<div class="it'+(sel==it[0]?" sel":"")+'" id="i_'+it[0]+'">'+pic(it)+b+'</div>'}
function setInfo(){var el=$("info"),it=sel&&info(sel);
 if(it&&it[1]==tab){var k=it[4],o=has(it[0]),h='<span><b>'+it[2]+'</b> · '+it[6];if(!o&&wlock(it))h+=' · Se abre más adelante en <b>Modo Historia</b>';else if(!o&&bal(k)<it[3])h+=' · Te faltan <b>'+fmt(it[3]-bal(k))+' '+cu(k)+'</b>';el.innerHTML=h+'</span>';return}
 if(tab=="alm"){var r={c:0,f:0,g:0};IT.forEach(function(i){if(!has(i[0]))r[i[4]]+=i[3]});el.innerHTML='<span>Falta para completar todo: <b>'+fmt(r.c)+' 🪙</b> · <b>'+fmt(r.f)+' 🦴</b> · <b>'+fmt(r.g)+' 🌟</b></span>';return}
 var t=tot(tab);
 el.innerHTML=tab=="pie"?'<span>Se compran con fósiles 🦴. También las ganas con fragmentos 🧩 en <b>Misiones</b>, en cofres, con puntaje o en la pista. Las 10 cuestan <b>'+fmt(t.s)+'\u00a0🦴</b></span>':'<span>Se compran con monedas 🪙. Toca una tarjeta para ver su poder · Las '+t.n+' cuestan <b>'+fmt(t.s)+'\u00a0🪙</b></span>'}
function draw(){$("wc").textContent="🪙 "+fmt(bal("c"));$("wf").textContent="🦴 "+fmt(bal("f"))+"  🌟 "+fmt(bal("g"));
 var T=[["pet","Mascotas"],["acc","Ropa de Alan"],["pie","Piezas"],["alm","Almacén"]];
 $("nav").innerHTML='<button class="mej" onclick="try{parent.drProgreso([&quot;mej&quot;],&quot;⚡ Mejoras permanentes&quot;)}catch(e){}">⚡ Mejoras</button>'+T.map(function(x){return '<button class="'+(tab==x[0]?"on":"")+'" onclick="'+(x[0]=="acc"&&P.drOpenRop?"ropero()":'tab=&quot;'+x[0]+'&quot;;sel=null;draw()')+'">'+x[1]+'</button>'}).join("");
 $("gw").innerHTML=tab=="alm"?store():shop();layout();setInfo()}

(function(){var st=document.createElement("style");st.textContent=
"#nav{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;overflow:visible!important;gap:5px 6px!important}"+
"#nav button{width:100%!important;min-width:0!important;white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;max-width:none!important;padding-left:12px!important;padding-right:12px!important}"+
".tab{background:linear-gradient(#7a5226,#4f3315)!important;border-color:#3a230d!important;box-shadow:inset 0 0 0 3px #a8742f,inset 0 0 30px #0006!important}";
document.head.appendChild(st)})();

/* 13-dic: la tienda con la paleta y las piezas de la interfaz nueva (troncos, piedra fósil, verde sobre madera) */
(function(){var UK={};try{UK=parent.DR_UIKIT||{}}catch(e){}
 if(!UK.k_frame)return;var r=document.documentElement.style;
 ["k_frame","k_inner","k_btn_green","k_btn_stone","k_btn_orange","k_btn_wood","k_btn_blue","k_tile","k_plaque","bgm"].forEach(function(k){if(UK[k])r.setProperty("--"+k.replace(/_/g,"-"),"url("+UK[k]+")")});
 try{if(UK.f_lilita){var st0=document.createElement("style");st0.textContent="@font-face{font-family:DRLilita;font-weight:400;src:url("+UK.f_lilita+");size-adjust:86%}";document.head.appendChild(st0)}[["DRBaloo","f_baloo8","800"],["DRBaloo","f_baloo6","600"]].forEach(function(f){if(UK[f[1]])new FontFace(f[0],"url("+UK[f[1]]+")",{weight:f[2]}).load().then(function(x){document.fonts.add(x)})})}catch(e){}
 var st=document.createElement("style");st.textContent=
 "body{background:#1d2a12 var(--bgm) 50% 30%/cover no-repeat!important;font-family:DRBaloo,'Trebuchet MS',system-ui,sans-serif!important}"+
 "header{background:none!important;border:0!important;box-shadow:none!important}"+
 ".ttl{font-family:DRLilita,'Trebuchet MS',sans-serif!important;font-weight:400!important;color:#9be84f!important;-webkit-text-stroke:3px #1f3a08;paint-order:stroke fill;text-shadow:0 3px 0 #1f3a08,0 6px 8px #000a!important;letter-spacing:.02em}"+
 "#x{background:radial-gradient(circle at 35% 30%,#d08d45,#8a4b1a 70%)!important;border:3px solid #4a2209!important;color:#fff!important;box-shadow:inset 0 0 0 2px #e9b05a,0 3px 4px #0008!important}"+
 ".pill{background:linear-gradient(#4a2a10,#2a1606)!important;border:2px solid #d9a441!important;color:#fff!important;box-shadow:0 2px 3px #0008}"+
 "#nav button{border-style:solid!important;border-width:0!important;border-radius:0!important;border-image:var(--k-btn-stone) 45% 15.6% fill/15px stretch!important;background:none!important;color:#5a2a06!important;font-family:DRLilita,sans-serif!important;font-weight:400!important;text-shadow:0 1px 0 #fff8!important;box-shadow:none!important;padding:4px 16px 8px!important;min-height:36px;font-size:15px!important;border-image-width:17px!important}"+
 "#nav button.on{border-image-source:var(--k-btn-green)!important;color:#fff!important;-webkit-text-stroke:1px #1d5a0e;paint-order:stroke fill;text-shadow:0 2px 0 #1d5a0e!important}"+
 "#nav button.mej{border-image-source:var(--k-btn-orange)!important;color:#fff!important;-webkit-text-stroke:1px #7a3a04;paint-order:stroke fill;text-shadow:0 2px 0 #7a3a04!important}"+
 ".tab{background:var(--k-inner) center/cover!important;background-clip:padding-box!important;border-style:solid!important;border-color:transparent!important;border-width:15px 13px 13px!important;border-image:var(--k-frame) 24.4% fill/ 16px stretch!important;border-image-slice:24.4%!important;box-shadow:none!important;border-radius:0!important}"+
 ".buy,.own{border-style:solid!important;border-width:0!important;border-radius:0!important;border-image:var(--k-btn-green) 45% 15.6% fill/11px stretch!important;background:none!important;color:#fff!important;font-family:DRLilita,sans-serif!important;font-weight:400!important;-webkit-text-stroke:1px #1d5a0e;paint-order:stroke fill;text-shadow:0 2px 0 #1d5a0e!important;box-shadow:none!important}"+
 ".buy:disabled{border-image-source:var(--k-btn-stone)!important;color:#7a5a30!important;-webkit-text-stroke:0;text-shadow:0 1px 0 #fff8!important;filter:saturate(.7)}"+
 ".own.eq{border-image-source:var(--k-btn-orange)!important;color:#fff!important;-webkit-text-stroke:1px #7a3a04;text-shadow:0 2px 0 #7a3a04!important}"+
 ".it.sel .img{outline-color:#ffd84b!important;box-shadow:0 0 12px 3px #ffd84bcc!important}"+
 "#info{background:none!important;border-style:solid!important;border-width:0!important;border-radius:0!important;border-image:var(--k-tile) 30% 15% fill/14px stretch!important;color:#ffe9c4!important;font-family:DRBaloo,sans-serif!important;font-weight:700!important;text-shadow:0 1px 0 #2a1204;height:auto!important;min-height:44px!important;padding:8px 16px!important;font-size:12px!important;line-height:1.3!important;box-sizing:border-box!important;overflow:visible!important}"+
 ".buy:disabled{font-size:12px!important;letter-spacing:-.02em;white-space:nowrap}";
 document.head.appendChild(st)})();

/* rótulo y precio de cada tarjeta */
(function(){var st=document.createElement("style");st.textContent=
 ".nm{position:absolute;left:2%;right:2%;bottom:1%;height:29%;padding:0 2%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:9%/34%;background:linear-gradient(#9a5a26,#6a3410);box-shadow:inset 0 0 0 2px #c98a3a,0 1px 2px #0008;color:#fff;font:400 var(--nf,11px)/1 DRLilita,sans-serif;-webkit-text-stroke:.6px #3a1706;paint-order:stroke fill;text-shadow:0 1px 0 #3a1706;pointer-events:none;overflow:hidden}"+
 ".pz{position:absolute;right:-1px;top:-1px;padding:.28em .5em;border-radius:0 0 0 .7em;background:linear-gradient(#ffe27a,#f0a21c);box-shadow:0 1px 3px #0009;color:#4a2306;font:800 calc(var(--fs,14px)*.92)/1 DRBaloo,sans-serif;white-space:nowrap;pointer-events:none}"+
 ".img.ropa{background:radial-gradient(circle at 50% 38%,#fff6d6,#e9c983 58%,#b98544)}.img.ropa img{position:absolute;left:8%;top:5%;width:84%!important;height:70%!important;object-fit:contain!important;filter:drop-shadow(0 3px 2px #0005)}"+
 ".pie .nm{height:36%}.img.tj .nm{height:23%}.img.pie.tj .nm{height:29%}.mini .pie .nm,.mini .nm{height:30%;font-size:calc(var(--lk,18px)*.27)}";document.head.appendChild(st)})();
/* en pantallas chicas las tarjetas no se achican hasta cortar el nombre: quedan 3 por fila y la lista se desliza */
(function(){var f0=fit;fit=function(el,n,btn){f0(el,n,btn);var gw=$("gw"),W=el.clientWidth,g=parseFloat(el.style.getPropertyValue("--gap"))||6;
 gw.classList.remove("desliza");if(btn&&el.children[0]&&el.children[0].clientWidth<84){var w=Math.floor((W-2*g-2)/3);
  el.style.gridTemplateColumns="repeat(3,"+w+"px)";el.style.setProperty("--fs",Math.max(10,Math.min(18,Math.round(w*.17)))+"px");el.style.setProperty("--lk",Math.round(w*.4)+"px");gw.classList.add("desliza")}
 [].forEach.call(el.querySelectorAll(".nm"),function(e){var w=e.clientWidth,l=Math.max.apply(null,e.textContent.split(" ").map(function(x){return x.length})),T=e.textContent.length;
  e.style.fontSize=Math.min(13,w*.135,w*1.62/l,T>20?w*.112:99).toFixed(1)+"px"})};
 var st=document.createElement("style");st.textContent="#gw.desliza{overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch}#gw.desliza #g{position:relative!important;inset:auto!important;align-content:start!important;padding-bottom:6px}@media(max-width:375px){#nav button{font-size:13px!important;padding-left:6px!important;padding-right:6px!important}}";document.head.appendChild(st)})();
