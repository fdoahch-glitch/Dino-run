/* ===== VIVEZA DE HORNITOS (28-dic): color, relieve de cerros y suelo, y partículas suaves =====
   Muestra aprobada por el dueño: antes-y-despues-hornitos.jpg.
   - color: lo aplica el último paso de imagen que el juego ya hacía (patch.py, paso 81: uViv). Aquí solo se enciende en Hornitos. El cielo no cambia.
   - relieve: viene horneado en las texturas de camino, pasto y roca (mundo5/blender/relieve.py). Aquí no hay nada que calcular.
   - partículas: polvo dorado, pavesas y pétalos de añañuca; 1 dibujo, todo el movimiento en el shader. Los pétalos y pavesas solo vuelan fuera
     de los tres carriles, para no confundirse con premios ni obstáculos. Se apagan con el mismo ajuste automático de comun/detalle.js (drM5.det.nivel). */
(()=>{const M=window.drM5;if(!M)return;const V=M.viv={},UC=window.drVivU||(window.drVivU={value:0}),LARGO=46,N=120;let FX=null,av=0,V2=null;
let s=11;const rn=()=>(s=(s*16807)%2147483647)/2147483647;/* azar propio: no mueve la serie del juego ni la del duelo */
V.build=(T,root)=>{
 const P=new Float32Array(N*3),Q=new Float32Array(N*4);
 for(let i=0;i<N;i++){const k=i<70?0:i<92?1:2,x=k?(rn()<.5?-1:1)*(4.2+rn()*7):(rn()-.5)*20;/* k: 0 polvo, 1 pavesa, 2 pétalo */
  P.set([x,.4+rn()*(k===1?3.4:4.6),rn()*LARGO],i*3);Q.set([k,rn(),k===0?.09+rn()*.08:k===1?.10+rn()*.07:.17+rn()*.09,.6+rn()*.4],i*4)}
 const g=new T.BufferGeometry;g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("aQ",new T.BufferAttribute(Q,4));
 FX=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uE:{value:600},uT:{value:0},uD:{value:0},uL:{value:1}},
  vertexShader:"attribute vec4 aQ;uniform float uE,uT,uD;varying vec4 vQ;varying float vF;void main(){vec3 transformed=position;float z=mod(position.z-uD,"+LARGO+".);transformed.z=z-3.;transformed.x+=sin(uT*.8+aQ.y*40.)*.4;transformed.y+=sin(uT*.6+aQ.y*23.)*.25;\n#include <project_vertex>\ngl_PointSize=clamp(aQ.z*uE/max(1.,-mvPosition.z),1.,40.);vQ=aQ;vF=smoothstep("+LARGO+".,"+(LARGO-8)+".,z);}",
  fragmentShader:"uniform float uL,uT;varying vec4 vQ;varying float vF;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);vec4 c;if(vQ.x<.5){float a=max(0.,1.-d);a*=a*vQ.w;c=vec4(vec3(.62,.53,.32)*a*uL,a*.12);}else if(vQ.x<1.5){float k=max(0.,1.-d),a=(k*k*.6+smoothstep(.34,.2,d))*vQ.w*.8;c=vec4(vec3(1.,.40+.35*smoothstep(.3,.0,d),.07)*a,a*.55);}else{float t=vQ.y*6.283+uT*1.4*(vQ.w-.3),s=sin(t),o=cos(t);p=mat2(o,-s,s,o)*p;p.y*=1.9+sin(t*3.)*.7;float a=smoothstep(1.,.86,length(p)+.25*p.x)*.85;c=vec4(mix(vec3(.95,.24,.06),vec3(1.,.62,.16),vQ.w*(.5+.5*p.x))*a*uL,a);}gl_FragColor=c*vF;}"}));
 FX.frustumCulled=false;FX.renderOrder=6;FX.userData.m5=1;root.add(FX)};
V.step=ds=>{av=(av+ds)%LARGO};
V.dibuja=(g,R,c)=>{const u=FX.material.uniforms,b=g.sc.background;FX.visible=!M.det||M.det.nivel>1;u.uD.value=av;u.uT.value=performance.now()/1000%6283;u.uE.value=R.getDrawingBufferSize(V2||(V2=new g.T.Vector2())).y/(2*Math.tan(c.fov*Math.PI/360));
 u.uL.value=b&&b.isColor?Math.max(.22,Math.min(1,(b.r+b.g+b.b)/2)):1};
V.color=on=>{UC.value=on?1:0};
})();
