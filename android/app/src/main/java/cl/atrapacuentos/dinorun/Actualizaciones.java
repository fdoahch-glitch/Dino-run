package cl.atrapacuentos.dinorun;

import org.json.JSONObject;

/**
 * De dónde baja el juego sus actualizaciones. La app no inicia sesión en GitHub (y nunca debe llevar un token dentro),
 * así que solo puede leer repos públicos:
 * - Dinorun-actualizaciones: público siempre, guarda solo el juego listo. Sirve aunque el código esté en privado.
 * - Dino-run: el del código. Responde solo mientras está público.
 * Se consultan los dos y gana la versión más alta, así ninguno puede dejar a la app pegada en una versión vieja.
 */
final class Actualizaciones {

    static final String[] REPOS = {
            "https://github.com/fdoahch-glitch/Dinorun-actualizaciones/releases",
            "https://github.com/fdoahch-glitch/Dino-run/releases"
    };

    interface Bajador { String texto(String url) throws Exception; }

    /** El sitio respondió, pero no entrega el archivo (404 = repo privado, inexistente o sin versiones). */
    static final class SinArchivo extends Exception {
        SinArchivo(int codigo) { super("GitHub respondió " + codigo); }
    }

    final String repo;
    final int build;

    private Actualizaciones(String repo, int build) { this.repo = repo; this.build = build; }

    String urlSitio() { return repo + "/download/build-" + build + "/sitio.zip"; }

    /** La versión más nueva publicada, o null si la instalada ya es la última. */
    static Actualizaciones buscar(Bajador b, int instalada) throws Exception {
        Actualizaciones mejor = null;
        Exception falla = null;
        for (String r : REPOS) {
            try {
                int n = new JSONObject(b.texto(r + "/latest/download/version.json")).optInt("build", 0);
                if (mejor == null || n > mejor.build) mejor = new Actualizaciones(r, n);
            } catch (SinArchivo e) {
                // normal: ese repo está privado o todavía no tiene versiones
            } catch (Exception e) {
                falla = e;
            }
        }
        if (mejor != null && mejor.build > instalada) return mejor;
        if (falla != null) throw falla;   // uno no se pudo consultar: no asegurar que "ya tienes la última"
        if (mejor == null) throw new Exception("las actualizaciones no están disponibles por ahora");
        return null;
    }
}
