
/* ===== PROGRESIÓN POR HITOS (22-dic, informe aprobado) — dentro del módulo del juego =====
   - Cada mundo guarda sus metros (SV.wm) y sus fósiles (SV.wf). La dificultad NO los multiplica.
   - 23-dic: MODO HISTORIA abre los mundos y CARRERA RÁPIDA solo los usa. Mundo siguiente = vencer a su guardián en Modo Historia (SV.hj).
     En Carrera rápida se ganan monedas, puntaje, metros y fósiles, pero nunca un mundo. Lo que viene (mundos, guardianes, pelea final) no se nombra hasta descubrirlo.
   - Dinosaurio = guardián vencido en la historia + metros + fósiles del mundo.
   - Extremo no acelera nada: tiene premios propios (medalla ☠️ por mundo en SV.medX).
   - Los chequeos antiguos por huevos (DU) quedan en 0 (libre) o un número imposible (bloqueado). */
(()=>{const E=()=>window.DR_CFG.economia,PRUEBA=!!window.DR_MODO_PRUEBA;
 const DINO=[2,1,4,5,3];/* dino que se rescata en cada mundo (posición) → índice SP */
 const PODER=["🔥 Escudo de fuego","🪽 Alas de pterodáctilo","🥚 Tormenta de huevos","⏳ Tiempo lento","🪨 Súper salto de roca"];
 const JEFE=["Coloso de Lava","Pterodáctilo de Fuego","Árbol Guardián","Golem de Agua","Guardián de Roca"];
 const ND=["Alan","Atacamatitán","Arackar","Stegouros","Chilesaurus","Gonkoken"];
 const n5=a=>[0,1,2,3,4].map(i=>Math.max(0,+((a||[])[i])||0));
 const REQ=()=>{const r=E().rescate||{};return{m:r.metros||[15000,25000,35000,45000,60000],f:r.fosiles||[10,14,18,22,26]}};
 /* --- migración de partidas anteriores: nadie pierde lo que ya tenía --- */
 SV.jefes=SV.jefes||{};SV.wm=n5(SV.wm);SV.wf=n5(SV.wf);SV.medX=SV.medX||{};SV.tut=SV.tut||{};
 if(!SV.dinos||typeof SV.dinos!=="object"){SV.dinos={};if(!PRUEBA)[0,150,500,1200,2500,4000].forEach((v,i)=>{if(i&&(SV.eggs|0)>=v)SV.dinos[i]=1})}
 /* guardianes vencidos en Modo Historia. Partidas anteriores: cuentan los mundos ya abiertos y los jefes vencidos seguidos.
    El modo prueba empieza la historia en el capítulo 1 (así se ve como la verá un jugador); lo que deja abierto es Carrera rápida. */
 if(!SV.hj||typeof SV.hj!=="object"){SV.hj={};if(!PRUEBA)for(let p=0;p<5&&(p<(SV.story|0)-1||(SV.jefes[p]|0)>0);p++)SV.hj[p]=1}
 const cap=window.drCap=()=>{let p=0;while(p<5&&SV.hj[p])p++;return p};/* capítulo actual 0-4; 5 = los cinco guardianes vencidos */
 if(!PRUEBA)SV.story=Math.max(1,Math.min(5,cap()+1));
 const enHist=()=>!!window.drHist&&window.drCarreraSolo();
 /* nombres de los mundos: se fijan aquí porque el arranque ya los usa (antes se definían al final y un dinosaurio bloqueado cortaba el inicio) */
 window.drWN=["Humedal de Hornitos","Quebrada del Tolar","Valle del Toqui","Loma Koken","Cerro Guido"];
 const libre=i=>i===0||(i<6&&(PRUEBA||!!SV.dinos[i]));
 window.drDinoLibre=libre;
 const pinta=()=>{for(let i=0;i<DU.length;i++)DU[i]=libre(i)?0:1e9};pinta();
 /* el dinosaurio elegido en modo prueba puede estar bloqueado en el progreso real: se parte con Alan */
 if(!libre(spI))spI=0;
 const _ss=window.drEcoSync;window.drEcoSync=()=>{_ss&&_ss();pinta()};
 const jefeOK=(p,h)=>!!SV.hj[p]||(PRUEBA&&!h&&(SV.jefes[p]|0)>0),posDe=i=>DINO.indexOf(i),fmt=n=>Math.floor(n).toLocaleString("es-CL");
 /* capítulos del Viaje de Alan: todo lo que las pantallas necesitan saber de cada mundo. h = visto desde el Modo Historia.
    El guardián y su poder no se nombran hasta vencerlo. */
 window.drCapitulo=(p,h)=>{const r=REQ(),d=DINO[p];if(h==null)h=enHist();const ok=jefeOK(p,h);return{p,mundo:window.drWN[p],jefe:ok?JEFE[p]:"guardián de este lugar",jefeOK:ok,jefeM:((E().metasJefe||{}).m||E().jefeMetros||[])[p]||0,abierto:h?p<=cap():p<(SV.story|0),m:SV.wm[p],
  dino:d,dinoN:ND[d],dinoOK:h?!!SV.dinos[d]:libre(d),mDino:r.m[p],f:SV.wf[p],fDino:r.f[p],poder:ok?PODER[p]:"sorpresa",extremo:!!SV.medX[p]}};
 window.drDinoPct=i=>{const p=posDe(i);if(p<0)return 0;if(libre(i))return 1;const c=window.drCapitulo(p);return Math.min(.99,((c.jefeOK?1:0)+Math.min(1,c.m/c.mDino)+Math.min(1,c.f/c.fDino))/3)};
 window.drDinoReq=i=>{const p=posDe(i);if(p<0)return"Todavía no está disponible";const c=window.drCapitulo(p),f=[];if(!c.abierto)return"Avanza en el Modo Historia para encontrarlo";if(!c.jefeOK)f.push("vence al "+c.jefe+" en Modo Historia");if(c.m<c.mDino)f.push("corre "+fmt(c.mDino-c.m)+" m más");if(c.f<c.fDino)f.push("junta "+(c.fDino-c.f)+" fósiles");return"Para rescatarlo en "+c.mundo+": "+(f.join(", ")||"termina una carrera")};
 window.drMundoTxt=i=>i>0?"Descúbrelo en Modo Historia":"";
 /* en Carrera rápida el guardián solo sale si ya se venció en la historia: así nadie lo ve antes de tiempo (el modo prueba y los duelos siguen igual) */
 window.drJefeSale=p=>PRUEBA||enHist()||!window.drCarreraSolo()||!!SV.hj[p];
 /* fichas: la ficha científica de los 5 dinos llega con su rescate (antes: minutos jugados y fósiles sueltos) */
 const _fo=window.drFichaOK;window.drFichaOK=i=>i>=1&&i<=5?libre(i):_fo(i);
 const _fw=window.drFichaWait;window.drFichaWait=i=>i>=1&&i<=5?0:_fw(i);
 /* próximas metas del mundo actual, de la más cercana a la más lejana */
 /* lo que falta para que aparezca el guardián; sin las metas a la vista (ya apareció) solo se dice que hay que vencerlo */
 const faltaJ=()=>{const M=window.drMetaJ,x=M&&M.texto();return{s:x?"Te faltan "+x:"¡Llegaste hasta él! Vuelve a intentarlo",v:M?Math.floor(M.pct()*100):0,n:100}};
 window.drMetas=p=>{const h=enHist(),c=window.drCapitulo(p,h),out=[];
  if(!c.jefeOK){if(h)out.push({k:"jefe",ic:"⚔️",t:"Vence al "+c.jefe,...faltaJ()});
   else out.push({k:"hist",ic:"📖",t:"Descubre más mundos",s:"Se abren en el Modo Historia",v:0,n:1})}
  if(h&&cap()===5&&!SV.rexFinal)out.push({k:"fin",ic:"❓",t:"El último desafío",...faltaJ()});
  if(!c.dinoOK){out.push({k:"dino",ic:"🦖",t:"Rescata al "+c.dinoN,s:"Metros en este mundo",v:Math.min(c.m,c.mDino),n:c.mDino});if(c.f<c.fDino)out.push({k:"fos",ic:"🦴",t:"Fósiles para el "+c.dinoN,s:"Fósiles de este mundo",v:c.f,n:c.fDino})}
  if(c.jefeOK&&!c.extremo)out.push({k:"ext",ic:"☠️",t:"Medalla Extrema",s:"Vence al "+c.jefe+" en Extremo",v:0,n:1});
  return out};
 /* --- celebraciones pendientes (las muestra progreso_ui.js) --- */
 const COLA=window.drCola=[];const celebra=o=>COLA.push(o);
 /* ¿es una carrera normal de un jugador? (competir en red, en el mismo teléfono o 2 jugadores no dan progreso ni poderes) */
 window.drCarreraSolo=()=>{try{if(window.drL2&&window.drL2.on)return false;const X=window.drNetX;return!(X&&X.DRN&&X.DRN.active)}catch(e){return true}};
 let cm=0,cf=0,jIni={},desb=[];/* metros/fósiles ya abonados en esta carrera */
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();cm=cf=0;desb=[];window.drRunRes=null;jIni=Object.assign({},SV.jefes)};
 /* el guardián cae en Modo Historia (lo llama drBossEsc): se guarda al instante y se abre el mundo siguiente */
 window.drHistGana=p=>{if(!enHist()||SV.hj[p]||p>cap())return;SV.hj[p]=1;const n=cap();if(!PRUEBA)SV.story=Math.max(SV.story|0,Math.min(5,n+1));
  if(n<5){desb.push(window.drWN[n]);celebra({k:"mundo",p:n,t:"¡Nuevo mundo!",s:window.drWN[n],l:"Alan encontró el camino. Ya puedes seguir la historia y también correr aquí en Carrera rápida."})}
  else celebra({k:"final",t:"¡Lo lograste!",s:"Venciste a todos los guardianes",l:"Pero algo más se acerca. Vuelve a El viaje de Alan."});save()};
 /* se abona al caer (y al salir por la pausa); si revive, después solo se suma lo nuevo */
 function abona(){if(ended||!window.drCarreraSolo())return;const p=window.drPos|0,m=Math.floor(dist);
  SV.wm[p]+=Math.max(0,m-cm);cm=Math.max(cm,m);SV.wf[p]+=Math.max(0,runFos-cf);cf=Math.max(cf,runFos);
  if((SV.jefes[p]|0)>(jIni[p]|0)&&window.drDifNow()==="extreme"&&!SV.medX[p]){SV.medX[p]=1;runGold+=10;desb.push("Medalla Extrema");celebra({k:"medalla",p,t:"¡Medalla Extrema!",s:JEFE[p]+" vencido en Extremo",l:"+10 huevos dorados. Es un premio que solo existe en esta dificultad."})}
  const c=window.drCapitulo(p),d=c.dino;if(!SV.dinos[d]&&(!PRUEBA||enHist())&&c.jefeOK&&c.m>=c.mDino&&c.f>=c.fDino){SV.dinos[d]=1;pinta();desb.push(ND[d]);celebra({k:"dino",p,d,t:"¡Dinosaurio rescatado!",s:ND[d],l:"Ya puedes correr con él y leer su ficha científica."})}
  if(window.drDiario){const D=SV.diario&&SV.diario.d===window.drDiario.d?SV.diario:{d:window.drDiario.d,best:0,ok:0};if(m>D.best)D.best=m;if(!D.ok&&m>=1000){D.ok=1;coinsN+=150;runGold+=1;desb.push("Reto diario")}SV.diario=D}
  save();
  window.drRunRes={p,m,h:eggsN,c:Math.round(coinsN*(window.drDifMul?window.drDifMul("mulMonedas"):1)),g:runGold,f:runFos,metas:window.drMetas(p),desb:desb.slice(),diario:window.drDiario?SV.diario:null}}
 const _die=die;die=function(){try{abona()}catch(e){console.warn(e)}return _die.apply(this,arguments)};
 const _er=endRun;endRun=function(){try{abona()}catch(e){console.warn(e)}return _er.apply(this,arguments)};
 /* nido: cada 200 huevos juntados = 1 huevo dorado (los huevos ya no abren dinosaurios) */
 const _sp=window.drStartPerks;window.drStartPerks=()=>{_sp&&_sp();if(PRUEBA)return;const k=Math.floor((SV.eggs|0)/200);if(k>0){SV.eggs-=k*200;SV.gold=(SV.gold|0)+k;save();toast("🪺 El nido te dio "+k+(k>1?" huevos dorados":" huevo dorado"),2.4)}};
 /* reto diario: misma pista para todas las carreras del día (la semilla la usa poderes_inmodule.js) */
 window.drHoy=()=>{const d=new Date;return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()};
 /* el mundo del día sale solo de los que la historia ya mostró */
 window.drDiarioIr=()=>{const h=window.drHoy();window.drHist=false;SV.worldSel=h%Math.min(5,cap()+1);save();window.drDiario={d:h};return window.drPlaySaved()};
 setInterval(()=>{if(window.drDiario&&document.body.classList.contains("drHomeOn")&&state!=="play")window.drDiario=null},1500);
 /* fin: partió desde la tarjeta «Final» (también al repetirla ya ganada): al completar las metas sale el T-Rex y no el guardián. Dura hasta entrar a otro capítulo, así «Otra vez» repite la misma pelea */
 window.drCapituloIr=(p,nivel,fin)=>{if(p>4||p>cap())return false;window.drFinalOtra=!!fin&&cap()===5;window.drDiario=null;window.drHist=true;SV.worldSel=p;save();try{if(spI!==0)setSp(0,true)}catch(e){}const r=window.drPlaySaved();/* con nivel dado (primera vez, tutorial) no se pregunta la dificultad */if(r&&nivel)applyDifficulty(nivel);return r};
})();
