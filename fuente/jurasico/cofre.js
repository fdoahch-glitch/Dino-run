/* Cofres que se abren y objetos en grande, con los modelos de Blender del juego (regreso/explorador_kit.glb) y su misma animación.
   Comparten la escena del inicio: no abren otra. */
import * as T from "three";
const BIS = .49;   // eje de la bisagra, igual que en Blender
let pk = null;
const kit = () => pk || (pk = new Promise((ok, mal) => { const e = document.getElementById("drExpKit"), G = window.GLTFLoaderLocal || window.DR_GLTFLoader; new G().parse(window.drB64(e.textContent.trim()).buffer, "", ok, mal) }).then(g => { const k = {}; g.scene.traverse(o => { if (o.isMesh) k[o.name] = o.geometry }); return k }).catch(e => { pk = null; throw e }));
const cl = x => Math.min(1, Math.max(0, x)), suave = x => { x = cl(x); return x * x * (3 - 2 * x) }, rebote = x => { if (x <= 0) return 0; if (x >= 1) return 1; const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2 };
export function creaCofre({suena, vibra, quieto}) {
  const raiz = new T.Group, mesa = new T.Group, prem = new T.Group; raiz.add(mesa, prem); raiz.visible = false;
  const mA = new T.MeshStandardMaterial({vertexColors: true, roughness: .62, metalness: 0}), mB = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false});
  const luz = new T.PointLight(0xffb93a, 0, 4, 1.4); luz.position.set(0, .35, .1);
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; { const x = cv.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "#fff6c8ff"); g.addColorStop(.3, "#ffd45a99"); g.addColorStop(1, "#ffb02000"); x.fillStyle = g; x.fillRect(0, 0, 128, 128) }
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const brillo = new T.Sprite(new T.SpriteMaterial({map: tx, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0})); brillo.position.set(0, .3, .1); brillo.scale.setScalar(3);
  /* lluvia de monedas: una sola llamada de dibujo */
  const N = 34, mon = new T.InstancedMesh(new T.CylinderGeometry(.1, .1, .03, 18), new T.MeshStandardMaterial({color: 0xffc62e, roughness: .35, metalness: .25, emissive: 0x5a3000}), N), M4 = new T.Object3D; mon.frustumCulled = false; mon.visible = false; raiz.add(mon); let mo = [];
  let K = null, tapa = null, fase = "", t = 0, rot = 0, vel = 0, rA = 0, rB = 0, son = 0, pide = 0, lista = [], alAbrir = null, fin = null;
  const malla = n => { const g = new T.Group; if (K[n]) g.add(new T.Mesh(K[n], mA)); if (K[n + "_g"]) g.add(new T.Mesh(K[n + "_g"], mB)); g.traverse(o => { o.frustumCulled = false }); return g };
  const vacia = () => { mesa.clear(); prem.clear(); mon.visible = false; luz.intensity = 0; brillo.material.opacity = 0; mesa.rotation.set(0, 0, 0); mesa.position.set(0, 0, 0); lista = []; tapa = null };
  async function pone(f) { const y = ++pide; vacia(); raiz.visible = true; fase = ""; K = await kit(); if (y !== pide) return false; t = rot = vel = 0; f(); return true }
  return {raiz, get fase() { return fase }, precarga: () => kit().catch(() => {}),
    cofre: n => pone(() => { mesa.add(malla("cof" + n)); tapa = new T.Group; tapa.position.z = BIS; const m = malla(`cof${n}_t`); m.position.z = -BIS; tapa.add(m); mesa.add(tapa, luz, brillo); fase = "gira" }),
    objeto: id => pone(() => { mesa.add(malla("ex_" + id)); fase = "obj" }),
    /* alAbrir() entrega los objetos que salen flotando; listo() avisa cuando ya se ve todo */
    abre(objetos, abierto, listo) { if (fase !== "gira") return; const v = Math.PI * 2; rot = ((rot % v) + v) % v; rA = rot; rB = quieto ? (rot > Math.PI ? v : 0) : v * 2; fase = "abre"; t = 0; son = 0; alAbrir = () => { abierto(); return objetos }; fin = listo },
    gira(dx) { rot += dx * .012; vel = Math.max(-9, Math.min(9, dx * .7)) }, cierra() { pide++; vacia(); raiz.visible = false; fase = "" },
    paso(dt) {
      if (!raiz.visible || !fase) return; t += dt;
      if (fase === "obj" || fase === "gira") { vel += (.75 - vel) * Math.min(1, dt * 2); rot += vel * dt; mesa.rotation.y = Math.PI + rot; mesa.position.y = Math.sin(t * 1.8) * .05 + (fase === "obj" ? .08 : 0); return }
      if (fase === "abre") {
        const q = quieto ? .3 : 1.25, a = suave(t / q); rot = rA + (rB - rA) * a; mesa.rotation.y = Math.PI + rot; mesa.position.y = Math.sin(Math.min(1, t / q) * Math.PI) * .35; const s = t > q && t < q + .45; mesa.rotation.z = s ? Math.sin(t * 70) * .035 : 0; tapa.rotation.x = s ? Math.abs(Math.sin(t * 46)) * .07 : 0;
        if (s && !son) { son = 1; vibra([18, 30, 18, 30, 18]); suena("cierre") }
        if (t > q + .45) { fase = "abierto"; t = 0; mesa.rotation.z = 0; vibra([40, 30, 90]); suena("cofre"); mon.visible = true; mo = Array.from({length: N}, (_, i) => { const a = Math.random() * 6.28, v = .5 + Math.random() * 1.5; return {x: (Math.random() - .5) * .9, y: -.1, z: (Math.random() - .5) * .5, vx: Math.cos(a) * v, vy: 3.2 + Math.random() * 2.2, vz: Math.sin(a) * v * .7, r: Math.random() * 6, w: 4 + Math.random() * 7, t0: i * .022} }); const L = alAbrir(); lista = L.map((o, i) => { const g = malla("ex_" + o); g.i = i; g.scale.setScalar(.001); prem.add(g); return g }) }
        return
      }
      tapa.rotation.x = rebote(t / .55) * 1.36; mesa.rotation.y = Math.PI + Math.sin(t * .7) * .3 * suave(t / 1.5); luz.intensity = 2.6 * suave(t / .5) * (1 + .08 * Math.sin(t * 9)); brillo.material.opacity = .5 * suave(t / .4);
      if (mon.visible) { mo.forEach((m, i) => { const e = t - m.t0; if (e < 0 || m.y < -.72) M4.scale.setScalar(0); else { m.vy -= 9.8 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.r += m.w * dt; M4.scale.setScalar(1); M4.position.set(m.x, m.y, m.z); M4.rotation.set(m.r, m.r * .7, 0) } M4.updateMatrix(); mon.setMatrixAt(i, M4.matrix) }); mon.instanceMatrix.needsUpdate = true; if (t > 3) mon.visible = false }
      const n = lista.length; for (const g of lista) { const k = rebote((t - .45 - g.i * .35) / .7), x = (g.i - (n - 1) / 2) * 1.0; g.scale.setScalar(Math.max(.001, k * (n > 1 ? .50 : .62))); g.position.set(x * k, .1 + k * 1.05 + Math.sin(t * 2 + g.i) * .05, .75 * k); g.rotation.y = Math.PI + Math.sin(t * 1.3 + g.i) * .7 }
      if (fin && t > (n ? .9 + n * .35 : .8)) { const f = fin; fin = null; f() }
    }};
}
