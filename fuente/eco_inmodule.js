/* ===== ECONOMÍA BALANCEADA (lee window.DR_CFG.economia) ===== */
(()=>{const E=()=>window.DR_CFG.economia;
 const dif=()=>{try{return localStorage.getItem("dr2Difficulty")||"easy"}catch(e){return"easy"}};
 const sync=()=>{const e=E();(e.dinoHuevos||[]).forEach((v,i)=>{if(i<DU.length)DU[i]=+v||0});(e.mundoPuntaje||[]).forEach((v,i)=>{if(i<WG.length)WG[i]=+v||0});(e.aspectosOro||[]).forEach((v,i)=>{if(SKN[i]&&i>0)SKN[i][4]=+v||0})};
 sync();window.drEcoSync=sync;
 window.drDifMul=k=>{const t=E()[k]||{};return +t[dif()]||1};
 /* monedas según dificultad (al terminar la carrera) */
 const _er=endRun;endRun=function(){if(!ended){coinsN=Math.round(coinsN*window.drDifMul("mulMonedas"));const p=SV.petSel;const g=p==="m5"?1:p==="m13"?2:p==="m15"?3:0;if(g){runGold+=g}}return _er()};
 /* revivir cada vez más caro en la misma carrera */
 let rv=0;window.drReviveNext=()=>{const a=E().revivir||[100];return a[Math.min(rv,a.length-1)]};
 window.drReviveUsed=()=>{rv++;try{window.drRexCatch&&window.drRexCatch.clear()}catch(e){}try{DR_REVIVE_COST=window.drReviveNext()}catch(e){}};
 /* usos nuevos: huevos sobrantes, huellas y garras (informe de balance) */
 const HU=3,GA=7;const usable=i=>{const f=(SV.fosFound||[])[i]|0,u=(SV.fosUsed=SV.fosUsed||{})[i]|0;return f-u};const spend=(i,n)=>{SV.fosUsed=SV.fosUsed||{};SV.fosUsed[i]=(SV.fosUsed[i]|0)+n};
 window.drStartPerks=()=>{try{
  /* Nido: cada 300 huevos sobrantes (los dinos ya desbloqueados) = 1 huevo dorado */
  const max=Math.max.apply(null,DU.filter(x=>x<99999));if((SV.eggs|0)>=max+300){const k=Math.floor(((SV.eggs|0)-max)/300);SV.eggs-=k*300;SV.gold=(SV.gold|0)+k;try{toast("🪺 El nido te dio "+k+" huevo"+(k>1?"s":"")+" dorado"+(k>1?"s":""))}catch(e){}}
  /* 5 huellas = 1 vida de reserva (máx. 1 por carrera) */
  if(usable(HU)>=5&&lives<5){spend(HU,5);lives++;try{toast("👣 5 huellas = 1 vida de reserva")}catch(e){}}
  /* 3 dientes = imán al empezar */
  if(usable(4)>=3){spend(4,3);mag=12;try{toast("🦷 3 dientes = imán al empezar")}catch(e){}}
  /* 3 garras = escudo al empezar */
  if(usable(GA)>=3&&!shield){spend(GA,3);shield=true;try{toast("🦖 3 garras = escudo al empezar")}catch(e){}}
 }catch(e){}};
 window.drReviveReset=()=>{rv=0;try{DR_REVIVE_COST=window.drReviveNext()}catch(e){}};
 /* Estegosaurio: escudo que se recarga cada 25 s */
 let shT=0;setInterval(()=>{if(state!=="play"||paused||SV.petSel!=="m6"){shT=0;return}if(shield){shT=0;return}if(++shT>=25){shT=0;shield=true;try{toast("🛡️ Tu Estegosaurio recargó el escudo",1.6)}catch(e){}}},1000);
 /* aspectos con huevos dorados */
 window.drSkinBuy=i=>{const pr=SKN[i]&&SKN[i][4];if(!(i>0)||SV.skO.includes(i))return false;if((SV.gold|0)<pr){toast("Te faltan huevos dorados");return false}SV.gold-=pr;SV.skO.push(i);save();return true};
 window.drSkinSet=i=>{if(!(i===0||SV.skO.includes(i)))return false;SV.sk=i;try{setSp(spI,true)}catch(e){}save();return true};
 window.drSkins=()=>SKN.map((k,i)=>({i,n:k[0],c:k[1]||0,c2:k[2]||0,pr:k[4]||0,own:i===0||SV.skO.includes(i),on:SV.sk===i}));
})();
/* ===== GANCHOS PARA EL EDITOR VISUAL ===== */
(()=>{window.drSetWorld=i=>{try{window.drGo(i)}catch(e){console.warn(e)}};
 window.drRefreshPet=()=>{try{refreshPet()}catch(e){}};
 window.drPetGLB=(id,b64)=>{let e=PETGLB[id];if(!e){if(!b64)return;e=PETGLB[id]=["cus_"+id,{h:.7}]}
  if(!e._orig)e._orig=window.DR_PETGLB[e[0]]||null;window.DR_PETGLB[e[0]]=b64||e._orig;if(!window.DR_PETGLB[e[0]])delete PETGLB[id];delete _pgC[e[0]];try{refreshPet()}catch(_){}};
 window.drPetList=()=>Object.keys(PETGLB);
 /* dinos con GLB propio */
 SP.forEach((s,i)=>{if(!s||typeof s.b!=="function")return;const b0=s.b;s.b=()=>{const k="cus"+i;const el=document.getElementById("drChi_"+k);if(el&&el.textContent.length>100){const h=+((window.DR_CFG.editor.dinos||{})[i]||{}).alto||2;CHI_H[k]=h;return glbDino(b0,k)}return b0()}});
 window.drDinoGLB=(i,b64)=>{const k="cus"+i;let el=document.getElementById("drChi_"+k);if(!b64){if(el)el.remove()}else{if(!el){el=document.createElement("script");el.type="application/octet-stream";el.id="drChi_"+k;document.head.appendChild(el)}el.textContent=b64}delete CHI_POOL[k];if(spI===i){try{setSp(i,true)}catch(e){}}};
 window.drDinoNames=()=>SP.map(s=>s&&s.n);
})();
/* ===== PIEDRAS ESPECIALES EN LA PISTA ===== */
(()=>{const cv=document.createElement("canvas");cv.width=cv.height=128;const g=cv.getContext("2d");
 const gr=g.createRadialGradient(64,64,6,64,64,62);gr.addColorStop(0,"#fff");gr.addColorStop(.25,"#b8f4ff");gr.addColorStop(.6,"#7a5cff88");gr.addColorStop(1,"#7a5cff00");g.fillStyle=gr;g.fillRect(0,0,128,128);
 g.fillStyle="#e9fbff";g.strokeStyle="#5a3bd6";g.lineWidth=4;g.beginPath();g.moveTo(64,22);g.lineTo(92,56);g.lineTo(64,106);g.lineTo(36,56);g.closePath();g.fill();g.stroke();
 g.beginPath();g.moveTo(36,56);g.lineTo(92,56);g.moveTo(64,22);g.lineTo(64,106);g.stroke();
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
 mkp("pieza",3,()=>{const s=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));s.scale.set(1.3,1.3,1.3);const gg=new T.Group;gg.add(s);return gg},0,0,1.4);
 const NOM={};const nm=id=>{const it=(window.drShopIT||[]).find(x=>x[0]===id);return it?it[2]:id};
 const _sr=spawnRow;spawnRow=function(z){_sr(z);try{const p=+((window.DR_CFG.economia||{}).piezaPista||0);if(p>0&&Math.random()<p){const o=put2("pieza",Math.floor(Math.random()*3),z+6,1.1);if(o){const own=SV.shopOwn||[];const free=[];for(let i=1;i<=10;i++)if(!own.includes("z"+i))free.push("z"+i);o.pid=free.length?free[Math.floor(Math.random()*free.length)]:null}}}catch(e){}};
 const _co=collect;collect=function(o){if(o&&o.k==="pieza"){o.on=false;o.m.visible=false;beep(1200,.25,"triangle");const id=o.pid;SV.shopOwn=SV.shopOwn||[];
   if(id&&!SV.shopOwn.includes(id)){SV.shopOwn.push(id);toast("💎 ¡Encontraste una pieza especial: "+nm(id)+"!",2.6)}else{runGold+=2;toast("💎 Pieza repetida: +2 huevos dorados",2)}save();return}return _co(o)};
})();
