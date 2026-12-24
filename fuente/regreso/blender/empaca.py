"""PNG de los íconos → webp dentro de iconos.js (window.DR_REG_ICO)"""
import base64, glob, io, json, os, sys
from PIL import Image
D = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    b = io.BytesIO(); Image.open(f).convert('RGBA').save(b, 'WEBP', quality=88, method=6)
    D[os.path.splitext(os.path.basename(f))[0]] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
open(sys.argv[2], 'w').write('window.DR_REG_ICO=' + json.dumps(D) + ';\n'); print(len(D), sum(map(len, D.values())) // 1024, 'KB')
