(function(){var C=parent.DR_CFG||{},T=C.tienda||{};
IT.forEach(function(i){var c=T[i[0]];if(c){if(c.precio!=null)i[3]=+c.precio;if(c.mundo!=null)i[5]=+c.mundo;if(c.nombre)i[2]=c.nombre;if(c.texto)i[6]=c.texto}});
var S=parent.drSkins?parent.drSkins():[];S.forEach(function(s){if(s.i>0)IT.push(["k"+s.i,"ski",s.n,s.pr,"g",0,"Aspecto de color para tu dinosaurio",s.c,s.c2])});
CAT.ski="Aspectos";})();
function hx(n){return "#"+("000000"+(n|0).toString(16)).slice(-6)}
function cu(k){return k=="c"?"🪙":k=="g"?"🌟":"🦴"}
function bal(k){var v=V();return k=="c"?(v.coins|0):k=="g"?(v.gold|0):((v.fos|0)-(v.fosSp|0))}
function skn(id){var a=P.drSkins?P.drSkins():[];return a[+id.slice(1)]}
function has(id){if(id.charAt(0)=="k"){var s=skn(id);return !!(s&&s.own)}return V().shopOwn.indexOf(id)>=0}
function wlock(it){return it[4]=="c"&&((V().story|0)-1)<(it[5]|0)}
function buy(id){var it=info(id),k=it[4];if(has(id)||bal(k)<it[3]||wlock(it))return;
 if(k=="g"){if(P.drSkinBuy&&P.drSkinBuy(+id.slice(1))&&P.drSkinSet)P.drSkinSet(+id.slice(1));sel=id;draw();return}
 if(k=="c")V().coins-=it[3];else V().fosSp=(V().fosSp|0)+it[3];
 V().shopOwn.push(id);if(P.drSyncPets)P.drSyncPets();P.drSave();if(P.drShopChanged)P.drShopChanged();sel=id;draw()}
function useSkin(id){if(P.drSkinSet&&P.drSkinSet(+id.slice(1)))draw()}
function pic(it){if(it[1]=="ski")return '<div class="img skF" onclick="pick(&quot;'+it[0]+'&quot;)"><img alt="Dinosaurio '+it[2]+'" data-k="'+it[0].slice(1)+'" src="'+(P.drFotoPiel?P.drFotoPiel(+it[0].slice(1)):"")+'"></div>';
 return '<div class="img" onclick="pick(&quot;'+it[0]+'&quot;)"><img alt="'+it[2]+'" src="'+((function(){try{return parent.drEdShopImg&&parent.drEdShopImg(it[0])}catch(e){return null}})()||IMG[it[0]])+'"></div>'}
function card(it){var o=has(it[0]),k=it[4],sh=bal(k)<it[3],wl=wlock(it),b;
 if(o){if(it[1]=="ski"){var s=skn(it[0]);b=s&&s.on?'<div class="own eq">✓ EN USO</div>':'<button class="buy" onclick="useSkin(&quot;'+it[0]+'&quot;)">USAR</button>'}
  else b=it[1]=="pet"&&P.drEquipPet?(P.drPetSel&&P.drPetSel()==it[0]?'<div class="own eq">✓ EQUIPADA</div>':'<button class="buy" onclick="eqp(&quot;'+it[0]+'&quot;)">EQUIPAR</button>'):'<div class="own">✓ TUYO</div>'}
 else if(wl)b='<button class="buy" disabled>🔒 Mundo '+((it[5]|0)+1)+'</button>';
 else b='<button class="buy" '+(sh?"disabled":"")+' onclick="buy(&quot;'+it[0]+'&quot;)">'+fmt(it[3])+' '+cu(k)+'</button>';
 return '<div class="it'+(sel==it[0]?" sel":"")+'" id="i_'+it[0]+'">'+pic(it)+b+'</div>'}
