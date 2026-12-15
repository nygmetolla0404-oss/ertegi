// Ертегілер картасы: Қазақстанның аласа-полигонды 3D квест-картасы (W.showMap).
// Жер бедері, өңірлер, өзендер, көлдер, орман, қалалар, киіз үйлер, құстар, көбелектер, порталдар және квест жолы.
(function () {
  const T = THREE, W = window.W;
  if (!W) return;
  const DT = () => window.DATA;

  // ───── көмекші функциялар ─────
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.15;
  const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const col = (c) => new T.Color(c);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // проекция: бойлық/ендік → жазықтық (x — шығыс, z — оңтүстік)
  const LON0 = 67, LAT0 = 48, K = 1.75, KZ = 2.55;
  const PX = (lon) => (lon - LON0) * K, PZ = (lat) => -(lat - LAT0) * KZ;
  const LON = (x) => x / K + LON0, LAT = (z) => -z / KZ + LAT0;
  const P2 = (a) => [PX(a[0]), PZ(a[1])];

  function inPoly(x, z, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = P[i][0], zi = P[i][1], xj = P[j][0], zj = P[j][1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; }
  function dSeg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((x - ax) * dx + (z - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ax + dx * t - x, ez = az + dz * t - z; return Math.sqrt(ex * ex + ez * ez); }
  function bbox(P) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; P.forEach(([x, z]) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }); return { x0: a, x1: b, z0: c, z1: d }; }
  function dLine(x, z, L, closed, cap = 1e9) {
    const B = L.bb; if (x < B.x0 - cap || x > B.x1 + cap || z < B.z0 - cap || z > B.z1 + cap) return cap;
    const P = L.p, n = P.length; let m = cap;
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P[i], b = P[(i + 1) % n]; const d = dSeg(x, z, a[0], a[1], b[0], b[1]); if (d < m) m = d; }
    return m;
  }
  const mkLine = (p) => ({ p, bb: bbox(p) });

  // ───── География ─────
  const RIVERS = [
    { w: [0.24, 0.46], p: [[85.6, 47.25], [84.6, 47.75], [83.5, 48.35], [83.0, 49.3], [82.6, 49.9], [81.4, 50.2], [80.25, 50.42], [78.9, 51.1], [77.7, 51.75], [76.95, 52.3], [76.1, 53.0], [75.2, 53.7], [74.6, 54.3]] }, // Ертіс
    { w: [0.18, 0.34], p: [[73.9, 50.85], [72.6, 51.0], [71.45, 51.17], [70.4, 51.45], [69.5, 52.3], [69.0, 53.3], [69.1, 54.3], [69.2, 55.3]] }, // Есіл
    { w: [0.16, 0.3], p: [[61.9, 51.5], [62.9, 52.4], [63.6, 53.2], [64.3, 53.9], [64.9, 54.7]] }, // Тобыл
    { w: [0.2, 0.38], p: [[54.8, 51.15], [53.0, 51.5], [51.4, 51.25], [51.55, 50.3], [51.3, 49.3], [51.65, 48.2], [51.9, 47.2], [51.85, 46.6]] }, // Жайық
    { w: [0.22, 0.42], p: [[68.1, 40.8], [68.0, 41.6], [68.2, 42.5], [67.6, 43.4], [66.6, 44.3], [65.5, 44.8], [64.4, 45.15], [63.2, 45.55], [62.1, 45.85], [61.2, 46.15]] }, // Сырдария
    { w: [0.2, 0.4], p: [[80.7, 43.95], [79.3, 43.8], [78.1, 43.85], [77.1, 44.0], [76.2, 44.4], [75.5, 44.85], [75.0, 45.3], [74.7, 45.9]] }, // Іле
    { w: [0.14, 0.24], p: [[74.2, 49.9], [72.8, 50.15], [71.5, 50.4], [70.0, 50.35], [69.3, 50.4]] }, // Нұра
    { w: [0.14, 0.26], p: [[75.4, 42.9], [74.4, 43.4], [73.0, 44.1], [71.6, 44.6], [70.3, 45.0], [69.2, 45.3]] }, // Шу
  ];
  const LAKES = [
    { n: 'Балқаш көлі', lv: 0.72, p: [[73.45, 46.35], [73.9, 46.78], [74.6, 46.9], [75.3, 46.72], [76.2, 46.62], [77.2, 46.66], [78.3, 46.82], [79.15, 46.7], [79.3, 46.42], [78.5, 46.25], [77.5, 46.18], [76.5, 46.18], [75.6, 46.22], [75.0, 46.02], [74.5, 45.72], [73.8, 45.85]], lab: [76.6, 46.0] },
    { n: 'Арал теңізі', lv: 0.7, isl: [59.9, 45.6], grow: [60.4, 46.0], p: [[58.8, 45.75], [59.0, 46.15], [59.6, 46.32], [60.2, 46.32], [60.45, 46.72], [61.0, 46.88], [61.6, 46.75], [61.85, 46.4], [61.4, 46.1], [60.95, 45.95], [60.85, 45.35], [60.5, 44.98], [60.0, 45.1], [59.3, 45.4]], lab: [62.7, 46.6] },
    { lv: 0.8, p: [[83.3, 48.05], [83.9, 48.28], [84.8, 48.15], [85.05, 47.88], [84.3, 47.7], [83.6, 47.8]] }, // Зайсан
    { lv: 0.75, p: [[81.25, 46.2], [81.7, 46.45], [82.05, 46.15], [81.85, 45.85], [81.45, 45.88]] }, // Алакөл
    { lv: 0.8, p: [[76.95, 43.92], [77.6, 44.05], [78.15, 43.98], [77.65, 43.8], [77.05, 43.78]] }, // Қапшағай
    { lv: 0.78, p: [[68.6, 50.45], [69.2, 50.68], [69.65, 50.45], [69.3, 50.18], [68.8, 50.2]] }, // Теңіз
  ];
  const RIDGES = [
    [75.3, 43.1, 78.7, 43.1, 2.5, 1.15], [78.7, 43.15, 80.5, 42.7, 2.8, 1.2], [73.6, 42.85, 75.4, 43.0, 1.9, 0.8],
    [70.2, 42.2, 71.6, 42.65, 1.7, 0.7], [67.6, 44.2, 70.3, 42.9, 1.2, 0.6], [78.3, 45.05, 81.9, 45.25, 2.4, 0.95],
    [80.2, 47.2, 84.6, 47.2, 1.3, 0.7], [83.2, 49.4, 87.2, 49.3, 2.7, 1.1], [85.7, 49.65, 86.8, 49.7, 1.2, 0.7],
    [58.6, 47.8, 59.1, 49.8, 0.6, 0.9], [66.5, 48.0, 67.4, 49.3, 0.7, 0.9],
  ];
  const HILLS = [[75.6, 49.4, 0.9, 1.6], [73.2, 48.3, 0.55, 1.5], [77.8, 49.6, 0.7, 1.6], [80.8, 49.4, 0.9, 1.6], [75.7, 50.8, 0.7, 1.1], [70.4, 53.15, 0.8, 1.0], [71.0, 49.5, 0.45, 1.8]];
  const CITIES = [
    { n: 'Астана', ll: [71.45, 51.17], big: 1, kind: 'astana' }, { n: 'Алматы', ll: [76.89, 43.24], big: 1, kind: 'almaty' },
    { n: 'Шымкент', ll: [69.59, 42.32], big: 0.8 }, { n: 'Ақтөбе', ll: [57.17, 50.28], big: 0.7 }, { n: 'Атырау', ll: [51.92, 47.1], big: 0.6 },
    { n: 'Қарағанды', ll: [73.1, 49.8], big: 0.8 }, { n: 'Өскемен', ll: [82.6, 49.95], big: 0.6 }, { n: 'Павлодар', ll: [76.95, 52.29], big: 0.6 },
    { n: 'Қызылорда', ll: [65.5, 44.85], big: 0.6 }, { n: 'Түркістан', ll: [68.25, 43.3], big: 0.5, kind: 'turk' },
    { n: 'Байқоңыр', ll: [63.31, 45.62], big: 0, kind: 'rocket' },
  ];

  // ───── стиль ─────
  function css() {
    if (document.getElementById('mp-css')) return;
    const s = document.createElement('style'); s.id = 'mp-css';
    s.textContent = `
.lbl3d.mp-pin{gap:0;transform:translate(-50%,-100%);z-index:5}
.mp-pin .mp-tag{display:none;background:rgba(24,20,64,.9);color:#fff;border-radius:999px;padding:5px 15px 6px;white-space:nowrap;text-align:center;margin-bottom:5px;box-shadow:0 6px 16px rgba(20,10,60,.35);border:2px solid var(--mpc,#fff)}
.mp-pin .mp-tag b{display:block;font:800 14px var(--f,sans-serif);line-height:1.15}
.mp-pin .mp-tag small{display:block;font:700 11px var(--f,sans-serif);color:#ffd96b;opacity:.95}
.mp-pin .mp-num{position:relative;min-width:30px;height:30px;padding:0 6px;box-sizing:border-box;border-radius:15px;background:#2a2068;color:#fff;font:900 15px var(--f,sans-serif);display:grid;place-items:center;border:3px solid var(--mpc,#fff);box-shadow:0 4px 10px rgba(20,10,60,.4);transition:transform .2s}
.mp-pin .mp-num:after{content:'';position:absolute;left:50%;bottom:-8px;margin-left:-5px;border:5px solid transparent;border-top-color:var(--mpc,#fff)}
.mp-pin .mp-num svg{width:16px;height:16px;display:block}
.mp-pin:hover .mp-tag,.mp-pin.mp-hot .mp-tag,.mp-pin.mp-next .mp-tag,.mp-pin.mp-show .mp-tag{display:block}
.mp-pin:hover,.mp-pin.mp-hot{z-index:3000!important}
.mp-pin:hover .mp-num,.mp-pin.mp-hot .mp-num{transform:scale(1.15)}
.mp-pin.mp-next .mp-num{background:linear-gradient(180deg,#ffe45c,#ff9f1a);color:#4a2a00;border-color:#fff;animation:mpPulse 1.4s ease-in-out infinite}
.mp-pin.mp-next .mp-num:after{border-top-color:#fff}
.mp-pin.mp-next .mp-tag{border-color:#ffd23f;box-shadow:0 0 0 4px rgba(255,210,63,.45),0 6px 16px rgba(20,10,60,.35)}
.mp-pin.mp-done .mp-num{background:linear-gradient(180deg,#3ee08f,#14a866);border-color:#fff}
.mp-pin.mp-done .mp-num:after{border-top-color:#fff}
@keyframes mpPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,210,63,.75),0 4px 10px rgba(20,10,60,.4)}50%{box-shadow:0 0 0 9px rgba(255,210,63,0),0 4px 10px rgba(20,10,60,.4);transform:scale(1.12)}}
.lbl3d.mp-city{pointer-events:none;transform:translate(-50%,0);z-index:1!important}
.mp-city span{font:800 10.5px var(--f,sans-serif);color:#3b2a66;background:rgba(255,255,255,.88);border-radius:8px;padding:1px 7px 2px;white-space:nowrap;box-shadow:0 2px 6px rgba(40,20,90,.18)}
.lbl3d.mp-water{pointer-events:none;transform:translate(-50%,-50%);z-index:0!important}
.mp-water span{font:italic 700 12px var(--fh,serif);color:#fff;letter-spacing:.06em;text-shadow:0 1px 3px rgba(0,60,140,.7);white-space:nowrap}
`;
    document.head.append(s);
  }

  // ───── статикалық сахна (бір рет құрылады) ─────
  let S = null;

  function buildGeo() {
    const ring = window.KAZ_GEO.features[0].geometry.coordinates[0].map(P2), border = mkLine(ring);
    const rivers = RIVERS.map((R, ri) => {
      const cv = new T.CatmullRomCurve3(R.p.map((a) => { const [x, z] = P2(a); return new T.Vector3(x, 0, z); }), false, 'centripetal');
      const len = cv.getLength(), n = Math.max(8, Math.round(len / 0.22)), pts = cv.getSpacedPoints(n), out = [];
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        const s = (i / n) * len, f = Math.min(1, Math.min(i, n - i) / 6);
        const off = (Math.sin(s * 0.95 + ri * 1.7) * 0.28 + Math.sin(s * 2.4 + ri) * 0.09) * f;
        out.push([p.x - tz * off, p.z + tx * off]);
      });
      const L = mkLine(out); L.w = R.w; return L;
    });
    const lakes = LAKES.map((Lk, li) => {
      const cv = new T.CatmullRomCurve3(Lk.p.map((a) => { const [x, z] = P2(a); return new T.Vector3(x, 0, z); }), true, 'centripetal');
      const pts = cv.getSpacedPoints(Math.max(24, Math.round(cv.getLength() / 0.3))).slice(0, -1).map((p, i) => { const w = (vnoise(p.x * 0.8 + li * 9, p.z * 0.8) - 0.5) * 0.25; return [p.x + w, p.z - w]; });
      if (Lk.grow) { const [cx, cz] = P2(Lk.grow); pts.forEach((q) => { let f = 1.3; while (f > 1) { const x = cx + (q[0] - cx) * f, z = cz + (q[1] - cz) * f; if (inPoly(x, z, ring) && dLine(x, z, border, true) > 0.6) { q[0] = x; q[1] = z; break; } f -= 0.05; } }); }
      const L = mkLine(pts); L.lv = Lk.lv; L.n = Lk.n; L.lab = Lk.lab;
      if (Lk.isl) { L.isl = P2(Lk.isl); }
      return L;
    });
    return { ring, border, rivers, lakes };
  }

  // жер бедерінің биіктігі және қасиеттері
  function makeHeight(G) {
    const ridges = RIDGES.map(([a, b, c, d, h, w]) => [PX(a), PZ(b), PX(c), PZ(d), h, w]);
    const hills = HILLS.map(([a, b, h, w]) => [PX(a), PZ(b), h, w]);
    const flats = [];
    function info(x, z) {
      const lon = LON(x), lat = LAT(z);
      let h = 0.95 + (fbm(x * 0.13 + 3, z * 0.13 + 7) - 0.5) * 0.4;
      const des = (1 - ss(45.4, 46.6, lat)) * (1 - ss(73.5, 75.5, lon)) * ss(40, 41, lat);
      if (des > 0) h += des * 0.09 * Math.sin(x * 1.7 + z * 0.8 + vnoise(x * 0.35, z * 0.35) * 5);
      let m = 0;
      for (const [ax, az, bx, bz, hh, w] of ridges) {
        const d = dSeg(x, z, ax, az, bx, bz); if (d > w * 2.6) continue;
        const rn = 1 - Math.abs(2 * vnoise(x * 0.75 + ax, z * 0.75) - 1);
        m += hh * Math.exp(-(d * d) / (w * w)) * (0.5 + 0.85 * rn);
      }
      for (const [ax, az, hh, w] of hills) { const d = Math.hypot(x - ax, z - az); if (d < w * 2.6) m += hh * Math.exp(-(d * d) / (w * w)) * (0.6 + 0.6 * vnoise(x * 0.9, z * 0.9)); }
      h += m;
      let dR = 9;
      for (const R of G.rivers) { const d = dLine(x, z, R, false, 2); if (d < dR) dR = d; }
      if (dR < 0.55) h -= 0.2 * (1 - ss(0.08, 0.55, dR)) * (h > 1.6 ? 0.4 : 1);
      let dL = 9, inL = null;
      for (const L of G.lakes) {
        const d = dLine(x, z, L, true, 1.5); if (d >= 1.5) continue;
        const inside = inPoly(x, z, L.p);
        if (inside) {
          let hh = L.lv - 0.3;
          if (L.isl) { const r = Math.hypot(x - L.isl[0], z - L.isl[1]); hh = lerp(hh, L.lv + 0.28 + (1 - Math.min(1, r / 1.6)) * 0.18 + (vnoise(x * 2, z * 2) - 0.5) * 0.08, ss(2.0, 1.45, r)); if (r < 1.6) { dL = Math.min(dL, 1.6 - r); continue; } }
          h = hh; inL = L; dL = 0;
        } else { if (d < dL) dL = d; h = lerp(L.lv + 0.1, h, ss(0, 0.9, d)); }
      }
      for (const f of flats) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r1) h = lerp(f.h, h, ss(f.r0, f.r1, d)); }
      return { h, dR, dL, inL, lon, lat };
    }
    return { info, flats };
  }

  function biome(x, z, lon, lat) {
    const n1 = fbm(x * 0.09 + 11, z * 0.09 + 5) - 0.5, n2 = fbm(x * 0.11 + 2, z * 0.11 + 19) - 0.5;
    const la = lat + n1 * 1.8, lo = lon + n2 * 2.6;
    const w = {};
    w.north = ss(51.0, 51.9, la);
    w.lg = ss(48.6, 49.6, la);
    w.gold = ss(45.6, 46.6, la);
    w.bet = ss(67.5, 68.8, lo) * ss(73.2, 71.8, lo) * ss(44.6, 45.3, la) * (1 - ss(46.4, 47.2, la));
    w.or = (ss(61.0, 62.5, lo) * ss(68.0, 66.5, lo) * (1 - ss(44.6, 45.4, la))) + ss(69.0, 70.5, lo) * ss(74.2, 72.8, lo) * ss(43.6, 44.2, la) * (1 - ss(45.2, 45.8, la));
    w.casp = ss(55.5, 53.8, lo) * ss(44.6, 45.4, la) * (1 - ss(48.5, 49.4, la));
    w.lil = ss(59.3, 58.0, lo) * ss(51.8, 52.9, lo) * (1 - ss(45.0, 45.9, la));
    w.se = ss(73.8, 75.4, lo) * (1 - ss(45.3, 46.2, la));
    w.east = ss(79.6, 81.0, lo) * ss(46.6, 47.6, la);
    return w;
  }
  const C = {
    sand: col('#f9d68c'), orange: col('#f6a957'), gold: col('#f3c35a'), bet: col('#e6cdf5'), lg: col('#a9de5e'), north: col('#4fc25c'), casp: col('#f7e2a6'), lil: col('#d0b8f4'),
    se: col('#6fd667'), east: col('#47bf6c'), lush: col('#5fd06a'), alp: col('#7fd86b'), rock: col('#a493cf'), snow: col('#ffffff'), shore: col('#fbe7b4'), bed: col('#3fb2d8'),
  };
  function landColor(x, z, I) {
    const w = biome(x, z, I.lon, I.lat), c = C.sand.clone();
    c.lerp(C.orange, Math.min(1, w.or) * 0.85); c.lerp(C.gold, w.gold); c.lerp(C.lg, w.lg); c.lerp(C.north, w.north);
    c.lerp(C.casp, w.casp); c.lerp(C.lil, w.lil); c.lerp(C.bet, w.bet * 0.9); c.lerp(C.se, w.se); c.lerp(C.east, w.east);
    c.lerp(C.lush, (1 - ss(0.3, 1.2, I.dR)) * 0.75);
    c.lerp(C.alp, ss(1.35, 1.75, I.h) * 0.8);
    const hn = I.h + (vnoise(x * 1.3, z * 1.3) - 0.5) * 0.5;
    c.lerp(C.rock, ss(1.95, 2.35, hn)); c.lerp(C.snow, ss(2.75, 3.05, hn));
    if (I.inL) c.copy(C.bed); else c.lerp(C.shore, 1 - ss(0.12, 0.5, I.dL));
    return c;
  }

  function buildStatic() {
    const G = buildGeo(), HT = makeHeight(G), info = HT.info, ring = G.ring;
    const rr = W.rnd(20251213);
    const insidePoly = (x, z) => inPoly(x, z, ring);
    const dBorder = (x, z) => dLine(x, z, G.border, true);
    const lakeAt = (x, z, pad = 0) => G.lakes.some((L) => { if (L.isl && Math.hypot(x - L.isl[0], z - L.isl[1]) < 1.5 - pad) return false; return inPoly(x, z, L.p) || dLine(x, z, L, true, pad + 0.01) < pad; });
    const riverD = (x, z) => G.rivers.reduce((m, R) => Math.min(m, dLine(x, z, R, false, 3)), 3);

    // порталдардың орны (су мен шекарадан аулақ)
    const portals = {};
    const placed = [];
    const findSpot = (x0, z0, ok) => { for (let r = 0; r < 8; r += 0.25) { const n = r ? Math.max(8, Math.round(r * 10)) : 1; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + r; const x = x0 + Math.cos(a) * r * 1.0, z = z0 - Math.sin(a) * r; if (ok(x, z)) return [x, z]; } } return [x0, z0]; };
    DT().TALES.forEach((tl) => {
      const [x0, z0] = P2([tl.geo[1], tl.geo[0]]);
      const ok = (x, z) => insidePoly(x, z) && dBorder(x, z) > 1.5 && !lakeAt(x, z, 1.15) && riverD(x, z) > 1.25 && placed.every((p) => Math.hypot(p[0] - x, p[1] - z) > 2.7);
      const isl = G.lakes.find((L) => L.isl && Math.hypot(x0 - L.isl[0], z0 - L.isl[1]) < 1);
      const p = isl ? [isl.isl[0], isl.isl[1]] : findSpot(x0, z0, ok);
      placed.push(p); portals[tl.id] = { x: p[0], z: p[1] };
    });
    // қалалардың орны
    const cities = CITIES.map((c) => {
      const [x0, z0] = P2(c.ll);
      const p = findSpot(x0, z0, (x, z) => insidePoly(x, z) && dBorder(x, z) > 0.9 && !lakeAt(x, z, 0.7) && riverD(x, z) > 0.55 && placed.every((q) => Math.hypot(q[0] - x, q[1] - z) > 2.5));
      return Object.assign({}, c, { x: p[0], z: p[1] });
    });
    cities.forEach((c) => placed.push([c.x, c.z]));
    Object.values(portals).forEach((p) => { p.h = info(p.x, p.z).h; HT.flats.push({ x: p.x, z: p.z, r0: 1.25, r1: 2.3, h: p.h }); });
    cities.forEach((c) => { c.h = info(c.x, c.z).h; HT.flats.push({ x: c.x, z: c.z, r0: 0.9, r1: 1.7, h: c.h }); });

    // ── жер торы ──
    const bb = bbox(ring), X0 = bb.x0 - 1, X1 = bb.x1 + 1, Z0 = bb.z0 - 1, Z1 = bb.z1 + 1;
    const NX = 236, NZ = 128, dx = (X1 - X0) / NX, dz = (Z1 - Z0) / NZ, NV = (NX + 1) * (NZ + 1);
    const hs = new Float32Array(NV), cs = new Float32Array(NV * 3), ins = new Uint8Array(NV), dRs = new Float32Array(NV), dLs = new Float32Array(NV), inLs = new Uint8Array(NV);
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const k = j * (NX + 1) + i, x = X0 + i * dx, z = Z0 + j * dz;
      ins[k] = insidePoly(x, z) ? 1 : 0;
      const I = info(x, z); hs[k] = I.h; dRs[k] = I.dR; dLs[k] = I.dL; inLs[k] = I.inL ? 1 : 0;
      const c = landColor(x, z, I); cs[k * 3] = c.r; cs[k * 3 + 1] = c.g; cs[k * 3 + 2] = c.b;
    }
    const Hs = (x, z) => {
      let fi = (x - X0) / dx, fj = (z - Z0) / dz; fi = Math.max(0, Math.min(NX - 1e-4, fi)); fj = Math.max(0, Math.min(NZ - 1e-4, fj));
      const i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, k = j * (NX + 1) + i;
      const h00 = hs[k], h10 = hs[k + 1], h01 = hs[k + NX + 1], h11 = hs[k + NX + 2];
      return u + v < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
    };
    const cellIn = (x, z) => { const i = Math.round((x - X0) / dx), j = Math.round((z - Z0) / dz); if (i < 1 || j < 1 || i >= NX || j >= NZ) return false; const k = j * (NX + 1) + i; return ins[k] && ins[k - 1] && ins[k + 1] && ins[k - NX - 1] && ins[k + NX + 1]; };
    const near = (arr, x, z) => { const i = Math.max(0, Math.min(NX, Math.round((x - X0) / dx))), j = Math.max(0, Math.min(NZ, Math.round((z - Z0) / dz))); return arr[j * (NX + 1) + i]; };

    const pos = [], nrm = [], clr = [], uv = [];
    const keep = (i, j) => { for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii <= NX && jj <= NZ && ins[jj * (NX + 1) + ii]) return true; } return false; };
    const tri = (ks) => {
      let r = 0, g = 0, b = 0; ks.forEach((k) => { r += cs[k * 3]; g += cs[k * 3 + 1]; b += cs[k * 3 + 2]; });
      const k0 = ks[0], jit = 1 + (hash(k0 * 0.37, ks[1] * 0.11) - 0.5) * 0.09;
      ks.forEach((k) => { const i = k % (NX + 1), j = (k / (NX + 1)) | 0, x = X0 + i * dx, z = Z0 + j * dz; pos.push(x, hs[k], z); clr.push((r / 3) * jit, (g / 3) * jit, (b / 3) * jit); uv.push((x - X0) / (X1 - X0), 1 - (z - Z0) / (Z1 - Z0)); });
    };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (!keep(i, j)) continue;
      const k00 = j * (NX + 1) + i, k10 = k00 + 1, k01 = k00 + NX + 1, k11 = k01 + 1;
      tri([k00, k01, k10]); tri([k01, k11, k10]);
    }
    const tg = new T.BufferGeometry();
    tg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new T.Float32BufferAttribute(clr, 3)); tg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    tg.computeVertexNormals();
    // шекара маскасы
    const mc = document.createElement('canvas'); mc.width = 2048; mc.height = 1024; const mx = mc.getContext('2d');
    mx.fillStyle = '#000'; mx.fillRect(0, 0, 2048, 1024); mx.fillStyle = '#fff'; mx.beginPath();
    ring.forEach(([x, z], i) => { const cx = ((x - X0) / (X1 - X0)) * 2048, cy = ((z - Z0) / (Z1 - Z0)) * 1024; i ? mx.lineTo(cx, cy) : mx.moveTo(cx, cy); }); mx.closePath(); mx.fill();
    const mt = new T.CanvasTexture(mc); mt.anisotropy = 4;
    const terrain = new T.Mesh(tg, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, alphaMap: mt, alphaTest: 0.5 }));
    terrain.receiveShadow = true; terrain.castShadow = true;

    const grp = new T.Group(); grp.add(terrain);

    // ── жағалау қабырғасы ──
    {
      const pts = [];
      for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2)); for (let k = 0; k < n; k++) pts.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
      const rows = [[0, null], [-0.16, null], [-0.2, col('#d79a5c')], [-0.55, col('#c07f4e')], [-0.6, col('#f3d08e')], [-1.1, col('#b9774a')]];
      const P = [], Cc = [], idx = [];
      pts.forEach(([x, z]) => {
        const top = Hs(x, z), I = info(x, z), lc = landColor(x, z, I).multiplyScalar(0.82);
        rows.forEach(([dy, c]) => { const y = dy > -0.21 ? top + dy : Math.min(top - 0.2, dy + 0.35); P.push(x, y, z); const cc = c || lc; Cc.push(cc.r, cc.g, cc.b); });
      });
      const R = rows.length, N = pts.length;
      for (let i = 0; i < N; i++) { const a = i * R, b = ((i + 1) % N) * R; for (let r = 0; r < R - 1; r++) idx.push(a + r, b + r, a + r + 1, b + r, b + r + 1, a + r + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(idx); g.computeVertexNormals();
      const wall = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide })); wall.receiveShadow = true; grp.add(wall);
      const foam = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.filter((p, i) => i % 2 === 0).map(([x, z]) => new T.Vector3(x, 0.02, z)), true), pts.length, 0.07, 4, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
      grp.add(foam);
    }

    // ── теңіз ──
    const sea = new T.Mesh(new T.CircleGeometry(260, 64), new T.MeshStandardMaterial({ color: 0x38b4ec, roughness: 0.4, metalness: 0.05 }));
    sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; grp.add(sea);
    {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 600; const x = c.getContext('2d');
      const M = 7, ax0 = X0 - M, ax1 = X1 + M, az0 = Z0 - M, az1 = Z1 + M, tx = (v) => ((v - ax0) / (ax1 - ax0)) * 1024, tz = (v) => ((v - az0) / (az1 - az0)) * 600;
      const path = () => { x.beginPath(); ring.forEach(([a, b], i) => (i ? x.lineTo(tx(a), tz(b)) : x.moveTo(tx(a), tz(b)))); x.closePath(); };
      x.filter = 'blur(14px)'; x.strokeStyle = 'rgba(170,240,255,0.95)'; x.lineWidth = 46; path(); x.stroke();
      x.filter = 'blur(4px)'; x.strokeStyle = 'rgba(225,252,255,0.95)'; x.lineWidth = 14; path(); x.stroke();
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
      const halo = new T.Mesh(new T.PlaneGeometry(ax1 - ax0, az1 - az0), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
      halo.rotation.x = -Math.PI / 2; halo.position.set((ax0 + ax1) / 2, 0.012, (az0 + az1) / 2); grp.add(halo);
    }
    // толқын белгілері
    const wc = document.createElement('canvas'); wc.width = wc.height = 256; { const x = wc.getContext('2d'); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 3; x.lineCap = 'round'; const r = W.rnd(7); for (let i = 0; i < 6; i++) { const cx = r() * 256, cy = r() * 256; x.beginPath(); x.arc(cx, cy, 10, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); x.beginPath(); x.arc(cx + 18, cy, 10, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } }
    const wt = new T.CanvasTexture(wc); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(30, 30);
    const waves = new T.Mesh(new T.CircleGeometry(150, 48), new T.MeshBasicMaterial({ map: wt, transparent: true, opacity: 0.6, depthWrite: false }));
    waves.rotation.x = -Math.PI / 2; waves.position.y = 0.008; grp.add(waves);

    // ── көлдер ──
    const waterM = new T.MeshStandardMaterial({ color: 0x29aef5, roughness: 0.18, metalness: 0.1, emissive: 0x0b5fb0, emissiveIntensity: 0.18 });
    G.lakes.forEach((L) => {
      const sh = new T.Shape(L.p.map(([x, z]) => new T.Vector2(x, -z)));
      const m = new T.Mesh(new T.ShapeGeometry(sh), waterM); m.rotation.x = -Math.PI / 2; m.position.y = L.lv; m.receiveShadow = true; grp.add(m);
      const rim = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(L.p.map(([x, z]) => new T.Vector3(x, L.lv + 0.01, z)), true), L.p.length * 2, 0.045, 4, true), new T.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.85 }));
      grp.add(rim);
    });

    // ── өзендер ──
    const riverM = new T.MeshStandardMaterial({ color: 0x2f9dff, roughness: 0.2, metalness: 0.1, emissive: 0x0d56b8, emissiveIntensity: 0.25 });
    G.rivers.forEach((R) => {
      const P = R.p, n = P.length; let run = [];
      const flush = () => {
        if (run.length > 2) {
          const V = [], I = [];
          const ys = run.map((s) => s.y); const sy = ys.map((y, i) => Math.max(y, (ys[i - 1] || y) * 0.5 + (ys[i + 1] || y) * 0.5));
          run.forEach((s, i) => { V.push(s.l[0], sy[i], s.l[1], s.r[0], sy[i], s.r[1]); if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals();
          const m = new T.Mesh(g, riverM); m.receiveShadow = true; grp.add(m);
        }
        run = [];
      };
      for (let i = 0; i < n; i++) {
        const [x, z] = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        const w = lerp(R.w[0], R.w[1], i / (n - 1)) / 2;
        const ok = cellIn(x, z) && !G.lakes.some((L) => inPoly(x, z, L.p));
        if (!ok) { if (run.length) { run.push(mkS()); } flush(); continue; }
        run.push(mkS());
        function mkS() { const lx = x - tz * w, lz = z + tx * w, rx = x + tz * w, rz = z - tx * w; return { l: [lx, lz], r: [rx, rz], y: Math.max(Hs(x, z), Hs(lx, lz), Hs(rx, rz)) + 0.045 }; }
      }
      flush();
    });

    // ── геометрия біріктіру (InstancedMesh үшін) ──
    const merge = (parts) => {
      const p = [], n = [], c = [];
      parts.forEach(([g, cc]) => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const a = g.attributes.position, b = g.attributes.normal, cl = col(cc); for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); c.push(cl.r, cl.g, cl.b); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
    };
    const o3 = new T.Object3D(), tc = new T.Color();
    const inst = (geo, mat, list, shadow = true) => {
      if (!list.length) return null;
      const m = new T.InstancedMesh(geo, mat, list.length);
      list.forEach((it, i) => { o3.position.set(it.x, it.y, it.z); o3.rotation.set(0, it.ry || 0, 0); o3.scale.set(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); if (it.c != null) m.setColorAt(i, tc.set(it.c)); });
      m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; grp.add(m); return m;
    };
    const vcM = (o = {}) => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.8, flatShading: true }, o));

    const pineG = merge([[new T.CylinderGeometry(0.035, 0.05, 0.14, 4, 1, true).translate(0, 0.07, 0), '#7a4a26'], [new T.ConeGeometry(0.2, 0.36, 6).translate(0, 0.29, 0), '#ffffff'], [new T.ConeGeometry(0.13, 0.32, 6).translate(0, 0.5, 0), '#ffffff']]);
    const treeG = merge([[new T.CylinderGeometry(0.035, 0.05, 0.22, 4, 1, true).translate(0, 0.11, 0), '#7a4a26'], [new T.IcosahedronGeometry(0.2, 0).translate(0, 0.36, 0), '#ffffff'], [new T.IcosahedronGeometry(0.14, 0).translate(0.1, 0.46, 0.04), '#ffffff']]);
    const bushG = merge([[new T.IcosahedronGeometry(0.1, 0).translate(0, 0.07, 0), '#ffffff'], [new T.IcosahedronGeometry(0.07, 0).translate(0.08, 0.05, 0.03), '#ffffff']]);
    const flowerG = merge([[new T.OctahedronGeometry(0.05, 0).translate(0, 0.06, 0), '#ffffff']]);
    const grassG = merge([[new T.ConeGeometry(0.03, 0.16, 3).translate(0, 0.08, 0), '#ffffff'], [new T.ConeGeometry(0.025, 0.13, 3).rotateZ(0.35).translate(0.04, 0.06, 0), '#ffffff'], [new T.ConeGeometry(0.025, 0.13, 3).rotateZ(-0.35).translate(-0.04, 0.06, 0.01), '#ffffff']]);
    const rockG = merge([[new T.DodecahedronGeometry(0.14, 0).scale(1, 0.6, 1).translate(0, 0.04, 0), '#ffffff']]);

    const L = { pine: [], tree: [], bush: [], flower: [], grass: [], rock: [] };
    const allPortals = Object.values(portals);
    const clearOf = (x, z, rP, rC) => allPortals.every((p) => Math.hypot(p.x - x, p.z - z) > rP) && cities.every((c) => Math.hypot(c.x - x, c.z - z) > rC);
    const PINE = ['#1f8f3e', '#16803a', '#2a9d48', '#127034', '#2f9a4f'], TREE = ['#3cb44b', '#5cc94a', '#2fa84f', '#7bd34f', '#4cbb3c', '#9be05a', '#ffb84d', '#ff8fb5'];
    const FLOWER = ['#ff3b6b', '#ffd23f', '#ffffff', '#9b5cff', '#ff7a1a', '#ff6ec7', '#4da3ff'];
    const burabay = P2([70.3, 53.0]);
    for (let it = 0; it < 70000; it++) {
      const x = X0 + rr() * (X1 - X0), z = Z0 + rr() * (Z1 - Z0);
      if (!cellIn(x, z)) continue;
      const dR = near(dRs, x, z), dL = near(dLs, x, z); if (near(inLs, x, z) || dL < 0.3 || dR < 0.32) continue;
      if (!clearOf(x, z, 1.55, 1.15)) continue;
      const lon = LON(x), lat = LAT(z), w = biome(x, z, lon, lat), y = Hs(x, z), r = rr();
      const patch = fbm(x * 0.35 + 40, z * 0.35);
      const mt = ss(1.25, 1.45, y);
      const slope = ss(1.3, 1.6, y) * (1 - ss(2.2, 2.5, y));
      const bur = Math.max(0, 1 - Math.hypot(x - burabay[0], z - burabay[1]) / 2.6);
      const desert = (1 - w.gold) * (1 - w.se);
      let pPine = w.north * ss(0.42, 0.55, patch) * 0.9 + slope * (w.se + w.east > 0.3 || lon > 74 ? 0.75 : 0.2) + bur * 0.9;
      let pTree = (w.lg * (1 - w.north) * 0.12 + w.north * 0.1 + (1 - ss(0.4, 1.4, dR)) * 0.5 + w.se * 0.18 * (1 - mt)) * (y > 2.2 ? 0 : 1);
      if (y > 2.4) pPine = 0;
      if (L.pine.length < 2200 && r < pPine * 0.5) { L.pine.push({ x, y: y - 0.02, z, s: 0.85 + rr() * 0.55, ry: rr() * 6, c: PINE[(rr() * PINE.length) | 0] }); continue; }
      const r2 = rr();
      if (L.tree.length < 1100 && r2 < pTree * 0.35) { L.tree.push({ x, y: y - 0.02, z, s: 0.8 + rr() * 0.6, ry: rr() * 6, c: TREE[(rr() * (rr() < 0.85 ? 6 : TREE.length)) | 0] }); continue; }
      const r3 = rr(), green = Math.max(w.north, w.lg, w.se, w.east, 1 - ss(0.3, 1.2, dR));
      if (L.flower.length < 3600 && r3 < (green * 0.32 + w.gold * 0.07) * (y > 2.4 ? 0 : 1)) {
        const tul = w.se > 0.5 && rr() < 0.6;
        L.flower.push({ x, y: y - 0.01, z, s: 0.8 + rr() * 0.7, ry: rr() * 3, c: tul ? (rr() < 0.6 ? '#ff2d4f' : '#ffd23f') : FLOWER[(rr() * FLOWER.length) | 0] }); continue;
      }
      const r4 = rr();
      if (L.grass.length < 1400 && r4 < (w.gold * (1 - w.lg) * 0.16 + w.lg * 0.08 + desert * 0.03) && y < 2) { L.grass.push({ x, y, z, s: 0.8 + rr() * 0.6, ry: rr() * 6, c: desert > 0.6 ? '#b8923a' : w.lg > 0.5 ? '#5fae2a' : '#a7b83a' }); continue; }
      const r5 = rr();
      if (L.bush.length < 900 && r5 < desert * 0.05 + w.lil * 0.05) { L.bush.push({ x, y, z, s: 0.8 + rr() * 0.8, ry: rr() * 6, c: rr() < 0.5 ? '#8aa83a' : '#a3b84a' }); continue; }
      if (L.rock.length < 320 && rr() < ss(1.9, 2.3, y) * 0.12 + desert * 0.006) L.rock.push({ x, y, z, s: 0.8 + rr() * 1.6, ry: rr() * 6, c: y > 2.6 ? '#d9d4ee' : '#a59cc2' });
    }
    const vegs = [];
    const veg = (m, list) => { if (m) vegs.push({ m, list, orig: m.instanceMatrix.array.slice() }); };
    veg(inst(pineG, vcM(), L.pine), L.pine); veg(inst(treeG, vcM(), L.tree), L.tree); veg(inst(bushG, vcM(), L.bush, false), L.bush);
    veg(inst(flowerG, vcM({ emissive: 0x222222 }), L.flower, false), L.flower); veg(inst(grassG, vcM(), L.grass, false), L.grass); veg(inst(rockG, vcM({ roughness: 0.95 }), L.rock), L.rock);

    // ── киіз үйлер мен ауылдар ──
    const yurtG = merge([[new T.CylinderGeometry(0.3, 0.3, 0.2, 12).translate(0, 0.1, 0), '#fffaf0'], [new T.CylinderGeometry(0.305, 0.305, 0.05, 12).translate(0, 0.17, 0), '#d92b3a'], [new T.ConeGeometry(0.33, 0.2, 12).translate(0, 0.3, 0), '#f2e3c0'], [new T.CylinderGeometry(0.07, 0.07, 0.03, 8).translate(0, 0.4, 0), '#a0662f'], [new T.BoxGeometry(0.12, 0.15, 0.04).translate(0, 0.075, 0.29), '#d92b3a']]);
    const wallG = merge([[new T.BoxGeometry(0.34, 0.24, 0.3).translate(0, 0.12, 0), '#ffffff'], [new T.BoxGeometry(0.08, 0.13, 0.02).translate(0, 0.065, 0.155), '#8a5a2b'], [new T.BoxGeometry(0.07, 0.07, 0.02).translate(0.1, 0.14, 0.155), '#9fe3ff']]);
    const roofG = merge([[new T.ConeGeometry(0.29, 0.18, 4).rotateY(Math.PI / 4).scale(1.05, 1, 0.95).translate(0, 0.33, 0), '#ffffff']]);
    const Y = [], HW = [], HR = [];
    const tryCamp = (test, n, fn) => { let k = 0; for (let it = 0; it < 4000 && k < n; it++) { const x = X0 + rr() * (X1 - X0), z = Z0 + rr() * (Z1 - Z0); if (!cellIn(x, z) || dBorder(x, z) < 1 || near(inLs, x, z) || near(dLs, x, z) < 0.6 || near(dRs, x, z) < 0.5 || !clearOf(x, z, 2.2, 1.9)) continue; const y = Hs(x, z); if (y > 1.6) continue; const w = biome(x, z, LON(x), LAT(z)); if (!test(w, x, z)) continue; if (Y.concat(HW).some((p) => Math.hypot(p.x - x, p.z - z) < 2.2)) continue; fn(x, z); k++; } };
    const camps = [];
    tryCamp((w) => w.gold > 0.5 || w.lg > 0.5 || w.casp > 0.4 || w.lil > 0.4, 22, (x, z) => {
      camps.push({ x, z }); const n = 2 + ((rr() * 3) | 0);
      for (let i = 0; i < n; i++) { const a = rr() * 6.28, d = i ? 0.45 + rr() * 0.35 : 0; const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; Y.push({ x: px, y: Hs(px, pz) - 0.01, z: pz, s: 0.72 + rr() * 0.2, ry: rr() * 6 }); }
    });
    const villages = [], tExtra = [];
    const ROOF = ['#e8403f', '#3d8bff', '#2bb673', '#ff8a1f', '#8b5cff'], WALLC = ['#fff1d6', '#ffe3ee', '#e6f4ff', '#fff8c4', '#eaffe0'];
    tryCamp((w, x, z) => w.north > 0.4 || w.lg > 0.5 || w.se > 0.5 || w.east > 0.5 || near(dRs, x, z) < 1.5, 16, (x, z) => {
      villages.push({ x, z }); const n = 4 + ((rr() * 4) | 0);
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rr(), d = 0.3 + rr() * 0.55; const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; const ry = rr() * 6, it = { x: px, y: Hs(px, pz) - 0.01, z: pz, s: 0.9 + rr() * 0.25, ry }; HW.push(Object.assign({ c: WALLC[(rr() * 5) | 0] }, it)); HR.push(Object.assign({ c: ROOF[(rr() * 5) | 0] }, it)); }
      for (let i = 0; i < 4; i++) { const a = rr() * 6.28, d = 0.9 + rr() * 0.4; const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; tExtra.push({ x: px, y: Hs(px, pz) - 0.02, z: pz, s: 0.8 + rr() * 0.4, ry: rr() * 6, c: TREE[(rr() * 6) | 0] }); }
    });
    inst(yurtG, vcM({ flatShading: false }), Y); inst(wallG, vcM(), HW); inst(roofG, vcM(), HR);

    // ── қалалар ──
    const BW = [], BC = [], TW = [], TT = [];
    const cityLabels = [];
    const bodyG = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), capG = new T.BoxGeometry(1.08, 0.06, 1.08).translate(0, 0, 0);
    const towG = new T.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0), topG = new T.ConeGeometry(0.62, 0.5, 8).translate(0, 0.25, 0);
    const BWC = ['#fff6e3', '#ffe4ef', '#e3f1ff', '#f0e6ff', '#e6ffef', '#fff3c2'], BCC = ['#ff5a5f', '#3d8bff', '#ffc43d', '#22c08a', '#9a6bff', '#ff8a3d'];
    const landmarks = new T.Group(); grp.add(landmarks);
    const Mk = (c, o) => W.M(c, o);
    cities.forEach((c) => {
      const y0 = Hs(c.x, c.z);
      if (c.kind !== 'rocket') {
        const n = Math.round(6 + c.big * 9);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.28 + rr() * 0.6, d = 0.22 + rr() * 0.55 * (0.6 + c.big * 0.5);
          const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = Hs(x, z) - 0.02;
          const h = (0.25 + rr() * 0.55) * (0.6 + c.big * 0.8) * (1 - d * 0.35), sw = 0.16 + rr() * 0.12, sd = 0.16 + rr() * 0.12, ry = rr() * 0.4;
          if (rr() < 0.25) { TW.push({ x, y, z, sx: sw * 0.8, sy: h * 1.1, sz: sw * 0.8, c: BWC[(rr() * 6) | 0] }); TT.push({ x, y: y + h * 1.1, z, sx: sw * 0.8, sy: 0.4 + rr() * 0.3, sz: sw * 0.8, c: BCC[(rr() * 6) | 0] }); }
          else { const wc = BWC[(rr() * 6) | 0]; BW.push({ x, y, z, sx: sw, sy: h, sz: sd, ry, c: wc }); BC.push({ x, y: y + h, z, sx: sw, sy: 1, sz: sd, ry, c: BCC[(rr() * 6) | 0] }); }
        }
      }
      const g = new T.Group(); g.position.set(c.x, y0, c.z); landmarks.add(g);
      const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
      if (c.kind === 'astana') {
        add(new T.CylinderGeometry(0.035, 0.07, 1.5, 8), Mk(0xffffff), 0, 0.75, 0);
        for (let k = 0; k < 6; k++) { const b = add(new T.CylinderGeometry(0.015, 0.015, 0.5, 4), Mk(0xffffff), Math.cos(k) * 0.07, 1.6, Math.sin(k) * 0.07); b.rotation.z = Math.cos(k) * 0.35; b.rotation.x = Math.sin(k) * 0.35; }
        add(new T.SphereGeometry(0.16, 16, 12), Mk(0xffc21a, { metalness: 0.5, roughness: 0.3, emissive: 0x6a4300 }), 0, 1.85, 0);
        const ks = add(new T.ConeGeometry(0.32, 0.65, 3), Mk(0xbfe6ff, { roughness: 0.3 }), 0.55, 0.32, 0.2); ks.rotation.z = 0.15;
        add(new T.CylinderGeometry(0.1, 0.1, 0.9, 6), Mk(0x4db1ff), -0.45, 0.45, 0.25); add(new T.ConeGeometry(0.11, 0.2, 6), Mk(0xffc21a), -0.45, 1.0, 0.25);
      } else if (c.kind === 'almaty') {
        add(new T.CylinderGeometry(0.02, 0.06, 1.6, 6), Mk(0xff4d4d), 0.5, 0.8, -0.3); add(new T.CylinderGeometry(0.1, 0.1, 0.06, 8), Mk(0xffffff), 0.5, 1.1, -0.3);
        add(new T.CylinderGeometry(0.12, 0.14, 1.2, 6), Mk(0xd8ecff, { roughness: 0.3 }), -0.2, 0.6, 0.1); add(new T.ConeGeometry(0.13, 0.25, 6), Mk(0x3d8bff), -0.2, 1.32, 0.1);
      } else if (c.kind === 'turk') {
        add(new T.BoxGeometry(0.55, 0.32, 0.42), Mk(0xf1d29a), 0, 0.16, 0); add(new T.CylinderGeometry(0.12, 0.13, 0.18, 12), Mk(0xf1d29a), 0.08, 0.41, 0);
        add(new T.SphereGeometry(0.15, 16, 10, 0, 6.29, 0, 1.6), Mk(0x19c2c9, { roughness: 0.35 }), 0.08, 0.5, 0); add(new T.SphereGeometry(0.09, 12, 8, 0, 6.29, 0, 1.6), Mk(0x19c2c9), -0.17, 0.33, 0);
        add(new T.BoxGeometry(0.2, 0.5, 0.06), Mk(0xe4bd7c), 0, 0.25, 0.22);
      } else if (c.kind === 'rocket') {
        add(new T.CylinderGeometry(0.45, 0.5, 0.08, 12), Mk(0x8d93a8), 0, 0.04, 0);
        add(new T.CylinderGeometry(0.07, 0.08, 1.0, 10), Mk(0xffffff), 0, 0.58, 0); add(new T.ConeGeometry(0.07, 0.25, 10), Mk(0xff4d4d), 0, 1.2, 0);
        for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28; add(new T.CylinderGeometry(0.04, 0.05, 0.5, 8), Mk(0xe9edf5), Math.cos(a) * 0.1, 0.33, Math.sin(a) * 0.1); add(new T.ConeGeometry(0.04, 0.12, 8), Mk(0xff9a3d), Math.cos(a) * 0.1, 0.64, Math.sin(a) * 0.1); }
        const tw = add(new T.BoxGeometry(0.06, 1.1, 0.06), Mk(0xff7a1a), 0.25, 0.55, 0); tw.castShadow = true;
      }
      const a = new T.Object3D(); a.position.set(c.x, y0 + 0.05, c.z + 0.75); grp.add(a); cityLabels.push({ a, n: c.n });
    });
    inst(bodyG, new T.MeshStandardMaterial({ roughness: 0.7 }), BW);
    inst(capG, new T.MeshStandardMaterial({ roughness: 0.6 }), BC);
    inst(towG, new T.MeshStandardMaterial({ roughness: 0.6 }), TW); inst(topG, new T.MeshStandardMaterial({ roughness: 0.5 }), TT);
    if (tExtra.length) veg(inst(treeG, vcM(), tExtra), tExtra);
    const bucket = new Map(); vegs.forEach((V, vi) => V.list.forEach((it, i) => { const k = Math.floor(it.x) * 1000 + Math.floor(it.z); if (!bucket.has(k)) bucket.set(k, []); bucket.get(k).push([vi, i]); }));

    // су атаулары
    const waterLabels = [];
    G.lakes.forEach((Lk) => { if (Lk.n) { const [x, z] = P2(Lk.lab); const a = new T.Object3D(); a.position.set(x, Lk.lv, z); grp.add(a); waterLabels.push({ a, n: Lk.n }); } });
    [['Каспий теңізі', [51.2, 42.5]], ['Алтай', [83.4, 50.4]]].forEach(([n, ll]) => { const [x, z] = P2(ll); const a = new T.Object3D(); a.position.set(x, n === 'Каспий теңізі' ? 0.1 : Hs(x, z) + 0.6, z); grp.add(a); waterLabels.push({ a, n }); });

    // порталдар орны (жер бетінде)
    Object.values(portals).forEach((p) => (p.y = Hs(p.x, p.z)));
    return { grp, vegs, bucket, hidden: [], portals, cities, camps, villages, Hs, cellIn, near, dRs, inLs, X0, X1, Z0, Z1, cityLabels, waterLabels, wt, G, lakeAt };
  }

  // ───── порталдың бөлшектері ─────
  const ornCache = {};
  function ornTex(color) {
    if (ornCache[color]) return ornCache[color];
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const base = col(color), dark = '#' + base.clone().multiplyScalar(0.55).getHexString(), light = '#' + base.clone().lerp(col('#ffffff'), 0.55).getHexString();
    x.fillStyle = '#fff4dc'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = dark; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
    x.fillStyle = color; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.fill();
    x.strokeStyle = '#ffd34a'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
    x.lineWidth = 3; x.strokeStyle = '#fff6d0'; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke();
    // қошқар мүйіз өрнегі
    x.strokeStyle = '#ffe27a'; x.lineWidth = 6; x.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      x.save(); x.translate(128, 128); x.rotate((i / 8) * Math.PI * 2); x.translate(0, -70);
      [-1, 1].forEach((s) => { x.beginPath(); x.moveTo(0, 16); x.bezierCurveTo(0, -6, s * 8, -18, s * 20, -14); x.bezierCurveTo(s * 32, -10, s * 30, 6, s * 20, 6); x.bezierCurveTo(s * 13, 6, s * 12, -4, s * 18, -4); x.stroke(); });
      x.restore();
    }
    x.fillStyle = light; x.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 18 : 40, a = (i / 16) * Math.PI * 2; x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.closePath(); x.fill();
    x.fillStyle = '#ffd34a'; x.beginPath(); x.arc(128, 128, 12, 0, 7); x.fill();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return (ornCache[color] = t);
  }
  let archGeo = null, holeGeo = null, glowTex = null;
  function archParts() {
    if (archGeo) return;
    const outer = new T.Shape(); outer.moveTo(-0.82, 0); outer.lineTo(0.82, 0); outer.lineTo(0.82, 1.2); outer.absarc(0, 1.2, 0.82, 0, Math.PI, false); outer.lineTo(-0.82, 0);
    const hole = new T.Path(); hole.moveTo(-0.5, 0.06); hole.lineTo(0.5, 0.06); hole.lineTo(0.5, 1.2); hole.absarc(0, 1.2, 0.5, 0, Math.PI, false); hole.lineTo(-0.5, 0.06);
    outer.holes.push(hole);
    archGeo = new T.ExtrudeGeometry(outer, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 18 }).translate(0, 0, -0.12);
    const hs = new T.Shape(); hs.moveTo(-0.5, 0.06); hs.lineTo(0.5, 0.06); hs.lineTo(0.5, 1.2); hs.absarc(0, 1.2, 0.5, 0, Math.PI, false); hs.lineTo(-0.5, 0.06);
    holeGeo = new T.ShapeGeometry(hs, 18);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    glowTex = new T.CanvasTexture(c);
  }
  function swirlMat(color, mix) {
    return new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uC: { value: col(color) }, uM: { value: col(mix || color) } }, transparent: true, side: T.DoubleSide, depthWrite: false,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy - vec2(0.0, 0.85); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform float uT; uniform vec3 uC; uniform vec3 uM; varying vec2 vP;
        void main(){ vec2 p = vP / vec2(0.5, 0.85); float r = length(p); float a = atan(p.y, p.x);
          float s = sin(a*3.0 + r*9.0 - uT*3.2); float s2 = sin(a*5.0 - r*13.0 + uT*2.1);
          vec3 c = mix(uC*0.55, mix(uC, uM, 0.5), 0.5+0.5*s);
          c = mix(c, vec3(1.0), smoothstep(0.55,1.0,s2)*0.4 + (1.0-smoothstep(0.0,0.55,r))*0.75);
          gl_FragColor = linearToOutputTexel(vec4(c, 0.93)); }`,
    });
  }
  function beamMat(color) {
    return new T.ShaderMaterial({
      uniforms: { uC: { value: col(color) }, uA: { value: 0.6 } }, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vY; void main(){ gl_FragColor = linearToOutputTexel(vec4(uC * pow(1.0 - vY, 1.6) * uA, 1.0)); }',
    });
  }

  function makePortal(tl, st, i) {
    archParts();
    const g = new T.Group(), c = tl.color, base = col(c);
    const stone = W.M(0xfff1d6, { roughness: 0.7 });
    const plat = new T.Mesh(new T.CylinderGeometry(1.18, 1.3, 0.26, 32), stone); plat.position.y = 0.13; plat.castShadow = plat.receiveShadow = true; g.add(plat);
    const top = new T.Mesh(new T.CylinderGeometry(1.02, 1.08, 0.14, 32), [W.M('#' + base.clone().multiplyScalar(0.6).getHexString()), new T.MeshStandardMaterial({ map: ornTex(c), roughness: 0.6 }), stone]);
    top.position.y = 0.33; top.receiveShadow = true; top.castShadow = true; g.add(top);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; const b = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), W.M(0xffcf3a, { metalness: 0.4, roughness: 0.35, emissive: 0x5a3a00 })); b.position.set(Math.cos(a) * 1.22, 0.27, Math.sin(a) * 1.22); g.add(b); }
    const turn = new T.Group(); turn.position.y = 0.4; g.add(turn);
    const archC = base.clone().lerp(col('#ffffff'), 0.12);
    const arch = new T.Mesh(archGeo, new T.MeshStandardMaterial({ color: archC, roughness: 0.55 })); arch.castShadow = true; turn.add(arch);
    const gold = W.M(0xffcf3a, { metalness: 0.45, roughness: 0.3, emissive: 0x6a4500 });
    [0.17, -0.17].forEach((zz) => { const t = new T.Mesh(new T.TorusGeometry(0.66, 0.035, 6, 24, Math.PI), gold); t.position.set(0, 1.2, zz); turn.add(t); [-0.66, 0.66].forEach((xx) => { const l = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.14, 6), gold); l.position.set(xx, 0.63, zz); turn.add(l); }); });
    const mixC = st.done ? '#3ee08f' : st.next ? '#ffe45c' : '#ffffff';
    const disc = new T.Mesh(holeGeo, swirlMat(c, mixC)); turn.add(disc);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col(c).lerp(col('#ffffff'), 0.3), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.4 }));
    halo.scale.set(2.2, 2.2, 1); halo.position.set(0, 0.95, 0); turn.add(halo);
    const gem = new T.Mesh(new T.OctahedronGeometry(0.16, 0), new T.MeshStandardMaterial({ color: base, emissive: base, emissiveIntensity: 0.6, roughness: 0.2, flatShading: true }));
    gem.scale.y = 1.4; gem.position.y = 2.32; turn.add(gem);
    // кішкентай жұлдызшалар айналады
    const orbs = [];
    for (let k = 0; k < 3; k++) { const o = new T.Mesh(new T.OctahedronGeometry(0.07, 0), new T.MeshBasicMaterial({ color: k === 1 ? 0xffffff : 0xffe066 })); g.add(o); orbs.push(o); }
    // жердегі сақина
    const ringC = st.done ? 0x2ee68a : st.next ? 0xffd23f : base.getHex();
    const ring = new T.Mesh(new T.RingGeometry(1.32, 1.55, 40), new T.MeshBasicMaterial({ color: ringC, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
    let beam = null;
    if (st.next) { beam = new T.Mesh(new T.CylinderGeometry(0.55, 0.75, 5, 20, 1, true), beamMat(0xffd23f)); beam.position.y = 2.9; g.add(beam); }
    const sc = 1.25; g.scale.setScalar(sc);
    const tip = new T.Object3D(); tip.position.y = 2.65; g.add(tip);
    const ph = i * 1.3;
    g.userData = {
      tip,
      tick(t, th) {
        turn.rotation.y = th; disc.material.uniforms.uT.value = t + ph;
        gem.rotation.y = t * 1.5; gem.position.y = 2.32 + Math.sin(t * 2 + ph) * 0.06;
        orbs.forEach((o, k) => { const a = t * 1.2 + (k / 3) * Math.PI * 2 + ph; o.position.set(Math.cos(a) * 1.0, 1.2 + Math.sin(t * 2 + k * 2) * 0.5, Math.sin(a) * 1.0); o.rotation.y = t * 3; });
        const p = st.next ? 0.5 + 0.5 * Math.sin(t * 4) : 0.5 + 0.5 * Math.sin(t * 1.5 + ph);
        ring.scale.setScalar(1 + p * (st.next ? 0.18 : 0.06)); ring.material.opacity = st.next ? 0.55 + p * 0.45 : 0.6 + p * 0.25;
        halo.material.opacity = 0.2 + p * 0.25;
        if (beam) beam.material.uniforms.uA.value = 0.12 + p * 0.18;
      },
      hover(on) { g.scale.setScalar(on ? sc * 1.12 : sc); },
    };
    return g;
  }

  // ───── көбелектер ─────
  function butterflies(Sx, anchors, r) {
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.08, 0.26, 0.32, 0.3, 0.3, 0.08); sh.bezierCurveTo(0.3, -0.02, 0.26, -0.24, 0.08, -0.2); sh.lineTo(0, 0);
    const wg = new T.ShapeGeometry(sh, 6).rotateX(-Math.PI / 2);
    const N = anchors.length;
    const m = new T.InstancedMesh(wg, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.5, emissive: 0x333333 }), N * 2);
    const CB = ['#ff4f9a', '#ffd23f', '#5ab8ff', '#b46bff', '#ff8a1f', '#ffffff', '#3ee08f'];
    const B = anchors.map((a, i) => ({ ax: a[0], az: a[1], ph: r() * 10, sp: 0.6 + r() * 0.6, rad: 0.6 + r() * 1.0, c: CB[i % CB.length], px: a[0], pz: a[1] }));
    B.forEach((b, i) => { m.setColorAt(i * 2, tc.set(b.c)); m.setColorAt(i * 2 + 1, tc.set(b.c)); });
    m.frustumCulled = false;
    const Mb = new T.Matrix4(), Mw = new T.Matrix4(), Ms = new T.Matrix4().makeScale(-1, 1, 1), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s1 = new T.Vector3(1, 1, 1);
    const tick = (t) => {
      B.forEach((b, i) => {
        const tt = t * b.sp + b.ph;
        const x = b.ax + Math.sin(tt * 0.7) * b.rad + Math.sin(tt * 1.9) * 0.25, z = b.az + Math.cos(tt * 0.55) * b.rad * 0.8;
        const yaw = Math.atan2(x - b.px, z - b.pz); b.px = x; b.pz = z;
        const y = Sx.Hs(x, z) + 0.55 + Math.sin(tt * 3) * 0.15;
        e.set(0, yaw, 0); q.setFromEuler(e); Mb.compose(v.set(x, y, z), q, s1.set(1.3, 1.3, 1.3));
        const f = Math.sin(t * 16 + b.ph) * 0.9 + 0.2;
        Mw.makeRotationZ(f); m.setMatrixAt(i * 2, Mw.premultiply(Mb).clone());
        Mw.makeRotationZ(f); Mw.premultiply(Ms).premultiply(Mb); m.setMatrixAt(i * 2 + 1, Mw);
      });
      m.instanceMatrix.needsUpdate = true;
    };
    tick(0);
    return { m, tick };
  }
  const tc = new T.Color();

  // ───── негізгі API ─────
  W.mapPortalPos = (id) => { if (!S) S = buildStatic(); const p = S.portals[id]; return p ? new T.Vector3(p.x, p.y, p.z) : null; };

  W.showMap = (o = {}) => {
    css();
    const prevMode = W.mode && W.mode();
    if (!S) S = buildStatic();
    const g0 = W.begin('map');
    const D = DT(), Sx = S, rr = W.rnd(99 + Math.floor(Math.random() * 1000));
    const T0 = performance.now() / 1000;
    W.add(Sx.grp);
    // аспан, жарық
    const sc = W.scene;
    { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6ec3ff'); gr.addColorStop(0.55, '#bfe8ff'); gr.addColorStop(1, '#e9f8ff'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; sc.background = t; }
    sc.fog = new T.Fog(0xcdeeff, 95, 210);
    W.hemi.color.set(0xffffff); W.hemi.groundColor.set(0xb9a27a); W.hemi.intensity = 0.62;
    W.sun.intensity = 0; W.sun.castShadow = false;
    const sun = new T.DirectionalLight(0xfff2d8, 1.15); sun.position.set(24, 55, 34); sun.target.position.set(0, 0, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 36, bottom: -36, near: 5, far: 160 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.camera.updateProjectionMatrix();
    W.add(sun); W.add(sun.target);
    W.tick((t, dt) => { Sx.wt.offset.x = (t * 0.004) % 1; Sx.wt.offset.y = (t * 0.0025) % 1; });

    const route = (o.route && o.route.length ? o.route : D.TALES.map((t) => t.id)).filter((id) => Sx.portals[id]);
    const done = o.done || {};
    const pos = (id) => { const p = Sx.portals[id]; return new T.Vector3(p.x, p.y, p.z); };

    // ── порталдар ──
    const pins = {};
    let flying = false;
    const fly = (id) => {
      if (flying || W.gen() !== g0) return; flying = true;
      const p = pos(id); orbit.auto = 0; orbit.wantTgt.set(p.x, p.y + 1.2, p.z); orbit.wantDist = 9; orbit.wantPh = 0.82; orbit.user = 9;
      window.E && E.sfx && E.sfx.door();
      setTimeout(() => { if (W.gen() === g0 && o.onPin) o.onPin(id); }, 800);
    };
    const orbit = W.orbit;
    const portalTicks = [];
    const tickSvg = '<svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const starSvg = '<svg viewBox="0 0 16 16"><path d="M8 1.5l1.9 4.1 4.5.5-3.3 3 .9 4.4L8 11.3 4 13.5l.9-4.4-3.3-3 4.5-.5z" fill="#fff"/></svg>';
    D.TALES.forEach((tl, i) => {
      const st = { done: !!done[tl.id], next: o.next === tl.id };
      const p = pos(tl.id), g = makePortal(tl, st, i); g.position.copy(p); W.add(g);
      portalTicks.push(g.userData.tick);
      const ri = route.indexOf(tl.id) + 1;
      const badge = st.done ? tickSvg : o.showNums && ri ? String(ri) : starSvg;
      let L = null;
      if (!o.title) {
        L = W.label(g.userData.tip, `<div class="mp-tag"><b>${esc(tl.title)}</b><small>${tl.city ? 'Оқулық · ' + esc(tl.city) + ' · ' + esc(tl.topic) : esc(tl.geo[2])}</small></div><div class="mp-num">${badge}</div>`, 'mp-pin' + (tl.city ? ' mp-book' : '') + (st.next ? ' mp-next' : '') + (st.done ? ' mp-done' : ''), () => fly(tl.id));
        L.el.style.setProperty('--mpc', tl.color);
        L.el.addEventListener('mouseenter', () => g.userData.hover(true)); L.el.addEventListener('mouseleave', () => g.userData.hover(false));
      }
      W.click(g, () => fly(tl.id), (on) => { g.userData.hover(on); if (L) L.el.classList.toggle('mp-hot', on); });
      pins[tl.id] = { g, L };
    });
    if (o.focus && pins[o.focus] && pins[o.focus].L && o.focus !== o.next) pins[o.focus].L.el.classList.add('mp-hot');
    W.tick((t) => { const th = orbit.th; portalTicks.forEach((f) => f(t, th)); });

    // ── квест жолы ──
    if (route.length > 1) {
      const pts = route.map((id) => pos(id).setY(0));
      const curve = new T.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
      const dots = [];
      const n = route.length - 1;
      for (let s = 0; s < n; s++) {
        const kind = done[route[s + 1]] ? 'done' : route[s + 1] === o.next ? 'next' : 'far';
        let prev = curve.getPoint(s / n), acc = 0, last = -1e9;
        const total = (() => { let L2 = 0, pp = prev; for (let k = 1; k <= 160; k++) { const q = curve.getPoint((s + k / 160) / n); L2 += Math.hypot(q.x - pp.x, q.z - pp.z); pp = q; } return L2; })();
        for (let k = 1; k <= 160; k++) {
          const q = curve.getPoint((s + k / 160) / n); acc += Math.hypot(q.x - prev.x, q.z - prev.z); prev = q;
          if (acc < 1.85 || acc > total - 1.85 || acc - last < 0.48) continue; last = acc;
          let y = Sx.Hs(q.x, q.z); if (Sx.near(Sx.inLs, q.x, q.z) || Sx.lakeAt(q.x, q.z, 0.15)) y = Math.max(y, 0.85);
          dots.push({ x: q.x, y: y + 0.1, z: q.z, kind, d: acc, s });
        }
      }
      // жол бойындағы ағаштарды жасыру
      Sx.hidden.forEach(([vi, i]) => { const V = Sx.vegs[vi]; V.m.instanceMatrix.array.set(V.orig.subarray(i * 16, i * 16 + 16), i * 16); });
      Sx.hidden = []; const zero = new T.Matrix4().makeScale(0, 0, 0).elements;
      dots.forEach((d) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const lst = Sx.bucket.get((Math.floor(d.x) + a) * 1000 + Math.floor(d.z) + b); if (lst) lst.forEach(([vi, i]) => { const it = Sx.vegs[vi].list[i]; if (Math.hypot(it.x - d.x, it.z - d.z) < 0.55) { Sx.vegs[vi].m.instanceMatrix.array.set(zero, i * 16); Sx.hidden.push([vi, i]); } }); } });
      Sx.vegs.forEach((V) => (V.m.instanceMatrix.needsUpdate = true));
      const dg = new T.CylinderGeometry(0.14, 0.14, 0.07, 10);
      const dm = new T.InstancedMesh(dg, new T.MeshBasicMaterial(), dots.length);
      const gm = new T.InstancedMesh(new T.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), dots.length);
      const KC = { done: '#ffb81f', next: '#ffd84a', far: '#ffffff' }, GC = { done: '#ff9d00', next: '#ffcc33', far: '#9a6bff' };
      dots.forEach((d, i) => { dm.setColorAt(i, tc.set(KC[d.kind])); gm.setColorAt(i, tc.set(GC[d.kind]).multiplyScalar(d.kind === 'far' ? 0.9 : 0.9)); });
      dm.frustumCulled = gm.frustumCulled = false; W.add(dm); W.add(gm);
      const m4 = new T.Matrix4();
      const upd = (t) => {
        dots.forEach((d, i) => {
          const w = d.kind === 'far' ? 0.85 : 1 + (d.kind === 'next' ? 0.4 : 0.15) * Math.max(0, Math.sin(d.d * 0.9 - t * 5));
          m4.makeScale(w, 1, w).setPosition(d.x, d.y, d.z); dm.setMatrixAt(i, m4);
          m4.makeScale(w, 1, w).setPosition(d.x, d.y + 0.02, d.z); gm.setMatrixAt(i, m4);
        });
        dm.instanceMatrix.needsUpdate = gm.instanceMatrix.needsUpdate = true;
      };
      upd(0); W.tick(upd);
    }

    // ── көбелектер ──
    {
      const anchors = [];
      Object.values(Sx.portals).forEach((p) => { for (let k = 0; k < 3; k++) anchors.push([p.x + (rr() - 0.5) * 3, p.z + (rr() - 0.5) * 3]); });
      Sx.villages.forEach((v) => anchors.push([v.x, v.z]));
      const bf = butterflies(Sx, anchors, rr); W.add(bf.m); W.tick(bf.tick);
    }
    // ── бұлттар ──
    {
      const cm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xdde8ff, emissiveIntensity: 0.25, transparent: true, opacity: 0.94 });
      const clouds = [];
      for (let i = 0; i < 9; i++) {
        const c = new T.Group(); const n = 4 + ((rr() * 3) | 0);
        for (let k = 0; k < n; k++) { const r = 0.9 + rr() * 0.8; const s = new T.Mesh(new T.IcosahedronGeometry(r, 1), cm); s.position.set((k - n / 2) * 0.9 + rr() * 0.4, (rr() - 0.3) * 0.5, (rr() - 0.5) * 1.1); s.scale.y = 0.7; c.add(s); }
        const a = -Math.PI * (0.05 + rr() * 0.9); c.position.set(Math.cos(a) * (42 + rr() * 12), 9 + rr() * 3, Math.sin(a) * (26 + rr() * 8)); c.userData.v = 0.5 + rr() * 0.5; W.add(c); clouds.push(c);
      }
      W.tick((t, dt) => clouds.forEach((c) => { c.position.x += dt * c.userData.v; if (c.position.x > 52) c.position.x = -52; }));
    }
    // ── сиқырлы ұшқындар ──
    {
      const N = 360, P = new Float32Array(N * 3), base = [];
      for (let i = 0; i < N; i++) { const x = (rr() - 0.5) * 70, z = (rr() - 0.5) * 36; base.push([x, z, rr() * 4, rr() * 6]); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3));
      const pm = new T.PointsMaterial({ map: glowTex, color: 0xfff0a0, size: 0.35, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
      const pts = new T.Points(geo, pm); pts.frustumCulled = false; W.add(pts);
      const up = (t) => { base.forEach(([x, z, h, ph], i) => { const k = ((t * 0.12 + ph / 6) % 1); P[i * 3] = x + Math.sin(t * 0.5 + ph) * 0.4; P[i * 3 + 1] = 1.4 + h * 0.5 + k * 3; P[i * 3 + 2] = z + Math.cos(t * 0.4 + ph) * 0.4; }); geo.attributes.position.needsUpdate = true; };
      up(0); W.tick(up);
    }

    // ── белгілер ──
    if (!o.title) {
      Sx.cityLabels.forEach((c) => W.label(c.a, `<span>${c.n}</span>`, 'mp-city'));
      Sx.waterLabels.forEach((c) => W.label(c.a, `<span>${c.n}</span>`, 'mp-water'));
      let near = null;
      W.tick(() => { const v = orbit.dist < 28; if (v !== near) { near = v; Object.values(pins).forEach((p) => p.L && p.L.el.classList.toggle('mp-show', v)); } });
    }

    // ── камера ──
    const TAU = Math.PI * 2;
    Object.assign(orbit, { minD: 8, maxD: 88, minPh: 0.3, maxPh: 1.25, auto: o.title ? 0.035 : 0 });
    const thBase = Math.round(orbit.th / TAU) * TAU;
    orbit.wantTh = thBase; orbit.wantPh = o.title ? 0.95 : 0.86; orbit.wantDist = o.title ? 56 : 49; orbit.wantTgt.set(0, 0, 1.5);
    if (o.focus && Sx.portals[o.focus] && !o.title) { const p = pos(o.focus); orbit.wantTgt.set(p.x * 0.45, 0, 2.5 + (p.z - 2.5) * 0.45); orbit.wantDist = 46; }
    if (prevMode !== 'map') { orbit.th = thBase - (o.title ? 0.6 : 0.25); orbit.ph = orbit.wantPh - 0.1; orbit.dist = orbit.wantDist * 1.25; orbit.tgt.copy(orbit.wantTgt); }
    orbit.user = 0;

    // ── жануарлар мен құстар (асинхронды) ──
    (async () => {
      const ok = () => W.gen() === g0;
      const birds = [['samruk', 2.2, 0, 2, 22, 13, 8.5, 0.07], ['eagle', 1.1, -16, -8, 7, 5, 5.5, 0.22], ['eagle', 1.1, 18, 4, 8, 5, 6, -0.2], ['eagle', 1.1, 26, -4, 5, 4, 6.5, 0.25],
        ['swallow', 0.8, -2, -12, 4, 3, 4, 0.45], ['swallow', 0.8, 8, 8, 4, 3, 3.8, -0.5], ['sparrow', 0.75, -26, 6, 4, 3, 3.6, 0.5], ['swallow', 0.8, 20, 10, 3.5, 2.5, 4.2, 0.55], ['eagle', 1.1, -8, 2, 9, 6, 6.8, -0.18]];
      for (const [k, h, cx, cz, rx, rz, y, sp] of birds) {
        const A = await W.spawn(k, { h }); if (!ok()) return;
        const fb = (window.MODELS[k] || {}).flyH || 1; const ph = rr() * 6;
        W.add(A.obj); A.play('walk');
        W.tick((t) => { const a = t * sp + ph; const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz; const vx = -Math.sin(a) * rx * sp, vz = Math.cos(a) * rz * sp; A.obj.position.set(x, y - fb + Math.sin(t * 0.8 + ph) * 0.3, z); A.obj.rotation.set(0, Math.atan2(vx, vz), -Math.sign(sp) * 0.25); });
      }
      const herd = async (key, h, cx, cz, n, walk) => {
        for (let i = 0; i < n; i++) {
          const A = await W.spawn(key, { h }); if (!ok()) return;
          const a0 = rr() * 6.28, r0 = 0.4 + rr() * 0.6, x0 = cx + Math.cos(a0) * r0, z0 = cz + Math.sin(a0) * r0;
          W.add(A.obj); A.obj.rotation.y = rr() * 6.28; A.obj.position.set(x0, Sx.Hs(x0, z0), z0);
          if (walk && i === 0) { A.play('walk'); const sp = 0.12 + rr() * 0.08, ph = rr() * 6; W.tick((t) => { const a = t * sp + ph, x = cx + Math.cos(a) * 1.1, z = cz + Math.sin(a) * 1.1; A.obj.position.set(x, Sx.Hs(x, z), z); A.obj.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); }); }
        }
      };
      const camps = Sx.camps, vil = Sx.villages;
      const spots = (arr, n, off) => arr.slice(0, n).map((c) => [c.x + off, c.z + off * 0.6]);
      for (const [x, z] of spots(camps, 5, 1.1)) { await herd('horse', 0.42, x, z, 2, true); if (!ok()) return; }
      for (const [x, z] of spots(camps.slice(5), 5, -1.0)) { await herd('sheep', 0.24, x, z, 4, false); if (!ok()) return; }
      const desertCamps = camps.filter((c) => LAT(c.z) < 46.5).slice(0, 3);
      for (const c of desertCamps) { await herd('camel', 0.5, c.x - 1.1, c.z + 0.9, 2, true); if (!ok()) return; }
      for (const [x, z] of spots(vil, 4, 1.2)) { await herd('cow', 0.36, x, z, 2, false); if (!ok()) return; }
      // қайықтар
      for (const [lon, lat] of [[50.4, 44.6], [75.6, 46.45], [60.9, 46.5]]) {
        const A = await W.spawn('boat', { h: 0.2 }); if (!ok()) return;
        const x = PX(lon), z = PZ(lat), y0 = lon < 52 ? 0 : (S.G.lakes.find((L) => inPoly(x, z, L.p)) || { lv: 0 }).lv; const ph = rr() * 6;
        W.add(A.obj); W.tick((t) => { A.obj.position.set(x + Math.sin(t * 0.15 + ph) * 0.8, y0 - 0.05 + Math.sin(t * 1.5 + ph) * 0.03, z); A.obj.rotation.set(Math.sin(t * 1.2) * 0.05, Math.cos(t * 0.15 + ph) > 0 ? Math.PI / 2 : -Math.PI / 2, 0); });
      }
    })();
  };
})();
