package cl.atrapacuentos.dinorun; import java.util.*;import java.util.concurrent.*;
public class Juego{public final android.net.nsd.NsdManager N=new android.net.nsd.NsdManager();final android.net.wifi.WifiManager W=new android.net.wifi.WifiManager();
public static class Ui{public void post(Runnable r){r.run();}public void postDelayed(Runnable r,long m){}}public static class Web{public final List<String> ev=new CopyOnWriteArrayList<>();public void evaluateJavascript(String s,Object o){ev.add(s.replace("\\",""));}}
public Ui ui=new Ui();public Web web=new Web();public Object getSystemService(String s){return s.equals("nsd")?N:W;}public Juego getApplicationContext(){return this;}}
