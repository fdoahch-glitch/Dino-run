/* Botón "Carrera rápida" del inicio: piedra naranja sin texto (ui_ref/solo_b.webp) + ícono + texto de dos líneas.
   Uso: node fuente/blender_ui/boton_carrera.js salida.png   (luego pasar a ui_ref/solo.webp, 236×164) */
const fs=require("fs"),path=require("path"),{chromium}=require("playwright"),F=path.join(__dirname,"..");
const b64=f=>fs.readFileSync(path.join(F,f)).toString("base64");
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:236,height:164}});
await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${b64("ui_kit/f_baloo8.woff2")})}
body{margin:0;background:url(data:image/webp;base64,${b64("ui_ref/solo_b.webp")});width:236px;height:164px;text-align:center}
div{font:800 32px/28px B;color:#fff;position:absolute;left:0;right:0;top:75px;text-shadow:0 2px 0 #9a4a00,0 0 4px #7a3600,0 3px 4px #5a2600aa}
svg{position:absolute;left:92px;top:24px;filter:drop-shadow(0 2px 1px #8a4200)}</style>
<svg width="56" height="48" viewBox="0 0 56 48"><g fill="#fffaf0" stroke="#c9741a" stroke-width="1.5" stroke-linejoin="round"><path d="M4 5l24 19L4 43z"/><path d="M28 5l24 19-24 19z"/></g></svg><div>Carrera<br>rápida</div>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);await p.screenshot({path:process.argv[2],omitBackground:true});await b.close()})();
