package cl.atrapacuentos.dinorun;

import android.content.Context;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.net.wifi.WifiManager;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Juego en red local (misma Wi-Fi), sin Internet ni servidor:
 * - El anfitrión abre un socket TCP y anuncia la sala de dos formas a la vez:
 *   NSD/mDNS ("_dinorun._tcp", lo que usan impresoras y Chromecast) y un "faro" UDP por broadcast
 *   en el puerto 47777 cada segundo (como los juegos LAN de PC). Basta con que una de las dos llegue.
 * - El invitado escucha las dos, muestra las salas y se conecta directo al socket del anfitrión.
 * - Los mensajes del juego van como líneas de texto JSON. Todo se avisa al juego con window.drLanEv(json).
 */
final class Lan {
    static final String TIPO = "_dinorun._tcp";
    static final int PUERTO_FARO = 47777;

    final Juego j;
    final NsdManager nsd;
    final WifiManager wifi;
    WifiManager.MulticastLock candado;

    final ExecutorService envio = Executors.newSingleThreadExecutor();
    /** Latido cada 2 s en los dos sentidos: 9 s sin recibir nada = el otro teléfono ya no está. */
    static final int LATIDO_MS = 2000, SIN_SENAL_MS = 9000;
    volatile boolean dormida = false;   // app en segundo plano: no se anuncia ni se busca (batería)
    volatile boolean buscando = false;
    volatile int gen = 0;              // cada crear/buscar/unirse/cerrar invalida los hilos anteriores

    // anfitrión
    ServerSocket servidor;
    volatile String nombreSala = "", infoSala = "{}";
    volatile boolean anunciando = false;
    volatile int faro = 0;             // cada anuncio nuevo apaga el faro anterior
    NsdManager.RegistrationListener registro;

    // invitado
    NsdManager.DiscoveryListener busqueda;
    DatagramSocket oido;
    final List<NsdServiceInfo> porResolver = Collections.synchronizedList(new ArrayList<>());
    volatile boolean resolviendo = false;

    // conexión activa
    volatile Socket sock;
    volatile BufferedWriter salida;

    Lan(Juego j) {
        this.j = j;
        nsd = (NsdManager) j.getSystemService(Context.NSD_SERVICE);
        wifi = (WifiManager) j.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
    }

    void evento(JSONObject o) {
        final String js = "window.drLanEv&&drLanEv(" + JSONObject.quote(o.toString()) + ")";
        j.ui.post(() -> { if (j.web != null) j.web.evaluateJavascript(js, null); });
    }

    void evento(String t, Object... kv) {
        try {
            JSONObject o = new JSONObject().put("t", t);
            for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
            evento(o);
        } catch (Exception ignored) { }
    }

    void candado(boolean on) {
        try {
            if (on) {
                if (candado == null && wifi != null) { candado = wifi.createMulticastLock("dinorun-lan"); candado.setReferenceCounted(false); }
                if (candado != null && !candado.isHeld()) candado.acquire();
            } else if (candado != null && candado.isHeld()) candado.release();
        } catch (Exception ignored) { }
    }

    /* ======================= ANFITRIÓN ======================= */
    synchronized void crear(String nombre, String info) {
        cerrar();
        final int g = gen;
        nombreSala = nombre == null || nombre.isEmpty() ? "Sala Dino Run" : nombre;
        infoSala = info == null ? "{}" : info;
        new Thread(() -> {
            try {
                ServerSocket s = new ServerSocket();
                s.setReuseAddress(true);
                s.bind(new InetSocketAddress(0));
                synchronized (Lan.this) { if (g != gen) { s.close(); return; } servidor = s; }
                anunciar(g);
                while (g == gen && !s.isClosed()) {
                    Socket c = s.accept();
                    if (g != gen) { c.close(); break; }
                    if (sock != null && !sock.isClosed()) { rechazar(c); continue; }
                    conectar(c, g, "host");
                }
            } catch (Exception e) {
                if (g == gen) evento("error", "m", "No se pudo crear la sala: " + e.getMessage());
            }
        }, "lan-servidor").start();
    }

    /** Sala llena: se le dice al que llega, para que no crea que se cayó la red. */
    static void rechazar(Socket c) {
        try { c.getOutputStream().write("{\"type\":\"lan-llena\"}\n".getBytes(StandardCharsets.UTF_8)); c.getOutputStream().flush(); c.shutdownOutput(); } catch (Exception ignored) { }
        try { c.close(); } catch (Exception ignored) { }
    }

    synchronized void actualizar(String nombre, String info) {
        if (nombre != null && !nombre.isEmpty()) nombreSala = nombre;
        if (info != null) infoSala = info;
    }

