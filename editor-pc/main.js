/* Editor Dino Run para Windows.
   1) Pide una vez el token de GitHub (queda cifrado en este PC).
   2) Baja el juego (carpeta www/ del repositorio) y lo abre con el editor visual encendido.
   3) "⬆ Guardar y subir a GitHub" escribe www/cambios_editor.js en el repositorio: GitHub compila el APK solo. */
const { app, BrowserWindow, ipcMain, shell, safeStorage, Menu, dialog, protocol } = require('electron');
const fs = require('fs');
const path = require('path');
const { GitHub } = require('./github');

const DATOS = app.getPath('userData');
const JUEGO = path.join(DATOS, 'juego');
const RESPALDOS = path.join(app.getPath('documents'), 'Editor Dino Run', 'respaldos');
const CONFIG = path.join(DATOS, 'config.json');
const POR_DEFECTO = { repo: 'fdoahch-glitch/dino-run', rama: 'main' };

let win = null;
const ORIGEN = 'dinorun://juego';
/* origen fijo: así lo que se edita (guardado en el navegador interno) sigue ahí al volver a abrir el programa */
protocol.registerSchemesAsPrivileged([{ scheme: 'dinorun', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

/* ---------- configuración (token cifrado con la cuenta de Windows) ---------- */
function leerConfig() {
  let c = {}; try { c = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch (e) {}
  let token = '';
  try { if (c.token) token = safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(c.token, 'base64')) : Buffer.from(c.token, 'base64').toString(); } catch (e) {}
  return { repo: c.repo || POR_DEFECTO.repo, rama: c.rama || POR_DEFECTO.rama, token };
}
function guardarConfig({ repo, rama, token }) {
  const t = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(token).toString('base64') : Buffer.from(token).toString('base64');
  fs.mkdirSync(DATOS, { recursive: true });
  fs.writeFileSync(CONFIG, JSON.stringify({ repo, rama, token: t }, null, 1));
}
const gh = () => new GitHub(leerConfig());

/* ---------- el juego se sirve desde la carpeta bajada (dinorun://juego/...) ---------- */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.ktx2': 'image/ktx2' };
function registrarProtocolo() {
  protocol.handle('dinorun', async req => {
    let rel = decodeURIComponent(new URL(req.url).pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const f = path.normalize(path.join(JUEGO, rel));
    if (!f.startsWith(JUEGO + path.sep)) return new Response('', { status: 403 });
    let buf;
    try { buf = await fs.promises.readFile(f); } catch (e) { return new Response('', { status: 404 }); }
    if (rel === '/index.html') {
      /* el editor visual se enciende solo aquí (en el celular el juego no lo trae activo) */
      buf = Buffer.from(buf.toString('utf8').replace(/(<html[^>]*>\s*<head[^>]*>)/i, '$1<script>window.DR_EDITOR=1;window.DR_EDITOR_PC=1;</script>'), 'utf8');
    }
    return new Response(buf, { status: 200, headers: { 'Content-Type': TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' } });
  });
}

/* ---------- ventana ---------- */
function abrirVentana() {
  win = new BrowserWindow({
    width: 1400, height: 860, minWidth: 420, minHeight: 600, show: false, backgroundColor: '#2b170a',
    title: 'Editor Dino Run', icon: path.join(__dirname, 'icono.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: false, backgroundThrottling: false }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGEN) && !url.startsWith('file:')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  win.loadFile(path.join(__dirname, 'inicio.html'));
}
function abrirJuego() { win.loadURL(ORIGEN + '/index.html'); }
function irAlInicio(modo) { win.loadFile(path.join(__dirname, 'inicio.html'), { query: { modo: modo || '' } }); }

function vista(tipo) {
  if (!win) return;
  if (win.isMaximized()) win.unmaximize();
  if (win.isFullScreen()) win.setFullScreen(false);
  if (tipo === 'movil') win.setContentSize(430, 900);
  else win.maximize();
  win.center();
}

function menu() {
  const m = Menu.buildFromTemplate([
    { label: 'Archivo', submenu: [
      { label: 'Bajar de nuevo el juego desde GitHub', accelerator: 'F5', click: () => irAlInicio('sync') },
      { label: 'Cambiar token / repositorio', click: () => irAlInicio('token') },
      { type: 'separator' },
      { label: 'Abrir carpeta de respaldos', click: () => { fs.mkdirSync(RESPALDOS, { recursive: true }); shell.openPath(RESPALDOS); } },
      { label: 'Ver el repositorio en GitHub', click: () => shell.openExternal('https://github.com/' + leerConfig().repo) },
      { label: 'Ver compilaciones del APK', click: () => shell.openExternal('https://github.com/' + leerConfig().repo + '/actions') },
      { type: 'separator' },
      { label: 'Borrar los cambios locales del editor', click: borrarLocales },
      { type: 'separator' },
      { role: 'quit', label: 'Salir' }
    ] },
    { label: 'Vista', submenu: [
      { label: 'Tamaño celular (vertical)', accelerator: 'CmdOrCtrl+1', click: () => vista('movil') },
      { label: 'Tamaño PC (pantalla completa de la ventana)', accelerator: 'CmdOrCtrl+2', click: () => vista('pc') },
      { role: 'togglefullscreen', label: 'Pantalla completa' },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Zoom normal' }, { role: 'zoomIn', label: 'Acercar' }, { role: 'zoomOut', label: 'Alejar' },
      { type: 'separator' },
      { label: 'Recargar', accelerator: 'CmdOrCtrl+R', click: () => win && win.webContents.reload() },
      { role: 'toggleDevTools', label: 'Herramientas de desarrollo' }
    ] },
    { label: 'Ayuda', submenu: [
      { label: 'Cómo se usa', click: () => dialog.showMessageBox(win, { type: 'info', title: 'Editor Dino Run', message: 'Cómo se usa',
        detail: '1. El editor se abre solo al cargar el juego (botón ✏️ para volver a abrirlo).\n2. Elige una pestaña: Pantallas, Mundos, Tienda, Dinos y mascotas o Economía. Cada elemento muestra su imagen.\n3. Arrastra archivos (imágenes o .glb) desde Windows y suéltalos sobre el elemento que quieres cambiar.\n4. En Pantallas puedes mover y agrandar botones y textos, cambiar el fondo, la imagen de cada botón y sus textos. Usa Vista → Tamaño celular para editar la versión del celular.\n5. Toca "⬆ Guardar y subir a GitHub". GitHub compila el APK nuevo en unos minutos y en el celular tocas ⟳ Actualización.' }) }
    ] }
  ]);
  Menu.setApplicationMenu(m);
}

async function borrarLocales() {
  const r = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Cancelar', 'Borrar'], defaultId: 0, cancelId: 0, title: 'Borrar cambios locales',
    message: '¿Borrar los cambios que aún no subiste?', detail: 'El editor vuelve a mostrar lo que hay en GitHub. Lo que ya subiste no se pierde.' });
  if (r.response !== 1) return;
  await win.webContents.session.clearStorageData({ storages: ['localstorage', 'indexdb'] });
  win.webContents.reload();
}

/* ---------- mensajes de las páginas ---------- */
ipcMain.handle('config', () => { const c = leerConfig(); return { repo: c.repo, rama: c.rama, hayToken: !!c.token, hayJuego: fs.existsSync(path.join(JUEGO, 'index.html')) }; });
ipcMain.handle('guardarToken', async (e, { repo, rama, token }) => {
  repo = String(repo || '').trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '');
  rama = String(rama || '').trim() || 'main';
  token = String(token || '').trim() || leerConfig().token;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return { ok: false, error: 'El repositorio debe ser usuario/nombre, por ejemplo fdoahch-glitch/dino-run' };
  if (!token) return { ok: false, error: 'Pega el token.' };
  try {
    const r = await new GitHub({ repo, rama, token }).comprobar();
    if (!r.puedeSubir) return { ok: false, error: 'Ese token puede leer pero no escribir en ' + r.nombre + '. Dale el permiso "Contents: Read and write".' };
    guardarConfig({ repo, rama, token });
    return { ok: true };
  } catch (err) { return { ok: false, error: err.message }; }
});
ipcMain.handle('sincronizar', async e => {
  const avisar = (texto, p) => { try { e.sender.send('progreso', { texto, p }); } catch (_) {} };
  try { const r = await gh().sincronizar(JUEGO, avisar); return { ok: true, ...r }; }
  catch (err) { return { ok: false, error: err.message, hayJuego: fs.existsSync(path.join(JUEGO, 'index.html')) }; }
});
ipcMain.handle('abrirJuego', () => { abrirJuego(); });
ipcMain.handle('abrir', (e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
ipcMain.handle('publicar', async (e, paquete, nota) => {
  try {
    if (!paquete || typeof paquete !== 'object') throw new Error('No hay cambios para subir.');
    const fecha = new Date();
    const js = '/* Cambios hechos con el Editor de Dino Run para Windows (' + fecha.toLocaleString('es-CL') + ').\n   Lo escribe el editor al tocar "Guardar y subir a GitHub". No editar a mano. */\nwindow.DR_EDITOR_PACK=' + JSON.stringify(paquete) + ';\n';
    const mb = Buffer.byteLength(js) / 1048576;
    if (mb > 95) throw new Error('Los cambios pesan ' + mb.toFixed(0) + ' MB y GitHub acepta hasta 100 MB por archivo. Usa GLB más livianos (menos de 5 MB cada uno).');
    /* respaldo local antes de subir */
    fs.mkdirSync(RESPALDOS, { recursive: true });
    const sello = fecha.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    fs.writeFileSync(path.join(RESPALDOS, 'cambios_editor-' + sello + '.js'), js);
    const n = Object.keys(paquete.assets || {}).length;
    const mensaje = 'Editor de Windows: ' + (String(nota || '').trim() || 'cambios del editor visual') + (n ? ' (' + n + ' archivo' + (n > 1 ? 's' : '') + ' de imagen/GLB)' : '');
    const r = await gh().subir([{ ruta: 'www/cambios_editor.js', contenido: js }], mensaje);
    /* el juego local queda igual que GitHub */
    fs.writeFileSync(path.join(JUEGO, 'cambios_editor.js'), js);
    try { const mf = path.join(JUEGO, '.versiones.json'); const v = JSON.parse(fs.readFileSync(mf, 'utf8')); v['cambios_editor.js'] = r.blobs[0].sha; fs.writeFileSync(mf, JSON.stringify(v)); } catch (_) {}
    const c = leerConfig();
    return { ok: true, url: r.url, acciones: 'https://github.com/' + c.repo + '/actions', mb: +mb.toFixed(2) };
  } catch (err) { return { ok: false, error: err.message }; }
});

app.whenReady().then(async () => {
  menu();
  registrarProtocolo();
  abrirVentana();
});
app.on('window-all-closed', () => app.quit());
