/* Prueba jugando (Playwright + Chromium por software). Abre el juego armado, entra al mundo pedido, elige Fácil,
   corre y saca capturas. Uso:
     LS='{"drM2":"0","drM3":"1"}' WORLD=1 N=4 DT=2500 OUT=/tmp/atacama node jugar.js
   LS = localStorage antes de cargar (drM3=1 → Atacama 2.0), WORLD = índice del mundo (1 = Mundo 2),
   N capturas cada DT ms, OUT prefijo de archivos, FINAL = expresión JS a evaluar al final (p. ej. JSON.stringify(drM3.count())).
   Ojo: usa channel 'chromium' (headless nuevo); el headless viejo devuelve capturas congeladas en la pantalla de carga.
   En este modo los FPS son de software (5-10), no sirven para medir rendimiento: mirar "calls" y "tri". */
const {chromium}=require('playwright');
(async()=>{const W=+(process.env.WORLD||1),OUT=process.env.OUT||'/tmp/t/w';
const b=await chromium.launch({channel:'chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:412,height:915},deviceScaleFactor:+(process.env.DSF||1)});
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
p.on('console',m=>{const t=m.text();if(/M3|M2|error/i.test(t))console.log('C',t.slice(0,200))});
await p.addInitScript(e=>{try{for(const k in e)localStorage.setItem(k,e[k])}catch(_){}},JSON.parse(process.env.LS||'{"drM2":"0","drM3":"0"}'));
await p.goto('file://'+(process.env.HTML||'/tmp/dr/out.html'));
await p.waitForFunction(()=>window.drGet&&window.drGet()&&document.body.classList.contains('drHomeOn'),null,{timeout:180000});
await p.waitForTimeout(3000);
await p.evaluate(w=>{window.drSV.story=6;document.querySelector('#drLevelCards [data-world="'+w+'"]').click()},W).catch(e=>console.log(e.message));
if(process.env.PRE)await p.evaluate(process.env.PRE);
await p.waitForTimeout(2500);
await p.evaluate(()=>{const H=document.getElementById('aDiff');const b=H&&H.querySelector('.aH[data-h="0"],.aH[data-h="facil"],.aH');console.log('M3 diff',b&&b.dataset.h);if(b)b.click()});
for(let k=0;k<60;k++){const st=await p.evaluate(()=>window.drGet().state);if(st==='play')break;await p.waitForTimeout(2000)}
console.log('state',await p.evaluate(()=>window.drGet().state+' W'+window.drGet().WIN));
if(process.env.STUDIO)await p.evaluate(process.env.STUDIO);
for(let i=0;i<(+process.env.N||3);i++){await p.waitForTimeout(+process.env.DT||2500);await p.screenshot({path:OUT+i+'.png'});
 console.log('shot',i,await p.evaluate(()=>{const g=window.drGet(),r=window.drR;return JSON.stringify({st:g.state,W:g.WIN,calls:r&&r.info.render.calls,tri:r&&r.info.render.triangles,m3:window.drM3&&window.drM3.on,m2:window.drM2&&window.drM2.on})}))}
if(process.env.FINAL)console.log('FINAL',JSON.stringify(await p.evaluate(process.env.FINAL),null,0));
await b.close()})();
