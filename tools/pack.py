# file:// арқылы ашқанда браузер .glb/.jpg файлдарын fetch-пен жүктей алмайды.
# Сондықтан әр модель мен текстураны assets/packed/*.js ішіне base64 етіп саламыз.  python3 tools/pack.py
import os, base64, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/packed'); os.makedirs(OUT, exist_ok=True)
MIME = {'.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png'}
n = 0
for f in sorted(glob.glob(os.path.join(ROOT, 'assets/models/*.glb')) + glob.glob(os.path.join(ROOT, 'assets/earth/*.jpg')) + glob.glob(os.path.join(ROOT, 'assets/earth/*.png'))):
    rel = os.path.relpath(f, os.path.join(ROOT, 'assets')).replace(os.sep, '/')
    out = os.path.join(OUT, rel.replace('/', '__') + '.js')
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(f): continue
    b = base64.b64encode(open(f, 'rb').read()).decode()
    with open(out, 'w') as o: o.write("(window.PACK=window.PACK||{})['%s']='%s';\n" % (rel, b))
    n += 1
for out in glob.glob(os.path.join(OUT, '*.js')):
    src = os.path.join(ROOT, 'assets', os.path.basename(out)[:-3].replace('__', '/'))
    if not os.path.exists(src): os.remove(out)
print('packed', n)
