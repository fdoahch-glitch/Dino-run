/* ===== CONFIGURACIÓN GLOBAL DEL JUEGO (DR_CFG) =====
   Valores por defecto. Lo que se cambia en la tienda o en el Editor se guarda encima (localStorage "drCfgUser"). */
(function(){
const D={
 version:1,
 economia:{
  /* 22-dic: los mundos y dinosaurios se ganan por hitos, no por puntaje ni huevos sueltos (progreso_inmodule.js).
     Listas por posición: Hornitos, Quebrada del Tolar, Valle del Toqui, Loma Koken, Cerro Guido. La dificultad no multiplica los metros. */
  /* 23-dic: el mundo siguiente se abre venciendo al guardián en Modo Historia, sin metros extra */
  rescate:{metros:[15000,25000,35000,45000,60000],fosiles:[10,14,18,22,26]}, /* metros y fósiles del mundo (más su jefe) para rescatar a su dinosaurio */
  /* 22-dic: AYUDAS POR DIFICULTAD (solo carreras de un jugador). Antes en Extremo salían más ayudas por minuto que en Fácil.
     vidas: tope de corazones · fruta: frutas para recuperar un corazón · sube: cuántas más pide el siguiente · maxF: corazones por fruta en una carrera
     pierde: parte de la fruta juntada que se cae con cada golpe · hayFruta: parte de las filas de fruta que salen (las demás son huevos)
     relic/power/poder: multiplican la probabilidad por fila de reliquia, power-ups y poderes · escudo: parte de los power-ups que son escudo · dura: duración de los poderes
     lleno0→lleno1: parte de las filas de descanso que pasan a tener obstáculos, al empezar y tras "metros" (nunca durante el jefe)
     huellas/garras: cuántas cuesta la vida o el escudo de reserva (0 = no hay) · recarga: segundos del escudo del Estegosaurio · revivir: precio de cada vez; al acabarse la lista no se puede más */
  niveles:{
   easy:   {vidas:4,fruta:60, sube:30,maxF:2,pierde:0,  hayFruta:.6, relic:.33,power:.85,poder:.75,escudo:.25,dura:1,  lleno0:0,  lleno1:.15,metros:4000,huellas:5, garras:3,recarga:45,revivir:[100,200,400]},
   medium: {vidas:3,fruta:80, sube:40,maxF:2,pierde:.25,hayFruta:.45,relic:.17,power:.5, poder:.5, escudo:.2, dura:.9, lleno0:.1, lleno1:.4, metros:5000,huellas:8, garras:5,recarga:60,revivir:[200,500]},
   hard:   {vidas:3,fruta:100,sube:50,maxF:1,pierde:.5, hayFruta:.3, relic:.07,power:.27,poder:.28,escudo:.15,dura:.8, lleno0:.2, lleno1:.6, metros:6000,huellas:12,garras:8,recarga:75,revivir:[500]},
   extreme:{vidas:3,fruta:120,sube:60,maxF:1,pierde:1,  hayFruta:.25,relic:0,  power:.18,poder:.2, escudo:.1, dura:.7, lleno0:.3, lleno1:.75,metros:6000,huellas:0, garras:0,recarga:90,revivir:[]}},
  poderes:{prob:.04,vuelo:9,fuego:8,tormenta:6,lento:7,roca:12}, /* probabilidad por fila y segundos de cada poder */
  peligros:.11,                                      /* probabilidad de que una fila sea el peligro propio del mundo */
  powerUp:0.06, huevoDorado:0.04, reliquia:0.015, vidasMax:4, piezaPista:0.012,
  mulMonedas:{easy:1,medium:1.25,hard:1.5,extreme:2},
  mulPuntaje:{easy:1,medium:1.25,hard:1.5,extreme:2},
  revivir:[100,200,400],
  /* piezas especiales: cuántos fragmentos 🧩 forman una · jefeFosiles: fósiles por vencer a un guardián [la primera vez, después] */
  fragmentos:6,jefeFosiles:[3,1],
  mejoras:{costos:[300,800,1800,3500,6000],
   costosPor:{iman:[250,600,1400,2800,5000],x2:[400,1000,2200,4200,7000],salto:[300,800,1800,3400,5800],suerte:[600,1500,3200,6000,9500],escudo:[700,1900,4500],alas:[900,2200,4500,8000],poder:[700,1700,3600,6500]},
   pasos:{iman:.2,x2:.2,salto:.2,suerte:.1,escudo:1,alas:.15,poder:.15},max:{escudo:3,alas:4,poder:4}},
  /* 24-dic: METAS de cada carrera para que aparezca el guardián (jefes/metas_inmodule.js). m: metros · h: huevos · s: saltos sobre obstáculos · e: filas y atacantes esquivados.
     Medido: un bot que persigue huevos junta 50-130 por km (con ×2) y pasa 15-40 filas; un kilómetro son 35-70 s. jefeMetros queda solo para los duelos. */
  metasJefe:{m:[2000,2500,3000,3500,4000],h:[60,75,90,105,120],s:[8,9,10,11,12],e:[20,25,30,35,40]},
  /* 24-dic: CADA MUNDO AL 100 % (mundo100_inmodule.js). El guardián vale 70 % y cada misión 5 %; se juntan entre carreras. Un número por mundo, de Hornitos a Cerro Guido.
     h: huevos · f: frutas · s: obstáculos saltados · e: esquivados · n: mini jefes · j: veces que se vence al guardián. Cada misión paga monedas y fósiles, nunca vidas.
     Medido con un bot que no muere (por km, de Hornitos a Cerro Guido): huevos 78/67/38/56/43 · frutas 17/17/11/25/12 · saltos 6/4/6/6/4 · esquives 21/25/28/17/14. Una carrera con victoria son 7-9 km (el bot venció a los 5). */
  mundo100:{h:[500,625,750,875,1000],f:[150,190,225,260,300],s:[100,110,120,130,140],e:[250,310,375,400,400],n:[9,9,12,12,15],j:[3,3,4,4,5],monedas:[200,250,300,350,400],fosiles:[2,2,3,3,4]},
  jefeMetros:[1200,1400,1600,1800,2000],jefePremio:{monedas:150,oro:1,primeraMonedas:400,primeraOro:3},
  retos:{monedas:200,oro:2},                         /* cada reto de la semana */
  /* 23-dic: misiones, racha, temporada y eventos (fuente/regreso). Ningún premio da vidas.
     rachaMetros: lo que hay que correr para que cuente el día · nivelUno: ámbar del primer nivel · nivelBase/nivelSube: ámbar que pide cada uno de los siguientes · ambarDia: tope diario por correr
     temporada1: día en que termina la temporada del Explorador (después siguen las estaciones) · eventos: 1 enciende los eventos con fecha (hoy apagados)
     eventoFila: probabilidad de que una fila traiga el objeto del evento · evento: cuántos hay que juntar para cada uno de sus 4 premios */
  regreso:{temporada1:"2027-04-21",eventos:0,rachaMetros:500,nivelUno:100,nivelBase:300,nivelSube:20,ambarDia:60,eventoFila:.16,evento:[25,75,150,300]},preguntaMonedas:100,
  premios:{bitacora:{monedas:1000,oro:10},piezas:{monedas:2000,oro:20},fichas:{monedas:1500,oro:15}}
 },
 tienda:{
  /* ropa de Alan. moneda: c = monedas 🪙 · g = huevos dorados 🌟 */
  a1:{precio:800},a2:{precio:1000},a3:{precio:1200},a4:{precio:1400},a5:{precio:1600},
  a6:{precio:900},a7:{precio:25,moneda:"g"},a8:{precio:1100},a9:{precio:40,moneda:"g"},a10:{precio:2600},a11:{precio:80,moneda:"g"},a12:{precio:1800},
  m1:{precio:500,mundo:0},m2:{precio:650,mundo:0},m4:{precio:750,mundo:0},m3:{precio:900,mundo:0,nombre:"Velocirráptor"},
  m5:{precio:1500,mundo:1,texto:"+1 huevo dorado por carrera"},
  m7:{precio:1700,mundo:1,nombre:"Parasaurolofo"},m8:{precio:1900,mundo:1,nombre:"Paquicefalosaurio"},
  m6:{precio:2200,mundo:2,texto:"Escudo que se recarga solo"},
  m9:{precio:2500,mundo:2},

  m10:{precio:3800,mundo:3},

  m11:{precio:6500,mundo:4},m12:{precio:8000,mundo:4,nombre:"Tiranosaurio Rex"}
 },
 grafica:{auto:true},
 visual:{},
 editor:{}
};
function merge(a,b){if(!b||typeof b!=="object")return a;for(const k in b){const v=b[k];if(v&&typeof v==="object"&&!Array.isArray(v)&&a[k]&&typeof a[k]==="object"&&!Array.isArray(a[k]))merge(a[k],v);else a[k]=v}return a}
const C=JSON.parse(JSON.stringify(D));
/* cambios del editor de Windows (www/cambios_editor.js, subido a GitHub) */
const EP=window.DR_EDITOR_PACK;if(EP&&EP.cambios)merge(C,JSON.parse(JSON.stringify(EP.cambios)));
/* cambios locales hechos en la tienda o el Editor */
let U={};try{U=JSON.parse(localStorage.getItem("drCfgUser")||"{}")||{}}catch(e){}
merge(C,U);
/* lo del editor que está en los cambios locales manda entero (así un "quitar" también vale) */
if(U.editor&&typeof U.editor==="object")for(const k in U.editor)C.editor[k]=JSON.parse(JSON.stringify(U.editor[k]));
window.DR_CFG=C;window.DR_CFG_DEF=D;window.drCfgMerge=merge;
window.drCfgSet=function(path,val){/* path "economia.powerUp" */const ks=path.split(".");let o=U;for(let i=0;i<ks.length-1;i++){o[ks[i]]=o[ks[i]]&&typeof o[ks[i]]==="object"?o[ks[i]]:{};o=o[ks[i]]}o[ks[ks.length-1]]=val;
 let c=C;for(let i=0;i<ks.length-1;i++){c[ks[i]]=c[ks[i]]||{};c=c[ks[i]]}c[ks[ks.length-1]]=val;try{localStorage.setItem("drCfgUser",JSON.stringify(U))}catch(e){}};
window.drCfgUser=()=>U;
window.drCfgReset=function(){U={};try{localStorage.removeItem("drCfgUser")}catch(e){}};
})();
(function(){try{const P=window.DR_EDITOR_PACK;if(!P||!P.id||!P.claves)return;if(localStorage.getItem("drEdPackVer")===P.id)return;
 for(const k in P.claves){const v=P.claves[k];localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v))}
 localStorage.setItem("drEdPackVer",P.id)}catch(e){}})();
