/* ===== INICIO JURÁSICO (26-dic, diseño aprobado por el dueño) =====
   Paisaje, roca, portal, lajas y botones modelados en Blender. El paisaje se pinta por capas con la misma cámara de Blender,
   proyectadas sobre planos con profundidad real, así la cámara puede avanzar. Alan, los dinosaurios, la ropa y los cofres son los del juego.
   El dibujante 3D (R) vive solo en los menús: al cruzar el portal se suelta, para que la carrera tenga toda la memoria y los 60 FPS. */
import * as T from "three";
import {abre, cierra, conecta, precarga, S as ES, refresca} from "./pantallas.js";
import {creaCofre} from "./cofre.js";
import {creaPuente} from "./puente.js";
import {alJuego} from "./datos.js";
const leer = id => new Promise((ok, mal) => { const e = document.getElementById(id), G = window.GLTFLoaderLocal || window.DR_GLTFLoader; if (!e || !G) return mal(new Error("falta " + id)); new G().parse(window.drB64(e.textContent.trim()).buffer, "", ok, mal) });
const $ = s => document.querySelector(s), marco = $("#j-marco"), ui = $("#j-ui"), luz = $("#j-luz"), quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }, mez = (a, b, k) => a + (b - a) * k;
const rebote = x => { x = cl(x); const c = 1.5; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2 };

let R = null;
const FOV = 27, ASP = .62, PZ = -12;                     // cámara y lugar del portal, iguales que en Blender
const cam = new T.PerspectiveCamera(FOV, .45, .1, 900), cam0 = new T.PerspectiveCamera(FOV, ASP, .1, 900);
cam0.position.set(0, 1.55, 5.2); cam0.lookAt(0, 1, 0); cam0.updateMatrixWorld(); cam0.updateProjectionMatrix();
const PV0 = new T.Matrix4().multiplyMatrices(cam0.projectionMatrix, cam0.matrixWorldInverse);

/* ---------- carga ---------- */
const tl = new T.TextureLoader();
const tex = (u, flip = true) => tl.loadAsync(u).then(t => { t.colorSpace = T.SRGBColorSpace; t.flipY = flip; t.anisotropy = 4; return t });
const glb = async u => { const b = await (await fetch(u)).arrayBuffer(); return new Promise((ok, mal) => new (window.GLTFLoaderLocal || window.DR_GLTFLoader)().parse(b, "", ok, mal)) };

const U = {uT: {value: 0}, uPV: {value: PV0}, uE: {value: 0}, uP: {value: 0}};   // uE: energía del portal, uP: portal sobre el agua
/* ruido del agua, el viento y el portal: antes se calculaba punto por punto (4 fórmulas por muestra, hasta 12 muestras por píxel); ahora los mismos
   valores están en una textura de 256 × 256 y cada muestra es una sola lectura. Mismo dibujo, mucho menos trabajo para la GPU */