    synchronized void anunciar(final int g) {
        if (anunciando || dormida || g != gen || servidor == null || (sock != null && !sock.isClosed())) return;
        anunciando = true;
        candado(true);
        final int f = ++faro;
        final int puerto = servidor.getLocalPort();
        // 1) NSD / mDNS
        try {
            NsdServiceInfo si = new NsdServiceInfo();
            si.setServiceName(nombreSala);
            si.setServiceType(TIPO);
            si.setPort(puerto);
            registro = new NsdManager.RegistrationListener() {
                @Override public void onServiceRegistered(NsdServiceInfo s) { }
                @Override public void onRegistrationFailed(NsdServiceInfo s, int c) { }
                @Override public void onServiceUnregistered(NsdServiceInfo s) { }
                @Override public void onUnregistrationFailed(NsdServiceInfo s, int c) { }
            };
            nsd.registerService(si, NsdManager.PROTOCOL_DNS_SD, registro);
        } catch (Exception ignored) { registro = null; }
        // 2) faro UDP por broadcast (cada segundo, por todas las redes del teléfono: Wi-Fi y zona Wi-Fi)
        new Thread(() -> {
            try (DatagramSocket ds = new DatagramSocket()) {
                ds.setBroadcast(true);
                while (g == gen && anunciando && f == faro) {
                    byte[] b = new JSONObject().put("dr", 1).put("n", nombreSala).put("p", puerto).put("i", infoSala)
                            .toString().getBytes(StandardCharsets.UTF_8);
                    for (InetAddress dst : destinosBroadcast()) {
                        try { ds.send(new DatagramPacket(b, b.length, dst, PUERTO_FARO)); } catch (Exception ignored) { }
                    }
                    Thread.sleep(1000);
                }
            } catch (Exception ignored) { }
        }, "lan-faro").start();
    }

    synchronized void dejarDeAnunciar() {
        anunciando = false;
        candado(false);
        if (registro != null) { try { nsd.unregisterService(registro); } catch (Exception ignored) { } registro = null; }
    }

