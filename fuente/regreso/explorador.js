/* ===== TEMPORADA 1, EL EXPLORADOR (23-dic): objetos especiales, cofres fosilizados que se abren en 3D y la libreta de campo =====
   Los premios los reparte regreso.js; aquí está lo que el jugador guarda y mira. Modelos: explorador_kit.glb (blender/kit_explorador.py).
   Guardado (dentro de drSV): cof {p: cofres sin abrir [{t,k,d}], n: ganados por tipo} · obj {id: fecha} · lib páginas de la libreta [{t,x,f,s}]. */
(function(){
const S=()=>window.drSV||null,$=i=>document.getElementById(i),K=()=>window.drKit,ICO=k=>(window.DR_REG_ICO||{})[k]||"";
const save=()=>{try{window.drSave&&window.drSave()}catch(e){}},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},snd=(n,t,d)=>{try{window.drFx2.snd(n,t||"triangle",d||.09)}catch(e){}};
const mk=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e},esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const quieto=()=>matchMedia("(prefers-reduced-motion:reduce)").matches,prueba=()=>!!window.DR_MODO_PRUEBA;
/* id, nombre, para qué sirve de verdad, de dónde sale (n = nivel de la temporada 1; sin n = solo en cofres) */
const OBJ=[
 ["libreta","Libreta de campo","En la libreta se anota todo: el lugar, la fecha y un dibujo de cada hallazgo. Un fósil sin anotaciones pierde gran parte de su valor. ¡En esta puedes escribir!",1],
 ["lupa","Lupa","Muestra detalles que el ojo no alcanza a ver, como las líneas de crecimiento de un hueso o las marcas de un diente.",3],
 ["brocha","Brocha de excavación","Quita la arena sin rayar el fósil. Se usa al final, cuando el hueso ya asoma.",6],
 ["brujula","Brújula","Sirve para ubicarse en terreno y para medir hacia dónde están inclinadas las capas de roca.",8],
 ["sombrero","Sombrero de explorador","En el desierto se trabaja muchas horas bajo el sol. El ala ancha protege la cara y el cuello.",11],
 ["martillo","Martillo geológico","Un lado es plano para golpear y el otro es una punta para abrir la roca siguiendo sus capas.",12],
 ["cantimplora","Cantimplora","Lo primero que se guarda en la mochila. Muchos fósiles aparecen en lugares donde casi no hay agua.",14],
 ["pantalon","Pantalón de explorador","De tela gruesa y con muchos bolsillos, para arrodillarse sobre la roca y tener las herramientas a mano.",18],
 ["mochila","Mochila de expedición","Lleva herramientas, comida, abrigo y papel para envolver los fósiles en el viaje de vuelta.",19],
 ["pala","Pala","Retira la tierra suelta que cubre la capa donde están los fósiles. Cerca del hueso ya no se usa."],
 ["cincel","Cincel","Se golpea con el martillo para separar la roca del fósil, de a poquito y con mucha paciencia."],
 ["mapa","Mapa del terreno","Los mapas geológicos muestran la edad de las rocas. Así se sabe dónde vale la pena buscar dinosaurios."],
 ["cuerda","Cuerda","Sirve para bajar por una quebrada con seguridad y para marcar en cuadrados la zona de excavación."],
 ["botas","Botas de terreno","Firmes en el tobillo y con suela gruesa, para caminar durante horas entre piedras."],
 ["binoculares","Binoculares","Permiten revisar un cerro desde lejos y elegir por dónde subir."],
 ["farol","Farol","Ilumina el campamento. Con luz de costado también se notan mejor las huellas fósiles muy gastadas."]];
const info=id=>{const o=OBJ.find(x=>x[0]===id)||[id,"Objeto",""];return{id,n:o[1],tx:o[2],niv:o[3],ico:ICO("ex_"+id)}};
function st(){const s=S();if(!s)return null;if(!s.cof)s.cof={p:[],n:{1:0,2:0,3:0}};if(!s.obj)s.obj={};if(!Array.isArray(s.lib))s.lib=[];return s}
const mio=id=>{const s=st();return!!(s&&s.obj[id])},tengo=id=>prueba()||mio(id);
const soloCofre=()=>OBJ.filter(o=>!o[3]).map(o=>o[0]);
function gana(id){const s=st();if(s.obj[id])return false;s.obj[id]=Date.now();return true}
const total=()=>{const s=st();return s?(s.cof.n[1]|0)+(s.cof.n[2]|0)+(s.cof.n[3]|0):0},cierres=()=>{const s=st();return s?s.cof.p.length:0};

