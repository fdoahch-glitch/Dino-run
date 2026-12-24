/* ===== CLIMA: LLUVIA QUE SE NOTA Y RAYOS A LA PISTA (23-dic, aprobado por el dueño) — dentro del módulo del juego, después de mundos_inmodule.js =====
   - Lluvia: gotas y salpicaduras animadas en la GPU (2 dibujos, solo cuando llueve). Reemplaza a las 150 líneas de antes.
   - Tormenta: relámpagos lejanos en el cielo, con su trueno.
   - Rayos: solo en tormenta y en carreras de un jugador. Un círculo ⚡ avisa el carril y el rayo cae cuando llega a Alan.
     Siempre queda un carril libre, y no caen con jefes, atacantes, suelo caliente o viento.
   El juego decide cuándo llueve (wxType 1 lluvia, 2 tormenta; wxK 0..1). Pruebas: window.drClima. */
(()=>{const solo=()=>{try{return window.drCarreraSolo()}catch(e){return true}},jefe=()=>{try{return !!(window.drBossOn&&window.drBossOn())}catch(e){return false}},R=Math.random;
 const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 /* segundos de aviso, pausa entre rayos y probabilidad de dos rayos juntos, por dificultad */
 const NIV={easy:[1.7,5.5,0],medium:[1.45,4.4,.25],hard:[1.25,3.6,.5],extreme:[1.1,3,.65]};
 rainM.visible=false;

 /* ---------- lluvia ---------- */
 const U={t:{value:0},k:{value:0},cx:{value:0},v:{value:0},uLin:drLin,uC:{value:new T.Color(.86,.93,1)},drBend:{value:window.drBend.value}};
 const LIN="uniform float uLin;vec3 lin(vec3 c){return mix(c,pow(c,vec3(2.2)),uLin);}";
 const lote=(n,vs,fs)=>{const g=new T.InstancedBufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=R();g.setAttribute("aR",new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
  const m=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,
   vertexShader:"in vec4 aR;uniform float t,k,cx,v;uniform vec4 drBend;out vec2 q;out float al;void main(){"+vs+"vec4 mv=viewMatrix*vec4(p,1.);float dd=max(0.,-mv.z-drBend.z);mv.x+=drBend.x*dd*dd;mv.y+=drBend.y*dd*dd;gl_Position=projectionMatrix*mv;}",
   fragmentShader:"layout(location=0) out highp vec4 fragColor;in vec2 q;in float al;uniform vec3 uC;"+LIN+"void main(){"+fs+"}"}));
  m.frustumCulled=false;m.renderOrder=6;m.visible=false;sc.add(m);return m};
 const gotas=lote(520,`float z=-2.5+aR.z*aR.z*34.,L=.8+aR.w*.9,y=15.*fract(aR.y-t*(1.5+aR.w*.5));
  vec3 p=vec3(cx+(aR.x-.5)*(13.+z*.9)+position.y*L*.10+position.x*(.022+max(z,0.)*.0017),y+position.y*L,z+position.y*L*.3);
  q=position.xy;al=step(aR.w,k*1.2)*k*(.62-.25*aR.z);`,"float a=al*(1.-abs(q.x)*2.)*smoothstep(0.,.25,q.y)*smoothstep(1.,.5,q.y)*1.5;fragColor=vec4(lin(uC),min(a,.85));");
 const salpica=lote(90,`float c=t*2.6+aR.x*7.,n=floor(c),f=c-n;vec2 h=fract(sin(vec2(n*12.9898+aR.y*78.2,n*39.35+aR.z*51.7))*43758.55);
  float s=.10+.42*f;vec3 p=vec3((h.x-.5)*10.5+position.x*s,.11,.5+h.y*h.y*26.-v*f*.38+(position.y-.5)*s);
  q=vec2(position.x,position.y-.5)*2.;al=(1.-f)*k;`,"float r=length(q);float a=al*smoothstep(1.,.82,r)*smoothstep(.45,.78,r);fragColor=vec4(lin(uC),a*.85);");

 /* ---------- rayo: cinta quebrada con ramas; núcleo blanco y resplandor ---------- */
 const cinta=(P,w0,w1,pos,col,ix,c)=>{const b=pos.length/3;P.forEach((p,i)=>{const w=w0+(w1-w0)*i/(P.length-1);for(const[d,k]of[[-w,0],[0,1],[w,0]]){pos.push(p[0]+d,p[1],p[2]);col.push(c[0]*k,c[1]*k,c[2]*k)}});
  for(let i=0;i<P.length-1;i++)for(let j=0;j<2;j++){const a=b+i*3+j;ix.push(a,a+1,a+3,a+3,a+1,a+4)}};
 const rayoG=()=>{const pos=[],col=[],ix=[],H=24,N=17,P=[];let x=(R()-.5)*3,l=R()<.5?-1:1;/* quiebres más juntos cerca del suelo: es lo que se ve de cerca */
  for(let i=0;i<=N;i++){const u=i/N,y=H*Math.pow(1-u,2.1);l=-l;P.push([x*(1-u)+l*(.22+R()*.5)*(.45+(1-u)*1.1),y,0])}P[N]=[0,.05,0];
  const pinta=(L,w,e)=>{cinta(L,w*6,w*6*e,pos,col,ix,[.18,.30,.62]);cinta(L.map(p=>[p[0],p[1],-.02]),w*1.7,w*1.7*e,pos,col,ix,[.75,.88,1]);cinta(L.map(p=>[p[0],p[1],-.04]),w,w*e,pos,col,ix,[1,1,1])};
  pinta(P,.17,.8);for(const i of[4,7,10,12]){const s=R()<.5?-1:1,Q=[P[i].slice()];for(let j=1;j<5;j++)Q.push([Q[j-1][0]+s*(.15+R()*.75)*(1.3-i*.06),Q[j-1][1]-(.35+R()*.8)*(1.5-i*.09),0]);pinta(Q,.08,.15)}
  const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(ix);return g};
 const GS=[rayoG(),rayoG(),rayoG()],rayoM=()=>new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide});
 const lona=f=>{const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d");g.translate(128,128);f(g);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
 const avisoT=lona(g=>{g.beginPath();g.arc(0,0,112,0,7);g.fillStyle="#0b1a4acc";g.fill();g.lineWidth=20;g.strokeStyle="#0b1a4a";g.stroke();g.lineWidth=12;g.strokeStyle="#8fe6ff";g.stroke();
  g.beginPath();for(const[x,y]of[[18,-78],[-44,12],[-6,12],[-20,80],[46,-18],[8,-18]])g.lineTo(x,y);g.closePath();g.lineJoin="round";g.lineWidth=14;g.strokeStyle="#0b1a4a";g.stroke();g.fillStyle="#ffe23a";g.fill()});
 const quemaT=lona(g=>{const r=g.createRadialGradient(0,0,6,0,0,120);r.addColorStop(0,"#120c0aee");r.addColorStop(.5,"#1c1410aa");r.addColorStop(1,"#1c141000");g.fillStyle=r;g.fillRect(-128,-128,256,256);g.strokeStyle="#0c0806dd";g.lineWidth=6;for(let i=0;i<8;i++){const a=i*.785;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a+.2)*50,Math.sin(a+.2)*50);g.lineTo(Math.cos(a)*112,Math.sin(a)*112);g.stroke()}});
 const luzT=lona(g=>{const r=g.createRadialGradient(0,0,4,0,0,126);r.addColorStop(0,"#ffffff");r.addColorStop(.3,"#a8dcff");r.addColorStop(1,"#00000000");g.fillStyle=r;g.fillRect(-128,-128,256,256)});
 const piso=(w,m)=>{const x=new T.Mesh(new T.PlaneGeometry(w,w).rotateX(-Math.PI/2),m);x.rotation.y=Math.PI;return x},cal=(map,o)=>new T.MeshBasicMaterial(Object.assign({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3},o));
 const avisoM=cal(avisoT,{fog:false}),quemaM=cal(quemaT);
 mkp("hrayo",4,()=>{const g=G(),a=piso(2.5,avisoM),q=piso(2.8,quemaM),l=piso(5,cal(luzT,{blending:T.AdditiveBlending,fog:false})),b=new T.Mesh(GS[0],rayoM());a.position.y=.12;q.position.y=.10;l.position.y=.14;b.renderOrder=7;b.frustumCulled=false;g.add(a,q,l,b);g.userData={a,q,l,b};return g},0,-1);
 const lejos=new T.Mesh(GS[1],rayoM());lejos.frustumCulled=false;lejos.visible=false;sc.add(lejos);
 /* brillo del rayo en el tiempo: golpe, parpadeo y se apaga */
 const brillo=t=>t<.08?1:t<.13?.25:t<.24?.9:Math.max(0,1-(t-.24)/.16)*.8;

 const trueno=(cerca)=>{const S=window.drSfx||{},v=cerca?1:.45;try{if(cerca){S.aire&&S.aire(5200,700,.16,.22,.6);S.golpe&&S.golpe(160,34,.9,.30,"triangle")}S.aire&&S.aire(cerca?420:190,55,cerca?1.5:1.9,.20*v,.5);S.golpe&&S.golpe(62,30,1.3,.16*v,"sine")}catch(e){}};
 let lejosT=9,truT=0,ult=-9,cd=2.5,avisado=false;
 const destella=f=>{const n=performance.now()/1000;if(n-ult<1.2)return false;ult=n;flash=f;return true};/* nunca dos destellos seguidos: cuida la vista */
 window.drRayoLejos=()=>{if(performance.now()/1000-ult<2.6||!destella(.12))return;lejosT=0;truT=.7;lejos.geometry=GS[Math.floor(R()*3)];lejos.position.set((R()<.5?-1:1)*(8+R()*34),8,135);lejos.scale.set(2.6,2.5,1)};

 /* ---------- dónde cae: siempre ENTRE dos filas de obstáculos. Ningún carril tiene nada desde 0,45 s antes del golpe hasta 0,25 s después,
    así que siempre se alcanza a pasar a un carril sin rayo, aunque sean dos cambios seguidos ---------- */
 const hueco=z0=>{const a=Math.max(7,speed*.45),b=Math.max(4,speed*.25),Z=[];for(const o of all)if(o.on&&(o.y1>0||(o.k&&o.k[0]==="h"))&&o.z>0)Z.push(o.z);
  for(let z=z0;z<z0+Math.max(14,speed*.8);z+=1)if(!Z.some(v=>v>z-a&&v<z+b))return z;return 0};
 function lanza(){const n=NIV[(window.drDifNow&&window.drDifNow())||"easy"]||NIV.easy,z=hueco(Math.max(20,speed*n[0]));if(!z)return false;
  const A=window.drAzar,a=A("rayo1")<.65?lane:Math.floor(A("rayo2")*3),L=[a];if(A("rayo3")<n[2])L.push((a+1+Math.floor(A("rayo4")*2))%3);/* a lo más dos: queda uno libre */
  for(const l of L){const o=put2("hrayo",l,z,0);if(!o)continue;o.t=-1;o.z0=z;const u=o.m.userData;u.a.visible=true;u.q.visible=u.l.visible=u.b.visible=false;u.b.geometry=GS[Math.floor(R()*3)]}
  const S=window.drSfx||{};S.nota&&(S.nota(1250,.09,.06,"square"),S.nota(1250,.09,.06,"square",.16));C.lanzados++;
  if(!avisado){avisado=true;toast("⚡ ¡Rayos! Sal del círculo antes de que caiga",2.8)}return true}
 function cae(o){const u=o.m.userData;o.t=0;u.a.visible=false;u.q.visible=u.l.visible=u.b.visible=true;destella(.13);shake=Math.max(shake,.2);trueno(true);vib([30,30,70]);
  const F=window.drFx2;if(F&&F.estalla)F.estalla(o.x,.4,o.z,"#bfeaff",18,6);C.caidos++;
  let v=0;try{v=window.drPrueba.vuelo()}catch(e){}if(Math.abs(o.x-px)<1.15&&v<=0){C.golpes++;hurt(null,"un rayo|sal del círculo ⚡")}}

 const C=window.drClima={NIV,lanzados:0,caidos:0,golpes:0,lanza,forzar:t=>{wxType=t;wxNext=t?25:40},est:()=>({wxType,wxK,wxNext})};
 const _ft=window.drFrameTick;window.drFrameTick=function(dt){_ft&&_ft(dt);try{
  const real=dt/(window.drTS||1);
  for(const o of pools.hrayo){if(!o.on)continue;const u=o.m.userData;
   if(o.t<0){const c=1-Math.max(0,Math.min(1,o.z/o.z0));u.a.scale.setScalar((1.12-.12*c)*(1+.09*Math.sin(clock*(10+16*c))));const F=window.drFx2;if(F&&F.chispa&&R()<dt*(8+26*c))F.chispa(o.x+(R()-.5)*1.8,.2,o.z+(R()-.5)*1.6,0,3+R()*3,0,"#a8e6ff",.35);if(o.z<=1.1&&state==="play")cae(o)}
   else{o.t+=real;const b=brillo(o.t);u.b.visible=u.l.visible=b>.01;u.b.material.color.setScalar(b);u.l.material.color.setScalar(b*.9)}}
  if(state!=="play"||paused||!solo()||wxType!==2||wxK<.7||wxNext<2||jefe()||dist<150)return;
  const V=window.drVanguardia,va=V&&V.estado&&[].concat(V.estado().activas).some(Boolean),r=window.drMundos&&window.drMundos.reg;if(va||(r&&r.fase>0&&(window.drPos|0)<2))return;
  cd-=real;if(cd<=0)cd=lanza()?(NIV[window.drDifNow()]||NIV.easy)[1]*(.8+window.drAzar("rayo5")*.5):.2;
 }catch(e){if(!window._drCliErr){window._drCliErr=1;console.warn("clima",e)}}};
 let tv=performance.now();
 const _fx=window.drFxCam;window.drFxCam=function(dt){_fx&&_fx(dt);const n=performance.now(),d=Math.min(.1,(n-tv)/1000);tv=n;const on=wxK>.02&&!inMenu;gotas.visible=salpica.visible=on;
  if(on){U.t.value=(U.t.value+(paused?0:d))%600;U.k.value=wxK;U.cx.value=cam.position.x;U.v.value=state==="play"&&!paused?speed:0}
  if(truT>0&&(truT-=d)<=0)trueno(false);
  if(lejosT<1){lejosT+=d;const b=brillo(lejosT);lejos.visible=b>.01;lejos.material.color.setScalar(b)}};
})();