    static List<InetAddress> destinosBroadcast() {
        List<InetAddress> l = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress a : ni.getInterfaceAddresses()) {
                    InetAddress b = a.getBroadcast();
                    if (b != null && !l.contains(b)) l.add(b);
                }
            }
        } catch (Exception ignored) { }
        try { l.add(InetAddress.getByName("255.255.255.255")); } catch (Exception ignored) { }
        return l;
    }

    /* ======================= INVITADO ======================= */
    synchronized void buscar() {
        cerrar();
        buscando = true;
        if (!dormida) escuchar();
    }

    synchronized void escuchar() {
        final int g = gen;
        candado(true);
        // 1) faro UDP
        new Thread(() -> {
            try {
                DatagramSocket ds = new DatagramSocket(null);
                ds.setReuseAddress(true);
                ds.setBroadcast(true);
                ds.bind(new InetSocketAddress(PUERTO_FARO));
                ds.setSoTimeout(1000);
                synchronized (Lan.this) { if (g != gen) { ds.close(); return; } oido = ds; }
                byte[] buf = new byte[2048];
                while (g == gen && !ds.isClosed()) {
                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                    try { ds.receive(p); } catch (java.net.SocketTimeoutException t) { continue; }
                    try {
                        JSONObject o = new JSONObject(new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8));
                        if (o.optInt("dr") != 1) continue;
                        String ip = p.getAddress().getHostAddress();
                        int puerto = o.optInt("p");
                        evento("sala", "id", ip + ":" + puerto, "n", o.optString("n", "Sala"), "ip", ip, "p", puerto, "i", o.optString("i", ""));
                    } catch (Exception ignored) { }
                }
            } catch (Exception e) {
                if (g == gen) evento("error", "m", "Búsqueda por Wi-Fi limitada: " + e.getMessage());
            }
        }, "lan-oido").start();
        // 2) NSD / mDNS
        try {
            busqueda = new NsdManager.DiscoveryListener() {
                @Override public void onDiscoveryStarted(String t) { }
                @Override public void onDiscoveryStopped(String t) { }
                @Override public void onStartDiscoveryFailed(String t, int c) { }
                @Override public void onStopDiscoveryFailed(String t, int c) { }
                @Override public void onServiceFound(NsdServiceInfo s) { if (g == gen) { porResolver.add(s); resolverSiguiente(g); } }
                @Override public void onServiceLost(NsdServiceInfo s) { if (g == gen) evento("perdida", "n", s.getServiceName()); }
            };
            nsd.discoverServices(TIPO, NsdManager.PROTOCOL_DNS_SD, busqueda);
        } catch (Exception ignored) { busqueda = null; }
    }

    @SuppressWarnings("deprecation")
    void resolverSiguiente(final int g) {
        synchronized (porResolver) {
            if (resolviendo || porResolver.isEmpty() || g != gen) return;
            resolviendo = true;
            NsdServiceInfo s = porResolver.remove(0);
            try {
                nsd.resolveService(s, new NsdManager.ResolveListener() {
                    @Override public void onResolveFailed(NsdServiceInfo si, int c) {
                        resolviendo = false;
                        if (c == NsdManager.FAILURE_ALREADY_ACTIVE) { porResolver.add(si); j.ui.postDelayed(() -> resolverSiguiente(g), 400); }
                        else resolverSiguiente(g);
                    }
                    @Override public void onServiceResolved(NsdServiceInfo si) {
                        resolviendo = false;
                        if (g == gen && si.getHost() != null) {
                            String ip = si.getHost().getHostAddress();
                            evento("sala", "id", ip + ":" + si.getPort(), "n", si.getServiceName(), "ip", ip, "p", si.getPort());
                        }
                        resolverSiguiente(g);
                    }
                });
            } catch (Exception e) { resolviendo = false; }
        }
    }

    /** La app pasa a segundo plano o se apaga la pantalla: sin anuncios, sin búsqueda y sin candado de Wi-Fi. Una partida ya conectada sigue. */
    synchronized void dormir() {
        if (dormida) return;
        dormida = true;
        if (buscando) { gen++; detenerBusqueda(); candado(false); }
        else if (anunciando) dejarDeAnunciar();
    }

    synchronized void despertar() {
        if (!dormida) return;
        dormida = false;
        if (buscando) escuchar();
        else if (servidor != null) anunciar(gen);
    }

    boolean conectada() { Socket c = sock; return c != null && !c.isClosed(); }

    synchronized void detenerBusqueda() {
        if (busqueda != null) { try { nsd.stopServiceDiscovery(busqueda); } catch (Exception ignored) { } busqueda = null; }
        porResolver.clear();
        resolviendo = false;
        if (oido != null) { try { oido.close(); } catch (Exception ignored) { } oido = null; }
    }

    synchronized void unirse(final String ip, final int puerto) {
        buscando = false;
        detenerBusqueda();
        candado(false);
        gen++;
        Socket previo = sock; sock = null; salida = null;
        if (previo != null) { try { previo.close(); } catch (Exception ignored) { } }
        final int g = gen;
        new Thread(() -> {
            try {
                Socket c = new Socket();
                c.connect(new InetSocketAddress(InetAddress.getByName(ip), puerto), 6000);
                if (g != gen) { c.close(); return; }
                conectar(c, g, "guest");
            } catch (Exception e) {
                if (g == gen) evento("error", "m", "No se pudo entrar a la sala. ¿Siguen en la misma Wi-Fi?");
            }
        }, "lan-unirse").start();
    }

    /* ======================= CONEXIÓN ======================= */
    void conectar(Socket c, final int g, String rol) throws Exception {
        c.setTcpNoDelay(true);
        c.setKeepAlive(true);
        // Sin esto, si el otro perdía la Wi-Fi o se le apagaba el teléfono, Android tardaba hasta 15 minutos en avisar.
        c.setSoTimeout(SIN_SENAL_MS);
        sock = c;
        salida = new BufferedWriter(new OutputStreamWriter(c.getOutputStream(), StandardCharsets.UTF_8));
        if ("host".equals(rol)) dejarDeAnunciar();
        evento("conectado", "rol", rol);
        new Thread(() -> {
            try (BufferedReader in = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8))) {
                String l;
                while (g == gen && (l = in.readLine()) != null) {
                    if (l.equals("{\"lan\":\"ping\"}")) continue;
                    evento("msg", "d", l);
                }
            } catch (Exception ignored) { }
            try { c.close(); } catch (Exception ignored) { }
            synchronized (Lan.this) { if (sock == c) { sock = null; salida = null; } }
            if (g == gen) {
                evento("cerrado");
                if ("host".equals(rol)) anunciar(g);   // la sala vuelve a verse para que otro pueda entrar
            }
        }, "lan-lector").start();
        // latido cada 2 s: mantiene viva la conexión; el que deja de recibirlo cierra y avisa al juego
        new Thread(() -> {
            try { while (g == gen && sock == c) { Thread.sleep(LATIDO_MS); enviar("{\"lan\":\"ping\"}"); } } catch (Exception ignored) { }
        }, "lan-latido").start();
    }

    void enviar(final String texto) {
        final Socket c = sock;
        final BufferedWriter w = salida;
        if (c == null || w == null) return;
        try { envio.execute(() -> {
            try { w.write(texto); w.write('\n'); w.flush(); }
            catch (Exception e) { try { c.close(); } catch (Exception ignored) { } }
        }); } catch (java.util.concurrent.RejectedExecutionException ignored) { }   // la app se está cerrando
    }

    /** Cierre definitivo (la pantalla del juego se destruye): también termina el hilo de envío. */
    void destruir() { cerrar(); envio.shutdown(); }

    /** Corta solo al jugador conectado; la sala sigue abierta (mientras se espera al rival que perdió la red). */
    void soltar() { try { envio.execute(() -> { Socket c = sock; if (c != null) { try { c.close(); } catch (Exception ignored) { } } }); } catch (java.util.concurrent.RejectedExecutionException ignored) { } }

    synchronized void cerrar() {
        gen++;
        buscando = false;
        dejarDeAnunciar();
        detenerBusqueda();
        if (servidor != null) { try { servidor.close(); } catch (Exception ignored) { } servidor = null; }
        Socket c = sock;
        sock = null; salida = null;
        if (c != null) { try { c.close(); } catch (Exception ignored) { } }
        candado(false);
    }
}
