/* ===== RAZONES PARA VOLVER, dentro de la carrera (23-dic): objeto del evento en la pista, estela de temporada y metros sin perder corazones =====
   Solo en carreras de un jugador. El objeto y la estela no dan ventaja: no curan, no protegen y no tapan la pista. */
(()=>{const F=window.drFx2,solo=()=>window.drCarreraSolo(),EV=window.drEventoPista=()=>window.drEvento&&window.drEvento();
 /* --- objeto del evento: modelo de Blender (regreso/blender) con un halo suave --- */
 const lz=(n,f)=>{const c=document.createElement("canvas");c.width=c.height=n;f(c.getContext("2d"),n);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
 const haloM=new T.SpriteMaterial({map:lz(128,g=>{const r=g.createRadialGradient(64,64,6,64,64,62);r.addColorStop(0,"#fffa");r.addColorStop(.5,"#ffe9a077");r.addColorStop(1,"#ffe9a000");g.fillStyle=r;g.fillRect(0,0,128,128)}),transparent:true,depthWrite:false});
 const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444,emissive:0x241c14}),matB=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const giros=[];mkp("evt",4,()=>{const g=new T.Group,s=new T.Sprite(haloM),h=new T.Group;s.scale.setScalar(2.5);s.position.y=.25;h.position.y=.3;h.scale.setScalar(.95);g.add(s,h);giros.push(h);return g},0,0,1.4);
 let KIT=null,puesto="",pido=0;/* el kit se lee solo si hay un evento activo */const trae=()=>{if(pido)return;pido=1;const el=document.getElementById("drRegKit"),GL=window.GLTFLoaderLocal;if(!el||!GL)return;const b=(window.drB64?window.drB64(el.textContent.trim()):Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0))).buffer;
  new GL().parse(b,"",gl=>{KIT={};gl.scene.traverse(o=>{if(o.isMesh)KIT[o.name]=o})},e=>console.warn("kit regreso",e))};
 const viste=()=>{const e=EV(),k=e?e.k:"";if(k)trae();if(!KIT||k===puesto)return;puesto=k;for(const h of giros){h.clear();for(const s of["","_g"]){const o=KIT["ev_"+k+s];if(!o)continue;const m=o.clone();m.material=s?matB:mat;m.position.set(0,0,0);h.add(m)}}};
 /* en una fila libre del carril elegido: nunca queda metido dentro de un obstáculo */
 const libre=(l,z)=>{for(const o of all)if(o.on&&o.y1!==0&&Math.abs(o.z-z)<4&&Math.abs((o.baseX==null?o.x:o.baseX)-LANES[l])<1)return false;return true};
 const _sr=spawnRow;spawnRow=function(z){_sr(z);if(!puesto||!solo()||dist<60||(window.drBossOn&&window.drBossOn()))return;const c=(window.DR_CFG.economia.regreso||{}).eventoFila;if(window.drAzar("evt1")>=(c==null?.16:+c))return;
  const i=Math.floor(window.drAzar("evt2")*3);for(let j=0;j<3;j++){const l=(i+j)%3;if(libre(l,z+8)){put2("evt",l,z+8,.9);return}}};
 let junto=0;const _co=collect;collect=function(o){if(!o||o.k!=="evt")return _co(o);o.on=false;o.m.visible=false;if(!solo())return;const e=EV();junto++;bonus+=10;try{F.estalla(o.x,1.2,.3,"#ffd86a",14,4);F.snd([880,1175,1568],"triangle",.09);F.vib(18);if(e)F.pop(e.o[0].toUpperCase()+e.o.slice(1)+" · "+(window.drEventoTengo()+junto),"#ffe27a")}catch(_){}};
 const entrega=()=>{if(!junto)return;const n=junto;junto=0;try{window.drEventoSuma(n)}catch(e){console.warn(e)}};
 const _die=die;die=function(){entrega();return _die.apply(this,arguments)};const _er=endRun;endRun=function(){entrega();return _er.apply(this,arguments)};
 /* --- metros hasta el primer corazón perdido (misión "sin perder corazones") --- */
 let limpio=-1;window.drSinGolpe=()=>Math.floor(limpio>=0?limpio:dist);const _hu=hurt;hurt=function(){const L=lives,r=_hu.apply(this,arguments);if(lives<L&&limpio<0)limpio=dist;return r};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();limpio=-1;junto=0;viste()};
 /* --- estela de temporada: hasta 70 hojas, copos, pétalos o granos en una sola llamada de dibujo --- */
 const DIB={pisadas:g=>{g.fillStyle="#ffc24a";g.shadowColor="#5a2c06";g.shadowBlur=5;g.translate(32,34);g.beginPath();g.ellipse(0,9,9,11,0,0,7);g.fill();for(const a of[-.62,0,.62]){g.save();g.rotate(a);g.beginPath();g.moveTo(-5.5,2);g.quadraticCurveTo(-6,-16,0,-30);g.quadraticCurveTo(6,-16,5.5,2);g.fill();g.restore()}},
  arena:g=>{const r=g.createRadialGradient(32,32,2,32,32,26);r.addColorStop(0,"#fff6c0");r.addColorStop(.4,"#ffc83a");r.addColorStop(1,"#ffb02000");g.fillStyle=r;g.fillRect(0,0,64,64)},
  hojas:g=>{g.translate(32,32);g.rotate(.7);g.fillStyle="#d8481c";g.beginPath();g.moveTo(0,-26);g.bezierCurveTo(20,-12,18,12,0,24);g.bezierCurveTo(-18,12,-20,-12,0,-26);g.fill();g.strokeStyle="#ffb45a";g.lineWidth=3;g.beginPath();g.moveTo(0,-20);g.lineTo(0,30);g.moveTo(0,-4);g.lineTo(9,-11);g.moveTo(0,8);g.lineTo(-9,0);g.stroke()},
  nieve:g=>{g.translate(32,32);g.strokeStyle="#ffffff";g.shadowColor="#6ac8ff";g.shadowBlur=6;g.lineWidth=4.5;g.lineCap="round";for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-25);g.moveTo(-7,-20);g.lineTo(0,-13);g.lineTo(7,-20);g.stroke()}},
  petalos:g=>{g.translate(32,32);g.rotate(-.5);const r=g.createLinearGradient(0,-26,0,26);r.addColorStop(0,"#fff0f6");r.addColorStop(1,"#ff6fa8");g.fillStyle=r;g.beginPath();g.moveTo(0,26);g.bezierCurveTo(-26,6,-18,-26,0,-18);g.bezierCurveTo(18,-26,26,6,0,26);g.fill()}};
 const N=70,pp=new Float32Array(N*3).fill(-99),v=new Float32Array(N*3),t=new Float32Array(N);let pi=0,vivas=0,eT=0,cual="";const geo=new T.BufferGeometry;geo.setAttribute("position",new T.BufferAttribute(pp,3));
 const mE=new T.PointsMaterial({size:.34,transparent:true,depthWrite:false,alphaTest:.02}),pts=new T.Points(geo,mE),TX={};pts.frustumCulled=false;pts.visible=false;sc.add(pts);
 const estela=dt=>{const k=DIB[SV.estela]?SV.estela:"";if(k!==cual){cual=k;if(k){mE.map=TX[k]||(TX[k]=lz(64,DIB[k]));mE.needsUpdate=true}}
  if(k&&py<3){eT+=dt*26;while(eT>=1){eT--;const i=pi;pi=(pi+1)%N;pp[i*3]=px+(Math.random()-.5)*.9;pp[i*3+1]=py+.12+Math.random()*.5;pp[i*3+2]=-.35;v[i*3]=(Math.random()-.5)*1.4;v[i*3+1]=.5+Math.random()*1.1;v[i*3+2]=-speed*.28;t[i]=.9+Math.random()*.5;vivas=1}}
  if(!vivas)return;let n=0;for(let i=0;i<N;i++){if(t[i]<=0)continue;t[i]-=dt;if(t[i]<=0){pp[i*3+1]=-99;continue}n++;v[i*3+1]-=1.6*dt;pp[i*3]+=(v[i*3]+Math.sin(clock*5+i)*.5)*dt;pp[i*3+1]=Math.max(.06,pp[i*3+1]+v[i*3+1]*dt);pp[i*3+2]+=v[i*3+2]*dt}
  vivas=n;pts.visible=n>0;geo.attributes.position.needsUpdate=true};
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){_ft&&_ft(dt);if(state!=="play"||paused)return;try{for(const h of giros){const p=h.parent;if(p.visible){h.rotation.y=-p.rotation.y+Math.sin(clock*2.4)*.6;h.position.y=.3+Math.sin(clock*3.2)*.08}}if(solo())estela(dt);else pts.visible=false}catch(e){if(!window._drRegErr){window._drRegErr=1;console.warn("regreso",e)}}};
 setInterval(()=>{if(state!=="play"&&pts.visible){pts.visible=false;t.fill(0);pp.fill(-99);vivas=0}viste()},700);
 if(window.drPrueba)Object.assign(window.drPrueba,{evt:z=>put2("evt",1,z||30,.9),junta:n=>{for(let i=0;i<n;i++){const o=put2("evt",1,1,.9);if(o)collect(o)}},junto:()=>junto,limpio:()=>window.drSinGolpe(),evtPista:()=>pools.evt.filter(o=>o.on).length});
})();