/* ---------- estilos ---------- */
const css=document.createElement("style");css.textContent=`
#drObj,#drLib,#drCof{position:fixed;inset:0;z-index:2147483643;display:none}#drObj.on,#drLib.on,#drCof.on{display:block}
#drObj .oP{width:100%;flex:1 1 0;min-height:0;display:flex;flex-direction:column}
#drObj .oL{flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;scrollbar-width:none;display:flex;flex-direction:column;gap:calc(var(--u)*3);padding:calc(var(--u)*1.5)}#drObj .oL::-webkit-scrollbar{display:none}
#drObj h4{margin:0;font:400 calc(var(--u)*6)/1.05 DRLilita,sans-serif;color:#7a3208;display:flex;justify-content:space-between;align-items:baseline;gap:calc(var(--u)*2)}#drObj h4 small{font:800 calc(var(--u)*3.7)/1.1 DRBaloo,sans-serif;color:#8a4a14;text-align:right}
#drObj .oC{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--u)*2)}
#drObj .oK{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:calc(var(--u)*1);padding:calc(var(--u)*1.6) calc(var(--u)*1);border-radius:calc(var(--u)*3);background:radial-gradient(circle at 50% 34%,#fff6d8,#e2c188);box-shadow:inset 0 0 0 calc(var(--u)*.6) #a8662c,0 calc(var(--u)*.8) calc(var(--u)*1.4) #0004;text-align:center;color:#4a2306}
#drObj .oK.hay{background:radial-gradient(circle at 50% 34%,#fffbe0,#ffc84a);box-shadow:inset 0 0 0 calc(var(--u)*.9) #e0561c,0 calc(var(--u)*.8) calc(var(--u)*1.8) #0005}#drObj .oK>img{width:96%;display:block;filter:drop-shadow(0 3px 3px #0005)}#drObj .oK.no>img{filter:grayscale(.7) brightness(.75)}
#drObj .oK b{font:800 calc(var(--u)*3.5)/1.08 DRBaloo,sans-serif;min-height:calc(var(--u)*7.6);display:grid;place-items:center}#drObj .oK span{font:700 calc(var(--u)*3.2)/1.15 DRBaloo,sans-serif}#drObj .oK .kB{--bh:calc(var(--u)*9.5);width:100%;font-size:calc(var(--u)*4);padding:0 calc(var(--u)*.6)}
#drObj .oG{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--u)*2)}
#drObj .oI{position:relative;border:0;margin:0;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.6);padding:calc(var(--u)*1.4) calc(var(--u)*.8) calc(var(--u)*1.6);border-radius:calc(var(--u)*3);background:radial-gradient(circle at 50% 38%,#7f9a5c,#3d5230);box-shadow:inset 0 0 0 calc(var(--u)*.7) #6b3512,0 calc(var(--u)*.7) calc(var(--u)*1.2) #0005;color:#fff;font:800 calc(var(--u)*3.5)/1.08 DRBaloo,sans-serif;text-shadow:0 1px 2px #000,0 0 3px #000;cursor:pointer;touch-action:manipulation}
#drObj .oI img{width:78%;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 3px 3px #0007)}#drObj .oI span{min-height:calc(var(--u)*7.6);display:grid;place-items:center}#drObj .oI:active{transform:scale(.97)}
#drObj .oI.lk{background:radial-gradient(circle at 50% 38%,#6a6456,#37332a)}#drObj .oI.lk img{filter:brightness(0) opacity(.45)}#drObj .oI i{position:absolute;right:calc(var(--u)*1.4);top:calc(var(--u)*1.4);font-style:normal;font-size:calc(var(--u)*4.6);line-height:1}
#drObj .oT{margin:0;text-align:center;font:700 calc(var(--u)*3.7)/1.25 DRBaloo,sans-serif;color:#5a2c08}
/* cofre u objeto en grande */
#drCof{background:radial-gradient(circle at 50% 38%,#4b8f34,#1c4415 60%,#0c2208);overflow:hidden}
#drCof .ry{position:absolute;left:50%;top:38%;width:240vmax;height:240vmax;margin:-120vmax;background:repeating-conic-gradient(#ffe27a30 0 9deg,#0000 9deg 20deg);animation:coRy 40s linear infinite;opacity:.18;transition:opacity .5s}#drCof.ab .ry{opacity:1}@keyframes coRy{to{transform:rotate(1turn)}}
#drCof canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#drCof .cT{position:absolute;left:0;right:0;top:max(env(safe-area-inset-top),calc(var(--u)*4));pointer-events:none;text-align:center;padding:calc(var(--u)*2) calc(var(--u)*8)}#drCof h2{margin:0;font:400 calc(var(--u)*10)/1.05 DRLilita,sans-serif;color:#ffe14a;-webkit-text-stroke:calc(var(--u)*1.7) #5a2a06;paint-order:stroke fill}#drCof .cT p{margin:calc(var(--u)*1) 0 0;font:800 calc(var(--u)*4.6)/1.2 DRBaloo,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000}
#drCof .cB{position:absolute;left:0;right:0;bottom:max(env(safe-area-inset-bottom),calc(var(--u)*5));display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*3);padding:0 calc(var(--u)*7);pointer-events:none}#drCof .cB>*{pointer-events:auto}
#drCof .cB .kB{--bh:calc(var(--u)*17);width:min(100%,calc(var(--u)*72));font-size:calc(var(--u)*7)}#drCof .cB .kB.s{--bh:calc(var(--u)*13);font-size:calc(var(--u)*5.6);width:min(80%,calc(var(--u)*56))}
#drCof ul{margin:0;padding:0;list-style:none;display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--u)*2)}#drCof li{display:flex;align-items:center;gap:calc(var(--u)*1.6);padding:calc(var(--u)*1.2) calc(var(--u)*4);border-radius:99px;background:#2a1608f0;box-shadow:0 0 0 2px #d9a441;color:#ffe9a8;font:800 calc(var(--u)*4.7)/1.2 DRBaloo,sans-serif;animation:coIn .45s backwards cubic-bezier(.2,1.5,.35,1)}#drCof li img{height:calc(var(--u)*9);margin:calc(var(--u)*-1) 0}@keyframes coIn{from{transform:scale(.3);opacity:0}}
#drCof .cD{margin:0;padding:calc(var(--u)*4) calc(var(--u)*5);border-radius:calc(var(--u)*4);background:#2a1608ee;box-shadow:0 0 0 2px #d9a441;color:#fff2cc;font:700 calc(var(--u)*4.6)/1.3 DRBaloo,sans-serif;text-align:center}
#drCof .cCar{position:absolute;left:0;right:0;top:38%;text-align:center;color:#ffe9a8;font:800 calc(var(--u)*5)/1 DRBaloo,sans-serif}
/* libreta de campo */
#drLib .lP{position:relative;width:100%;flex:1 1 0;min-height:0;display:flex;flex-direction:column;border-radius:calc(var(--u)*3.4);background:linear-gradient(90deg,#5c2c0c,#8a4a1c 5%,#a35a26 50%,#8a4a1c 95%,#5c2c0c);box-shadow:0 calc(var(--u)*2) calc(var(--u)*4) #0009,inset 0 0 0 calc(var(--u)*.5) #3a1a06;padding:calc(var(--u)*3) calc(var(--u)*3) calc(var(--u)*3) calc(var(--u)*7);box-sizing:border-box}
#drLib .lP:before{content:"";position:absolute;left:calc(var(--u)*2);top:4%;bottom:4%;width:calc(var(--u)*7);z-index:2;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,#f2e2b4 0 26%,#7e6a48 30% 40%,#0000 43%) 0 0/100% calc(var(--u)*10)}
#drLib .lH{flex:1 1 0;min-height:0;display:flex;flex-direction:column;background:var(--k-inner) center/cover,#f3e2b8;border-radius:calc(var(--u)*1.6);padding:calc(var(--u)*3) calc(var(--u)*4) calc(var(--u)*2.4) calc(var(--u)*8);box-shadow:calc(var(--u)*.8) calc(var(--u)*.8) 0 #d8c08a,calc(var(--u)*1.5) calc(var(--u)*1.5) 0 #bda06a;color:#3c1f08}
#drLib .lF{display:flex;justify-content:space-between;font:800 calc(var(--u)*3.7)/1.2 DRBaloo,sans-serif;color:#8a4a14}
#drLib input,#drLib textarea{width:100%;box-sizing:border-box;border:0;outline:0;background:none;color:#3c1f08;padding:0;margin:0;user-select:text;-webkit-user-select:text;touch-action:pan-y;border-radius:0}
#drLib input{font:400 calc(var(--u)*7)/1.3 DRLilita,sans-serif;color:#7a3208;border-bottom:calc(var(--u)*.6) solid #b9854a;padding:calc(var(--u)*1) 0}
#drLib textarea{flex:1 1 0;min-height:0;resize:none;font:700 calc(var(--u)*5)/calc(var(--u)*8) DRBaloo,sans-serif;background:repeating-linear-gradient(#0000 0 calc(var(--u)*7.6),#8a5a2a66 calc(var(--u)*7.6) calc(var(--u)*8)) local;margin-top:calc(var(--u)*1.4)}#drLib ::placeholder{color:#8a6a40;opacity:1}
#drLib .lS{flex:none;display:flex;gap:calc(var(--u)*2);min-height:calc(var(--u)*17);align-items:center;justify-content:flex-end}#drLib .lS img{height:calc(var(--u)*17);filter:drop-shadow(0 2px 2px #0005)}#drLib .lS img:nth-child(odd){transform:rotate(-7deg)}#drLib .lS img:nth-child(even){transform:rotate(6deg)}
#drLib .lE{flex:none;width:100%}#drLib .lE p{margin:0 0 calc(var(--u)*1);font:800 calc(var(--u)*4)/1.15 DRBaloo,sans-serif;color:#fffbe6;text-shadow:0 1px 3px #000,0 0 6px #000;text-align:center}#drLib .lE div{display:flex;gap:calc(var(--u)*1.6);overflow-x:auto;scrollbar-width:none;touch-action:pan-x;padding:calc(var(--u)*1)}
#drLib .lE button{flex:none;width:calc(var(--u)*15);height:calc(var(--u)*15);border:0;border-radius:calc(var(--u)*3);background:#fff2ccd9;box-shadow:inset 0 0 0 calc(var(--u)*.6) #a8662c;padding:calc(var(--u)*1)}#drLib .lE button.on{background:#c6ec84;box-shadow:inset 0 0 0 calc(var(--u)*.9) #4f8a1a}#drLib .lE img{width:100%;height:100%;object-fit:contain;display:block}
#drLib .lN{flex:none;width:100%;display:grid;grid-template-columns:1fr 1.7fr 1fr;gap:calc(var(--u)*2);align-items:center}#drLib .lN .kB{--bh:calc(var(--u)*12.5);width:100%;font-size:calc(var(--u)*5);padding:0 calc(var(--u)*1)}#drLib .lN .kB:disabled{opacity:.45}
#drLib .lZ{display:none}#drLib.esc .kHdr,#drLib.esc .kPlq,#drLib.esc .lE,#drLib.esc .lN,#drLib.esc .lS,#drLib.esc .lB{display:none!important}#drLib.esc .lP{flex:none;height:var(--alto)}#drLib.esc .lZ{display:block;position:absolute;right:calc(var(--u)*5);bottom:calc(var(--u)*4);z-index:3}#drLib.esc .lZ .kB{--bh:calc(var(--u)*12);width:calc(var(--u)*32);font-size:calc(var(--u)*5.4)}
@media(prefers-reduced-motion:reduce){#drCof .ry{animation:none}}
`;document.head.appendChild(css);
const capa=(id,rot)=>{const r=mk("div","uiSkin");r.id=id;r.style.position="fixed";r.setAttribute("role","dialog");r.setAttribute("aria-label",rot);for(const v of["pointerdown","pointerup","pointermove","touchstart","touchend","touchmove","keydown","keyup","wheel","click"])r.addEventListener(v,e=>e.stopPropagation());return r};
function marco(r,volver,tit,sub){const k=K(),bg=mk("div","uiBg"),fg=mk("div","uiFg");bg.appendChild(k.kBg());r.append(bg,fg);const c=k.kCol(fg);c.append(k.kHdr(volver),k.kPlq(tit,sub,19));document.body.appendChild(r);return c}