function setInfo(){var el=$("info"),it=sel&&info(sel);
 if(it&&it[1]==tab){var k=it[4],o=has(it[0]),h='<span><b>'+it[2]+'</b> · '+it[6];if(!o&&wlock(it))h+=' · Se abre al llegar al <b>Mundo '+((it[5]|0)+1)+'</b>';else if(!o&&bal(k)<it[3])h+=' · Te faltan <b>'+fmt(it[3]-bal(k))+' '+cu(k)+'</b>';el.innerHTML=h+'</span>';return}
 if(tab=="alm"){var r={c:0,f:0,g:0};IT.forEach(function(i){if(!has(i[0]))r[i[4]]+=i[3]});el.innerHTML='<span>Falta para completar todo: <b>'+fmt(r.c)+' 🪙</b> · <b>'+fmt(r.f)+' 🦴</b> · <b>'+fmt(r.g)+' 🌟</b></span>';return}
 var t=tot(tab),m=tab=="pie"?"Se compran con fósiles 🦴, que solo se descubren corriendo. ":tab=="ski"?"Se compran con huevos dorados 🌟 de la pista. ":"Se compran con monedas 🪙. ";
 el.innerHTML='<span>'+m+(tab=="ski"?'Cambian el color de tu dinosaurio, también cuando lleva a Alan. No dan poderes':'Toca una tarjeta para ver su poder')+' · Colección completa: <b>'+fmt(t.s)+'\u00a0'+cu(tab=="pie"?"f":tab=="ski"?"g":"c")+'</b></span>'}
function draw(){$("wc").textContent="🪙 "+fmt(bal("c"));$("wf").textContent="🦴 "+fmt(bal("f"))+"  🌟 "+fmt(bal("g"));
 var T=[["pet","Mascotas"],["acc","Accesorios"],["pie","Piezas"],["ski","Aspectos"],["alm","Almacén"]];
 $("nav").innerHTML='<button class="mej" onclick="try{parent.drProgreso([&quot;mej&quot;],&quot;⚡ Mejoras permanentes&quot;)}catch(e){}">⚡ Mejoras</button>'+T.map(function(x){return '<button class="'+(tab==x[0]?"on":"")+'" onclick="tab=&quot;'+x[0]+'&quot;;sel=null;draw()">'+x[1]+'</button>'}).join("");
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

/* Aspectos: cada tarjeta muestra su nombre y qué hace (cambia el COLOR de tu dinosaurio en la carrera) */
(function(){
 var st=document.createElement("style");st.textContent=".skN{position:absolute;left:0;right:0;bottom:5%;text-align:center;font:400 13px/1.05 DRLilita,sans-serif;color:#fff;-webkit-text-stroke:1.4px #0009;paint-order:stroke fill;text-shadow:0 2px 0 #0007;pointer-events:none}.img{position:relative}.img.skF{background:radial-gradient(circle at 50% 38%,#fff6d6,#e9c983 58%,#b98544)}.img.skF img{position:absolute;left:4%;top:9%;width:92%!important;height:66%!important;object-fit:contain!important;filter:drop-shadow(0 4px 3px #0006)}.skHd{grid-column:1/-1;text-align:center;font:700 12px/1.25 DRBaloo,sans-serif;color:#5a2a06;padding:2px 6px 4px}";
 document.head.appendChild(st);
 function fix(){try{var P=parent,S=P.drSkins?P.drSkins():[],g=document.getElementById("gw");if(!g)return;
  var cs=g.querySelectorAll('.it[id^="i_k"]');if(!cs.length)return;
  cs.forEach(function(c){var f=c.querySelector("img[data-k]");if(f&&!f.getAttribute("src")&&P.drFotoPiel)f.src=P.drFotoPiel(+f.dataset.k);if(c.dataset.sk)return;c.dataset.sk=1;var s=S[+c.id.slice(3)],im=c.querySelector(".img");if(!s||!im)return;
   var b=document.createElement("b");b.className="skN";b.textContent=s.n;im.appendChild(b);var u=c.querySelector("button.buy:not([disabled])");if(u&&/USAR/.test(u.textContent))u.textContent="USAR COLOR"});
 }catch(e){}}
 setInterval(fix,500);
})();
