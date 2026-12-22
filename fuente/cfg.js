/* ===== CONFIGURACIÓN GLOBAL DEL JUEGO (DR_CFG) =====
   Valores por defecto. Lo que se cambia en la tienda o en el Editor se guarda encima (localStorage "drCfgUser"). */
(function(){
const D={
 version:1,
 economia:{
  /* 22-dic: los mundos y dinosaurios se ganan por hitos, no por puntaje ni huevos sueltos (progreso_inmodule.js).
     Listas por posición: Hornitos, Quebrada del Tolar, Valle del Toqui, Loma Koken, Cerro Guido. La dificultad no multiplica los metros. */
  mundoMetros:[5000,8000,12000,16000],               /* metros en el mundo (más vencer a su jefe) para abrir el siguiente */
  rescate:{metros:[15000,25000,35000,45000,60000],fosiles:[10,14,18,22,26]}, /* metros y fósiles del mundo (más su jefe) para rescatar a su dinosaurio */
  frutas:{meta:30,sube:10},                          /* frutas para ganar un corazón; cada corazón pide 10 más */
  poderes:{prob:.04,vuelo:9,fuego:8,tormenta:6,lento:7,roca:12}, /* probabilidad por fila y segundos de cada poder */
  peligros:.11,                                      /* probabilidad de que una fila sea el peligro propio del mundo */
  powerUp:0.06, huevoDorado:0.04, reliquia:0.015, vidasMax:4, piezaPista:0.012,
  mulMonedas:{easy:1,medium:1.25,hard:1.5,extreme:2},
  mulPuntaje:{easy:1,medium:1.25,hard:1.5,extreme:2},
  revivir:[100,200,400],
  aspectosOro:[0,15,30,50,80,120],                  /* precio en huevos dorados: Original, Ámbar, Glaciar, Volcán, Noche, Dorado */
  mejoras:{costos:[300,800,1800,3500,6000],
   costosPor:{iman:[250,600,1400,2800,5000],x2:[400,1000,2200,4200,7000],salto:[300,800,1800,3400,5800],suerte:[600,1500,3200,6000,9500],escudo:[700,1900,4500],alas:[900,2200,4500,8000],poder:[700,1700,3600,6500]},
   pasos:{iman:.2,x2:.2,salto:.2,suerte:.1,escudo:1,alas:.15,poder:.15},max:{escudo:3,alas:4,poder:4}},
  jefeMetros:[1200,1400,1600,1800,2000],jefePremio:{monedas:150,oro:1,primeraMonedas:400,primeraOro:3},
  retos:{monedas:200,oro:3,bonoOro:5},preguntaMonedas:100,
  premios:{bitacora:{monedas:1000,oro:10},piezas:{monedas:2000,oro:20},fichas:{monedas:1500,oro:15}}
 },
 tienda:{
  a1:{precio:800},a2:{precio:1000},a3:{precio:1200},a4:{precio:1400},a5:{precio:1600},
  m1:{precio:500,mundo:0},m2:{precio:650,mundo:0},m4:{precio:750,mundo:0},m3:{precio:900,mundo:0},
  m5:{precio:1500,mundo:1,texto:"+1 huevo dorado por carrera"},
  m7:{precio:1700,mundo:1},m8:{precio:1900,mundo:1},
  m6:{precio:2200,mundo:2,texto:"Escudo que se recarga cada 25 s"},
  m9:{precio:2500,mundo:2},

  m10:{precio:3800,mundo:3},

  m11:{precio:6500,mundo:4},m12:{precio:8000,mundo:4}
 },
 grafica:{auto:true},
 visual:{},
 editor:{}
};
function merge(a,b){if(!b||typeof b!=="object")return a;for(const k in b){const v=b[k];if(v&&typeof v==="object"&&!Array.isArray(v)&&a[k]&&typeof a[k]==="object"&&!Array.isArray(a[k]))merge(a[k],v);else a[k]=v}return a}
const C=JSON.parse(JSON.stringify(D));
/* cambios locales hechos en la tienda o el Editor */
let U={};try{U=JSON.parse(localStorage.getItem("drCfgUser")||"{}")||{}}catch(e){}
merge(C,U);
window.DR_CFG=C;window.DR_CFG_DEF=D;window.drCfgMerge=merge;
window.drCfgSet=function(path,val){/* path "economia.powerUp" */const ks=path.split(".");let o=U;for(let i=0;i<ks.length-1;i++){o[ks[i]]=o[ks[i]]&&typeof o[ks[i]]==="object"?o[ks[i]]:{};o=o[ks[i]]}o[ks[ks.length-1]]=val;
 let c=C;for(let i=0;i<ks.length-1;i++){c[ks[i]]=c[ks[i]]||{};c=c[ks[i]]}c[ks[ks.length-1]]=val;try{localStorage.setItem("drCfgUser",JSON.stringify(U))}catch(e){}};
window.drCfgUser=()=>U;
window.drCfgReset=function(){U={};try{localStorage.removeItem("drCfgUser")}catch(e){}};
})();
/* (detección de tarjeta gráfica de PC quitada: el juego es solo para móvil) */
try{if(localStorage.getItem("drQualAuto")==="1"){localStorage.removeItem("drQual");localStorage.removeItem("drQualAuto")}}catch(e){}
/* ===== Archivos del editor (imágenes y GLB) en IndexedDB ===== */
(function(){const cache={};
 let db=null;const open=()=>new Promise(res=>{try{const r=indexedDB.open("drEditor",1);r.onupgradeneeded=()=>r.result.createObjectStore("a");r.onsuccess=()=>{db=r.result;res(db)};r.onerror=()=>res(null)}catch(e){res(null)}});
 const ready=open().then(d=>new Promise(res=>{if(!d)return res();try{const tx=d.transaction("a","readonly"),st=tx.objectStore("a"),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){cache[c.key]=c.value;c.continue()}else res()};rq.onerror=()=>res()}catch(e){res()}}));
 window.drEdAssets={cache,ready,get:id=>cache[id]?cache[id].data:null,info:id=>cache[id]||null,
  put(id,obj){cache[id]=obj;return ready.then(()=>new Promise(res=>{if(!db)return res();try{const tx=db.transaction("a","readwrite");tx.objectStore("a").put(obj,id);tx.oncomplete=tx.onerror=()=>res()}catch(e){res()}}))},
  del(id){delete cache[id];if(db)try{db.transaction("a","readwrite").objectStore("a").delete(id)}catch(e){}},
  all:()=>cache};
})();