/* ---------- pantalla "Objetos especiales" ---------- */
const CN={1:"Cofre de Arenisca",2:"Cofre de Ammonites",3:"Cofre del Depredador"};
let oR=null,oL=null;
function pintaObj(){const s=st();if(!s||!oL)return;const k=K(),n=total(),p=cierres(),y=oL.scrollTop;oL.innerHTML="";
 oL.appendChild(mk("h4","","Mis cofres<small>Has ganado "+n+(p?" · "+p+" por abrir":"")+"</small>"));const C=mk("div","oC");
 for(const t of[1,2,3]){const q=s.cof.p.filter(x=>x.t===t).length,d=mk("div","oK"+(q?" hay":s.cof.n[t]?"":" no"),'<img alt="" src="'+ICO("cof"+t)+'"><b>'+CN[t]+"</b><span>"+(q?q+" por abrir":s.cof.n[t]?"Ganados: "+s.cof.n[t]:"Aún no ganas")+"</span>");
  if(q)d.appendChild(k.kB("o noBite","Abrir",()=>verCofre(t)));else if(prueba())d.appendChild(k.kB("p noBite","Probar",()=>verCofre(t,true)));C.appendChild(d)}
 oL.appendChild(C);if(!n)oL.appendChild(mk("p","oT","Los cofres se ganan en Misiones: con las misiones de hoy, los retos de la semana, la racha y la temporada."));
 const h=OBJ.filter(o=>tengo(o[0])).length;oL.appendChild(mk("h4","","Equipo de explorador<small>"+h+" de "+OBJ.length+"</small>"));const G=mk("div","oG");
 for(const o of OBJ){const a=info(o[0]),ok=tengo(o[0]),b=mk("button","oI"+(ok?"":" lk"),'<img alt="" src="'+a.ico+'"><span>'+a.n+"</span>"+(ok?"":"<i>🔒</i>"));b.type="button";
  b.onclick=()=>{vib(10);if(ok)verObjeto(a.id);else k.openCard(oR,{img:"",title:a.n,lines:["Todavía no lo tienes.",a.niv?"Se gana en el nivel "+a.niv+" de la temporada del Explorador.":"Sale en los cofres. Mientras más grande el cofre, más objetos trae."]})};G.appendChild(b)}
 oL.appendChild(G);oL.scrollTop=y}
