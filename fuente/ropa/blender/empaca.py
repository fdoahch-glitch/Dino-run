"""Íconos PNG de kit_ropa.py → ../iconos.js (window.DR_ROPA_ICO).   python empaca.py carpeta_iconos"""
import base64, glob, io, json, os, sys
from PIL import Image
R = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], 'ropa_*.png'))):
    im = Image.open(f).convert('RGBA'); b = io.BytesIO(); im.save(b, 'WEBP', quality=88, method=6); R[os.path.basename(f)[5:-4]] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
s = 'window.DR_ROPA_ICO=' + json.dumps(R) + ';\n'; open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'iconos.js'), 'w').write(s); print(len(R), len(s) // 1024, 'KB')
