/* ===== AVISOS DE PROGRESO: textos que saltan en la pista, cartel de metas y anuncio de premios =====
   Los datos salen de progreso_inmodule.js y poderes_inmodule.js. Los premios los dibuja el diseño jurásico (drJur.premio). */
(function(){
const $=i=>document.getElementById(i),fmt=n=>Math.floor(+n||0).toLocaleString("es-CL");
const mk=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const st=mk("style");st.textContent=`
#drPops{position:fixed;left:0;right:0;top:38%;z-index:17;pointer-events:none;height:0}
#drPops b{position:absolute;left:0;right:0;text-align:center;font:400 clamp(19px,6.2vw,30px)/1.1 Lilita,'Trebuchet MS',sans-serif;-webkit-text-stroke:5px #2a1204;paint-order:stroke fill;animation:pops 1s ease-out forwards}
@keyframes pops{0%{transform:translateY(16px) scale(.5);opacity:0}18%{transform:translateY(0) scale(1.14);opacity:1}30%{transform:scale(1)}75%{opacity:1}100%{transform:translateY(-46px);opacity:0}}
/* con jefe, el centro queda despejado (pedido del dueño, 25-dic) */
body.drJefe #drPops{top:58%}body.drEntCine #drPops{visibility:hidden!important}
`;document.head.appendChild(st);
const pops=mk("div");pops.id="drPops";
/* #drMeta no se ve: carrera.js (diseño jurásico) lee de aquí la meta y la muestra en su cartel */
const meta=mk("div");meta.id="drMeta";
setInterval(()=>document.body.classList.toggle("drJefe",!!(window.drPodEstado&&window.drPodEstado()&&!document.body.classList.contains("drHomeOn")&&window.drBossOn&&window.drBossOn())),100);
window.drPop=(t,c)=>{while(pops.children.length>1)pops.firstChild.remove();const b=mk("b");b.textContent=t;b.style.color=c||"#fff";pops.appendChild(b);setTimeout(()=>b.remove(),1050)};
window.drMetaBanner=m=>{meta.innerHTML="<em>"+m.ic+"</em><div><b>"+m.t+"</b><small>"+m.s+(m.k==="mundo"||m.k==="dino"||m.k==="fos"?": "+fmt(m.v)+" de "+fmt(m.n):"")+"</small></div>";meta.classList.add("on");clearTimeout(meta._t);meta._t=setTimeout(()=>{meta.classList.remove("on");},3600)};

/* ---------- premios y victoria ---------- */
let ahora=null;
function celebra(o){ahora=o;const sigue=()=>{ahora=null;if(o.fin)o.fin()};if(window.drJur&&window.drJur.premio)window.drJur.premio(o,sigue);else sigue()}
/* pantalla de victoria al vencer al jefe máximo (la llama entrada_inmodule.js al terminar la derrota); la carrera sigue congelada hasta tocar el botón */
window.drVictoria=function(o,sigue){const r=window.drBossPremio||{},p=o.mundo,premio=()=>celebra({k:"jefe",p,t:"¡VICTORIA!",s:"Venciste al "+o.nombre,l:"<b>"+o.libre+"</b><br>+"+fmt(r.c)+" monedas · +"+fmt(r.g)+(r.g===1?" huevo dorado":" huevos dorados")+(r.nf?"<br>+"+fmt(r.nf)+(r.nf===1?" fósil":" fósiles"):"")+(r.first&&window.drCapitulo?"<br>Nuevo poder: "+window.drCapitulo(p).poder:""),b:"🏃 Seguir corriendo",fin:sigue});
 /* 27-dic: la primera vez, antes del premio se ve a Alan con el dinosaurio que quedó libre (jurasico/cuento.js) */
 if(!(window.drCuento&&window.drCuento.libera(p,premio)))premio()};
const enFin=()=>{const d=$("drDefeat"),r=$("drRecord");return!!(d&&!d.hidden||r&&!r.hidden)};
function monta(){document.body.append(pops,meta);
 setInterval(()=>{if(ahora||!(window.drCola||[]).length||!window.drJur||!window.drJur.premio)return;if(enFin()||document.body.classList.contains("drHomeOn"))celebra(window.drCola.shift())},400)}
document.body?monta():addEventListener("DOMContentLoaded",monta);
})();
