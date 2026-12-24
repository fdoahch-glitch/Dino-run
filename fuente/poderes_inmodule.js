/* ===== PODERES, FRUTA, ×2 Y PELIGROS POR MUNDO (22-dic, informe aprobado) — dentro del módulo del juego =====
   Solo en carreras de un jugador (window.drCarreraSolo): en red, en el mismo teléfono y con 2 jugadores la pista queda como estaba.
   - Medallones con ícono para todos los poderes de la pista.
   - Poder propio de cada mundo: se gana al vencer a su jefe (se usa ahí mismo) y después aparece en las pistas.
   - Peligro propio de cada mundo: siempre queda al menos un carril libre.
   - Fruta: cada N frutas recupera 1 corazón; N, el máximo por carrera y lo que se cae con cada golpe dependen de la dificultad (cfg.js, niveles). ×2: duplica monedas, huevos, distancia y puntos. */
(()=>{const E=()=>window.DR_CFG.economia,PC=()=>E().poderes||{},PRUEBA=!!window.DR_MODO_PRUEBA;
 const solo=()=>window.drCarreraSolo(),POS=()=>window.drPos|0,R=()=>Math.random();
 const NV=()=>window.drNivel();
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 const snd=(a,ty,d)=>a.forEach((f,i)=>setTimeout(()=>beep(f,d||.16,ty||"triangle"),i*75));
 const pop=(t,c)=>{try{window.drPop&&window.drPop(t,c)}catch(e){}};
 const tex=(n,f)=>{const c=document.createElement("canvas");c.width=c.height=n;f(c.getContext("2d"),n);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 const lienzo=(n,f)=>{const c=document.createElement("canvas");c.width=c.height=n;f(c.getContext("2d"),n);return c};
 /* une geometrías en una sola (una llamada de dibujo) */
 const une=L=>{const P=[],N=[],U=[];for(const g0 of L){const g=g0.index?g0.toNonIndexed():g0;if(!g.attributes.normal)g.computeVertexNormals();P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);const u=g.attributes.uv;if(u)U.push(...u.array);else for(let i=0;i<g.attributes.position.count;i++)U.push(0,0)}
  const o=new T.BufferGeometry;o.setAttribute("position",new T.Float32BufferAttribute(P,3));o.setAttribute("normal",new T.Float32BufferAttribute(N,3));o.setAttribute("uv",new T.Float32BufferAttribute(U,2));return o};

 /* ---------- íconos dibujados (los mismos en la pista y en el marcador) ---------- */
 const DIB={
  magnet(g){g.lineWidth=26;g.strokeStyle="#e8352b";g.beginPath();g.moveTo(-34,30);g.lineTo(-34,-8);g.arc(0,-8,34,Math.PI,0);g.lineTo(34,30);g.stroke();g.strokeStyle="#fff";g.lineCap="butt";g.beginPath();g.moveTo(-34,22);g.lineTo(-34,44);g.moveTo(34,22);g.lineTo(34,44);g.stroke()},
  shield(g){g.beginPath();g.moveTo(0,-52);g.quadraticCurveTo(26,-36,46,-38);g.quadraticCurveTo(50,28,0,54);g.quadraticCurveTo(-50,28,-46,-38);g.quadraticCurveTo(-26,-36,0,-52);g.closePath();const l=g.createLinearGradient(-40,0,40,0);l.addColorStop(0,"#e8f8ff");l.addColorStop(.5,"#8fd6ff");l.addColorStop(.51,"#4aa8ee");l.addColorStop(1,"#2b7cc9");g.fillStyle=l;g.fill();g.lineWidth=7;g.strokeStyle="#fff";g.stroke()},
  x2(g){g.font="900 78px 'Arial Rounded MT Bold','Trebuchet MS',sans-serif";g.textAlign="center";g.textBaseline="middle";g.lineWidth=14;g.lineJoin="round";g.strokeStyle="#6b2f00";g.strokeText("×2",0,4);g.fillStyle="#fff3a8";g.fillText("×2",0,4)},
  dj(g){g.fillStyle="#fff";g.strokeStyle="#1c5a18";g.lineWidth=7;g.lineJoin="round";for(const y of[-30,14]){g.beginPath();g.moveTo(0,y-22);g.lineTo(42,y+18);g.lineTo(20,y+18);g.lineTo(0,y-2);g.lineTo(-20,y+18);g.lineTo(-42,y+18);g.closePath();g.fill();g.stroke()}},
  palas(g){g.fillStyle="#ffd9a0";g.strokeStyle="#5a1c04";g.lineWidth=6;g.lineJoin="round";for(const s of[-1,1]){g.beginPath();g.moveTo(0,-10);g.quadraticCurveTo(s*28,-46,s*60,-30);g.quadraticCurveTo(s*48,-14,s*50,8);g.quadraticCurveTo(s*34,-2,s*28,22);g.quadraticCurveTo(s*14,6,0,30);g.closePath();g.fill();g.stroke()}},
  pfuego(g){const f=(k,c)=>{g.beginPath();g.moveTo(0,-56*k);g.bezierCurveTo(10*k,-26*k,42*k,-14*k,38*k,20*k);g.bezierCurveTo(36*k,52*k,-36*k,52*k,-38*k,20*k);g.bezierCurveTo(-38*k,0,-20*k,-6*k,-18*k,-24*k);g.bezierCurveTo(-8*k,-20*k,-4*k,-36*k,0,-56*k);g.fillStyle=c;g.fill()};f(1,"#fff0a0");g.translate(0,8);f(.8,"#ff9a1f");g.translate(0,8);f(.5,"#fff3a8")},
  ptorm(g){for(const[x,y,k]of[[-26,18,.8],[26,20,.8],[0,-16,1]]){g.beginPath();g.ellipse(x,y,20*k,28*k,0,0,7);g.fillStyle="#fffbe6";g.fill();g.lineWidth=6;g.strokeStyle="#7a5a1c";g.stroke();g.fillStyle="#9ccf5a";g.beginPath();g.arc(x-5*k,y+4*k,4.5*k,0,7);g.arc(x+7*k,y-8*k,4*k,0,7);g.fill()}},
  plento(g){g.fillStyle="#eafcff";g.strokeStyle="#0d4a63";g.lineWidth=7;g.lineJoin="round";g.beginPath();g.moveTo(-32,-46);g.lineTo(32,-46);g.quadraticCurveTo(30,-16,6,0);g.quadraticCurveTo(30,16,32,46);g.lineTo(-32,46);g.quadraticCurveTo(-30,16,-6,0);g.quadraticCurveTo(-30,-16,-32,-46);g.closePath();g.fill();g.stroke();g.fillStyle="#2fb4e0";g.beginPath();g.moveTo(-18,-24);g.lineTo(18,-24);g.lineTo(0,-2);g.closePath();g.fill();g.beginPath();g.moveTo(-24,40);g.quadraticCurveTo(0,8,24,40);g.closePath();g.fill()},
  proca(g){g.fillStyle="#d8cbb4";g.strokeStyle="#4a3a24";g.lineWidth=7;g.lineJoin="round";g.beginPath();g.moveTo(-40,6);g.lineTo(-22,-30);g.lineTo(14,-34);g.lineTo(40,-6);g.lineTo(28,20);g.lineTo(-24,22);g.closePath();g.fill();g.stroke();g.strokeStyle="#fff";g.lineWidth=8;for(const s of[-1,1]){g.beginPath();g.moveTo(s*14,36);g.lineTo(s*50,44);g.moveTo(s*8,48);g.lineTo(s*30,58);g.stroke()}}};
 const COL={magnet:["#ff8a7a","#a3211a"],shield:["#8fd6ff","#15558f"],x2:["#ffd84b","#c26a00"],dj:["#a6ee6a","#2f7a1a"],palas:["#ffb46a","#a8330a"],pfuego:["#ff8a3a","#9c1c04"],ptorm:["#ffe9a0","#8f6a12"],plento:["#7fe4ff","#0f5f86"],proca:["#d2b088","#6a4a26"]};
 const medalla=(k,halo)=>lienzo(256,(g,n)=>{g.translate(128,128);const c=COL[k];
  if(halo){const r=g.createRadialGradient(0,0,60,0,0,126);r.addColorStop(0,c[0]);r.addColorStop(.35,c[0]+"77");r.addColorStop(1,c[0]+"00");g.fillStyle=r;g.fillRect(-128,-128,256,256)}
  g.scale(halo?1:1.42,halo?1:1.42);g.beginPath();g.arc(0,0,86,0,7);let r=g.createLinearGradient(0,-86,0,86);r.addColorStop(0,"#fff3b8");r.addColorStop(.45,"#f0b92f");r.addColorStop(1,"#8a4f06");g.fillStyle=r;g.fill();
  g.beginPath();g.arc(0,0,72,0,7);r=g.createRadialGradient(-18,-26,6,0,0,76);r.addColorStop(0,c[0]);r.addColorStop(1,c[1]);g.fillStyle=r;g.fill();g.lineWidth=4;g.strokeStyle="#3a1c04";g.stroke();
  g.save();g.lineCap="round";g.scale(.98,.98);DIB[k](g);g.restore();
  g.beginPath();g.ellipse(-20,-40,38,18,-.5,0,7);g.fillStyle="#ffffff2e";g.fill()});
 const URL_={},ICOS=window.DR_ICOS||{},ARCH={shield:"shield",magnet:"magnet",x2:"x2",dj:"dj",palas:"palas",pfuego:"pfuego",ptorm:"ptorm",plento:"plento",proca:"proca"};
 window.drIcoPoder=k=>ICOS[ARCH[k]]||URL_[k]||(URL_[k]=DIB[k]?medalla(k,false).toDataURL("image/png"):"");
 const haloT=tex(128,(g,n)=>{const r=g.createRadialGradient(64,64,8,64,64,62);r.addColorStop(0,"#fffc");r.addColorStop(.45,"#fff7");r.addColorStop(.72,"#fff2");r.addColorStop(1,"#fff0");g.fillStyle=r;g.fillRect(0,0,n,n)});
 /* rayo de luz para verlos de lejos */
 const luzT=tex(64,(g,n)=>{const a=g.createLinearGradient(0,0,0,n);a.addColorStop(0,"#fff0");a.addColorStop(1,"#ffff");g.fillStyle=a;g.fillRect(0,0,n,n);g.globalCompositeOperation="destination-in";const b=g.createLinearGradient(0,0,n,0);b.addColorStop(0,"#fff0");b.addColorStop(.5,"#ffff");b.addColorStop(1,"#fff0");g.fillStyle=b;g.fillRect(0,0,n,n)});
 /* medallón de la pista: rayo de luz + halo + el objeto 3D hecho en Blender (poderes/blender). El dibujo plano queda de respaldo. */
 let PK=null;const enPista=[],espera=[];
 (()=>{const el=document.getElementById("drPodKit"),GL=window.GLTFLoaderLocal;if(!el||!GL)return;const bin=(window.drB64?window.drB64(el.textContent.trim()):Uint8Array.from(atob(el.textContent.trim()),c=>c.charCodeAt(0))).buffer;
  new GL().parse(bin,"",gl=>{PK={};gl.scene.traverse(o=>{if(o.isMesh)PK[o.name]=o});for(const f of espera.splice(0))f()},e=>console.warn("kit poderes",e))})();
 const matP=new T.MeshPhongMaterial({vertexColors:true,shininess:55,specular:0x555555,emissive:0x1c1610}),matPg=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const medM={};const medallon=k=>{const c=new T.Color(COL[k][0]);if(!medM[k]){medM[k]={m:new T.SpriteMaterial({map:new T.CanvasTexture(medalla(k,true)),transparent:true,depthWrite:false}),l:new T.SpriteMaterial({map:luzT,color:c,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}),h:new T.SpriteMaterial({map:haloT,color:c,transparent:true,opacity:.85,depthWrite:false})};medM[k].m.map.colorSpace=T.SRGBColorSpace}
  const g=new T.Group,a=new T.Sprite(medM[k].l),s=new T.Sprite(medM[k].m);a.scale.set(1.1,4.6,1);a.position.y=1.9;s.scale.setScalar(2.1);s.position.y=.25;g.add(a,s);g.visible=false;
  const pon=()=>{const o=PK&&PK[k];if(!o)return;s.material=medM[k].h;s.scale.setScalar(2.7);const h=new T.Group,m=o.clone();m.material=matP;h.add(m);const l=PK[k+"_g"];if(l){const n=l.clone();n.material=matPg;h.add(n)}h.position.y=.3;h.scale.setScalar(1.05);g.add(h);enPista.push(h)};
  PK?pon():espera.push(pon);return g};
 /* los objetos se mecen de lado a lado para que se vea que son 3D, siempre mirando al jugador */
 const meceP=()=>{for(const h of enPista){const p=h.parent;if(!p||!p.visible)continue;h.rotation.y=-p.rotation.y+Math.sin(clock*2.4)*.55;h.position.y=.3+Math.sin(clock*3.2)*.08}};
 for(const k of["magnet","shield","x2","dj"])for(const o of pools[k]||[]){sc.remove(o.m);o.m=medallon(k);sc.add(o.m)}
 for(const k of["palas","pfuego","ptorm","plento","proca"])mkp(k,2,()=>medallon(k),0,0,1.4);
 mkp("acoin",46,()=>new T.Mesh(coinG,gold),0,0);
 mkp("legg",36,()=>new T.Mesh(eggG,gEggM),0,0,1.5);

 /* ---------- chispas, aura y onda ---------- */
 const PN=240,pp=new Float32Array(PN*3),pc=new Float32Array(PN*3),pv=new Float32Array(PN*3),pl=new Float32Array(PN),pb=new Float32Array(PN*3);let pi=0,vivas=0;pp.fill(-99);
 const pgeo=new T.BufferGeometry;pgeo.setAttribute("position",new T.BufferAttribute(pp,3));pgeo.setAttribute("color",new T.BufferAttribute(pc,3));
 const puntoT=tex(64,(g,n)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"#fff");r.addColorStop(.35,"#ffffffcc");r.addColorStop(1,"#fff0");g.fillStyle=r;g.fillRect(0,0,n,n)});
 const pts=new T.Points(pgeo,new T.PointsMaterial({map:puntoT,size:.42,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));pts.frustumCulled=false;pts.visible=false;sc.add(pts);
 const tc=new T.Color;function chispa(x,y,z,vx,vy,vz,col,t){const i=pi;pi=(pi+1)%PN;tc.set(col);pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;pv[i*3]=vx;pv[i*3+1]=vy;pv[i*3+2]=vz;pb[i*3]=tc.r;pb[i*3+1]=tc.g;pb[i*3+2]=tc.b;pl[i]=t||.6;vivas=1}
 const estalla=(x,y,z,col,n,f)=>{for(let i=0;i<(n||14);i++){const a=R()*6.28,v=(f||4)*(.4+R());chispa(x,y,z,Math.cos(a)*v,2+R()*(f||4),Math.sin(a)*v*.6,col,.45+R()*.35)}};
 function chispas(dt,ds){if(!vivas)return;let n=0;for(let i=0;i<PN;i++){if(pl[i]<=0)continue;pl[i]-=dt;if(pl[i]<=0){pp[i*3+1]=-99;continue}n++;pv[i*3+1]-=7*dt;pp[i*3]+=pv[i*3]*dt;pp[i*3+1]+=pv[i*3+1]*dt;pp[i*3+2]+=pv[i*3+2]*dt-ds*.35;const k=Math.min(1,pl[i]*2.6);pc[i*3]=pb[i*3]*k;pc[i*3+1]=pb[i*3+1]*k;pc[i*3+2]=pb[i*3+2]*k}
  vivas=n;pts.visible=n>0;pgeo.attributes.position.needsUpdate=pgeo.attributes.color.needsUpdate=true}
 const auraM=new T.SpriteMaterial({map:puntoT,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}),aura=new T.Sprite(auraM);aura.visible=false;sc.add(aura);
 const ondaT=tex(256,(g,n)=>{g.translate(128,128);const r=g.createRadialGradient(0,0,70,0,0,126);r.addColorStop(0,"#fff0");r.addColorStop(.7,"#ffffffdd");r.addColorStop(1,"#fff0");g.fillStyle=r;g.fillRect(-128,-128,256,256)});
 const onda=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:ondaT,color:0xffc070,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));onda.visible=false;sc.add(onda);let ondaK=0;

 /* ---------- alas de pterodáctilo ---------- */
 const alaT=tex(256,(g,n)=>{const l=g.createLinearGradient(0,0,n,n);l.addColorStop(0,"#f0a04a");l.addColorStop(.6,"#c9501e");l.addColorStop(1,"#7a2208");g.fillStyle=l;g.fillRect(0,0,n,n);g.strokeStyle="#5a180466";g.lineWidth=3;for(let i=0;i<9;i++){g.beginPath();g.moveTo(0,n*.9);g.quadraticCurveTo(n*.4,n*(.2+i*.08),n,i*n/8);g.stroke()}});
 const alaM=new T.MeshLambertMaterial({map:alaT,side:T.DoubleSide,emissive:0x5a1c06}),hueM=new T.MeshLambertMaterial({color:0x7a3a14});
 const forma=(P)=>{const s=new T.Shape;s.moveTo(P[0][0],P[0][1]);for(const p of P.slice(1))p.length>2?s.quadraticCurveTo(p[0],p[1],p[2],p[3]):s.lineTo(p[0],p[1]);const g=new T.ShapeGeometry(s,8);const q=g.attributes.position,u=g.attributes.uv;for(let i=0;i<q.count;i++)u.setXY(i,q.getX(i)/1.7,(q.getY(i)+1)/1.6);return g.rotateX(Math.PI/2)};
 const hueso=(x0,z0,x1,z1,r)=>{const d=Math.hypot(x1-x0,z1-z0),g=new T.CylinderGeometry(r*.6,r,d,7);g.rotateZ(-Math.PI/2);g.rotateY(-Math.atan2(z1-z0,x1-x0));g.translate((x0+x1)/2,0,(z0+z1)/2);return g};
 const gInt=forma([[0,.1],[1.2,.5],[.95,-.1,1.05,-.75],[.6,-.45,0,-.85]]),gExt=forma([[-.04,.02],[1.55,-.35],[1.0,-.45,.75,-.95],[.45,-.75,-.2,-1.25]]);
 const alas=new T.Group,AL=[];for(const s of[-1,1]){const a=new T.Group,b=new T.Group;a.add(new T.Mesh(gInt,alaM),new T.Mesh(hueso(0,.1,1.2,.5,.07),hueM));b.position.set(1.2,0,.5);b.add(new T.Mesh(gExt,alaM),new T.Mesh(hueso(0,0,1.55,-.35,.055),hueM));a.add(b);const h=new T.Group;h.scale.x=s;h.position.x=0;h.add(a);alas.add(h);AL.push({a,b})}
 alas.visible=false;alas.traverse(o=>{o.frustumCulled=false});sc.add(alas);let alaK=0;

 /* ---------- peligros propios de cada mundo ---------- */
 const plano=(w,l)=>new T.PlaneGeometry(w,l).rotateX(-Math.PI/2);
 const calco=(map,o)=>new T.MeshBasicMaterial(Object.assign({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2},o));
 const mancha=(g,n,k)=>{g.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.283,r=n*k*(1+.09*Math.sin(a*3+1)+.06*Math.sin(a*7));g[i?"lineTo":"moveTo"](n/2+Math.cos(a)*r,n/2+Math.sin(a)*r)}g.closePath()};
 const lavaT=tex(256,(g,n)=>{mancha(g,n,.44);g.fillStyle="#2a0d05";g.fill();mancha(g,n,.38);g.save();g.clip();const r=g.createRadialGradient(128,128,10,128,128,110);r.addColorStop(0,"#fff2a0");r.addColorStop(.4,"#ff9a1f");r.addColorStop(1,"#d42c04");g.fillStyle=r;g.fillRect(0,0,n,n);for(let i=0;i<16;i++){g.save();g.translate(40+(i*61)%180,40+(i*97)%180);g.rotate(i);g.scale(1,.6);g.fillStyle="#5a1404";g.beginPath();g.moveTo(-16,-6);g.lineTo(4,-15);g.lineTo(18,2);g.lineTo(2,14);g.closePath();g.fill();g.restore()}g.restore()});
 const grietaT=tex(256,(g,n)=>{const r=g.createRadialGradient(128,128,10,128,128,120);r.addColorStop(0,"#1c0f06ee");r.addColorStop(.55,"#3a2412aa");r.addColorStop(1,"#3a241200");g.fillStyle=r;g.fillRect(0,0,n,n);g.strokeStyle="#120802";g.lineWidth=7;g.lineCap="round";for(let i=0;i<9;i++){const a=i*.7;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.cos(a+.2)*50,128+Math.sin(a+.2)*50);g.lineTo(128+Math.cos(a)*112,128+Math.sin(a)*112);g.stroke()}});
 const pozaT=tex(256,(g,n)=>{mancha(g,n,.44);g.fillStyle="#d8cfae";g.fill();mancha(g,n,.36);const r=g.createRadialGradient(128,128,8,128,128,100);r.addColorStop(0,"#eaffff");r.addColorStop(.5,"#48c9d8");r.addColorStop(1,"#1a7f9a");g.fillStyle=r;g.fill()});
 const avisoT=tex(256,(g,n)=>{g.translate(128,128);g.beginPath();g.arc(0,0,108,0,7);g.fillStyle="#ff3a1a55";g.fill();g.lineWidth=16;g.strokeStyle="#ffdf4a";g.stroke();g.fillStyle="#fff";g.font="900 130px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("!",0,8)});
 const rayaT=tex(256,(g,n)=>{for(let i=0;i<70;i++){const y=(i*37)%n,x=(i*83)%n,l=40+(i*29)%120,a=.18+((i*13)%50)/90;g.fillStyle="rgba(255,255,255,"+a+")";for(const d of[0,-n])g.fillRect(x+d,y,l,3+(i%5))}});rayaT.wrapS=rayaT.wrapT=T.RepeatWrapping;
 const chorroT=rayaT.clone();chorroT.rotation=Math.PI/2;chorroT.needsUpdate=true;
 const nubeT=tex(128,(g,n)=>{for(const[x,y,r]of[[64,64,46],[40,74,30],[90,72,32],[62,38,30]]){const q=g.createRadialGradient(x,y,2,x,y,r);q.addColorStop(0,"#ffffffcc");q.addColorStop(1,"#fff0");g.fillStyle=q;g.fillRect(0,0,n,n)}});
 const borde=(n,rx,rz,s)=>{const L=[];for(let i=0;i<n;i++){const a=i/n*6.283,g=rockGeo(s*(.7+((i*37)%10)/16));g.rotateY(i);g.translate(Math.cos(a)*rx,s*.1,Math.sin(a)*rz);L.push(g)}return une(L)};
 const piedraM=new T.MeshLambertMaterial({color:0x3a2a24,flatShading:true}),piedraClara=new T.MeshLambertMaterial({color:0xa89a84,flatShading:true}),raizM=new T.MeshLambertMaterial({color:0x6a4424,flatShading:true}),rocaM=new T.MeshLambertMaterial({color:0x8a7c6c,flatShading:true});
 const lavaM=calco(lavaT),lavaG=plano(2.5,3.6),lavaR=borde(13,1.2,1.75,.26),brilloM=calco(puntoT,{color:0xff6a1a,opacity:.55,blending:T.AdditiveBlending}),brilloG=plano(4.4,5.6);
 mkp("hlava",6,()=>{const g=G(),a=new T.Mesh(brilloG,brilloM),b=new T.Mesh(lavaG,lavaM);a.position.y=.05;b.position.y=.075;b.renderOrder=1;g.add(a,b,new T.Mesh(lavaR,piedraM));return g},0,-1);
 const embudo=k=>new T.LatheGeometry([[.28,0],[.4,.5],[.6,1.2],[.85,2],[1.2,2.9],[1.55,3.5]].map(p=>new T.Vector2(p[0]*k,p[1])),20),emb1=embudo(1),emb2=embudo(.72);
 const arenaM=new T.MeshBasicMaterial({map:rayaT,color:0xe8b468,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}),arenaM2=new T.MeshBasicMaterial({map:rayaT,color:0xb87a34,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}),polvoM=new T.SpriteMaterial({map:nubeT,color:0xe2b878,transparent:true,opacity:.8,depthWrite:false});
 mkp("htorb",4,()=>{const g=G(),a=new T.Mesh(emb1,arenaM),b=new T.Mesh(emb2,arenaM2),c=new T.Sprite(polvoM);c.scale.set(2.8,1.3,1);c.position.y=.35;g.add(b,a,c);g.userData={a,b};return g},0,-1);
 const raizG=(()=>{const L=[];for(let i=0;i<7;i++){const a=i/7*6.283,s=.35+.3*(i%3)/2,h=1.05+.45*((i*5)%4)/3;const c=new T.CatmullRomCurve3([new T.Vector3(Math.cos(a)*1.05,-.3,Math.sin(a)*.6),new T.Vector3(Math.cos(a)*.75,h*.55,Math.sin(a)*.4),new T.Vector3(Math.cos(a+.8)*s,h,Math.sin(a+.8)*s*.6),new T.Vector3(Math.cos(a+1.8)*.5,h*.72,Math.sin(a+1.8)*.35)]);const t=new T.TubeGeometry(c,9,.13-.012*(i%3),6);const q=t.attributes.position;for(let j=0;j<=9;j++)for(let k=0;k<=6;k++){const ix=j*7+k,p=c.getPoint(j/9),f=1-.75*j/9;q.setXYZ(ix,p.x+(q.getX(ix)-p.x)*f,p.y+(q.getY(ix)-p.y)*f,p.z+(q.getZ(ix)-p.z)*f)}t.computeVertexNormals();L.push(t)}return une(L)})();
 const grietaM=calco(grietaT),grietaG=plano(3,3);
 mkp("hraiz",6,()=>{const g=G(),a=new T.Mesh(grietaG,grietaM),b=new T.Mesh(raizG,raizM);a.position.y=.07;g.add(a,b);g.userData={b};window.drKitPieza&&window.drKitPieza("h_raiz",p=>{b.visible=false;g.add(p);g.userData.b=p});return g},0,-1);
 const pozaM=calco(pozaT),pozaG=plano(2.4,2.4),pozaR=borde(11,1.12,1.12,.24),chG=new T.CylinderGeometry(.62,.36,3.4,16,1,true).translate(0,1.7,0),chG2=new T.CylinderGeometry(.34,.24,3.6,12,1,true).translate(0,1.8,0),chM=new T.MeshBasicMaterial({map:chorroT,color:0xbdf4ff,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}),chM2=new T.MeshBasicMaterial({color:0xe9fdff,transparent:true,opacity:.62,depthWrite:false}),vaporM=new T.SpriteMaterial({map:nubeT,color:0xf2ffff,transparent:true,opacity:.85,depthWrite:false});
 mkp("hgeis",6,()=>{const g=G(),a=new T.Mesh(pozaG,pozaM),c=G(),v=new T.Sprite(vaporM);a.position.y=.07;c.add(new T.Mesh(chG2,chM2),new T.Mesh(chG,chM));v.scale.set(2.6,1.7,1);v.position.y=3.4;c.add(v);g.add(a,new T.Mesh(pozaR,piedraClara),c);g.userData={c};return g},0,-1);
 const avisoM=calco(avisoT),avisoG=plano(2.3,2.3),rocaG=rockGeo(1.15);
 mkp("hroca",6,()=>{const g=G(),a=new T.Mesh(avisoG,avisoM),b=new T.Mesh(rocaG,rocaM);a.position.y=.08;a.rotation.y=Math.PI;g.add(a,b);g.userData={a,b};window.drKitPieza&&window.drKitPieza("h_roca",p=>{g.remove(b);p.visible=b.visible;p.position.copy(b.position);g.add(p);g.userData.b=p});return g},0,-1);
 const HK=["hlava","htorb","hraiz","hgeis","hroca"];
 const HT=["🌋 ¡Charco de lava! Sáltalo o cambia de carril","🌪️ ¡Remolino de arena! Te lanza a otro carril","🌳 ¡Raíces! Salen del suelo: salta o esquívalas","💦 ¡Géiser! Pasa cuando el chorro baja","🪨 ¡Derrumbe! No pises el círculo rojo"];
 function filaPeligro(z){const p=POS(),k=HK[p],f=Math.floor(R()*3),a=(f+1)%3,b=(f+2)%3,facil=window.drDifNow()==="easy",dos=R()<(facil?.3:.65);
  for(const l of dos?[a,b]:[R()<.5?a:b]){const o=put2(k,l,z,0);if(o){o.ph=R()*2;o.done=0;o.alt=0}}
  for(let i=0;i<5;i++)put("coin",f,z-3+i*1.9,.8);
  if(!SV.tut["h"+p]){SV.tut["h"+p]=1;avisoH=1.6}}
 let avisoH=0;
 const PQ=["un charco de lava|salta o cambia de carril","","unas raíces|salta o cambia de carril","un géiser|pasa cuando el chorro baja","una roca del derrumbe|no pises el círculo rojo"],pega=()=>hurt(null,PQ[POS()]);
 function peligros(dt){const v=Math.max(8,speed);
  rayaT.offset.x=(rayaT.offset.x+dt*1.9)%1;chorroT.offset.y=(chorroT.offset.y-dt*2.6)%1;brilloM.opacity=.45+.14*Math.sin(clock*5);
  const k=HK[POS()];for(const o of pools[k]){if(!o.on||o.z>120)continue;const u=o.m.userData,ax=Math.abs(o.x-px),az=Math.abs(o.z);
   if(k==="hlava"){if(o.z<45&&R()<dt*3)chispa(o.x+(R()-.5)*1.6,.2,o.z+(R()-.5)*2,(R()-.5),3+R()*2,0,"#ff8a2a",.7);if(az<1.5&&ax<1.1&&py<.12)pega()}
   else if(k==="htorb"){u.a.rotation.y=-clock*7;u.b.rotation.y=-clock*10;u.a.rotation.z=u.b.rotation.z=Math.sin(clock*2.4+o.ph)*.08;if(!o.done&&az<1.2&&ax<1.2&&py<2.6&&vuelo<=0){o.done=1;const d=lane===0?1:lane===2?-1:R()<.5?1:-1;lane+=d;vy=11.5;py=Math.max(py,.02);jumps=1;inv=Math.max(inv,.5);snd([300,420,560],"sine");vib(40);pop("¡Remolino!","#ffd28a");estalla(o.x,1,.4,"#e8b468",16,4)}}
   else if(k==="hraiz"){const c=Math.min(1,Math.max(0,(v*1.25-o.z)/(v*.45)));if(c>0&&!o.done){o.done=1;if(o.z>4){beep(95,.3,"sawtooth");estalla(o.x,.3,o.z,"#8a6a3a",10,3)}}const e=c<1?1-Math.pow(1-c,3):1;u.b.position.y=-1.9*(1-e);if(e>.6&&az<.8&&ax<1.05&&py<1.05)pega()}
   else if(k==="hgeis"){const t=(clock+o.ph)%2,on=t<1.05,h=on?Math.min(1,t*6)*(t>.85?(1.05-t)*5:1):0;u.c.visible=h>.03;u.c.scale.set(1,Math.max(.03,h),1);if(h>.5&&az<.75&&ax<1&&py<2.4)pega()}
   else if(k==="hroca"){const T0=v*1.05,c=Math.min(1,Math.max(0,(T0-o.z)/(v*.5)));u.a.visible=c<1;u.a.scale.setScalar(1+.1*Math.sin(clock*12));u.b.position.y=c<=0?30:.85+(1-c*c)*15;u.b.rotation.x=c<1?clock*5:.4;u.b.visible=c>0;if(c>=1&&!o.done){o.done=1;shake=Math.max(shake,.14);beep(80,.25,"square");estalla(o.x,.4,o.z,"#c9b89a",16,4)}if(c>=1&&az<.95&&ax<1.1&&py<1.45)pega()}}}

 /* ---------- estado de los poderes ---------- */
 let vuelo=0,fuego=0,torm=0,lento=0,roca=0,tT=0,fr=0,frMeta=60,corazones=0,rachaM=0,racha=0,lanT=9,lanPrev=1,lanAct=1,antY=0,runT=0,banner=false,jSeen={},premioT=0,premioP=-1,golpe=0,durs={},filaN=0;
 window.drTS=1;
 /* avisos: bajo el marcador, sin tapar los botones ni salirse por los lados */
 tt.style.top="30%";tt.style.left="7%";tt.style.right="7%";tt.style.textShadow="0 2px 0 #2a1204,0 0 7px #000,0 0 3px #000";
 const lim=()=>{vuelo=fuego=torm=lento=roca=0;golpe=0;window.drTS=1;premioT=0};
 const _rr=window.drReviveReset;window.drReviveReset=function(){_rr&&_rr();lim();fr=0;corazones=0;frMeta=NV().fruta||60;rachaM=racha=0;runT=0;banner=false;filaN=0;antY=0;lanT=9;lanPrev=lanAct=1;jSeen=Object.assign({},SV.jefes||{})};
 const _die=die;die=function(){lim();try{DR_REVIVE_COST=window.drReviveNext()}catch(e){}return _die.apply(this,arguments)};
 const PK_=["pfuego","palas","ptorm","plento","proca"],NOM={pfuego:"Escudo de fuego",palas:"Alas de pterodáctilo",ptorm:"Tormenta de huevos",plento:"Tiempo lento",proca:"Súper salto de roca",magnet:"Imán",shield:"Escudo",x2:"Todo ×2",dj:"Doble salto"};
 const EXPL={magnet:"🧲 Imán: atrae monedas, huevos y fruta",shield:"🛡️ Escudo: aguanta un golpe",x2:"✨ ×2: monedas, huevos, distancia y puntos dobles",dj:"⏫ Doble salto: toca otra vez en el aire",pfuego:"🔥 Escudo de fuego: quema los obstáculos",palas:"🪽 ¡A volar! Junta las monedas del cielo",ptorm:"🥚 ¡Llueven huevos! Atrápalos",plento:"⏳ Tiempo lento: todo va más despacio",proca:"🪨 Súper salto: al caer rompes lo que haya delante"};
 const tiene=p=>PRUEBA||((SV.jefes||{})[p]|0)>0;window.drPoderTiene=tiene;
 const mul=k=>window.drUpgMul?window.drUpgMul(k):1;
 function vuela(){vuelo=durs.palas=(+PC().vuelo||9)*mul("alas")*(NV().dura||1);duckT=0;const v=speed,L=v*vuelo,ref=pools.coin[0].m;for(const o of pools.acoin){if(ref.isMesh){o.m.geometry=ref.geometry;o.m.material=ref.material}}
  let ln=lane,z=v*.9+4;const paso=Math.max(2.4,(L-v*1.6)/44);for(let i=0;z<L-v*.7&&i<46;i++){if(i&&i%8===0)ln=Math.max(0,Math.min(2,ln+(ln===1?(R()<.5?-1:1):ln===0?1:-1)));put2("acoin",ln,z,3.85+.8);z+=paso}
  snd([523,659,784,1047]);estalla(px,1,0,"#ffb46a",24,5)}
 function activa(k){const c=PC(),m=k==="palas"?1:mul("poder")*(NV().dura||1);
  if(k==="palas")vuela();else if(k==="pfuego"){fuego=durs[k]=(+c.fuego||8)*m;snd([220,330,494],"sawtooth",.12);estalla(px,1,0,"#ff8a2a",26,5)}
  else if(k==="ptorm"){torm=durs[k]=(+c.tormenta||6)*m;tT=0;snd([784,988,1175,1568])}
  else if(k==="plento"){lento=durs[k]=(+c.lento||7)*m;snd([880,660,494,330],"sine",.25)}
  else if(k==="proca"){roca=durs[k]=(+c.roca||12)*m;snd([110,165,220],"square",.14)}
  vib([20,30,40])}
 window.drPoderUsar=k=>activa(k);/* pruebas y celebraciones */
 const pica=(k,o)=>{estalla(o?o.x:px,1.2,.3,COL[k]?COL[k][0]:"#ffe27a",16,4);if(!SV.tut["p"+k]){SV.tut["p"+k]=1;toast(EXPL[k],3)}else pop(NOM[k],COL[k][0])};

 /* recoger */
 const _col=collect;collect=function(o){const k=(o&&o.k)||"egg";if(!solo())return _col(o);
  if(k==="acoin"||k==="legg"){o.on=false;o.m.visible=false;const d=x2>0?2:1;if(k==="acoin"){coinsN+=d;bonus+=5*d;beep(1250,.05)}else{eggsN+=d;beep(940,.06)}return}
  if(PK_.includes(k)){o.on=false;o.m.visible=false;pica(k,o);activa(k);return}
  _col(o);
  if(x2>0){if(k==="egg")eggsN++;else if(k==="coin")coinsN++;else if(k==="gegg")eggsN+=3}
  if(k==="food"&&corazones<(NV().maxF|0)){fr+=x2>0?2:1;if(fr>=frMeta){fr=0;if(lives<(NV().vidas||3)){frMeta+=NV().sube|0;corazones++}snd([659,784,988,1319]);vib([15,20,30]);estalla(px,1.2,.2,"#ff6a7a",22,4);
    if(lives<(NV().vidas||3)){lives++;pop("¡+1 corazón!","#ff8fa0")}else{coinsN+=50;pop("¡Fruta: +50 monedas!","#ffd84b")}}}
  else if(k==="magnet"||k==="shield"||k==="x2"||k==="dj"){durs[k]=k==="magnet"?mag:k==="x2"?x2:k==="dj"?dj:1;pica(k,o);snd({magnet:[330,494,659],shield:[392,523],x2:[784,988,1319],dj:[523,784]}[k]);vib(25)}
  else if(k==="gegg"){estalla(o.x,1.2,.3,"#ffd84b",20,4);pop("¡Huevo dorado!","#ffe27a");vib(20)}
  else if(k==="fossil"){estalla(o.x,.8,.3,"#fff0c0",12,3);vib(20)}
  else if(k==="relic")pop("¡+1 corazón!","#ff8fa0")};

 /* golpes: volando no te alcanza nada; con fuego se quema */
 const rompe=(o,col,pt)=>{if(!o||!o.on)return;o.on=false;o.m.visible=false;estalla(o.x,.9,Math.max(.3,o.z),col,14,5);bonus+=pt;beep(150+R()*80,.12,"square");window.drSen&&window.drSen.rompe(o.x,Math.max(.3,o.z))};
 const _hurt=hurt;hurt=function(o){if(solo()){if(vuelo>0)return;if(fuego>0){if(o&&o.k)rompe(o,"#ff8a2a",20);return}}const L=lives;_hurt(o);if(lives<L){if(racha>1)pop("Racha perdida","#ffb0a0");racha=0;rachaM=0;const cae=Math.ceil(fr*(NV().pierde||0));if(cae>0&&lives>0){fr-=cae;setTimeout(()=>pop("−"+cae+" frutas","#ff9a7a"),350);estalla(px,1.2,.4,"#ff5a4a",16,5)}vib([60,40,60])}};
 /* salto de roca y registro del cambio de carril (para "¡Por poco!") */
 const _act=act;act=function(a){const l0=lane,j0=jumps;_act(a);if(!solo()||state!=="play")return;if(lane!==l0){lanPrev=l0;lanT=0}if((a==="u"||a==="t")&&roca>0&&jumps>j0)vy*=1.28};

 /* filas: peligro propio, poderes ganados y pista del reto diario */
 /* ritmo de la carrera: a más metros, menos filas de descanso. Se conservan siempre las de fósiles y el carril libre. */
 window.drFilaR=r=>{if(!solo()||dist<60||(window.drBossOn&&window.drBossOn()))return r;const n=NV(),p=(n.lleno0||0)+((n.lleno1||0)-(n.lleno0||0))*Math.min(1,dist/(n.metros||5000));return(r<.24||(r>=.4&&r<.48))&&R()<p?.68+R()*.32:r};
 window.drAyudaP=k=>{const v=+E()[k]||0;if(!solo())return v;const m=NV()[k==="reliquia"?"relic":"power"];return v*(m==null?1:m)};
 window.drPUp=()=>{const L=["magnet","x2","dj"];if(!solo())return["magnet","shield","x2","dj"][Math.floor(R()*4)];return R()<(NV().escudo==null?.25:NV().escudo)?"shield":L[Math.floor(R()*3)]};
 let sinFruta=false;const _put=put;put=function(k){if(k==="food"&&sinFruta){const a=[...arguments];a[0]="egg";return _put(...a)}return _put.apply(this,arguments)};
 const _sr0=spawnRow,_sr=z=>{sinFruta=solo()&&R()>=(NV().hayFruta==null?1:NV().hayFruta);try{return _sr0(z)}finally{sinFruta=false}};const fila=z=>{const jefe=window.drBossOn&&window.drBossOn();
  if(!jefe&&dist>140&&R()<(+E().peligros||0))filaPeligro(z);else _sr(z);
  if(!jefe&&dist>90&&R()<(+PC().prob||0)*(NV().poder==null?1:NV().poder)*mul("suerte")){const L=[];for(let p=0;p<5;p++)if(tiene(p)){L.push(PK_[p]);if(p===POS())L.push(PK_[p],PK_[p])}if(L.length&&vuelo<=0)put2(L[Math.floor(R()*L.length)],Math.floor(R()*3),z+8,.9)}};
 spawnRow=function(z){if(!solo())return _sr(z);if(!window.drDiario)return fila(z);
  /* misma semilla por fila: la pista del día es igual para todas las carreras de hoy */
  let s=((window.drDiario.d*31+(++filaN)*7919)%2147483646)+1;const viejo=Math.random;Math.random=()=>(s=s*16807%2147483647)/2147483647;try{return fila(z)}finally{Math.random=viejo}};

 /* ---------- cada cuadro ---------- */
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){_ft&&_ft(dt);if(state!=="play"||paused||!solo())return;try{
  const real=dt/(window.drTS||1),ds=speed*dt;runT+=real;
  if(!banner&&runT>1.1){banner=true;try{const m=window.drMetas(POS())[0];if(window.drDiario)window.drMetaBanner({ic:"📅",t:"Reto diario",s:"Corre 1.000 m y gana 150 monedas y 1 huevo dorado"});else if(m)window.drMetaBanner(m)}catch(e){}}
  if(avisoH>0&&(avisoH-=real)<=0)toast(HT[POS()],3);
  /* premio del jefe: su poder se estrena ahí mismo */
  const p=POS(),j=(SV.jefes||{})[p]|0;if(j>(jSeen[p]|0)){const nuevo=!(jSeen[p]|0);jSeen[p]=j;premioT=nuevo?3.2:0;premioP=p;golpe=.7;vib([80,40,120])}
  if(premioT>0&&(premioT-=real)<=0){toast("🎁 ¡Ganaste "+NOM[PK_[premioP]]+"! Desde ahora aparece en la pista",3.2);SV.tut["p"+PK_[premioP]]=1;activa(PK_[premioP])}
  const jefe=window.drBossOn&&window.drBossOn();
  if(x2>0)bonus+=ds;
  if(golpe>0)golpe-=real;if(lento>0)lento-=real;const ts=golpe>0?.4:lento>0?.58:1;window.drTS+=(ts-window.drTS)*Math.min(1,real*9);if(Math.abs(window.drTS-1)<.01&&ts===1)window.drTS=1;
  if(vuelo>0){vuelo-=real;if(jefe)vuelo=Math.min(vuelo,.01);if(vuelo<=0){vuelo=0;inv=Math.max(inv,1.3);for(const o of pools.acoin)if(o.on&&o.z>6){o.on=false;o.m.visible=false}snd([784,659,523])}else{const meta=3.7+Math.sin(clock*2.6)*.16;vy=(meta-py)*5+38*dt;duckT=0;if(R()<dt*26)chispa(px+(R()-.5)*2.4,py+.9,-.4,0,-1,-2,"#ffce8a",.6)}}
  if(fuego>0){fuego-=real;for(let i=0;i<2;i++)if(R()<dt*45){const a=R()*6.28;chispa(px+Math.cos(a)*.75,py+R()*1.5,Math.sin(a)*.6,0,2.4+R()*1.6,-1,R()<.5?"#ff8a2a":"#ffd04a",.5)}for(const o of all)if(o.on&&o.y1>0&&o.z<4.5&&o.z>0&&Math.abs(o.x-px)<1.3)rompe(o,"#ff8a2a",20)}
  if(roca>0)roca-=real;
  if(roca>0&&antY>.6&&py<=.02){shake=Math.max(shake,.22);ondaK=1;onda.position.set(px,.12,1);beep(70,.3,"square");vib(45);for(const o of all)if(o.on&&o.y1!==0&&o.z>-1&&o.z<24&&o.k!=="htorb")rompe(o,"#d8b88a",15)}antY=py;
  if(torm>0){torm-=real;tT-=real;while(tT<=0){tT+=.13;const o=put2("legg",Math.floor(R()*3),speed*.9+R()*26,13);if(o)o.vy=0}}
  for(const o of pools.legg)if(o.on&&o.y>1.01){o.vy=(o.vy||0)+20*dt;o.y=Math.max(1,o.y-o.vy*dt)}
  peligros(dt);
  /* racha: cada 250 m sin golpes sube un nivel; ¡Por poco!: esquivar en el último instante */
  rachaM+=ds;if(rachaM>=250){rachaM-=250;racha++;const n=Math.min(8,racha);bonus+=25*n;coinsN+=3*n;if(racha>1)pop("Racha ×"+racha+"  +"+3*n+" monedas","#ffb84a")}
  lanT+=real;if(lanT<.42&&vuelo<=0&&inv<=0){const x0=LANES[lanPrev];for(const o of all)if(o.on&&o.y1>0&&o.z<=0&&o.z+ds>0&&Math.abs(o.baseX-x0)<.3&&Math.abs(o.baseX-LANES[lane])>1){lanT=9;bonus+=25;pop("¡Por poco! +25","#a8f0ff");beep(1500,.06);window.drSen&&window.drSen.porPoco();break}}
 }catch(e){if(!window._drPodErr){window._drPodErr=1;console.warn("poderes",e)}}};

 /* visuales después de colocar al corredor y la cámara */
 const _fs=window.drFxStep;window.drFxStep=function(dt,g,w,air){_fs&&_fs(dt,g,w,air);if(vuelo>0)g.rotation.x+=(.42-g.rotation.x)*Math.min(1,dt*12)};
 const _fc=window.drFxCam;window.drFxCam=function(dt){_fc&&_fc(dt);try{const on=vuelo>0&&state==="play";alaK+=((on?1:0)-alaK)*Math.min(1,dt*5);if(alaK<.01)alaK=0;cam.position.y+=alaK*1.9;
  alas.visible=alaK>.03;if(alas.visible){const K=(window.drK||1),b=dino.g;alas.position.set(b.position.x,b.position.y+1.72*K,b.position.z-.3);alas.rotation.set(.12,0,b.rotation.z);alas.scale.setScalar(Math.max(.05,alaK)*K*1.15);const f=Math.sin(clock*8.5);for(const a of AL){a.a.rotation.z=.18+f*.42;a.b.rotation.z=.1+Math.sin(clock*8.5-.8)*.5}}
  const q=state==="play"?(fuego>0?[0xff6a1a,.62,4.6]:roca>0?[0xffb060,.34,4]:lento>0?[0x5fd8ff,.36,4.4]:x2>0?[0xffd84b,.26,4]:null):null;aura.visible=!!q;if(q){auraM.color.setHex(q[0]);auraM.opacity=q[1]*(.85+.15*Math.sin(clock*9));aura.scale.setScalar(q[2]);aura.position.set(px,py+1,-.35)}
  if(ondaK>0){ondaK-=dt*1.7;onda.visible=ondaK>0;const e=1-ondaK;onda.scale.setScalar(1+e*13);onda.material.opacity=ondaK}
  chispas(dt,state==="play"&&!paused?speed*dt:0);meceP()}catch(e){}};

 /* lo que muestra el marcador */
 window.drPodEstado=()=>{if(!solo()||state!=="play")return null;const L=[];const a=(k,t)=>{if(t>0)L.push({k,p:Math.min(1,t/Math.max(.1,durs[k]||t)),s:Math.ceil(t)})};
  a("palas",vuelo);a("pfuego",fuego);a("ptorm",torm);a("plento",lento);a("proca",roca);if(shield)L.push({k:"shield",p:1,s:0});a("magnet",mag);a("x2",x2);a("dj",dj);return{L,fr,meta:frMeta,racha}};
 window.drFx2={chispa,estalla,pop,vib,snd};/* para sensacion_inmodule.js y mundos_inmodule.js */
 window.drPrueba={vuelo:()=>vuelo,peligro:z=>filaPeligro(z||60),py:()=>py,set:o=>{if("lives"in o)lives=o.lives;if("inv"in o)inv=o.inv;if("dist"in o)dist=o.dist;if("runFos"in o)runFos=o.runFos;if("fr"in o)fr=o.fr},die:()=>die(),fila:z=>spawnRow(z),golpe:()=>{inv=0;hurt(null)},est:()=>({corazones,lives,coinsN,eggsN,runGold,fr,frMeta,racha,ts:window.drTS,inv,vuelo,fuego,dist,bonus,shield})};
})();
