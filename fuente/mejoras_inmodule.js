/* ===== MEJORAS DEL INFORME (dentro del módulo): ranking por dificultad, mejoras permanentes,
   jefe por mundo, retos semanales, logros y partículas por mundo ===== */
(()=>{const E=()=>window.DR_CFG.economia;
 const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
 window.drDifNow=dif;
 /* --- ranking: hasta 10 por dificultad --- */
 window.drRankTrim=a=>{const by={};a.sort((x,y)=>y.s-x.s);return a.filter(r=>{const k=r.df||"easy";by[k]=(by[k]||0)+1;return by[k]<=10})};
 /* --- mejoras permanentes de power-ups --- */
 const M=()=>E().mejoras||{};
 window.drUpgLv=k=>((SV.upg||{})[k]|0);
 window.drUpgMul=k=>1+(+((M().pasos||{})[k])||.2)*window.drUpgLv(k);
 window.drUpgCost=k=>{const c=(M().costosPor||{})[k]||M().costos||[300,800,1800,3500,6000],l=window.drUpgLv(k);return l>=c.length?null:c[l]};
 window.drUpgBuy=k=>{const c=window.drUpgCost(k);if(c==null)return"max";if((SV.coins|0)<c)return"falta";SV.coins-=c;SV.upg=SV.upg||{};SV.upg[k]=(SV.upg[k]|0)+1;save();return"ok"};
 const _col=collect;collect=function(o){const k=o&&o.k;_col(o);try{if(k==="magnet")mag=12*window.drUpgMul("iman");else if(k==="x2")x2=12*window.drUpgMul("x2");else if(k==="dj")dj=30*window.drUpgMul("salto");else if(k==="shield"&&window.drUpgLv("escudo")>0)shExtra=window.drUpgLv("escudo")}catch(e){}};
 /* escudo mejorado: aguanta golpes extra según el nivel */
 let shExtra=0,runHits=0;
 const _hurt=hurt;hurt=function(o,q){const L=lives,had=shield;_hurt(o,q);if(had&&!shield&&shExtra>0&&inv>0&&lives===L){shExtra--;shield=true;try{toast("🛡️ ¡Escudo reforzado! Le quedan "+(shExtra+1)+" golpes",1.4)}catch(e){}}if(lives<L)runHits++};
 /* --- jefe por mundo --- */
 /* 20-dic: mundos ORDENADOS POR AÑO DE HALLAZGO. Posición (window.drPos) 0 Hornitos, 1 Atacama, 2 Toqui, 3 Loma Koken, 4 Cerro Guido.
    Todo lo que es progreso (desbloqueo, jefes ganados, ranking) va por posición; el escenario/colores por "casilla" WIN (drSLOT). */
 const JEFES=["el Coloso de Lava de Hornitos","el Pterodáctilo de Fuego de Atacama","el Árbol Guardián del Valle del Toqui","el Golem de Agua de Loma Koken","el Guardián de Roca de Cerro Guido"];
 const POS=()=>window.drPos|0;
 window.drJefes=JEFES;window.drBossState=()=>({bossOn,bossDone,bossSeen,chSt,dist:Math.floor(dist),parts:parts.visible});
 let guardian=false;/* true: pelea con los guardianes (atacantes, 3 mini jefes y jefe máximo), no la persecución antigua */
 let bossOn=false,bossDone=false,bossExt=false,bossSeen=false,bossWin=false;
 const bossDist=()=>{const a=E().jefeMetros||[1200,1400,1600,1800,2000];return a[POS()]||a[a.length-1]};
 window.drBossFail=()=>{bossOn=false};window.drBossOn=()=>bossOn;
 /* 21-dic: en dificultad Fácil, mientras dura el encuentro con los jefes (atacantes, mini jefes y gigante) salen menos obstáculos en la pista: más espacio entre filas */
 window.drBossRelax=()=>bossOn&&dif()==="easy"?2.4:1;
 window.drBossEsc=()=>{if(!bossOn)return false;bossOn=false;bossWin=true;SV.jefes=SV.jefes||{};const first=!SV.jefes[POS()];const J=E().jefePremio||{monedas:150,oro:1,primeraMonedas:400,primeraOro:3};
  const c=first?(J.primeraMonedas||400):(J.monedas||150),g=first?(J.primeraOro||3):(J.oro||1);coinsN+=c;runGold+=g;SV.jefes[POS()]=(SV.jefes[POS()]|0)+1;try{window.drHistGana&&window.drHistGana(POS())}catch(e){console.warn(e)}
  const jf=E().jefeFosiles||[3,1],nf=+jf[first?0:1]||0;window.drBossPremio={c,g,nf,first};try{window.drFosDa&&window.drFosDa(nf);save()}catch(e){console.warn(e)}
  try{toast("🏆 ¡Venciste a "+JEFES[POS()]+"! +"+c+" monedas, +"+g+" 🌟"+(nf?" y +"+nf+" 🦴":""),2.6)}catch(e){}beep(1400,.25);return true};
 /* pelea final contra el T-Rex: solo en Modo Historia, con los 5 guardianes vencidos y mientras no se haya ganado (SV.rexFinal), o al repetirla desde la tarjeta «Final» (drFinalOtra) */
 window.drFinalListo=()=>!!window.drHist&&window.drCarreraSolo()&&(!SV.rexFinal||!!window.drFinalOtra)&&window.drCap()===5;
 /* el premio grande es solo de la primera vez; al repetir da lo mismo que cualquier guardián repetido. Devuelve si fue la primera */
 window.drFinalWin=()=>{const primera=!SV.rexFinal;SV.rexFinal=1;const J=E().jefePremio||{};coinsN+=primera?1000:J.monedas||150;runGold+=primera?5:J.oro||1;save();return primera};
 window.drBossEscBase=window.drBossEsc; /* el premio del jefe sin envolturas (lo usa el Árbol Guardián) */
 /* --- partículas por mundo (el Mundo 1 ya tiene polen) --- */
 const PN=160,pp=new Float32Array(PN*3),pv=new Float32Array(PN);
 for(let i=0;i<PN;i++){pp[i*3]=(Math.random()-.5)*26;pp[i*3+1]=Math.random()*7+.2;pp[i*3+2]=Math.random()*70-8;pv[i]=Math.random()}
 const pg=new T.BufferGeometry;pg.setAttribute("position",new T.BufferAttribute(pp,3));
 /* 22-dic: copo/semilla redondo (sin imagen salían cuadrados blancos) */
 const redondo=(()=>{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d"),r=g.createRadialGradient(16,16,2,16,16,15);r.addColorStop(0,"#fff");r.addColorStop(.55,"#ffffffd0");r.addColorStop(1,"#fff0");g.fillStyle=r;g.fillRect(0,0,32,32);return new T.CanvasTexture(c)})();
 const pmat=new T.PointsMaterial({map:redondo,color:0xffffff,size:.14,transparent:true,opacity:.75,depthWrite:false});
 const parts=new T.Points(pg,pmat);parts.visible=false;parts.frustumCulled=false;sc.add(parts);
 const PCOL=[null,[0xe8c890,.16,.55,-.6],[0xc8a050,.2,.8,-1.4],[0xf6f2c0,.11,.85,.25],[0xffffff,.17,.9,-1.1]],PHOJA=[0xa8401c,.16,.85,-.9];let pAct=null;
 window.drFrameTick=dt=>{try{
  if(state!=="play")return;
  /* jefe */
  if(!bossDone&&chSt===0&&(window.drMetaJ&&window.drMetaJ.activa()?window.drMetaJ.lista():dist>=bossDist())&&!(window.drL2&&window.drL2.on)&&(!window.drJefeSale||window.drJefeSale(POS()))){bossDone=true;bossOn=true;guardian=true;bossExt=false;bossSeen=false;if(window.drTrexFinal&&window.drTrexFinal.listo()){try{window.drTrexFinal.start()}catch(e){}return}const arranca=()=>{if(window.drGolemAgua&&POS()===3){try{window.drGolemAgua.start()}catch(e){}return true}if(window.drColoso&&POS()===0){try{window.drColoso.start()}catch(e){}return true}if(POS()===1&&window.drPteroBoss){try{window.drPteroBoss.start()}catch(e){}return true}if(POS()===2&&window.drArbolBoss){try{window.drArbolBoss.start()}catch(e){}return true}if(POS()===4&&window.drGolemBoss){try{window.drGolemBoss.start()}catch(e){}return true}return false};
   /* 21-dic: primero la oleada de ATACANTES que corren de frente, luego los 3 desafíos (mini jefes) y al final el jefe real (ver jefes/vanguardia.js) */
   if(window.drVanguardia&&[0,1,2,3,4].includes(POS())&&window.drVanguardia.run(POS(),arranca))return;if(arranca())return;guardian=false;chT=0;fc=true;try{toast("⚠️ ¡Se acerca "+JEFES[POS()]+"! ¡Escapa para ganar un gran premio!",2.6)}catch(e){}}
  /* 23-dic: el T-Rex que persigue salía a mitad del encuentro y, al irse, el juego daba al guardián por escapado: se vencía al jefe máximo sin premio ni mundo nuevo */
  if(bossOn&&guardian){chT=Math.max(chT,14);if(chSt===1)chSt=0}
  else if(bossOn){if(chSt===2&&!bossExt){bossExt=true;chD*=1.7}if(chSt>0)bossSeen=true;else if(bossSeen){bossOn=false;try{toast("El jefe se escapó. ¡Inténtalo en la próxima carrera!",2)}catch(e){}}}
  /* partículas */
  const q=(localStorage.getItem("drQual")||"medio"),P=POS()===4?PHOJA:PCOL[WIN];/* Cerro Guido: hojas rojas de lenga que vuelan */
  if(!P||q==="bajo"){parts.visible=false;return}
  if(!parts.visible||pAct!==P){pAct=P;parts.visible=true;pmat.color.setHex(P[0]);pmat.size=P[1];pmat.opacity=P[2]}
  const a=pg.attributes.position.array,v=speed*dt,t=performance.now()/1000;
  for(let i=0;i<PN;i++){let z=a[i*3+2]-v*(.6+pv[i]*.5);let y=a[i*3+1]+P[3]*dt*(.5+pv[i]);a[i*3]+=Math.sin(t*1.3+i)*dt*.6;
   if(z<-8){z+=78;a[i*3]=(Math.random()-.5)*26}if(y<.1)y+=7;else if(y>7.5)y-=7;a[i*3+1]=y;a[i*3+2]=z}
  parts.position.x=(typeof px==="number"?px:0)*.5;pg.attributes.position.needsUpdate=true}catch(e){}};
 setInterval(()=>{if(state!=="play")parts.visible=false},500);
 /* --- por carrera: reinicio y resultados --- */
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();try{window.drPteroBoss&&window.drPteroBoss.stop()}catch(e){}bossOn=bossDone=bossExt=bossSeen=bossWin=false;shExtra=0;runHits=0};
 const _er=endRun;endRun=function(){const was=!ended;const R=was?{w:POS(),m:Math.floor(dist),h:eggsN,esc:runCh,hits:runHits,jefe:bossWin,fos:runFos}:null;const out=_er.apply(this,arguments);
  if(R){try{SV.tot=SV.tot||{};const t=SV.tot;t.m=(t.m|0)+R.m;t.runs=(t.runs|0)+1;t.esc=(t.esc|0)+R.esc;t.h=(t.h|0)+R.h;t.fos=(t.fos|0)+(R.fos|0);if(R.jefe)t.jefes=(t.jefes|0)+1;t.maxm=Math.max(t.maxm|0,R.m);
   const msgs=[];if(window.drRetosCheck)msgs.push(...window.drRetosCheck(R));if(window.drLogrosCheck)msgs.push(...window.drLogrosCheck());save();
   if(msgs.length)setTimeout(()=>{try{window.drAviso&&window.drAviso(msgs)}catch(e){}},1600)}catch(e){console.warn(e)}}
  return out};
})();
