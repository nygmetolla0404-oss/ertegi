// Интерактивті тапсырмалар қозғалтқышы: тест емес — сүйреу, құрастыру, бояу, бағдарламалау.
(function () {
  const D = window.DATA, { $, $$, h, shuffle, esc } = E;
  const TK = (window.TK = {});

  // ───── ортақ: тасымалданатын тайлдар ─────
  function tile(content, cls = '') { const t = h(`<div class="tile ${cls}"></div>`); t.innerHTML = content; return t; }
  // tile-ді контейнерлер арасында жылжыту: zones() → контейнерлер (ішінде .in болса, соған салынады)
  function movable(t, zones, opt = {}) {
    E.drag(t, {
      zones,
      onDrop(z) { if (opt.drop) return opt.drop(t, z); const target = z.querySelector('.in') || z; if (z.classList.contains('slot') && z.firstElementChild && z.firstElementChild !== t) { opt.tray.append(z.firstElementChild); z.classList.remove('filled'); } target.append(t); if (z.classList.contains('slot')) z.classList.add('filled'); clean(); opt.change && opt.change(); },
      onTap() { if (opt.tap) return opt.tap(t); },
    });
    function clean() { opt.slots && opt.slots().forEach((s) => s.classList.toggle('filled', !!s.querySelector('.tile'))); }
  }
  const slot = (cls = '') => h(`<div class="slot ${cls}"></div>`);
  const flash = (el, ok) => { el.classList.remove('ok', 'bad'); void el.offsetWidth; el.classList.add(ok ? 'ok' : 'bad'); };

  // ───── негізгі рендер ─────
  // api: {done(), err(), hint()}
  TK.render = (task, body, foot, api) => {
    body.innerHTML = ''; foot.innerHTML = '';
    const sk = D.SKILLS[task.sk] || ['', '', '#999'];
    body.append(h(`<span class="sktag" style="background:${sk[2]}">${sk[0]} ${sk[1]}</span>`));
    const q = h(`<div class="task-q"><button class="say" title="Тыңдау">🔊</button><div>${esc(task.say)}</div></div>`);
    q.querySelector('.say').onclick = () => E.guide.say(task.say);
    body.append(q);
    const hintBtn = h(`<button class="btn sm ghost">💡 Кеңес</button>`); hintBtn.onclick = api.hint;
    foot.append(hintBtn);
    const check = h(`<button class="btn gold">✓ Тексеру</button>`);
    const ctx = { body, foot, api, check, task };
    const r = (TYPES[task.type] || TYPES.unknown)(task, ctx);
    if (r && r.check) { foot.append(check); check.onclick = () => { if (r.check()) { E.sfx.ok(); api.done(); } else { E.sfx.bad(); api.err(); } }; }
  };
  TK.hintKey = (t) => 'hint_' + (t.type === 'grid' && t.mode === 'mirror' ? 'mirror' : t.type);

  const TYPES = {};
  TYPES.unknown = () => ({ check: () => true });

  // 1. САНАУ: себетке дәл N зат сал
  TYPES.count = (t, { body }) => {
    const nT = t.n + 2 + (t.others.length ? 0 : 1), nO = t.others.length ? Math.max(2, t.total - t.n) : 0;
    const items = shuffle([...Array(nT).fill(t.item), ...Array.from({ length: nO }, (_, i) => t.others[i % t.others.length])]);
    const tray = h(`<div class="tray"></div>`);
    const bin = h(`<div class="bin big"><h4><span>${t.bin}</span>${esc(t.binLabel)}</h4><div class="counter">0</div><div class="in"></div></div>`);
    const upd = () => { bin.querySelector('.counter').textContent = bin.querySelectorAll('.in .tile').length; };
    items.forEach((e) => {
      const x = tile(e); x.dataset.v = e;
      movable(x, () => [bin, tray], { tray, change: upd, tap: (el) => { (el.parentElement === tray ? bin.querySelector('.in') : tray).append(el); E.sfx.drop(); upd(); } });
      tray.append(x);
    });
    body.append(tray, h(`<div class="bins" style="grid-template-columns:1fr"></div>`)); body.lastChild.append(bin);
    return { check() {
      const got = $$('.in .tile', bin); const ok = got.length === t.n && got.every((g) => g.dataset.v === t.item);
      flash(bin, ok);
      if (!ok) { const wrong = got.filter((g) => g.dataset.v !== t.item); if (wrong.length) { E.toast('Себетте басқа заттар бар!'); wrong.forEach((w) => tray.append(w)); upd(); } else E.toast(`Себетте ${got.length}. Ал керегі — ${t.n}.`); }
      return ok;
    } };
  };

  // 2. СҰРЫПТАУ: себеттерге бөлу
  TYPES.sort = (t, { body }) => {
    const tray = h(`<div class="tray"></div>`);
    const bins = h(`<div class="bins"></div>`);
    const bs = t.bins.map(([l, ic], i) => { const b = h(`<div class="bin" data-i="${i}"><h4><span>${ic}</span>${esc(l)}</h4><div class="in"></div></div>`); bins.append(b); return b; });
    shuffle(t.items).forEach(([e, b]) => {
      const x = tile(e); x.dataset.b = b;
      movable(x, () => [...bs, tray], { tray, tap: (el) => { if (el.parentElement !== tray) { tray.append(el); E.sfx.drop(); } else E.toast('Сүйреп, керек себетке апар'); } });
      tray.append(x);
    });
    body.append(tray, bins);
    return { check() {
      if (tray.children.length) { E.toast('Барлық затты орналастыр!'); flash(tray, false); return false; }
      let ok = true;
      bs.forEach((b, i) => $$('.tile', b).forEach((x) => { if (+x.dataset.b !== i) { ok = false; tray.append(x); } }));
      if (!ok) E.toast('Кейбірі өз орнында емес — қайта қара');
      return ok;
    } };
  };

  // 3. СӘЙКЕСТЕНДІРУ: жағдай ↔ эмоция / жануар ↔ тағам
  TYPES.match = (t, { body }) => {
    const tray = h(`<div class="tray"></div>`);
    const slots = [];
    t.rows.forEach(([pic, txt, ans]) => {
      const s = slot(); s.dataset.a = ans; slots.push(s);
      const r = h(`<div class="match-row"><div class="pic">${pic}</div><div>${esc(txt)}</div></div>`); r.append(s); body.append(r);
    });
    shuffle(t.opts).forEach((o) => {
      const x = tile(o); x.dataset.v = o;
      movable(x, () => [...slots, tray], { tray, slots: () => slots, tap: (el) => { if (el.parentElement !== tray) { tray.append(el); slots.forEach((s) => s.classList.toggle('filled', !!s.querySelector('.tile'))); } else { const s = slots.find((s) => !s.querySelector('.tile')); if (s) { s.append(el); s.classList.add('filled'); E.sfx.drop(); } } } });
      tray.append(x);
    });
    body.append(tray);
    return { check() {
      let ok = true;
      slots.forEach((s) => { const x = s.querySelector('.tile'); const r = x && x.dataset.v === s.dataset.a; s.classList.toggle('right', !!r); s.classList.toggle('wrong', !r); if (!r) { ok = false; if (x) tray.append(x); s.classList.remove('filled'); } });
      setTimeout(() => slots.forEach((s) => s.classList.remove('wrong')), 900);
      return ok;
    } };
  };

  // 4. БУЫНҒА БӨЛУ: әріп аралығын басып, сызық қою
  TYPES.syllable = (t, { body }) => {
    const rows = t.words.map((w) => {
      const parts = w.split('-'), letters = parts.join(''), cuts = new Set(); let p = 0;
      parts.slice(0, -1).forEach((s) => { p += s.length; cuts.add(p); });
      const r = h(`<div class="wordrow"><div class="pic">✂️</div><div class="letters"></div></div>`);
      const L = r.querySelector('.letters');
      [...letters].forEach((ch, i) => {
        if (i > 0) { const g = h(`<button class="gap" data-i="${i}" title="Бөлу"></button>`); g.onclick = () => { g.classList.toggle('cut'); E.sfx.pick(); r.classList.remove('right', 'wrong'); }; L.append(g); }
        L.append(h(`<span class="l">${ch}</span>`));
      });
      body.append(r); return { r, cuts };
    });
    body.append(h(`<p style="font-size:13px;color:var(--muted);margin:6px 0 0">Әріптердің арасын басқанда бөлу сызығы пайда болады. Қайта бассаң — өшеді.</p>`));
    return { check() {
      let ok = true;
      rows.forEach(({ r, cuts }) => { const got = new Set($$('.gap.cut', r).map((g) => +g.dataset.i)); const good = got.size === cuts.size && [...cuts].every((c) => got.has(c)); r.classList.toggle('right', good); r.classList.toggle('wrong', !good); if (!good) ok = false; });
      return ok;
    } };
  };

  // 5. ӘРІП ҚОЮ
  TYPES.letter = (t, { body }) => {
    const tray = h(`<div class="tray"></div>`), slots = [];
    t.words.forEach(([w, a, pic]) => {
      const r = h(`<div class="wordrow"><div class="pic">${pic}</div><div class="letters"></div></div>`);
      const L = r.querySelector('.letters');
      const [pre, post] = w.split('_');
      L.append(h(`<span class="l">${pre}</span>`)); const s = slot(); s.dataset.a = a; s.style.minWidth = '48px'; s.style.height = '52px'; slots.push(s); L.append(s); L.append(h(`<span class="l">${post}</span>`));
      body.append(r);
    });
    shuffle([...t.words.map((w) => w[1]), ...(t.extra || [])]).forEach((l) => {
      const x = tile(l, 'txt'); x.dataset.v = l;
      movable(x, () => [...slots, tray], { tray, slots: () => slots, tap: (el) => { if (el.parentElement !== tray) tray.append(el); else { const s = slots.find((s) => !s.querySelector('.tile')); if (s) s.append(el); } slots.forEach((s) => s.classList.toggle('filled', !!s.querySelector('.tile'))); E.sfx.drop(); } });
      tray.append(x);
    });
    body.append(tray);
    return { check: () => checkSlots(slots, tray) };
  };
  function checkSlots(slots, tray) {
    let ok = true;
    slots.forEach((s) => { const x = s.querySelector('.tile'); const r = x && x.dataset.v === s.dataset.a; s.classList.toggle('right', !!r); s.classList.toggle('wrong', !r); if (!r) { ok = false; if (x) tray.append(x); s.classList.remove('filled'); } });
    setTimeout(() => slots.forEach((s) => s.classList.remove('wrong')), 900);
    return ok;
  }

  // 6. БУЫНДАРДАН СӨЗ ҚҰРАУ
  TYPES.build = (t, { body }) => {
    const tray = h(`<div class="tray"></div>`), slots = []; const all = [];
    t.words.forEach(([w, pic]) => {
      const r = h(`<div class="wordrow"><div class="pic">${pic}</div><div class="letters" style="gap:6px"></div></div>`);
      w.split('-').forEach((s) => { const sl = slot(); sl.dataset.a = s; slots.push(sl); r.querySelector('.letters').append(sl); all.push(s); });
      body.append(r);
    });
    shuffle([...all, ...(t.extra || [])]).forEach((s) => {
      const x = tile(s, 'txt'); x.dataset.v = s;
      movable(x, () => [...slots, tray], { tray, slots: () => slots, tap: (el) => { if (el.parentElement !== tray) tray.append(el); else { const s2 = slots.find((s) => !s.querySelector('.tile')); if (s2) s2.append(el); } slots.forEach((s) => s.classList.toggle('filled', !!s.querySelector('.tile'))); E.sfx.drop(); } });
      tray.append(x);
    });
    body.append(tray);
    return { check: () => checkSlots(slots, tray) };
  };

  // 7. СӨЙЛЕМ ҚҰРАУ
  TYPES.sentence = (t, { body }) => {
    const tray = h(`<div class="tray"></div>`), slots = [];
    const words = [];
    t.sents.forEach((s) => {
      const r = h(`<div class="wordrow" style="flex-wrap:wrap;gap:6px"><div class="pic">💬</div></div>`);
      s.split(' ').forEach((w) => { const sl = slot(); sl.dataset.a = w; sl.style.minWidth = '64px'; slots.push(sl); r.append(sl); words.push(w); });
      body.append(r);
    });
    shuffle(words).forEach((w) => {
      const x = tile(esc(w), 'txt'); x.dataset.v = w; x.style.fontSize = '17px';
      movable(x, () => [...slots, tray], { tray, slots: () => slots, tap: (el) => { if (el.parentElement !== tray) tray.append(el); else { const s2 = slots.find((s) => !s.querySelector('.tile')); if (s2) s2.append(el); } slots.forEach((s) => s.classList.toggle('filled', !!s.querySelector('.tile'))); E.sfx.drop(); } });
      tray.append(x);
    });
    body.append(tray);
    return { check: () => checkSlots(slots, tray) };
  };

  // 8. РЕТТІЛІК: оқиғаларды ретімен қою
  TYPES.sequence = (t, { body }) => {
    const pool = h(`<div class="seq-pool"></div>`), slots = [];
    t.cards.forEach((c, i) => { const r = h(`<div class="seq-slot"><div class="n">${i + 1}</div></div>`); const s = slot(); s.dataset.a = i; slots.push(s); r.append(s); body.append(r); });
    shuffle(t.cards.map((c, i) => [c, i])).forEach(([[e, txt], i]) => {
      const x = tile(`<em>${e}</em><span>${esc(txt)}</span>`, 'card'); x.dataset.v = i;
      movable(x, () => [...slots, pool], { tray: pool, slots: () => slots, tap: (el) => { if (el.parentElement !== pool) pool.append(el); else { const s2 = slots.find((s) => !s.querySelector('.tile')); if (s2) s2.append(el); } slots.forEach((s) => s.classList.toggle('filled', !!s.querySelector('.tile'))); E.sfx.drop(); } });
      pool.append(x);
    });
    body.append(h(`<p style="font-size:13px;color:var(--muted);margin:10px 0 0">Карточкаларды нөмірлі орындарға сүйре (немесе басып қой):</p>`), pool);
    return { check: () => checkSlots(slots, pool) };
  };

  // 9. ЗАҢДЫЛЫҚ: қатарды жалғастыру
  TYPES.pattern = (t, { body }) => {
    const known = t.seq.filter((x) => x !== null);
    let per = 1; for (; per <= known.length; per++) { if (known.every((x, i) => x === known[i % per])) break; }
    const row = h(`<div class="tray" style="background:#fff;border:2px solid var(--line)"></div>`), slots = [];
    t.seq.forEach((x, i) => {
      if (x !== null) row.append(tile(x, 'fixed'));
      else { const s = slot(); s.dataset.a = known[i % per]; s.onclick = () => { s.innerHTML = ''; s.classList.remove('filled', 'right'); }; slots.push(s); row.append(s); }
    });
    row.querySelectorAll('.fixed').forEach((f) => (f.style.cursor = 'default'));
    const pal = h(`<div class="tray"></div>`);
    t.opts.forEach((o) => {
      const x = tile(o);
      const put = (s) => { s.innerHTML = ''; const c = tile(o); c.dataset.v = o; c.style.cursor = 'pointer'; s.append(c); s.classList.add('filled'); s.classList.remove('wrong'); };
      E.drag(x, { clone: true, zones: () => slots, onDrop: put, onTap: () => { const s = slots.find((s) => !s.querySelector('.tile')); if (s) { put(s); E.sfx.drop(); } } });
      pal.append(x);
    });
    body.append(row, h(`<p style="font-size:13px;color:var(--muted);margin:10px 0 4px">Төмендегі суреттерді бос орындарға қой. Қате қойсаң — бос орынды басып өшір.</p>`), pal);
    return { check() {
      let ok = true;
      slots.forEach((s) => { const x = s.querySelector('.tile'); const r = x && x.dataset.v === s.dataset.a; s.classList.toggle('right', !!r); s.classList.toggle('wrong', !r); if (!r) ok = false; });
      return ok;
    } };
  };

  // ───── SVG пішіндері ─────
  const shapeSVG = (type, x, y, w, hh, fill, extra = '') => {
    const cls = `class="shp" ${extra}`;
    switch (type) {
      case 'circle': return `<ellipse ${cls} cx="${x + w / 2}" cy="${y + hh / 2}" rx="${w / 2}" ry="${hh / 2}" fill="${fill}"/>`;
      case 'square': case 'rect': return `<rect ${cls} x="${x}" y="${y}" width="${w}" height="${hh}" rx="3" fill="${fill}"/>`;
      case 'tri': return `<polygon ${cls} points="${x + w / 2},${y} ${x + w},${y + hh} ${x},${y + hh}" fill="${fill}"/>`;
      case 'triR': return `<polygon ${cls} points="${x},${y} ${x + w},${y + hh} ${x},${y + hh}" fill="${fill}"/>`;
      case 'triL': return `<polygon ${cls} points="${x + w},${y} ${x + w},${y + hh} ${x},${y + hh}" fill="${fill}"/>`;
      case 'semi': return `<path ${cls} d="M${x},${y + hh} A${w / 2},${hh} 0 0 1 ${x + w},${y + hh} Z" fill="${fill}"/>`;
      case 'trap': return `<polygon ${cls} points="${x},${y} ${x + w},${y} ${x + w * 0.82},${y + hh} ${x + w * 0.18},${y + hh}" fill="${fill}"/>`;
      case 'star': { const cx = x + w / 2, cy = y + hh / 2, R = w / 2, r = R * 0.45; let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; p += `${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr} `; } return `<polygon ${cls} points="${p}" fill="${fill}"/>`; }
    }
    return '';
  };
  const family = (ty) => (ty === 'triR' || ty === 'triL' ? 'tri' : ty);
  const COLORS = ['#ff7a59', '#3d8bff', '#2bb6a0', '#f4b63f', '#9b5de5', '#ef476f', '#7bc96f'];

  // 10. ПІШІНДЕРДІ ТАБУ
  TYPES.shapes = (t, { body, api }) => {
    const types = ['circle', 'square', 'rect', 'tri', 'star'].filter((x) => x !== t.target);
    const list = shuffle([...Array(t.n).fill(t.target), ...Array.from({ length: t.others }, (_, i) => types[i % types.length])]);
    const cols = 5, rows = Math.ceil(list.length / cols), cw = 400 / cols, chh = 64;
    let svg = `<svg viewBox="0 0 400 ${rows * chh + 10}">`;
    list.forEach((ty, i) => {
      const cx = (i % cols) * cw + 10 + Math.random() * 12, cy = Math.floor(i / cols) * chh + 8 + Math.random() * 6;
      const s = 38 + Math.random() * 10;
      const w = ty === 'rect' ? s * 1.5 : s, hh = ty === 'rect' ? s * 0.65 : s;
      svg += shapeSVG(ty, cx, cy, Math.min(w, cw - 14), hh, COLORS[i % COLORS.length], `data-t="${ty}" stroke="#fff" stroke-width="3"`);
    });
    svg += '</svg>';
    const box = h(`<div class="svgbox"></div>`); box.innerHTML = svg;
    const cnt = h(`<div class="found">Табылды: <b>0</b> / ${t.n}</div>`);
    let found = 0;
    box.querySelectorAll('.shp').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.done) return;
        if (el.dataset.t === t.target) { el.dataset.done = 1; el.setAttribute('stroke', '#1d2350'); el.setAttribute('stroke-width', '5'); el.style.opacity = 0.45; found++; cnt.querySelector('b').textContent = found; E.sfx.ok(); if (found === t.n) setTimeout(api.done, 500); }
        else { E.sfx.bad(); api.err(); el.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 300 }); E.toast('Бұл басқа пішін. Бұрыштарын сана!'); }
      });
    });
    body.append(box, cnt);
  };

  // 11. ҚҰРАСТЫРУ: пішіндерден үй/көпір/қайық
  const MODELS = {
    house: [['square', 85, 105, 130, 115, '#f5d6a0'], ['tri', 70, 35, 160, 70, '#d9534f'], ['rect', 135, 155, 32, 65, '#8a5a33'], ['square', 97, 120, 30, 30, '#8fd3ff'], ['circle', 235, 15, 48, 48, '#ffd23f']],
    bridge: [['rect', 20, 95, 260, 22, '#a0703f'], ['rect', 55, 117, 28, 95, '#7a5a3a'], ['rect', 217, 117, 28, 95, '#7a5a3a'], ['triR', 83, 117, 50, 45, '#c08a4a'], ['triL', 167, 117, 50, 45, '#c08a4a'], ['circle', 240, 15, 44, 44, '#ffd23f']],
    boat: [['trap', 45, 155, 210, 50, '#9b5a2e'], ['rect', 146, 40, 10, 115, '#6b3d1d'], ['triR', 158, 45, 80, 100, '#ffffff'], ['triL', 62, 65, 80, 82, '#ffe0a3'], ['circle', 245, 12, 40, 40, '#ffd23f']],
  };
  TYPES.construct = (t, { body, api }) => {
    const m = MODELS[t.model];
    const box = h(`<div class="svgbox construct"></div>`);
    let svg = `<svg viewBox="0 0 300 225"><rect x="0" y="205" width="300" height="20" fill="#cfe9b8"/>`;
    m.forEach(([ty, x, y, w, hh], i) => { svg += shapeSVG(ty, x, y, w, hh, 'none', `data-i="${i}"`).replace('class="shp"', 'class="slotshape"'); });
    svg += `<g class="placed"></g></svg>`;
    box.innerHTML = svg;
    const S = box.querySelector('svg');
    const slotEls = [...S.querySelectorAll('.slotshape')];
    const tray = h(`<div class="piece-tray"></div>`);
    const extras = ['star', 'circle', 'tri'].filter((x) => !m.some((s) => family(s[0]) === x)).slice(0, 2);
    const pieces = shuffle([...m.map((s, i) => ({ ty: s[0], c: s[5], i })), ...extras.map((ty) => ({ ty, c: '#b8b8c8', i: -1 }))]);
    let left = m.length;
    pieces.forEach((p) => {
      const ty = p.ty, w = ty === 'rect' ? 56 : 48, hh = ty === 'rect' ? 24 : 48;
      const el = h(`<div class="piece"><svg viewBox="0 0 64 64">${shapeSVG(ty, (64 - w) / 2, (64 - hh) / 2, w, hh, p.c === '#ffffff' ? '#f4f4f4' : p.c, 'stroke="#1d2350" stroke-width="2"')}</svg></div>`);
      const zones = () => slotEls.filter((s) => !s.dataset.done);
      E.drag(el, {
        zones,
        onDrop(z) {
          const si = +z.dataset.i, sl = m[si];
          if (family(sl[0]) === family(ty) && (sl[0] === ty || family(ty) === 'tri')) {
            z.dataset.done = 1; z.style.display = 'none';
            S.querySelector('.placed').insertAdjacentHTML('beforeend', shapeSVG(sl[0], sl[1], sl[2], sl[3], sl[4], sl[5], 'stroke="#1d2350" stroke-width="2"'));
            el.classList.add('used'); E.sfx.ok(); left--;
            if (!left) setTimeout(api.done, 500);
          } else { E.sfx.bad(); api.err(); flash(el, false); E.toast('Бұл пішін бұл орынға келмейді'); }
        },
        onTap() { E.toast('Пішінді сүйреп, нүктелі орынға апар'); },
      });
      tray.append(el);
    });
    body.append(box, tray);
  };

  // 12. ТОР: үлгі бойынша салу / айна-симметрия
  function paintGrid(w, hh, opt) {
    const g = h(`<div class="cgrid" style="grid-template-columns:repeat(${w},1fr)"></div>`);
    const cells = [];
    let painting = null;
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const c = document.createElement('i'); c.dataset.x = x; c.dataset.y = y;
      if (opt.init) opt.init(c, x, y);
      cells.push(c); g.append(c);
    }
    const apply = (c) => { if (c.classList.contains('fx')) return; opt.paint(c, painting); };
    g.addEventListener('pointerdown', (e) => { const c = e.target.closest('i'); if (!c || c.classList.contains('fx')) return; e.preventDefault(); painting = opt.mode ? opt.mode(c) : !c.dataset.on; apply(c); E.sfx.pick(); });
    g.addEventListener('pointermove', (e) => { if (painting === null) return; const el = document.elementFromPoint(e.clientX, e.clientY); const c = el && el.closest && el.closest('.cgrid i'); if (c && g.contains(c)) apply(c); });
    addEventListener('pointerup', () => (painting = null));
    return { g, cells };
  }
  TYPES.grid = (t, { body }) => {
    const pat = t.pat, w = pat[0].length, hh = pat.length, col = t.color;
    const on = (c, v) => { c.dataset.on = v ? 1 : ''; c.style.background = v ? col : ''; };
    if (t.mode === 'mirror') {
      const half = w / 2;
      const { g, cells } = paintGrid(w, hh, {
        init: (c, x, y) => { if (x < half) { c.classList.add('fx'); if (pat[y][x] === '#') on(c, true); else c.style.background = '#f6f0e2'; } if (x === half) c.style.borderLeft = '3px solid #ff7a59'; },
        paint: (c, v) => on(c, v),
      });
      g.style.maxWidth = '340px';
      body.append(h(`<p style="font-size:13px;color:var(--muted);margin:0 0 8px">Қызыл сызық — айна. Оң жақтағы торларды басып немесе сүйреп боя.</p>`), g);
      return { check() { const bad = cells.filter((c) => +c.dataset.x >= half && (!!c.dataset.on) !== (pat[c.dataset.y][c.dataset.x] === '#')); flash(g, !bad.length); return !bad.length; } };
    }
    const sample = h(`<div class="cgrid" style="grid-template-columns:repeat(${w},1fr)"></div>`);
    pat.forEach((r) => [...r].forEach((ch) => { const c = document.createElement('i'); c.className = 'fx'; if (ch === '#') c.style.background = col; sample.append(c); }));
    const { g, cells } = paintGrid(w, hh, { paint: (c, v) => on(c, v) });
    const wrap = h(`<div class="gridwrap"><div><h5>Үлгі</h5></div><div><h5>Сенің торың</h5></div></div>`);
    wrap.children[0].append(sample); wrap.children[1].append(g);
    body.append(wrap);
    return { check() { const bad = cells.filter((c) => (!!c.dataset.on) !== (pat[c.dataset.y][c.dataset.x] === '#')); flash(g, !bad.length); return !bad.length; } };
  };

  // 13. МОЗАИКА: сандар бойынша бояу
  TYPES.mosaic = (t, { body }) => {
    const rows = t.rows, w = rows[0].length, hh = rows.length;
    let cur = Object.keys(t.pal)[0];
    const pal = h(`<div class="palette"></div>`);
    Object.entries(t.pal).forEach(([k, [c, name]]) => { const b = h(`<button style="background:${c};color:${k === '3' && c === '#ffffff' ? '#333' : c === '#ffffff' ? '#333' : '#fff'};text-shadow:0 1px 2px rgba(0,0,0,.3)">${k} — ${name}</button>`); if (k === cur) b.classList.add('on'); b.onclick = () => { cur = k; $$('button', pal).forEach((x) => x.classList.remove('on')); b.classList.add('on'); }; pal.append(b); });
    const erase = h(`<button style="background:#fff;color:#333">🧽 Өшіру</button>`); erase.onclick = () => { cur = '0'; $$('button', pal).forEach((x) => x.classList.remove('on')); erase.classList.add('on'); }; pal.append(erase);
    const { g, cells } = paintGrid(w, hh, {
      init: (c, x, y) => { const v = rows[y][x]; c.dataset.a = v; c.textContent = v === '0' ? '' : v; },
      mode: () => cur,
      paint: (c, v) => { c.dataset.on = v === '0' ? '' : v; c.style.background = v === '0' ? '' : t.pal[v][0]; c.style.color = v === '0' ? '' : 'rgba(0,0,0,.25)'; },
    });
    g.style.maxWidth = Math.min(360, w * 40) + 'px';
    body.append(pal, g);
    return { check() {
      const bad = cells.filter((c) => (c.dataset.on || '0') !== c.dataset.a);
      bad.forEach((c) => c.animate([{ outline: '3px solid #ef476f' }, { outline: '0 solid transparent' }], { duration: 1200 }));
      if (bad.length) E.toast(`Тағы ${bad.length} тор дұрыс емес`);
      return !bad.length;
    } };
  };

  // 14. ЖОЛ ТАБУ: командалармен бағдарламалау
  TYPES.path = (t, { body, api, foot }) => {
    const g = t.grid, W = g[0].length, H = g.length;
    let S, G; const walls = new Set();
    g.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'S') S = [x, y]; if (ch === 'G') G = [x, y]; if (ch === '#') walls.add(x + ',' + y); }));
    const grid = h(`<div class="pathgrid" style="grid-template-columns:repeat(${W},1fr);position:relative"></div>`);
    const cells = {};
    let wi = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = document.createElement('i'); cells[x + ',' + y] = c;
      if (walls.has(x + ',' + y)) { c.className = 'w'; c.textContent = t.walls[wi++ % t.walls.length]; }
      if (x === G[0] && y === G[1]) c.textContent = t.goalIcon;
      grid.append(c);
    }
    const hero = h(`<div class="hero">${t.hero}</div>`); grid.append(hero);
    const place = (x, y) => { const c = cells[x + ',' + y]; hero.style.left = c.offsetLeft + c.offsetWidth / 2 - 16 + 'px'; hero.style.top = c.offsetTop + c.offsetHeight / 2 - 20 + 'px'; };
    const prog = h(`<div class="prog"></div>`); const cmds = [];
    const AR = { u: ['⬆️', 0, -1], d: ['⬇️', 0, 1], l: ['⬅️', -1, 0], r: ['➡️', 1, 0] };
    const draw = () => { prog.innerHTML = cmds.length ? cmds.map((c) => `<span>${AR[c][0]}</span>`).join('') : '<small style="color:var(--muted);padding:6px">Бағыттарды басып, жолды құрастыр…</small>'; };
    const arrows = h(`<div class="arrows"></div>`);
    ['l', 'u', 'd', 'r'].forEach((k) => { const b = h(`<button>${AR[k][0]}</button>`); b.onclick = () => { if (cmds.length < 24 && !running) { cmds.push(k); draw(); E.sfx.pick(); } }; arrows.append(b); });
    const back = h(`<button style="background:#ff7a59;box-shadow:0 4px 0 #d65535">⌫</button>`); back.onclick = () => { if (!running) { cmds.pop(); draw(); } }; arrows.append(back);
    let running = false;
    const go = h(`<button class="btn mint">▶ Жүр</button>`);
    go.onclick = async () => {
      if (running || !cmds.length) return; running = true;
      Object.values(cells).forEach((c) => c.classList.remove('trail'));
      let [x, y] = S; place(x, y); await E.sleep(200);
      const spans = $$('span', prog);
      for (let i = 0; i < cmds.length; i++) {
        spans.forEach((s, j) => s.classList.toggle('run', j === i));
        const [, dx, dy] = AR[cmds[i]]; const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || walls.has(nx + ',' + ny)) {
          E.sfx.bad(); hero.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 300 });
          E.toast(nx < 0 || ny < 0 || nx >= W || ny >= H ? 'Тордан шығып кеттік!' : 'Кедергіге соқтық! Жолды өзгерт.');
          api.err(); await E.sleep(700); place(...S); running = false; return;
        }
        x = nx; y = ny; cells[x + ',' + y].classList.add('trail'); place(x, y); E.sfx.step(); await E.sleep(360);
      }
      running = false;
      if (x === G[0] && y === G[1]) { E.sfx.ok(); api.done(); }
      else { E.sfx.bad(); api.err(); E.toast('Мақсатқа әлі жетпедік. Тағы командалар қос!'); }
    };
    body.append(grid, prog, arrows);
    foot.append(go);
    draw(); requestAnimationFrame(() => place(...S)); setTimeout(() => place(...S), 300);
    new ResizeObserver(() => !running && place(...S)).observe(grid);
  };

  // 15. САЛЫСТЫРУ: >, <, =
  TYPES.compare = (t, { body }) => {
    const val = (v) => (typeof v === 'number' ? v : v.includes('*') ? +v.split('*')[1] : Function(`return (${v})`)());
    const show = (v) => (typeof v === 'string' && v.includes('*') ? `<div class="side emo">${v.split('*')[0].repeat(+v.split('*')[1])}</div>` : `<div class="side">${esc(String(v).replace(/\+/g, ' + ').replace(/-/g, ' − '))}</div>`);
    const SG = ['?', '>', '<', '='];
    const rows = t.pairs.map(([a, b]) => {
      const r = h(`<div class="cmp">${show(a)}<button class="sign">?</button>${show(b)}</div>`);
      const btn = r.querySelector('.sign'); let k = 0;
      btn.onclick = () => { k = (k % 3) + 1; btn.textContent = SG[k]; r.classList.remove('right', 'wrong'); E.sfx.pick(); };
      const A = val(a), B = val(b);
      r.ans = A > B ? '>' : A < B ? '<' : '=';
      body.append(r); return r;
    });
    body.append(h(`<p style="font-size:13px;color:var(--muted);margin:6px 0 0">Ортадағы батырманы басқан сайын белгі ауысады: &gt; &lt; =</p>`));
    return { check() { let ok = true; rows.forEach((r) => { const g = r.querySelector('.sign').textContent === r.ans; r.classList.toggle('right', g); r.classList.toggle('wrong', !g); if (!g) ok = false; }); return ok; } };
  };

  // 16. ҚОСЫНДЫ: таразыға/көпірге қою
  TYPES.sum = (t, { body }) => {
    const goal = h(`<div class="goal">Керек: <b>${t.target}</b> ${esc(t.unit)}</div>`);
    const pan = h(`<div class="pan"></div>`);
    const line = h(`<div class="sumline">0</div>`);
    const tray = h(`<div class="tray"></div>`);
    const upd = () => { const v = $$('.tile', pan).map((x) => +x.dataset.v); const s = v.reduce((a, b) => a + b, 0); line.innerHTML = v.length ? `${v.join(' + ')} = <b style="color:${s === t.target ? '#2bb6a0' : s > t.target ? '#ef476f' : 'inherit'}">${s}</b>` : '0'; };
    t.stones.forEach((n) => {
      const x = tile(`<span>${t.icon}</span><small>${n}${t.unit ? ' ' + esc(t.unit) : ''}</small>`, 'stone'); x.dataset.v = n;
      movable(x, () => [pan, tray], { tray, change: upd, tap: (el) => { (el.parentElement === tray ? pan : tray).append(el); E.sfx.drop(); upd(); } });
      tray.append(x);
    });
    const sc = h(`<div class="scale"></div>`); sc.append(pan);
    body.append(goal, sc, line, tray);
    return { check() { const s = $$('.tile', pan).reduce((a, x) => a + +x.dataset.v, 0); if (s !== t.target) E.toast(s > t.target ? 'Артық болып кетті!' : 'Әлі жетпейді!'); flash(pan, s === t.target); return s === t.target; } };
  };

  // 17. ОҚУ: мәтіннен сөз табу
  TYPES.read = (t, { body, api }) => {
    const norm = (w) => w.replace(/[.,—«»!?:;]/g, '').toLowerCase();
    const isT = (w) => (t.has ? norm(w).includes(t.has) : t.find.map((f) => f.toLowerCase()).includes(norm(w)));
    const words = t.text.split(/\s+/);
    const need = words.filter((w) => norm(w) && isT(w)).length;
    const box = h(`<div class="readtxt"></div>`);
    const cnt = h(`<div class="found">Табылды: <b>0</b> / ${need}</div>`);
    const listen = h(`<button class="btn sm ghost" style="margin-bottom:10px">🔊 Мәтінді тыңдау</button>`);
    listen.onclick = () => E.guide.say(t.text.length < 400 ? t.text : t.say);
    let got = 0;
    words.forEach((w) => {
      const s = h(`<span class="w">${esc(w)}</span>`);
      s.onclick = () => {
        if (s.classList.contains('hit') || !norm(w)) return;
        if (isT(w)) { s.classList.add('hit'); got++; cnt.querySelector('b').textContent = got; E.sfx.ok(); if (got === need) setTimeout(api.done, 500); }
        else { s.classList.add('miss'); E.sfx.bad(); api.err(); setTimeout(() => s.classList.remove('miss'), 600); }
      };
      box.append(s, ' ');
    });
    body.append(listen, box, cnt);
  };
})();
