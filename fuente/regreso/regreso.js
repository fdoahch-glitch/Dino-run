/* ===== RAZONES PARA VOLVER (23-dic): misiones de hoy, racha de días, retos de la semana, cofres, temporada y eventos =====
   Reemplaza la pantalla antigua de Misiones (y los retos semanales que estaban escondidos en el Ranking). Todo vive en el teléfono, sin servidor.
   - Nada de esto regala vidas ni corazones: los premios son monedas, huevos dorados, objetos de explorador, piezas, títulos y estelas (adorno).
   - Los cofres ganados se guardan en «Objetos especiales» y se abren ahí, en 3D (explorador.js).
   - Los números están en cfg.js (economia.regreso). La parte que corre dentro de la carrera está en regreso_inmodule.js.
   Guardado (dentro de drSV): dm misiones de hoy · dly racha · hoy metros del día · sm semana · tems temporadas por id · evs eventos por id ·
   estelas/estela · titulos. Las temporadas y los eventos se guardan por id: si el reloj del teléfono cambia, no se pierde nada. */
(function(){
const S=()=>window.drSV||null,$=i=>document.getElementById(i),K=()=>window.drKit,CF=()=>((window.DR_CFG||{}).economia||{}).regreso||{};
const save=()=>{try{window.drSave&&window.drSave()}catch(e){}},fmt=n=>Math.floor(+n||0).toLocaleString("es-CL"),pl=(n,a,b)=>fmt(n)+" "+(n===1?a:b);
const ICO=k=>(window.DR_REG_ICO||{})[k]||"",img=(k,c)=>'<img alt="" class="'+(c||"")+'" src="'+ICO(k)+'">';
const WN=i=>(window.drWN||[])[i]||"Mundo "+(i+1);
/* ---------- calendario local ---------- */
const DIA=864e5,ahora=()=>window.drAhora?window.drAhora():new Date();/* drAhora: solo para pruebas */
const nDia=d=>Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/DIA),hoy=()=>nDia(ahora()),sem=d=>Math.floor((d-4)/7);/* semana de lunes a domingo */
const finde=()=>{const w=ahora().getDay();return w===0||w===6};
function rng(seed){let x=(seed%2147483646)+1;return()=>{x=x*16807%2147483647;return(x-1)/2147483646}}
const hash=t=>{let h=7;for(const c of String(t))h=(h*31+c.charCodeAt(0))%2147483629;return h};

/* ---------- temporadas ----------
   La primera es la del Explorador y dura hasta la fecha de cfg.js (economia.regreso.temporada1). Después siguen las cuatro estaciones de Chile, de unos tres meses. */
const T1={k:"e",n:"El Explorador",ic:"🧭",tit:"Explorador Fundador",est:"pisadas",estN:"Estela de huellas de dinosaurio",col:["#e0952c","#5c3410"],
 pista:{1:"libreta",3:"lupa",6:"brocha",8:"brujula",11:"sombrero",12:"martillo",14:"cantimplora",18:"pantalon",19:"mochila"}};/* objeto que da cada nivel */
const finT1=()=>{const p=String(CF().temporada1||"2027-04-21").split("-");return new Date(+p[0],p[1]-1,+p[2])};
const TEM=[
 {k:"v",m:12,n:"Verano de Fósiles",ic:"☀️",tit:"Explorador del Verano",est:"arena",estN:"Estela de arena dorada",col:["#ffcf5a","#c9661a"]},
 {k:"o",m:3,n:"Otoño de Lengas",ic:"🍂",tit:"Explorador del Otoño",est:"hojas",estN:"Estela de hojas de lenga",col:["#ff9a5a","#9c2f14"]},
 {k:"i",m:6,n:"Invierno Austral",ic:"❄️",tit:"Explorador del Invierno",est:"nieve",estN:"Estela de nieve",col:["#a8e2ff","#2a66a8"]},
 {k:"p",m:9,n:"Primavera de Nidos",ic:"🌸",tit:"Explorador de la Primavera",est:"petalos",estN:"Estela de pétalos",col:["#ffb6d0","#b03a78"]}];
function temporada(d){d=d||ahora();const f1=finT1();if(d<f1)return Object.assign({id:"1e",y:1,fin:f1,quedan:Math.max(1,nDia(f1)-nDia(d)),titulo:T1.tit},T1);const L=[];for(let y=d.getFullYear()-1;y<=d.getFullYear();y++)for(const t of[TEM[1],TEM[2],TEM[3],TEM[0]])L.push([new Date(y,t.m-1,21),t]);
 let i=0;while(i<L.length-1&&L[i+1][0]<=d)i++;const[ini,t]=L[i],fin=new Date(ini.getFullYear(),ini.getMonth()+3,21),y=fin.getFullYear();
 return Object.assign({id:y+t.k,y,ini,fin,quedan:Math.max(1,nDia(fin)-nDia(d)),titulo:t.tit+" "+y},t)}
const porId=id=>{if(id==="1e")return Object.assign({id,y:1,titulo:T1.tit},T1);const t=TEM.find(x=>x.k===id.slice(-1)),y=+id.slice(0,-1);return t&&Object.assign({id,y,titulo:t.tit+" "+y},t)};
/* 20 niveles gratis. Cada nivel pide un poco más de ámbar que el anterior. */
const NIV=20,pide=n=>n?(+CF().nivelBase||300)+(+CF().nivelSube||20)*n:+CF().nivelUno||100;/* n = 0..19; el primero es corto para que la libreta llegue pronto */
const nivel=p=>{let n=0;while(n<NIV&&p>=pide(n)){p-=pide(n);n++}return{n,p,q:n<NIV?pide(n):0}};
const premioN=(t,n)=>t.pista&&t.pista[n]?{obj:t.pista[n]}:n===20?{cofre:3,titulo:t.titulo}:n===10?{estela:t.est,n:t.estN}:n===15?{cofre:2}:n===5?{cofre:1}:n%4===2?{oro:n>10?4:3}:n%4===0?{oro:n>10?5:3}:{mon:100+Math.floor(n/2)*20};

/* ---------- eventos: fechas fijas del año, cada uno con su objeto en la pista ----------
   APAGADOS por ahora (cfg.js, economia.regreso.eventos): la primera temporada es solo la del Explorador. */
const EVT=[
 {k:"verano",de:[2,1],a:[2,14],n:"Expedición de Verano",o:"caracola",os:"caracolas",tit:"Buscador de Caracolas",tx:"El mar antiguo dejó caracolas en todas las rutas. Júntalas mientras corres."},
 {k:"huella",de:[5,15],a:[6,1],n:"Mes del Patrimonio Fósil",o:"huella",os:"huellas",tit:"Guardián del Patrimonio",tx:"Celebra los hallazgos de Chile: encuentra las losas con huellas de dinosaurio."},
 {k:"copo",de:[7,1],a:[7,15],n:"Nevazón Austral",o:"cristal de hielo",os:"cristales de hielo",tit:"Corredor de la Nevazón",tx:"El frío del sur llegó a la pista. Atrapa los cristales de hielo."},
 {k:"volantin",de:[9,10],a:[9,24],n:"Fiestas de Septiembre",o:"volantín",os:"volantines",tit:"Maestro del Volantín",tx:"¡Volantines al viento! Atrápalos antes de que se los lleve la primavera."},
 {k:"noche",de:[10,24],a:[11,2],n:"Noche de los Huesos",o:"calabaza",os:"calabazas",tit:"Señor de los Huesos",tx:"Algo se mueve entre los huesos. Junta las calabazas si te atreves."}];
const vuelta=(e,y)=>{const ini=new Date(y,e.de[0]-1,e.de[1]),cruza=e.a[0]<e.de[0];return{ini,fin:new Date(y+(cruza?1:0),e.a[0]-1,e.a[1]+1)}};
function evento(d){if(!CF().eventos)return null;d=d||ahora();let prox=null;for(const y of[d.getFullYear()-1,d.getFullYear(),d.getFullYear()+1])for(const e of EVT){const v=vuelta(e,y);
  if(d>=v.ini&&d<v.fin)return Object.assign({on:true,id:v.ini.getFullYear()+e.k,quedan:nDia(v.fin)-nDia(d),ico:"ev_"+e.k},e);
  if(v.ini>d&&(!prox||v.ini<prox.ini))prox=Object.assign({on:false,ini:v.ini,faltan:nDia(v.ini)-nDia(d),ico:"ev_"+e.k},e)}return prox}
window.drEvento=()=>{const e=evento();return e&&e.on?e:null};
const metasE=e=>[{n:25,p:{mon:200}},{n:75,p:{cofre:1}},{n:150,p:{cofre:2}},{n:300,p:{cofre:3,titulo:e.tit}}].map((m,i)=>(CF().evento&&CF().evento[i]?Object.assign(m,{n:+CF().evento[i]}):m));

/* ---------- misiones de hoy ---------- */
const POOL=[
 {k:"eggs",ic:"🥚",v:[40,90,160],r:[40,70,120],t:n=>"Recoge "+fmt(n)+" huevos"},
 {k:"coins",ic:"🪙",v:[40,90,160],r:[40,70,120],t:n=>"Junta "+fmt(n)+" monedas corriendo"},
 {k:"fos",ic:"🦴",v:[1,2,4],r:[50,80,140],t:n=>"Encuentra "+pl(n,"fósil","fósiles")},
 {k:"gold",ic:"🌟",v:[1,2,4],r:[50,80,130],t:n=>"Recoge "+pl(n,"huevo dorado","huevos dorados")},
 {k:"runs",ic:"🏃",v:[2,4,6],r:[30,60,100],t:n=>"Termina "+n+" carreras de 300 m o más"},
 {k:"chase",ic:"🦖",v:[1,2,3],r:[50,90,140],t:n=>"Escapa del depredador "+pl(n,"vez","veces")},
 {k:"best",ic:"🏆",v:[600,1300,2400],r:[40,80,140],max:1,t:n=>"Haz "+fmt(n)+" puntos en una carrera"},
 {k:"dist",ic:"📏",v:[500,1000,1700],r:[40,80,130],max:1,t:n=>"Corre "+fmt(n)+" m en una carrera"},
 {k:"limpio",ic:"🛡️",v:[250,500,900],r:[50,90,150],max:1,t:n=>"Llega a "+fmt(n)+" m sin perder corazones"}];
const pdef=k=>POOL.find(p=>p.k===k)||POOL[0],AMB=[15,25,40];
/* el que llega más lejos recibe misiones más exigentes y mejor pagadas */
const exige=s=>{const m=((s.tot||{}).maxm)|0;return m>=3000?1.6:m>=1500?1.3:1};
const red=(v,k)=>{const n=v*k;return n<10?Math.max(1,Math.round(n)):n<200?Math.round(n/5)*5:Math.round(n/50)*50};
/* ---------- racha: el día cuenta corriendo, no por abrir el juego ---------- */
const RACHA=[{mon:40},{mon:50},{mon:60,oro:1},{mon:80},{mon:100},{mon:120,oro:2},{cofre:2}],META=()=>+CF().rachaMetros||500;
/* ---------- retos de la semana ---------- */
const TPL=[
 {t:"dist",f:w=>[900,1100,1300,1500,1700][w],tx:(v,w)=>"Recorre "+fmt(v)+" m en una carrera en "+WN(w),ok:(R,v)=>R.m>=v},
 {t:"eggs",f:w=>40+10*w,tx:(v,w)=>"Recoge "+v+" huevos en una carrera en "+WN(w),ok:(R,v)=>R.h>=v},
 {t:"nohit",f:w=>500+100*w,tx:(v,w)=>"Llega a "+fmt(v)+" m sin perder corazones en "+WN(w),ok:(R,v)=>R.m>=v&&R.hits===0},
 {t:"esc",f:()=>2,tx:(v,w)=>"Escapa "+v+" veces del depredador en una carrera en "+WN(w),ok:(R,v)=>R.esc>=v},
 {t:"jefe",f:()=>1,tx:(v,w)=>"Vence al guardián de "+WN(w),ok:R=>!!R.jefe}];
const SUMA={m:{ic:"🗺️",n:s=>red(12000,exige(s)),tx:n=>"Corre "+fmt(n)+" m durante la semana"},dias:{ic:"📅",n:()=>5,tx:n=>"Cumple "+n+" días de racha esta semana"}};
const SEM_OK=4;/* el cofre de la semana pide 4 de 5: un reto difícil no arruina la semana */

/* ---------- estado ---------- */
function st(){const s=S();if(!s)return null;const d=hoy(),w=sem(d);let n=false;
 if(!s.dm||s.dm.d!==d||!Array.isArray(s.dm.list)){const r=rng(d*7919+11),ks=POOL.map((_,i)=>i);for(let i=ks.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[ks[i],ks[j]]=[ks[j],ks[i]]}
  const x=exige(s);s.dm={d,chest:false,list:[0,1,2].map(q=>{const p=POOL[ks[q]];return{k:p.k,tier:q,n:red(p.v[q],["fos","gold","runs","chase"].includes(p.k)?Math.min(x,1.3):x),rw:Math.round(p.r[q]*x/10)*10,p:0,c:false}})};n=true}
 if(!s.dly)s.dly={last:-9,n:0,got:-9};if(s.dly.tot==null){s.dly.tot=s.dly.n|0;s.dly.max=s.dly.n|0;n=true}
 if(!s.hoy||s.hoy.d!==d)s.hoy={d,m:0,amb:0};
 if(!s.sm||s.sm.w!==w){const r0=(()=>{let x=w*9301+49297;return()=>{x=(x*9301+49297)%233280;return x/233280}})(),pick=[],top=Math.max(0,Math.min(4,(s.story|0)-1));
  while(pick.length<3){const i=Math.floor(r0()*TPL.length);if(!pick.includes(i))pick.push(i)}
  const viejo=s.sem&&s.sem.wk===w?s.sem.done||[]:[];/* retos ya pagados por la versión anterior */
  s.sm={w,chest:0,list:pick.map((t,j)=>{const m=Math.min(top,Math.floor(r0()*5)),c=viejo.includes(j);return{t:TPL[t].t,m,v:TPL[t].f(m),ok:c?1:0,c:c?1:0}}).concat([{s:"m",n:SUMA.m.n(s),p:0,c:0},{s:"dias",n:5,p:0,c:0}])};n=true}
 s.tems=s.tems||{};s.evs=s.evs||{};s.estelas=s.estelas||[];s.titulos=s.titulos||[];
 const T=temporada();if(!s.tems[T.id]){s.tems[T.id]={p:0,got:[]};n=true}
 if(!s.regFin){/* al cambiar de estación, los premios ganados y no cobrados se entregan solos */
  s.regFin=1;setTimeout(()=>{s.regFin=0},6e4);const av=[];for(const id in s.tems){const x=s.tems[id],t=porId(id);if(id===T.id||x.fin||!t||cierra(id)>ahora())continue;x.fin=1;n=true;const q=nivel(x.p).n;let c=0;
   for(let i=1;i<=q;i++)if(!x.got.includes(i)){x.got.push(i);da(premioN(t,i),id+i);c++}if(q)av.push("🏕️ <b>Terminó «"+t.n+"»</b><br>Llegaste al nivel "+q+(c?". Te entregamos "+pl(c,"premio pendiente","premios pendientes"):""))}
  if(av.length&&window.drAviso)window.drAviso(av)}
 if(n)save();return s}
const cierra=id=>{if(id==="1e")return finT1();const t=porId(id);return new Date(t.y,(t.m+2)%12,21)};
const mision=m=>({ic:pdef(m.k).ic,tx:pdef(m.k).t(m.n),p:Math.min(m.p,m.n),n:m.n,ok:m.p>=m.n});
const reto=x=>{if(x.s){const q=SUMA[x.s];return{ic:q.ic,tx:q.tx(x.n),p:Math.min(x.p,x.n),n:x.n,ok:x.p>=x.n}}const T=TPL.find(q=>q.t===x.t);return{ic:x.t==="jefe"?"⚔️":"🎯",tx:T.tx(x.v,x.m),p:x.ok?1:0,n:1,ok:!!x.ok,uno:1}};
/* racha: se puede faltar un día por vuelta de 7 sin perderla */
function racha(s){const d=hoy(),y=s.dly,gap=d-y.last;if(y.got===d)return{i:y.n-1,hecho:true};const sigue=gap===1||(gap===2&&!y.des);return{i:sigue?y.n%7:0,hecho:false,sigue,gap,listo:s.hoy.m>=META(),pierde:!sigue&&y.tot>1&&y.last>0}}

/* ---------- premios y cofres ---------- */
const X=()=>window.drExp;
/* po: probabilidad de huevos dorados · ob: objetos de explorador (menos de 1 = probabilidad) · pz: probabilidad de una pieza especial · fo: fósiles */
const COF={1:{i:"cof1",mon:[120,200],oro:[0,1],po:.35,ob:.35,pz:.03,fo:1},2:{i:"cof2",mon:[350,600],oro:[4,7],po:1,ob:1,pz:.15,fo:3},3:{i:"cof3",mon:[900,1400],oro:[10,16],po:1,ob:2,pz:.4,fo:6}};
const COFN=window.drExp.CN;
/* se abre desde «Objetos especiales». El contenido sale de una semilla fija: cerrar y abrir el juego no lo cambia */
function abreCofre(t,clave){const c=COF[t],r=rng(hash(clave+"c"+t)),s=S(),L=[];r();const mon=Math.round((c.mon[0]+r()*(c.mon[1]-c.mon[0]))/10)*10;let oro=r()<c.po?Math.max(1,Math.round(c.oro[0]+r()*(c.oro[1]-c.oro[0]))):0;
 const po=[],nO=c.ob<1?(r()<c.ob?1:0):c.ob;for(let i=0;i<nO;i++){const f=X().soloCofre().filter(o=>!X().mio(o));if(f.length){const o=f[Math.floor(r()*f.length)];X().gana(o);L.push({o,tx:X().info(o).n})}else oro+=3}
 if(r()<c.pz){s.shopOwn=s.shopOwn||[];const f=[];for(let i=1;i<=10;i++)if(!s.shopOwn.includes("z"+i))f.push("z"+i);if(f.length){const z=f[Math.floor(r()*f.length)];s.shopOwn.push(z);po.push({i:"💎",tx:piezaN(z)})}else oro+=3}
 s.coins=(s.coins|0)+mon;s.gold=(s.gold|0)+oro;L.push(...po);if(c.fo&&window.drFosDa){const q=window.drFosDa(c.fo,r);L.push({i:"🦴",tx:pl(c.fo,"fósil","fósiles")+": "+q.join(", ")})}L.push({i:"🪙",tx:fmt(mon)+" monedas"});if(oro)L.push({i:"🌟",tx:pl(oro,"huevo dorado","huevos dorados")});return L}
const piezaN=id=>{const it=(window.drShopIT||[]).find(x=>x[0]===id);return it?it[2]:"Pieza especial"};
/* fragmentos de pieza 🧩: al juntar los que pide cfg.js (economia.fragmentos) se arma la siguiente pieza que falta. Con las 10 completas valen huevos dorados */
const FRAG=()=>+((window.DR_CFG.economia||{}).fragmentos)||6;
function fragmento(n){const s=S(),f=()=>{for(let i=1;i<=10;i++)if(!(s.shopOwn=s.shopOwn||[]).includes("z"+i))return"z"+i};if(!f()){s.gold=(s.gold|0)+2*n;return"🌟 "+pl(2*n,"huevo dorado","huevos dorados")+" (ya tienes todas las piezas)"}
 s.frag=(s.frag|0)+n;if(s.frag>=FRAG()){s.frag-=FRAG();const z=f();s.shopOwn.push(z);return"💎 ¡Armaste una pieza! "+piezaN(z)}return"🧩 "+pl(n,"fragmento de pieza","fragmentos de pieza")+" ("+s.frag+" de "+FRAG()+")"}
window.drFrag=()=>({n:(S()||{}).frag|0,de:FRAG()});
/* entrega un premio {mon, oro, frag, cofre, titulo, estela} y devuelve lo que hay que mostrar */
function da(p,clave){const s=S(),v={L:[]};if(p.mon){s.coins=(s.coins|0)+p.mon;v.L.push("🪙 "+fmt(p.mon)+" monedas")}if(p.oro){s.gold=(s.gold|0)+p.oro;v.L.push("🌟 "+pl(p.oro,"huevo dorado","huevos dorados"))}
 if(p.cofre){const q=X().st().cof;q.p.push({t:p.cofre,k:String(clave)});q.n[p.cofre]=(q.n[p.cofre]|0)+1;v.cofre=p.cofre;v.L.push("Guardado en Objetos especiales")}
 if(p.frag)v.L.push(fragmento(p.frag));
 if(p.obj){v.obj=p.obj;if(X().gana(p.obj))v.L.push(X().info(p.obj).n);else{s.gold=(s.gold|0)+5;v.L.push("🌟 5 huevos dorados (ya tenías este objeto)")}}
 if(p.titulo){if(!s.titulos.includes(p.titulo))s.titulos.push(p.titulo);v.L.push("🏷️ Título «"+p.titulo+"»")}
 if(p.estela){if(s.estelas.includes(p.estela)){s.gold=(s.gold|0)+10;v.L.push("🌟 10 huevos dorados (ya tenías la estela)")}else{s.estelas.push(p.estela);s.estela=p.estela;v.L.push("✨ "+p.n)}}
 return v}
const corto=p=>[p.mon?"🪙 "+fmt(p.mon):"",p.oro?"🌟 "+p.oro:"",p.frag?"🧩 "+p.frag:"",p.cofre?COFN[p.cofre]:"",p.obj?X().info(p.obj).n:"",p.estela?"✨ "+p.n:"",p.titulo?"🏷️ Título":""].filter(Boolean).join(" · ");
function ambar(n){const s=S(),t=s.tems[temporada().id];if(!t||n<=0)return 0;const a=nivel(t.p).n;t.p+=n;const b=nivel(t.p).n;return b>a?b:0}

/* ---------- al terminar cada carrera (lo llama el juego) ---------- */
let avisos=[],avT=0;const avisa=t=>{if(root.classList.contains("on"))return;avisos.push(t);clearTimeout(avT);avT=setTimeout(()=>{const L=avisos;avisos=[];window.drAviso&&window.drAviso(L.slice(0,4))},1900)};
window.drMisOnRun=function(r){const s=st();if(!s)return;let n=0;const v={eggs:r.eggs,coins:r.coins,fos:r.fos,gold:r.gold,runs:r.dist>=300?1:0,chase:r.chase,best:r.score,dist:r.dist,limpio:window.drSinGolpe?window.drSinGolpe():0};
 for(const m of s.dm.list){if(m.c)continue;const a=m.p>=m.n,x=+v[m.k]||0;m.p=pdef(m.k).max?Math.max(m.p,x):m.p+x;if(!a&&m.p>=m.n)n++}
 const antes=s.hoy.m;s.hoy.m+=r.dist|0;if(antes<META()&&s.hoy.m>=META()&&!racha(s).hecho)avisa("🔥 <b>¡Día de racha cumplido!</b><br>Cobra tu premio en Misiones");
 /* ámbar por correr: 1 cada 100 m, con tope diario; el fin de semana vale el doble */
 const k=finde()?2:1,tope=(+CF().ambarDia||60)*k,g=Math.max(0,Math.min(tope-s.hoy.amb,Math.floor((r.dist|0)/100)*k));s.hoy.amb+=g;const nv=ambar(g);
 for(const x of s.sm.list)if(x.s==="m"&&!x.c){const a=x.p>=x.n;x.p+=r.dist|0;if(!a&&x.p>=x.n)avisa("📅 <b>¡Reto de la semana cumplido!</b><br>"+SUMA.m.tx(x.n))}
 if(n)avisa("📜 <b>¡"+(n>1?n+" misiones cumplidas":"Misión cumplida")+"!</b><br>Cobra tu premio en Misiones");
 if(nv)avisa("🏕️ <b>¡Nivel "+nv+" de temporada!</b><br>"+corto(premioN(temporada(),nv)));save();punto()};
window.drRetosCheck=function(R){const s=st(),out=[];if(!s)return out;for(const x of s.sm.list){if(x.s||x.ok||R.w!==x.m)continue;const T=TPL.find(q=>q.t===x.t);if(T.ok(R,x.v)){x.ok=1;out.push("📅 <b>¡Reto de la semana cumplido!</b><br>"+T.tx(x.v,x.m))}}return out};
/* objetos del evento juntados en la carrera */
window.drEventoSuma=function(n){const s=st(),e=window.drEvento();if(!s||!e||!(n>0))return;const x=s.evs[e.id]=s.evs[e.id]||{n:0,got:[]},a=x.n;x.n+=n;for(const m of metasE(e))if(a<m.n&&x.n>=m.n)avisa("🎉 <b>"+e.n+": "+m.n+" "+e.os+"</b><br>"+corto(m.p));save()};
window.drEventoTengo=()=>{const s=S(),e=window.drEvento();return s&&e&&s.evs&&s.evs[e.id]?s.evs[e.id].n:0};
window.drTitulosExtra=()=>(S()||{}).titulos||[];

/* ---------- cobrar ---------- */
const cobra={
 racha(s){const q=racha(s);if(q.hecho||!q.listo)return;const y=s.dly;y.n=q.i+1;y.des=q.sigue&&q.gap===2?1:y.n===1?0:y.des|0;y.tot=q.sigue?(y.tot|0)+1:1;y.max=Math.max(y.max|0,y.tot);y.last=y.got=hoy();for(const x of s.sm.list)if(x.s==="dias")x.p++;ambar(20);return[da(RACHA[q.i],"r"+hoy()),"Día "+y.n+" de racha",20]},
 mis(s,i){const m=s.dm.list[i];if(!m||m.c||m.p<m.n)return;m.c=true;s.coins=(s.coins|0)+m.rw;ambar(AMB[m.tier]);return[null,"+"+m.rw+" 🪙",AMB[m.tier]]},
 cofd(s){if(s.dm.chest||!s.dm.list.every(m=>m.c))return;s.dm.chest=true;ambar(20);return[da({cofre:1,frag:1},"d"+hoy()),COFN[1],20]},
 sem(s,i){const x=s.sm.list[i],P=window.DR_CFG.economia.retos||{};if(!x||x.c||!reto(x).ok)return;x.c=1;s.coins=(s.coins|0)+(+P.monedas||0);s.gold=(s.gold|0)+(+P.oro||0);ambar(60);return[null,"+"+fmt(P.monedas)+" 🪙  +"+(P.oro|0)+" 🌟",60]},
 cofs(s){if(s.sm.chest||s.sm.list.filter(x=>x.c).length<SEM_OK)return;s.sm.chest=1;ambar(100);return[da({cofre:2,frag:2},"s"+s.sm.w),COFN[2],100]},
 niv(s,i){const T=temporada(),t=s.tems[T.id];if(t.got.includes(i)||nivel(t.p).n<i)return;t.got.push(i);return[da(premioN(T,i),T.id+i),"Nivel "+i+" de temporada",0]},
 evt(s,i){const e=window.drEvento();if(!e)return;const x=s.evs[e.id],m=metasE(e)[i];if(!x||!m||x.n<m.n||x.got.includes(i))return;x.got.push(i);ambar(100);return[da(m.p,e.id+i),e.n,100]}};
function porCobrar(){const s=st();if(!s)return{h:0,s:0,t:0};const q=racha(s),T=temporada(),t=s.tems[T.id],nv=nivel(t.p).n,e=window.drEvento(),x=e&&s.evs[e.id];let ev=0;if(x)metasE(e).forEach((m,i)=>{if(x.n>=m.n&&!x.got.includes(i))ev++});
 return{h:s.dm.list.filter(m=>!m.c&&m.p>=m.n).length+(!s.dm.chest&&s.dm.list.every(m=>m.c)?1:0)+(!q.hecho&&q.listo?1:0),s:s.sm.list.filter(y=>!y.c&&reto(y).ok).length+(!s.sm.chest&&s.sm.list.filter(y=>y.c).length>=SEM_OK?1:0),t:Math.max(0,nv-t.got.length)+ev}}

/* ---------- estilos: mismas piezas que El viaje de Alan ---------- */
const css=document.createElement("style");css.textContent=`
#drMis{position:fixed;inset:0;z-index:20000;display:none}#drMis.on{display:block}
#drMis .rgT{flex:none;width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--u)*1.6)}
#drMis .rgT .kB{--bh:calc(var(--u)*12.5);font-size:calc(var(--u)*4.3);padding:0 calc(var(--u)*1);overflow:visible!important}#drMis .rgT .kB:not(.g){filter:saturate(.75) brightness(.86)}
#drMis .rgT .kB em{position:absolute;right:calc(var(--u)*-1);top:calc(var(--u)*-2.6);z-index:2;min-width:calc(var(--u)*5.6);height:calc(var(--u)*5.6);box-sizing:border-box;padding:0 calc(var(--u)*1);border-radius:99px;background:#e0261c;box-shadow:0 0 0 calc(var(--u)*.5) #fff;color:#fff;font:800 calc(var(--u)*3.6)/calc(var(--u)*5.6) DRBaloo,sans-serif;-webkit-text-stroke:0;text-shadow:none;text-align:center}
#drMis .rgL{width:100%;flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column;gap:calc(var(--u)*3.4);padding:calc(var(--u)*2) calc(var(--u)*1.8) calc(var(--u)*6);box-sizing:border-box;scrollbar-width:none}
#drMis .rgC{flex:none;border-radius:calc(var(--u)*4);background:var(--k-inner) center/cover,#e6cf9f;box-shadow:0 0 0 calc(var(--u)*1.1) #6b3410,0 0 0 calc(var(--u)*1.7) #d9a441,0 calc(var(--u)*2) calc(var(--u)*3) #0008;padding:calc(var(--u)*3);color:#4a2306;display:flex;flex-direction:column;gap:calc(var(--u)*2.2)}
#drMis h4{margin:0;font:400 calc(var(--u)*6)/1.05 DRLilita,sans-serif;color:#7a3208;display:flex;justify-content:space-between;align-items:baseline;gap:calc(var(--u)*2)}#drMis h4 small{font:800 calc(var(--u)*3.4)/1.1 DRBaloo,sans-serif;color:#8a4a14;text-align:right}
#drMis p{margin:0;font:700 calc(var(--u)*3.8)/1.25 DRBaloo,sans-serif}
#drMis .bar{position:relative;height:calc(var(--u)*5);border-radius:99px;background:#3a1c08;overflow:hidden;box-shadow:inset 0 0 0 calc(var(--u)*.4) #2a1204}#drMis .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(#c6f25a,#4f9a14)}#drMis .bar.am i{background:linear-gradient(#ffd46a,#e07a10)}
#drMis .bar span{position:absolute;inset:0;font:800 calc(var(--u)*3.4)/calc(var(--u)*5) DRBaloo,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 2px #000,0 0 3px #000}
#drMis .m{display:grid;grid-template-columns:calc(var(--u)*10) 1fr calc(var(--u)*25);gap:calc(var(--u)*2);align-items:center;padding:calc(var(--u)*1.8);border-radius:calc(var(--u)*3);background:#fff6dcd9;box-shadow:inset 0 0 0 calc(var(--u)*.5) #c98a3a}
#drMis .m.dn{background:#dff0bcd9;box-shadow:inset 0 0 0 calc(var(--u)*.5) #6fa52e}#drMis .m>em{font-style:normal;font-size:calc(var(--u)*7.4);line-height:1;text-align:center}
#drMis .m>em img{width:100%;display:block}#drMis .m b{display:block;font:800 calc(var(--u)*3.9)/1.15 DRBaloo,sans-serif;margin-bottom:calc(var(--u)*1)}#drMis .m .pr{font:800 calc(var(--u)*3.5)/1.2 DRBaloo,sans-serif;text-align:center;color:#6a3206}
#drMis .kB.c{--bh:calc(var(--u)*9.5);font-size:calc(var(--u)*4.4);padding:0 calc(var(--u)*1);width:100%}#drMis .kB.w{--bh:calc(var(--u)*14);font-size:calc(var(--u)*5.6);width:100%}
#drMis .kB:disabled{opacity:1}
#drMis .ds{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:calc(var(--u)*1.1)}
#drMis .d{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:calc(var(--u)*.6);height:calc(var(--u)*21.5);box-sizing:border-box;padding:calc(var(--u)*1) 0;border-radius:calc(var(--u)*2.4);background:#fff6dcd9;box-shadow:inset 0 0 0 calc(var(--u)*.5) #c98a3a;font:800 calc(var(--u)*3)/1.05 DRBaloo,sans-serif;text-align:center}
#drMis .d em{font-style:normal;font-size:calc(var(--u)*6);line-height:calc(var(--u)*8)}#drMis .d img{height:calc(var(--u)*8)}#drMis .d.ok{background:#b9e07a;box-shadow:inset 0 0 0 calc(var(--u)*.5) #4f8a1a}#drMis .d.ya{box-shadow:inset 0 0 0 calc(var(--u)*.9) #e0561c;background:#ffe9a0}
#drMis .cf{display:grid;grid-template-columns:calc(var(--u)*24) 1fr;gap:calc(var(--u)*2.4);align-items:center}#drMis .cf>img{width:100%;filter:drop-shadow(0 3px 3px #0006)}#drMis .cf.no>img{filter:grayscale(.55) brightness(.8)}
#drMis .cf>div{display:flex;flex-direction:column;gap:calc(var(--u)*1.4);min-width:0}
#drMis .hero{position:relative;overflow:hidden;color:#fff;background:linear-gradient(150deg,var(--a),var(--b))}#drMis .hero h4,#drMis .hero h4 small{color:#fff;text-shadow:0 2px 3px #0009}#drMis .hero p{text-shadow:0 1px 3px #000c,0 0 5px #0008}#drMis .hero .cf>img{filter:drop-shadow(0 4px 5px #0008)}
#drMis .hero .eq{display:flex;justify-content:space-between}#drMis .hero .eq img{width:19%;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 3px 3px #0007)}
#drMis .via{display:flex;gap:calc(var(--u)*1.8);overflow-x:auto;scrollbar-width:none;touch-action:pan-x pan-y;margin:0 calc(var(--u)*-1);padding:calc(var(--u)*1)}
#drMis .nv{position:relative;flex:none;width:calc(var(--u)*23);display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:calc(var(--u)*1);min-height:calc(var(--u)*37);box-sizing:border-box;padding:calc(var(--u)*1.4);border-radius:calc(var(--u)*3);background:#fff6dcd9;box-shadow:inset 0 0 0 calc(var(--u)*.5) #c98a3a;font:800 calc(var(--u)*3.3)/1.1 DRBaloo,sans-serif;text-align:center}
#drMis .nv u{text-decoration:none;font:400 calc(var(--u)*4.4)/1 DRLilita,sans-serif;color:#7a3208}#drMis .nv em{font-style:normal;font-size:calc(var(--u)*9);line-height:calc(var(--u)*13)}#drMis .nv img{height:calc(var(--u)*13)}#drMis .nv.ok{background:#b9e07a;box-shadow:inset 0 0 0 calc(var(--u)*.5) #4f8a1a}#drMis .nv.ya{background:#ffe9a0;box-shadow:inset 0 0 0 calc(var(--u)*.9) #e0561c}
#drMis .es{display:flex;flex-wrap:wrap;gap:calc(var(--u)*1.6)}#drMis .es .kB{flex:1 1 40%;--bh:calc(var(--u)*10.5);font-size:calc(var(--u)*4);white-space:normal;line-height:1.05}
#drMis .tm{text-align:center;color:#fffbe6;text-shadow:0 1px 3px #000,0 0 6px #000}
#drMis .fx{position:absolute;left:0;right:0;top:44%;z-index:4;pointer-events:none;text-align:center;font:400 calc(var(--u)*11)/1.1 DRLilita,sans-serif;color:#ffe14a;-webkit-text-stroke:calc(var(--u)*1.8) #5a2a06;paint-order:stroke fill;animation:rgFx 1.4s ease-out forwards}#drMis .fx small{display:block;font-size:calc(var(--u)*6);color:#ffb84a}
@keyframes rgFx{0%{transform:scale(.4);opacity:0}15%{transform:scale(1.15);opacity:1}28%{transform:scale(1)}75%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-50px)}}
#drMis .cofA{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:radial-gradient(circle at 50% 42%,#3f8a2af2,#12300cf7 75%);overflow:hidden}
#drMis .cofA .ry{position:absolute;left:50%;top:40%;width:240vmax;height:240vmax;margin:-120vmax;background:repeating-conic-gradient(#ffe27a2e 0 9deg,#0000 9deg 20deg);animation:cRy 36s linear infinite;opacity:0;transition:opacity .4s}#drMis .cofA.ab .ry{opacity:1}
#drMis .cofA .cx{position:relative;width:calc(var(--u)*84);display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*3)}
#drMis .cofA h2{margin:0;font:400 calc(var(--u)*9)/1.05 DRLilita,sans-serif;color:#ffe14a;-webkit-text-stroke:calc(var(--u)*1.5) #5a2a06;paint-order:stroke fill;text-align:center}
#drMis .cofA .im{width:calc(var(--u)*66);height:calc(var(--u)*66);filter:drop-shadow(0 10px 14px #000a)}#drMis .cofA.ab .im{animation:cIn .5s cubic-bezier(.2,1.6,.35,1)}
#drMis .cofA .gr{font-size:calc(var(--u)*34);line-height:1.2}
#drMis .cofA li{list-style:none;padding:calc(var(--u)*1.6) calc(var(--u)*5);border-radius:99px;background:#2a1608e6;box-shadow:0 0 0 2px #d9a441;color:#ffe9a8;font:800 calc(var(--u)*5)/1.2 DRBaloo,sans-serif;text-align:center;animation:cIn .45s backwards cubic-bezier(.2,1.5,.35,1)}#drMis .cofA ul{margin:0;padding:0;display:flex;flex-direction:column;gap:calc(var(--u)*2);align-items:center}
#drMis .cofA .kB{width:80%;--bh:calc(var(--u)*15)}
@media(prefers-reduced-motion:reduce){#drMis .cofA .ry{animation:none}}
`;document.head.appendChild(css);

/* ---------- pantalla ---------- */
const mk=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const root=mk("div","uiSkin");root.id="drMis";root.setAttribute("role","dialog");root.setAttribute("aria-label","Misiones");
for(const v of["pointerdown","pointerup","pointermove","touchstart","touchend","keydown","wheel"])root.addEventListener(v,e=>e.stopPropagation());
let tab="h",L=null,cab=null;const TB=[["h","Hoy"],["s","Semana"],["t","Temporada"]];
const B=(cl,tx,a,i,off)=>'<button type="button" class="kB '+cl+(/ c$/.test(cl)?" noBite":"")+(off?" off":"")+'" '+(off?"disabled":'data-a="'+a+'" data-i="'+(i==null?"":i)+'"')+">"+tx+"</button>";
const bar=(p,n,c)=>'<div class="bar '+(c||"")+'"><i style="width:'+Math.min(100,p/Math.max(1,n)*100).toFixed(1)+'%"></i><span>'+fmt(p)+" / "+fmt(n)+"</span></div>";
const fila=(q,c,pr,a,i)=>'<div class="m'+(c?" dn":"")+'"><em>'+q.ic+"</em><div><b>"+q.tx+"</b>"+(q.uno?"":bar(q.p,q.n))+'</div><div><div class="pr">'+pr+"</div>"+(c?B("s c","Cobrado","",0,1):q.ok?B("o c","¡Cobrar!",a,i):B("s c",q.uno?"Pendiente":"En curso","",0,1))+"</div></div>";
const resta=()=>{const n=ahora(),m=new Date(n);m.setHours(24,0,0,0);const q=Math.max(1,Math.round((m-n)/6e4));return Math.floor(q/60)+" h "+q%60+" min"};
const cofreH=(t,ok,ya,tx,p,n,a)=>'<div class="rgC"><div class="cf'+(ok||ya?"":" no")+'">'+img(COF[t].i)+"<div><h4>"+COFN[t]+"</h4><p>"+tx+"</p>"+bar(p,n)+"</div></div>"+(ya?B("s w","✓ Cofre recibido","",0,1):ok?B("o w","Recibir cofre",a):"")+"</div>";
const eventoH=s=>{const e=evento();if(!e)return"";if(!e.on)return'<div class="rgC"><div class="cf no">'+img(e.ico)+"<div><h4>"+e.n+"</h4><p>Próximo evento: empieza en "+pl(e.faltan,"día","días")+".</p></div></div></div>";
 const x=s.evs[e.id]||{n:0,got:[]},M=metasE(e),sig=M.find(m=>x.n<m.n)||M[3];
 return'<div class="rgC hero" style="--a:#e2553a;--b:#7a1c3c"><h4>'+e.n+"<small>Queda"+(e.quedan===1?" ":"n ")+pl(e.quedan,"día","días")+'</small></h4><div class="cf">'+img(e.ico)+"<div><p>"+e.tx+"</p>"+bar(Math.min(x.n,sig.n),sig.n,"am")+"</div></div></div>"+
  '<div class="rgC"><h4>Premios del evento<small>Tienes '+pl(x.n,e.o,e.os)+"</small></h4>"+M.map((m,i)=>fila({ic:m.p.cofre?img(COF[m.p.cofre].i,"mi"):"🪙",tx:"Junta "+m.n+" "+e.os,p:Math.min(x.n,m.n),n:m.n,ok:x.n>=m.n},x.got.includes(i),corto(m.p),"evt",i)).join("")+"</div>"};
const V={
 h(s){const q=racha(s),D=s.diario&&window.drHoy&&s.diario.d===window.drHoy()?s.diario:null,e=evento(),c=s.dm.list.filter(m=>m.c).length;
  return(e&&e.on?'<div class="rgC hero" style="--a:#e2553a;--b:#7a1c3c"><div class="cf">'+img(e.ico)+"<div><h4>"+e.n+"</h4><p>Llevas "+pl(window.drEventoTengo(),e.o,e.os)+". Queda"+(e.quedan===1?" ":"n ")+pl(e.quedan,"día","días")+".</p>"+B("p c","Ver premios","ir","t")+"</div></div></div>":"")+
  '<div class="rgC"><h4>Racha de días<small>🔥 '+pl(s.dly.last>=hoy()-2&&!q.pierde?s.dly.tot|0:0,"día seguido","días seguidos")+'</small></h4><div class="ds">'+RACHA.map((r,i)=>{const ok=q.hecho?i<=q.i:i<q.i,ya=!q.hecho&&i===q.i;return'<div class="d'+(ok?" ok":ya?" ya":"")+'">Día '+(i+1)+(ok?"<em>✅</em>":r.cofre?img(COF[r.cofre].i):"<em>"+(r.oro?"🌟":"🪙")+"</em>")+"<span>"+(r.cofre?"Cofre":r.mon+(r.oro?"<br>+"+r.oro+"🌟":""))+"</span></div>"}).join("")+"</div>"+
  (q.hecho?"<p>✅ Hoy ya cumpliste. Vuelve mañana para el día "+((q.i+1)%7+1)+".</p>":(q.listo?B("o w","Cobrar día "+(q.i+1),"racha"):bar(Math.min(s.hoy.m,META()),META())+"<p>Corre "+fmt(META())+" m hoy para sumar el día.</p>"))+"<p>Puedes faltar un día por semana sin perder la racha.</p></div>"+
  '<div class="rgC"><h4>Misiones de hoy<small>Nuevas en '+resta()+"</small></h4>"+s.dm.list.map((m,i)=>fila(mision(m),m.c,"🪙 "+m.rw+" · 🟠 "+AMB[m.tier],"mis",i)).join("")+"</div>"+
  cofreH(1,c===3,s.dm.chest,"Cobra las 3 misiones y ganas el cofre y <b>1 fragmento de pieza 🧩</b>. Trae monedas, 1 fósil y, a veces, un objeto de explorador.",c,3,"cofd")+
  '<div class="rgC"><h4>Reto diario<small>'+(D?"Tu marca: "+fmt(D.best)+" m":"")+"</small></h4><p>"+(D&&D.ok?"✅ Premio de hoy ganado. Puedes seguir mejorando tu marca.":"La misma pista durante todo el día. Llega a 1.000 m y gana 150 monedas y 1 huevo dorado.")+"</p>"+B("p w","Jugar el reto","reto")+"</div>"},
 s(s){const P=window.DR_CFG.economia.retos||{},c=s.sm.list.filter(x=>x.c).length,q=7-((hoy()-4)%7);
  return'<div class="rgC"><h4>Retos de la semana<small>Queda'+(q===1?" ":"n ")+pl(q,"día","días")+"</small></h4>"+s.sm.list.map((x,i)=>fila(reto(x),x.c,"🪙 "+fmt(P.monedas)+" · 🌟 "+(P.oro|0)+"<br>🟠 60","sem",i)).join("")+"</div>"+
  cofreH(2,c>=SEM_OK,s.sm.chest,"Cobra "+SEM_OK+" de los 5 retos. Ganas el cofre y <b>2 fragmentos de pieza 🧩</b>. Trae un objeto de explorador, 3 fósiles, huevos dorados y monedas.",Math.min(c,SEM_OK),SEM_OK,"cofs")},
 t(s){const T=temporada(),t=s.tems[T.id],N=nivel(t.p),E={};TEM.concat(T1).forEach(x=>E[x.est]=x.estN);const ab=X().cierres();
  return'<div class="rgC hero" style="--a:'+T.col[0]+";--b:"+T.col[1]+'"><h4>'+T.ic+" "+T.n+"<small>Queda"+(T.quedan===1?" ":"n ")+pl(T.quedan,"día","días")+"</small></h4>"+(T.pista?'<div class="eq">'+["sombrero","libreta","lupa","mochila","martillo"].map(o=>img("ex_"+o)).join("")+"</div><p>Consigue el equipo de un verdadero explorador de fósiles.</p>":"")+"<p>Nivel "+N.n+" de "+NIV+". Junta ámbar 🟠 corriendo y cumpliendo misiones y retos.</p>"+(N.n<NIV?bar(N.p,N.q,"am"):bar(1,1,"am"))+"<p>"+(finde()?"🎉 ¡Fin de semana! El ámbar por correr vale el doble.":"Sábado y domingo, el ámbar por correr vale el doble.")+" Hoy: "+s.hoy.amb+" de "+(+CF().ambarDia||60)*(finde()?2:1)+' por correr.</p></div><div class="rgC"><h4>Premios<small>Gratis para todos</small></h4><div class="via">'+
  Array.from({length:NIV},(_,k)=>{const i=k+1,p=premioN(T,i),c=t.got.includes(i),ok=N.n>=i;return'<div class="nv'+(c?" ok":ok?" ya":"")+'"><u>Nivel '+i+"</u>"+(p.obj?img("ex_"+p.obj):p.cofre?img(COF[p.cofre].i):"<em>"+(p.estela?"✨":p.oro?"🌟":"🪙")+"</em>")+"<span>"+(p.obj?X().info(p.obj).n:p.estela?p.n:p.titulo?COFN[3]+" y título":p.cofre?COFN[p.cofre]:p.oro?p.oro+" huevos dorados":p.mon+" monedas")+"</span>"+(c?B("s c","✓","",0,1):ok?B("o c","Cobrar","niv",i):B("s c","🔒","",0,1))+"</div>"}).join("")+"</div></div>"+'<div class="rgC"><div class="cf">'+img("cof2")+"<div><h4>Objetos especiales</h4><p>"+(ab?"Tienes "+pl(ab,"cofre","cofres")+" por abrir.":"Tus cofres y tu equipo de explorador.")+"</p>"+B((ab?"o":"p")+" c",ab?"Abrir cofres":"Ver","obj")+"</div></div></div>"+eventoH(s)+
  '<div class="rgC"><h4>Tu estela</h4><p>'+(s.estelas.length?"El rastro que dejas al correr. Cada temporada trae una distinta.":"Gana en el nivel 10 la «"+T.estN+"». Cada temporada trae una distinta que solo se gana mientras dura.")+"</p>"+(s.estelas.length?'<div class="es">'+[["","Sin estela"]].concat(s.estelas.map(k=>[k,E[k]||k])).map(x=>B((s.estela||"")===x[0]?"g":"s",x[1],"est",x[0])).join("")+"</div>":"")+"</div>"}};
function tabs(){const n=porCobrar();cab.innerHTML=TB.map(t=>'<button type="button" class="kB noBite '+(t[0]===tab?"g":"")+'" data-a="tab" data-i="'+t[0]+'">'+t[1]+(n[t[0]]?"<em>"+n[t[0]]+"</em>":"")+"</button>").join("")}
function pinta(arriba){const s=st();if(!s||!L)return;const y=L.scrollTop,v=L.querySelector(".via"),x=v?v.scrollLeft:-1;tabs();L.innerHTML=V[tab](s)+'<p class="tm">🪙 '+fmt(s.coins)+" · 🌟 "+fmt(s.gold)+"</p>";L.scrollTop=arriba?0:y;
 const w=L.querySelector(".via");if(w){if(x>=0&&!arriba)w.scrollLeft=x;else{const c=w.querySelector(".ya")||w.children[Math.min(NIV-1,nivel(s.tems[temporada().id].p).n)];if(c)w.scrollLeft=Math.max(0,c.offsetLeft-w.offsetLeft-60)}}}
function fx(t,a){const o=root.querySelector(".fx");if(o)o.remove();const e=mk("div","fx",t+(a?"<small>+"+a+" 🟠 ámbar</small>":""));root.appendChild(e);setTimeout(()=>e.remove(),1450)}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function muestra(v,t,a){const c=mk("div","cofA ab"),x=mk("div","cx"),k=K(),u=mk("ul"),im=v.cofre?ICO(COF[v.cofre].i):v.obj?ICO("ex_"+v.obj):"";c.append(mk("div","ry"),x);x.append(mk("h2","",v.cofre?"¡Ganaste un cofre!":t),im?Object.assign(mk("img","im"),{alt:"",src:im}):mk("div","gr",v.L.some(q=>q[0]==="✨")?"✨":"🎁"));
 (v.cofre?[COFN[v.cofre]]:[]).concat(v.L,a?["🟠 "+a+" de ámbar"]:[]).forEach((q,i)=>{const l=mk("li","",q);l.style.animationDelay=i*.13+"s";u.appendChild(l)});x.appendChild(u);vib([30,40,90]);
 if(v.cofre)x.appendChild(k.kB("o","Abrirlo ahora",()=>{c.remove();X().verCofre(v.cofre)}));else if(v.obj==="libreta")x.appendChild(k.kB("o","✍️ Escribir en mi libreta",()=>{c.remove();window.drOpenLib()}));x.appendChild(k.kB(v.cofre||v.obj==="libreta"?"s":"o",v.cofre?"Guardarlo":"¡Seguir!",()=>c.remove()));root.appendChild(c)}
const jugar=f=>{root.classList.remove("on");const h=$("drHome");if(h)h.style.display="none";f()};
root.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a,i=b.dataset.i,s=st();if(!s)return;
 if(a==="tab"||a==="ir"){tab=i;pinta(true);if(a==="ir"){const p=[...L.querySelectorAll(".hero")][1];if(p)L.scrollTop=p.offsetTop-L.offsetTop-8}return}
 if(a==="reto")return jugar(()=>window.drDiarioIr());
 if(a==="obj"){window.drOpenObj();return}
 if(a==="est"){s.estela=i;save();return pinta()}
 const r=cobra[a]&&cobra[a](s,+i);if(!r)return;save();if(r[0])muestra(r[0],r[1],r[2]);else{fx(r[1],r[2]);vib([20,40,30])}
 try{const l=window.drLogrosCheck&&window.drLogrosCheck();if(l&&l.length){save();window.drAviso(l)}}catch(_){}pinta();punto()});
