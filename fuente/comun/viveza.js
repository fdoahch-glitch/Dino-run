/* ===== VIVEZA DE LOS 5 MUNDOS (28-dic): color, relieve y partículas suaves =====
   El dueño aprobó la muestra de Hornitos y pidió llevarla a todos. Cada mundo tiene lo suyo en la tabla MUNDOS.
   - color: lo aplica el último paso de imagen que el juego ya hacía (patch.py, paso 81: uViv = fuerza). Aquí se enciende según el mundo. El cielo no cambia.
   - relieve: viene horneado en las texturas de camino, suelo y roca (comun/blender/relieve.py). Aquí no hay nada que calcular.
   - partículas: polvo, chispas y hojas o pétalos del lugar; 1 dibujo, todo el movimiento en el shader. Las chispas y las hojas solo vuelan fuera
     de los tres carriles, para no confundirse con premios ni obstáculos. Se apagan con el ajuste automático de comun/detalle.js (det.nivel).
   Se cuelga de los avisos build / step / dibuja que cada mundo ya le da a detalle.js. */
(()=>{const UC=window.drVivU||(window.drVivU={value:0}),LARGO=46,N=120;
/* f = fuerza del color · polvo, chispa y hoja (dos tonos) en luz lineal · brilla = la chispa da luz propia y no se oscurece de noche */
const MUNDOS={
 /* pavesas de lava y pétalos de añañuca */
 drM5:{f:1,polvo:[.62,.53,.32],chispa:[.95,.42,.05],brilla:1,hoja:[[.95,.24,.06],[1,.62,.16]]},
 /* arena dorada y pétalos fucsia de pata de guanaco */
 drM3:{f:.5,polvo:[.70,.50,.26],chispa:[.95,.66,.28],hoja:[[.70,.04,.26],[.95,.30,.52]]},
 /* polen de araucaria y hojitas secas (sin flores: aún no había) */
 drM4:{f:.8,polvo:[.50,.54,.34],chispa:[.62,.72,.24],hoja:[[.30,.17,.05],[.52,.46,.14]]},
 /* gotas de mar y pétalos amarillos de duna */
 drM6:{f:.8,polvo:[.55,.62,.66],chispa:[.45,.68,.85],hoja:[[.85,.46,.03],[1,.78,.22]]},
 /* hojas de lenga en otoño */
 drM7:{f:.7,polvo:[.56,.48,.38],chispa:[.80,.42,.10],hoja:[[.62,.06,.02],[.95,.42,.05]]}};
for(const id in MUNDOS){const M=window[id];if(M&&M.det)viveza(M,MUNDOS[id])}
function viveza(M,C){const D=M.det,b0=D.build,s0=D.step,d0=D.dibuja;let FX=null,av=0,V2=null;
let s=11;const rn=()=>(s=(s*16807)%2147483647)/2147483647;/* azar propio: no mueve la serie del juego ni la del duelo */
D.build=(T,root)=>{b0(T,root);
 const P=new Float32Array(N*3),Q=new Float32Array(N*4),v=a=>({value:new T.Vector3(...a)});
 for(let i=0;i<N;i++){const k=i<70?0:i<92?1:2,x=k?(rn()<.5?-1:1)*(4.2+rn()*7):(rn()-.5)*20;/* k: 0 polvo, 1 chispa, 2 hoja */
  P.set([x,.4+rn()*(k===1?3.4:4.6),rn()*LARGO],i*3);Q.set([k,rn(),k===0?.09+rn()*.08:k===1?.10+rn()*.07:.17+rn()*.09,.6+rn()*.4],i*4)}
 const g=new T.BufferGeometry;g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("aQ",new T.BufferAttribute(Q,4));
 FX=M.vivFX=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  uniforms:{uE:{value:600},uT:{value:0},uD:{value:0},uL:{value:1},uB:{value:1},uP:v(C.polvo),uC:v(C.chispa),uH:v(C.hoja[0]),uK:v(C.hoja[1])},
  vertexShader:"attribute vec4 aQ;uniform float uE,uT,uD;varying vec4 vQ;varying float vF;void main(){vec3 transformed=position;float z=mod(position.z-uD,"+LARGO+".);transformed.z=z-3.;transformed.x+=sin(uT*.8+aQ.y*40.)*.4;transformed.y+=sin(uT*.6+aQ.y*23.)*.25;\n#include <project_vertex>\ngl_PointSize=clamp(aQ.z*uE/max(1.,-mvPosition.z),1.,40.);vQ=aQ;vF=smoothstep("+LARGO+".,"+(LARGO-8)+".,z);}",
  fragmentShader:"uniform float uL,uT,uB;uniform vec3 uP,uC,uH,uK;varying vec4 vQ;varying float vF;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);vec4 c;if(vQ.x<.5){float a=max(0.,1.-d);a*=a*vQ.w;c=vec4(uP*a*uL,a*.12);}else if(vQ.x<1.5){float k=max(0.,1.-d),a=(k*k*.6+smoothstep(.34,.2,d))*vQ.w*.8;c=vec4((uC+vec3(.1,.3,.05)*smoothstep(.3,.0,d))*a*uB,a*.55);}else{float t=vQ.y*6.283+uT*1.4*(vQ.w-.3),s=sin(t),o=cos(t);p=mat2(o,-s,s,o)*p;p.y*=1.9+sin(t*3.)*.7;float a=smoothstep(1.,.86,length(p)+.25*p.x)*.85;c=vec4(mix(uH,uK,vQ.w*(.5+.5*p.x))*a*uL,a);}gl_FragColor=c*vF;}"}));
 FX.frustumCulled=false;FX.renderOrder=6;for(const k of["m3","m4","m5","m6"])if(root.userData[k])FX.userData[k]=1;root.add(FX)};
D.step=(g,ds,dt)=>{s0(g,ds,dt);av=(av+ds)%LARGO};
D.dibuja=(g,R,c)=>{d0(g,R,c);const u=FX.material.uniforms,b=g.sc.background;FX.visible=D.nivel>1;u.uD.value=av;u.uT.value=performance.now()/1000%6283;u.uE.value=R.getDrawingBufferSize(V2||(V2=new g.T.Vector2())).y/(2*Math.tan(c.fov*Math.PI/360));
 u.uL.value=b&&b.isColor?Math.max(.22,Math.min(1,(b.r+b.g+b.b)/2)):1;u.uB.value=C.brilla?1:u.uL.value}}
/* después de dibujar la escena se elige la fuerza del color para el último paso de imagen; sin mundo a la vista, cero */
const iv=setInterval(()=>{const R=window.drR;if(!R||!window.drGet)return;clearInterval(iv);const r0=R.render;
 R.render=function(sc,c){const r=r0.call(this,sc,c);if(sc===drGet().sc){let f=0;for(const id in MUNDOS)if(window[id]&&window[id].on)f=MUNDOS[id].f;UC.value=f}return r}},300);
})();