window.drOpenObj=function(){if(!K()||!st())return false;if(!oR){oR=capa("drObj","Objetos especiales");const c=marco(oR,()=>oR.classList.remove("on"),"Objetos especiales","Lo que ganas como explorador"),p=mk("div","kPanel oP");oL=mk("div","oL");p.appendChild(oL);c.append(p,mk("div","uiPad"))}oR.classList.add("on");oL.scrollTop=0;pintaObj();return true};
window.drObjCnt=()=>{const p=cierres();return OBJ.filter(o=>tengo(o[0])).length+" de "+OBJ.length+(p?" · "+p+(p===1?" cofre":" cofres")+" por abrir":" conseguidos")};

/* ---------- visor 3D: el cofre o el objeto en grande, girando ---------- */
const BIS=.49,T=()=>window.THREE;/* BIS: eje de la bisagra, igual que en kit_explorador.py */
let KIT=null,espera=null,cR=null,R=null,scn,cam,mesa,tapa,cofG,luz,brillo,mon,M4,raf=0,tA=0,fase="",tF=0,rot=0,vel=0,drag=null,OB=[],alAbrir=null;
function kit(cb){if(KIT)return cb(KIT);if(espera)return espera.push(cb);espera=[cb];const e=$("drExpKit"),GL=window.GLTFLoaderLocal||window.DR_GLTFLoader,fin=k=>{KIT=k;const L=espera;espera=null;L.forEach(f=>f(k))};if(!e||!GL)return fin(null);
 const tx=e.textContent.trim(),b=(window.drB64?window.drB64(tx):Uint8Array.from(atob(tx),c=>c.charCodeAt(0))).buffer;new GL().parse(b,"",g=>{const k={};g.scene.traverse(o=>{if(o.isMesh)k[o.name]=o.geometry});fin(k)},er=>{console.warn("explorador",er);fin(null)})}
