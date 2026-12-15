// Әлемнің ішіндегі тапсырмалар: жинау, тасу, сұрыптау, барабан-буын, әріп жәшіктері, пішін іздеу, заңдылық, бағдарлама.
(function () {
  const T = THREE, D = window.DATA;
  const Q = (window.Q = {});
  const TYPES = {};
  Q.isWorld = (t) => !!TYPES[t.type];

  // ───── көмекшілер ─────
  const texCache = {};
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.userData = { c, x }; return t; }
  function sprite(tex, s = 1.2) { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.08 })); m.scale.set(s, s, 1); return m; }
  const FF = '"Nunito","Arial",sans-serif';
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  function numTex(n, bg = '#ffd23f') { return canvasTex(256, 256, (x) => { x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fillStyle = bg; x.fill(); x.lineWidth = 14; x.strokeStyle = '#1d2350'; x.stroke(); x.fillStyle = '#1d2350'; x.font = `900 ${String(n).length > 2 ? 90 : 120}px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 128, 138); }); }
  function letterTex(L, bg = '#fff6dc') { return canvasTex(256, 256, (x) => { x.fillStyle = bg; rr(x, 14, 14, 228, 228, 36); x.fill(); x.lineWidth = 12; x.strokeStyle = '#c2410c'; x.stroke(); x.fillStyle = '#1d2350'; x.font = `900 170px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L, 128, 140); }); }
  // Сөз ораумен мәтін жазылған тақтайша текстурасы
  function textTex(text, w = 512, h = 256, o = {}) {
    return canvasTex(w, h, (x) => {
      x.fillStyle = o.bg || '#f3dfb6'; rr(x, 6, 6, w - 12, h - 12, 28); x.fill(); x.lineWidth = 10; x.strokeStyle = o.border || '#8a5a2b'; x.stroke();
      x.fillStyle = o.color || '#2b1a0e'; let fs = o.size || 54; x.textAlign = 'center'; x.textBaseline = 'middle';
      const lines = []; for (;;) { x.font = `800 ${fs}px ${FF}`; lines.length = 0; let cur = ''; text.split(' ').forEach((wd) => { const tr = cur ? cur + ' ' + wd : wd; if (x.measureText(tr).width > w - 50 && cur) { lines.push(cur); cur = wd; } else cur = tr; }); lines.push(cur); if (lines.length * fs * 1.2 < h - 30 || fs < 20) break; fs -= 4; }
      lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.2));
    });
  }
  // Эмоция беті (canvas 2D — file:// режимінде де қауіпсіз)
  const FACEC = { joy: '#ffd23f', sad: '#7cc4f5', angry: '#ff7a59', fear: '#c9b6ff', wow: '#ffb347', love: '#ff8fb1', party: '#7ee081', meh: '#b8c4d6', calm: '#9be3c7', tired: '#d6c4a8' };
  function faceTex(k) {
    return texCache['f' + k] || (texCache['f' + k] = canvasTex(256, 256, (x) => {
      x.beginPath(); x.arc(128, 128, 118, 0, 7); x.fillStyle = FACEC[k] || '#ffd23f'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#3a1f0f'; x.stroke();
      x.fillStyle = '#3a1f0f'; x.strokeStyle = '#3a1f0f'; x.lineWidth = 12; x.lineCap = 'round';
      const eye = (cx, r = 11) => { x.beginPath(); x.arc(cx, 105, r, 0, 7); x.fill(); };
      if (k === 'love') { [88, 168].forEach((cx) => { x.fillStyle = '#e0245e'; x.beginPath(); x.moveTo(cx, 122); x.bezierCurveTo(cx - 30, 98, cx - 14, 78, cx, 94); x.bezierCurveTo(cx + 14, 78, cx + 30, 98, cx, 122); x.fill(); }); x.fillStyle = '#3a1f0f'; }
      else if (k === 'party') { [88, 168].forEach((cx) => { x.beginPath(); x.moveTo(cx - 16, 110); x.lineTo(cx, 94); x.lineTo(cx + 16, 110); x.stroke(); }); }
      else if (k === 'tired' || k === 'calm') { [88, 168].forEach((cx) => { x.beginPath(); x.arc(cx, 100, 15, 0.2, Math.PI - 0.2); x.stroke(); }); }
      else { eye(88, k === 'wow' || k === 'fear' ? 15 : 11); eye(168, k === 'wow' || k === 'fear' ? 15 : 11); }
      if (k === 'angry') { x.beginPath(); x.moveTo(62, 70); x.lineTo(110, 88); x.moveTo(194, 70); x.lineTo(146, 88); x.stroke(); }
      if (k === 'sad') { x.fillStyle = '#2f7bd6'; x.beginPath(); x.moveTo(84, 124); x.quadraticCurveTo(72, 150, 84, 156); x.quadraticCurveTo(96, 150, 84, 124); x.fill(); x.fillStyle = '#3a1f0f'; }
      x.beginPath();
      if (k === 'joy' || k === 'love' || k === 'calm') x.arc(128, 150, 44, 0.25, Math.PI - 0.25);
      else if (k === 'party') { x.moveTo(78, 152); x.lineTo(178, 152); x.arc(128, 152, 50, 0, Math.PI); x.fill(); }
      else if (k === 'sad' || k === 'angry') x.arc(128, 200, 44, Math.PI + 0.5, -0.5);
      else if (k === 'wow' || k === 'fear') x.ellipse(128, 175, 22, k === 'fear' ? 30 : 26, 0, 0, 7);
      else { x.moveTo(92, 172); x.lineTo(164, 172); }
      x.stroke();
    }));
  }
  const shadow = () => { const m = new T.Mesh(new T.CircleGeometry(0.45, 20), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; return m; };
  const NAME = (id) => (window.ITEM_NAME || {})[id] || id;

  // Бір жиынның ортақ күйі
  let S = null;
  function begin(task, ctx) {
    end();
    const st = W.stations[ctx.st], tg = W.route.getTangent(st.t).negate(); tg.y = 0; tg.normalize(); // алаң — бекеттің артында (өтілген жолда), кедергі жаққа емес
    const rt = new T.Vector3(-tg.z, 0, tg.x), C = st.p.clone();
    const g = new T.Group(); W.add(g);
    S = { task, ctx, g, rm: [], labels: [], busy: false, carrying: null, alive: true,
      at(a, b, y = 0) { const p = C.clone().addScaledVector(tg, a).addScaledVector(rt, b); p.y = W.H(p.x, p.z) + y; return p; },
      yawTo: Math.atan2(tg.x, tg.z) };
    W.follow.yaw = Math.atan2(-tg.x, -tg.z); W.follow.dist = 14;
    return S;
  }
  function end() {
    if (!S) return; S.alive = false;
    S.rm.forEach((f) => f()); S.labels.forEach((L) => W.unlabel(L)); W.remove(S.g);
    W.onAction = null; W.follow.dist = 11; hud(null); S = null;
  }
  Q.stop = end;
  const live = (s) => s && s.alive && S === s;
  const click = (obj, fn, info) => { obj.userData.q = info || {}; const off = W.click(obj, fn); S.rm.push(off); return off; };
  Q._S = () => S;
  // Сөзді соңына дейін тыңдайды (дыбыс бұғатталса — күтпейді)
  const sayWait = (k, max = 9000) => { let iv; const bl = new Promise((r) => { iv = setInterval(() => E.guide.blocked && r(), 250); }); return Promise.race([E.guide.say(k), E.sleep(max), bl]).then(() => clearInterval(iv)); };
  const lbl = (obj, html, cls = '') => { const L = W.label(obj, html, 'q ' + cls); S.labels.push(L); return L; };
  const anchor = (p, y) => { const o = new T.Object3D(); o.position.set(p.x, p.y + y, p.z); S.g.add(o); return o; };
  const placeObj = (obj, p) => { obj.position.copy(p); S.g.add(obj); return obj; };
  const faceTo = (obj, p) => obj.lookAt(p.x, obj.position.y, p.z);

  const thing = (id, sc) => window.makeItem(id, sc);
  const grp2 = (...c) => { const g = new T.Group(); c.forEach((x) => g.add(x)); return g; };
  function scatter(n, a0, a1, b0, b1, avoid = []) {
    const out = []; let guard = 0;
    while (out.length < n && guard++ < 2000) {
      const a = a0 + Math.random() * (a1 - a0), b = b0 + Math.random() * (b1 - b0);
      const md = guard > 1200 ? 0.9 : 1.5;
      if (out.every((q) => Math.hypot(q[0] - a, q[1] - b) > md) && avoid.every((q) => Math.hypot(q[0] - a, q[1] - b) > (q[2] || 2))) out.push([a, b]);
    }
    return out;
  }
  async function walkTo(p, stop = 1.2) { const s = S; s.busy = true; const ok = await W.goTo(p, stop); if (live(s)) s.busy = false; return ok && live(s); }
  function heroAct() { const h = W.hero; if (h) { h.play('act'); setTimeout(() => h.kind === 'act' && h.play('idle'), 900); } }
  const good = (p) => { E.sfx.ok(); W.sparkle(p, 0xffd23f, 18); };
  const bad = (obj, line) => { E.sfx.bad(); obj && W.shake(obj); S.ctx.err(); if (line) E.guide.say(line); };

  // ───── HUD (экранның төменгі жағы) ─────
  let hudFolded = false;
  function hud(conf) {
    let el = document.getElementById('qhud');
    if (!conf) { if (el) el.classList.remove('on'); return; }
    if (!el) { el = document.createElement('div'); el.id = 'qhud'; document.body.append(el); }
    const sk = D.SKILLS[S.task.sk] || ['', '', '#888'];
    el.innerHTML = `<div class="qh-top"><span class="sktag" style="background:${sk[2]}">${ic(sk[0])} ${sk[1]}</span><b class="qh-t"></b>
      <button class="qh-say" title="Тыңдау">${ic('sound')}</button><button class="qh-hint" title="Кеңес">${ic('hint')}</button><button class="qh-fold" title="Жию / ашу">${ic('up')}</button></div>
      <div class="qh-c"></div><div class="qh-b"></div>`;
    el.querySelector('.qh-t').textContent = conf.title;
    el.querySelector('.qh-say').onclick = () => E.guide.say(S.task.say);
    el.querySelector('.qh-hint').onclick = () => S.ctx.hint();
    el.querySelector('.qh-fold').onclick = () => { hudFolded = !hudFolded; el.classList.toggle('fold', hudFolded); };
    el.classList.toggle('fold', hudFolded);
    el.classList.add('on');
    const api = {
      el, c: el.querySelector('.qh-c'),
      set(html) { api.c.innerHTML = html; },
      btn(label, cls, fn) { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.innerHTML = label; b.onclick = fn; el.querySelector('.qh-b').append(b); return b; },
    };
    return api;
  }

  // ───── 3D тақта ─────
  function board(p, yaw, w = 4.2, h = 2.4) {
    const tex = canvasTex(768, Math.round((768 * h) / w), () => {});
    const g = new T.Group();
    const wood = W.M(0x8a5a2b), frame = W.M(0x5e3a1a);
    [-1, 1].forEach((s) => g.add(W.mesh(new T.CylinderGeometry(0.09, 0.11, h + 1.2, 8), wood, (s * w) / 2 * 0.9, (h + 1.2) / 2, -0.05)));
    g.add(W.mesh(new T.BoxGeometry(w + 0.3, h + 0.3, 0.12), frame, 0, 1.2 + h / 2, -0.1));
    const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex })); face.position.set(0, 1.2 + h / 2, -0.03); g.add(face);
    g.position.copy(p); g.rotation.y = yaw; S.g.add(g);
    const { c, x } = tex.userData;
    return { obj: g, draw(fn) { x.clearRect(0, 0, c.width, c.height); x.fillStyle = '#fff8e6'; x.fillRect(0, 0, c.width, c.height); fn(x, c.width, c.height); tex.needsUpdate = true; } };
  }
  // Тақтаның жанындағы айналып тұратын 3D сурет (сөздің мағынасы)
  function pictureStand(p, size = 1.5) {
    const g = grp2(W.mesh(new T.CylinderGeometry(0.75 * size / 1.5, 0.85 * size / 1.5, 0.6, 24), W.M(0xe9d8b4), 0, 0.3, 0)); placeObj(g, p);
    let cur = null, ver = 0; const sp = new T.Group(); sp.position.y = 0.6; g.add(sp);
    S.rm.push(W.tick((t, dt) => (sp.rotation.y += dt * 0.8)));
    return { async set(id) { const v = ++ver; const o = await thing(id, size); if (v !== ver) return; if (cur) sp.remove(cur); cur = o; sp.add(o); W.pop(g, 0.15); } };
  }
  const font = (x, px, bold = true) => (x.font = `${bold ? 'bold ' : ''}${px}px "Nunito","Arial",sans-serif`);

  // ───── аспап дыбыстары ─────
  function drumSound() {
    const a = E.ac(); if (!a || E.muted) return; const t = a.currentTime;
    const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.3);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.5);
    const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * 0.15, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const ng = a.createGain(), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; ng.gain.value = 0.35;
    n.buffer = b; n.connect(f); f.connect(ng); ng.connect(a.destination); n.start(t);
  }
  let pluckN = 0;
  function dombraSound() {
    const a = E.ac(); if (!a || E.muted) return; const t = a.currentTime;
    const f0 = [196, 262, 220, 294][pluckN++ % 4];
    [f0, f0 * 1.5].forEach((f, k) => {
      const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k ? 0.08 : 0.16, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(lp); lp.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1);
    });
  }
  function dombra() {
    const g = new T.Group(), wood = W.M(0xa0612a), dark = W.M(0x5a3214);
    const body = W.mesh(new T.SphereGeometry(0.45, 24, 18), wood, 0, 0.55, 0); body.scale.set(0.8, 1.15, 0.45); g.add(body);
    g.add(W.mesh(new T.CircleGeometry(0.33, 24), W.M(0xe2b47a), 0, 0.55, 0.205));
    g.add(W.mesh(new T.BoxGeometry(0.12, 1.5, 0.08), dark, 0, 1.6, 0.03));
    g.add(W.mesh(new T.BoxGeometry(0.16, 0.3, 0.1), dark, 0, 2.45, 0.03));
    [-0.025, 0.025].forEach((x) => g.add(W.mesh(new T.CylinderGeometry(0.006, 0.006, 1.95, 4), W.M(0xf5f5f5), x, 1.35, 0.25)));
    const stand = W.mesh(new T.BoxGeometry(0.9, 0.1, 0.5), dark, 0, 0.05, 0); g.add(stand);
    g.rotation.x = -0.12; g.scale.setScalar(1.25); return grp2(g);
  }

  // ───── 1. collect: санап жинау ─────
  TYPES.collect = async (t, s) => {
    const H = hud({ title: `${t.binLabel}: ${t.n} ${NAME(t.item)}` });
    const bp = s.at(7, 0);
    const bin = await container(t.bin || 'basket');
    if (!live(s)) return; placeObj(bin, bp); faceTo(bin, s.at(0, 0));
    const binL = lbl(anchor(bp, 2.2), `<b>${t.binLabel}</b>: <span>0</span>`, 'big');
    const list = [];
    const others = t.others || [];
    const nOther = others.length * 2, nTarget = t.total - nOther;
    for (let i = 0; i < nTarget; i++) list.push(t.item);
    others.forEach((o) => list.push(o, o));
    let pts = scatter(list.length, -1, 12, -6, 6, [[7, 0, 3], [0, 0, 1.6]]);
    const trees = [];
    if (t.src === 'tree') {
      // Ағаштар бір қатарда, жемістер — бұтақтың сыртында, балаға көрінетін жағында
      const tp = [[8.5, -6], [10.5, 0], [8.5, 6]], eye = s.at(-6, 0);
      const info = tp.map(([a, b]) => {
        const tr = W.P.tree(() => 0.5, 0x2fae3c); const p = s.at(a, b); placeObj(tr, p); trees.push(p);
        tr.updateMatrixWorld(true); const bx = new T.Box3().setFromObject(tr), sz = bx.getSize(new T.Vector3());
        return { p, r: Math.max(sz.x, sz.z) / 2 * 0.8 + 0.35, y0: bx.min.y + sz.y * 0.55 - p.y, y1: bx.max.y - 0.7 - p.y, face: Math.atan2(eye.x - p.x, eye.z - p.z) };
      });
      const per = info.map(() => 0); list.forEach((_, i) => per[i % info.length]++);
      const idx = info.map(() => 0);
      pts = list.map((_, i) => {
        const k = i % info.length, f = info[k], j = idx[k]++, m = per[k];
        const ang = f.face + ((j + 0.5) / m - 0.5) * 2.2, h = f.y0 + ((j * 0.37) % 1) * (f.y1 - f.y0);
        return { tree: k, off: [Math.sin(ang) * f.r, h, Math.cos(ang) * f.r] };
      });
    }
    const inBin = []; let pending = 0;
    const update = () => { binL.el.querySelector('span').textContent = inBin.length; };
    const sl = E.shuffle(list); list.splice(0, list.length, ...sl);
    const items = await Promise.all(list.map((e) => thing(e)));
    if (!live(s)) return;
    items.forEach((obj, i) => {
      const e = list[i];
      let home, walkP = null;
      if (t.src === 'tree') { const tr = trees[pts[i].tree]; home = tr.clone().add(new T.Vector3(...pts[i].off)); walkP = tr.clone(); obj.scale.multiplyScalar(1.3); }
      else home = s.at(pts[i][0], pts[i][1]);
      placeObj(obj, home); obj.rotation.y = Math.random() * 6;
      const it = { e, obj, home, done: false };
      click(obj, async () => {
        if (s.busy || it.done) return;
        if (!(await walkTo(walkP || obj.position, walkP ? 1.6 : 1.3))) return;
        if (e !== t.item) return bad(obj, 'not_this');
        if (it.done) return; pending++;
        if (walkP) { const hp = W.heroPos(); await W.flyTo(obj, new T.Vector3(hp.x, W.H(hp.x, hp.z) + 0.2, hp.z), 0.45, 0.2); }
        it.done = true; heroAct(); E.sfx.drop();
        const k = inBin.length, to = bp.clone(); to.y += 0.35 + Math.floor(k / 5) * 0.25; to.x += ((k % 5) - 2) * 0.28 * (t.bin === 'pen' ? 3 : 1); to.z += ((k % 3) - 1) * 0.2 * (t.bin === 'pen' ? 4 : 1);
        inBin.push(it); update();
        await W.flyTo(obj, to, 0.55, 2); pending--;
        if (t.bin !== 'pen') obj.scale.multiplyScalar(0.7);
      }, { e });
    });
    H.btn(ic('undo') + ' Қайтару', 'ghost sm', async () => { const it = inBin.pop(); if (!it) return; it.done = false; update(); if (t.bin !== 'pen') it.obj.scale.multiplyScalar(1 / 0.7); await W.flyTo(it.obj, it.home, 0.5, 2); });
    H.btn(ic('check') + ' Дайын', 'gold', async () => {
      for (let i = 0; i < 30 && pending > 0; i++) await E.sleep(100);
      if (!live(s)) return;
      if (inBin.length === t.n) { good(bp); s.ctx.done(); }
      else { bad(bin); E.toast(`${t.binLabel}: ${inBin.length}. Керегі — ${t.n}.`); }
    });
  };

  // ───── тасу механикасы (sort / give / carrysum / pattern) ─────
  function carrier(s) {
    return {
      async take(it) {
        if (s.busy) return false;
        if (s.carrying === it) return false;
        if (s.carrying) await this.putBack();
        if (!(await walkTo(it.obj.position, 1.3))) return false;
        E.sfx.pick(); s.carrying = it; W.carry(it.obj); return true;
      },
      async putBack() { const it = s.carrying; if (!it) return; s.carrying = null; it.obj.userData.carried = false; await W.flyTo(it.obj, it.home, 0.45, 1.5); },
      async bring(pos, stop = 1.8) { if (!s.carrying || s.busy) return null; if (!(await walkTo(pos, stop))) return null; const it = s.carrying; s.carrying = null; it.obj.userData.carried = false; return it; },
    };
  }
  const COLOR_BIN = { red: 0xff2020, green: 0x20c040, yellow: 0xffd000, blue: 0x2070ff, purple: 0xa030ff, orange: 0xff8a00 };
  // Ыдыстар мен алаңдар: себет, шелек, қора, ұя, арба, қоқыс жәшігі, тоған, аспан тұғыры, шалғын
  async function container(kind) {
    const m = (g, c, o) => W.mesh(g, W.M(c, o));
    if (kind === 'nest') { const n = W.P.nest(); n.scale.setScalar(1.6); return n; }
    if (kind === 'pond') return W.P.pond(1.6);
    if (kind === 'pen') { const g = new T.Group(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; g.add(W.mesh(new T.BoxGeometry(0.14, 1, 0.14), 0x8a5a2b, Math.cos(a) * 2.4, 0.5, Math.sin(a) * 2.4)); [0.45, 0.8].forEach((y) => { const r = W.mesh(new T.BoxGeometry(0.06, 0.1, 0.98), 0xa8743c, Math.cos(a + 0.2) * 2.36, y, Math.sin(a + 0.2) * 2.36); r.rotation.y = -a - 0.2; g.add(r); }); } return g; }
    if (kind === 'bucket') { const g = grp2(m(new T.CylinderGeometry(0.55, 0.42, 0.8, 28, 1, true), 0x9aa6b8, { metalness: 0.6, roughness: 0.3, side: T.DoubleSide }), m(new T.CircleGeometry(0.42, 24), 0x6b7588)); g.children[0].position.y = 0.4; g.children[1].rotation.x = -Math.PI / 2; g.children[1].position.y = 0.02; const hd = W.mesh(new T.TorusGeometry(0.55, 0.025, 6, 24, Math.PI), 0x4a5262, 0, 0.8, 0); g.add(hd); return g; }
    if (kind === 'trashbin') { const g = grp2(m(new T.CylinderGeometry(0.5, 0.42, 1.1, 24), 0x2f9e44, { roughness: 0.5 }), m(new T.CylinderGeometry(0.56, 0.56, 0.12, 24), 0x237a33)); g.children[0].position.y = 0.55; g.children[1].position.y = 1.16; const ar = W.mesh(new T.TorusGeometry(0.2, 0.035, 6, 3), 0xffffff, 0, 0.6, 0.48); g.add(ar); return g; }
    if (kind === 'cart') { const g = new T.Group(); g.add(W.mesh(new T.BoxGeometry(2, 0.7, 1.2), 0xa8743c, 0, 0.85, 0)); [-0.7, 0.7].forEach((x) => [-0.65, 0.65].forEach((z) => { const w = W.mesh(new T.TorusGeometry(0.38, 0.07, 8, 20), 0x5a3214, x, 0.4, z); g.add(w); const h = W.mesh(new T.CylinderGeometry(0.08, 0.08, 0.1, 10), 0x5a3214, x, 0.4, z); h.rotation.x = Math.PI / 2; g.add(h); })); g.add(W.mesh(new T.BoxGeometry(1.4, 0.08, 0.08), 0x5a3214, 1.6, 0.7, 0)); return g; }
    if (kind === 'sky') { const g = grp2(W.mesh(new T.CylinderGeometry(0.08, 0.1, 2.4, 8), 0x8a5a2b, 0, 1.2, 0), W.mesh(new T.CylinderGeometry(0.9, 0.9, 0.12, 20), 0x7ec8ff, 0, 2.4, 0)); for (let i = 0; i < 3; i++) { const c = W.P.cloud(0.35); c.position.set((i - 1) * 0.6, 2.9, 0); g.add(c); } return g; }
    if (kind === 'grass') { const d = W.mesh(new T.CylinderGeometry(1.4, 1.5, 0.12, 28), 0x46c24a, 0, 0.06, 0); const g = grp2(d); for (let i = 0; i < 4; i++) { const f = W.P.flowers(Math.random); f.scale.setScalar(0.5); f.position.set(Math.cos(i * 1.6) * 0.9, 0.1, Math.sin(i * 1.6) * 0.9); g.add(f); } return g; }
    if (['chest', 'boat', 'bridge', 'basket', 'crate'].includes(kind)) return (await W.spawn(kind, { h: { boat: 1.4, bridge: 1.2, basket: 0.9 }[kind] || 1.1 })).obj;
    return (await W.spawn('basket', { h: 1, tint: COLOR_BIN[kind] })).obj;
  }

  TYPES.sort = async (t, s) => {
    hud({ title: 'Әр затты өз орнына апар' });
    const cr = carrier(s), nb = t.bins.length;
    const bins = await Promise.all(t.bins.map(async ([name, kind], i) => {
      const b = (i - (nb - 1) / 2) * 4.4, p = s.at(8, b);
      return { name, kind, p, obj: await container(kind), n: 0 };
    }));
    if (!live(s)) return;
    bins.forEach((bn, i) => {
      placeObj(bn.obj, bn.p); faceTo(bn.obj, s.at(0, 0));
      bn.L = lbl(anchor(bn.p, bn.kind === 'sky' ? 3.8 : 2.3), `<b>${bn.name}</b>`, 'big');
      click(bn.obj, async () => {
        const it = await cr.bring(bn.p, 2); if (!it) return;
        if (it.bin !== i) { await W.flyTo(it.obj, it.home, 0.5, 2); return bad(null, 'wrong_bin'); }
        E.sfx.drop(); heroAct(); it.done = true;
        const to = bn.p.clone(); to.x += ((bn.n % 3) - 1) * 0.35; to.z += (Math.floor(bn.n / 3) - 0.5) * 0.35; to.y += 0.5; bn.n++;
        await W.flyTo(it.obj, to, 0.5, 1.5); it.obj.scale.multiplyScalar(0.7);
        if (items.every((x) => x.done)) { good(s.at(8, 0)); setTimeout(() => live(s) && s.ctx.done(), 500); }
      }, { bin: i });
    });
    const pts = scatter(t.items.length, -1, 4.5, -6, 6, [[0, 0, 1.6]]);
    const objs = await Promise.all(t.items.map(([e]) => thing(e)));
    if (!live(s)) return;
    const items = t.items.map(([e, bi], i) => { const home = s.at(pts[i][0], pts[i][1]); const it = { e, bin: bi, obj: placeObj(objs[i], home), home, done: false }; click(it.obj, () => !it.done && cr.take(it), { e, item: bi }); return it; });
  };

  TYPES.give = async (t, s) => {
    hud({ title: 'Затты көтеріп, керек кейіпкерге апар' });
    const cr = carrier(s), n = t.rows.length;
    const chars = await Promise.all(t.rows.map(async ([e, txt, need], i) => {
      const p = s.at(8.5, (i - (n - 1) / 2) * 3.4); const obj = await thing(e, null);
      return { e, txt, need, p, obj, ok: false };
    }));
    if (!live(s)) return;
    chars.forEach((c) => {
      placeObj(c.obj, c.p); faceTo(c.obj, s.at(0, 0));
      c.L = lbl(anchor(c.p, 2.6), E.esc(c.txt), 'bubble');
      click(c.obj, async () => {
        if (c.ok) return;
        const it = await cr.bring(c.p, 1.9); if (!it) return;
        if (it.e !== c.need) { await W.flyTo(it.obj, it.home, 0.5, 2); return bad(c.obj); }
        c.ok = true; E.sfx.ok(); W.sparkle(c.p, 0xff6ad5, 22);
        const a = c.obj.userData.actor; if (a) { a.play('act'); setTimeout(() => a.play('idle'), 1500); } else W.pop(c.obj, 0.4);
        const to = c.p.clone().addScaledVector(s.at(0, 0).sub(c.p).normalize(), 0.8); to.y += 0.2;
        await W.flyTo(it.obj, to, 0.5, 1.5); it.obj.scale.multiplyScalar(0.6); it.done = true;
        c.L.el.classList.add('ok'); c.L.el.innerHTML = `${ic('check')} ${E.esc(c.txt)}`;
        if (chars.every((x) => x.ok)) setTimeout(() => live(s) && s.ctx.done(), 700);
      }, { need: c.need });
    });
    const pts = scatter(t.opts.length, -1, 4, -5.5, 5.5, [[0, 0, 1.6]]);
    const objs = await Promise.all(t.opts.map((e) => thing(e)));
    if (!live(s)) return;
    t.opts.forEach((e, i) => { const home = s.at(pts[i][0], pts[i][1]); const it = { e, obj: placeObj(objs[i], home), home, done: false }; click(it.obj, () => !it.done && cr.take(it), { e }); });
  };

  TYPES.carrysum = async (t, s) => {
    const H = hud({ title: `Қосынды: ${t.target}${t.unit ? ' ' + t.unit : ''}` });
    const cr = carrier(s), dp = s.at(7.5, 0);
    const dest = await container(t.dest);
    if (!live(s)) return;
    placeObj(dest, dp); faceTo(dest, s.at(0, 0));
    const L = lbl(anchor(dp, 2.6), '', 'big');
    let sum = 0; const stack = [];
    const upd = () => { L.el.innerHTML = `<b>${t.destLabel}</b>: ${stack.map((x) => x.n).join(' + ') || '0'} = <b class="${sum > t.target ? 'red' : ''}">${sum}</b> / ${t.target}`; H.set(`Жиналды: <b>${sum}</b> · Керегі: <b>${t.target}</b>`); };
    upd();
    click(dest, async () => {
      const it = await cr.bring(dp, 2); if (!it) return;
      E.sfx.drop(); heroAct(); it.done = true; stack.push(it); sum += it.n; upd();
      const to = dp.clone(); to.y += 1 + stack.length * 0.1; to.x += (stack.length - 3) * 0.3;
      await W.flyTo(it.obj, to, 0.5, 1.5); it.obj.scale.multiplyScalar(0.6);
      if (sum === t.target) { good(dp); setTimeout(() => live(s) && s.ctx.done(), 600); }
      else if (sum > t.target) { E.sfx.bad(); E.guide.say('too_many'); }
    }, { dest: 1 });
    const pts = scatter(t.stones.length, -1, 4.5, -6, 6, [[0, 0, 1.6]]);
    t.stones.forEach((n, i) => {
      const g = new T.Group(); const sp = sprite(numTex(n), 0.75); sp.position.y = 1.45; g.add(sp); thing(t.item, 1.4).then((o) => g.add(o));
      const home = s.at(pts[i][0], pts[i][1]); const it = { n, obj: placeObj(g, home), home, done: false };
      click(g, () => !it.done && cr.take(it), { n });
    });
    H.btn(ic('undo') + ' Қайтару', 'ghost sm', async () => { const it = stack.pop(); if (!it) return; sum -= it.n; it.done = false; upd(); it.obj.scale.multiplyScalar(1 / 0.6); await W.flyTo(it.obj, it.home, 0.5, 2); });
  };

  TYPES.pattern = async (t, s) => {
    hud({ title: 'Заңдылықты тауып, бос тұғырларға қой' });
    const cr = carrier(s), n = t.seq.length, sp = Math.min(1.3, 12 / n);
    const known = t.seq.map((v, i) => [v, i]).filter(([v]) => v);
    let per = 1; while (per < n && !known.every(([v, i]) => t.seq[i % per] === v)) per++;
    const want = (i) => t.seq[i % per];
    const peds = t.seq.map((v, i) => {
      const p = s.at(7, (i - (n - 1) / 2) * sp);
      const pd = W.mesh(new T.CylinderGeometry(0.42, 0.5, 0.5, 18), W.M(v ? 0xc9b48a : 0xffe07a, v ? {} : { emissive: 0xffb000, emissiveIntensity: 0.4 }), 0, 0.25, 0);
      const g = grp2(pd); placeObj(g, p);
      const P = { p, g, v, i };
      if (v) thing(v, 1.1).then((o) => { o.position.y = 0.5; g.add(o); });
      else {
        const q = sprite(numTex('?', '#ffe07a'), 0.55); q.position.y = 0.95; g.add(q); P.q = q;
        click(g, async () => {
          if (P.v) return;
          const it = await cr.bring(p, 1.6); if (!it) return;
          if (it.e !== want(i)) { await W.flyTo(it.obj, it.home, 0.5, 2); W.remove(it.obj); return bad(g); }
          g.remove(q); P.v = it.e; E.sfx.drop(); W.remove(it.obj);
          thing(it.e, 1.1).then((o) => { o.position.y = 0.5; g.add(o); }); W.pop(g, 0.3);
          if (peds.every((x) => x.v)) { good(p); setTimeout(() => live(s) && s.ctx.done(), 600); }
        }, { ped: i, want: want(i) });
      }
      return P;
    });
    t.opts.forEach((e, k) => {
      const home = s.at(2.5, (k - (t.opts.length - 1) / 2) * 2.6);
      const crate = W.mesh(new T.BoxGeometry(0.9, 0.5, 0.9), 0x9a6634, 0, 0.25, 0);
      const pile = grp2(crate); thing(e, 1.1).then((o) => { o.position.y = 0.5; pile.add(o); }); placeObj(pile, home);
      lbl(anchor(home, 1.9), NAME(e), 'small');
      click(pile, async () => {
        if (s.busy) return;
        const it = { e, obj: placeObj(await thing(e, 1), home.clone().setY(home.y + 1)), home: home.clone().setY(home.y + 1) };
        const okk = await cr.take(it); if (!okk) W.remove(it.obj);
        else { const old = it.home; it.home = old; it.obj.userData.temp = true; }
      }, { pile: e });
    });
    // қате затты қайтарғанда уақытша нысанды жою
    const orig = cr.putBack.bind(cr); cr.putBack = async () => { const it = s.carrying; await orig(); if (it && it.obj.userData.temp) W.remove(it.obj); };
  };

  // ───── 2. drum: буын саны = соққы саны ─────
  TYPES.drum = async (t, s) => {
    const H = hud({ title: t.inst === 'dombra' ? 'Әр буынға домбыраны бір рет қақ' : 'Әр буынға барабанды бір рет соқ' });
    const ip = s.at(3, 0);
    let inst;
    if (t.inst === 'dombra') inst = dombra(); else inst = (await W.spawn('drum', { h: 1.1 })).obj;
    if (!live(s)) return;
    placeObj(inst, ip); faceTo(inst, s.at(0, 0));
    const B = board(s.at(6.5, 0), s.yawTo + Math.PI);
    const pic = pictureStand(s.at(6, -3.6));
    const hitL = lbl(anchor(ip, 2.2), t.inst === 'dombra' ? 'Мені қақ!' : 'Мені соқ!', 'small pulse');
    let wi = 0, hits = 0, timer = 0, locked = false;
    const words = t.words;
    const draw = (state) => B.draw((x, w, h) => {
      const [wd] = words[wi];
      x.fillStyle = '#1d2350'; font(x, 96); x.textAlign = 'left'; x.textBaseline = 'middle';
      if (state === 'ok') {
        const parts = wd.split('-'), cols = ['#e5484d', '#1f7bff', '#16a34a', '#a020f0']; let xx = 60;
        parts.forEach((p, k) => { x.fillStyle = cols[k % 4]; x.fillText(p, xx, h / 2 - 40); xx += x.measureText(p).width; if (k < parts.length - 1) { x.fillStyle = '#1d2350'; x.fillText('-', xx, h / 2 - 40); xx += x.measureText('-').width; } });
      } else x.fillText(wd.replace(/-/g, ''), 60, h / 2 - 40);
      for (let k = 0; k < Math.max(hits, 1); k++) { x.beginPath(); x.arc(80 + k * 70, h / 2 + 80, 26, 0, 7); x.fillStyle = k < hits ? (state === 'ok' ? '#16a34a' : '#ff8a00') : '#e6dcc4'; x.fill(); }
      font(x, 30, false); x.fillStyle = '#6b6b8a'; x.textAlign = 'right'; x.fillText(`${wi + 1} / ${words.length}`, w - 24, 36);
    });
    const start = () => { hits = 0; locked = false; draw(); pic.set(words[wi][1]); H.set(`Сөз: <b>${wi + 1} / ${words.length}</b>`); E.guide.say(words[wi][0].replace(/-/g, '')); };
    const judge = async () => {
      locked = true; const need = words[wi][0].split('-').length;
      if (hits === need) {
        draw('ok'); good(ip); await sayWait('syl' + need); if (!live(s)) return;
        wi++; if (wi >= words.length) return s.ctx.done();
        start();
      } else {
        bad(inst, 'syl_no'); await E.sleep(1400); if (!live(s)) return; start();
      }
    };
    const hit = () => {
      if (locked || !live(s)) return;
      (t.inst === 'dombra' ? dombraSound : drumSound)(); W.pop(inst, 0.15); heroAct(); hitL.el.classList.remove('pulse');
      hits++; draw(); clearTimeout(timer); timer = setTimeout(judge, 1500);
    };
    click(inst, hit, { inst: 1 }); W.onAction = hit;
    s.rm.push(() => clearTimeout(timer));
    H.btn(ic(t.inst === 'dombra' ? 'music' : 'drum') + (t.inst === 'dombra' ? ' Қағу' : ' Соғу'), 'gold', hit);
    H.btn(ic('replay') + ' Сөзді тыңда', 'ghost sm', () => E.guide.say(words[wi][0].replace(/-/g, '')));
    start();
  };

  // ───── 3. letters: әріп жәшіктері ─────
  TYPES.letters = async (t, s) => {
    const H = hud({ title: 'Суретке қара. Әріптерді ретімен бас' });
    const B = board(s.at(9.5, 0), s.yawTo + Math.PI, 4.6, 2.2);
    const pic = pictureStand(s.at(9.5, -3.6), 2.6); lbl(anchor(s.at(9.5, -3.6), 3.4), 'Бұл не?', 'big');
    let wi = 0, pos = 0, crates = [], miss = 0;
    const draw = () => wi < t.words.length && B.draw((x, w, h) => {
      const [wd] = t.words[wi];
      const sw = Math.min(110, (w - 80) / wd.length);
      for (let k = 0; k < wd.length; k++) {
        const cx = 40 + k * sw + sw / 2;
        x.fillStyle = k < pos ? '#ffd23f' : '#efe4c8'; x.fillRect(cx - sw / 2 + 6, h / 2 - 60, sw - 12, 120);
        if (k < pos) { x.fillStyle = '#1d2350'; font(x, 84); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(wd[k], cx, h / 2 + 4); }
      }
    });
    const build = async () => {
      pic.set(t.words[wi][1]);
      crates.forEach((c) => { W.remove(c.g); c.off && c.off(); }); crates = [];
      const wd = t.words[wi][0], letters = E.shuffle([...wd, ...t.extra]);
      const tpl = (await W.spawn('crate', { h: 0.9 })).obj; if (!live(s)) return;
      const n = letters.length;
      letters.forEach((L, k) => {
        const per = Math.ceil(n / 2), row = Math.floor(k / per), col = k % per, cnt = row ? n - per : per, p = s.at(3.6 + row * 2.4, (col - (cnt - 1) / 2) * 2.1 + (row ? 0.5 : -0.5));
        const box = k ? tpl.clone(true) : tpl; const g = grp2(box); placeObj(g, p); faceTo(g, s.at(0, 0));
        const lid = sprite(letterTex(L, '#ffe7a6'), 0.85); lid.position.y = 1.45; g.add(lid);
        const c = { L, g, lid, open: false };
        c.off = click(g, async () => {
          if (c.open || s.busy || wi >= t.words.length || !crates.includes(c) || pos >= t.words[wi][0].length) return;
          if (!(await walkTo(p, 1.5))) return;
          W.pop(g, 0.2); heroAct();
          const ls = sprite(letterTex(L), 0.8); ls.position.set(p.x, p.y + 1.2, p.z); S.g.add(ls);
          await W.flyTo(ls, new T.Vector3(p.x, p.y + 2.6, p.z), 0.35, 0);
          if (!live(s)) return;
          if (wi >= t.words.length || !crates.includes(c)) { W.remove(ls); return; }
          if (L === t.words[wi][0][pos]) {
            c.open = true; g.remove(lid); E.sfx.ok(); pos++; miss = 0;
            await W.flyTo(ls, B.obj.position.clone().setY(B.obj.position.y + 2.3), 0.5, 1); W.remove(ls); draw();
            if (pos >= t.words[wi][0].length) {
              W.sparkle(B.obj.position, 0xffd23f, 26); await sayWait(t.words[wi][0].toLowerCase(), 1800); if (!live(s)) return;
              wi++; pos = 0; if (wi >= t.words.length) return s.ctx.done();
              H.set(`Сөз: <b>${wi + 1} / ${t.words.length}</b>`); draw(); build();
            }
          } else { await W.flyTo(ls, new T.Vector3(p.x, p.y + 1.2, p.z), 0.3, 0); W.remove(ls); bad(g, 'letter_no');
            // 2 қатеден кейін керек әріпті көрсетеміз
            if (++miss >= 2) { const need = crates.find((x) => !x.open && x.L === t.words[wi][0][pos]); if (need) { W.pop(need.g, 0.35); W.sparkle(need.g.position.clone().setY(need.g.position.y + 1.4), 0xffd23f, 18); } } }
        }, { L });
        crates.push(c);
      });
    };
    H.set(`Сөз: <b>1 / ${t.words.length}</b>`); draw(); await build();
  };

  // ───── 4. hunt: пішінге ұқсас заттар ─────
  const SH = {
    tri: [
      ['Шатыр', () => { const m = W.mesh(new T.CylinderGeometry(1, 1, 2, 3), W.M(0xff7a1a, { flatShading: true }), 0, 0.5, 0); m.rotation.z = Math.PI / 2; m.rotation.y = Math.PI / 2; return grp2(m); }],
      ['Пирамида', () => { const m = W.mesh(new T.ConeGeometry(1, 1.4, 4), W.M(0xe9b84a, { flatShading: true }), 0, 0.7, 0); return grp2(m); }],
      ['Жалауша', () => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(1.2, 0.45); sh.lineTo(0, 0.9); const f = W.mesh(new T.ShapeGeometry(sh), W.M(0xff1f5a, { side: T.DoubleSide }), 0.05, 1.3, 0); return grp2(W.mesh(new T.CylinderGeometry(0.04, 0.04, 2.3, 6), 0xffffff, 0, 1.15, 0), f); }],
      ['Шырша', () => W.P.pine(Math.random)],
      ['Белгі', () => { const sh = new T.Shape(); sh.moveTo(-0.6, 0); sh.lineTo(0.6, 0); sh.lineTo(0, 1.05); const f = W.mesh(new T.ShapeGeometry(sh), W.M(0xffffff, { side: T.DoubleSide, emissive: 0x222222 }), 0, 1.3, 0.03); const b = W.mesh(new T.ShapeGeometry(sh), W.M(0xe11d2a, { side: T.DoubleSide }), 0, 1.22, 0); b.scale.setScalar(1.25); return grp2(W.mesh(new T.CylinderGeometry(0.04, 0.04, 1.4, 6), 0x9aa0aa, 0, 0.7, -0.03), b, f); }],
      ['Желкен', () => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 1.6); sh.lineTo(1.1, 0); return grp2(W.mesh(new T.BoxGeometry(1.6, 0.3, 0.6), 0x8a5a2b, 0.4, 0.15, 0), W.mesh(new T.CylinderGeometry(0.03, 0.03, 2, 6), 0x5e3a1a, 0, 1.2, 0), W.mesh(new T.ShapeGeometry(sh), W.M(0xffffff, { side: T.DoubleSide }), 0.05, 0.4, 0)); }],
    ],
    circle: [
      ['Дөңгелек', () => { const g = grp2(W.mesh(new T.TorusGeometry(0.7, 0.09, 10, 32), 0x7a4a26, 0, 0.8, 0)); for (let i = 0; i < 6; i++) { const sp = W.mesh(new T.CylinderGeometry(0.04, 0.04, 1.4, 6), 0x9a6634, 0, 0.8, 0); sp.rotation.z = (i / 6) * Math.PI; g.add(sp); } return g; }],
      ['Теңге', () => { const m = W.mesh(new T.CylinderGeometry(0.55, 0.55, 0.12, 32), W.M(0xffc400, { metalness: 0.6, roughness: 0.3 }), 0, 0.6, 0); m.rotation.x = Math.PI / 2; return grp2(m); }],
      ['Доп', () => grp2(W.mesh(new T.SphereGeometry(0.5, 28, 20), 0xff2d2d, 0, 0.5, 0), (() => { const r = W.mesh(new T.TorusGeometry(0.5, 0.06, 8, 32), 0xffffff, 0, 0.5, 0); r.rotation.y = 1; return r; })())],
      ['Сағат', () => { const f = W.mesh(new T.CylinderGeometry(0.6, 0.6, 0.15, 32), 0xffffff, 0, 0.9, 0); f.rotation.x = Math.PI / 2; const rim = W.mesh(new T.TorusGeometry(0.6, 0.06, 8, 32), 0x1f7bff, 0, 0.9, 0); const h1 = W.mesh(new T.BoxGeometry(0.05, 0.4, 0.02), 0x111111, 0, 1.05, 0.09), h2 = W.mesh(new T.BoxGeometry(0.28, 0.05, 0.02), 0x111111, 0.12, 0.9, 0.09); return grp2(f, rim, h1, h2, W.mesh(new T.BoxGeometry(0.1, 0.3, 0.1), 0x555555, 0, 0.15, 0)); }],
      ['Тәрелке', () => { const m = W.mesh(new T.CylinderGeometry(0.6, 0.45, 0.08, 32), 0xf3f0ff, 0, 0.65, 0); m.rotation.x = Math.PI / 2; const b = W.mesh(new T.TorusGeometry(0.5, 0.03, 6, 32), 0x1f7bff, 0, 0.65, 0.05); return grp2(m, b); }],
      ['Апельсин', () => grp2(W.mesh(new T.SphereGeometry(0.45, 24, 18), W.M(0xff8a00, { roughness: 0.6 }), 0, 0.45, 0), W.mesh(new T.ConeGeometry(0.1, 0.12, 6), 0x2e8b2e, 0, 0.92, 0))],
    ],
    square: [
      ['Жәшік', () => { const g = grp2(W.mesh(new T.BoxGeometry(1, 1, 1), 0xb07a3c, 0, 0.5, 0)); [-1, 1].forEach((s) => g.add(W.mesh(new T.BoxGeometry(1.02, 0.12, 1.02), 0x7a4a26, 0, 0.5 + s * 0.35, 0))); return g; }],
      ['Сүйек ойын', () => { const tx = canvasTex(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#e11d2a'; [[32, 32], [96, 96], [64, 64], [32, 96], [96, 32]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 12, 0, 7); x.fill(); }); }); return grp2(W.mesh(new T.BoxGeometry(0.8, 0.8, 0.8), new T.MeshStandardMaterial({ map: tx }), 0, 0.4, 0)); }],
      ['Терезе', () => grp2(W.mesh(new T.BoxGeometry(1.1, 1.1, 0.1), 0xffffff, 0, 1, 0), W.mesh(new T.BoxGeometry(0.9, 0.9, 0.12), W.M(0x7fd3ff, { emissive: 0x2266aa, emissiveIntensity: 0.3 }), 0, 1, 0), W.mesh(new T.BoxGeometry(0.06, 1, 0.14), 0xffffff, 0, 1, 0), W.mesh(new T.BoxGeometry(1, 0.06, 0.14), 0xffffff, 0, 1, 0), W.mesh(new T.BoxGeometry(0.1, 0.5, 0.1), 0x777777, 0, 0.25, 0))],
      ['Сыйлық', () => grp2(W.mesh(new T.BoxGeometry(0.9, 0.9, 0.9), 0x8a2be2, 0, 0.45, 0), W.mesh(new T.BoxGeometry(0.95, 0.92, 0.18), 0xffd23f, 0, 0.46, 0), W.mesh(new T.BoxGeometry(0.18, 0.92, 0.95), 0xffd23f, 0, 0.46, 0))],
      ['Текше', () => { const g = new T.Group(); const cs = [0xff2020, 0x20c040, 0x2070ff, 0xffd000]; for (let i = 0; i < 8; i++) g.add(W.mesh(new T.BoxGeometry(0.42, 0.42, 0.42), cs[i % 4], (i & 1) * 0.44 - 0.22, ((i >> 1) & 1) * 0.44 + 0.22, ((i >> 2) & 1) * 0.44 - 0.22)); return g; }],
    ],
    rect: [
      ['Есік', () => grp2(W.mesh(new T.BoxGeometry(1, 1.9, 0.12), 0x8a4a1a, 0, 0.95, 0), W.mesh(new T.SphereGeometry(0.06, 10, 8), 0xffd23f, 0.35, 0.95, 0.08))],
      ['Кітап', () => { const g = grp2(W.mesh(new T.BoxGeometry(0.75, 1.05, 0.18), 0x1f7bff, 0, 0.53, 0), W.mesh(new T.BoxGeometry(0.7, 1, 0.19), 0xfff8e6, 0.03, 0.53, 0)); g.rotation.y = 0.4; return g; }],
      ['Тақтай', () => { const m = W.mesh(new T.BoxGeometry(2, 0.5, 0.1), 0xc28a4a, 0, 0.5, 0); return grp2(m, W.mesh(new T.BoxGeometry(0.1, 0.3, 0.1), 0x7a4a26, -0.8, 0.12, 0), W.mesh(new T.BoxGeometry(0.1, 0.3, 0.1), 0x7a4a26, 0.8, 0.12, 0)); }],
      ['Кірпіш', () => grp2(W.mesh(new T.BoxGeometry(1, 0.45, 0.5), W.M(0xc0392b, { roughness: 1 }), 0, 0.23, 0))],
      ['Телефон', () => grp2(W.mesh(new T.BoxGeometry(0.5, 0.95, 0.08), 0x222233, 0, 0.6, 0), W.mesh(new T.BoxGeometry(0.43, 0.8, 0.09), W.M(0x2fd0ff, { emissive: 0x1a6080, emissiveIntensity: 0.6 }), 0, 0.6, 0.005), W.mesh(new T.BoxGeometry(0.4, 0.15, 0.3), 0x555566, 0, 0.08, 0))],
    ],
  };
  const SH_NAME = { tri: 'үшбұрыш', circle: 'шеңбер', square: 'шаршы', rect: 'тіктөртбұрыш' };
  TYPES.hunt = async (t, s) => {
    const H = hud({ title: `Пішіні ${SH_NAME[t.shape]} сияқты заттарды тап` });
    const targets = E.shuffle(SH[t.shape]).slice(0, t.n);
    while (targets.length < t.n) targets.push(E.pick(SH[t.shape]));
    const dis = []; Object.keys(SH).filter((k) => k !== t.shape && !(t.shape === 'square' && k === 'rect') && !(t.shape === 'rect' && k === 'square')).forEach((k) => dis.push(...E.shuffle(SH[k]).slice(0, 3)));
    const all = E.shuffle([...targets.map((x) => [x, true]), ...dis.slice(0, 8).map((x) => [x, false])]);
    const pts = scatter(all.length, 0, 14, -7, 7, [[0, 0, 2]]);
    let found = 0; const upd = () => H.set(`Табылды: <b>${found} / ${t.n}</b>`); upd();
    all.forEach(([[name, mk], ok], i) => {
      const obj = mk(); const p = s.at(pts[i][0], pts[i][1]); placeObj(obj, p); obj.rotation.y = s.yawTo + Math.PI + (Math.random() - 0.5) * 0.8;
      const it = { done: false };
      click(obj, async () => {
        if (it.done || s.busy) return;
        if (!(await walkTo(p, 1.7))) return;
        if (!ok) { const L = lbl(anchor(p, 2), `${name} — ${SH_NAME[t.shape]} емес`, 'small bad'); setTimeout(() => W.unlabel(L), 1600); return bad(obj, 'not_this'); }
        it.done = true; found++; upd(); good(p); W.pop(obj, 0.35); heroAct();
        const ring = W.mesh(new T.RingGeometry(0.9, 1.1, 32), new T.MeshBasicMaterial({ color: 0x22d36b, side: T.DoubleSide }), p.x, p.y + 0.06, p.z); ring.rotation.x = -Math.PI / 2; S.g.add(ring);
        lbl(anchor(p, 2), name, 'small ok');
        if (found >= t.n) setTimeout(() => live(s) && s.ctx.done(), 700);
      }, { ok });
    });
  };

  // ───── 5. program: бағыттармен жол құру ─────
  TYPES.program = async (t, s) => {
    const H = hud({ title: 'Бағыттарды таңда да, «Жүр» бас' });
    const g = t.grid, Hh = g.length, Ww = g[0].length, sz = 1.6;
    const cell = (x, y) => s.at(3 + (Hh - 1 - y) * sz, (x - (Ww - 1) / 2) * sz);
    let S0, G0;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < Ww; x++) {
      const ch = g[y][x], p = cell(x, y);
      if (ch === 'S') S0 = [x, y]; if (ch === 'G') G0 = [x, y];
      const tile = W.mesh(new T.BoxGeometry(sz * 0.94, 0.18, sz * 0.94), W.M(ch === 'S' ? 0x22c55e : ch === 'G' ? 0xffc400 : (x + y) % 2 ? 0xfff1d0 : 0xffe1a8), p.x, p.y + 0.06, p.z);
      tile.rotation.y = s.yawTo; tile.castShadow = false; S.g.add(tile);
      if (ch === '#') { const k = t.walls[(x * 7 + y * 3) % t.walls.length]; thing(k, 1.2).then((o) => { o.position.set(p.x, p.y + 0.15, p.z); o.rotation.y = Math.random() * 6; S && S.g.add(o); }); }
      if (ch === 'G') { const o = W.prop(t.goal); o.scale.multiplyScalar(t.goal === 'nest' ? 1 : 0.42); o.position.set(p.x, p.y + 0.15, p.z); o.rotation.y = s.yawTo + Math.PI; S.g.add(o); }
    }
    const cmds = [];
    const show = () => H.set(`<div class="qcmds">${cmds.map((c) => `<i>${c}</i>`).join('') || '<small>Бағыттарды таңда ↓</small>'}</div>`);
    const toStart = async () => { const p = cell(...S0); W.setHero(p, s.yawTo); W.sparkle(p, 0x22d36b, 14); };
    await toStart(); if (!live(s)) return;
    show();
    let running = false;
    const D4 = { '←': [-1, 0], '↑': [0, -1], '↓': [0, 1], '→': [1, 0] };
    ['←', '↑', '↓', '→'].forEach((a) => H.btn(ic({ '←': 'arrowL', '↑': 'arrowU', '↓': 'arrowD', '→': 'arrowR' }[a]), 'arrow', () => { if (!running && cmds.length < 24) { cmds.push(a); E.sfx.pick(); show(); } }));
    H.btn(ic('undo'), 'ghost sm', () => { if (!running) { cmds.pop(); show(); } });
    H.btn(ic('play') + ' Жүр', 'gold', async () => {
      if (running || !cmds.length) return; running = true;
      W.setHero(cell(...S0), s.yawTo);
      let [x, y] = S0;
      for (const c of cmds) {
        const [dx, dy] = D4[c], nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= Ww || ny >= Hh || g[ny][nx] === '#') {
          const a = cell(x, y), b = nx >= 0 && ny >= 0 && nx < Ww && ny < Hh ? cell(nx, ny) : a.clone().add(cell(x + dx, y + dy).sub(a));
          await W.goTo(a.clone().lerp(b, 0.35), 0.1); bad(W.hero && W.hero.obj, 'try1'); await E.sleep(800); if (!live(s)) return;
          await toStart(); running = false; return;
        }
        x = nx; y = ny; E.sfx.step(); await W.goTo(cell(x, y), 0.12); if (!live(s)) return;
      }
      if (x === G0[0] && y === G0[1]) { good(cell(x, y)); heroAct(); setTimeout(() => live(s) && s.ctx.done(), 700); }
      else { bad(null); E.toast('Мақсатқа әлі жетпедік. Командаларды толықтыр!'); await E.sleep(700); if (!live(s)) return; await toStart(); running = false; }
    });
  };

  // ───── Жалпы «тасып орнына қою» ойыны ─────
  // tokens: [{obj, key}], slots: [{obj, p, key}] — key сәйкес болса, орнына түседі
  function slotGame(s, tokens, slots, o = {}) {
    const cr = carrier(s);
    tokens.forEach((tk) => { tk.home = tk.obj.position.clone(); click(tk.obj, () => !tk.done && cr.take(tk), { token: tk.key }); });
    slots.forEach((sl) => {
      click(sl.obj, async () => {
        if (sl.filled) return;
        const it = await cr.bring(sl.p, o.stop || 1.8); if (!it) return;
        if (!(o.accept ? o.accept(it, sl) : it.key === sl.key)) { await W.flyTo(it.obj, it.home, 0.5, 2); return bad(sl.obj, o.badLine); }
        sl.filled = it; it.done = true; E.sfx.drop(); heroAct();
        const to = sl.snap ? sl.snap.clone() : sl.p.clone().setY(sl.p.y + 1);
        await W.flyTo(it.obj, to, 0.5, 1.2); if (sl.rot != null) it.obj.rotation.y = sl.rot;
        o.placed && o.placed(it, sl);
        if (slots.every((x) => x.filled)) { good(sl.p); o.allDone ? o.allDone() : setTimeout(() => live(s) && s.ctx.done(), 700); }
      }, { slot: sl.key });
    });
  }
  // Тақтайша (оқиға, сөз, белгі) — тасуға болатын жалпақ тақта
  function plate(text, w = 1.6, h = 0.8, o = {}) {
    const tex = textTex(text, 512, Math.round(512 * h / w), o);
    const m = W.mesh(new T.BoxGeometry(w, h, 0.08), new T.MeshStandardMaterial({ color: o.edge || 0x8a5a2b }), 0, 0, 0);
    const f = new T.Mesh(new T.PlaneGeometry(w * 0.98, h * 0.96), new T.MeshStandardMaterial({ map: tex, roughness: 0.8 })); f.position.z = 0.045;
    const b = f.clone(); b.rotation.y = Math.PI; b.position.z = -0.045;
    const g = grp2(m, f, b); g.position.y = 0;
    const holder = grp2(g); g.position.y = h / 2 + 0.25; return holder;
  }
  const post = (h = 1.2, c = 0x7a7f8c) => W.mesh(new T.CylinderGeometry(0.35, 0.45, h, 14), W.M(c, { roughness: 0.9 }), 0, h / 2, 0);

  // ───── order: оқиғаларды ретімен қою ─────
  TYPES.order = async (t, s) => {
    hud({ title: 'Оқиғаларды ретімен қой: 1, 2, 3, 4, 5' });
    const n = t.cards.length, yaw = s.yawTo + Math.PI;
    const slots = t.cards.map((c, i) => {
      const p = s.at(8.5, (i - (n - 1) / 2) * 2.3);
      const g = grp2(post(0.9, 0x9aa0ae)); const num = sprite(numTex(i + 1, '#ffffff'), 0.6); num.position.y = 1.35; g.add(num); placeObj(g, p);
      return { obj: g, p, key: i, snap: p.clone().setY(p.y + 0.95), rot: yaw };
    });
    const pts = scatter(n, 0, 4.5, -5.5, 5.5, [[0, 0, 1.8]]);
    const tokens = E.shuffle(t.cards.map((c, i) => ({ c, i }))).map(({ c, i }, k) => { const o = plate(c, 2, 1); placeObj(o, s.at(pts[k][0], pts[k][1])); o.rotation.y = yaw; return { obj: o, key: i }; });
    slotGame(s, tokens, slots, { placed: (it) => (it.obj.children[0].position.y = 0.5) });
  };

  // ───── feel: эмоция маскалары ─────
  TYPES.feel = async (t, s) => {
    hud({ title: 'Әр жағдайға сәйкес көңіл-күйді тап' });
    const n = t.rows.length, yaw = s.yawTo + Math.PI;
    const slots = t.rows.map(([txt, face], i) => {
      const p = s.at(8.5, (i - (n - 1) / 2) * 3);
      const g = new T.Group(); const pl = plate(txt, 2.4, 1.2, { size: 46 }); pl.children[0].position.y = 1.7; g.add(pl, W.mesh(new T.CylinderGeometry(0.06, 0.06, 1.7, 8), 0x7a4a26, 0, 0.85, 0)); g.rotation.y = yaw; placeObj(g, p);
      const ring = W.mesh(new T.TorusGeometry(0.45, 0.06, 8, 24), 0xffffff, 0, 0.7, 0.2); g.add(ring);
      return { obj: g, p, key: face, snap: s.at(8.5 - 0.35, (i - (n - 1) / 2) * 3, 0.7), rot: yaw };
    });
    const pts = scatter(t.opts.length, 0, 4, -5, 5, [[0, 0, 1.8]]);
    const tokens = t.opts.map((f, k) => {
      const disc = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.06, 32), [W.M(0x3a1f0f), new T.MeshStandardMaterial({ map: faceTex(f) }), new T.MeshStandardMaterial({ map: faceTex(f) })]);
      disc.rotation.x = Math.PI / 2; disc.position.y = 0.75; disc.castShadow = true;
      const g = grp2(disc, shadow()); placeObj(g, s.at(pts[k][0], pts[k][1])); g.rotation.y = yaw;
      const ph = Math.random() * 6; S.rm.push(W.tick((tt) => !g.userData.carried && (disc.position.y = 0.75 + Math.sin(tt * 2 + ph) * 0.06)));
      return { obj: g, key: f };
    });
    slotGame(s, tokens, slots, { placed: (it) => (it.obj.children[0].position.y = 0) });
  };

  // ───── compare: таразы ─────
  function scale3D() {
    const g = new T.Group(), gold = W.M(0xc9a227, { metalness: 0.6, roughness: 0.35 }), wood = W.M(0x7a4a26);
    g.add(W.mesh(new T.CylinderGeometry(0.7, 0.9, 0.3, 24), wood, 0, 0.15, 0), W.mesh(new T.CylinderGeometry(0.09, 0.12, 2.4, 12), gold, 0, 1.4, 0));
    const beam = new T.Group(); beam.position.y = 2.6; g.add(beam);
    beam.add(W.mesh(new T.BoxGeometry(4.2, 0.12, 0.16), gold));
    const pans = [-1, 1].map((sx) => { const pan = new T.Group(); pan.position.set(sx * 2, 0, 0); beam.add(pan); for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.28; const c = W.mesh(new T.CylinderGeometry(0.012, 0.012, 1.2, 4), 0x555555, Math.cos(a) * 0.35, -0.6, Math.sin(a) * 0.35); c.rotation.z = -Math.cos(a) * 0.28; c.rotation.x = Math.sin(a) * 0.28; pan.add(c); } const dish = W.mesh(new T.CylinderGeometry(0.9, 0.7, 0.1, 28), gold, 0, -1.2, 0); pan.add(dish); const top = new T.Group(); top.position.y = -1.13; pan.add(top); return { pan, top }; });
    const slot = W.mesh(new T.BoxGeometry(0.9, 0.9, 0.2), W.M(0xffe07a, { emissive: 0xffb000, emissiveIntensity: 0.35 }), 0, 3.3, 0); g.add(slot);
    g.userData = { beam, pans, slot };
    return g;
  }
  const evalSide = (v) => (typeof v === 'number' ? v : /\*/.test(v) ? +v.split('*')[1] : Function('return ' + v)());
  TYPES.compare = async (t, s) => {
    const H = hud({ title: 'Белгіні таразының ортасына қой' });
    const yaw = s.yawTo + Math.PI, sp = s.at(7.5, 0);
    const sc = scale3D(); placeObj(sc, sp); sc.rotation.y = yaw;
    const { beam, pans, slot } = sc.userData;
    const signs = ['>', '<', '='];
    const tokens = signs.map((sg, k) => { const o = plate(sg, 0.8, 0.8, { size: 120, bg: '#fff6dc', border: '#c2410c' }); placeObj(o, s.at(2.8, (k - 1) * 2.2)); o.rotation.y = yaw; return { obj: o, key: sg }; });
    const cr = carrier(s);
    tokens.forEach((tk) => { tk.home = tk.obj.position.clone(); click(tk.obj, () => cr.take(tk), { token: tk.key }); });
    let pi = 0, tilt = 0, want = 0;
    S.rm.push(W.tick((tt, dt) => { tilt += (want - tilt) * Math.min(1, dt * 3); beam.rotation.z = tilt; pans.forEach((p) => (p.pan.rotation.z = -tilt)); }));
    const fill = async () => {
      const [a, b] = t.pairs[pi]; want = 0; H.set(`Таразы: <b>${pi + 1} / ${t.pairs.length}</b>`);
      for (const [k, v] of [[0, a], [1, b]]) {
        const top = pans[k].top; while (top.children.length) top.remove(top.children[0]);
        if (typeof v === 'string' && v.includes('*')) { const [id, n] = v.split('*'); for (let i = 0; i < +n; i++) { const o = await thing(id, 0.55); const ang = (i / +n) * 6.28, r = +n > 1 ? 0.45 : 0; o.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r); top.add(o); } }
        else { const o = plate(String(v), 1.3, 0.75, { size: 90, bg: '#ffffff' }); o.rotation.y = 0; top.add(o); }
      }
    };
    await fill(); if (!live(s)) return;
    click(slot, async () => {
      const it = await cr.bring(sp, 2.2); if (!it) return;
      const [a, b] = t.pairs[pi], A = evalSide(a), Bv = evalSide(b), right = A > Bv ? '>' : A < Bv ? '<' : '=';
      const sw = slot.getWorldPosition(new T.Vector3());
      await W.flyTo(it.obj, sw.clone().setY(sw.y - 0.5), 0.5, 1);
      if (it.key !== right) { want = (A - Bv) * 0.02; await E.sleep(600); await W.flyTo(it.obj, it.home, 0.5, 2); return bad(sc); }
      want = A > Bv ? 0.22 : A < Bv ? -0.22 : 0; good(sw); heroAct();
      await E.sleep(1500); if (!live(s)) return;
      await W.flyTo(it.obj, it.home, 0.5, 2);
      pi++; if (pi >= t.pairs.length) return s.ctx.done();
      fill();
    }, { slot: 'scale' });
  };

  // ───── build: пішіндерден құрастыру ─────
  const BUILD = {
    house: [['square', [0, 0.9, 0], [1.8, 1.8, 1.4], 0xf4d19b], ['tri', [0, 2.35, 0], [2.2, 1.1, 1.6], 0xd63b3b], ['rect', [0, 0.55, 0.72], [0.6, 1.1, 0.06], 0x7a4a26], ['square', [0.55, 1.15, 0.72], [0.45, 0.45, 0.06], 0x7fd3ff]],
    bridge: [['rect', [0, 1.4, 0], [4.6, 0.3, 1.4], 0xa8743c], ['circle', [-1.6, 0.6, 0], [0.5, 1.3, 0.5], 0x8a8f9c], ['circle', [1.6, 0.6, 0], [0.5, 1.3, 0.5], 0x8a8f9c], ['tri', [0, 0.65, 0], [1.6, 1.0, 1.2], 0x8a8f9c]],
    boat: [['rect', [0, 0.45, 0], [3.2, 0.6, 1.2], 0x8a4a1a], ['rect', [0, 1.8, 0], [0.14, 2.2, 0.14], 0x5a3214], ['tri', [0.6, 2, 0], [1.2, 1.8, 0.06], 0xffffff], ['circle', [-1.1, 0.9, 0.62], [0.35, 0.35, 0.08], 0xffd23f]],
  };
  function shapeMesh(kind, size, color, ghost) {
    let g;
    if (kind === 'tri') { const sh = new T.Shape(); sh.moveTo(-0.5, -0.5); sh.lineTo(0.5, -0.5); sh.lineTo(0, 0.5); g = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); }
    else if (kind === 'circle') g = new T.CylinderGeometry(0.5, 0.5, 1, 28);
    else g = new T.BoxGeometry(1, 1, 1);
    const m = ghost ? new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }) : W.M(color, { roughness: 0.6 });
    const o = new T.Mesh(g, m); o.scale.set(...size); o.castShadow = !ghost;
    if (ghost) { const e = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: 0xffffff })); e.scale.copy(o.scale); return grp2(o, e); }
    return o;
  }
  const SHAPE_NAME = { square: 'шаршы', tri: 'үшбұрыш', rect: 'тіктөртбұрыш', circle: 'дөңгелек' };
  TYPES.build = async (t, s) => {
    hud({ title: 'Пішінді өз сызбасына қой' });
    const parts = BUILD[t.model] || BUILD.house, base = s.at(8.5, 0), yaw = s.yawTo + Math.PI;
    const frame = new T.Group(); frame.position.copy(base); frame.rotation.y = yaw; S.g.add(frame);
    const slots = parts.map(([k, pos, size], i) => { const gh = shapeMesh(k, size, 0, true); gh.position.set(...pos); frame.add(gh); const wp = gh.getWorldPosition(new T.Vector3()); return { obj: gh, p: base, key: k + i, kind: k, snap: null, idx: i, gp: pos }; });
    const extra = [['circle', [0.6, 0.6, 0.6], 0x2f9e44], ['tri', [0.8, 0.8, 0.8], 0x1c64d8]];
    const all = E.shuffle([...parts.map((p, i) => ({ k: p[0], size: p[2], c: p[3], idx: i })), ...extra.map(([k, size, c]) => ({ k, size, c, idx: -1 }))]);
    const pts = scatter(all.length, 0, 4.5, -6, 6, [[0, 0, 1.8]]);
    const tokens = all.map((pt, k) => { const m = shapeMesh(pt.k, pt.size.map((v) => Math.min(v, 1.4)), pt.c); m.position.y = Math.min(pt.size[1], 1.4) / 2; const g = grp2(m); placeObj(g, s.at(pts[k][0], pts[k][1])); g.rotation.y = yaw; g.userData.part = pt; return { obj: g, key: pt.k, pt }; });
    tokens.forEach((tk) => { const L = lbl(tk.obj, SHAPE_NAME[tk.key], 'small'); tk.L = L; });
    slotGame(s, tokens, slots, {
      stop: 2.6,
      accept: (it, sl) => it.key === sl.kind && (it.pt.idx === sl.idx || parts[it.pt.idx] && parts[it.pt.idx][0] === sl.kind) && it.pt.idx !== -1,
      placed: (it, sl) => {
        W.unlabel(it.L); S.labels = S.labels.filter((x) => x !== it.L);
        frame.remove(sl.obj); const real = shapeMesh(sl.kind, parts[sl.idx][2], parts[sl.idx][3]); real.position.set(...sl.gp); frame.add(real); W.remove(it.obj); W.pop(frame, 0.08);
      },
    });
  };

  // ───── sentence: сөз кірпіштері ─────
  TYPES.sentence = async (t, s) => {
    const H = hud({ title: 'Сөздерді ретімен орындыққа қой' });
    const yaw = s.yawTo + Math.PI; let si = 0;
    const run = () => {
      const words = t.sents[si].split(' '), n = words.length, w = Math.min(1.7, 13 / n);
      H.set(`Сөйлем: <b>${si + 1} / ${t.sents.length}</b>`);
      const grpS = new T.Group(); S.g.add(grpS);
      const bench = W.mesh(new T.BoxGeometry(n * (w + 0.1) + 0.6, 0.25, 1.1), W.M(0x8a5a2b), 0, 0.7, 0); const bp = s.at(8.5, 0); bench.position.copy(bp).setY(bp.y + 0.7); bench.rotation.y = yaw; grpS.add(bench);
      const slots = words.map((wd, i) => { const p = s.at(8.5, (i - (n - 1) / 2) * (w + 0.1)); const sl = W.mesh(new T.BoxGeometry(w, 0.05, 0.9), W.M(0xffe07a, { emissive: 0xffb000, emissiveIntensity: 0.3 }), 0, 0, 0); sl.position.copy(p).setY(p.y + 0.86); sl.rotation.y = yaw; grpS.add(sl); return { obj: sl, p, key: wd, snap: p.clone().setY(p.y + 0.9), rot: yaw }; });
      const pts = scatter(n, 0, 5, -6.5, 6.5, [[0, 0, 1.8]]);
      const order = E.shuffle(words.map((wd, i) => [wd, i]));
      const tokens = order.map(([wd], k) => { const o = plate(wd, w, 0.6, { size: 64, bg: '#fff6dc' }); placeObj(o, s.at(pts[k][0], pts[k][1])); o.rotation.y = yaw; grpS.add(o); return { obj: o, key: wd }; });
      slotGame(s, tokens, slots, {
        badLine: 'try1',
        placed: (it) => (it.obj.children[0].position.y = 0.3),
        allDone: async () => { await sayWait(t.sents[si], 4000); if (!live(s)) return; si++; if (si >= t.sents.length) return s.ctx.done(); W.remove(grpS); run(); },
      });
    };
    run();
  };

  // ───── paint: киіздегі ою (copy / mirror / mosaic) ─────
  TYPES.paint = async (t, s) => {
    const H = hud({ title: t.mode === 'mosaic' ? 'Сан бойынша боя' : t.mode === 'mirror' ? 'Оюды айнадағыдай сал' : 'Үлгідегідей сал' });
    const rows = t.mode === 'mosaic' ? t.rows : t.pat, R = rows.length, Cn = rows[0].length;
    const mos = t.mode === 'mosaic';
    const cell = mos ? Math.min(0.55, 4.8 / Cn, 3.3 / R) : Math.min(0.6, 3.6 / Cn, 3.6 / R), Wd = Cn * cell, Ht = R * cell;
    const yaw = s.yawTo + Math.PI, cp = s.at(mos ? 5.6 : 6.5, mos ? -0.4 : -2.7), lift = 0.45;
    if (mos) W.follow.dist = 9.5;
    const grid = rows.map((r) => [...r].map(() => null));
    const pal = t.mode === 'mosaic' ? t.pal : { '#': [t.color, ''] };
    let brush = t.mode === 'mosaic' ? Object.keys(t.pal)[0] : '#';
    if (t.mode === 'mirror') rows.forEach((r, y) => [...r].forEach((ch, x) => { if (x < Cn / 2 && ch === '#') grid[y][x] = '#'; }));
    const tex = canvasTex(1024, Math.round(1024 * Ht / Wd), () => {});
    const { c, x } = tex.userData;
    const draw = () => {
      const cw = c.width / Cn, ch = c.height / R;
      x.fillStyle = '#f6ecd6'; x.fillRect(0, 0, c.width, c.height);
      for (let yy = 0; yy < R; yy++) for (let xx = 0; xx < Cn; xx++) {
        const v = grid[yy][xx];
        if (t.mode === 'mosaic' && rows[yy][xx] === '0') { x.fillStyle = '#e4d7bb'; x.fillRect(xx * cw, yy * ch, cw, ch); }
        if (v) { x.fillStyle = pal[v][0]; x.fillRect(xx * cw + 2, yy * ch + 2, cw - 4, ch - 4); }
        x.strokeStyle = 'rgba(122,74,38,.35)'; x.lineWidth = 2; x.strokeRect(xx * cw, yy * ch, cw, ch);
        if (t.mode === 'mosaic' && rows[yy][xx] !== '0') { x.fillStyle = v ? 'rgba(0,0,0,.45)' : '#3b2410'; x.font = `900 ${Math.round(Math.min(cw, ch) * 0.62)}px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(rows[yy][xx], xx * cw + cw / 2, yy * ch + ch / 2 + 2); }
      }
      if (t.mode === 'mirror') { x.strokeStyle = '#c2410c'; x.lineWidth = 6; x.setLineDash([18, 12]); x.beginPath(); x.moveTo(c.width / 2, 0); x.lineTo(c.width / 2, c.height); x.stroke(); x.setLineDash([]); }
      tex.needsUpdate = true;
    };
    // Тік тұрған кенеп (мольберт): жерге батпайды, заттар жаппайды, сандар ірі көрінеді
    const carpet = new T.Mesh(new T.PlaneGeometry(Wd, Ht), new T.MeshBasicMaterial({ map: tex }));
    const tilt = new T.Group(); tilt.position.set(0, lift, 0); tilt.rotation.x = mos ? -0.95 : -0.75; carpet.position.set(0, Ht / 2, 0.04); tilt.add(carpet);
    tilt.add(W.mesh(new T.BoxGeometry(Wd + 0.36, Ht + 0.36, 0.1), W.M(0xa61e1e), 0, Ht / 2, -0.03));
    const holder = grp2(tilt); [-1, 1].forEach((k) => holder.add(W.mesh(new T.CylinderGeometry(0.08, 0.1, lift + 0.4, 8), W.M(0x5e3a1a), k * (Wd / 2 - 0.2), (lift + 0.4) / 2 - 0.2, 0.1)));
    holder.position.copy(cp); holder.rotation.y = yaw; S.g.add(holder);
    draw();
    click(carpet, (hit) => {
      if (!hit || !hit.uv) return;
      const xx = Math.min(Cn - 1, Math.floor(hit.uv.x * Cn)), yy = Math.min(R - 1, Math.floor((1 - hit.uv.y) * R));
      if (t.mode === 'mirror' && xx < Cn / 2) return E.toast('Сол жағы дайын, оң жағын сал');
      if (t.mode === 'mosaic' && rows[yy][xx] === '0') return;
      grid[yy][xx] = grid[yy][xx] === brush ? null : brush; E.sfx.pick(); draw();
    }, { carpet: 1 });
    if (t.mode !== 'mosaic') { const B = board(s.at(8, 2.9), yaw, 3.2, 3.2); B.draw((bx, w, h) => { const cw = w / Cn, ch = h / R; rows.forEach((r, yy) => [...r].forEach((v, xx) => { bx.fillStyle = v === '#' ? t.color : '#f6ecd6'; bx.fillRect(xx * cw + 2, yy * ch + 2, cw - 4, ch - 4); })); }); lbl(anchor(s.at(8, 2.9), 0.7), 'Үлгі', 'big'); lbl(anchor(cp.clone().addScaledVector(S.at(1, 0).sub(S.at(0, 0)), Ht * 0.7), lift + Ht * 0.7 + 0.5), 'Осында сал', 'big'); }
    else {
      Object.entries(t.pal).forEach(([k, [col, name]], i) => {
        const p = s.at(4.6, -0.4 - (Wd / 2 + 1.1 + (Object.keys(t.pal).length - 1 - i) * 1.35));
        const pot = grp2(W.mesh(new T.CylinderGeometry(0.4, 0.34, 0.6, 20), W.M(0x6b7588, { metalness: 0.4 }), 0, 0.3, 0), W.mesh(new T.CylinderGeometry(0.36, 0.36, 0.05, 20), W.M(col), 0, 0.6, 0));
        placeObj(pot, p); const L = lbl(anchor(p, 1.1), `${k} — ${name}`, 'small');
        click(pot, () => { brush = k; E.sfx.pick(); W.pop(pot, 0.3); H.set(`Бояу: <b>${name}</b>`); }, { pot: k });
      });
      H.set(`Бояу: <b>${t.pal[brush][1]}</b>`);
    }
    const H2 = H.btn(ic('check') + ' Тексеру', 'gold', () => {
      const ok = rows.every((r, yy) => [...r].every((v, xx) => (t.mode === 'mosaic' ? (v === '0' ? true : grid[yy][xx] === v) : (grid[yy][xx] === '#') === (v === '#'))));
      if (ok) { good(cp); setTimeout(() => live(s) && s.ctx.done(), 600); } else { bad(null); E.toast('Әлі сәйкес емес. Тор көздерін санап көр!'); }
    });
  };

  // ───── Таңдау кубиктері: 3 жауап — бала дұрысына барады (quiz, crossword) ─────
  async function choiceCubes(s, opts, correct, o = {}) {
    const yaw = s.yawTo + Math.PI, grp = new T.Group(); S.g.add(grp);
    const tpl = (await W.spawn('crate', { h: 1.1 })).obj; if (!live(s)) return;
    const n = opts.length, cubes = [];
    let doneR; const res = new Promise((r) => (doneR = r));
    opts.forEach((txt, i) => {
      const p = s.at(4.6, (i - (n - 1) / 2) * 4.2);
      const box = i ? tpl.clone(true) : tpl; const g = grp2(box); g.position.copy(p); faceTo(g, s.at(0, 0)); grp.add(g);
      const pl = plate(txt, 3.1, 1.25, { size: 62, bg: '#fff6dc', border: o.border || '#c2410c' }); pl.position.copy(p).setY(p.y + 0.95); pl.rotation.y = yaw; grp.add(pl);
      const c = { g, pl, i, off: false };
      const pick = async () => {
        if (s.busy || c.used || !live(s)) return;
        if (!(await walkTo(p, 1.9))) return;
        if (i === correct) {
          cubes.forEach((x) => (x.used = true)); good(p.clone().setY(p.y + 2)); W.pop(pl, 0.3); heroAct();
          setTimeout(() => { if (!live(s)) return; cubes.forEach((x) => { x.off(); x.off2(); }); W.remove(grp); doneR(true); }, 900);
        } else { c.used = true; bad(g, 'try1'); pl.children[0].children.forEach((m) => m.material && m.material.color && m.material.color.multiplyScalar(0.55)); }
      };
      c.off = click(g, pick, { opt: i, ok: i === correct ? 1 : 0 });
      c.off2 = click(pl, pick, { opt: i, ok: i === correct ? 1 : 0, plate: 1 });
      cubes.push(c);
    });
    return res;
  }

  // ───── quiz: сұрақ тақтасы + жауап кубиктері ─────
  TYPES.quiz = async (t, s) => {
    const H = hud({ title: 'Сұраққа жауап бер: дұрыс кубикке бар' });
    walkTo(s.at(-0.5, 0), 0.4);
    const B = board(s.at(9.5, 0), s.yawTo + Math.PI, 7, 3);
    for (let qi = 0; qi < t.qs.length; qi++) {
      const [q, opts, ok] = t.qs[qi];
      H.set(`<div class="qbig">${E.esc(q)}</div><small>Сұрақ ${qi + 1} / ${t.qs.length}</small>`);
      B.draw((x, w, h) => { const tx = textTex(q, w, h, { bg: '#fff8e6', border: '#1c64d8', size: 64 }).userData.c; x.drawImage(tx, 0, 0); });
      if (qi) await sayWait(q, 7000); else E.guide.queue(q); if (!live(s)) return;
      // жауаптарды араластырамыз (дұрысы әр жолы әр жерде)
      const ord = E.shuffle(opts.map((o, i) => i));
      const r = await choiceCubes(s, ord.map((i) => opts[i]), ord.indexOf(ok)); if (!r || !live(s)) return;
    }
    s.ctx.done();
  };

  // ───── crossword: сөзжұмбақ (кілт сөз тігінен) ─────
  TYPES.crossword = async (t, s) => {
    const H = hud({ title: 'Сөзжұмбақты шеш: дұрыс сөз кубигін таңда' });
    walkTo(s.at(-0.5, 0), 0.4);
    const rows = t.rows, K = Math.max(...rows.map((r) => r[2]));
    const L = Math.max(...rows.map((r) => K - r[2] + r[1].length));
    const B = board(s.at(9.5, 0), s.yawTo + Math.PI, 7.6, 3.8);
    const filled = rows.map(() => false);
    const draw = (cur) => B.draw((x, w, h) => {
      const top = 70, cs = Math.min((w - 140) / (L + 1), (h - top - 30) / rows.length), x0 = 70 + cs;
      x.fillStyle = '#1d2350'; font(x, 40); x.textAlign = 'left'; x.textBaseline = 'middle';
      x.fillText(cur != null ? `${cur + 1}. ${rows[cur][0]}` : t.done || 'Жарайсың!', 30, 36);
      rows.forEach(([clue, ans, ki], r) => {
        const off = K - ki; x.fillStyle = '#1d2350'; font(x, cs * 0.45); x.textAlign = 'right'; x.fillText(String(r + 1), x0 + off * cs - 8, top + r * cs + cs / 2);
        [...ans].forEach((ch, k) => {
          const cx = x0 + (off + k) * cs, cy = top + r * cs, key = off + k === K;
          x.fillStyle = r === cur ? '#fff1b8' : key ? '#cfe3ff' : '#ffffff'; x.fillRect(cx, cy, cs, cs);
          x.lineWidth = 3; x.strokeStyle = key ? '#1c64d8' : '#4aa3c7'; x.strokeRect(cx, cy, cs, cs);
          if (filled[r] || (key && t.showKey)) { x.fillStyle = key ? '#1c3faa' : '#1d2350'; font(x, cs * 0.62); x.textAlign = 'center'; x.fillText(ch, cx + cs / 2, cy + cs / 2 + 2); }
        });
      });
    });
    for (let r = 0; r < rows.length; r++) {
      H.set(`<div class="qbig">${r + 1}. ${E.esc(rows[r][0])}</div><small>Сөз ${r + 1} / ${rows.length}</small>`); draw(r);
      await sayWait(rows[r][0], 6000); if (!live(s)) return;
      const opts = rows[r][3], ord = E.shuffle(opts.map((o, i) => i));
      const ok = await choiceCubes(s, ord.map((i) => opts[i]), ord.indexOf(0), { border: '#1c64d8' }); if (!ok || !live(s)) return;
      filled[r] = true; E.sfx.ok(); draw(r);
    }
    draw(null); W.sparkle(B.obj.position.clone().setY(B.obj.position.y + 3), 0x5aa8ff, 30);
    H.set(`Кілт сөз: <b>${E.esc(t.key)}</b>`);
    await sayWait(t.key.toLowerCase(), 2500); if (live(s)) s.ctx.done();
  };

  // ───── pairs: жұбын тап (тақтайшаны тасып, тұғырға қой) ─────
  TYPES.pairs = async (t, s) => {
    hud({ title: t.title || 'Әр тақтайшаны өз жұбына апар' });
    const n = t.pairs.length, yaw = s.yawTo + Math.PI;
    const who = await Promise.all((t.who || []).map((k) => (MODELS[k] ? W.spawn(k).then((a) => a.obj) : thing(k))));
    if (!live(s)) return;
    const slots = t.pairs.map(([a], i) => {
      const p = s.at(8.5, (i - (n - 1) / 2) * 3);
      const g = grp2(post(0.9, 0x9aa0ae)); placeObj(g, p);
      const head = plate(a, 2.2, 0.8, { bg: '#e3f0ff', border: '#1c64d8', size: 60 }); head.position.copy(p).setY(p.y + 2.5); head.rotation.y = yaw; S.g.add(head);
      if (who[i]) { const wp = s.at(10.3, (i - (n - 1) / 2) * 3); placeObj(who[i], wp); faceTo(who[i], s.at(0, 0)); }
      return { obj: g, p, key: i, snap: p.clone().setY(p.y + 0.95), rot: yaw };
    });
    const pts = scatter(n, 0, 4.5, -5.5, 5.5, [[0, 0, 1.8]]);
    const tokens = E.shuffle(t.pairs.map(([, b], i) => ({ b, i }))).map(({ b, i }, k) => { const o = plate(b, 2, 0.8, { size: 60 }); placeObj(o, s.at(pts[k][0], pts[k][1])); o.rotation.y = yaw; return { obj: o, key: i }; });
    slotGame(s, tokens, slots, { placed: (it) => (it.obj.children[0].position.y = 0.45) });
  };

  // ───── read: 3D кітап ─────
  TYPES.read = async (t, s) => {
    const H = hud({ title: 'Кітапты оқып, сөздерді бас' });
    const yaw = s.yawTo + Math.PI, p = s.at(5.5, 0);
    const words = t.text.split(' ');
    const clean = (w) => w.replace(/[.,—«»!?:;]/g, '').toLowerCase();
    const isT = (w) => (t.find ? t.find.map((f) => f.toLowerCase()).includes(clean(w)) : clean(w).includes(t.has));
    const need = words.filter(isT).length; let got = 0;
    const W2 = 4.6, H2 = 3;
    const tex = canvasTex(1600, Math.round(1600 * H2 / W2), () => {}); const { c, x } = tex.userData;
    const rects = []; const hit = new Set(); const miss = new Set();
    const draw = () => {
      x.fillStyle = '#fbf3df'; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = 'rgba(122,74,38,.12)'; x.fillRect(c.width / 2 - 6, 0, 12, c.height);
      const fs = 50; x.font = `700 ${fs}px "Lora","Georgia",serif`; x.textBaseline = 'top';
      let col = 0, xx = 70, yy = 70; rects.length = 0;
      const colW = c.width / 2 - 120;
      words.forEach((w, i) => {
        const ww = x.measureText(w + ' ').width;
        if (xx + ww > 70 + col * (c.width / 2) + colW) { xx = 70 + col * (c.width / 2); yy += fs * 1.45; }
        if (yy > c.height - 90) { col++; xx = 70 + col * (c.width / 2); yy = 70; }
        if (hit.has(i)) { x.fillStyle = '#ffd23f'; x.fillRect(xx - 6, yy - 6, x.measureText(w).width + 12, fs + 12); }
        if (miss.has(i)) { x.fillStyle = 'rgba(255,79,43,.35)'; x.fillRect(xx - 6, yy - 6, x.measureText(w).width + 12, fs + 12); }
        x.fillStyle = '#2b1a0e'; x.fillText(w, xx, yy); rects.push([xx, yy, x.measureText(w).width, fs]); xx += ww;
      });
      tex.needsUpdate = true;
    };
    draw();
    const book = new T.Group();
    const pageL = new T.Mesh(new T.PlaneGeometry(W2, H2), new T.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    book.add(W.mesh(new T.BoxGeometry(W2 + 0.3, H2 + 0.3, 0.1), W.M(0x7a1f1f), 0, 0, -0.08), pageL);
    book.rotation.x = -0.5; book.position.y = 2.1;
    const stand = grp2(W.mesh(new T.CylinderGeometry(0.12, 0.2, 1.8, 10), W.M(0x5a3214), 0, 0.9, 0), W.mesh(new T.CylinderGeometry(0.6, 0.7, 0.12, 16), W.M(0x5a3214), 0, 0.06, 0), book);
    stand.position.copy(p); stand.rotation.y = yaw; S.g.add(stand);
    W.follow.dist = 9;
    const upd = () => H.set(`Табылды: <b>${got} / ${need}</b>`); upd();
    H.btn(ic('sound') + ' Мәтінді тыңда', 'ghost sm', () => E.guide.say(t.text));
    s.dbg = { rects, words, c, isT, pageL };
    click(pageL, (h) => {
      if (!h || !h.uv) return;
      const px = h.uv.x * c.width, py = (1 - h.uv.y) * c.height;
      const i = rects.findIndex(([a, b, w, hh]) => px >= a - 8 && px <= a + w + 8 && py >= b - 8 && py <= b + hh + 8);
      if (i < 0 || hit.has(i)) return;
      if (isT(words[i])) { hit.add(i); got++; E.sfx.ok(); draw(); upd(); if (got >= need) { good(p); setTimeout(() => live(s) && s.ctx.done(), 700); } }
      else { miss.add(i); draw(); bad(null); setTimeout(() => { miss.delete(i); draw(); }, 700); }
    }, { book: 1 });
  };

  // ───── іске қосу ─────
  // ctx: {st: станция нөмірі, done(), err(), hint()}
  Q.run = (task, ctx) => { const s = begin(task, ctx); TYPES[task.type](task, s).catch((e) => console.error('quest', e)); return end; };
})();