const NR = 256, uN = {value: (() => { const f = x => x - Math.floor(x), d = new Uint16Array(NR * NR); for (let y = 0; y < NR; y++) for (let x = 0; x < NR; x++) { let a = f(x * 123.34), b = f(y * 456.21); const k = a * (a + 45.32) + b * (b + 45.32); a += k; b += k; d[y * NR + x] = T.DataUtils.toHalfFloat(f(a * b)) } const t = new T.DataTexture(d, NR, NR, T.RedFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t })()};
U.uN = uN;
const RUIDO = `uniform sampler2D uN;
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uN,(mod(i,${NR}.)+f+.5)/${NR}.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;

/* ---------- escenas ---------- */
const fondo = new T.Scene(), esc = new T.Scene(), delante = new T.Scene();
const cielo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {uY: {value: 0}},
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader: `varying vec2 v;uniform float uY;void main(){float y=v.y+uY;vec3 c=mix(vec3(1.,.93,.74),vec3(.60,.86,1.),smoothstep(.60,.76,y));c=mix(c,vec3(.13,.52,.94),smoothstep(.72,1.05,y));gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
#include <colorspace_fragment>
}`}));
cielo.frustumCulled = false; cielo.renderOrder = -9; fondo.add(cielo);

/* una capa pintada en Blender, proyectada desde la cámara original sobre su plano */
/* solo se dibuja la parte de cada capa que tiene pintura: el resto era transparente y la GPU lo calculaba igual (entre 56 % y 97 % de cada capa).
   La imagen se divide en celdas; las que tienen algo pintado (más una de margen, por el vaivén del viento y del agua) se llevan al plano de la capa */
const COL = 24, FIL = 40, vt = new T.Vector4;
function recorta(t, o, w, h) {
  const n = 6, c = document.createElement("canvas"); c.width = COL * n; c.height = FIL * n; const x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(t.image, 0, 0, c.width, c.height); const D = x.getImageData(0, 0, c.width, c.height).data, hay = new Uint8Array(COL * FIL), P = [];
  for (let i = 0; i < c.width * c.height; i++) if (D[i * 4 + 3]) hay[(FIL - 1 - (i / c.width / n | 0)) * COL + (i % c.width / n | 0)] = 1;
  o.updateMatrixWorld(true); const M = new T.Matrix4().multiplyMatrices(PV0, o.matrixWorld), esq = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => { vt.set(a, b, 0, 1).applyMatrix4(M); return [a, b, vt.x, vt.y, vt.w] });
  const corta = (L, f) => { const R = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], p = f(a), q = f(b); if (p >= 0) R.push(a); if (p >= 0 !== q >= 0) { const k = p / (p - q); R.push(a.map((v, j) => v + (b[j] - v) * k)) } } return R };
  for (let j = 0; j < FIL; j++) {
    const v0 = j / FIL * 2 - 1, v1 = (j + 1) / FIL * 2 - 1, fila = corta(corta(corta(esq, p => p[4] - .05), p => p[3] - v0 * p[4]), p => v1 * p[4] - p[3]); if (fila.length < 3) continue;
    for (let i = 0; i < COL; i++) {
      let si = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (i + a >= 0 && i + a < COL && j + b >= 0 && j + b < FIL) si |= hay[(j + b) * COL + i + a]; if (!si) continue;
      const u0 = i / COL * 2 - 1, u1 = (i + 1) / COL * 2 - 1, q = corta(corta(fila, p => p[2] - u0 * p[4]), p => u1 * p[4] - p[2]); for (let k = 1; k < q.length - 1; k++) for (const e of [q[0], q[k], q[k + 1]]) P.push(Math.round(e[0] * 4096) / 4096, Math.round(e[1] * 4096) / 4096, 0);
    }
  }
  if (!P.length) return; const g = new T.BufferGeometry; g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); o.geometry.dispose(); o.geometry = g;
}
function capa(t, w, h, pos, plano, orden, extra = "", decl = "", esce = fondo) {
  const m = new T.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, uniforms: {...U, map: {value: t}},
    vertexShader: "varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `uniform sampler2D map;uniform mat4 uPV;uniform float uT,uE,uP;varying vec3 vW;${RUIDO}${decl}
void main(){vec4 q=uPV*vec4(vW,1.);vec2 u=q.xy/q.w*.5+.5;if(q.w<0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)discard;vec4 c;${extra || "c=texture2D(map,u);"}
gl_FragColor=c;
#include <colorspace_fragment>
}`});
  m.blending = T.NormalBlending;
  const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(...pos); if (plano) o.rotation.x = -Math.PI / 2; o.renderOrder = orden; o.frustumCulled = false; esce.add(o); try { recorta(t, o, w, h) } catch (e) { console.warn("capa entera", e) } return o;
}

/* objetos horneados en Blender: textura con sol + textura con la luz del portal */
const matH = (a, b) => new T.ShaderMaterial({uniforms: {a: {value: a}, b: {value: b}, k: {value: 0}, al: {value: 1}, ag: {value: 0}, so: {value: new T.Vector4(0, 0, 1, 0)}},
  vertexShader: "varying vec2 v;varying vec3 w;void main(){v=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
  fragmentShader: `uniform sampler2D a,b;uniform float k,al,ag;uniform vec4 so;varying vec2 v;varying vec3 w;void main(){vec3 c=pow(texture2D(a,v).rgb,vec3(1.18))*(.92-.25*min(k,1.))+texture2D(b,v).rgb*k;
float sd=length((w.xz-so.xy)*vec2(1.,1.5))/so.z;c*=1.-so.w*(.55*smoothstep(1.,.25,sd)+.35*smoothstep(.6,.1,sd))*smoothstep(.3,.45,w.y);   // sombra de Alan pegada a la roca
c=mix(c,c*vec3(.35,.62,.66),ag*(1.-smoothstep(.05,.5,w.y)));gl_FragColor=vec4(c,al);
#include <colorspace_fragment>
}`});

/* ---------- portal: remolino ---------- */
const forma = new T.Shape(); { const r = 1.0, y0 = .12, yc = 1.62; forma.moveTo(-r, y0); forma.lineTo(r, y0); forma.lineTo(r, yc); forma.absarc(0, yc, r, 0, Math.PI, false); forma.lineTo(-r, y0) }
const PU = {uN, uT: U.uT, uO: {value: 0}, uH: {value: 0}};
const energia = new T.Mesh(new T.ShapeGeometry(forma, 40), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: PU,
  vertexShader: "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `uniform float uT,uO,uH;varying vec2 v;${RUIDO}
void main(){vec2 p=v-vec2(0.,1.45);p.y*=.82;float r=length(p),a=atan(p.y,p.x);
 float tw=a+2.6/(r+.32)+uT*1.5;                                   // remolino
 float br=.5+.5*sin(tw*3.+fb(p*3.+uT*.5)*3.2);float hi=pow(.5+.5*sin(tw*5.-r*7.+uT*2.+fb(p*5.-uT)*4.),3.);
 vec3 na=vec3(1.,.50,.10),or=vec3(1.,.80,.22),tu=vec3(.10,.86,.82),ve=vec3(.42,.90,.24),ma=vec3(.98,.32,.62);
 vec3 c=mix(tu,ve,smoothstep(.2,.8,fb(vec2(cos(tw),sin(tw))*1.3+vec2(r*2.-uT,4.))));c=mix(c,na,smoothstep(.35,.75,br));c=mix(c,ma,smoothstep(.62,1.,fb(vec2(cos(tw+1.),sin(tw+1.))*1.7+vec2(9.,r*2.+uT*.7)))*.8);c=mix(c,or,hi*.75);
 c=mix(c,vec3(1.,.97,.82),smoothstep(.62,.0,r)*.95);c+=vec3(1.,.95,.7)*hi*.35*smoothstep(1.3,.4,r);
 float ap=uO*1.75,al=smoothstep(ap,ap-.16,r+.10*sin(a*7.+uT*9.)*(1.-uO));float bo=smoothstep(.22,.0,abs(r-ap+.08))*(1.-smoothstep(.8,1.,uO));c+=vec3(1.,.9,.5)*bo*2.;
 c=mix(c,vec3(1.,.98,.88),uH);gl_FragColor=vec4(pow(c,vec3(1.9)),al);
#include <colorspace_fragment>
}`}));
energia.position.z = .02;
/* rayos y halo detrás y delante del arco */
const halo = (w, h, k) => new T.Mesh(new T.CircleGeometry(w / 2, 48), new T.ShaderMaterial({transparent: true, depthWrite: false, depthTest: k > 0, blending: T.AdditiveBlending, uniforms: {uN, uT: U.uT, uE: U.uE},
  vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `uniform float uT,uE;varying vec2 v;${RUIDO}void main(){float r=length(v),a=atan(v.y,v.x);
 float ra=pow(vn(vec2(cos(a),sin(a))*3.2+uT*.3)*vn(vec2(cos(a),sin(a))*5.6-uT*.35+9.),.9)*2.;float d=smoothstep(1.,.1,r);
 vec3 c=mix(vec3(1.,.62,.18),vec3(.25,.95,.85),smoothstep(.2,.9,vn(vec2(cos(a),sin(a))*1.6+uT*.3)));float g=(d*d*${k > 0 ? ".07" : ".34"}+ra*d*${k > 0 ? ".04" : ".42"})*uE;gl_FragColor=vec4(c*g,g);
#include <colorspace_fragment>
}`}));

/* ---------- partículas ---------- */
const NP = 420, pg = new T.BufferGeometry, pP = new Float32Array(NP * 3), pC = new Float32Array(NP * 4), pS = new Float32Array(NP * 2), parts = [];
for (const [n, a, k] of [["position", pP, 3], ["col", pC, 4], ["tam", pS, 2]]) pg.setAttribute(n, new T.BufferAttribute(a, k).setUsage(T.DynamicDrawUsage));
const pU = {uE: {value: 600}};
const puntos = new T.Points(pg, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: pU,
  vertexShader: "attribute vec4 col;attribute vec2 tam;uniform float uE;varying vec4 c;varying float t;void main(){c=col;t=tam.y;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(tam.x*uE/-q.z,420.);}",
  fragmentShader: `varying vec4 c;varying float t;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a;vec3 k=c.rgb;
 if(t<.5){a=smoothstep(1.,.1,r)*.75;k*=.88+.22*(-p.y);}                                              // polvo
 else if(t<1.5){a=smoothstep(1.,.75,r);k+=.35*smoothstep(.5,.0,length(p+vec2(.3,.35)));}              // gota
 else{float s=max(0.,1.-abs(p.x)*5.-abs(p.y)*.95)+max(0.,1.-abs(p.y)*5.-abs(p.x)*.95);a=min(1.,s+smoothstep(.55,.0,r));k+=.5*smoothstep(.4,.0,r);}   // chispa
 if(a*c.a<.01)discard;gl_FragColor=vec4(k,a*c.a);
#include <colorspace_fragment>
}`}));
puntos.frustumCulled = false; puntos.renderOrder = 20; esc.add(puntos);
const col = (...h) => h.map(x => new T.Color(x)), POLVO = col("#e8c48d", "#f7dfb0", "#cfa264"), AGUA = col("#c9f6ff", "#8fe4f5", "#ffffff"), CHISPA = col("#ffd13a", "#ff8a2a", "#3fe0d0", "#a6ee4e", "#ff7ab8"), az = (a, b) => a + Math.random() * (b - a);
function echa(n, tipo, f) { for (let i = 0; i < n && parts.length < NP; i++) { const p = {t: 0, tipo, c: (tipo < 1 ? POLVO : tipo < 2 ? AGUA : CHISPA)[Math.random() * (tipo < 2 ? 3 : 5) | 0], g: tipo < 1 ? -.3 : tipo < 2 ? -7 : -.6, r: 1, ...f(i)}; parts.push(p) } }
function mueve(dt) {
  let n = 0; for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.d) { parts.splice(i, 1); continue } p.vy += p.g * dt; const f = Math.exp(-dt * (p.f || 0)); p.vx *= f; p.vz *= f; if (p.f) p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt }
  for (const p of parts) { const k = p.t / p.d; pP.set([p.x, p.y, p.z], n * 3); pC.set([p.c.r, p.c.g, p.c.b, (1 - k) ** .8 * suave(0, .08, k + .01) * p.r], n * 4); pS.set([p.s * (p.tipo < 1 ? .6 + 1.3 * k : p.tipo > 1 ? 1 - .6 * k : 1), p.tipo], n * 2); n++ }
  pg.setDrawRange(0, n); for (const k of ["position", "col", "tam"]) pg.attributes[k].needsUpdate = true;
}
/* mariposas de luz: vida en reposo */
const polen = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(Array.from({length: 90}, (_, i) => i % 3 === 0 ? az(-1.6, 1.6) : i % 3 === 1 ? az(.1, 2.2) : az(-6, 2))), 3)),
  new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uT: U.uT, uE: pU.uE}, vertexShader: "uniform float uT,uE;varying float a;void main(){vec3 p=position;float s=p.x*17.+p.y*9.;p+=vec3(sin(uT*.5+s),sin(uT*.7+s*2.)*.5,cos(uT*.4+s))*.18;a=.35+.65*pow(.5+.5*sin(uT*1.7+s*3.),2.);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=.055*uE/-q.z;}",
    fragmentShader: "varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.0,d);gl_FragColor=vec4(vec3(1.,.92,.5)*k*k*a,1.);}"}));
polen.frustumCulled = false; esc.add(polen);

/* ---------- Alan ---------- */
const hemi = new T.HemisphereLight(0xfff0d8, 0x7a9a44, 1.3), sol = new T.DirectionalLight(0xffe6bd, 2.6), contra = new T.DirectionalLight(0xffd0a0, 1.0), lp = new T.PointLight(0xffa040, 0, 30, 1.2);
sol.position.set(-2, 2.8, 3); contra.position.set(3, 1.5, -2); lp.position.set(0, 1.7, PZ + 1); esc.add(hemi, sol, contra, lp);
const A = {g: new T.Group, w: 0};
function sombra() { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(45,22,4,.88)"); g.addColorStop(.5, "rgba(45,22,4,.5)"); g.addColorStop(1, "rgba(45,22,4,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4})); m.renderOrder = 2; return m }
A.som = sombra();
/* calentamiento antes de la carrera: siempre de frente a la cámara. Se suma a las poses de gestos.js (mismas unidades: grados) */
const RUTINA = [["saluda", 2.8], ["quieto", .9], ["alcanza", 2.4], ["estira", 3.2], ["cuadriceps", 3.6], ["quieto", .5], ["sentadilla", 3.3], ["trotaJ", 2.4], ["skipping", 3.4], ["quieto", .8], ["salta", 1.84], ["listo", 1.6]];
{ const Q = window.drGestos.poses, S = Math.sin, C = Math.cos, R = Math.PI / 180;
  const br = (o, l, b, a, c, s, d = .3) => { const g = l === "L" ? 1 : -1; o["w" + l] = 1; o["d" + l] = d; o[l + "_Upperarm"] = [-a, 0, -g * b]; o[l + "_Forearm"] = [0, -g * c, g * s]; o[l + "_Hand"] = [0, 0, 0]; o[l + "_Clavicle"] = [0, 0, -g * Math.max(-16, Math.min(6, b * .1))] };
  const pi = (o, l, th, ca, z = 0) => { o[l + "_Thigh"] = [-th, 0, z]; o[l + "_Calf"] = [ca, 0, 0]; o[l + "_Foot"] = [th - ca, 0, -z] }, baja = (th, ca) => .157 * (1 - C(th * R)) + .17 * (1 - C((ca - th) * R));
  Q.quieto = (o, t) => { const v = S(t * 2.2); br(o, "L", 66 + v, 4, 12, -6); br(o, "R", 66 + v, 4, 12, -6); o.Spine02 = [-1.5 * v, 0, 0]; o.Head = [2, 0, S(t * 1.1) * 3] };
  Q.saluda = (o, t) => { br(o, "R", 26, 12, 0, 92 + S(t * 9) * 15, 0); br(o, "L", 48, -6, 0, -84, .8); o.Head = [2, 0, -5 + S(t * 4.5) * 3]; o.Spine02 = [0, 0, -3]; o.ya = 1; o.alto = 0 };
  Q.alcanza = (o, t, l, d) => { const e = cl(Math.min(t, d - t) / .5, 0, 1); br(o, "L", -50 - 6 * e, 6, 0, 10, 0); br(o, "R", -50 - 6 * e, 6, 0, 10, 0); o.Spine02 = [-5 * e, 0, 0]; o.Head = [3, 0, S(t * 2) * 4]; for (const k of ["L", "R"]) o[k + "_Foot"] = [20 * e, 0, 0]; o.alto = .026 * e };
  Q.cuadriceps = (o, t, l, d) => { const a = t < d / 2 ? "L" : "R", b = a === "L" ? "R" : "L", g = a === "L" ? 1 : -1; o[a + "_Thigh"] = [6, 0, 0]; o[a + "_Calf"] = [112, 0, 0]; o[a + "_Foot"] = [28, 0, 0]; br(o, a, 62, -34, 0, -14, 1); br(o, b, 8 + S(t * 5) * 3, 6, 0, 8, 0); o.Waist = [0, 0, -g * 3]; o.Head = [2, 0, g * 4] };
  Q.sentadilla = (o, t) => { const k = .5 - .5 * C(t / 1.1 * Math.PI * 2), th = 66 * k, ca = 100 * k; for (const l of ["L", "R"]) pi(o, l, th, ca, l === "L" ? 7 * k : -7 * k); br(o, "L", 66 - 60 * k, 78 * k, 0, 0, .2); br(o, "R", 66 - 60 * k, 78 * k, 0, 0, .2); o.L_Upperarm[1] = -70 * k; o.R_Upperarm[1] = 70 * k; o.L_Upperarm[0] = o.R_Upperarm[0] = 0; o.Spine01 = [14 * k, 0, 0]; o.Head = [-10 * k, 0, 0]; o.ya = 1; o.alto = -baja(th, ca) - .014 * k };
  Q.skipping = (o, t) => { const v = S(t * 10.5), a = v > 0 ? "L" : "R", k = Math.abs(v) ** .7; pi(o, a, 98 * k, 112 * k); const w = v * 34; br(o, "L", 70, -4 - w, 84, 0, 1); br(o, "R", 70, -4 + w, 84, 0, 1); o.Spine01 = [3, v * 6, 0]; o.Head = [2, -v * 4, 0]; o.ya = 1; o.alto = k * .045 };
  Q.trotaJ = (o, t) => { const v = S(t * 9), a = v > 0 ? "L" : "R", k = Math.abs(v); pi(o, a, 44 * k, 84 * k); br(o, "L", 72, -4 - v * 24, 80, 0, 1); br(o, "R", 72, -4 + v * 24, 80, 0, 1); o.Spine01 = [3, v * 5, 0]; o.Head = [2, -v * 4, S(t * 2) * 3]; o.ya = 1; o.alto = k * .022 };
  Q.listo = (o, t) => { const k = Math.abs(S(t * 7)); br(o, "L", 60, 24, 100, 10 + 10 * k, 1); br(o, "R", 60, 24, 100, 10 + 10 * k, 1); pi(o, "L", 14 * k, 26 * k); pi(o, "R", 14 * k, 26 * k); o.Head = [2, 0, S(t * 7) * 4]; o.ya = 1; o.alto = -baja(14 * k, 26 * k) } }
/* pose base: de pie, brazos abajo (antes partía de un cuadro con el brazo en alto) */
function reposo(m) {
  const H = []; m.traverse(b => b.isBone && H.push([b, b.quaternion.clone()])); A.gs.pon("quieto", 99); for (let i = 0; i < 80; i++) { A.gs.pre(); A.gs.post(.05) }
  const tr = H.map(([b]) => new T.QuaternionKeyframeTrack(b.name + ".quaternion", [0, 1], [...b.quaternion.toArray(), ...b.quaternion.toArray()])); A.gs.corta(); H.forEach(([b, q]) => b.quaternion.copy(q)); return new T.AnimationClip("reposo", 1, tr)
}
function preparaAlan(g) {
  const m = g.scene; m.traverse(c => { if (c.isMesh) c.frustumCulled = false }); m.updateMatrixWorld(true);
  A.pr = window.drProbador(m); A.gs = window.drGestos(m, {}); A.m = m; A.g.add(m);
  const mx = A.mx = new T.AnimationMixer(m), cs = n => g.animations.find(x => x.name === n), rc = cs("run");
  rc.tracks = rc.tracks.filter(t => !(/\.position$/.test(t.name) && !/pelvis|hip/i.test(t.name)));      // el juego hace lo mismo: correr sin avance propio
  for (const t of rc.tracks) { if (!/\.position$/.test(t.name)) continue; const v = t.values, n = v.length / 3, D = [0, 1, 2].map(i => v[(n - 1) * 3 + i] - v[i]), L = Math.hypot(...D); if (L < .05) continue; const u = D.map(x => x / L), b = m.getObjectByName(t.name.replace(/\.position$/, "")), r = b.position; for (let q = 0; q < n; q++) { const i = q * 3, p = (v[i] - r.x) * u[0] + (v[i + 1] - r.y) * u[1] + (v[i + 2] - r.z) * u[2]; for (let k = 0; k < 3; k++) v[i + k] -= p * u[k] } }
  A.ch = mx.clipAction(reposo(m)); A.rn = mx.clipAction(rc); A.ch.play(); A.ch.timeScale = 0; A.rn.play(); A.rn.setEffectiveWeight(0); mx.update(0);
}
function mueveAlan(dt, t) {
  if (modo === "inicio") { if (!A.gs.en()) { A.paso = 0; A.gs.pon(...RUTINA[0]) } else if (!A.gs.q.length) { A.paso = (A.paso + 1) % RUTINA.length; A.gs.cola(...RUTINA[A.paso]) } }
  if (pant === "ropero") { A.ch.setEffectiveWeight(0); A.pr.mueve(dt); return }
  if (MO && MO.g.visible) return MO.mueve(dt);
  A.gs.pre(); const w = A.w; A.ch.setEffectiveWeight(1 - w); A.rn.setEffectiveWeight(w); A.mx.update(dt);
  A.gs.post(dt); A.m.position.y = A.gs.alto * .98;
}

const vibra = p => { if (window.drVibra && !window.drVibra.on) return; try { navigator.vibrate && navigator.vibrate(p) } catch (e) {} };
/* ---------- sonido (sintetizado, sin archivos) ---------- */
let ac = null; const mudo = () => !(window.drJ && window.drJ.snd()); const audio = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext); soplo() } ac.resume() } catch (e) {} };
/* el soplo se crea una sola vez: antes cada sonido llenaba el suyo (hasta 77 mil números) en medio de la animación */
let bs = null; const soplo = () => { if (bs) return bs; const n = ac.sampleRate * 2 | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; return bs = b };
function ruido(t0, d, f0, f1, v, q = 1) { if (!ac || mudo()) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + t0; s.buffer = soplo(); s.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .25); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random()); s.stop(t + d) }
function tono(t0, d, f0, f1, v, tipo = "sine") { if (!ac || mudo()) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d) }

/* ---------- línea de tiempo de JUGAR ---------- */
const E = {giro: [.35, .95], sube: [.55, 1.95], abre: [1.85, 2.45], salto: [2.55, 3.2], corre: [3.2, 5.0], pum: 5.02}, ROCA = .60, PISO = .13, Z1 = -1.75, AX = -.2;   // AX: Alan y su roca, a la izquierda de la columna de botones
let modo = "inicio", tj = 0, T0 = 0, tm = 0, sac = 0; const hecho = new Set, una = (k, t, f) => { if (tj >= t && !hecho.has(k)) { hecho.add(k); f() } };
const portal = new T.Group, reflejo = new T.Group, lajas = []; portal.position.set(0, 0, PZ); esc.add(portal);
const LZ = i => -1.75 - i * 1.13;
let alPum = null;
function jugar(f) { if (modo !== "inicio") return; alPum = f; audio(); modo = "va"; tj = 0; hecho.clear(); ui.classList.add("fuera"); A.gs.corta(); A.gs.calla = false; if (MO) { MO.gs.corta(); MO.gd.corta(); MO.gs.calla = MO.gd.calla = true } tono(0, .16, 190, 70, .5, "triangle"); ruido(0, .12, 900, 200, .4); vibra(25) }
/* vuelta al inicio después de una carrera */
function volver() { modo = "inicio"; tj = 0; parts.length = 0; hecho.clear(); if (MO) { MO.w = 0; MO.gs.calla = MO.gd.calla = false } ui.classList.remove("fuera"); A.gs.corta(); A.gs.calla = false; esc.add(A.g, A.som); pon(0) }

/* cámara aparte para Alan en el Ropero (se acerca a lo que se prueba) y montado en el Perfil. El paisaje queda con la suya */
const camR = new T.PerspectiveCamera(FOV, .45, .05, 60), VR = {on: 0, y: 1.2, h: 1.3, x: 50, c: 67, s: 72, gi: 0}, PL = {cabeza: [.80, .52], ojos: [.80, .46], torso: [.62, .88]};
let zona = null, MO = null, mok = "";   // lugar del cuerpo que se mira · Alan montado (null = a pie)
const montado = () => MO && (pant === "perfil" || pant === "correr"), gesto = (n, d, r) => { if (!MO) return A.gs.pon(n, d); MO.gs.pon(n, d); if (r) MO.gd.pon(r, d + .5) };
function vista(dt) {
  if (pant === "cofre" || pant === "ficha") return escenario(dt);
  const ro = pant === "ropero", mo = montado(); VR.on = ro || mo; if (MO) { if (MO.g.parent !== esc && modo === "inicio") esc.add(MO.g); MO.g.visible = !ro } A.g.visible = !MO || ro; if (A.r3) { A.r3.visible = !mo; const a = MO && !ro ? 1 : 0; A.r3.scale.set(.95 + .3 * a, 1, 1.12 + .42 * a) }
  if (MO && !VR.on) { const e = MO.talla / MO.alto, s = A.g.scale; MO.g.scale.set(e * s.x, e * s.y, e * s.z); MO.g.position.copy(A.g.position); MO.g.position.y -= MO.base * e * s.y; MO.g.rotation.y = modo === "inicio" ? .42 : A.g.rotation.y + .38 * (1 - suave(...E.giro, tj)); MO.w = A.w; MO.run.timeScale = A.rn.timeScale * .85 }
  if (!VR.on) return;
  let y, h, x = 50, c = 67, s = 80; const AH = A.alto; if (ro) { const z = PL[zona]; y = ROCA + AH * (z ? z[0] : .5); h = AH * (z ? z[1] : 1.08); A.g.rotation.y = .04 + VR.gi + (zona === "espalda" ? 2.6 : 0) } else { const e = 1.36 / MO.alto; MO.g.scale.setScalar(e); MO.g.position.set(AX, ROCA - MO.base * e, 0); MO.g.rotation.y = .34 + VR.gi; y = ROCA + .75; h = 1.5; x = 28; c = 70; s = 66 }
  const k = window.__manual || VR.ya !== pant ? 1 : 1 - Math.exp(-dt * 6); VR.ya = pant; for (const [n, v] of [["y", y], ["h", h], ["x", x], ["c", c], ["s", s]]) VR[n] += (v - VR[n]) * k; encuadra();
}
function encuadra() {
  const gx = AX, u = Math.min(AN / 100, .0046 * AL), y0 = u * 3 + Math.max(0, (AL - u * 217) * .4), d = VR.h * AL / (VR.s * u * 2 * Math.tan(FOV * Math.PI / 360)); camR.aspect = AN / AL; camR.position.set(gx, VR.y, d); camR.rotation.set(0, 0, 0); camR.setViewOffset(AN, AL, AN / 2 - (AN / 2 + (VR.x - 50) * u), AL / 2 - (y0 + VR.c * u), AN, AL);
}
/* sobre la piedra: un cofre, un objeto en grande o el dinosaurio de la ficha */
let FD = null, fmodo = "quieto", ft = 0; const CO = creaCofre({suena: k => k === "cierre" ? [196, 220, 247].forEach((f, i) => tono(i * .07, .1, f, f, .16, "triangle")) : [523, 659, 784, 1047].forEach((f, i) => tono(i * .08, .4, f, f, .14)), vibra, quieto}); esc.add(CO.raiz);
function escenario(dt) {
  VR.on = true; A.g.visible = false; if (MO) MO.g.visible = false; A.som.visible = true; A.som.position.set(AX, ROCA + .012, 0); let y, h, c = 68, s = 74;
  if (pant === "cofre") { const ob = CO.fase === "obj", e = ob ? .62 : .46; CO.raiz.scale.setScalar(e); CO.raiz.position.set(AX, ROCA + (ob ? .60 : .335), 0); A.som.scale.setScalar(ob ? .8 : 1.35); if (A.r3) { A.r3.visible = true; A.r3.scale.set(1.25, 1, 1.5) } CO.paso(dt); y = ROCA + (ob ? .52 : .50); h = 1.32 }
  else { if (A.r3) { A.r3.visible = true; A.r3.scale.set(1.35, 1, 1.6) } y = ROCA + .60; h = 1.42; A.som.scale.setScalar(1.7); if (FD) { ft += dt; FD.g.visible = true; const e = 1.12 / FD.alto, k = Math.min(e, 1.2 / FD.largo), co = fmodo === "correr" ? 1 : fmodo === "caminar" ? .55 : 0; FD.w += (co - FD.w) * (1 - Math.exp(-dt * 7)); FD.run.timeScale = fmodo === "caminar" ? .62 : 1; if (fmodo === "girar") VR.gi += dt * 1.5; const sa = fmodo === "saltar" ? Math.max(0, Math.sin(ft * 4.6)) * .22 : 0; FD.g.scale.setScalar(k); FD.g.position.set(AX, ROCA - FD.base * k + sa, 0); FD.g.rotation.y = .62 + VR.gi; FD.mueve(dt); y = ROCA + FD.alto * k * .5 + .05; h = Math.max(1.12, FD.alto * k * 1.22) } }
  const k = window.__manual || VR.ya !== pant ? 1 : 1 - Math.exp(-dt * 6); VR.ya = pant; for (const [n, v] of [["y", y], ["h", h], ["x", 50], ["c", c], ["s", s]]) VR[n] += (v - VR[n]) * k; encuadra();
}
let arr = null; const jur = $("#jur"); jur.addEventListener("pointerdown", e => { if (VR.on && !e.target.closest("button,.lis,.f")) arr = e.clientX }); jur.addEventListener("pointermove", e => { if (arr !== null) { VR.gi += (e.clientX - arr) * .012; if (pant === "cofre") CO.gira(e.clientX - arr); arr = e.clientX } }); for (const n of ["pointerup", "pointercancel"]) jur.addEventListener(n, () => { arr = null });
let pant = null, pfv = 0;   // pantalla abierta y cuánto sube la escena en Perfil
/* coloca todo según el segundo tj de la secuencia (0 = reposo) */
function pon(dt) {
  const s = tj, va = modo === "va";
  // portal
  const ks = va ? cl((s - E.sube[0]) / (E.sube[1] - E.sube[0])) : 0, sub = ks <= 0 ? 0 : ks < .8 ? suave(0, .8, ks) * 1.035 : mez(1.035, 1, suave(.8, 1, ks));
  portal.visible = reflejo.visible = ks > 0; portal.position.y = -4.3 * (1 - sub); portal.rotation.z = ks < 1 ? Math.sin(s * 37) * .006 * (1 - ks) : 0; reflejo.position.set(0, -portal.position.y, PZ); U.uP.value = sub;
  const ab = va ? suave(...E.abre, s) : 0; PU.uO.value = ab; energia.visible = ab > 0; const pul = 1 + .08 * Math.sin(s * 9); U.uE.value = ab * pul * (1 + .2 * suave(4.2, 5, s)); PU.uH.value = suave(4.45, 5, s);
  for (const m of hornos) m.uniforms.k.value = U.uE.value * (m.user || 1); lp.intensity = U.uE.value * 9;
  // lajas del camino
  lajas.forEach((o, i) => { const k = va ? cl((s - 1.05 - i * .1) / .42) : 0; o.visible = k > 0; o.position.y = mez(-.42, PISO - .27, rebote(k)) - (va && A.pisa === i ? .035 : 0) });
  // Alan
  const g = A.g; let x = AX, y = ROCA, z = 0, ry = .04, sx = 1, w = 0;
  if (va) {
    const gi = suave(...E.giro, s); ry = Math.PI * gi; const ag = suave(.0, .12, s) * suave(.34, .2, s); sx = 1 - .07 * ag;
    y += Math.sin(Math.PI * cl((s - .36) / .34)) * .10;                                           // brinco de sorpresa al girar
    const an = suave(2.38, 2.52, s) * suave(2.62, 2.54, s); sx -= .12 * an;
    const k = cl((s - E.salto[0]) / (E.salto[1] - E.salto[0])); if (k > 0) { z = Z1 * k; x = mez(AX, 0, k); y = mez(ROCA, PISO, k) + 4 * .52 * k * (1 - k); sx += .08 * Math.sin(k * Math.PI); w = suave(0, .25, k) }
    const c = cl((s - E.corre[0]) / (E.corre[1] - E.corre[0])); if (c > 0) { const e = c * c * .35 + c * .65; z = mez(Z1, PZ + .1, e); y = PISO; w = 1; sx = 1 - .10 * suave(.10, 0, c); if (z < PZ + 2.1) y = PISO + .26 * suave(PZ + 2.1, PZ + 1.2, z) + .30 * Math.sin(Math.PI * cl((PZ + 2.1 - z) / 2.4)); x = Math.sin(c * Math.PI * 2) * .05; const ip = Math.round((-1.75 - z) / 1.13); if (ip !== A.pisa && c < .9) { A.pisa = ip; echa(5, ip > 3 ? 1 : 0, () => ({x: x + az(-.2, .2), y: PISO, z: z + az(-.1, .2), vx: az(-.7, .7), vy: az(.4, 1.5), vz: az(.2, 1), d: az(.3, .6), s: ip > 3 ? .05 : .22, r: .8, f: ip > 3 ? 0 : 2})); ruido(0, .07, 500, 160, .22) } } else A.pisa = -1;
    A.rn.timeScale = k < 1 && k > 0 ? .55 : 1.75;
  }
  A.w = w; g.position.set(x, y, z); g.rotation.y = ry; g.scale.set(1 / Math.sqrt(sx), sx, 1 / Math.sqrt(sx));
  const piso = z > -.55 ? ROCA + .03 : PISO + .012, al = cl(1 - (y - piso) * 1.4, .25, 1); A.som.position.set(x, piso, z); A.som.scale.setScalar(.74 * (1.35 - .35 * al)); A.som.material.opacity = al * (z < -.55 && z > -1.2 ? .3 : 1); A.som.scale.z *= .8;
  A.som.visible = z < -.3; CO.raiz.visible = pant === "cofre" && !!CO.fase; vista(dt); if (A.roca) A.roca.uniforms.so.value.set(x, z + .08, .30 + .5 * Math.max(0, y - ROCA), al * suave(-.75, -.45, z));
  // cámara
  const f = suave(.4, 1.9, s), c2 = va ? suave(2.6, 5.1, s) : 0, me = va ? 1 : 0; sac *= Math.exp(-dt * 5); if (va && ks > 0 && ks < 1) sac = Math.max(sac, .022 * (1 - ks * .5)); const sk = quieto ? 0 : sac;
  const bx = quieto ? 0 : Math.sin(T0 * .31) * .045, by = quieto ? 0 : Math.sin(T0 * .23) * .015;
  cam.position.set(bx * (1 - me) + Math.sin(s * 61) * sk, 1.55 + by + .22 * f * me - .12 * c2 + Math.sin(s * 53) * sk, 5.2 + .25 * f * me - 9.6 * c2 ** 1.5);
  cam.lookAt(Math.sin(s * 47) * sk, 1 + .16 * f * me + .30 * c2, mez(0, PZ, me * f)); cam.position.z -= 0; cam.rotation.z += Math.sin(s * 43) * sk * .3;
  pfv += ((pant === "perfil" ? 1 : 0) - pfv) * (window.__manual ? 1 : 1 - Math.exp(-dt * 7)); if (pfv < .001) pfv = 0;
  cam.setViewOffset(AN, AL, 0, (.032 * (1 - f * me) + .105 * pfv) * AL, AN, AL);   // en reposo la escena sube un poco: la roca queda a la vista sobre el botón
  cielo.material.uniforms.uY.value = cam.rotation.x * 2;
}
function sucesos() {
  una("ruge", .42, () => { if (!graba("rugido")) { ruido(0, 1.6, 70, 130, .9, .8); tono(0, 1.5, 42, 58, .5, "sawtooth") } vibra([60, 40, 80, 40, 120]); gesto("susto", .55, "ruge") });
  if (tj > E.sube[0] && tj < E.sube[1]) { echa(3, 1, () => { const a = az(0, 6.28), r = az(1.5, 2.2); return {x: Math.cos(a) * r, y: .05, z: PZ + Math.sin(a) * r * .6, vx: Math.cos(a) * az(.3, 1.6), vy: az(2, 5.2), vz: Math.sin(a) * 1.2, d: az(.6, 1.1), s: az(.05, .13), r: .95} }); echa(2, 0, () => ({x: az(-2, 2), y: .1, z: PZ + az(.6, 1.3), vx: az(-.5, .5), vy: az(.2, .9), vz: az(.1, .6), d: az(.7, 1.2), s: az(.5, 1.0), r: .5, f: 1, c: AGUA[2]})) }
  for (let i = 0; i < 9; i++) una("l" + i, 1.08 + i * .1, () => { const ag = LZ(i) < -5.9; echa(ag ? 14 : 9, ag ? 1 : 0, () => ({x: az(-.6, .6), y: .08, z: LZ(i) + az(-.4, .5), vx: az(-.8, .8), vy: az(.5, ag ? 2.6 : 1.3), vz: az(-.3, .6), d: az(.4, .9), s: ag ? az(.04, .08) : az(.2, .42), r: .8, f: ag ? 0 : 1.6})); tono(0, .12, 150 + i * 28, 90, .22, "triangle") });
  una("abre", 1.88, () => { sac = .05; ruido(0, .9, 300, 3000, .35); [523, 659, 784, 1047].forEach((f, i) => tono(i * .07, .5, f, f, .13)); echa(70, 2, () => { const a = az(0, 6.28), v = az(1.5, 5.5); return {x: 0, y: 1.6, z: PZ + .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: az(0, 3), d: az(.6, 1.4), s: az(.10, .26), f: 1.3} }) });
  una("feliz", 1.98, () => gesto("arriba", .62, "sacude"));
  if (tj > 2.1 && Math.random() < .6) echa(2, 2, () => { const a = az(0, 6.28); return {x: Math.cos(a) * 1.7, y: 1.6 + Math.sin(a) * 1.7, z: PZ + az(.4, 1.2), vx: -Math.sin(a) * 1.4 - Math.cos(a) * .7, vy: Math.cos(a) * 1.4 - Math.sin(a) * .7, vz: az(0, .5), g: 0, d: az(.6, 1.2), s: az(.08, .2)} });
  una("salta", 2.55, () => { gesto("arriba", .5); tono(0, .3, 260, 620, .25); echa(8, 0, () => ({x: AX + az(-.3, .3), y: ROCA, z: 0, vx: az(-.8, .8), vy: az(.2, .8), vz: az(-.2, .8), d: az(.4, .7), s: az(.12, .25), r: .8, f: 2})) });
  una("cae", 3.2, () => { A.gs.corta(); A.gs.calla = true; sac = .018; tono(0, .14, 130, 60, .4, "triangle"); echa(12, 0, () => ({x: az(-.3, .3), y: PISO, z: Z1, vx: az(-1.2, 1.2), vy: az(.2, .9), vz: az(-.5, .9), d: az(.4, .7), s: az(.15, .32), r: .85, f: 2})) });
  una("silba", 4.1, () => { ruido(0, 1.0, 400, 5000, .4); tono(0, .95, 180, 900, .16) });
  if (tj > 4.55) { luz.style.transition = "none"; luz.style.opacity = suave(4.72, E.pum, tj) }
  una("pum", E.pum, () => { ruido(0, .9, 2400, 60, 1, .5); tono(0, .7, 160, 34, .8); [784, 1047, 1319].forEach((f, i) => tono(.12 + i * .08, .7, f, f, .14)); vibra(160); luz.style.opacity = 1; modo = "fuera"; const f = alPum; alPum = null; f && f() });
}

/* ---------- ciclo ---------- */
let AN = 0, AL = 0; const hornos = [];
function mide() { AN = marco.clientWidth; AL = marco.clientHeight; if (!R || !AN || !AL) return; R.setPixelRatio(Math.min(3, Math.max(1.5, devicePixelRatio || 1))); R.setSize(AN, AL, false); cam.aspect = AN / AL; cam.updateProjectionMatrix(); pU.uE.value = AL * R.getPixelRatio() / (2 * Math.tan(FOV * Math.PI / 360)) }
function dibuja() {
  if (!R) return; R.clear(); R.toneMapping = T.NoToneMapping;
  R.render(fondo, cam); R.clearDepth(); R.toneMapping = T.ACESFilmicToneMapping; R.render(esc, VR.on ? camR : cam); R.toneMapping = T.NoToneMapping; if (VR.on) return; R.clearDepth(); R.render(delante, cam);
}
/* luz de ambiente para Alan y los dinosaurios: se hornea de nuevo con cada dibujante */
const cupula = (() => { const s = new T.Scene, g = new T.SphereGeometry(10, 32, 16), c = [], P = g.attributes.position, a = new T.Color(0xa9d4ff), h = new T.Color(0xfff2d6), b = new T.Color(0x6f9a3a), r = new T.Color; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 10; r.copy(h).lerp(y > 0 ? a : b, y > 0 ? y ** .6 : Math.min(1, -y * 2)); c.push(r.r, r.g, r.b) } g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide}))); return s })();
let pmrem = null, amb = null, raf = 0, ult = 0;
function enciende() {
  if (R) return; const c = document.createElement("canvas"); c.id = "j-c"; c.setAttribute("aria-label", "Alan sobre una roca frente al lago"); marco.insertBefore(c, marco.firstChild);
  R = new T.WebGLRenderer({canvas: c, antialias: true, powerPreference: "high-performance"}); R.autoClear = false;
  pmrem = new T.PMREMGenerator(R); amb = pmrem.fromScene(cupula, .03); esc.environment = amb.texture; esc.environmentIntensity = .85;
  mide(); ult = 0; calienta(); avanza(.016); dibuja(); if (!raf) raf = requestAnimationFrame(cuadro);
}
/* el portal, su reflejo, las lajas y el logo recién aparecen al tocar JUGAR: el teléfono preparaba sus dibujos y texturas en plena animación y se trababa.
   Aquí se dibuja una vez todo junto, antes de mostrar el inicio (el cuadro siguiente lo tapa) */
function calienta() {
  if (!R || modo !== "inicio") return; const v = [], t = tj, p = parts.length, ev = esc.visible, vo = VR.on; modo = "va"; tj = 3.9; esc.visible = true;
  try { pon(0); VR.on = false; for (const o of [fondo, esc, delante]) o.traverse(m => { if (m.isMesh && m.frustumCulled) { v.push(m); m.frustumCulled = false } }); if (!parts.length) { echa(3, 1, i => ({c: AGUA[0], x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, d: 1, s: .1, tipo: i})); mueve(.01) } dibuja() } catch (e) { console.warn("calienta", e) }
  for (const m of v) m.frustumCulled = true; parts.length = p; modo = "inicio"; tj = t; esc.visible = ev; VR.on = vo; A.pisa = -1; pon(0);
}
/* se sueltan el lienzo y la memoria de video; las escenas quedan guardadas para volver sin leer nada de nuevo */
function apaga() {
  cancelAnimationFrame(raf); raf = 0; if (!R) return; const v = new Set, L = o => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; if (o.geometry) v.add(o.geometry); for (const m of [].concat(o.material || [])) { v.add(m); for (const k in m) if (m[k] && m[k].isTexture) v.add(m[k]); if (m.uniforms) for (const k in m.uniforms) { const x = m.uniforms[k].value; if (x && x.isTexture) v.add(x) } } if (o.skeleton && o.skeleton.boneTexture) v.add(o.skeleton.boneTexture) };
  fondo.traverse(L); esc.traverse(L); delante.traverse(L); esc.environment = null; for (const x of v) x.dispose(); try { amb.dispose(); pmrem.dispose(); R.dispose(); R.forceContextLoss() } catch (e) {} R.domElement.remove(); R = null; if (ac) try { ac.suspend() } catch (e) {}
}
function avanza(dt) {
  T0 += dt; U.uT.value = T0;
  if (modo === "va") { tj += dt; sucesos(); if (modo !== "va") return }
  pon(dt); mueveAlan(dt, T0); mueve(dt);
}
function cuadro(t) { raf = requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - ult) / 1000 || .016); ult = t; if (window.__jurPara || window.drCuentoOn) return; if (modo !== "fuera") avanza(dt); dibuja() }

/* ---------- botones ---------- */
const PANT = {mon: "tienda", mun: "mundos", per: "perfil", mis: "misiones", tie: "tienda", his: "historia", com: "competir", ran: "ranking", aju: "ajustes"};
const toque = () => { audio(); tono(0, .12, 240, 110, .3, "triangle") };
ui.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || modo !== "inicio") return; toque(); const k = b.id.slice(2);
  if (k === "jug") { b.classList.add("hun"); setTimeout(() => b.classList.remove("hun"), 200); setTimeout(() => PU2.corre(), 130); return }
  if (k === "tie" || k === "mon") ES.tab = "pet"; abre(PANT[k]);
});

/* ---------- Alan montado, dinosaurio solo y ficha ---------- */
const LISTOS = {};
const monta = k => LISTOS[k] || (LISTOS[k] = arma(k).catch(e => { delete LISTOS[k]; throw e }));
async function arma(k) {
  const q = await window.drMontar(alJuego(k), {saludo: true, alan: "drHero_alan"}), raiz = q.scene, g = new T.Group; g.add(raiz); const sillas = []; raiz.traverse(o => { if (o.isMesh) o.frustumCulled = false; if (o.name === "asiento" || o.name === "montura") sillas.push(o) });
  const mx = new T.AnimationMixer(raiz), ac = n => { const a = mx.clipAction(q.animations.find(c => c.name === n)); a.play(); a.setEffectiveWeight(0); return a }, idle = ac("Idle"), run = ac("Run"); idle.setEffectiveWeight(1); mx.update(0); g.updateMatrixWorld(true);
  const caja = new T.Box3().setFromObject(g, true), gs = q._gs, gd = q._gd;
  return {g, alan: q._alan, gs, gd, run, solo(si) { for (const s of sillas) s.visible = !si }, alto: caja.max.y - caja.min.y, base: caja.min.y, largo: Math.max(caja.max.z - caja.min.z, caja.max.x - caja.min.x), w: 0, mueve(dt) { gs.pre(); gd.pre(); idle.setEffectiveWeight(1 - this.w); run.setEffectiveWeight(this.w); mx.update(dt); gd.calla = this.w > .5; gd.post(dt); gs.post(dt) }};
}
const viste = (raiz, L) => { if (window.drRopa) window.drRopa.viste(raiz, L) };
async function ponMonta(k, solo) { mok = k; if (!k) { if (MO) MO.g.removeFromParent(); MO = null; return } const n = await monta(k); if (mok !== k) return; if (MO && MO !== n) MO.g.removeFromParent(); viste(n.alan); n.solo(solo); n.talla = solo ? .97 : 1.02; n.w = 0; n.gs.calla = n.gd.calla = false; n.gs.pon("saluda", 1.4); MO = n; VR.gi = 0 }
function pantalla(k) {
  if (pant === "cofre" && k !== "cofre") CO.cierra(); if (pant === "ficha" && k !== "ficha" && FD) { if (FD === MO) { FD.solo(ES.solo); FD.w = 0 } else FD.g.removeFromParent(); FD = null }
  if (modo === "inicio") { if (k === "ropero" && pant !== "ropero") { A.gs.corta(); zona = null; VR.gi = 0 } if (pant === "ropero" && k !== "ropero") { A.m.position.y = 0; A.paso = -1; A.gs.corta() } }
  pant = k; ui.classList.toggle("fuera", !!k || modo !== "inicio"); ui.classList.toggle("pantalla", !!k); esc.visible = !k || k === "perfil" || k === "ropero" || k === "cofre" || k === "ficha"; if (k === "perfil") A.gs.pon("saluda", 1);
}
/* grabaciones de sonidos/ que carga el juego (sonidos/sonidos_inmodule.js); si todavía no están, el sonido generado */
const graba = (k, v = 1) => !!(ac && window.drSon && window.drSon.toca(k, {v}, ac));
const sonido = k => { if (k === "toque") toque(); else if (!graba("premio", .9)) [784, 988, 1319].forEach((f, i) => tono(i * .07, .35, f, f, .13)) };
const ES3 = {jugar, volver, apaga, enciende, sonido, tono, ruido, vibra, toque, ponMonta, get modo() { return modo }, luz: (v, s = 0) => { luz.style.transition = s ? `opacity ${s}s` : "none"; luz.style.opacity = v }, resume: () => { if (ac) try { ac.resume() } catch (e) {} }};
const PU2 = creaPuente(ES3);
conecta({CO, ficha: async k => { fmodo = "quieto"; ft = 0; VR.gi = 0; const n = await monta(k); if (pant !== "ficha") return; if (FD && FD !== n && FD !== MO) FD.g.removeFromParent(); FD = n; n.solo(true); n.w = 0; esc.add(n.g); n.gs.calla = n.gd.calla = false }, fmodo: m => { fmodo = m; ft = 0 }, sonido, ropa: async L => { viste(A.m, L); if (MO) viste(MO.alan, L) }, prueba: (l, f) => { zona = l === "nada" ? null : l; const q = {piernas: "piernas", espalda: "espalda"}[l] || l; if (A.pr) A.pr.cambia(q, f); else f() }, mira: l => { zona = l; VR.gi = 0 }, monta: ponMonta, pantalla, PU: PU2});

/* ---------- arranque ---------- */
export async function arranca() {
const [tLej, tMed, tLag, tPra, tAtr, tCer, tFre, rs, rl, ps, pl, ls, ll, tLogo, gRoca, gPor, gLaj, gAlan] = await Promise.all([...["L_lejos", "L_medio", "L_lago", "L_suelo", "L_atras", "L_cerca", "L_frente"].map(n => tex(`jur/img/${n}.webp`)), ...["roca_sol", "roca_luz", "portal_sol", "portal_luz", "lajas_sol", "lajas_luz"].map(n => tex(`jur/img/${n}.webp`, false)), tex("jur/img/logo.webp"), glb("jur/roca.glb"), glb("jur/portal.glb"), glb("jur/lajas.glb"), leer("drHero_alan")]);
capa(tLej, 400, 300, [0, 40, -280], false, 1);
/* cascadas: rayas de agua que caen donde están las de Blender [x, y, ancho, alto] */
capa(tMed, 60, 40, [0, 8, -39], false, 2, `c=texture2D(map,u);for(int i=0;i<3;i++){vec4 F=i==0?vec4(-4.6,-.02,1.,2.35):i==1?vec4(-2.18,.11,.56,1.62):vec4(3.98,-.0,1.05,2.55);vec2 p=vec2((vW.x-F.x)/F.z,(vW.y-F.y)/F.w);if(abs(p.x)<.6&&p.y>-.02&&p.y<1.02&&c.b>.55){float s=vn(vec2(p.x*11.,p.y*2.2*F.w*.5+uT*2.6))*.6+vn(vec2(p.x*23.,p.y*4.+uT*4.3))*.4;c.rgb=mix(c.rgb,mix(vec3(.42,.78,.95),vec3(1.),smoothstep(.32,.62,s)),.72*c.a);c.rgb=mix(c.rgb,vec3(1.),smoothstep(.16,.0,p.y)*.8*vn(vec2(p.x*9.,uT*3.)));}}`);
capa(tLag, 160, 160, [0, 0, -70], true, 3, `float d=length(vW.xz-vec2(0.,${PZ}.));vec2 n=vec2(vn(vW.xz*vec2(1.6,3.)+uT*vec2(.5,.8)),vn(vW.xz*vec2(3.1,1.4)-uT*vec2(.4,.7)))-.5;float on=uP*(1.-uP)*4.*sin(d*5.-uT*14.)*exp(-d*.22);u+=n*vec2(.010,.006)+vec2(0.,on*.006);c=texture2D(map,clamp(u,.001,.999));
c.rgb+=vec3(1.,.98,.85)*smoothstep(.80,.92,vn(vW.xz*vec2(3.,9.)+uT*vec2(.6,1.1)))*.35*smoothstep(40.,8.,-vW.z);
float g=exp(-d*.34)*uE;c.rgb+=mix(vec3(1.,.42,.06),vec3(.1,.7,.6),vn(vW.xz*.9+uT*.6))*g*(.22+.5*vn(vW.xz*vec2(2.,6.)+uT));float bd=abs(vW.x)<3.&&d<3.4?1.:0.;c.rgb=mix(c.rgb,vec3(.92,1.,1.),bd*uP*smoothstep(.28,.0,abs(length((vW.xz-vec2(0.,${PZ}.))*vec2(.72,1.25))-1.62-.06*sin(uT*3.)))*(.35+.65*vn(vW.xz*5.+uT)));`);
capa(tPra, 30, 14, [0, 0, -1.4], true, 5, `c=texture2D(map,u);float d=length(vW.xz-vec2(0.,${PZ}.));c.rgb+=c.rgb*vec3(1.6,.7,.2)*uE*exp(-d*.2)*.6;`);
/* helechos y flores a los lados: al fondo y junto a la roca; se mecen con el viento */
const MECE = (z, f) => `float vi=vn(vec2(vW.x*1.6+uT*.8,vW.y*2.))-.5;u.x+=vi*${f}*smoothstep(0.,.5,vW.y);c=texture2D(map,u);c.rgb+=c.rgb*vec3(1.6,.7,.2)*uE*exp(-length(vec2(vW.x,${z}.))*.2)*.6;`;
capa(tAtr, 14, 8, [0, 2, -3.2], false, 6, MECE("8", ".006")); capa(tCer, 9, 7, [0, 1.6, .8], false, 7, MECE("12", ".008"));
capa(tFre, 9, 7, [0, 1.4, 1.0], false, 1, `c=texture2D(map,u+vec2(sin(uT*1.1+u.y*9.)*.0022*smoothstep(.0,.25,u.y),0.));`, "", delante);
const horno = (g, a, b, k = 1) => { const m = matH(a, b); m.user = k; hornos.push(m); g.scene.traverse(o => { if (!o.isMesh) return; if (o.geometry.attributes.uv && !o.name.includes("hojas")) o.material = m; else { const n = o.geometry.attributes._tono || o.geometry.attributes.tono, c = new Float32Array(o.geometry.attributes.position.count * 3), p = new T.Color("#2c8f22"), q = new T.Color("#c2f25a"), r = new T.Color; for (let i = 0; i < c.length / 3; i++) { r.copy(p).lerp(q, n ? cl(n.getX(i)) : .5); c.set([r.r, r.g, r.b], i * 3) } o.geometry.setAttribute("color", new T.BufferAttribute(c, 3)); o.material = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, toneMapped: false}) } }); return g.scene };
const roca = horno(gRoca, rs, rl, .25); roca.scale.set(.95, 1, 1.12);
/* cima plana y ancha a la altura de los zapatos, para que Alan quede parado encima */
roca.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x / .70, z / .60), w = suave(1, .80, r) * suave(.26, .44, y); p.setY(i, mez(y, ROCA - .004 + (y - .56) * .10, w)) } p.needsUpdate = true }); roca.position.x = AX; A.roca = hornos[hornos.length - 1]; esc.add(roca);
const pt = horno(gPor, ps, pl, .55); portal.add(pt, energia);
/* el logo aprobado, hecho en Blender, sobre el arco del portal */
const lg = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: tLogo, transparent: true, toneMapped: false, alphaTest: .02})); lg.scale.set(3.5, 3.5 * tLogo.image.height / tLogo.image.width, 1); lg.position.set(0, 4.12, .62); lg.renderOrder = 7; portal.add(lg);
{ const h1 = halo(11, 11, 0), h2 = halo(6.5, 6.5, 1); h1.position.set(0, 1.7, -1); h1.renderOrder = -2; h2.position.set(0, 1.6, .9); h2.renderOrder = 6; portal.add(h1, h2) }
{ const c = pt.clone(); c.traverse(o => { if (o.isMesh) { const m = o.material.isShaderMaterial ? o.material.clone() : null; if (m) { m.transparent = true; m.uniforms.al.value = .42; m.uniforms.ag.value = 1; m.user = .55; hornos.push(m); o.material = m; o.renderOrder = 4 } else o.visible = false } }); reflejo.add(c); reflejo.scale.y = -1; c.traverse(o => o.material && (o.material.side = T.BackSide)); fondo.add(reflejo) }
{ // las 9 lajas vienen en una sola malla de 3×3: se separan por su celda
  let geo; const ms = horno(gLaj, ls, ll, .3); ms.updateMatrixWorld(true); ms.traverse(o => { if (o.isMesh) geo = o.geometry.clone().applyMatrix4(o.matrixWorld).toNonIndexed() }); const P = geo.attributes.position, UV = geo.attributes.uv, c = Array.from({length: 9}, () => [[], []]);
  for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = -(P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, a = cl(Math.round(x / 1.6), 0, 2), b = cl(Math.round(z / 1.6), 0, 2), q = c[b * 3 + a]; for (let j = i; j < i + 3; j++) { q[0].push(P.getX(j) - a * 1.6, P.getY(j), P.getZ(j) + b * 1.6); q[1].push(UV.getX(j), UV.getY(j)) } }
  const m = hornos[hornos.length - 1]; c.forEach(([p, u], i) => { const g = new T.BufferGeometry; g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); const o = new T.Mesh(g, m); o.position.set(i % 2 ? .07 : -.07, 0, LZ(i)); o.scale.set(.86, 1, .92); lajas.push(o); esc.add(o) });
}
preparaAlan(gAlan); esc.add(A.g, A.som); { const b = new T.Box3().setFromObject(A.m, true); A.alto = b.max.y - b.min.y } A.r3 = roca; viste(A.m);
addEventListener("resize", mide); await PU2.listo(); refresca(); pon(0); if (!window.drRunning || !window.drRunning()) enciende(); setTimeout(precarga, 2500);
}
window.__jur = {CO, vr: VR, A, get MO() { return MO }, get R() { return R }, avanza, dibuja, jugar, monta, ES3, PU: PU2, S: ES, abre, cierra, get modo() { return modo }, get tj() { return tj }};
