# GLB ішіндегі үлкен текстураларды кішірейтеді: python3 tools/glb_shrink.py file.glb [max_px]
import sys, json, struct, io
from PIL import Image
f = sys.argv[1]; mx = int(sys.argv[2]) if len(sys.argv) > 2 else 512
b = open(f, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); off = 20 + jl
bl = struct.unpack('<I', b[off:off + 4])[0]; bin_ = b[off + 8:off + 8 + bl]
views = [bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
for im in j.get('images', []):
    if 'bufferView' not in im: continue
    i = im['bufferView']; img = Image.open(io.BytesIO(views[i]))
    if max(img.size) <= mx and len(views[i]) < 300000: continue
    img.thumbnail((mx, mx)); out = io.BytesIO()
    if img.mode in ('RGBA', 'LA', 'P') and 'A' in img.getbands(): img.save(out, 'PNG', optimize=True); im['mimeType'] = 'image/png'
    else: img.convert('RGB').save(out, 'JPEG', quality=85); im['mimeType'] = 'image/jpeg'
    views[i] = out.getvalue()
nb = b''
for v, d in zip(j['bufferViews'], views):
    nb += b'\0' * ((4 - len(nb) % 4) % 4); v['byteOffset'] = len(nb); v['byteLength'] = len(d); nb += d
nb += b'\0' * ((4 - len(nb) % 4) % 4); j['buffers'][0]['byteLength'] = len(nb)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
o = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(nb)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(nb), b'BIN\0') + nb
open(f, 'wb').write(o); print(f, len(b), '->', len(o))