let mA,mB;const malla=n=>{const g=new(T().Group)();if(KIT[n])g.add(new(T().Mesh)(KIT[n],mA));if(KIT[n+"_g"])g.add(new(T().Mesh)(KIT[n+"_g"],mB));return g};
function gl(cv){const t=T();try{R=new t.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:"high-performance"})}catch(e){console.warn("explorador GL",e);return false}
 R.outputColorSpace=t.SRGBColorSpace;R.toneMapping=t.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.setClearColor(0,0);
 mA=new t.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0});mB=new t.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 scn=new t.Scene();cam=new t.PerspectiveCamera(30,1,.1,60);scn.add(new t.HemisphereLight(0xfff6e0,0x6a7a48,1.9));const s=new t.DirectionalLight(0xffe9c4,2.9);s.position.set(-3,5,5);scn.add(s);const r=new t.DirectionalLight(0xbfe0ff,1.1);r.position.set(4,2,-4);scn.add(r);
 luz=new t.PointLight(0xffb93a,0,6,1.4);luz.position.set(0,.35,.1);
 const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"#fff6c8ff");g.addColorStop(.3,"#ffd45a99");g.addColorStop(1,"#ffb02000");x.fillStyle=g;x.fillRect(0,0,128,128);const tx=new t.CanvasTexture(c);tx.colorSpace=t.SRGBColorSpace;
 brillo=new t.Sprite(new t.SpriteMaterial({map:tx,transparent:true,depthWrite:false,blending:t.AdditiveBlending,opacity:0}));brillo.position.set(0,.3,.1);brillo.scale.setScalar(3);
 const sh=new t.Mesh(new t.PlaneGeometry(4,3),new t.MeshBasicMaterial({map:(()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"#0009");g.addColorStop(1,"#0000");x.fillStyle=g;x.fillRect(0,0,128,128);return new t.CanvasTexture(c)})(),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=-.7;scn.add(sh);
 mesa=new t.Group();scn.add(mesa);M4=new t.Object3D();mon=null;return true}
function encuadre(){const w=cR.clientWidth,h=cR.clientHeight,d=Math.min(window.devicePixelRatio||1,2.5);if(!w||!h)return;if(R.getPixelRatio()!==d)R.setPixelRatio(d);const s=R.getSize(new(T().Vector2)());if(Math.abs(s.x-w)>1||Math.abs(s.y-h)>1)R.setSize(w,h,false);
 cam.aspect=w/h;const f=Math.tan(cam.fov*Math.PI/360),obj=fase==="obj",z=Math.max((obj?1.35:1.55)/(f*cam.aspect),(obj?2.4:2.9)/f);cam.position.set(0,obj?.9:z*.2,z);const v=f*z;cam.lookAt(0,-v*(obj?.12:.09)+(obj?0:.1),0);cam.updateProjectionMatrix()}
