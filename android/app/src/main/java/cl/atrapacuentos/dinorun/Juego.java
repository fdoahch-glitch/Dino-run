package cl.atrapacuentos.dinorun;

import android.app.Activity;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.view.Display;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Dino Run como app nativa: un WebView propio a pantalla completa (sin Chrome, sin barras),
 * pantalla a 60 Hz y el juego servido desde la propia app (https://appassets.androidplatform.net).
 * - /assets/site/  = juego que viene dentro del APK
 * - /upd/          = juego actualizado con el botón "Actualización" (files/sitio)
 */
public class Juego extends Activity {

    static final String HOST = "appassets.androidplatform.net";
    static final String REPO = "https://github.com/fdoahch-glitch/Dino-run/releases";

    WebView web;
    WebViewAssetLoader cargador;
    final Handler ui = new Handler(Looper.getMainLooper());
    volatile boolean actualizando = false;
    Lan lan;
    Runnable trasPermiso;

    static final String PERMISO_RED_LOCAL = "android.permission.ACCESS_LOCAL_NETWORK";

    /** Android 17+: la red local (salas LAN) necesita permiso. En Android 16 o menos no se pide nada. */
    void conRedLocal(Runnable r) {
        if (Build.VERSION.SDK_INT >= 37 && checkSelfPermission(PERMISO_RED_LOCAL) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            trasPermiso = r;
            requestPermissions(new String[]{PERMISO_RED_LOCAL}, 77);
        } else r.run();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code != 77) return;
        Runnable r = trasPermiso; trasPermiso = null;
        if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) { if (r != null) r.run(); }
        else if (lan != null) lan.evento("error", "m", "Sin permiso de red local: actívalo en Ajustes > Apps > Dino Run > Dispositivos cercanos.");
    }

    File carpetaSitio() { return new File(getFilesDir(), "sitio"); }

    int versionDescargada() {
        try {
            File f = new File(carpetaSitio(), "version.json");
            if (!f.exists() || !new File(carpetaSitio(), "index.html").exists()) return 0;
            byte[] b = new byte[(int) f.length()];
            try (InputStream in = new java.io.FileInputStream(f)) { in.read(b); }
            return new JSONObject(new String(b, StandardCharsets.UTF_8)).optInt("build", 0);
        } catch (Exception e) { return 0; }
    }

    int versionJuego() { return Math.max(BuildConfig.VERSION_CODE, versionDescargada()); }

    String urlInicio() {
        return versionDescargada() > BuildConfig.VERSION_CODE
                ? "https://" + HOST + "/upd/index.html"
                : "https://" + HOST + "/assets/site/index.html";
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        pedir60Hz();
        rendimientoSostenido();

        carpetaSitio().mkdirs();
        cargador = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .addPathHandler("/upd/", new WebViewAssetLoader.InternalStoragePathHandler(this, carpetaSitio()))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(0xFF25601F);   // verde de la pantalla del logo (#drBoot)
        // Sin capa de hardware propia: evita copiar la pantalla completa en una capa extra cada cuadro.
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return cargador.shouldInterceptRequest(r.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !HOST.equals(r.getUrl().getHost());
            }
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });
        lan = new Lan(this);
        web.addJavascriptInterface(new Puente(), "DinoAndroid");
        setContentView(web);
        ocultarBarras();
        web.loadUrl(urlInicio());

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::atras);
        }
    }

    /** Pide a la pantalla 60 Hz (en celulares de 90/120 Hz el juego queda parejo a 60 FPS). */
    boolean sostenido = false;

    void rendimientoSostenido() {
        try {
            if (Build.VERSION.SDK_INT >= 24) {
                android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
                // Ya NO se activa el modo sostenido: en muchos teléfonos limita la velocidad máxima de CPU/GPU.
                sostenido = pm != null && pm.isSustainedPerformanceModeSupported() && false;
            }
        } catch (Exception ignored) { }
        // Android 15+: que el sistema no baje los Hz de la pantalla para ahorrar batería mientras se juega.
        try { if (Build.VERSION.SDK_INT >= 35) getWindow().setFrameRatePowerSavingsBalanced(false); } catch (Throwable ignored) { }
    }

    String hzPantalla() {
        try { return String.format(java.util.Locale.US, "%.0f", getWindowManager().getDefaultDisplay().getRefreshRate()); }
        catch (Exception e) { return "?"; }
    }

    /** Hz que pide el juego: 60 siempre, salvo con «Desbloquear FPS» (hzMax), que usa la frecuencia más alta de la pantalla. */
    int hzObjetivo = 60;
    boolean hzMax = false;

    void pedir60Hz() {
        try {
            Display d = getWindowManager().getDefaultDisplay();
            Display.Mode act = d.getMode(), mejor = null;
            // se busca cada vez: un plegable puede cambiar de pantalla y no todas tienen los mismos Hz
            if (hzMax) for (String h : hzSoportados().split(",")) hzObjetivo = Math.max(hzObjetivo, Integer.parseInt(h));
            for (Display.Mode m : d.getSupportedModes()) {
                if (m.getPhysicalWidth() != act.getPhysicalWidth() || m.getPhysicalHeight() != act.getPhysicalHeight()) continue;
                // el modo más cercano al pedido; si hay empate de distancia gana el de más Hz
                if (mejor == null || Math.abs(m.getRefreshRate() - hzObjetivo) < Math.abs(mejor.getRefreshRate() - hzObjetivo) - 0.01f) mejor = m;
            }
            if (mejor != null && Math.abs(mejor.getRefreshRate() - hzObjetivo) < 1.5f) {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.preferredDisplayModeId = mejor.getModeId();
                lp.preferredRefreshRate = mejor.getRefreshRate();
                getWindow().setAttributes(lp);
            }
        } catch (Exception ignored) { }
        // Android 15+: algunas marcas suben la pantalla a 90/120 Hz cada vez que se toca, aunque el juego pida 60. A 90 Hz un cuadro
        // que tarda 12 ms se muestra recién al segundo refresco y el juego cae de 60 a 45 FPS: por eso se apaga ese "impulso al tocar".
        try {
            if (Build.VERSION.SDK_INT >= 35) {
                getWindow().setFrameRateBoostOnTouchEnabled(hzObjetivo > 60);
                if (web != null) web.setRequestedFrameRate(hzObjetivo);
            }
        } catch (Throwable ignored) { }
    }

    /** Hz que la pantalla ofrece con la resolución actual, por ejemplo "60,90,120". */
    String hzSoportados() {
        try {
            Display d = getWindowManager().getDefaultDisplay();
            Display.Mode act = d.getMode();
            java.util.TreeSet<Integer> hz = new java.util.TreeSet<>();
            for (Display.Mode m : d.getSupportedModes())
                if (m.getPhysicalWidth() == act.getPhysicalWidth() && m.getPhysicalHeight() == act.getPhysicalHeight()) hz.add(Math.round(m.getRefreshRate()));
            StringBuilder sb = new StringBuilder();
            for (int h : hz) { if (sb.length() > 0) sb.append(','); sb.append(h); }
            return sb.length() > 0 ? sb.toString() : "60";
        } catch (Exception e) { return "60"; }
    }

    @SuppressWarnings("deprecation")
    void ocultarBarras() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    static final String PAUSAR = "(function(){try{if(window.drPausaYa)drPausaYa()}catch(e){}})()";
    boolean visible = false;

    /** Sin foco (cortina de avisos, llamada, diálogo del sistema) el juego se pausa: antes Alan seguía corriendo detrás. */
    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) { ocultarBarras(); pedir60Hz(); }
        else if (web != null) web.evaluateJavascript(PAUSAR, null);
    }
    @Override protected void onStart() {
        super.onStart();
        visible = true;
        if (web != null) web.resumeTimers();
        if (lan != null) lan.despertar();
    }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.resumeTimers(); web.onResume(); } ocultarBarras(); }
    /**
     * Fuera de la vista (inicio, otra app, pantalla apagada): se detienen los temporizadores del juego, que antes seguían
     * gastando batería. Se espera un segundo para que la pausa y el guardado alcancen a terminar. Con un rival conectado
     * se dejan andar, para que el juego atienda sus mensajes.
     */
    @Override protected void onStop() {
        visible = false;
        if (lan != null) lan.dormir();
        ui.postDelayed(this::detenerTemporizadores, 1000);
        super.onStop();
    }

    void detenerTemporizadores() {
        if (visible || web == null) return;
        if (lan != null && lan.conectada()) { ui.postDelayed(this::detenerTemporizadores, 5000); return; }
        web.pauseTimers();
    }

    @Override protected void onPause() {
        if (web != null) { web.evaluateJavascript(PAUSAR, null); web.onPause(); }
        super.onPause();
    }

    @Override protected void onDestroy() {
        ui.removeCallbacksAndMessages(null);
        if (lan != null) lan.destruir();
        // Suelta el WebView viejo (su memoria gráfica se quedaba ocupada al recrear la pantalla)
        if (web != null) { WebView w = web; web = null; w.resumeTimers();   // los temporizadores son de todo el proceso: no dejarlos detenidos para la próxima pantalla
            android.view.ViewParent p = w.getParent(); if (p instanceof android.view.ViewGroup) ((android.view.ViewGroup) p).removeView(w); w.destroy(); }
        super.onDestroy();
    }

    void atras() {
        if (web == null) return;
        web.evaluateJavascript("(function(){try{return !!(window.drAtras&&drAtras())}catch(e){return false}})()", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
        });
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { atras(); }

    void avisarJuego(String estado, String extra) {
        ui.post(() -> {
            if (web != null) web.evaluateJavascript("window.drUpdEstado&&drUpdEstado({estado:'" + estado + "'" + extra + "})", null);
        });
    }

    /* ---------------- Actualización desde GitHub ---------------- */
    void buscarActualizacion() {
        if (actualizando) return;
        actualizando = true;
        new Thread(() -> {
            File tmp = new File(getFilesDir(), "sitio_nuevo"), zip = new File(getCacheDir(), "sitio.zip");
            try {
                JSONObject v = new JSONObject(new String(bajar(REPO + "/latest/download/version.json"), StandardCharsets.UTF_8));
                int nueva = v.optInt("build", 0);
                if (nueva <= versionJuego()) { avisarJuego("al-dia", ",version:" + versionJuego()); return; }
                HttpURLConnection c = abrir(REPO + "/download/build-" + nueva + "/sitio.zip");
                long total = c.getContentLength(), leido = 0; int ultimo = -1;
                try (InputStream in = new BufferedInputStream(c.getInputStream()); OutputStream out = new FileOutputStream(zip)) {
                    byte[] buf = new byte[1 << 16]; int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n); leido += n;
                        int pct = total > 0 ? (int) (leido * 100 / total) : 0;
                        if (pct != ultimo) { ultimo = pct; avisarJuego("descargando", ",pct:" + pct); }
                    }
                }
                if (total > 0 && leido != total) throw new Exception("descarga incompleta");
                avisarJuego("instalando", "");
                borrar(tmp); tmp.mkdirs();
                String base = tmp.getCanonicalPath() + File.separator;
                try (ZipInputStream z = new ZipInputStream(new BufferedInputStream(new java.io.FileInputStream(zip)))) {
                    ZipEntry e; byte[] buf = new byte[1 << 16];
                    while ((e = z.getNextEntry()) != null) {
                        File f = new File(tmp, e.getName());
                        if (!f.getCanonicalPath().startsWith(base)) throw new Exception("zip inválido");
                        if (e.isDirectory()) { f.mkdirs(); continue; }
                        f.getParentFile().mkdirs();
                        try (OutputStream out = new FileOutputStream(f)) { int n; while ((n = z.read(buf)) > 0) out.write(buf, 0, n); }
                    }
                }
                if (!new File(tmp, "index.html").exists()) throw new Exception("paquete sin juego");
                try (OutputStream out = new FileOutputStream(new File(tmp, "version.json"))) {
                    out.write(("{\"build\":" + nueva + "}").getBytes(StandardCharsets.UTF_8));
                }
                File viejo = new File(getFilesDir(), "sitio_viejo");
                borrar(viejo);
                carpetaSitio().renameTo(viejo);
                if (!tmp.renameTo(carpetaSitio())) { viejo.renameTo(carpetaSitio()); throw new Exception("no se pudo instalar"); }
                borrar(viejo);
                avisarJuego("listo", ",version:" + nueva);
                ui.postDelayed(() -> { if (web != null) { web.clearCache(true); web.loadUrl(urlInicio()); } }, 1200);
            } catch (Exception e) {
                borrar(tmp);
                String m = motivo(e);
                avisarJuego("error", ",msg:'" + m + "'");
            } finally {
                zip.delete();
                actualizando = false;
            }
        }).start();
    }

    /** Mensaje claro y seguro para meterlo en el JavaScript (sin comillas ni saltos de línea). */
    static String motivo(Exception e) {
        if (e instanceof java.net.UnknownHostException || e instanceof java.net.ConnectException || e instanceof java.net.NoRouteToHostException) return "no hay conexión a Internet";
        if (e instanceof java.net.SocketTimeoutException) return "la conexión está muy lenta, inténtalo de nuevo";
        if (e instanceof java.net.SocketException || e instanceof java.io.EOFException || e instanceof java.net.ProtocolException || e instanceof javax.net.ssl.SSLException) return "se cortó la conexión, inténtalo de nuevo";
        String m = String.valueOf(e.getMessage());
        if (m.contains("ENOSPC") || m.contains("No space left")) return "no queda espacio en el teléfono";
        return m.replaceAll("[^\\p{L}\\p{N} .,:/-]", " ");
    }

    static HttpURLConnection abrir(String url) throws Exception {
        for (int i = 0; i < 6; i++) {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "DinoRun-App");
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) { url = new URL(new URL(url), c.getHeaderField("Location")).toString(); c.disconnect(); continue; }
            if (code != 200) throw new Exception("GitHub respondió " + code);
            return c;
        }
        throw new Exception("demasiadas redirecciones");
    }

    static byte[] bajar(String url) throws Exception {
        HttpURLConnection c = abrir(url);
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            return o.toByteArray();
        }
    }

    static void borrar(File f) {
        if (f == null || !f.exists()) return;
        File[] h = f.listFiles();
        if (h != null) for (File x : h) borrar(x);
        f.delete();
    }

    /* ---------------- Guardar archivos (informe 📊, ajustes) en Descargas ---------------- */
    String guardar(String nombre, String texto, String mime) {
        try {
            byte[] datos = texto.getBytes(StandardCharsets.UTF_8);
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, nombre);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DinoRun");
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(datos); }
                return "Guardado en Descargas/DinoRun/" + nombre;
            } else {
                File d = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                File f = new File(d, nombre);
                try (OutputStream o = new FileOutputStream(f)) { o.write(datos); }
                return "Guardado en " + f.getAbsolutePath();
            }
        } catch (Exception e) {
            return "No se pudo guardar: " + e.getMessage();
        }
    }

    class Puente {
        /** Pide 60, 90 o 120 Hz a la pantalla y apaga «Desbloquear FPS». */
        @JavascriptInterface public void pedirHz(int hz) { ui.post(() -> { hzMax = false; hzObjetivo = (hz == 90 || hz == 120) ? hz : 60; pedir60Hz(); }); }
        /** «Desbloquear FPS»: la frecuencia más alta que tenga la pantalla (90, 120, 144…). */
        @JavascriptInterface public void pedirHzMax() { ui.post(() -> { hzMax = true; pedir60Hz(); }); }
        /** Pantalla siempre encendida solo mientras se corre o hay sala de red; en menús y en pausa se apaga según el teléfono. */
        @JavascriptInterface public void mantenerPantalla(boolean si) {
            ui.post(() -> {
                if (si) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public String hzSoportados() { return Juego.this.hzSoportados(); }
        @JavascriptInterface public void buscarActualizacion() { Juego.this.buscarActualizacion(); }
        @JavascriptInterface public String version() { return "app " + BuildConfig.VERSION_CODE + " · juego " + versionJuego() + " · pantalla " + hzPantalla() + " Hz · sostenido " + (sostenido ? "sí" : "no") + " · modo juego sí"; }
        /* ---- juego en red local (misma Wi-Fi) ---- */
        @JavascriptInterface public void lanCrear(String nombre, String info) { ui.post(() -> conRedLocal(() -> lan.crear(nombre, info))); }
        @JavascriptInterface public void lanActualizar(String nombre, String info) { lan.actualizar(nombre, info); }
        @JavascriptInterface public void lanBuscar() { ui.post(() -> conRedLocal(() -> lan.buscar())); }
        @JavascriptInterface public void lanUnirse(String ip, String puerto) {
            int p; try { p = Integer.parseInt(puerto); } catch (Exception e) { return; }
            final int pp = p; ui.post(() -> conRedLocal(() -> lan.unirse(ip, pp)));
        }
        @JavascriptInterface public void lanEnviar(String texto) { lan.enviar(texto); }
        @JavascriptInterface public void lanCerrar() { lan.cerrar(); }
        @JavascriptInterface public void lanSoltar() { lan.soltar(); }
        @JavascriptInterface public String guardarArchivo(String nombre, String texto, String mime) {
            String r = guardar(nombre, texto, mime == null ? "text/plain" : mime);
            ui.post(() -> Toast.makeText(Juego.this, r, Toast.LENGTH_LONG).show());
            return r;
        }
    }
}
