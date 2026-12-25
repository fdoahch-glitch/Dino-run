"""Genera la música de Dino Run con ACE-Step 1.5 (licencia MIT) en CPU, igual que se hizo la de Dino Kart.
Uso (lo corre .github/workflows/musica.yml): python generar.py hornitos  → $SALIDA/hornitos_a.wav y hornitos_b.wav
Cada tema sale en dos versiones (a y b, distinta semilla). El bucle, el volumen y la compresión se hacen después con bucle.py."""
import os, sys, traceback

BASE = ("instrumental, no vocals, cheerful adventurous family friendly kids video game music, prehistoric dinosaur adventure in Chile, "
        "catchy memorable melody, steady tempo, clean mix, seamless loop, ")
MUNDO = "bouncy endless runner theme, playful hand drums, round bass, "
# nombre: (descripción, pulsos por minuto, tonalidad, segundos, semillas)
TEMAS = {
    "inicio": ("warm welcoming main menu theme, marimba and charango, pan flute melody, soft hand percussion, ukulele, sunny and curious",
               104, "G major", 72, (101, 202)),
    "hornitos": (MUNDO + "volcanic land with lava, low toms, tribal log drums, playful brass, marimba ostinato, warm and exciting",
                 132, "A minor", 80, (111, 212)),
    "tolar": (MUNDO + "sunny Atacama desert canyon, Andean charango strumming, quena and zampona flutes, bombo drum, shakers, dry wind, bright",
              126, "E minor", 80, (121, 222)),
    "toqui": (MUNDO + "lush green Jurassic valley, bouncy marimba, ocarina, pizzicato strings, wood blocks, birds, joyful",
              128, "D major", 80, (131, 232)),
    "loma_koken": (MUNDO + "wetlands with geysers and rivers, bubbly kalimba, vibraphone, reed flute, water drops, light shuffle, fresh",
                   122, "F major", 80, (141, 242)),
    "cerro_guido": (MUNDO + "snowy Patagonian mountains, heroic french horns, accordion, fiddle, big frame drums, sleigh bells, wide and brave",
                    134, "C major", 80, (151, 252)),
    "jefe": ("exciting boss battle against a giant guardian, fast taiko and tribal drums, bold brass stabs, driving low strings, marimba runs, "
             "tense but fun, heroic, not scary", 150, "D minor", 72, (161, 262)),
}


def main():
    from acestep.handler import AceStepHandler
    from acestep.llm_inference import LLMHandler
    from acestep.inference import GenerationParams, GenerationConfig, generate_music
    salida = os.path.abspath(os.environ.get("SALIDA", "salida"))
    os.makedirs(salida, exist_ok=True)
    dit, llm = AceStepHandler(), LLMHandler()
    dit.initialize_service(project_root=os.environ.get("ACE_ROOT", os.getcwd()), config_path="acestep-v15-turbo", device="cpu")
    hechas = 0
    for tema in sys.argv[1:]:
        texto, bpm, tono, dur, semillas = TEMAS[tema]
        for letra, semilla in zip("ab", semillas):
            nombre = f"{tema}_{letra}"
            try:
                r = generate_music(dit, llm,
                                   GenerationParams(caption=BASE + texto, lyrics="[Instrumental]", instrumental=True, duration=dur, bpm=bpm,
                                                    keyscale=tono, timesignature="4", inference_steps=8, shift=3.0, seed=semilla, thinking=False),
                                   GenerationConfig(batch_size=1, use_random_seed=False, audio_format="wav"),
                                   save_dir=os.path.join(salida, "tmp_" + nombre))
                if not r.success:
                    raise RuntimeError(r.error)
                os.replace(r.audios[0]["path"], os.path.join(salida, nombre + ".wav"))
                hechas += 1
                print("listo", nombre, flush=True)
            except Exception:
                traceback.print_exc()
    sys.exit(0 if hechas else 1)


if __name__ == "__main__":
    main()