/* lluvia de monedas: una sola llamada de dibujo */
function monedas(n){const t=T();mon=new t.InstancedMesh(new t.CylinderGeometry(.1,.1,.03,18),new t.MeshStandardMaterial({color:0xffc62e,roughness:.35,metalness:.25,emissive:0x5a3000}),n);mon.frustumCulled=false;mon.d=Array.from({length:n},(_,i)=>{const a=Math.random()*6.28,v=.5+Math.random()*1.5;return{x:(Math.random()-.5)*.9,y:-.1,z:(Math.random()-.5)*.5,vx:Math.cos(a)*v,vy:3.2+Math.random()*2.6,vz:Math.sin(a)*v*.7,r:Math.random()*6,w:4+Math.random()*7,t0:i*.022}});cofG.parent.add(mon)}
const suave=t=>t<0?0:t>1?1:t*t*(3-2*t),rebote=t=>{if(t<=0)return 0;if(t>=1)return 1;const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
function cuadro(now){raf=0;if(!cR||!cR.classList.contains("on")||!R)return;raf=requestAnimationFrame(cuadro);const dt=Math.min((now-tA)/1000||0,.05);tA=now;paso(dt);encuadre();R.render(scn,cam)}
function paso(dt){tF+=dt;
 if(fase==="obj"||fase==="gira"){if(!drag){vel+=(.75-vel)*Math.min(1,dt*2);rot+=vel*dt}mesa.rotation.y=Math.PI+rot;mesa.position.y=Math.sin(tF*1.8)*.05;return}
 if(!cofG)return;
 if(fase==="abre"){const q=quieto()?.3:1.25,a=suave(tF/q);rot=rotA+(rotB-rotA)*a;mesa.rotation.y=Math.PI+rot;mesa.position.y=Math.sin(Math.min(1,tF/q)*Math.PI)*.35;const s=tF>q&&tF<q+.45?1:0;mesa.rotation.z=s?Math.sin(tF*70)*.035:0;tapa.rotation.x=s?Math.abs(Math.sin(tF*46))*.07:0;if(s&&!paso.v){paso.v=1;vib([18,30,18,30,18]);snd([196,220,247],"triangle",.07)}
  if(tF>q+.45){fase="abierto";tF=0;paso.v=0;monedas(34);vib([40,30,90]);snd([523,659,784,1047],"triangle",.11);cR.classList.add("ab");const L=alAbrir();OB=L.filter(x=>x.o).map((x,i,A)=>{const g=malla("ex_"+x.o);g.p={i,n:A.length};g.scale.setScalar(.001);mesa.parent.add(g);return g})}return}
 if(fase==="abierto"){tapa.rotation.x=rebote(tF/.55)*1.36;mesa.rotation.y=Math.PI+Math.sin(tF*.7)*.3*suave(tF/1.5);luz.intensity=2.6*suave(tF/.5)*(1+.08*Math.sin(tF*9));brillo.material.opacity=.5*suave(tF/.4);
  if(mon){for(let i=0;i<mon.d.length;i++){const m=mon.d[i],t=tF-m.t0;if(t<0||m.y<-6){M4.scale.setScalar(0)}else{m.vy-=9.8*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;m.r+=m.w*dt;M4.scale.setScalar(1);M4.position.set(m.x,m.y,m.z);M4.rotation.set(m.r,m.r*.7,0)}M4.updateMatrix();mon.setMatrixAt(i,M4.matrix)}mon.instanceMatrix.needsUpdate=true;if(tF>4){mon.removeFromParent();mon.geometry.dispose();mon.dispose();mon=null}}
  for(const g of OB){const{i,n}=g.p,k=rebote((tF-.45-i*.35)/.7),x=(i-(n-1)/2)*1.15;g.scale.setScalar(Math.max(.001,k*(n>1?.54:.66)));g.position.set(x*k,.1+k*1.36+Math.sin(tF*2+i)*.05,.75*k);g.rotation.y=Math.PI+Math.sin(tF*1.3+i)*.7}
  if(listo&&tF>(OB.length?.9+OB.length*.35:.8)){const f=listo;listo=null;f()}}}
let rotA=0,rotB=0,listo=null;
function visor(tit,sub,arma){const k=K();if(!k||!T())return false;if(cR)cierra3();cR=capa("drCof",tit);cR.append(mk("div","ry"),mk("canvas"),mk("div","cT","<h2>"+tit+"</h2>"+(sub?"<p>"+sub+"</p>":"")),mk("div","cCar","Cargando…"),mk("div","cB"));document.body.appendChild(cR);cR.classList.add("on");const yo=cR,cv=cR.querySelector("canvas"),pie=cR.querySelector(".cB");
 cv.onpointerdown=e=>{drag={x:e.clientX};try{cv.setPointerCapture(e.pointerId)}catch(_){}};cv.onpointermove=e=>{if(!drag)return;const d=e.clientX-drag.x;drag.x=e.clientX;rot+=d*.012;vel=Math.max(-9,Math.min(9,d*.7))};cv.onpointerup=cv.onpointercancel=()=>{drag=null};
 setTimeout(()=>kit(K3=>{if(cR!==yo)return;const c=cR.querySelector(".cCar");if(!K3||!gl(cv)){c.textContent="";arma(pie,false);return}c.remove();fase="";tF=0;rot=0;vel=0;OB=[];cofG=null;arma(pie,true);tA=performance.now();if(!raf)raf=requestAnimationFrame(cuadro)}),40);return true}
function cierra3(){if(!cR)return;if(raf){cancelAnimationFrame(raf);raf=0}if(R){try{R.dispose();R.forceContextLoss()}catch(e){}}R=scn=cam=mesa=tapa=cofG=mon=null;OB=[];listo=alAbrir=null;fase="";drag=null;cR.remove();cR=null;if(oR&&oR.classList.contains("on"))pintaObj()}
document.addEventListener("visibilitychange",()=>{if(!R)return;if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0}}else if(!raf){tA=performance.now();raf=requestAnimationFrame(cuadro)}});
/* abre el siguiente cofre de ese tipo; en modo prueba se puede mirar sin ganar nada */
function verCofre(t,demo){const s=st();if(!demo&&!s.cof.p.some(x=>x.t===t))return false;
 return visor(CN[t],demo?"Muestra del modo prueba: no entrega premios":"Arrástralo para girarlo",(pie,ok)=>{const k=K();
  if(ok){const t3=T();cofG=new t3.Group();cofG.add(malla("cof"+t));tapa=new t3.Group();tapa.position.z=BIS;const m=malla("cof"+t+"_t");m.position.z=-BIS;tapa.add(m);cofG.add(tapa,luz,brillo);mesa.add(cofG);fase="gira"}
  const premio=()=>{if(demo)return[{tx:"Monedas",i:"🪙"},{tx:"Huevos dorados",i:"🌟"}].concat((t===3?["mapa","botas"]:t===2?["binoculares"]:["farol"]).map(o=>({o,tx:info(o).n})));const i=s.cof.p.findIndex(x=>x.t===t),c=s.cof.p.splice(i,1)[0],L=window.drRegreso.abreCofre(c.t,c.k);save();return L};
  const muestra=L=>{cR.querySelector("h2").textContent=demo?"¡Así se abre!":"¡Mira lo que salió!";const u=mk("ul");L.forEach((x,i)=>{const l=mk("li","",(x.o?'<img alt="" src="'+ICO("ex_"+x.o)+'">':"<span>"+x.i+"</span>")+"<span>"+x.tx+"</span>");l.style.animationDelay=i*.12+"s";u.appendChild(l)});pie.innerHTML="";pie.appendChild(u);const q=demo?0:s.cof.p.filter(x=>x.t===t).length;if(q)pie.appendChild(k.kB("o","Abrir otro ("+q+")",()=>verCofre(t)));pie.appendChild(k.kB(q?"s":"g","Volver",cierra3));try{const l=window.drLogrosCheck&&window.drLogrosCheck();if(l&&l.length){save();window.drAviso(l)}}catch(_){}};
  const abre=()=>{pie.innerHTML="";cR.querySelector("h2").textContent="";const sb=cR.querySelector(".cT p");if(sb)sb.remove();const L=premio();if(!ok)return muestra(L);alAbrir=()=>L;listo=()=>muestra(L);const v=Math.PI*2;rot=((rot%v)+v)%v;rotA=rot;rotB=quieto()?(rot>Math.PI?v:0):v*2;fase="abre";tF=0};
  pie.append(k.kB("o","Abrir cofre",abre),k.kB("s","Volver",cierra3))})}
