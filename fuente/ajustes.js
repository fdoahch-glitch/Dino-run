/* ---------- PREMIOS POR COMPLETAR COLECCIONES ---------- */
setInterval(()=>{const SV=window.drSV;if(!SV||!window.DR_CFG)return;const P=window.DR_CFG.economia.premios||{};SV.premios=SV.premios||{};let msg=[];
 const dar=(k,t)=>{if(SV.premios[k])return;const p=P[k]||{};SV.premios[k]=1;SV.coins=(SV.coins|0)+(+p.monedas||0);SV.gold=(SV.gold|0)+(+p.oro||0);msg.push("🏆 "+t+": +"+(p.monedas||0)+" 🪙 y +"+(p.oro||0)+" 🌟")};
 try{if(window.drFosHas){let ok=true;for(let i=0;i<10;i++)if(!window.drFosHas(i)){ok=false;break}if(ok)dar("bitacora","¡Bitácora completa!")}}catch(e){}
 try{const own=SV.shopOwn||[];let ok=true;for(let i=1;i<=10;i++)if(!own.includes("z"+i)){ok=false;break}if(ok)dar("piezas","¡Colección de piezas completa!")}catch(e){}
 try{if(window.drFichaCount&&window.drFichaCount()>=15)dar("fichas","¡Todas las fichas desbloqueadas!")}catch(e){}
 if(msg.length){try{window.drSave&&window.drSave()}catch(e){}const t=document.getElementById("aToast");if(t){t.textContent=msg.join(" · ");t.classList.add("on");setTimeout(()=>t.classList.remove("on"),4500)}}},2000);
