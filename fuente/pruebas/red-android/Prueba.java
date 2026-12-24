package cl.atrapacuentos.dinorun; import java.net.*;import java.util.*;
public class Prueba{static int bad=0;static void ok(String n,boolean c,Object x){if(!c)bad++;System.out.println((c?"  ok    ":"  FALLA ")+n+"  -> "+x);}
static boolean esp(Juego j,String q,long ms)throws Exception{long f=System.currentTimeMillis()+ms;while(System.currentTimeMillis()<f){for(String s:j.web.ev)if(s.contains(q))return true;Thread.sleep(20);}return false;}
static long cta(Juego j,String q){return j.web.ev.stream().filter(s->s.contains(q)).count();}
static void llama(Object o,String m)throws Exception{try{o.getClass().getDeclaredMethod(m).invoke(o);}catch(NoSuchMethodException e){System.out.println("  (no existe "+m+")");}}
static long hilos(String n){return Thread.getAllStackTraces().keySet().stream().filter(t->t.getName().startsWith(n)).count();}
public static void main(String[] a)throws Exception{
 Juego h=new Juego(),g=new Juego(),t=new Juego();Lan H=new Lan(h),Gu=new Lan(g),Te=new Lan(t);
 H.crear("Sala A","{\"w\":0}");Gu.buscar();boolean v=esp(g,"\"sala\"",4000);ok("la sala se ve por la red (faro UDP)",v,v);
 int p=H.servidor.getLocalPort();Gu.unirse("127.0.0.1",p);ok("conectan los dos",esp(h,"conectado",3000)&&esp(g,"conectado",3000),"");
 for(int i=0;i<500;i++){H.enviar("{\"i\":"+i+"}");Gu.enviar("{\"k\":"+i+"}");}ok("500 mensajes en cada sentido",esp(g,"\"i\":499",3000)&&esp(h,"\"k\":499",3000)&&cta(g,"\"msg\"")==500&&cta(h,"\"msg\"")==500,cta(g,"\"msg\"")+"/"+cta(h,"\"msg\""));
 ok("conectados: sin candado Wi-Fi ni anuncios",(H.candado==null||!H.candado.isHeld())&&(Gu.candado==null||!Gu.candado.isHeld())&&h.N.reg==0&&g.N.bus==0,(H.candado!=null&&H.candado.isHeld())+"/"+(Gu.candado!=null&&Gu.candado.isHeld()));
 Te.unirse("127.0.0.1",p);ok("sala llena: el tercero recibe el aviso",esp(t,"lan-llena",2500),cta(t,"cerrado")+" cierres");
 Thread.sleep(11000);ok("11 s sin jugar: la conexión sigue viva (latido)",cta(h,"cerrado")==0&&cta(g,"cerrado")==0,"");
 Gu.cerrar();ok("el invitado sale: el anfitrion se entera",esp(h,"cerrado",2000),"");Thread.sleep(1500);ok("la sala vuelve a anunciarse con UN solo faro",hilos("lan-faro")==1&&h.N.reg==1,hilos("lan-faro")+" faros");
 // rival que desaparece (Wi-Fi caida / telefono apagado): el socket queda abierto y mudo
 h.web.ev.clear();Socket mudo=new Socket("127.0.0.1",p);esp(h,"conectado",2000);long t0=System.currentTimeMillis();boolean c=esp(h,"cerrado",13000);ok("rival mudo (se queda sin Wi-Fi o se apaga): se detecta",c,(System.currentTimeMillis()-t0)/1000.0+" s");
 h.web.ev.clear();g.web.ev.clear();Gu.unirse("127.0.0.1",p);ok("y el mismo rival puede volver a entrar",esp(g,"conectado",2000)&&esp(h,"conectado",2000)&&!esp(g,"cerrado",800),"");
 h.web.ev.clear();g.web.ev.clear();llama(H,"soltar");ok("soltar: sale el jugador y la sala sigue abierta",esp(g,"cerrado",2000)&&esp(h,"cerrado",2000)&&H.servidor!=null&&!H.servidor.isClosed(),"");
 g.web.ev.clear();h.web.ev.clear();Gu.unirse("127.0.0.1",p);ok("y se puede volver a entrar",esp(g,"conectado",2500)&&esp(h,"conectado",2500),"");
 Gu.cerrar();Thread.sleep(1300);llama(H,"dormir");Thread.sleep(1300);ok("app en segundo plano: la sala deja de anunciar",hilos("lan-faro")==0&&h.N.reg==0,hilos("lan-faro")+" faros");
 llama(H,"despertar");Thread.sleep(300);ok("al volver se anuncia otra vez",hilos("lan-faro")==1&&h.N.reg==1,"");
 Gu.buscar();Thread.sleep(300);llama(Gu,"dormir");Thread.sleep(1300);ok("buscando en segundo plano: se detiene",hilos("lan-oido")==0&&g.N.bus==0,hilos("lan-oido")+" escuchas");g.web.ev.clear();llama(Gu,"despertar");ok("al volver encuentra la sala",esp(g,"\"sala\"",3000),"");
 for(int i=0;i<15;i++){Gu.buscar();H.crear("Sala B","{}");}Thread.sleep(2500);ok("crear/buscar 15 veces no acumula hilos",hilos("lan-faro")==1&&hilos("lan-oido")==1&&hilos("lan-servidor")==1,hilos("lan-")+" hilos");
 for(Lan l:new Lan[]{H,Gu,Te})try{Lan.class.getDeclaredMethod("destruir").invoke(l);}catch(NoSuchMethodException e){l.cerrar();}Thread.sleep(2500);long n=Thread.getAllStackTraces().keySet().stream().filter(x->x.getName().startsWith("lan-")||x.getName().startsWith("pool-")).count();ok("al cerrar el juego no queda ningún hilo",n==0,n);
 System.out.println(bad+" fallas");System.exit(0);}}
