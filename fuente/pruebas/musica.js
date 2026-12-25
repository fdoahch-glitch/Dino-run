/* Música: node fuente/pruebas/musica.js www  → el tema correcto en cada momento, el botón de sonido, la pausa, la memoria y el respaldo */
const L=require('./lib'),w=L.w,dir=process.argv[2],port=+(process.argv[3]||8150);let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log((c?'  ok   ':'  FALLA ')+n+(x!==undefined?'  → '+JSON.stringify(x):''))};
const MED=()=>{const t=setInterval(()=>{const M=window.drMusica;if(!M||!M.nodo())return;clearInterval(t);const n=M.nodo(),a=n.context.createAnalyser();a.fftSize=2048;n.connect(a);window.__nivel=()=>{const b=new Float32Array(2048);a.getFloatTimeDomainData(b);return Math.sqrt(b.reduce((s,x)=>s+x*x,0)/2048)}},50)};
const listo=p=>p.waitForFunction(()=>document.body.classList.contains('drHomeOn')&&window.drNetX&&window.drMusica,null,{timeout:60000});
const est=p=>p.evaluate(()=>({...drMusica.estado(),nivel:+(window.__nivel?__nivel():0).toFixed(4)}));
const espera=(p,k)=>p.waitForFunction(k=>drMusica.estado().suena===k,k,{timeout:20000,polling:100}).catch(()=>{});
const nivel=async p=>{let m=0;for(let i=0;i<12;i++){m=Math.max(m,await p.evaluate(()=>window.__nivel?__nivel():0));await w(60)}return m};
(async()=>{const s=await L.servir(dir,port),U='http://localhost:'+port+'/';const {b,p}=await L.abrir(U,{init:[MED,()=>localStorage.setItem('drTutorial','1')]});await listo(p);await p.mouse.click(3,3);
 await espera(p,'inicio');await w(1200);let e=await est(p);ok('en el inicio suena el tema de inicio',e.suena==='inicio'&&await nivel(p)>.005,e);
 const T=['hornitos','tolar','toqui','loma_koken','cerro_guido'];
 for(let i=0;i<5;i++){await p.evaluate(i=>{drNetX.setDiff('easy');drNetX.launch(i,5)},i);await espera(p,T[i]);await w(1100);e=await est(p);ok('mundo '+(i+1)+' suena '+T[i],e.suena===T[i]&&await nivel(p)>.003&&e.abiertos.length<=2,e)}
 await p.evaluate(()=>{window.__g=drGolemBoss;window.drGolemBoss=Object.assign(Object.create(__g),{on:true})});await espera(p,'jefe');await w(1000);e=await est(p);ok('con el jefe suena el tema de jefes',e.suena==='jefe'&&await nivel(p)>.003,e);
 await p.evaluate(()=>{window.drGolemBoss=__g});await espera(p,'cerro_guido');e=await est(p);ok('al vencerlo vuelve el del mundo',e.suena==='cerro_guido',e);
 await p.evaluate(()=>drPausaYa());await w(700);ok('en pausa el sonido descansa',await p.evaluate(()=>__T.acs.every(a=>a.state!=='running')));
 await p.evaluate(()=>{document.querySelector('#pz [data-a=sn]').click();document.querySelector('#pz [data-a=go]').click()});await w(3200);ok('con el sonido apagado no suena',await p.evaluate(()=>__T.acs.every(a=>a.state!=='running')));
 await p.evaluate(()=>{drPausaYa();document.querySelector('#pz [data-a=sn]').click();document.querySelector('#pz [data-a=go]').click()});await w(3500);ok('al encenderlo vuelve',await nivel(p)>.003,await est(p));
 await p.evaluate(()=>drPausaYa());await p.evaluate(()=>document.querySelector('#pz [data-a=mn]').click());await espera(p,'inicio');e=await est(p);ok('al volver al inicio suena su tema',e.suena==='inicio',e);
 ok('sin errores',!p.errs.some(x=>/^(ERR|error)|música/.test(x)),p.errs.filter(x=>/^(ERR|error)|música/.test(x)).slice(0,4));await p.context().close();
 /* sin archivos: vuelve la melodía antigua */
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:.5});await c.route('**/musica/*',r=>r.abort());const r=await L.abrir(U,{b,c,init:MED});await listo(r.p);await r.p.mouse.click(3,3);await w(1500);const q=await nivel(r.p);ok('si falta el archivo suena la melodía antigua',q>.002,[q,await est(r.p)]);
 await b.close();s.close();console.log(bad?bad+' FALLAS':'TODO BIEN');process.exit(bad?1:0)})().catch(e=>{console.log('CAÍDA',e.stack);process.exit(1)});