function verObjeto(id){const a=info(id);return visor(a.n,"",(pie,ok)=>{const k=K();if(ok){const g=malla("ex_"+id);g.scale.setScalar(1.02);mesa.add(g);fase="obj"}else cR.appendChild(Object.assign(mk("img"),{alt:"",src:a.ico,style:"position:absolute;left:15%;top:22%;width:70%"}));pie.appendChild(mk("p","cD",a.tx));if(id==="libreta")pie.appendChild(k.kB("o","✍️ Escribir",()=>{cierra3();libreta()}));pie.appendChild(k.kB(id==="libreta"?"s":"g","Volver",cierra3))})}

/* ---------- libreta de campo: páginas que escribe el jugador; se guardan solas en el teléfono ---------- */
const MAXP=60,MAXT=1500;let lR=null,pg=0,E={},gT=0;
const fecha=f=>new Date(f).toLocaleDateString("es-CL",{day:"numeric",month:"long",year:"numeric"});
const nueva=()=>({t:"",x:"",f:Date.now(),s:[]});
/* sellos: los fósiles que ya encontró y su equipo */
const sellos=()=>{const L=[];const F=window.DR_FOSILES_IMG||{};for(const i in F)if(window.drFosHas&&window.drFosHas(+i))L.push(["f"+i,F[i]]);OBJ.forEach(o=>{if(tengo(o[0]))L.push(["o"+o[0],ICO("ex_"+o[0])])});return L};
function guardaP(ya){const s=st(),p=s.lib[pg];if(!p)return;p.t=E.t.value.slice(0,40);p.x=E.x.value.slice(0,MAXT);clearTimeout(gT);if(ya)save();else gT=setTimeout(save,700)}
function pintaL(){const s=st();if(!s.lib.length)s.lib.push(nueva());pg=Math.max(0,Math.min(pg,s.lib.length-1));const p=s.lib[pg];E.f.innerHTML="<span>"+fecha(p.f)+"</span><span>Página "+(pg+1)+" de "+s.lib.length+"</span>";E.t.value=p.t;E.x.value=p.x;E.x.scrollTop=0;pintaS();
 const k=K(),b=(c,t,f,off)=>{const x=k.kB(c,t,f);x.disabled=!!off;return x},ult=pg===s.lib.length-1;E.n.innerHTML="";E.n.append(b("s","◀",()=>{guardaP(1);pg--;pintaL()},pg===0),p.t||p.x||p.s.length||!ult?b("g","Nueva página",()=>{guardaP(1);if(s.lib.length>=MAXP)return;const u=s.lib[s.lib.length-1];if(u.t||u.x||u.s.length)s.lib.push(nueva());pg=s.lib.length-1;pintaL();save()},s.lib.length>=MAXP):b("g","Escribir",()=>E.x.focus()),b("s","▶",()=>{guardaP(1);pg++;pintaL()},ult));
 E.b.style.display=s.lib.length>1||p.t||p.x?"":"none"}