/* (detección de tarjeta gráfica de PC quitada: el juego es solo para móvil) */
try{if(localStorage.getItem("drQualAuto")==="1"){localStorage.removeItem("drQual");localStorage.removeItem("drQualAuto")}}catch(e){}
/* ===== Archivos del editor (imágenes y GLB) en IndexedDB ===== */
(function(){const cache=Object.assign({},(window.DR_EDITOR_PACK&&window.DR_EDITOR_PACK.assets)||{});
 let db=null;const open=()=>new Promise(res=>{try{const r=indexedDB.open("drEditor",1);r.onupgradeneeded=()=>r.result.createObjectStore("a");r.onsuccess=()=>{db=r.result;res(db)};r.onerror=()=>res(null)}catch(e){res(null)}});
 const ready=open().then(d=>new Promise(res=>{if(!d)return res();try{const tx=d.transaction("a","readonly"),st=tx.objectStore("a"),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){cache[c.key]=c.value;c.continue()}else res()};rq.onerror=()=>res()}catch(e){res()}}));
 window.drEdAssets={cache,ready,get:id=>cache[id]?cache[id].data:null,info:id=>cache[id]||null,
  put(id,obj){cache[id]=obj;return ready.then(()=>new Promise(res=>{if(!db)return res();try{const tx=db.transaction("a","readwrite");tx.objectStore("a").put(obj,id);tx.oncomplete=tx.onerror=()=>res()}catch(e){res()}}))},
  del(id){delete cache[id];if(db)try{db.transaction("a","readwrite").objectStore("a").delete(id)}catch(e){}},
  all:()=>cache};
})();
/* aspecto elegido por el dueño del juego (fuente/ajustes_visuales.json): vale para quien todavía no cambió nada en su teléfono */
(function(){const V=window.DR_VIS_DEF||{},pon=(k,v)=>{if(v!==undefined&&localStorage.getItem(k)===null)localStorage.setItem(k,v)};
try{if(V.camara)pon("dr2cam",V.camara==="clasica"?"0":"1");if(V.calidad)pon("drQual",V.calidad);
 if(V.grafica&&Object.keys(V.grafica).length&&localStorage.getItem("dr2GraphicsSettings")===null){localStorage.setItem("dr2GraphicsSettings",JSON.stringify(V.grafica));localStorage.setItem("dr2GfxVer","6")}}catch(e){}})();
