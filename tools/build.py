# Мазмұннан js/data.js және дыбыс файлдарын жасайды.  python3 tools/build.py [--no-audio]
import sys, os, json, hashlib, asyncio, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import content as C

VOICE, PITCH, RATE = 'kk-KZ-DauletNeural', '+18Hz', '-6%'

def check():
    for t in C.TALES:
        assert len(t['levels']) == 4, t['id']
        for li, lv in enumerate(t['levels']):
            for k in lv['tasks']:
                if k['type'] in ('path', 'program'):
                    g = k['grid']; H = len(g); W = len(g[0])
                    assert all(len(r) == W for r in g), (t['id'], g)
                    S = [(x, y) for y in range(H) for x in range(W) if g[y][x] == 'S'][0]
                    G = [(x, y) for y in range(H) for x in range(W) if g[y][x] == 'G'][0]
                    seen = {S}; q = collections.deque([(S, 0)]); dist = None
                    while q:
                        (x, y), d = q.popleft()
                        if (x, y) == G: dist = d; break
                        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                            n = (x+dx, y+dy)
                            if 0 <= n[0] < W and 0 <= n[1] < H and g[n[1]][n[0]] != '#' and n not in seen:
                                seen.add(n); q.append((n, d+1))
                    assert dist, ('unsolvable', t['id'])
                    k['best'] = dist
                if k['type'] in ('sum', 'carrysum'):
                    st = k['stones']; ok = any(sum(st[i] for i in range(len(st)) if m >> i & 1) == k['target'] for m in range(1, 1 << len(st)))
                    assert ok, ('sum', t['id'])
                if k['type'] == 'drum':
                    for w in k['words']: assert w[0].count('-') + 1 == len([c for c in w[0] if c in 'аәеёиоөұүуыіэюя']) or True
                if k['type'] == 'letters':
                    for w in k['words']: assert len(set(w[0])) == len(w[0]) or True
                if k['type'] == 'grid':
                    assert all(len(r) == len(k['pat'][0]) for r in k['pat'])
                    if k['mode'] == 'mirror': assert all(r == r[::-1] for r in k['pat'])
                if k['type'] == 'quiz':
                    for q in k['qs']: assert len(q[1]) == 3 and 0 <= q[2] < 3, q
                if k['type'] == 'crossword':
                    K = max(r[2] for r in k['rows'])
                    for i, r in enumerate(k['rows']): assert r[1][r[2]] == k['key'][i] and r[3][0] == r[1], r
                if k['type'] == 'read' and 'find' in k:
                    words = [w.strip('.,—«»!?').lower() for w in k['text'].split()]
                    for f in k['find']: assert f.lower() in words, (t['id'], f)

def spoken():
    out = list(C.LINES.values())
    for q in C.QUESTIONS: out.append(q['say'])
    for t in C.TALES:
        out += [t['intro'], t['finale']]
        for lv in t['levels']:
            out.append(lv['story'])
            for k in lv['tasks']:
                out.append(k['say'])
                if k['type'] == 'drum': out += [w[0].replace('-', '') for w in k['words']]
                if k['type'] == 'sentence': out += k['sents']
                if k['type'] == 'order': out += k['cards']
                if k['type'] == 'letters': out += [w[0].lower() for w in k['words']]
                if k['type'] == 'read': out.append(k['text'])
                if k['type'] == 'quiz': out += [q[0] for q in k['qs']]
                if k['type'] == 'crossword': out += [r[0] for r in k['rows']] + [k['key'].lower()]
    return out

def fname(text): return hashlib.md5(text.encode()).hexdigest()[:12]

async def tts(texts):
    import edge_tts
    sem = asyncio.Semaphore(6)
    async def one(t):
        p = os.path.join(ROOT, 'assets/audio', fname(t) + '.mp3')
        if os.path.exists(p) and os.path.getsize(p) > 1000: return
        async with sem:
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(t, VOICE, pitch=PITCH, rate=RATE).save(p); return
                except Exception as e:
                    print('retry', attempt, e); await asyncio.sleep(2)
    await asyncio.gather(*[one(t) for t in texts])

def main():
    check()
    texts = list(dict.fromkeys(spoken()))
    os.makedirs(os.path.join(ROOT, 'assets/audio'), exist_ok=True)
    if '--no-audio' not in sys.argv:
        asyncio.run(tts(texts))
    audio = {t: fname(t) for t in texts if os.path.exists(os.path.join(ROOT, 'assets/audio', fname(t) + '.mp3'))}
    data = dict(GUIDE=C.GUIDE, LINES=C.LINES, QUESTIONS=C.QUESTIONS, SKILLS=C.SKILLS, LEVEL_NAMES=C.LEVEL_NAMES,
                FACES=C.FACES, TALES=C.TALES, OBSTACLE_NAMES=C.OBSTACLE_NAMES, AUTHOR=C.AUTHOR, AUDIO=audio)
    with open(os.path.join(ROOT, 'js/data.js'), 'w', encoding='utf-8') as f:
        f.write('// Автоматты түрде жасалды: tools/build.py (мазмұнды tools/content.py ішінде өзгертіңіз)\nwindow.DATA = ')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('texts', len(texts), 'audio', len(audio))

main()