function arma(){if(L)return true;const k=K();if(!k)return false;const bg=mk("div","uiBg");bg.appendChild(k.kBg());const fg=mk("div","uiFg");root.append(bg,fg);const c=k.kCol(fg);cab=mk("div","rgT");L=mk("div","rgL");c.append(k.kHdr(cierra2),k.kPlq("Misiones","",17),cab,L);document.body.appendChild(root);return true}
function cierra2(){root.classList.remove("on");const c=root.querySelector(".cofA");if(c)c.remove();const h=$("drHome");if(h)h.style.display="flex";punto()}
/* si se llega desde Perfil, Mi Colección o la Tienda, esas pantallas se cierran: van por encima y taparían Misiones y la carrera */
function despeja(){const ck=q=>{const e=document.querySelector(q);if(e)e.click()},T=$("drShop");if(T&&T.style.display==="block"&&window.drCloseShop)window.drCloseShop();if(document.querySelector(".aScr.on")){ck('#aColeccion .aH[data-h="cBack"]');ck('#aPerfil .aH[data-h="back"]')}}
window.drOpenMis=function(t){if(!arma())return false;despeja();const h=$("drHome");if(h)h.style.display="none";const n=porCobrar();tab=typeof t==="string"?t:n.h?"h":n.s?"s":n.t?"t":"h";root.classList.add("on");pinta(true);return true};
window.drCloseMis=cierra2;
/* número rojo en el botón Misiones del inicio (interfaz.js lo copia desde aquí) */
function punto(){const b=[...document.querySelectorAll('#drStage [data-dr="mis"]')][0];if(!b)return;const n=porCobrar(),t=n.h+n.s+n.t;let d=b.querySelector(".drMisDot");if(!t){if(d)d.remove();return}if(!d){d=mk("span","drMisDot");b.appendChild(d)}if(d.textContent!==String(t))d.textContent=t}
setInterval(()=>{const h=document.body.classList.contains("drHomeOn");if(h&&!root.classList.contains("on"))punto()},3000);setTimeout(punto,2500);
window.drRegreso={abreCofre,da,pide,st,temporada,evento,nivel,premioN,porCobrar,racha,cobra,pinta,metasE,mision,reto,RACHA,META,SEM_OK,AMB};/* pruebas */
})();
