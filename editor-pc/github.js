/* Todo lo que el editor hace con GitHub: bajar el juego (carpeta www/) y subir los cambios. */
const fs = require('fs');
const path = require('path');

const API = 'https://api.github.com';
/* dentro del programa se usa la red de Chromium (proxy y certificados de Windows); fuera, fetch normal */
let netFetch = null; try { const e = require('electron'); if (e && e.net && e.net.fetch) netFetch = e.net.fetch.bind(e.net); } catch (e) {}
const pedir = (url, op) => (netFetch || fetch)(url, op);

class GitHub {
  constructor({ repo, rama, token }) {
    this.repo = repo; this.rama = rama; this.token = token;
  }
  async api(ruta, opciones = {}) {
    const r = await pedir(API + ruta, {
      ...opciones,
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer ' + this.token,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'editor-dinorun',
        ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
        ...(opciones.headers || {})
      }
    });
    if (!r.ok) {
      let msg = r.status + ' ' + r.statusText;
      try { const j = await r.json(); if (j.message) msg = j.message + ' (' + r.status + ')'; } catch (e) {}
      if (r.status === 401) msg = 'El token no es válido o venció. Pega uno nuevo en Archivo → Cambiar token.';
      if (r.status === 404) msg = 'No encuentro el repositorio "' + this.repo + '" o la rama "' + this.rama + '" (o el token no tiene acceso).';
      if (r.status === 403 && /permission|Resource not accessible/i.test(msg)) msg = 'El token no tiene permiso para escribir en el repositorio (necesita "Contents: Read and write").';
      const e = new Error(msg); e.status = r.status; throw e;
    }
    return opciones.crudo ? r : r.json();
  }
  /* comprueba token y permisos */
  async comprobar() {
    const r = await this.api('/repos/' + this.repo);
    const puede = r.permissions ? !!r.permissions.push : true;
    await this.api('/repos/' + this.repo + '/branches/' + encodeURIComponent(this.rama));
    return { nombre: r.full_name, puedeSubir: puede };
  }
  /* baja (o actualiza) la carpeta www/ de la rama a "destino". Solo baja los archivos que cambiaron. */
  async sincronizar(destino, avisar = () => {}) {
    fs.mkdirSync(destino, { recursive: true });
    const marcas = path.join(destino, '.versiones.json');
    let viejo = {}; try { viejo = JSON.parse(fs.readFileSync(marcas, 'utf8')); } catch (e) {}
    avisar('Buscando la versión más nueva del juego en GitHub…', 0);
    const arbol = await this.api('/repos/' + this.repo + '/git/trees/' + encodeURIComponent(this.rama) + '?recursive=1');
    if (arbol.truncated) throw new Error('El repositorio es demasiado grande para leerlo de una vez.');
    const archivos = arbol.tree.filter(t => t.type === 'blob' && t.path.startsWith('www/'));
    if (!archivos.find(a => a.path === 'www/index.html')) throw new Error('La rama "' + this.rama + '" no tiene www/index.html');
    const nuevo = {};
    const faltan = archivos.filter(a => { const rel = a.path.slice(4); nuevo[rel] = a.sha; return viejo[rel] !== a.sha || !fs.existsSync(path.join(destino, rel)); });
    const total = faltan.reduce((s, a) => s + (a.size || 0), 0);
    let hecho = 0, n = 0;
    const uno = async a => {
      const rel = a.path.slice(4), f = path.join(destino, rel);
      const r = await this.api('/repos/' + this.repo + '/git/blobs/' + a.sha, { crudo: true, headers: { Accept: 'application/vnd.github.raw' } });
      const buf = Buffer.from(await r.arrayBuffer());
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f + '.tmp', buf); fs.renameSync(f + '.tmp', f);
      viejo[rel] = a.sha; fs.writeFileSync(marcas, JSON.stringify(viejo));
      hecho += a.size || buf.length; n++;
      avisar('Bajando el juego: ' + n + ' de ' + faltan.length + ' archivos (' + (hecho / 1048576).toFixed(1) + ' de ' + (total / 1048576).toFixed(1) + ' MB)', total ? hecho / total : 1);
    };
    const cola = faltan.slice();
    await Promise.all([0, 1, 2, 3].map(async () => { while (cola.length) await uno(cola.shift()); }));
    /* quitar archivos que ya no están en GitHub */
    for (const rel of Object.keys(viejo)) if (!(rel in nuevo)) { try { fs.unlinkSync(path.join(destino, rel)); } catch (e) {} delete viejo[rel]; }
    fs.writeFileSync(marcas, JSON.stringify(nuevo));
    avisar(faltan.length ? 'Juego actualizado.' : 'El juego ya estaba al día.', 1);
    return { bajados: faltan.length, total: archivos.length };
  }
  /* sube varios archivos en un solo commit a la rama. archivos: [{ruta, contenido(Buffer|string)}] */
  async subir(archivos, mensaje) {
    const ref = await this.api('/repos/' + this.repo + '/git/ref/heads/' + encodeURIComponent(this.rama));
    const padre = ref.object.sha;
    const cm = await this.api('/repos/' + this.repo + '/git/commits/' + padre);
    const items = [];
    for (const a of archivos) {
      const b = await this.api('/repos/' + this.repo + '/git/blobs', { method: 'POST', body: JSON.stringify({ content: Buffer.from(a.contenido).toString('base64'), encoding: 'base64' }) });
      items.push({ path: a.ruta, mode: '100644', type: 'blob', sha: b.sha });
    }
    const arbol = await this.api('/repos/' + this.repo + '/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: cm.tree.sha, tree: items }) });
    const nuevo = await this.api('/repos/' + this.repo + '/git/commits', { method: 'POST', body: JSON.stringify({ message: mensaje, tree: arbol.sha, parents: [padre] }) });
    await this.api('/repos/' + this.repo + '/git/refs/heads/' + encodeURIComponent(this.rama), { method: 'PATCH', body: JSON.stringify({ sha: nuevo.sha, force: false }) });
    return { sha: nuevo.sha, url: 'https://github.com/' + this.repo + '/commit/' + nuevo.sha, blobs: items };
  }
}
module.exports = { GitHub };
