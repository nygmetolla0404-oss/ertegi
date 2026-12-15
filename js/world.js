// 3D қозғалтқыш: шынайы Жер шары (Қазақстан картасы) + әр ертегінің ашық әлемі (джойстик / авто жол).
(function () {
  const T = THREE, D = window.DATA;
  T.ColorManagement.legacyMode = false;
  const W = (window.W = {});
  let R, scene, cam, root, mode = 'none';
  const ticks = [], labels = [], clicks = [];
  const ray = new T.Raycaster(), mp = new T.Vector2();
  const orbit = { th: 0, ph: 1, dist: 30, tgt: new T.Vector3(), wantTh: 0, wantPh: 1, wantDist: 30, wantTgt: new T.Vector3(), auto: 0, user: 0, minD: 5, maxD: 60, minPh: 0.2, maxPh: 2.9 };
  let panelPx = 0;
  const loader = new T.GLTFLoader(), tex = new T.TextureLoader();
  const MAN = window.MODELS || {};

  const mats = {};
  const M = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0 }, o))); };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'object' && m.isMaterial ? m : M(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const grp = (...c) => { const g = new T.Group(); c.forEach((x) => x && g.add(x)); return g; };
  const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  W.M = M; W.mesh = mesh; W.grp = grp; W.rnd = rnd;
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.15;

  // ───── МОДЕЛЬДЕР ─────
  const cache = {};
  function loadGLB(key) {
    const m = MAN[key]; if (!m) return Promise.resolve(null);
    if (!cache[m.f]) cache[m.f] = new Promise((res) => {
      const fail = (e) => { console.warn('model', key, e); res(null); };
      if (location.protocol !== 'file:') return loader.load('assets/models/' + m.f, res, undefined, fail);
      packed('models/' + m.f).then((b64) => { const bin = atob(b64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); loader.parse(buf.buffer, '', res, fail); }).catch(fail);
    });
    return cache[m.f];
  }
  // file:// режимі: assets/packed/*.js (tools/pack.py) скрипт ретінде жүктеледі
  const packQ = {};
  function packed(rel) {
    window.PACK = window.PACK || {};
    if (window.PACK[rel]) return Promise.resolve(window.PACK[rel]);
    return packQ[rel] || (packQ[rel] = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'assets/packed/' + rel.replace(/\//g, '__') + '.js'; sc.onload = () => (window.PACK[rel] ? res(window.PACK[rel]) : rej('empty')); sc.onerror = rej; document.head.append(sc); }));
  }
  W.packed = packed;
  W.preload = (keys) => Promise.all(keys.map(loadGLB));
  W.spawn = async (key, o = {}) => {
    const m = MAN[key] || {}; const g = await loadGLB(key);
    const holder = new T.Group(), bob = new T.Group(); holder.add(bob);
    if (!g) { bob.add(fallback(key)); return actor(holder, bob, null, m); }
    const inner = T.SkeletonUtils ? T.SkeletonUtils.clone(g.scene) : g.scene.clone(true);
    const tint = o.tint || m.tint;
    inner.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false;
        if (c.material) {
          c.material = Array.isArray(c.material) ? c.material.map((x) => x.clone()) : c.material.clone();
          [].concat(c.material).forEach((mt) => { if (tint && mt.color) mt.color.lerp(new T.Color(tint), 0.6); if (mt.metalness > 0.5) mt.metalness = 0.2; if (mt.map) mt.map.anisotropy = 4; });
        }
      }
    });
    if (m.rotY) inner.rotation.y = m.rotY;
    bob.add(inner);
    const box = new T.Box3().setFromObject(inner), size = box.getSize(new T.Vector3());
    inner.scale.multiplyScalar((o.h || m.h || 1.5) / ((m.fit === 'max' ? Math.max(size.x, size.y, size.z) : size.y) || 1));
    inner.updateMatrixWorld(true);
    const b2 = new T.Box3().setFromObject(inner), c2 = b2.getCenter(new T.Vector3());
    inner.position.x -= c2.x; inner.position.z -= c2.z; inner.position.y -= b2.min.y;
    const A = actor(holder, bob, g.animations, m);
    if (m.ride) { const r = await W.spawn(m.ride, { h: 1.45 }); r.obj.position.set(0, (o.h || m.h) * 0.5, -0.05); bob.add(r.obj); A.rider = r; const pl = A.play; A.play = (k) => { pl(k); r.play('idle'); }; }
    return A;
  };
  function actor(obj, bob, list, m) {
    const A = { obj, mixer: null, cur: null, acts: {}, kind: 'idle', m };
    if (list && list.length) {
      A.mixer = new T.AnimationMixer(obj);
      const find = (n) => n && (list.find((a) => a.name === n) || list.find((a) => a.name.endsWith('|' + n)));
      const am = m.anims || {};
      ['idle', 'walk', 'run', 'act'].forEach((k) => { const c = find(am[k]); if (c) A.acts[k] = A.mixer.clipAction(c); });
      if (!A.acts.idle) A.acts.idle = A.mixer.clipAction(list[0]);
      if (!A.acts.walk) A.acts.walk = A.acts.idle;
      if (A.acts.act) { A.acts.act.setLoop(T.LoopOnce, 1); A.acts.act.clampWhenFinished = true; }
    }
    A.play = (k) => {
      A.kind = k; if (!A.mixer) return;
      const a = A.acts[k] || A.acts.idle; if (!a || a === A.cur) return;
      a.reset().fadeIn(0.2).play(); if (A.cur) A.cur.fadeOut(0.2); A.cur = a;
    };
    A.play('idle'); if (A.cur) A.cur.time = Math.random() * 2;
    const ph = Math.random() * 6;
    A.stop = W.tick((t, dt) => {
      if (A.mixer) A.mixer.update(dt);
      const base = m.fly ? (m.flyH || 1) + Math.sin(t * 2 + ph) * 0.15 : 0;
      if (!A.mixer || m.fly) {
        if (A.kind === 'walk' && !m.fly) { bob.position.y = Math.abs(Math.sin(t * 9)) * 0.1; bob.rotation.z = Math.sin(t * 9) * 0.05; }
        else { bob.position.y = base + (m.fly ? 0 : Math.max(0, Math.sin(t * 1.6 + ph)) * 0.015); bob.rotation.z = 0; bob.scale.y = m.fly ? 1 : 1 + Math.sin(t * 2 + ph) * 0.012; }
      }
    });
    return A;
  }
  function fallback(key) {
    if (key === 'baursak') return baursak();
    const g = grp(); const b = mesh(new T.CapsuleGeometry(0.35, 0.7, 6, 12), 0x6a8ad8, 0, 0.7, 0); g.add(b); return g;
  }
  function baursak() {
    const g = grp();
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createRadialGradient(110, 90, 20, 128, 128, 150); gr.addColorStop(0, '#ffd98a'); gr.addColorStop(0.55, '#e99a2b'); gr.addColorStop(1, '#9a5210'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(110,55,10,${Math.random() * 0.18})`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, Math.random() * 4, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    const b = mesh(new T.SphereGeometry(0.5, 40, 30), new T.MeshStandardMaterial({ map: t, roughness: 0.5, bumpMap: t, bumpScale: 0.03 }), 0, 0.48, 0); b.scale.set(1, 0.88, 1); g.add(b);
    [-1, 1].forEach((s) => { g.add(mesh(new T.SphereGeometry(0.09, 16, 12), 0xffffff, s * 0.16, 0.6, 0.41), mesh(new T.SphereGeometry(0.055, 12, 10), 0x1a1a2e, s * 0.16, 0.61, 0.49), mesh(new T.SphereGeometry(0.06, 12, 10), M(0xff6a5a, { roughness: 1 }), s * 0.28, 0.46, 0.37)); });
    const sm = mesh(new T.TorusGeometry(0.12, 0.022, 8, 16, Math.PI), 0x6b2a12, 0, 0.45, 0.44); sm.rotation.z = Math.PI; g.add(sm);
    return g;
  }

  // ───── ПРОПТАР ─────
  const P = (W.P = {
    tree(r = Math.random, c) { const s = 0.9 + r() * 0.6, g = grp(mesh(new T.CylinderGeometry(0.16 * s, 0.28 * s, 2.2 * s, 8), 0x6e4322, 0, 1.1 * s, 0)); const col = new T.Color(c || [0x1f9e3a, 0x2fb944, 0x48c43c][(r() * 3) | 0]); for (let i = 0; i < 6; i++) g.add(mesh(new T.IcosahedronGeometry((0.75 + r() * 0.5) * s, 1), M(col.clone().offsetHSL(0, 0.05, (r() - 0.5) * 0.08).getHex(), { flatShading: true }), (r() - 0.5) * 1.3 * s, (2.3 + r() * 1.2) * s, (r() - 0.5) * 1.3 * s)); return g; },
    pine(r = Math.random, snow) { const s = 0.9 + r() * 0.8, g = grp(mesh(new T.CylinderGeometry(0.12 * s, 0.2 * s, 1 * s, 7), 0x5e3519, 0, 0.5 * s, 0)); for (let i = 0; i < 4; i++) { g.add(mesh(new T.ConeGeometry((1.25 - i * 0.25) * s, 1.4 * s, 9), M(0x146b2e, { flatShading: true }), 0, (1.2 + i * 0.75) * s, 0)); if (snow) g.add(mesh(new T.ConeGeometry((0.6 - i * 0.12) * s, 0.55 * s, 9), 0xffffff, 0, (1.6 + i * 0.75) * s, 0)); } return g; },
    birch(r = Math.random) { const s = 0.9 + r() * 0.5, g = grp(mesh(new T.CylinderGeometry(0.1, 0.14, 3 * s, 8), 0xf2efe6, 0, 1.5 * s, 0)); for (let i = 0; i < 5; i++) g.add(mesh(new T.IcosahedronGeometry(0.6 * s, 1), M(0x6cc22b, { flatShading: true }), (r() - 0.5) * s, (2.8 + r() * 0.9) * s, (r() - 0.5) * s)); return g; },
    poplar(r = Math.random) { const s = 1 + r() * 0.5, g = grp(mesh(new T.CylinderGeometry(0.12, 0.18, 1.4 * s, 8), 0x5e3519, 0, 0.7 * s, 0)); const c = mesh(new T.SphereGeometry(0.9 * s, 12, 10), M(0x2c9a32, { flatShading: true }), 0, 3 * s, 0); c.scale.y = 2.3; g.add(c); return g; },
    palm(r = Math.random) { const g = grp(); let x = 0, y = 0; for (let i = 0; i < 8; i++) { g.add(mesh(new T.CylinderGeometry(0.15, 0.19, 0.55, 8), 0x9a6634, x, y + 0.27, 0)); y += 0.5; x += 0.08; } for (let i = 0; i < 8; i++) { const p = new T.Group(); p.position.set(x, y, 0); const l = mesh(new T.ConeGeometry(0.32, 2.4, 4), M(0x17a33f, { flatShading: true }), 1.1, 0, 0); l.rotation.z = Math.PI / 2.2; p.add(l); p.rotation.y = (i / 8) * 6.28; p.rotation.z = -0.35; g.add(p); } return g; },
    rock(r = Math.random, c = 0x7d818c) { const m = mesh(new T.DodecahedronGeometry(0.5 + r() * 0.8, 1), M(c, { flatShading: true, roughness: 0.95 }), 0, 0.2, 0); m.scale.set(1, 0.55 + r() * 0.3, 0.9); m.rotation.y = r() * 6; return grp(m); },
    bush(r = Math.random) { const g = grp(); for (let i = 0; i < 5; i++) g.add(mesh(new T.IcosahedronGeometry(0.45 + r() * 0.2, 1), M(0x239b35, { flatShading: true }), (r() - 0.5) * 0.9, 0.35, (r() - 0.5) * 0.9)); return g; },
    flowers(r = Math.random) { const g = grp(); const cs = [0xff1f5a, 0xffc400, 0xffffff, 0x8b3dff, 0xff5a00, 0x1f7bff]; for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 1.3, z = (r() - 0.5) * 1.3; g.add(mesh(new T.CylinderGeometry(0.02, 0.02, 0.45, 4), 0x1f7a1f, x, 0.22, z), mesh(new T.SphereGeometry(0.11, 8, 6), M(cs[(r() * cs.length) | 0], { emissive: 0x111111 }), x, 0.48, z)); } return g; },
    mountain(h = 14, snow = true) { const g = grp(mesh(new T.ConeGeometry(h * 0.62, h, 9), M(0x5d6378, { flatShading: true }), 0, h / 2, 0)); if (snow) g.add(mesh(new T.ConeGeometry(h * 0.25, h * 0.4, 9), M(0xffffff, { flatShading: true }), 0, h * 0.8, 0)); return g; },
    yurt() { return grp(mesh(new T.CylinderGeometry(1.6, 1.6, 1.4, 28), 0xf7f0e0, 0, 0.7, 0), mesh(new T.ConeGeometry(1.75, 1, 28), 0xece0c4, 0, 1.9, 0), mesh(new T.CylinderGeometry(1.62, 1.62, 0.22, 28), 0xc62828, 0, 1.05, 0), mesh(new T.CylinderGeometry(0.32, 0.32, 0.12, 14), 0xa86b32, 0, 2.42, 0), mesh(new T.BoxGeometry(0.7, 1.05, 0.12), 0xc62828, 0, 0.52, 1.58)); },
    house() { const g = grp(mesh(new T.BoxGeometry(2.4, 1.7, 2.2), 0xf4d19b, 0, 0.85, 0), mesh(new T.BoxGeometry(0.55, 1, 0.08), 0x7a4a26, 0, 0.5, 1.11), mesh(new T.BoxGeometry(0.5, 0.5, 0.08), 0x7fd3ff, 0.72, 1.05, 1.11)); const r = mesh(new T.ConeGeometry(2, 1.3, 4), 0xd63b3b, 0, 2.35, 0); r.rotation.y = Math.PI / 4; g.add(r); return g; },
    pond(rad = 2) { const g = grp(); const w = mesh(new T.CircleGeometry(rad, 32), waterMat(), 0, 0.08, 0); w.rotation.x = -Math.PI / 2; w.castShadow = false; g.add(w); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; const s = P.rock(Math.random, 0xa9adb8); s.scale.setScalar(0.45); s.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad); g.add(s); } return g; },
    haystack() { const m = mesh(new T.SphereGeometry(1, 16, 12), M(0xe9b11a, { flatShading: true }), 0, 0.7, 0); m.scale.set(1, 1.2, 1); return grp(m); },
    crystal(c = 0x2fd0ff) { const g = grp(); [[0, 0, 1.4], [0.45, 0.2, 0.9], [-0.4, -0.2, 1]].forEach(([x, z, s]) => { const m = mesh(new T.OctahedronGeometry(0.45 * s, 0), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, roughness: 0.2, flatShading: true }), x, 0.6 * s, z); m.scale.y = 2; g.add(m); }); return g; },
    stalag() { const s = 0.6 + Math.random(); return grp(mesh(new T.ConeGeometry(0.35 * s, 2.2 * s, 7), M(0x3f2a80, { flatShading: true }), 0, 1.1 * s, 0)); },
    shroom(c = 0x4ff7ff) { return grp(mesh(new T.CylinderGeometry(0.07, 0.09, 0.4, 8), 0xf0eaff, 0, 0.2, 0), mesh(new T.SphereGeometry(0.28, 14, 8, 0, 6.28, 0, 1.57), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 }), 0, 0.38, 0)); },
    saxaul(r = Math.random) { const g = grp(); for (let i = 0; i < 5; i++) { const b = mesh(new T.CylinderGeometry(0.05, 0.1, 1.4, 5), 0x6e4e2e, 0, 0.6, 0); b.rotation.z = (i - 2) * 0.35; b.rotation.y = i * 1.3; g.add(b); g.add(mesh(new T.IcosahedronGeometry(0.35, 0), M(0x7fa33a, { flatShading: true }), Math.sin(i * 1.3) * 0.5, 1.2, Math.cos(i * 1.3) * 0.4)); } return g; },
    reed(r = Math.random) { const g = grp(); for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6, h = 1.1 + r() * 0.7; g.add(mesh(new T.CylinderGeometry(0.025, 0.03, h, 4), 0x5f9a2a, x, h / 2, z), mesh(new T.CapsuleGeometry(0.06, 0.25, 4, 6), 0x6e3e1e, x, h, z)); } return g; },
    cloud(s = 1) { const g = grp(); [[0, 0, 0, 1], [0.9, -0.1, 0.2, 0.75], [-0.9, -0.15, 0, 0.7], [0.3, 0.45, 0, 0.7]].forEach(([x, y, z, r]) => g.add(mesh(new T.SphereGeometry(r * s, 16, 12), M(0xffffff, { roughness: 1 }), x * s, y * s, z * s))); return g; },
    rainbow() { const g = grp(); [0xff1f3d, 0xff8a00, 0xffd400, 0x2ecc40, 0x1e90ff, 0x8a2be2].forEach((c, i) => g.add(mesh(new T.TorusGeometry(3.4 - i * 0.22, 0.12, 8, 48, Math.PI), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })))); return g; },
    nest() { const g = grp(); const t = mesh(new T.TorusGeometry(0.6, 0.25, 8, 18), M(0x8d6e43, { flatShading: true }), 0, 0.25, 0); t.rotation.x = Math.PI / 2; g.add(t); [[-0.15, 0], [0.18, 0.1], [0, -0.2]].forEach(([x, z]) => { const e = mesh(new T.SphereGeometry(0.18, 12, 10), 0xfff3d6, x, 0.3, z); e.scale.y = 1.3; g.add(e); }); return g; },
    gate(c = 0x8e6cf0) { const g = grp(mesh(new T.BoxGeometry(0.6, 3.6, 0.6), 0x4d3a86, -1.4, 1.8, 0), mesh(new T.BoxGeometry(0.6, 3.6, 0.6), 0x4d3a86, 1.4, 1.8, 0), mesh(new T.TorusGeometry(1.4, 0.3, 8, 20, Math.PI), 0x5b4796, 0, 3.6, 0)); g.add(mesh(new T.PlaneGeometry(2.2, 3.5), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, side: T.DoubleSide }), 0, 1.8, 0)); return g; },
    portal(c = 0xffd36b) { const g = grp(); const t = mesh(new T.TorusGeometry(1.5, 0.2, 12, 36), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9 }), 0, 1.9, 0); g.add(t, mesh(new T.CircleGeometry(1.35, 32), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: T.DoubleSide }), 0, 1.9, 0)); g.userData.spin = t; return g; },
    jug() { return grp(mesh(new T.CylinderGeometry(0.45, 0.35, 0.8, 18), 0xc8743a, 0, 0.4, 0), mesh(new T.CylinderGeometry(0.12, 0.35, 0.4, 18), 0xc8743a, 0, 1, 0), mesh(new T.CylinderGeometry(0.12, 0.12, 0.5, 14), 0xc8743a, 0, 1.4, 0), mesh(new T.CylinderGeometry(0.9, 0.7, 0.12, 24), 0xffffff, 1.3, 0.08, 0.2)); },
  });
  function waterMat() { return new T.MeshStandardMaterial({ color: 0x0a84ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.88 }); }
  W.waterMat = waterMat;

  // ───── іске қосу ─────
  W.init = () => {
    const cv = document.getElementById('gl');
    R = new T.WebGLRenderer({ canvas: cv, antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.NoToneMapping;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); W.scene = scene;
    cam = new T.PerspectiveCamera(50, 1, 0.1, 2000); W.cam = cam;
    W.hemi = new T.HemisphereLight(0xffffff, 0x556644, 0.9); scene.add(W.hemi);
    const sun = (W.sun = new T.DirectionalLight(0xfff4e0, 1.6)); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 }); sun.shadow.bias = -0.0006;
    scene.add(sun, sun.target);
    resize(); addEventListener('resize', resize);
    controls(cv); keys();
    let t0 = performance.now();
    R.setAnimationLoop(() => {
      const now = performance.now(), dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      for (let i = ticks.length - 1; i >= 0; i--) ticks[i] && ticks[i](now / 1000, dt);
      if (mode === 'tale') heroStep(dt); else camOrbit(dt);
      R.render(scene, cam); placeLabels();
    });
  };
  function resize() {
    const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h;
    if (panelPx && w > 900) cam.setViewOffset(w, h, panelPx / 2, 0, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  W.setPanel = (px) => { panelPx = px; resize(); };
  function camOrbit(dt) {
    if (orbit.user > 0) orbit.user -= dt; else orbit.wantTh += orbit.auto * dt;
    const k = 1 - Math.pow(0.03, dt);
    orbit.th += (orbit.wantTh - orbit.th) * k; orbit.ph += (orbit.wantPh - orbit.ph) * k; orbit.dist += (orbit.wantDist - orbit.dist) * k;
    orbit.tgt.lerp(orbit.wantTgt, k);
    const s = Math.sin(orbit.ph);
    cam.position.set(orbit.tgt.x + orbit.dist * s * Math.sin(orbit.th), orbit.tgt.y + orbit.dist * Math.cos(orbit.ph), orbit.tgt.z + orbit.dist * s * Math.cos(orbit.th));
    cam.lookAt(orbit.tgt);
  }
  function controls(cv) {
    let down = null;
    cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, th: orbit.wantTh, ph: orbit.wantPh, yaw: follow.yaw, moved: false }; });
    addEventListener('pointermove', (e) => {
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
        if (!down.moved) return;
        if (mode === 'tale') follow.yaw = down.yaw - dx * 0.006;
        else { const sp = 0.0035 * Math.max(0.4, (orbit.dist - 9) / 16); orbit.wantTh = down.th - dx * sp; orbit.wantPh = Math.max(orbit.minPh, Math.min(orbit.maxPh, down.ph - dy * sp)); orbit.user = 6; }
      } else if (e.target === cv) {
        const hit = pick(e); cv.style.cursor = hit ? 'pointer' : 'grab';
        clicks.forEach((c) => c.hover && c.hover(c === hit));
      }
    });
    addEventListener('pointerup', (e) => { if (down && !down.moved && e.target === cv) { const hit = pick(e); if (hit) hit.fn(hit.lastHit); else if (mode === 'tale' && W.onGround) { const p = groundHit(e); if (p) W.onGround(p); } } down = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'tale') follow.dist = Math.max(5, Math.min(24, follow.dist * (1 + e.deltaY * 0.001))); else { orbit.wantDist = Math.max(orbit.minD, Math.min(orbit.maxD, orbit.wantDist * (1 + e.deltaY * 0.001))); orbit.user = 6; } }, { passive: false });
  }
  function setMouse(e) { mp.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mp, cam); }
  function pick(e) {
    setMouse(e);
    // Сахнадан алынған (жойылған) заттар басуды ұстап қалмауы керек
    const inScene = (o) => { while (o) { if (o === scene) return true; o = o.parent; } return false; };
    const hits = ray.intersectObjects(clicks.filter((c) => inScene(c.obj)).map((c) => c.obj), true);
    // Тапсырма заттары (userData.q) басымдыққа ие: кейіпкер не жануар алдында тұрса да, бала басқан зат таңдалады
    let first = null;
    for (const h of hits) { let o = h.object; let c = null; while (o && !(c = clicks.find((x) => x.obj === o))) o = o.parent; if (c) { if (c.obj.userData.q) { c.lastHit = h; return c; } if (!first) first = [c, h]; } }
    if (first) { first[0].lastHit = first[1]; return first[0]; }
    return null;
  }
  function groundHit(e) { setMouse(e); const g = root && root.userData.ground; if (!g) return null; const h = ray.intersectObject(g, false)[0]; return h ? h.point : null; }
  W._clicks = clicks;
  W.click = (obj, fn, hover) => { const c = { obj, fn, hover }; clicks.push(c); return () => { const i = clicks.indexOf(c); if (i >= 0) clicks.splice(i, 1); }; };
  const v3 = new T.Vector3(), camDir = new T.Vector3(), nrm = new T.Vector3();
  function placeLabels() {
    const w = innerWidth, h = innerHeight;
    camDir.copy(cam.position).normalize();
    labels.forEach((L) => {
      L.obj.getWorldPosition(v3);
      let vis = !L.hidden;
      if (L.globe && vis) vis = nrm.copy(v3).normalize().dot(camDir) > 0.3;
      v3.project(cam); vis = vis && v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.15;
      L.el.classList.toggle('hide', !vis);
      if (vis) { L.el.style.left = ((v3.x + 1) / 2) * w + 'px'; L.el.style.top = ((1 - v3.y) / 2) * h + 'px'; L.el.style.zIndex = String(1000 - ((v3.z * 1000) | 0)); }
    });
  }
  function label(obj, html, cls, fn) {
    const el = document.createElement('div'); el.className = 'lbl3d ' + (cls || ''); el.innerHTML = html;
    if (fn) el.onclick = fn;
    document.getElementById('labels').append(el);
    const L = { el, obj }; labels.push(L); return L;
  }
  W.label = label;
  W.unlabel = (L) => { const i = labels.indexOf(L); if (i >= 0) labels.splice(i, 1); L.el.remove(); };
  W.tick = (f) => { ticks.push(f); return () => { const i = ticks.indexOf(f); if (i >= 0) ticks.splice(i, 1); }; };
  let gen = 0;
  function clear() {
    gen++;
    if (root) scene.remove(root);
    ticks.length = 0; clicks.length = 0; labels.forEach((L) => L.el.remove()); labels.length = 0;
    root = new T.Group(); scene.add(root); W.root = root; W.blockers = []; hero = null; heroA = null; palA = null; W.onGround = null; joyVec.set(0, 0); dest = null;
    scene.fog = null;
  }
  W.add = (o) => { root.add(o); return o; };
  // Басқа модульдерге (js/map.js) арналған: жаңа көріністі бастау және орбита камерасы
  W.begin = (m) => { clear(); mode = m; return gen; };
  W.gen = () => gen;
  W.orbit = orbit;
  W.ll2v = (lat, lon, r) => ll2v(lat, lon, r);
  W.remove = (o) => o && o.parent && o.parent.remove(o);

  // ───── ЖЕР ШАРЫ ─────
  const ER = 10;
  const ll2v = (lat, lon, r = ER) => { const ph = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180; return new T.Vector3(-r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)); };
  let earthTex = null, kazGeo = null;
  function earthMats() {
    if (earthTex) return earthTex;
    const L = (f, srgb) => {
      const t = new T.Texture(); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8;
      const set = (url) => { const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = url; };
      if (location.protocol === 'file:') packed('earth/' + f).then((b) => set(`data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,` + b)).catch(() => {});
      else set('assets/earth/' + f);
      return t;
    };
    return (earthTex = { map: L('earth_atmos_2048.jpg', true), normal: L('earth_normal_2048.jpg'), spec: L('earth_specular_2048.jpg'), clouds: L('earth_clouds_1024.png', true), lights: L('earth_lights_2048.png', true) });
  }
  W.showGlobe = (o = {}) => {
    const keepCam = mode === 'globe';
    clear(); mode = 'globe';
    scene.background = new T.Color(0x030616);
    W.hemi.intensity = 0.25; W.hemi.color.set(0x9fb8ff); W.hemi.groundColor.set(0x000000);
    W.sun.intensity = 2.4; W.sun.castShadow = false; W.sun.position.copy(ll2v(30, 45, 100)); W.sun.target.position.set(0, 0, 0);
    const tx = earthMats();
    root.add(new T.Mesh(new T.SphereGeometry(ER, 128, 96), new T.MeshPhongMaterial({ map: tx.map, normalMap: tx.normal, normalScale: new T.Vector2(0.85, 0.85), specularMap: tx.spec, specular: new T.Color(0x3a5a88), shininess: 20, emissiveMap: tx.lights, emissive: new T.Color(0xffc870), emissiveIntensity: 0.6 })));
    const clouds = new T.Mesh(new T.SphereGeometry(ER * 1.012, 96, 64), new T.MeshLambertMaterial({ map: tx.clouds, transparent: true, opacity: 0.6, depthWrite: false }));
    root.add(clouds); W.tick((t, dt) => (clouds.rotation.y += dt * 0.006));
    root.add(new T.Mesh(new T.SphereGeometry(ER * 1.05, 64, 48), new T.ShaderMaterial({
      uniforms: { c: { value: new T.Color(0x3f9bff) } }, side: T.BackSide, blending: T.AdditiveBlending, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vP; void main(){ float i = pow(max(0.0, 0.74 - dot(vN, normalize(-vP))), 3.0); gl_FragColor = vec4(c, 1.0) * i * 1.6; }',
    })));
    const sg = new T.BufferGeometry(), sp = [];
    for (let i = 0; i < 3500; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(500 + Math.random() * 300); sp.push(v.x, v.y, v.z); }
    sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    root.add(new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false })));
    const drawKZ = (geo) => {
      const gm = geo.features[0].geometry; const polys = gm.type === 'Polygon' ? [gm.coordinates] : gm.coordinates;
      polys.forEach((poly) => {
        const ring = poly[0], pts = [];
        for (let i = 0; i < ring.length; i++) { const [lo, la] = ring[i], [lo2, la2] = ring[(i + 1) % ring.length]; for (let k = 0; k < 4; k++) pts.push(ll2v(la + (la2 - la) * (k / 4), lo + (lo2 - lo) * (k / 4), ER * 1.003)); }
        const path = new T.CurvePath(); for (let i = 0; i < pts.length; i++) path.add(new T.LineCurve3(pts[i], pts[(i + 1) % pts.length]));
        root.add(new T.Mesh(new T.TubeGeometry(path, pts.length, 0.022, 5, true), new T.MeshBasicMaterial({ color: 0xffd23f })));
        const glow = new T.Mesh(new T.TubeGeometry(path, pts.length, 0.06, 5, true), new T.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.25, depthWrite: false }));
        root.add(glow); W.tick((t) => (glow.material.opacity = 0.16 + Math.sin(t * 2) * 0.1));
      });
    };
    const g0 = gen;
    if (!kazGeo && window.KAZ_GEO) kazGeo = window.KAZ_GEO;
    if (kazGeo) drawKZ(kazGeo); else fetch('assets/earth/kaz.json').then((r) => r.json()).then((g) => { kazGeo = g; if (gen === g0) drawKZ(g); }).catch(() => { if (window.KAZ_GEO && gen === g0) drawKZ((kazGeo = window.KAZ_GEO)); });
    if (!o.title) { const kz = new T.Object3D(); kz.position.copy(ll2v(50.2, 63.5, ER * 1.01)); root.add(kz); label(kz, '<div class="kz-name">ҚАЗАҚСТАН</div>', 'kz').globe = true; }
    const route = o.route || D.TALES.map((t) => t.id);
    D.TALES.forEach((tl, i) => {
      const [la, lo, nm] = tl.geo; const n = ll2v(la, lo).normalize();
      const pin = new T.Group(); pin.position.copy(n.clone().multiplyScalar(ER)); pin.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); root.add(pin);
      const col = new T.Color(tl.color);
      const ring = new T.Mesh(new T.RingGeometry(0.08, 0.13, 32), new T.MeshBasicMaterial({ color: col, transparent: true, side: T.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; pin.add(ring);
      const stick = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 0.36, 6), new T.MeshBasicMaterial({ color: 0xffffff })); stick.position.y = 0.18; pin.add(stick);
      const ball = new T.Mesh(new T.SphereGeometry(0.07, 16, 12), new T.MeshBasicMaterial({ color: col })); ball.position.y = 0.38; pin.add(ball);
      W.tick((t) => { const k = (t * 0.8 + i * 0.13) % 1; ring.scale.setScalar(1 + k * 2.5); ring.material.opacity = 1 - k; });
      const ri = route.indexOf(tl.id) + 1, done = o.done && o.done[tl.id];
      const tip = new T.Object3D(); tip.position.y = 0.45; pin.add(tip);
      const L = label(tip, `${o.showNums !== false ? `<div class="num">${done ? '✓' : ri}</div>` : ''}<div class="tag"><b>${tl.title}</b><small>📍 ${nm}</small></div>`, (o.next === tl.id ? 'next ' : '') + (done ? 'done ' : '') + 'pin', () => o.onPin && fly(tl, o));
      L.globe = true; if (o.title) L.hidden = true;
      W.click(ball, () => o.onPin && fly(tl, o));
    });
    Object.assign(orbit, { minD: 12.2, maxD: 46, minPh: 0.12, maxPh: 3.0, auto: o.title ? 0.045 : 0 });
    orbit.wantTgt.set(0, 0, 0); orbit.tgt.set(0, 0, 0);
    const look = (la, lo, d) => { const v = ll2v(la, lo).normalize(); orbit.wantPh = Math.acos(v.y); let th = Math.atan2(v.x, v.z); while (th - orbit.th > Math.PI) th -= 6.283; while (th - orbit.th < -Math.PI) th += 6.283; orbit.wantTh = th; orbit.wantDist = d; };
    if (o.title) { look(32, 55, 30); if (!keepCam) { orbit.th = orbit.wantTh - 1.2; orbit.ph = orbit.wantPh; orbit.dist = 46; } }
    else { const f = o.focus && E.tale(o.focus); if (!keepCam) { orbit.dist = Math.max(orbit.dist, 30); } look(f ? f.geo[0] - 4 : 44, f ? f.geo[1] : 68, 14.5); if (!keepCam) { orbit.th = orbit.wantTh; orbit.ph = orbit.wantPh; } orbit.user = 2; }
  };
  function fly(tl, o) {
    const v = ll2v(tl.geo[0], tl.geo[1]).normalize();
    orbit.wantPh = Math.acos(v.y); orbit.wantTh = Math.atan2(v.x, v.z); orbit.wantDist = 12.4; orbit.user = 9;
    E.sfx && E.sfx.door();
    setTimeout(() => o.onPin(tl.id), 850);
  }

  // ───── ЕРТЕГІ ӘЛЕМІ ─────
  const BIOME = {
    meadow: { g: ['#1f9e2a', '#56cc2e'], path: '#c99a52', sky: ['#0a6cff', '#a9dcff'], fog: 0xa9dcff, amp: 2.2, props: [['tree', 22], ['bush', 28], ['flowers', 90], ['rock', 12], ['haystack', 5], ['yurt', 2]] },
    forest: { g: ['#11702a', '#2fa63c'], path: '#a8783e', sky: ['#0f8f7a', '#c6ffe9'], fog: 0xb6f2dc, amp: 2.6, props: [['pine', 80], ['tree', 16], ['bush', 30], ['shroomR', 22], ['rock', 12], ['flowers', 30]] },
    steppe: { g: ['#c7900c', '#ebbf2a'], path: '#9c6630', sky: ['#ff7a12', '#ffe09a'], fog: 0xffd38a, amp: 1.6, props: [['grassY', 110], ['rock', 14], ['yurt', 4], ['bush', 6]] },
    cave: { g: ['#22145c', '#3f2296'], path: '#6a4fd6', sky: ['#04020c', '#1c1046'], fog: 0x120a30, amp: 3, dark: true, props: [['crystal', 30], ['crystalP', 24], ['stalag', 45], ['shroom', 35], ['rock', 15]] },
    desert: { g: ['#e08a12', '#f7bd45'], path: '#b8661a', sky: ['#ff6a12', '#ffd890'], fog: 0xffc77a, amp: 4.5, props: [['saxaul', 26], ['rock', 14], ['grassY', 20]] },
    lake: { g: ['#1f9e2a', '#5ad136'], path: '#c99a52', sky: ['#0077ff', '#b8e4ff'], fog: 0xb8e4ff, amp: 1.8, water: [0, -26, 16], props: [['birch', 34], ['reed', 45], ['flowers', 45], ['bush', 16], ['rock', 10]] },
    mountain: { g: ['#d6e4fa', '#ffffff'], path: '#8a94ad', sky: ['#0a4fd6', '#cfe6ff'], fog: 0xd2e4ff, amp: 3, peaks: true, props: [['pineS', 60], ['rockS', 28]] },
    island: { g: ['#e6b23e', '#f7d37a'], path: '#c08a3a', sky: ['#00a2d6', '#c4f3ff'], fog: 0xbff0ff, amp: 1.5, sea: true, props: [['palm', 34], ['rock', 14], ['bush', 14], ['flowers', 20]] },
    sky: { g: ['#f2e8ff', '#ffffff'], path: '#ffb81f', sky: ['#5a2dff', '#ffa6e0'], fog: 0xeccdff, amp: 2, clouds: true, props: [['cloudS', 45], ['flowers', 20]] },
    aul: { g: ['#3a9e2a', '#8fd14a'], path: '#c99a52', sky: ['#1a7cff', '#cfeaff'], fog: 0xcfeaff, amp: 1.6, props: [['poplar', 34], ['tree', 14], ['yurt', 6], ['bush', 18], ['flowers', 50], ['haystack', 4], ['rock', 6]] },
    river: { g: ['#1f9e2a', '#56cc2e'], path: '#c99a52', sky: ['#0a78ff', '#bfe9ff'], fog: 0xbfe9ff, amp: 2, river: true, props: [['poplar', 38], ['reed', 45], ['bush', 22], ['flowers', 45], ['tree', 10]] },
  };
  const PROP = {
    tree: (r) => P.tree(r), pine: (r) => P.pine(r), pineS: (r) => P.pine(r, true), birch: (r) => P.birch(r), poplar: (r) => P.poplar(r), palm: (r) => P.palm(r),
    bush: (r) => P.bush(r), flowers: (r) => P.flowers(r), rock: (r) => P.rock(r), rockS: (r) => P.rock(r, 0xc9d2e0), haystack: () => P.haystack(), yurt: () => P.yurt(),
    shroom: () => P.shroom(), shroomR: () => P.shroom(0xff2b2b), crystal: () => P.crystal(0x2fd0ff), crystalP: () => P.crystal(0xc03bff), stalag: () => P.stalag(), saxaul: (r) => P.saxaul(r), reed: (r) => P.reed(r),
    grassY: (r) => { const g = grp(); for (let i = 0; i < 7; i++) { const m = mesh(new T.ConeGeometry(0.06, 0.7 + r() * 0.4, 4), 0xc28a12, (r() - 0.5) * 0.4, 0.35, (r() - 0.5) * 0.4); m.rotation.z = (r() - 0.5) * 0.5; g.add(m); } return g; },
    cloudS: (r) => { const c = P.cloud(0.8 + r()); c.position.y = 0.3; return c; },
  };
  function skyTex(a, b) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(0.6, b); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }

  let hero = null, heroA = null, palA = null, route = null, B = null, Hf = () => 0, routeT = () => 0;
  const follow = { yaw: 0, dist: 11, h: 3.8 };
  const joyVec = new T.Vector2(); const keysDown = {};
  W.H = (x, z) => Hf(x, z);
  W.stations = [];
  W.blockers = [];
  W.showTale = async (tl, o = {}) => {
    clear(); mode = 'tale'; const g0 = gen;
    B = BIOME[tl.biome];
    scene.background = skyTex(B.sky[0], B.sky[1]);
    scene.fog = new T.Fog(B.fog, 60, 180);
    W.hemi.color.set(B.dark ? 0x8a7aff : 0xffffff); W.hemi.groundColor.set(B.dark ? 0x221144 : 0x4a5a2a);
    W.hemi.intensity = B.dark ? 0.6 : 0.75; W.sun.intensity = B.dark ? 0.5 : 1.55; W.sun.castShadow = true; W.sun.color.set(0xfff1d6);
    const pts = [[-30, 18], [-18, 8], [-4, 14], [8, 2], [20, 10], [32, 0]].map(([x, z]) => new T.Vector3(x, 0, z));
    route = new T.CatmullRomCurve3(pts); W.route = route;
    const rs = route.getSpacedPoints(200);
    const dPath = (x, z) => { let m = 1e9; for (let i = 0; i < rs.length; i += 2) { const d = (rs[i].x - x) ** 2 + (rs[i].z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
    W.dPath = dPath;
    routeT = (x, z) => { let m = 1e9, bi = 0; for (let i = 0; i < rs.length; i++) { const d = (rs[i].x - x) ** 2 + (rs[i].z - z) ** 2; if (d < m) { m = d; bi = i; } } return bi / (rs.length - 1); };
    const W0 = B.water;
    const base = (x, z) => {
      const r = Math.hypot(x, z * 1.3);
      let h = (fbm(x * 0.035 + 7, z * 0.035 + 3) - 0.45) * B.amp * 2;
      const edge = Math.max(0, r - 48); h += edge * edge * 0.012 * (B.peaks ? 3.2 : 1) * (0.6 + fbm(x * 0.05, z * 0.05));
      if (B.sea) h = r < 50 ? h * 0.6 + 0.5 : 0.5 - (r - 50) * 0.35;
      if (W0) { const d = Math.hypot(x - W0[0], z - W0[1]); if (d < W0[2] + 4) h = Math.min(h, -1.4 + Math.max(0, d - W0[2]) * 0.4); }
      if (B.river) { const d = Math.abs(z + 16 + Math.sin(x * 0.06) * 6); if (d < 7) h = Math.min(h, -1.4 + Math.max(0, d - 4) * 0.5); }
      return h;
    };
    Hf = (x, z) => { const h = base(x, z), d = dPath(x, z); return d < 8 ? h * (d / 8) * 0.7 + 0.08 * (1 - d / 8) : h; };
    const S = 280, N = 220, geo = new T.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = [];
    const c1 = new T.Color(B.g[0]), c2 = new T.Color(B.g[1]), cp = new T.Color(B.path), tmp = new T.Color(), rockC = new T.Color(0x737a90), sand = new T.Color(0xe0b45a);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = Hf(x, z); pos.setY(i, h);
      tmp.copy(c1).lerp(c2, fbm(x * 0.08, z * 0.08));
      if (B.peaks && h > 6 && h < 20) tmp.lerp(rockC, Math.min(1, (h - 6) / 5));
      if ((B.sea || W0 || B.river) && h < 0.25 && !B.peaks) tmp.lerp(sand, 0.8);
      const dp = dPath(x, z); if (dp < 2.6) tmp.lerp(cp, (1 - dp / 2.6) * 0.9);
      cols.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const ground = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    ground.receiveShadow = true; root.add(ground); root.userData.ground = ground;
    if (B.sea || W0 || B.river) { const w = mesh(new T.PlaneGeometry(700, 700), waterMat(), 0, -0.3, 0); w.rotation.x = -Math.PI / 2; w.castShadow = false; root.add(w); W.tick((t) => (w.position.y = -0.3 + Math.sin(t * 0.8) * 0.06)); }
    if (B.clouds) { for (let i = 0; i < 28; i++) { const a = Math.random() * 6.28, d = 70 + Math.random() * 60; const c = P.cloud(4 + Math.random() * 4); c.position.set(Math.cos(a) * d, -6 - Math.random() * 6, Math.sin(a) * d); root.add(c); } const rb = P.rainbow(); rb.scale.setScalar(7); rb.position.set(0, -4, -70); root.add(rb); }
    if (B.dark) { root.add(new T.Mesh(new T.SphereGeometry(150, 32, 16), new T.MeshBasicMaterial({ color: 0x0a0622, side: T.BackSide, fog: false }))); [[-18, 8, 0x2fd0ff], [-4, 14, 0xc03bff], [8, 2, 0x3dff8a], [20, 10, 0xffc23a]].forEach(([x, z, c]) => { const l = new T.PointLight(c, 2.4, 32); l.position.set(x, 5, z); root.add(l); }); }
    if (B.peaks) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28, d = 105 + Math.random() * 30; const m = P.mountain(34 + Math.random() * 26); m.position.set(Math.cos(a) * d, -2, Math.sin(a) * d); root.add(m); }
    const r = rnd(tl.id.length * 977 + 13);
    B.props.forEach(([k, n]) => {
      for (let i = 0; i < n; i++) {
        let x, z, ok = false;
        for (let t = 0; t < 25 && !ok; t++) { const a = r() * 6.28, d = 6 + Math.sqrt(r()) * 72; x = Math.cos(a) * d; z = Math.sin(a) * d; ok = dPath(x, z) > 6 && Hf(x, z) > 0 && Math.hypot(x, z * 1.3) < 80; }
        if (!ok) continue;
        const p = PROP[k](r); p.position.set(x, Hf(x, z), z); p.rotation.y = r() * 6.28; p.scale.multiplyScalar(0.85 + r() * 0.5); root.add(p);
      }
    });
    W.stations = [];
    for (let i = 0; i < 4; i++) {
      const t = (i + 1) / 5, p = route.getPoint(t); p.y = Hf(p.x, p.z);
      const ring = mesh(new T.RingGeometry(3.6, 4, 56), new T.MeshBasicMaterial({ color: new T.Color(tl.color), transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false }), p.x, p.y + 0.1, p.z); ring.rotation.x = -Math.PI / 2; ring.castShadow = false; root.add(ring);
      W.tick((tt) => (ring.material.opacity = 0.4 + Math.sin(tt * 3 + i) * 0.3));
      const flag = grp(mesh(new T.CylinderGeometry(0.06, 0.06, 3.4, 8), 0xffffff, 0, 1.7, 0));
      const fl = mesh(new T.PlaneGeometry(1.1, 0.7), M(tl.color, { side: T.DoubleSide, emissive: new T.Color(tl.color), emissiveIntensity: 0.3 }), 0.55, 3, 0); flag.add(fl);
      W.tick((tt) => (fl.rotation.y = Math.sin(tt * 3 + i) * 0.25));
      flag.position.set(p.x - 4.2, p.y, p.z - 1.5); root.add(flag);
      const mk = new T.Object3D(); mk.position.set(p.x - 4.2, p.y + 3.9, p.z - 1.5); root.add(mk);
      const L = label(mk, `<div class="tag"><b>${i + 1}. ${tl.levels[i].t}</b><small>${D.LEVEL_NAMES[i]}${o.done && o.done[i] ? ' · ✓' : ''}</small></div>`, 'st', () => o.onStation && o.onStation(i));
      W.stations.push({ t, p, L, ring });
    }
    W.blockers = [];
    (tl.obstacles || []).forEach((k, i) => {
      if (o.complete || (o.done && o.done[i])) return;
      const t = W.stations[i].t + 0.1, p = route.getPoint(t); p.y = Hf(p.x, p.z);
      const tg = route.getTangent(t); tg.y = 0; tg.normalize();
      const ob = obstacle(k); ob.position.copy(p); ob.rotation.y = Math.atan2(tg.x, tg.z); root.add(ob);
      const mk = new T.Object3D(); mk.position.set(p.x, p.y + 3.6, p.z); root.add(mk);
      const L = label(mk, `<div class="tag"><b>${ic('lock')} ${(D.OBSTACLE_NAMES || {})[k] || ''}</b></div>`, 'st obst');
      W.blockers.push({ t, on: true, p, obj: ob, L, i });
      if (W.blockers.length > 1) L.el.classList.add('later');
    });
    const gp = route.getPoint(1); gp.y = Hf(gp.x, gp.z); W.goalPos = gp;
    const goal = prop(tl.goal); goal.position.set(gp.x + 2.5, gp.y, gp.z - 2.5); goal.rotation.y = -2.2; root.add(goal);
    if (goal.userData.spin) W.tick((t) => (goal.userData.spin.rotation.z = t));
    const gm = new T.Object3D(); gm.position.set(gp.x, gp.y + 5, gp.z); root.add(gm);
    label(gm, `<div class="tag"><b>${tl.reward[0]} Мақсат</b><small>${tl.reward[1]}</small></div>`, 'st');
    // Қала белгісі (оқулық тақырыбы) және мектеп заттары
    if (tl.city) {
      const sp = route.getPoint(0.03); sp.y = Hf(sp.x, sp.z);
      const sg = grp(mesh(new T.BoxGeometry(0.2, 3.2, 0.2), 0x5e3a1a, -2.4, 1.6, 0), mesh(new T.BoxGeometry(0.2, 3.2, 0.2), 0x5e3a1a, 2.4, 1.6, 0));
      const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const x = c.getContext('2d');
      x.fillStyle = tl.color; x.fillRect(0, 0, 1024, 400); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 150px Montserrat, Arial'; x.fillText(tl.city.toUpperCase(), 512, 180); x.font = '700 64px Montserrat, Arial'; x.fillText(tl.topic || '', 512, 320);
      const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
      const pl = new T.Mesh(new T.PlaneGeometry(5.2, 2), new T.MeshBasicMaterial({ map: tx })); pl.position.set(0, 3.2, 0.12); sg.add(pl); const pb = pl.clone(); pb.rotation.y = Math.PI; pb.position.z = -0.12; sg.add(pb);
      sg.add(mesh(new T.BoxGeometry(5.5, 2.2, 0.15), 0x5e3a1a, 0, 3.2, 0));
      const nx = route.getPoint(0.06); sg.position.set(sp.x + 3.2, sp.y, sp.z + 3.2); sg.rotation.y = Math.atan2(nx.x - sp.x, nx.z - sp.z) + Math.PI; root.add(sg);
    }
    for (const [k, dx, dz, ry] of tl.decor || []) { const a = await W.spawn(k); if (gen !== g0) return; a.obj.position.set(gp.x + dx, Hf(gp.x + dx, gp.z + dz), gp.z + dz); a.obj.rotation.y = ry || 0; root.add(a.obj); }
    const need = [...tl.cast, tl.hero, o.pal].filter((k) => k && MAN[k]);
    await W.preload(need);
    if (gen !== g0) return;
    for (let i = 0; i < 4; i++) {
      const k = tl.cast[i], s = W.stations[i];
      const a = MAN[k] ? await W.spawn(k) : null;
      if (gen !== g0) return;
      const obj = a ? a.obj : prop(k);
      const x = s.p.x + 4.4, z = s.p.z - 3; obj.position.set(x, Hf(x, z), z); obj.lookAt(s.p.x, obj.position.y, s.p.z + 2);
      root.add(obj); s.cast = a || { obj, play() {} };
    }
    if (tl.id === 'baursak') for (const [k, dx] of [['oldman', -1.8], ['oldwoman', -3.4]]) { const a = await W.spawn(k); if (gen !== g0) return; a.obj.position.set(gp.x + dx, Hf(gp.x + dx, gp.z + 1.5), gp.z + 1.5); a.obj.lookAt(gp.x - 10, a.obj.position.y, gp.z + 4); root.add(a.obj); }
    heroA = await W.spawn(tl.hero, { h: (MAN[tl.hero] || {}).heroH });
    if (gen !== g0) return;
    hero = heroA.obj; root.add(hero); W.hero = heroA;
    if (o.pal && MAN[o.pal]) { palA = await W.spawn(o.pal, { h: MAN[o.pal].palH || 0.8 }); if (gen !== g0) return; root.add(palA.obj); }
    const lv = o.complete ? 4 : (o.level || 0);
    const tt = o.complete ? 0.97 : Math.max(0.02, W.stations[Math.min(lv, 3)].t - 0.06);
    const hp = route.getPoint(tt), ahead = route.getPoint(Math.min(1, tt + 0.03));
    hero.position.set(hp.x, Hf(hp.x, hp.z), hp.z); hero.rotation.y = Math.atan2(ahead.x - hp.x, ahead.z - hp.z);
    if (palA) palA.obj.position.set(hp.x - 1.6, Hf(hp.x - 1.6, hp.z + 1), hp.z + 1);
    follow.yaw = hero.rotation.y + Math.PI + 0.45; follow.dist = 11;
    snapCam = true;
    W.markStation(o.complete ? -1 : lv);
    W.onGround = (p) => goTo(p);
    o.ready && o.ready();
  };
  function prop(k) {
    if (k === 'pond') return P.pond(2.2); if (k === 'rock') return grp(P.mountain(4)); if (k === 'crystal') return P.crystal(); if (k === 'tree') return P.tree(Math.random);
    return P[k] ? P[k]() : grp();
  }
  W.prop = prop;
  // Жолды бөгейтін кедергілер (ені ~10, жолға көлденең)
  function obstacle(k) {
    const g = new T.Group(), r = rnd(k.length * 31 + 7);
    const row = (n, f) => { for (let i = 0; i < n; i++) { const o = f(i, (i / (n - 1) - 0.5) * 10); g.add(o); } };
    if (k === 'logs') row(3, (i, x) => { const l = mesh(new T.CylinderGeometry(0.45, 0.5, 9, 12), M(0x6b4226, { roughness: 1 }), 0, 0.5 + i * 0.75, (i - 1) * 0.6); l.rotation.z = Math.PI / 2 + (r() - 0.5) * 0.15; l.rotation.y = (r() - 0.5) * 0.2; l.position.y = i === 2 ? 1.2 : 0.45; l.position.z = i === 2 ? 0 : (i - 0.5) * 0.9; return l; });
    else if (k === 'rocks' || k === 'crystals') row(6, (i, x) => { const m = k === 'rocks' ? P.rock(r, 0x8a8f9c) : P.crystal([0x2fd0ff, 0xc03bff][i % 2]); m.scale.setScalar(k === 'rocks' ? 1.6 + r() : 1.4); m.position.set(x, 0, (r() - 0.5) * 1.5); return m; });
    else if (k === 'thorns' || k === 'reeds') row(7, (i, x) => { const b = k === 'thorns' ? grp() : P.reed(r); if (k === 'thorns') { for (let j = 0; j < 5; j++) b.add(mesh(new T.IcosahedronGeometry(0.55 + r() * 0.3, 0), M(0x2d5a1e, { flatShading: true }), (r() - 0.5) * 1.2, 0.5 + r() * 0.8, (r() - 0.5) * 1.2)); for (let j = 0; j < 10; j++) { const c = mesh(new T.ConeGeometry(0.05, 0.4, 4), 0xd9c8a0, (r() - 0.5) * 1.6, 0.4 + r() * 1.3, (r() - 0.5) * 1.6); c.rotation.set(r() * 3, r() * 3, r() * 3); b.add(c); } } else b.scale.setScalar(1.8); b.position.set(x, 0, (r() - 0.5)); return b; });
    else if (k === 'dune') { const d = mesh(new T.SphereGeometry(5.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe9a23b, { roughness: 1 }), 0, -0.4, 0); d.scale.set(1.1, 0.45, 0.45); g.add(d); }
    else if (k === 'ice') row(5, (i, x) => { const m = mesh(new T.BoxGeometry(1.6, 1.6 + r() * 1.6, 1.4), new T.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }), x, 1, (r() - 0.5)); m.rotation.y = r(); return m; });
    else if (k === 'storm') { for (let i = 0; i < 5; i++) { const c = P.cloud(1.2); c.position.set((i - 2) * 2.2, 1.6 + r(), 0); c.traverse((o) => o.material && (o.material = M(0x6b7088, { roughness: 1 }))); g.add(c); } const bolt = mesh(new T.ConeGeometry(0.15, 1.6, 4), new T.MeshBasicMaterial({ color: 0xfff16b }), 0, 0.8, 0.3); g.add(bolt); }
    else { // gate
      const st = M(0x6c5a8f, { roughness: 0.8 });
      [-3.4, 3.4].forEach((x) => g.add(mesh(new T.BoxGeometry(0.9, 4.4, 0.9), st, x, 2.2, 0)));
      g.add(mesh(new T.BoxGeometry(7.8, 0.8, 1), st, 0, 4.6, 0));
      const door = mesh(new T.PlaneGeometry(5.9, 4.2), new T.MeshStandardMaterial({ color: 0x9b6cff, emissive: 0x6a3cff, emissiveIntensity: 0.6, transparent: true, opacity: 0.7, side: T.DoubleSide }), 0, 2.1, 0); door.castShadow = false; g.add(door); g.userData.door = door;
    }
    return g;
  }
  W.openBlocker = (i) => {
    const b = W.blockers.find((x) => x.i === i && x.on); if (!b) return false;
    b.on = false; if (b.L) W.unlabel(b.L); const nx = W.blockers.find((x) => x.on); if (nx && nx.L) nx.L.el.classList.remove('later');
    let e = 0; const o = b.obj, y0 = o.position.y;
    W.sparkle(b.p, 0x7cffb0, 40);
    const stop = W.tick((t, dt) => { e += dt; const k = Math.min(1, e / 1.4); o.position.y = y0 - k * k * 6; o.rotation.z = k * 0.3; o.scale.setScalar(1 - k * 0.6); if (k >= 1) { W.remove(o); stop(); } });
    return true;
  };
  W.markStation = (i) => W.stations.forEach((s, k) => s.L.el.classList.toggle('cur', k === i));
  W.updateStation = (i, sub) => { const s = W.stations[i]; if (s) s.L.el.querySelector('small').textContent = sub; };

  // ───── қозғалыс ─────
  let dest = null, destCb = null, snapCam = false;
  function goTo(p, cb, stop = 1.2) { if (destCb) { const c = destCb; destCb = null; c(false); } dest = { p: new T.Vector3(p.x, 0, p.z), stop }; destCb = cb || null; }
  W.goTo = (p, stop) => new Promise((res) => (hero ? goTo(p, res, stop) : res(false)));
  W.follow = follow;
  W.setHero = (p, yaw) => { if (!hero) return; hero.position.set(p.x, Hf(p.x, p.z), p.z); if (yaw != null) hero.rotation.y = yaw; };
  W.goStation = (i) => { const s = W.stations[i]; return W.goTo(new T.Vector3(s.p.x - 1, 0, s.p.z + 1.4), 0.5); };
  W.goEnd = () => W.goTo(route.getPoint(0.975), 0.4);
  W.heroPos = () => (hero ? hero.position.clone() : new T.Vector3());
  W.setJoy = (x, y) => joyVec.set(x, y);
  W.busyWalking = () => !!dest;
  function keys() {
    addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (mode === 'tale' && /Arrow|Space/.test(e.code)) e.preventDefault(); keysDown[e.code] = true; if (e.code === 'Space' || e.code === 'KeyE') W.onAction && W.onAction(); });
    addEventListener('keyup', (e) => (keysDown[e.code] = false));
    addEventListener('blur', () => Object.keys(keysDown).forEach((k) => (keysDown[k] = false)));
  }
  const fwd = new T.Vector3(), rgt = new T.Vector3(), mv = new T.Vector3(), camT = new T.Vector3(), camP = new T.Vector3(), dv = new T.Vector3();
  function heroStep(dt) {
    if (!hero) { cam.position.set(-20, 30, 60); cam.lookAt(0, 0, 0); return; }
    let ix = joyVec.x, iy = joyVec.y;
    if (keysDown.KeyW || keysDown.ArrowUp) iy += 1; if (keysDown.KeyS || keysDown.ArrowDown) iy -= 1;
    if (keysDown.KeyA || keysDown.ArrowLeft) ix -= 1; if (keysDown.KeyD || keysDown.ArrowRight) ix += 1;
    const len = Math.min(1, Math.hypot(ix, iy));
    mv.set(0, 0, 0);
    const speed = heroA.m.speed || 5;
    const manual = len > 0.08;
    if (manual) {
      if (dest) { const cb = destCb; dest = null; destCb = null; cb && cb(false); }
      fwd.set(-Math.sin(follow.yaw), 0, -Math.cos(follow.yaw)); rgt.set(-fwd.z, 0, fwd.x);
      mv.addScaledVector(fwd, iy).addScaledVector(rgt, ix).normalize().multiplyScalar(speed * len * dt);
    } else if (dest) {
      dv.set(dest.p.x - hero.position.x, 0, dest.p.z - hero.position.z); const L = dv.length();
      if (L <= dest.stop) { dest = null; const cb = destCb; destCb = null; cb && cb(true); }
      else mv.copy(dv).normalize().multiplyScalar(Math.min(L, speed * dt));
    }
    const moving = mv.lengthSq() > 1e-7;
    if (moving) {
      const nx = hero.position.x + mv.x, nz = hero.position.z + mv.z;
      const lim = W.blockers.reduce((m, b) => (b.on ? Math.min(m, b.t - 0.018) : m), 2);
      const okT = lim > 1.5 || routeT(nx, nz) <= Math.max(lim, routeT(hero.position.x, hero.position.z));
      if (Math.hypot(nx, nz * 1.3) < 78 && Hf(nx, nz) > -0.9 && okT) { hero.position.x = nx; hero.position.z = nz; }
      else if (!okT && W.onBlocked) W.onBlocked();
      const want = Math.atan2(mv.x, mv.z); let dr = want - hero.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); hero.rotation.y += dr * Math.min(1, dt * 10);
      if (!manual) { let dy = Math.atan2(-mv.x, -mv.z) - follow.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); follow.yaw += dy * dt * 1.4; }
    }
    hero.position.y = Hf(hero.position.x, hero.position.z);
    if (heroA.kind !== 'act' || moving) heroA.play(moving ? 'walk' : 'idle');
    if (palA) {
      dv.set(hero.position.x - palA.obj.position.x, 0, hero.position.z - palA.obj.position.z); const L = dv.length();
      const pm = L > 2.2; if (pm) { palA.obj.position.addScaledVector(dv.normalize(), Math.min(L - 2.2, speed * 1.1 * dt)); palA.obj.rotation.y = Math.atan2(dv.x, dv.z); }
      palA.obj.position.y = Hf(palA.obj.position.x, palA.obj.position.z); palA.play(pm ? 'walk' : 'idle');
    }
    camT.set(hero.position.x, hero.position.y + 1.4, hero.position.z);
    camP.set(camT.x + Math.sin(follow.yaw) * follow.dist, camT.y + follow.h * (follow.dist / 11), camT.z + Math.cos(follow.yaw) * follow.dist);
    const gy = Hf(camP.x, camP.z) + 1.5; if (camP.y < gy) camP.y = gy;
    if (snapCam) { cam.position.copy(camP); snapCam = false; } else cam.position.lerp(camP, 1 - Math.pow(0.003, dt));
    cam.lookAt(camT);
    W.sun.position.set(hero.position.x + 25, hero.position.y + 45, hero.position.z + 18); W.sun.target.position.copy(hero.position);
    W.onHeroMove && W.onHeroMove(hero.position);
  }
  W.carry = (obj) => { obj.userData.carried = true; const stop = W.tick((t) => { if (!obj.userData.carried || !hero) return stop(); obj.position.set(hero.position.x, hero.position.y + (heroA.m.carryY || 2.3) + Math.sin(t * 4) * 0.08, hero.position.z); obj.rotation.y += 0.03; }); };
  W.flyTo = (obj, to, dur = 0.6, arc = 2) => new Promise((res) => { const from = obj.position.clone(); let e = 0; const stop = W.tick((t, dt) => { e += dt; const k = Math.min(1, e / dur); obj.position.lerpVectors(from, to, k); obj.position.y += Math.sin(k * Math.PI) * arc; if (k >= 1) { stop(); res(); } }); });
  W.shake = (obj) => { const x0 = obj.position.x; let e = 0; const stop = W.tick((t, dt) => { e += dt; obj.position.x = x0 + Math.sin(e * 50) * 0.12 * Math.max(0, 1 - e / 0.4); if (e > 0.4) { obj.position.x = x0; stop(); } }); };
  W.pop = (obj, amt = 0.3) => { let e = 0; const s0 = obj.scale.x; const stop = W.tick((t, dt) => { e += dt; obj.scale.setScalar(s0 * (1 + Math.sin(Math.min(1, e / 0.3) * Math.PI) * amt)); if (e > 0.3) { obj.scale.setScalar(s0); stop(); } }); };
  W.sparkle = (p, c = 0xffd23f, n = 30) => {
    for (let i = 0; i < n; i++) {
      const s = new T.Mesh(new T.OctahedronGeometry(0.1), new T.MeshBasicMaterial({ color: [c, 0xffffff, 0xff2d78, 0x2fd0ff][i % 4] }));
      s.position.copy(p); s.position.y += 1; root.add(s);
      const v = new T.Vector3((Math.random() - 0.5) * 6, 4 + Math.random() * 5, (Math.random() - 0.5) * 6); let life = 0;
      const stop = W.tick((t, dt) => { life += dt; v.y -= 12 * dt; s.position.addScaledVector(v, dt); s.rotation.x += dt * 8; if (life > 1.4) { root.remove(s); stop(); } });
    }
  };
  W.celebrate = () => { if (!hero) return; W.sparkle(hero.position); heroA.play('act'); setTimeout(() => heroA && heroA.play('idle'), 1600); };
  W.mode = () => mode;
})();