function pintaS(){const p=st().lib[pg],L=sellos(),M=Object.fromEntries(L);E.s.innerHTML="";for(const q of p.s)if(M[q])E.s.appendChild(Object.assign(mk("img"),{alt:"",src:M[q]}));E.s.style.display=p.s.some(q=>M[q])?"":"none";
 const y=E.e.scrollLeft;E.e.innerHTML="";for(const[q,u]of L){const b=mk("button",p.s.includes(q)?"on":"",'<img alt="Dibujo" src="'+u+'">');b.type="button";b.onclick=()=>{vib(8);const i=p.s.indexOf(q);if(i>=0)p.s.splice(i,1);else{if(p.s.length>=3)p.s.shift();p.s.push(q)}guardaP(1);pintaS()};E.e.appendChild(b)}E.e.scrollLeft=y}
function libreta(){if(!K()||!st())return false;if(!lR){lR=capa("drLib","Libreta de campo");const cerrar=()=>{guardaP(1);const s=st();s.lib=s.lib.filter((p,i)=>p.t||p.x||p.s.length);save();lR.classList.remove("on")},c=marco(lR,cerrar,"Mi libreta","Escribe tus descubrimientos"),k=K();
  const P=mk("div","lP"),H=mk("div","lH");E.f=mk("div","lF");E.t=mk("input");E.t.maxLength=40;E.t.placeholder="Ponle un título";E.t.setAttribute("aria-label","Título de la página");E.x=mk("textarea");E.x.maxLength=MAXT;E.x.placeholder="¿Qué encontraste hoy? ¿Dónde? ¿Cómo era?";E.x.setAttribute("aria-label","Texto de la página");E.s=mk("div","lS");H.append(E.f,E.t,E.x,E.s);const z=mk("div","lZ");z.appendChild(k.kB("g noBite","✓ Listo",()=>{}));P.append(H,z);
  const W=mk("div","lE","<p>Pega dibujos de tus hallazgos (hasta 3)</p>");E.e=mk("div");W.appendChild(E.e);E.n=mk("div","lN");E.b=k.kB("s","🗑 Borrar esta página",()=>k.openCard(lR,{title:"¿Borrar esta página?",lines:["Lo que escribiste en ella no se puede recuperar."],btns:[{c:"o",t:"Borrar",f:()=>{const s=st();s.lib.splice(pg,1);save();pintaL()}}]}));E.b.style.cssText="--bh:calc(var(--u)*9.5);font-size:calc(var(--u)*4.2);width:62%;flex:none";E.b.classList.add("lB");c.append(P,W,E.n,E.b,mk("div","uiPad"));
  /* al escribir, la hoja sube y ocupa la mitad de arriba: el teclado nunca tapa el texto */
  let H0=0,tB=0;for(const i of[E.t,E.x]){i.addEventListener("input",()=>guardaP());i.addEventListener("focus",()=>{clearTimeout(tB);if(!lR.classList.contains("esc"))H0=innerHeight;lR.style.setProperty("--alto",Math.round(H0*.47)+"px");lR.classList.add("esc")});i.addEventListener("blur",()=>{tB=setTimeout(()=>{lR.classList.remove("esc");guardaP(1);pintaL()},120)})}
  z.addEventListener("pointerdown",e=>{e.preventDefault();E.t.blur();E.x.blur()});E.t.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();E.x.focus()}});addEventListener("pagehide",()=>{if(lR.classList.contains("on"))guardaP(1)});document.addEventListener("visibilitychange",()=>{if(document.hidden&&lR.classList.contains("on"))guardaP(1)})}
 pg=1e9;lR.classList.add("on");pintaL();return true}
window.drOpenLib=()=>{if(tengo("libreta"))return libreta();window.drOpenObj();return false};
window.drExp={OBJ,info,mio,tengo,gana,soloCofre,st,total,cierres,CN,verCofre,verObjeto,cierra3,/* pruebas */paso:d=>{paso(d);encuadre();R.render(scn,cam)},para:()=>{cancelAnimationFrame(raf);raf=1},fase:()=>fase};
})();
