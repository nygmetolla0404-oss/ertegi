// Қосымша логикасы: экрандар, тіркелу → жеке траектория, ертегі миссиялары, сандық, беттер.
(function () {
  const D = window.DATA, { $, $$, h, esc, shuffle } = E;
  const ST = E.store;
  let screen = 'title';
  const QBY = Object.fromEntries(D.QUESTIONS.map((q) => [q.id, q]));
  const optOf = (qid, v) => (QBY[qid].opts.find((o) => o[2] === v) || ['', '', v]);
  // Сурет кілті → HTML: thumb:<x> — 3D суреті, face:<x> — эмоция беті, басқасы — SVG белгіше
  const PALFIX = { '🐱': 'cat', '🐶': 'dog', '🐴': 'colt', '🦅': 'eagle', '🐰': 'hare' };
  const pic = (k, cls = '') => !k ? '' : k.startsWith('thumb:') ? `<img class="thumb ${cls}" src="assets/img/thumb/${k.slice(6)}.jpg" alt="">` : k.startsWith('face:') ? FACE_SVG(k.slice(5)) : FACE_KEYS.includes(k) ? FACE_SVG(k) : ic(k, cls);
  const palPic = (p) => pic('thumb:pal_' + (PALFIX[p.answers.pal] || p.answers.pal), 'av-img');
  E.pic = pic;

  // ───── экран ауыстыру ─────
  function go(name, arg) {
    if (name === 'route' && !ST.me) name = 'reg';
    if ((name === 'chest') && !ST.me) name = 'reg';
    screen = name;
    document.body.className = 'm-' + name;
    $$('#dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === name));
    $('#modal').hidden = true;
    if (name !== 'tale') { W.setPanel(0); window.Q && Q.stop(); W.onHeroMove = null; }
    ({ title: showTitle, reg: showReg, route: showRoute, map: showMap, tale: () => showTale(arg), chest: showChest, idea: showIdea, author: showAuthor, teacher: showTeacher, book: showBook }[name] || (() => {}))(arg);
  }
  E.go = go;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { E.guide.stop(); go(b.dataset.go); } });

  // ───── профиль, прогресс ─────
  const prog = (p, id) => (p.progress[id] = p.progress[id] || { lv: [null, null, null, null] });
  const lvDone = (p, id) => prog(p, id).lv.filter((x) => x != null).length;
  const taleDone = (p, id) => lvDone(p, id) === 4;
  // ── Бағалау: әр тапсырма 1–3 жұлдыз = 1–3 балл. Пайыз → 5 балдық баға (85/65/40 шегі)
  const MARK_TXT = { 5: 'өте жақсы', 4: 'жақсы', 3: 'қанағаттанарлық', 2: 'әлі жаттығу керек' };
  const markOf = (pc) => (pc >= 85 ? 5 : pc >= 65 ? 4 : pc >= 40 ? 3 : 2);
  function gradeOf(p, id) {
    const t = E.tale(id), g = p && p.progress && p.progress[id]; if (!t || !g) return null;
    let sc = 0, mx = 0, n = 0; const rows = [];
    t.levels.forEach((L, i) => { const st = g.lv[i]; if (st == null) return; n++; L.tasks.forEach((k, j) => { const v = (g.ts && g.ts[i + '_' + j]) || st; sc += v; mx += 3; rows.push({ lv: i, L, k, v }); }); });
    if (!mx) return null;
    const pc = Math.round((sc / mx) * 100);
    return { sc, mx, pc, mark: markOf(pc), n, full: n === 4, rows };
  }
  const totalStars = (p) => Object.values(p.progress).reduce((a, g) => a + g.lv.reduce((x, y) => x + (y || 0), 0), 0);
  const nextTale = (p) => p.route.find((id) => !taleDone(p, id)) || null;
  const assist = (p, lv) => p && (p.answers.pace === 'slow' || p.answers.pace === 'pair' || ['tired', 'sad'].includes(p.answers.mood) || (p.grade === 2 && lv >= 2) || (p.grade === 3 && lv >= 3));

  function buildRoute(ans) {
    const cnt = (tl) => tl.levels.reduce((a, l) => a + l.tasks.filter((k) => k.sk === ans.like).length, 0);
    const rest = D.TALES.filter((t) => t.id !== ans.place).map((t, i) => [t, cnt(t), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0].id);
    return [ans.place, ...rest];
  }

  // ───── ТИТУЛ ─────
  function showTitle() {
    W.showMap({ title: true });
    const me = ST.me;
    const btn = $('#btnStart');
    btn.innerHTML = me ? `${ic('play')} Жалғастыру: ${esc(me.name)}` : `${ic('play')} Саяхатты бастау`;
    btn.onclick = () => { E.guide.stop(); go(me ? 'map' : 'reg'); };
    let alt = $('#btnNew');
    if (me && !alt) { alt = h(`<button class="btn big ghost" id="btnNew">＋ Жаңа ойыншы</button>`); alt.onclick = () => { ST.cur = null; go('reg'); }; $('.t-btns').append(alt); }
    if (!me && alt) alt.remove();
    if (started) E.guide.say(me ? ['welcome_back'] : ['welcome1', 'welcome2', 'welcome3']);
  }

  // ───── ТІРКЕЛУ: аты, сыныбы + 6 сұрақ ─────
  let reg = null;
  function showReg() {
    reg = { step: 0, name: '', grade: null, ans: {} };
    W.showMap({ title: true });
    renderReg();
  }
  function renderReg() {
    const steps = 1 + D.QUESTIONS.length;
    $('#regSteps').innerHTML = Array.from({ length: steps }, (_, i) => `<i class="${i < reg.step ? 'on' : i === reg.step ? 'cur' : ''}"></i>`).join('');
    const B = $('#regBody'); B.innerHTML = '';
    $('#regBack').style.visibility = reg.step ? 'visible' : 'hidden';
    const next = $('#regNext');
    next.innerHTML = reg.step === steps - 1 ? `${ic('route')} Маршрутымды жаса` : `Келесі ${ic('right')}`;
    if (reg.step === 0) {
      B.append(h(`<div><h2>Танысайық!</h2><p class="lead">Мен — Алдармын. Ал сенің атың кім?</p></div>`));
      const inp = h(`<input class="inp" placeholder="Атың..." maxlength="30">`); inp.value = reg.name;
      inp.oninput = () => { reg.name = inp.value.trim(); valid(); };
      B.append(inp, h(`<span class="lbl">Қай сыныпта оқисың?</span>`));
      const gr = h(`<div class="grades"></div>`);
      [2, 3, 4].forEach((g) => { const b = h(`<button class="opt ${reg.grade === g ? 'on' : ''}"><b>${g}</b>сынып</button>`); b.onclick = () => { reg.grade = g; $$('.opt', gr).forEach((x) => x.classList.remove('on')); b.classList.add('on'); valid(); }; gr.append(b); });
      B.append(gr);
      const cc = h(`<label class="lbl cls-in">Сынып коды <small>(мұғалім берсе)</small><input class="inp" placeholder="ABC123" maxlength="8" style="text-transform:uppercase;max-width:220px"></label>`);
      const ci = cc.querySelector('input'); ci.value = reg.cls || ''; ci.oninput = () => (reg.cls = CLOUD.norm(ci.value));
      B.append(cc);
      const rc = h(`<div class="restore"><span class="lbl">Бұрын ойнадың ба? <small>Жеке кодыңмен кір — жолың сақталған</small></span><div class="row"><input class="inp" placeholder="Жеке код" maxlength="8" style="text-transform:uppercase;max-width:200px"><button class="btn ghost" type="button">${ic('check')} Кіру</button></div><small class="err"></small></div>`);
      const ri = rc.querySelector('input'), rb = rc.querySelector('button'), re = rc.querySelector('.err');
      rb.onclick = async () => {
        const key = CLOUD.norm(ri.value); if (key.length < 6) { re.textContent = 'Код 6 таңбадан тұрады.'; return; }
        rb.disabled = true; re.textContent = 'Іздеп жатырмын…';
        const o = await CLOUD.getLearner(key).catch(() => undefined); rb.disabled = false;
        if (o === undefined) { re.textContent = 'Интернет жоқ сияқты — кейін қайталап көр.'; return; }
        if (!o) { re.textContent = 'Мұндай код табылмады.'; return; }
        const p = { id: o.id || 'p' + Date.now().toString(36), key, name: o.name, grade: o.grade, answers: o.answers, route: o.route, progress: o.progress || {}, skills: o.skills || {}, types: o.types || {}, moods: o.moods || {}, cls: o.cls || undefined, clsName: o.clsName || undefined, created: o.created };
        ST.s.profiles = ST.s.profiles.filter((x) => x.key !== key && x.id !== p.id); ST.s.profiles.push(p); ST.cur = p.id; ST.save();
        E.sfx.win(); E.toast(`Қош келдің, ${p.name}! Жолың қалпына келді.`); go('route');
      };
      B.append(rc);
      setTimeout(() => inp.focus(), 50);
      E.guide.say('reg_intro');
    } else {
      const q = D.QUESTIONS[reg.step - 1];
      B.append(h(`<div><h2>${esc(q.say)}</h2><p class="lead">Өзіңе ұнайтынын таңда — мұнда дұрыс не бұрыс жауап жоқ.</p></div>`));
      const o = h(`<div class="opts"></div>`);
      q.opts.forEach(([e, l, v]) => { const b = h(`<button class="opt ${reg.ans[q.id] === v ? 'on' : ''}"><b class="pic">${pic(e)}</b>${esc(l)}</button>`); b.onclick = () => { reg.ans[q.id] = v; $$('.opt', o).forEach((x) => x.classList.remove('on')); b.classList.add('on'); E.sfx.pick(); valid(); if (q.id === 'mood') E.guide.say('mood_' + v); }; o.append(b); });
      B.append(o);
      E.guide.say(q.say);
    }
    function valid() { next.disabled = reg.step === 0 ? !(reg.name && reg.grade) : !reg.ans[D.QUESTIONS[reg.step - 1].id]; }
    valid();
  }
  $('#regBack').onclick = () => { if (reg.step) { reg.step--; renderReg(); } };
  $('#regNext').onclick = () => {
    const steps = 1 + D.QUESTIONS.length;
    if (reg.step < steps - 1) { reg.step++; renderReg(); return; }
    const p = { id: 'p' + Date.now().toString(36), name: reg.name, grade: reg.grade, answers: reg.ans, route: buildRoute(reg.ans), progress: {}, moods: {}, created: new Date().toISOString() };
    p.key = CLOUD.newKey();
    ST.s.profiles.push(p); ST.cur = p.id; ST.save(); CLOUD.sync(p);
    if (reg.cls) CLOUD.getClass(reg.cls).then((c) => { if (c) { p.cls = c.code; p.clsName = c.name; ST.save(); CLOUD.sync(p); } else E.toast('Сынып коды табылмады — кейін «Менің жолым» бетінде енгізуге болады'); }).catch(() => {});
    E.confetti(40); E.sfx.win();
    go('route', true);
  };

  // ───── МЕНІҢ МАРШРУТЫМ ─────
  function showRoute(fresh) {
    const p = ST.me;
    if (p && p.route) { const miss = D.TALES.map((t) => t.id).filter((id) => !p.route.includes(id)); if (miss.length) { p.route.push(...miss); ST.save(); } }
    W.showMap({ title: true });
    const A = p.answers, sk = D.SKILLS[A.like];
    const pace = { slow: 'Асықпай, кеңестермен орындайсың — әр тапсырмада көмек кеңесі көрініп тұрады.', fast: 'Өзің, жылдам орындайсың — кеңестер тек сұрағанда ғана шығады.', pair: 'Досыңмен бірге орындайсың — әр деңгейде кезектесіп жұмыс істеуге кеңес беріледі.' }[A.pace];
    const nx = nextTale(p);
    const body = $('#routeBody');
    body.innerHTML = `<div class="pg-in">
      <div class="card route-hero"><div class="av">${palPic(p)}</div><div style="flex:1;min-width:240px">
        <small class="chip">${ic('route')} Жеке траектория · ${p.grade}-сынып</small>
        <h2>${esc(p.name)}, сенің маршрутың!</h2>
        <div class="badges"><span class="chip">${ic(optOf('trait', A.trait)[0])} ${optOf('trait', A.trait)[1]}</span><span class="chip">${ic(sk[0])} Күшті жағы: ${sk[1]}</span><span class="chip">${pic(optOf('mood', A.mood)[0])} ${optOf('mood', A.mood)[1]}</span><span class="chip">${ic(optOf('pace', A.pace)[0])} ${optOf('pace', A.pace)[1]}</span><span class="chip">${ic('star')} ${totalStars(p)}</span></div>
        <div class="why">Маршрут <b>«${esc(E.tale(A.place).title)}»</b> ертегісінен басталады, себебі саған <b>${esc(optOf('place', A.place)[1].toLowerCase())}</b> ұнайды. Одан кейін <b>${sk[1].toLowerCase()}</b> тапсырмалары көп ертегілер тұр. ${pace}</div>
      </div><div style="display:flex;flex-direction:column;gap:10px">${nx ? `<button class="btn big gold" id="rGo">${ic('play')} ${esc(E.tale(nx).title)}</button>` : `<button class="btn big gold" id="rCert">${ic('trophy')} Сертификат</button>`}<button class="btn ghost" data-go="map">${ic('map')} Ертегілер картасы</button></div></div>
      <div class="sec-h">${ic('map')} Ертегілер реті</div>
      <div class="route-list">${p.route.map((id, i) => { const t = E.tale(id), d = lvDone(p, id); const sks = [...new Set(t.levels.flatMap((l) => l.tasks.map((k) => k.sk)))]; return `<div class="rt ${id === nx ? 'next' : ''}" data-tale="${id}"><span class="n">${i + 1}</span><div class="e" style="color:${t.color}">${ic(d === 4 ? 'medal' : 'door')}</div><b>${esc(t.title)}</b><small>${esc(t.place)} · ${d}/4 деңгей</small><div class="sk">${sks.map((s) => `<span style="background:${D.SKILLS[s][2]}">${ic(D.SKILLS[s][0])}</span>`).join('')}</div><div class="bar"><i style="width:${d * 25}%"></i></div></div>`; }).join('')}</div>
    </div>`;
    $$('.rt', body).forEach((el) => (el.onclick = () => go('tale', el.dataset.tale)));
    // ── Жеке кабинет: дағдылар + сынып + мұғалім тапсырмасы
    const inn = $('.pg-in', body), sk2 = Object.keys(D.SKILLS).map((k) => ({ k, v: pct((p.skills || {})[k]) }));
    inn.insertAdjacentHTML('beforeend', `<div class="sec-h">${ic('chart')} Менің дағдыларым</div>
      <div class="bars">${sk2.map(({ k, v }) => `<div class="bar"><span>${ic(D.SKILLS[k][0])} ${D.SKILLS[k][1]}</span><i><b class="${lvl(v)}" style="width:${v || 0}%"></b></i><em>${v == null ? 'әлі жоқ' : v >= 80 ? 'керемет' : v >= 60 ? 'жақсы' : 'жаттығайық'}</em></div>`).join('')}</div>
      <div class="sec-h">${ic('trophy')} Менің бағаларым</div><div class="card" id="myGrades">${gradesTable(p)}<p class="muted" style="margin:8px 0 0">Әр тапсырма: қатесіз — 3 жұлдыз, 1–2 қате — 2, көп қате — 1. Балл пайызға айналып, 5 балдық бағаға ауыстырылады (85% → «5», 65% → «4», 40% → «3»).</p></div>
      <div class="sec-h">${ic('school')} Менің сыныбым</div><div id="myCls" class="card cls-card"></div>
      <div class="sec-h">${ic('lock')} Менің жеке кодым</div><div class="card cls-card" id="myKey"><p>Жеке кодың: <b class="key-code">${esc(p.key || '…')}</b></p><p class="muted">Бұл кодты жазып ал. Басқа компьютерде «Тіркелу» бетінде осы кодпен кірсең, бүкіл жолың мен жұлдыздарың қайта ашылады.</p><p class="muted" id="kSt"></p></div>`);
    if (p.id !== 'demo') { const kSt = $('#kSt'); if (!p.key) p.key = CLOUD.newKey(), ST.save(); $('#myKey .key-code').textContent = p.key; CLOUD.pushLearner(p).then(() => { kSt.innerHTML = ic('check') + ' Бұлтта сақталды'; ST.save(); }).catch(() => { kSt.textContent = 'Интернет жоқ — кейін автоматты түрде сақталады.'; }); }
    $$('[data-gs]', body).forEach((b) => (b.onclick = () => gradeSheet(p, b.dataset.gs)));
    const mc = $('#myCls');
    const joinUI = (msg) => { mc.innerHTML = `<p>${msg || 'Мұғалім сынып кодын берсе, осында енгіз — нәтижелерің мұғалімге көрінеді.'}</p><div class="row"><input class="inp" id="jc" placeholder="ABC123" maxlength="8" style="text-transform:uppercase;max-width:200px"><button class="btn gold" id="jb">${ic('check')} Қосылу</button></div>`;
      $('#jb').onclick = async () => { const c = await CLOUD.getClass($('#jc').value).catch(() => undefined); if (c === undefined) return joinUI('Интернет жоқ сияқты — кейін қайталап көр.'); if (!c) return joinUI('Мұндай код табылмады. Мұғалімнен қайта сұра.'); p.cls = c.code; p.clsName = c.name; ST.save(); CLOUD.sync(p); E.sfx.win(); showRoute(); }; };
    if (!p.cls) joinUI();
    else {
      mc.innerHTML = `<p><b>${esc(p.clsName || p.cls)}</b> · код ${p.cls}</p><p class="muted">Мұғалім тапсырмасы жүктеліп жатыр…</p>`;
      CLOUD.getClass(p.cls).then((c) => {
        if (!c || screen !== 'route') return; const A = c.data || {};
        const items = (A.assigned || []).map((id) => { const t = E.tale(id); return t ? `<button class="asg ${taleDone(p, id) ? 'done' : ''}" data-tale="${id}"><i style="background:${t.color}"></i>${esc(t.title)}${taleDone(p, id) ? ' ' + ic('check') : ''}</button>` : ''; }).join('') + (A.book ? `<button class="asg bk" data-go="book">${ic('book')} 3D кітап: «${BOOK.title}»</button>` : '');
        mc.innerHTML = `<p><b>${esc(c.name)}</b>${c.teacher ? ' · ' + esc(c.teacher) : ''}</p>${items ? `<div class="sec-s">${ic('flag')} Мұғалім тапсырмасы</div><div class="asgs">${items}</div>` : '<p class="muted">Мұғалім әзірге тапсырма бермеді.</p>'}`;
        $$('.asg[data-tale]', mc).forEach((b) => (b.onclick = () => go('tale', b.dataset.tale)));
        CLOUD.sync(p);
      }).catch(() => { const m = mc.querySelector('.muted'); if (m) m.textContent = 'Интернет жоқ — нәтижелер кейін жіберіледі.'; });
    }
    const g = $('#rGo'); if (g) g.onclick = () => go('tale', nx);
    const c = $('#rCert'); if (c) c.onclick = cert;
    E.guide.say(fresh ? 'reg_done' : 'map_hello');
  }

  // ───── 3D КАРТА ─────
  function showMap(focusId) {
    const p = ST.me;
    const nx = p && nextTale(p);
    W.showMap({ route: p ? p.route : undefined, showNums: !!p, done: p ? Object.fromEntries(D.TALES.map((t) => [t.id, taleDone(p, t.id)])) : {}, next: nx, focus: typeof focusId === 'string' ? focusId : nx, onPin: (id) => go('tale', id) });
    $('#mapWho').innerHTML = p ? `<div class="av">${palPic(p)}</div><div><b>${esc(p.name)}</b><small>${p.grade}-сынып · ${optOf('trait', p.answers.trait)[1]}</small></div>` : `<div class="av">${ic('author')}</div><div><b>Қонақ</b><small>Тіркеліп, маршрут ал!</small></div>`;
    $('#mapWho').onclick = () => go(p ? 'route' : 'reg');
    $('#mapStars').innerHTML = p ? `${ic('star')} ${totalStars(p)} · ${ic('gift')} ${D.TALES.filter((t) => taleDone(p, t.id)).length}/${D.TALES.length}` : `${ic('star')} 0`;
    E.guide.say('map_hello');
  }

  // ───── ЕРТЕГІ ─────
  let cur = null; // {tale, lv, ti, errs, stars[]}
  function showTale(id) {
    const p = ST.me, tl = E.tale(id);
    if (!p) { E.toast('Алдымен тіркеліп, маршрутыңды ал!'); return go('reg'); }
    const g = prog(p, id);
    const first = g.lv.findIndex((x) => x == null);
    const complete = first === -1;
    cur = { tale: tl, lv: complete ? 3 : first, ti: 0, errs: 0, taskStars: [] };
    W.setPanel(0);
    $('#worldLoad').hidden = false;
    const myTale = cur;
    W.showTale(tl, { level: cur.lv, done: g.lv.map((x) => x != null), complete, pal: PALFIX[p.answers.pal] || p.answers.pal, onStation: (i) => (cur && i === cur.lv && cur.armed ? goStation(i) : openLevel(i)), ready: () => {
      if (cur !== myTale) return;
      $('#worldLoad').hidden = true; cur.ready = true;
      W.onHeroMove = heroMoved;
      if (cur.pending != null) { const k = cur.pending; cur.pending = null; arriveCheck(k); }
    } });
    $('#panel').style.setProperty('--tc', tl.color);
    $('#tTitle').textContent = tl.title; $('#tPlace').textContent = tl.place + ' · ' + tl.reward[1];
    dots();
    if (complete) return panelDone();
    if (first === 0) panelIntro(); else openLevel(first, true);
  }
  function dots() {
    const p = ST.me, g = prog(p, cur.tale.id), first = g.lv.findIndex((x) => x == null);
    $('#lvDots').innerHTML = g.lv.map((s, i) => `<button data-l="${i}" class="${s != null ? 'done' : ''} ${i === cur.lv ? 'cur' : ''} ${first !== -1 && i > first ? 'lock' : ''}">${i + 1}${s != null ? ' ' + ic('star').repeat(s) : ''}</button>`).join('');
    $$('#lvDots button').forEach((b) => (b.onclick = () => openLevel(+b.dataset.l)));
  }
  function head(num, sub, title) { $('#pNum').innerHTML = num; $('#pSub').textContent = sub; $('#pTitle').textContent = title; $('#panel').classList.remove('fold'); }
  $('#panel header').onclick = () => $('#panel').classList.toggle('fold');
  // Экран ортасындағы үлкен карточка: бір сөйлем + бір үлкен батырма (балаға түсінікті)
  function card({ icon, kicker, title, text, btn, onGo, say }) {
    $('#panel').classList.add('fold');
    modal(`<div class="card-ic">${icon}</div>${kicker ? `<div class="card-k">${kicker}</div>` : ''}<h2>${esc(title)}</h2>${text ? `<p class="card-t">${esc(text)}</p>` : ''}
      <div class="mbtns"><button class="btn ghost" id="cSay" title="Тыңдау">${ic('sound')}</button><button class="btn gold card-go" id="mGo">${btn} ${ic('right')}</button></div>`);
    $('#modal .mbox').classList.add('card');
    $('#cSay').onclick = () => E.guide.say(say || text || title);
    $('#mGo').onclick = () => { closeModal(); onGo(); };
  }
  $('#hudAll').onclick = () => { const on = document.body.classList.toggle('hud-min'); $('#hudAll span').textContent = on ? 'Ашу' : 'Жию'; };
  $('#taleBack').onclick = () => { E.guide.stop(); go('map', cur && cur.tale.id); };

  function panelIntro() {
    const tl = cur.tale;
    head(ic('book'), 'Ертегіге кіріспе', tl.title);
    $('#pBody').innerHTML = `<div class="story">${esc(tl.intro)}</div>
      <p style="font-size:14px;color:var(--ink2);margin:14px 0 0">${ic('target')} <b>Миссия:</b> төрт деңгейден өтіп, жолдағы кедергілерді жойып, <b>${esc(tl.reward[1])}</b> сыйлығын ал!</p>`;
    $('#pFoot').innerHTML = ''; const b = h(`<button class="btn gold" style="margin-left:auto">Миссияны бастау ${ic('right')}</button>`); b.onclick = () => { openLevel(0); }; $('#pFoot').append(b);
    teacher(`<b>Ертегі:</b> «${esc(tl.title)}». Оқушы мәтінді тыңдайды және оқиды; кейін 4 деңгейлі миссия: деңгейлер біртіндеп күрделенеді (жылыну → 2 → 3 → 4-сынып).`);
    E.guide.say(tl.intro);
    openLevel(0, false, true);
  }
  function openLevel(i, fromResume, queued) {
    const p = ST.me, g = prog(p, cur.tale.id), first = g.lv.findIndex((x) => x == null);
    if (first !== -1 && i > first) { E.toast('Алдымен алдыңғы деңгейді аяқта'); return; }
    const moveHero = i !== cur.lv;
    if (first !== -1 && i < first) {}
    window.Q && Q.stop();
    cur.lv = i; cur.ti = 0; cur.errs = 0; cur.taskStars = []; cur.inTask = false; cur.armed = true;
    dots(); W.markStation(i);
    const L = cur.tale.levels[i];
    head(i + 1, `${i + 1}-деңгей · ${D.LEVEL_NAMES[i]}`, L.t);
    $('#pBody').innerHTML = `<div class="story">${esc(L.story)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${L.tasks.map((k, j) => { const s = D.SKILLS[k.sk]; return `<span class="chip" style="background:${s[2]};color:#fff">${j + 1}. ${s[0]} ${s[1]}</span>`; }).join('')}</div>
      ${p.answers.pace === 'pair' ? `<p class="chip" style="margin-top:12px">${ic('users')} ${D.LINES.pair_tip}</p>` : ''}`;
    $('#pFoot').innerHTML = '';
    const rd = h(`<button class="btn sm ghost">${ic('sound')} Қайта тыңдау</button>`); rd.onclick = () => E.guide.say(L.story);
    const b = h(`<button class="btn gold">${walkSelf ? ic('joystick') + ' Станцияға өзім барамын' : ic('walk') + ' Станцияға бару'}</button>`); b.onclick = () => goStation(i, true);
    $('#pFoot').append(rd, b);
    teacher(levelNote(L, i));
    $('#panel').classList.add('fold');
    E.guide[queued ? 'queue' : 'say'](L.story);
    E.guide.queue('find_flag');
    banner(`${ic('flag')} <b>${i + 1}-деңгей:</b> ${esc(L.t)} — жарқыраған жалаушаны тап`);
  }
  // Ойынды бөгемейтін жоғарғы жолақ (терезе емес)
  function banner(html, ms = 4200) {
    let b = $('#banner'); if (!b) { b = h('<div id="banner"></div>'); document.body.append(b); }
    b.innerHTML = html; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('on'), ms);
  }
  function levelNote(L, i) {
    const names = { count: 'санау, сан мен заттың сәйкестігі', sort: 'топтастыру, жіктеу', match: 'сәйкестендіру, эмпатия', syllable: 'сөзді буынға бөлу', letter: 'дыбыс-әріп талдауы', build: 'бөлшектерден құрастыру, кеңістіктік ойлау', order: 'оқиғаның реттілігі, мазмұндау', feel: 'эмоцияны тану, эмпатия', paint: 'үлгі бойынша кілем өрнегін салу, симметрия', sentence: 'сөйлем құрау, сөз тәртібі', sequence: 'оқиғаның реттілігі, мазмұндау', pattern: 'заңдылықты табу', shapes: 'геометриялық пішіндерді тану', construct: 'пішіндерден құрастыру, кеңістіктік ойлау', grid: 'үлгі бойынша салу / симметрия', mosaic: 'сан бойынша бояу, назар', path: 'алгоритм құру (бағдарламалау негіздері)', compare: 'сандарды салыстыру', sum: 'қосу, құрам', read: 'мәнерлеп оқу, мәтіннен ақпарат табу', collect: 'санап жинау (әлемде)', give: 'қажеттілікті түсіну, сәйкестендіру (әлемде)', drum: 'буынды аспаппен ырғақтап бөлу', letters: 'әріп жәшіктерінен сөз құрау', hunt: 'айналадан пішінге ұқсас заттарды табу', carrysum: 'тасып қосу, сан құрамы', program: 'алгоритм құру, 3D торда жүру' };
    return `<b>${i + 1}-деңгей (${D.LEVEL_NAMES[i]}).</b> Мақсаты: ${L.tasks.map((k) => `${D.SKILLS[k.sk][1]} — ${names[k.type]}`).join('; ')}. Бағалау: қатесіз — 3 жұлдыз, 1–2 қате — 2 жұлдыз, одан көп — 1 жұлдыз. ${i < 2 ? 'Жеңілдетілген деңгей: көрнекі, ойын түрінде.' : 'Күрделі деңгей: өз бетінше ойлау, талдау.'}`;
  }
  function teacher(html) { $('#pTeacher div').innerHTML = html; }

  function openTask(j) {
    const L = cur.tale.levels[cur.lv], t = L.tasks[j];
    cur.ti = j; cur.errs = 0;
    head(cur.lv + 1, `${cur.lv + 1}-деңгей · тапсырма ${j + 1}/${L.tasks.length}`, L.t);
    const body = $('#pBody'), foot = $('#pFoot');
    cur.inTask = true; cur.armed = false;
    const api = {
      done: () => taskDone(),
      err: () => { cur.errs++; if (cur.errs === 2) hint(); else if (cur.errs < 2) E.guide.say(E.pick(['try1', 'try2', 'try3'])); },
      hint: () => hint(),
    };
    window.Q && Q.stop();
    if (Q.isWorld(t)) {
      document.body.classList.add('qworld');
      const sk = D.SKILLS[t.sk];
      body.innerHTML = `<span class="sktag" style="background:${sk[2]}">${ic(sk[0])} ${sk[1]}</span><div class="task-q"><button class="say" title="Тыңдау">${ic('sound')}</button><div>${esc(t.say)}</div></div>
`;
      body.querySelector('.say').onclick = () => E.guide.say(t.say);
      foot.innerHTML = ''; const hb = h(`<button class="btn sm ghost">${ic('hint')} Кеңес</button>`); hb.onclick = hint; foot.append(hb);
      $('#panel').classList.add('fold');
      Q.run(t, Object.assign({ st: cur.lv }, api));
    } else console.warn('unknown task type', t.type);
    const pr = h(`<div class="tprog">${L.tasks.map((_, k) => `<i class="${k < j ? 'on' : k === j ? 'cur' : ''}"></i>`).join('')}</div>`);
    foot.prepend(pr);
    body.scrollTop = 0;
    E.guide.queue(t.say);
  }
  function hint() { const t = cur.tale.levels[cur.lv].tasks[cur.ti]; const k = D.LINES['hint_' + t.type] ? 'hint_' + t.type : 'try2'; E.guide.say(k); }

  // ───── жүру: өзім / авто жол ─────
  let walkSelf = localStorage.getItem('ertegi-walk') === 'self';
  function setWalk(self) {
    walkSelf = self; localStorage.setItem('ertegi-walk', self ? 'self' : 'auto');
    $('#wmSelf').classList.toggle('on', self); $('#wmAuto').classList.toggle('on', !self);
    document.body.classList.toggle('walkself', self);
  }
  function goStation(i, user) {
    if (!cur) return;
    if (!cur.ready) { cur.pending = i; return; }
    if (walkSelf && user) { E.guide.say('go_station'); E.toast('Джойстикпен жалаушаға бар!'); $('#panel').classList.add('fold'); return; }
    W.goStation(i).then((ok) => ok && arriveCheck(i));
  }
  function arriveCheck(i) {
    if (!cur || cur.lv !== i || cur.inTask || !cur.armed) return;
    const s = W.stations[i]; if (!s) return;
    const hp = W.heroPos(); if (Math.hypot(hp.x - s.p.x, hp.z - s.p.z) > 4.2) return W.goStation(i).then((ok) => ok && arriveCheck(i));
    E.sfx.door(); openTask(0);
  }
  function heroMoved(p) {
    if (!cur || !cur.armed || cur.inTask) return;
    const s = W.stations[cur.lv]; if (s && Math.hypot(p.x - s.p.x, p.z - s.p.z) < 3.2 && !W.busyWalking()) arriveCheck(cur.lv);
  }
  let blockedT = 0;
  W.onBlocked = () => { const n = Date.now(); if (n - blockedT < 6000) return; blockedT = n; E.toast('Жолды кедергі жауып тұр — алдымен деңгейді орында!'); E.guide.say('blocked'); };
  $('#wmSelf').onclick = () => setWalk(true);
  $('#wmAuto').onclick = () => { setWalk(false); if (cur && cur.armed && !cur.inTask) goStation(cur.lv); };
  setWalk(walkSelf);
  // джойстик
  (() => {
    const pad = $('#joy'), knob = $('#joy i'); let id = null, cx = 0, cy = 0;
    const R = 46;
    const mv = (e) => { const dx = e.clientX - cx, dy = e.clientY - cy, L = Math.hypot(dx, dy), k = L > R ? R / L : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; W.setJoy((dx * k) / R, -(dy * k) / R); };
    pad.addEventListener('pointerdown', (e) => { id = e.pointerId; pad.setPointerCapture(id); const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; mv(e); pad.classList.add('on'); });
    pad.addEventListener('pointermove', (e) => e.pointerId === id && mv(e));
    const up = (e) => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; W.setJoy(0, 0); pad.classList.remove('on'); };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  })();
  function taskDone() {
    const L = cur.tale.levels[cur.lv];
    const st = cur.errs === 0 ? 3 : cur.errs <= 2 ? 2 : 1, tt = L.tasks[cur.ti], me = ST.me;
    cur.taskStars.push(st);
    { const g = prog(me, cur.tale.id); g.ts = g.ts || {}; const kk = cur.lv + '_' + cur.ti; g.ts[kk] = Math.max(g.ts[kk] || 0, st); }
    me.types = me.types || {}; const ty = (me.types[tt.type] = me.types[tt.type] || [0, 0, 0]); ty[0] += st; ty[1] += 3; ty[2] += cur.errs; me.last = new Date().toISOString(); ST.save();
    window.Q && Q.stop(); document.body.classList.remove('qworld');
    E.confetti(18); W.celebrate();
    if (cur.ti + 1 < L.tasks.length) {
      E.guide.say(E.pick(['good1', 'good2', 'good3', 'good4']));
      const nx = cur.ti + 1, lvNow = cur.lv; setTimeout(() => cur && cur.lv === lvNow && openTask(nx), 1500);
    } else levelDone();
  }
  function levelDone() {
    cur.inTask = false;
    const p = ST.me, g = prog(p, cur.tale.id);
    const stars = Math.round(cur.taskStars.reduce((a, b) => a + b, 0) / cur.taskStars.length);
    g.lv[cur.lv] = Math.max(g.lv[cur.lv] || 0, stars);
    p.skills = p.skills || {};
    cur.tale.levels[cur.lv].tasks.forEach((k, j) => { const s = (p.skills[k.sk] = p.skills[k.sk] || [0, 0]); s[0] += cur.taskStars[j] || 0; s[1] += 3; });
    ST.save(); dots(); CLOUD.sync(p);
    W.updateStation(cur.lv, D.LEVEL_NAMES[cur.lv] + ' · орындалды');
    E.sfx.win(); E.confetti(50);
    const gone = W.openBlocker(cur.lv);
    const last = cur.lv === 3, lv = cur.lv;
    banner(`<span class="bstars">${[1, 2, 3].map((k) => `<i class="${k > stars ? 'off' : ''}">${ic('star')}</i>`).join('')}</span> <b>${lv + 1}-деңгей орындалды!</b> Баға: <b class="mk mk${[0, 3, 4, 5][stars]}">${[0, 3, 4, 5][stars]}</b>${gone ? ' · Жол ашылды.' : ''}`, 5000);
    E.guide.say('level_done'); if (gone) E.guide.queue('obstacle_gone');
    if (last) setTimeout(() => cur && finale(), 2600); else openLevel(lv + 1, false, true);
  }
  async function finale() {
    const tl = cur.tale;
    head(ic('flag'), 'Миссия орындалды', tl.title);
    $('#pBody').innerHTML = `<div class="story">${esc(tl.finale)}</div>`;
    $('#pFoot').innerHTML = '';
    W.markStation(-1); W.goEnd().then(() => { W.celebrate(); W.sparkle(W.goalPos, 0xff6ad5, 50); });
    await E.guide.say(tl.finale);
    rewardModal();
  }
  function rewardModal() {
    const tl = cur.tale, p = ST.me;
    E.sfx.win(); E.confetti(70);
    const gr = gradeOf(p, tl.id);
    modal(`<div class="big">${ic('trophy')}</div><h2>Миссия орындалды!</h2><p>Ғажайып сандығыңа жаңа сыйлық түсті: <b>${esc(tl.reward[1])}</b></p>
      ${gr ? `<div class="grade-box"><div class="mk-big mk${gr.mark}">${gr.mark}</div><div><b>Бағаң: ${gr.mark} (${MARK_TXT[gr.mark]})</b><br>${gr.sc} / ${gr.mx} балл · ${gr.pc}%<br><button class="btn ghost sm" id="gSheet">${ic('print')} Бағалау парағы</button></div></div>` : ''}
      <hr style="border:0;border-top:2px dashed var(--line);margin:18px 0"><p><b>${esc(D.LINES.reflect)}</b></p>
      <div class="moods">${D.FACES.slice(0, 6).map((f) => `<button data-f="${f}">${FACE_SVG(f, 54)}</button>`).join('')}</div>`);
    E.guide.say(['tale_done', 'reflect']);
    const gs = $('#gSheet'); if (gs) gs.onclick = () => gradeSheet(p, tl.id);
    $$('.moods button').forEach((b) => (b.onclick = () => {
      p.moods[tl.id] = b.dataset.f; ST.save(); CLOUD.sync(p); E.sfx.ok();
      closeModal();
      if (D.TALES.every((t) => taleDone(p, t.id))) { cert(); E.guide.say('all_done'); }
      else { E.guide.say('reflect_thanks'); panelDone(); }
    }));
  }
  function panelDone() {
    const tl = cur.tale, p = ST.me, nx = nextTale(p);
    head(ic('check'), 'Ертегі аяқталды', tl.title);
    $('#pBody').innerHTML = `<div class="story">${esc(tl.finale)}</div>
      <p style="margin-top:12px">Деңгейлерді қайта өтуге болады: жоғарыдағы нөмірлерді бас.</p>`;
    $('#pFoot').innerHTML = '';
    const m = h(`<button class="btn ghost">${ic('map')} Карта</button>`); m.onclick = () => go('map', tl.id);
    $('#pFoot').append(m);
    if (nx) { const n = h(`<button class="btn gold">Келесі: ${esc(E.tale(nx).title)} ${ic('right')}</button>`); n.onclick = () => go('tale', nx); $('#pFoot').append(n); }
    else { const c = h(`<button class="btn gold">${ic('trophy')} Сертификат</button>`); c.onclick = cert; $('#pFoot').append(c); }
  }

  // ───── модаль ─────
  function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="mbox">${html}</div>`; m.hidden = false; }
  function closeModal() { $('#modal').hidden = true; }
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !$('#modal .moods') && !$('#mNext') && !$('#mGo')) closeModal(); });

  // Бағалау парағы (басып шығаруға болады)
  function gradeSheet(p, id) {
    const t = E.tale(id), gr = gradeOf(p, id); if (!gr) return E.toast('Әзірге баға жоқ — бір деңгейді орында.');
    const w = window.open('', '_blank'); if (!w) return E.toast('Жаңа терезе ашылмады');
    const rows = gr.rows.map((r) => `<tr><td>${r.lv + 1}. ${esc(r.L.t)}</td><td>${esc(TYPE_KZ[r.k.type] || r.k.type)}</td><td>${esc(D.SKILLS[r.k.sk][1])}</td><td>${'★'.repeat(r.v)}${'☆'.repeat(3 - r.v)}</td><td>${r.v} / 3</td><td>${r.v === 3 ? 'Толық орындады' : r.v === 2 ? 'Аздаған қатемен орындады' : 'Көмекпен орындады'}</td></tr>`).join('');
    w.document.write(`<!DOCTYPE html><html lang="kk"><head><meta charset="utf-8"><title>Бағалау парағы — ${esc(p.name)}</title><style>body{font:15px/1.45 Arial,sans-serif;margin:28px;color:#1d2350}h1{font-size:22px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin:14px 0}td,th{border:1px solid #c9cfe0;padding:6px 8px;text-align:left}th{background:#eef2fb}.mk{font-size:42px;font-weight:900;border:3px solid #1d2350;border-radius:12px;padding:2px 18px;display:inline-block}.muted{color:#667}</style></head><body>
      <h1>Бағалау парағы</h1><div class="muted">«Әдебиеттік оқу әлемі: 3D квест арқылы білімге саяхат»</div>
      <p><b>Оқушы:</b> ${esc(p.name)} · ${p.grade || ''}-сынып${p.clsName ? ' · ' + esc(p.clsName) : ''}<br><b>Миссия:</b> ${esc(t.title)}${t.city ? ' (' + esc(t.city) + ' · ' + esc(t.topic) + ')' : ''}<br><b>Күні:</b> ${new Date().toLocaleDateString('kk-KZ')}</p>
      <table><tr><th>Деңгей</th><th>Тапсырма түрі</th><th>Дағды</th><th>Жұлдыз</th><th>Балл</th><th>Дескриптор</th></tr>${rows}</table>
      <p>Жиыны: <b>${gr.sc} / ${gr.mx} балл (${gr.pc}%)</b>${gr.full ? '' : ` · орындалған деңгей: ${gr.n}/4`}</p>
      <p>Баға: <span class="mk">${gr.mark}</span> — ${MARK_TXT[gr.mark]}</p>
      <p class="muted">Ауыстыру шкаласы: 85–100% → «5», 65–84% → «4», 40–64% → «3», 0–39% → «2». Жұлдыз: қатесіз — 3, 1–2 қате — 2, 3 және одан көп қате — 1.</p>
      <script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  }
  function gradesTable(p) {
    const list = D.TALES.map((t) => ({ t, g: gradeOf(p, t.id) })).filter((x) => x.g);
    if (!list.length) return '<p class="muted">Әзірге баға жоқ. Бір деңгейді орындасаң, бағаң осында шығады.</p>';
    return `<div class="tbl-wrap"><table class="tt grades"><tr><th>Миссия</th><th>Деңгей</th><th>Балл</th><th>%</th><th>Баға</th><th></th></tr>${list.map(({ t, g }) => `<tr><td><b>${esc(t.title)}</b>${t.city ? `<br><small>${esc(t.city)} · ${esc(t.topic)}</small>` : ''}</td><td>${g.n}/4</td><td>${g.sc}/${g.mx}</td><td>${g.pc}%</td><td><b class="mk mk${g.mark}">${g.mark}</b></td><td><button class="btn ghost sm" data-gs="${t.id}">${ic('print')} Парақ</button></td></tr>`).join('')}</table></div>`;
  }
  function cert() {
    const p = ST.me; if (!p) return;
    const n = D.TALES.filter((t) => taleDone(p, t.id)).length;
    modal(`<div class="cert"><div class="cert-ic">${ic('trophy')}</div><div class="chip">Әдебиеттік оқу әлемі</div><h2>СЕРТИФИКАТ</h2>
      <p style="font-size:17px">Осы сертификат</p><p style="font:700 30px var(--fh);color:var(--coral);margin:4px 0">${esc(p.name)}</p>
      <p>${p.grade}-сынып оқушысына <b>${n}</b> ертегінің миссиясын орындап, <b>${totalStars(p)} жұлдыз</b> жинағаны үшін берілді.</p>
      <p style="font-size:15px">${D.TALES.filter((t) => taleDone(p, t.id)).map((t) => esc(t.reward[1])).join(' · ')}</p>
      <p style="font-size:13px;color:var(--muted)">Мұғалім: ${esc(D.AUTHOR.name)} · ${esc(D.AUTHOR.school)} · ${new Date().toLocaleDateString('kk-KZ')}</p></div>
      <div class="mbtns noprint"><button class="btn gold" onclick="print()">${ic('print')} Басып шығару</button><button class="btn ghost" id="mClose">Жабу</button></div>`);
    $('#mClose').onclick = closeModal; E.confetti(60);
  }

  // ───── САНДЫҚ ─────
  function showChest() {
    const p = ST.me;
    W.showMap({ title: true });
    const n = D.TALES.filter((t) => taleDone(p, t.id)).length;
    const sk = p.skills || {};
    $('#chestBody').innerHTML = `<div class="pg-in">
      <div class="card route-hero"><div class="av">${ic('gift')}</div><div style="flex:1"><small class="chip">Ғажайып сандық</small><h2>${esc(p.name)}: ${n} / ${D.TALES.length} сыйлық</h2><div class="badges"><span class="chip">${ic('star')} ${totalStars(p)} жұлдыз</span><span class="chip">${p.answers.pal} серігің</span></div></div>${n ? `<button class="btn gold" id="chCert">${ic('trophy')} Сертификат</button>` : ''}</div>
      <div class="ch-grid">${D.TALES.map((t) => { const d = taleDone(p, t.id); return `<div class="ch-item ${d ? '' : 'lock'}"><b style="color:${d ? t.color : '#b9b4a6'}">${ic(d ? 'medal' : 'lock')}</b><div>${esc(t.reward[1])}</div><small>${esc(t.title)}${p.moods[t.id] ? ' · ' + p.moods[t.id] : ''}</small></div>`; }).join('')}</div>
      <div class="sec-h">${ic('chart')} Менің дағдыларым</div>
      <div class="card" style="padding:20px"><div class="skbars">${Object.entries(D.SKILLS).map(([k, [icn, name, c]]) => { const v = sk[k] ? Math.round((sk[k][0] / sk[k][1]) * 100) : 0; return `<div class="skbar"><span>${ic(icn)} ${name}</span><div class="tr"><i style="width:${v}%;background:${c}"></i></div><b>${v}%</b></div>`; }).join('')}</div></div>
    </div>`;
    const c = $('#chCert'); if (c) c.onclick = cert;
    E.guide.say('chest_hello');
  }

  // ───── МҰҒАЛІМГЕ ─────
  // ───── МҰҒАЛІМ КАБИНЕТІ ─────
  const TYPE_KZ = { collect: 'Санап жинау', sort: 'Топтастыру', give: 'Қажеттілікті табу', drum: 'Буынға бөлу', letters: 'Әріптен сөз құрау', hunt: 'Пішін іздеу', carrysum: 'Қосу, сан құрамы', pattern: 'Заңдылық', program: 'Алгоритм', order: 'Оқиға реті', feel: 'Эмоцияны тану', compare: 'Салыстыру', build: 'Құрастыру', sentence: 'Сөйлем құрау', paint: 'Өрнек, симметрия', read: 'Оқу, ақпарат табу', quiz: 'Мәтінді түсіну (сұрақ)', crossword: 'Сөзжұмбақ', pairs: 'Сәйкестендіру' };
  const BOOK = { id: 'book', title: 'Табиғат құбылыстары', sub: 'Интерактивті 3D кітап', url: 'kitap/index.html' };
  const pct = (a) => (a && a[1] ? Math.round((a[0] / a[1]) * 100) : null);
  const lvl = (v) => (v == null ? 'none' : v >= 80 ? 'hi' : v >= 60 ? 'mid' : 'lo');
  // Дағдыны жаттықтыратын ертегілер (ұсыныс үшін)
  const talesFor = (sk) => D.TALES.map((t) => ({ t, n: t.levels.reduce((a, L) => a + L.tasks.filter((k) => k.sk === sk).length, 0) })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 2).map((x) => x.t);
  function gapsOf(p) {
    const out = [];
    Object.keys(D.SKILLS).forEach((k) => { const v = pct((p.skills || {})[k]); if (v != null && v < 60) out.push(k); });
    return out;
  }
  const TS = { get: () => { try { return JSON.parse(localStorage.getItem('ertegi-teacher') || 'null'); } catch (e) { return null; } }, set: (o) => (o ? localStorage.setItem('ertegi-teacher', JSON.stringify(o)) : localStorage.removeItem('ertegi-teacher')) };

  function heatRow(p) {
    return Object.keys(D.SKILLS).map((k) => { const v = pct((p.skills || {})[k]); return `<td class="hm ${lvl(v)}" title="${D.SKILLS[k][1]}">${v == null ? '—' : v + '%'}</td>`; }).join('');
  }
  function studentTable(list, cloud) {
    if (!list.length) return `<p class="muted">${cloud ? 'Әзірге оқушы жоқ. Оқушылар тіркелгенде сынып кодын енгізсін.' : 'Бұл құрылғыда оқушы жоқ.'}</p>`;
    return `<div class="tbl-wrap"><table class="tt"><tr><th>Оқушы</th><th>Сынып</th><th>Ертегі</th><th>${ic('star')}</th>${Object.values(D.SKILLS).map((s) => `<th title="${s[1]}">${ic(s[0])}</th>`).join('')}<th>Олқылық → ұсыныс</th>${cloud ? '<th>Соңғы рет</th>' : '<th></th>'}</tr>
      ${list.map((p) => { const g = gapsOf(p); const rec = g.length ? g.map((k) => `<span class="gap">${D.SKILLS[k][1]}</span> → ${talesFor(k).map((t) => esc(t.title)).join(', ')}`).join('<br>') : (Object.keys(p.skills || {}).length ? '<span class="ok">Олқылық жоқ</span>' : '<span class="muted">дерек әлі жоқ</span>');
        return `<tr><td><b>${esc(p.name)}</b><br><small>${p.answers ? optOf('pace', p.answers.pace)[1] : ''}</small></td><td>${p.grade || ''}</td><td>${D.TALES.filter((t) => p.progress && taleDone(p, t.id)).length}/${D.TALES.length}</td><td>${p.progress ? totalStars(p) : 0}</td>${heatRow(p)}<td class="rec">${rec}</td>${cloud ? `<td><small>${p.updated ? new Date(p.updated).toLocaleDateString('kk-KZ') : ''}</small></td>` : `<td><button class="btn sm ghost" data-sw="${p.id}">${ic('route')}</button> <button class="btn sm ghost" data-del="${p.id}">${ic('close')}</button></td>`}</tr>`; }).join('')}
    </table></div>`;
  }
  // Күнделікке бағалар: оқушы × миссия
  function marksTable(list) {
    const ts = D.TALES.filter((t) => list.some((p) => gradeOf(p, t.id)));
    if (!ts.length) return `<div class="sec-h">${ic('trophy')} Күнделікке бағалар</div><p class="muted">Әзірге баға жоқ: оқушылар деңгейлерді орындағанда автоматты түрде шығады.</p>`;
    return `<div class="sec-h">${ic('trophy')} Күнделікке бағалар</div>
      <p class="muted">Әр тапсырма 1–3 балл (жұлдыз). Пайыз → баға: 85–100% «5», 65–84% «4», 40–64% «3», 0–39% «2». * — миссия толық аяқталмаған (орындалған деңгейлер бойынша).</p>
      <div class="tbl-wrap"><table class="tt grades"><tr><th>Оқушы</th>${ts.map((t) => `<th title="${esc(t.title)}">${esc(t.city || t.title)}</th>`).join('')}<th>Орташа</th></tr>
      ${list.map((p) => { const gs = ts.map((t) => gradeOf(p, t.id)); const ok = gs.filter(Boolean); const avg = ok.length ? (ok.reduce((a, g) => a + g.mark, 0) / ok.length).toFixed(1) : '—';
        return `<tr><td><b>${esc(p.name)}</b></td>${gs.map((g) => (g ? `<td title="${g.sc}/${g.mx} балл · ${g.pc}%"><b class="mk mk${g.mark}">${g.mark}</b>${g.full ? '' : '*'} <small>${g.pc}%</small></td>` : '<td class="muted">—</td>')).join('')}<td><b>${avg}</b></td></tr>`; }).join('')}
      </table></div>`;
  }
  function classSummary(list) {
    if (!list.length) return '';
    const sk = Object.keys(D.SKILLS).map((k) => { let a = 0, b = 0; list.forEach((p) => { const s = (p.skills || {})[k]; if (s) { a += s[0]; b += s[1]; } }); return { k, v: b ? Math.round((a / b) * 100) : null }; });
    const ty = {}; list.forEach((p) => Object.entries(p.types || {}).forEach(([t, s]) => { const x = (ty[t] = ty[t] || [0, 0, 0]); x[0] += s[0]; x[1] += s[1]; x[2] += s[2] || 0; }));
    const weakT = Object.entries(ty).map(([t, s]) => ({ t, v: Math.round((s[0] / s[1]) * 100), e: s[2] })).filter((x) => x.v < 70).sort((a, b) => a.v - b.v).slice(0, 5);
    const who = (k) => list.filter((p) => gapsOf(p).includes(k)).map((p) => esc(p.name));
    return `<div class="sec-h">${ic('chart')} Сынып бойынша дағдылар</div>
      <div class="bars">${sk.map(({ k, v }) => `<div class="bar"><span>${ic(D.SKILLS[k][0])} ${D.SKILLS[k][1]}</span><i><b class="${lvl(v)}" style="width:${v || 0}%"></b></i><em>${v == null ? '—' : v + '%'}</em></div>`).join('')}</div>
      <div class="sec-h">${ic('target')} Олқылықтар (пробелы) және не істеу керек</div>
      <div class="gaps">${sk.filter((x) => who(x.k).length).map(({ k }) => `<div class="gapc"><b>${ic(D.SKILLS[k][0])} ${D.SKILLS[k][1]}</b><p>${who(k).join(', ')}</p><small>Ұсыныс: ${talesFor(k).map((t) => `«${esc(t.title)}»`).join(', ')} ертегілерінің 1–2-деңгейін қайталау, жұппен орындау.</small></div>`).join('') || '<p class="ok">Сыныпта 60%-дан төмен дағды жоқ.</p>'}</div>
      ${weakT.length ? `<div class="sec-h">${ic('puzzle')} Қиын болған тапсырма түрлері</div><div class="chips">${weakT.map((x) => `<span class="chip">${TYPE_KZ[x.t] || x.t}: ${x.v}% · қате ${x.e}</span>`).join('')}</div>` : ''}`;
  }
  async function showTeacher() {
    W.showMap({ title: true });
    const B = $('#teacherBody'), sess = TS.get();
    const local = ST.s.profiles;
    const methods = `<details class="howto"><summary>${ic('idea')} Платформаны сабақта қолдану</summary><ul><li><b>Тіркелу (2–3 мин):</b> бала суретті сұрақтарға жауап береді → жеке маршрут, күшті жағы, қолдау режимі анықталады. Сынып кодын енгізсе, нәтижесі осы кабинетке түседі.</li>
      <li><b>Сабақта:</b> бір ертегі — бір сабақ. 1–2-деңгей — жылыну, 3–4-деңгей — негізгі бөлім немесе дифференциация.</li>
      <li><b>Олқылықтар:</b> кестеде 60%-дан төмен дағды қызылмен белгіленеді, жанында — қай ертегіні қайталау керегі.</li>
      <li><b>Тағайындау:</b> төмендегі тізімнен сыныпқа ертегілерді және «Табиғат құбылыстары» 3D кітабын белгілеңіз — оқушылардың кабинетінде «Мұғалім тапсырмасы» болып шығады.</li></ul></details>`;
    if (!sess) {
      B.innerHTML = `<div class="pg-in"><div class="doc">
        <h1>${ic('teacher')} Мұғалім кабинеті</h1>
        <p class="muted">Сынып ашыңыз — оқушылардың прогресі, олқылықтары мен ұсыныстар осында жиналады (кез келген құрылғыдан).</p>
        <div class="two">
          <form class="card f" id="tfNew"><h3>${ic('school')} Жаңа сынып ашу</h3>
            <label>Сынып атауы<input class="inp" name="name" placeholder="мысалы: 3 «Ә» сынып" required maxlength="60"></label>
            <label>Мұғалім аты<input class="inp" name="teacher" placeholder="Аты-жөні" maxlength="60"></label>
            <label>PIN (4–8 цифр, кабинетке кіру үшін)<input class="inp" name="pin" inputmode="numeric" pattern="[0-9]{4,8}" required></label>
            <button class="btn gold">${ic('check')} Сынып ашу</button><p class="err" id="tfNewE"></p></form>
          <form class="card f" id="tfIn"><h3>${ic('door')} Сыныбыма кіру</h3>
            <label>Сынып коды<input class="inp" name="code" placeholder="ABC123" required maxlength="8" style="text-transform:uppercase"></label>
            <label>PIN<input class="inp" name="pin" inputmode="numeric" required></label>
            <button class="btn gold">${ic('door')} Кіру</button><p class="err" id="tfInE"></p></form>
        </div>
        <div class="sec-h">${ic('users')} Осы құрылғыдағы оқушылар</div>
        ${studentTable(local, false)}
        <div class="mbtns" style="justify-content:flex-start"><button class="btn ghost" id="tNew">＋ Жаңа оқушы</button></div>
        ${marksTable(local)}
        ${classSummary(local)}
        ${methods}
      </div></div>`;
      $('#tfNew').onsubmit = async (e) => {
        e.preventDefault(); const f = new FormData(e.target), er = $('#tfNewE'); er.textContent = 'Күте тұрыңыз…';
        try { const code = await CLOUD.createClass({ name: f.get('name').trim(), teacher: (f.get('teacher') || '').trim(), pin: f.get('pin') }); TS.set({ code, pin: f.get('pin') }); E.sfx.win(); showTeacher(); }
        catch (x) { er.textContent = 'Интернетке қосылу мүмкін болмады. Кейінірек қайталаңыз.'; }
      };
      $('#tfIn').onsubmit = async (e) => {
        e.preventDefault(); const f = new FormData(e.target), er = $('#tfInE'); er.textContent = 'Тексеріп жатырмыз…';
        try { const c = await CLOUD.checkPin(f.get('code'), f.get('pin')); if (c === null) er.textContent = 'Мұндай код жоқ.'; else if (c === false) er.textContent = 'PIN қате.'; else { TS.set({ code: c.code, pin: f.get('pin') }); showTeacher(); } }
        catch (x) { er.textContent = 'Интернетке қосылу мүмкін болмады.'; }
      };
      bindLocal();
      return;
    }
    B.innerHTML = `<div class="pg-in"><div class="doc"><h1>${ic('teacher')} Мұғалім кабинеті</h1><p class="muted">Жүктеліп жатыр…</p></div></div>`;
    let cls, list;
    try { [cls, list] = await Promise.all([CLOUD.getClass(sess.code), CLOUD.listStudents(sess.code)]); }
    catch (x) { B.innerHTML = `<div class="pg-in"><div class="doc"><h1>Мұғалім кабинеті</h1><p class="err">Интернетке қосылу мүмкін болмады.</p><button class="btn gold" id="tRe">${ic('replay')} Қайталау</button> <button class="btn ghost" id="tOut">Шығу</button></div></div>`; $('#tRe').onclick = showTeacher; $('#tOut').onclick = () => { TS.set(null); showTeacher(); }; return; }
    if (!cls) { TS.set(null); return showTeacher(); }
    list.sort((a, b) => a.name.localeCompare(b.name, 'kk'));
    const A = cls.data || { assigned: [], book: false };
    B.innerHTML = `<div class="pg-in"><div class="doc">
      <div class="cls-head"><div><small class="muted">Мұғалім кабинеті${cls.teacher ? ' · ' + esc(cls.teacher) : ''}</small><h1>${esc(cls.name)}</h1></div>
        <div class="code-box"><small>Оқушыларға осы кодты беріңіз</small><b>${cls.code}</b></div></div>
      <div class="mbtns" style="justify-content:flex-start"><button class="btn ghost sm" id="tRe">${ic('replay')} Жаңарту</button><button class="btn ghost sm" id="tCsv">${ic('chart')} CSV</button><button class="btn ghost sm" id="tPrint">${ic('print')} Басып шығару</button><button class="btn ghost sm" id="tOut">${ic('door')} Шығу</button></div>
      <div class="kpis"><div><b>${list.length}</b><small>оқушы</small></div><div><b>${list.reduce((a, p) => a + D.TALES.filter((t) => p.progress && taleDone(p, t.id)).length, 0)}</b><small>өтілген ертегі</small></div><div><b>${list.filter((p) => gapsOf(p).length).length}</b><small>олқылығы бар</small></div></div>
      ${marksTable(list)}
      ${classSummary(list)}
      <div class="sec-h">${ic('users')} Оқушылар: дағды картасы</div>
      ${studentTable(list, true)}
      <div class="sec-h">${ic('flag')} Сыныпқа тағайындау</div>
      <p class="muted">Белгіленгендер оқушылардың кабинетінде «Мұғалім тапсырмасы» болып шығады.</p>
      <div class="assign">${D.TALES.map((t) => `<label><input type="checkbox" value="${t.id}" ${A.assigned.includes(t.id) ? 'checked' : ''}> <i style="background:${t.color}"></i>${esc(t.title)}</label>`).join('')}
        <label class="bk"><input type="checkbox" value="book" ${A.book ? 'checked' : ''}> ${ic('book')} 3D кітап: «${BOOK.title}»</label></div>
      <div class="mbtns" style="justify-content:flex-start"><button class="btn gold" id="tSave">${ic('check')} Сақтау</button><span id="tSaveM" class="muted"></span></div>
      ${methods}
    </div></div>`;
    $('#tRe').onclick = showTeacher;
    $('#tOut').onclick = () => { TS.set(null); showTeacher(); };
    $('#tPrint').onclick = () => window.print();
    $('#tCsv').onclick = () => csvOf(list, cls.code);
    $('#tSave').onclick = async () => {
      const ch = $$('.assign input:checked').map((x) => x.value), m = $('#tSaveM'); m.textContent = 'Сақталып жатыр…';
      try { await CLOUD.saveClass(cls.code, sess.pin, cls, { assigned: ch.filter((x) => x !== 'book'), book: ch.includes('book') }); m.textContent = 'Сақталды'; E.sfx.ok(); }
      catch (x) { m.textContent = x.status === 403 ? 'PIN қате — қайта кіріңіз.' : 'Интернетке қосылу мүмкін болмады.'; }
    };
  }
  function bindLocal() {
    $$('[data-sw]').forEach((b) => (b.onclick = () => { ST.cur = b.dataset.sw; go('route'); }));
    $$('[data-del]').forEach((b) => (b.onclick = () => { if (confirm('Оқушының деректерін өшіру керек пе?')) { ST.s.profiles = ST.s.profiles.filter((p) => p.id !== b.dataset.del); if (ST.s.cur === b.dataset.del) ST.s.cur = null; ST.save(); showTeacher(); } }));
    const n = $('#tNew'); if (n) n.onclick = () => { ST.cur = null; go('reg'); };
  }
  function csvOf(ps, code) {
    const rows = [['Аты', 'Сынып', 'Ертегілер', 'Жұлдыз', ...Object.values(D.SKILLS).map((s) => s[1]), 'Олқылықтар', ...D.TALES.map((t) => 'Баға: ' + (t.city ? t.city + ' — ' : '') + t.title)]];
    ps.forEach((p) => rows.push([p.name, p.grade, D.TALES.filter((t) => p.progress && taleDone(p, t.id)).length, p.progress ? totalStars(p) : 0, ...Object.keys(D.SKILLS).map((k) => { const v = pct((p.skills || {})[k]); return v == null ? '' : v + '%'; }), gapsOf(p).map((k) => D.SKILLS[k][1]).join(', '), ...D.TALES.map((t) => { const g = gradeOf(p, t.id); return g ? g.mark + (g.full ? '' : '*') + ` (${g.pc}%)` : ''; })]));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map((r) => r.join(';')).join('\n')], { type: 'text/csv' })); a.download = `ertegi-${code || 'local'}.csv`; a.click();
  }

  // ───── 3D КІТАП (бөлек бөлім) ─────
  function showBook() {
    W.showMap({ title: true });
    $('#bookBody').innerHTML = `<div class="pg-in"><div class="book-card">
      <div class="book-cover"><div class="bc-in"><small>Интерактивті 3D кітап</small><b>${BOOK.title}</b><span>${ic('sun')}${ic('leaf')}${ic('mountain')}</span></div></div>
      <div class="book-txt"><small class="chip">${ic('book')} Қосымша ресурс · мұғалім таңдауы бойынша</small><h1>${BOOK.title}</h1>
        <p>Табиғат құбылыстары туралы интерактивті 3D AR-кітап: зертхана, саяхат-әлемдер, викторина. Ертегі-квестпен қатар табиғаттану сабағында немесе қосымша оқу ретінде пайдалануға болады.</p>
        <div class="mbtns" style="justify-content:flex-start"><button class="btn gold big" id="bkOpen">${ic('book')} Кітапты ашу</button><a class="btn ghost" href="${BOOK.url}" target="_blank" rel="noopener">${ic('arrowR')} Жаңа бетте ашу</a></div>
        <p class="muted" style="font-size:13px">Кітап интернет арқылы ашылады.</p></div></div></div>`;
    $('#bkOpen').onclick = openBook;
    E.guide.say('book_hello');
  }
  function openBook() {
    let f = $('#bookFrame');
    if (!f) { f = h(`<div id="bookFrame"><button class="btn gold" id="bkClose">${ic('close')} Жабу</button><iframe src="${BOOK.url}" allow="fullscreen; autoplay; camera; xr-spatial-tracking" allowfullscreen></iframe></div>`); document.body.append(f); $('#bkClose').onclick = () => f.remove(); }
    E.guide.stop(); E.music && ST.s.music && E.music(false);
  }

  // ───── АВТОР ─────
  function showAuthor() {
    W.showMap({ title: true });
    const A = D.AUTHOR;
    $('#authorBody').innerHTML = `<div class="pg-in"><div class="doc auth"><img src="assets/img/author.png" alt="${esc(A.name)}">
      <div><small class="chip">Педагогикалық идея авторы</small><h1>${esc(A.name)}</h1>
      <div class="row"><span>${ic('school')}</span><div><small>Білім беру ұйымы</small>${esc(A.school)}</div></div>
      <div class="row"><span>${ic('author')}</span><div><small>Лауазымы</small>${esc(A.role)}</div></div>
      <div class="row"><span>${ic('book')}</span><div><small>Пәні</small>${esc(A.subject)}</div></div>
      <div class="row"><span>${ic('spark')}</span><div><small>Педагогикалық идея</small>«Әдебиеттік оқу әлемі: 3D квест арқылы білімге саяхат» — әдебиеттік оқу сабағында 3D ертегі-квест арқылы оқушының жеке білім траекториясын қалыптастыру</div></div>
      <div class="mbtns" style="justify-content:flex-start"><button class="btn gold" data-go="idea">${ic('idea')} Педагогикалық идея</button><button class="btn ghost" data-go="map">${ic('map')} Ертегі әлемі</button></div></div></div>
      <div class="doc" style="margin-top:18px;font-size:13px;color:var(--ink2)"><b>3D модельдер мен текстуралар:</b> ${(window.CREDITS || []).map((c) => `${esc(c[2])} — ${esc(c[0])} (${esc(c[1])})`).join('; ')}. Модельдер poly.pizza сайтынан алынды.</div></div>`;
  }

  // ───── ПЕД. ИДЕЯ ─────
  function showIdea() {
    W.showMap({ title: true });
    const cnt = {}; D.TALES.forEach((t) => t.levels.forEach((l) => l.tasks.forEach((k) => (cnt[k.sk] = (cnt[k.sk] || 0) + 1))));
    $('#ideaBody').innerHTML = `<div class="pg-in"><div class="doc">
      <small class="chip">«Педагогикалық идеялар фестивалі» · «Шығармашыл толқын» бағыты</small>
      <h1>«Әдебиеттік оқу әлемі: 3D квест арқылы білімге саяхат»</h1>
      <p><i>Әдебиеттік оқу сабағында 3D ертегі-квест арқылы бастауыш сынып оқушысының жеке білім траекториясын қалыптастыру</i></p>
      <h3>Идеяның өзектілігі</h3>
      <p>Бүгінгі бала — цифрлық ортада өсіп келе жатқан ұрпақ. Ертегіні тек оқып, сұраққа жауап беру оған жеткіліксіз: бала кейіпкермен бірге әрекет етіп, шешім қабылдап, өз қолымен бір нәрсе жасағанда ғана мәтін оның тәжірибесіне айналады. Сонымен қатар бір сыныптағы балалардың қызығушылығы, қарқыны мен көңіл-күйі әртүрлі. Сол себепті әр балаға өз маршрутын ұсынатын, қазақ ертегілеріне негізделген интерактивті орта қажет.</p>
      <h3>Мақсаты</h3>
      <p>Қазақ халық ертегілері негізінде құрылған 3D квест арқылы оқушының оқу сауаттылығын, логикалық-математикалық, шығармашылық және эмоционалдық дағдыларын кешенді дамыту; әр балаға жеке білім траекториясын қалыптастыру.</p>
      <h3>Міндеттері</h3>
      <ul><li>ертегі мәтінін тыңдау, оқу және түсіну дағдыларын дамыту (буынға бөлу, сөз және сөйлем құрау, мәтіннен ақпарат табу);</li>
      <li>тест емес, <b>әрекетке негізделген</b> тапсырмалар арқылы ойлауды дамыту: сүйреу, құрастыру, бояу, жол бағдарламалау;</li>
      <li>эмоцияны тану және эмпатияны тәрбиелеу (кейіпкердің сезімін анықтау, рефлексия);</li>
      <li>ұлттық құндылықтарға (ою-өрнек, киіз үй, халық даналығы) және табиғатқа құрметті қалыптастыру;</li>
      <li>баланың таңдауына сүйеніп, жеке маршрут пен қолдау деңгейін ұсыну.</li></ul>
      <h3>Жаңашылдығы</h3>
      <ul><li><b>Жеке траектория:</b> тіркелу кезінде бала 6 суретті сұраққа жауап береді (сүйікті орын, қызығушылығы, көңіл-күйі, кейіпкер бейнесі, жұмыс қарқыны, серігі) — жүйе ертегілердің ретін, күшті жағын және кеңес режимін автоматты түрде құрады.</li>
      <li><b>3D әлем:</b> 10 ертегі-әлем (тау, орман, арал, дала, шөл, үңгір, көл, аспан, өзен, жайлау) және оқулықтың 3 тақырыбы қалаларда: Алматы — «Үлкендерді тыңдаймын» («Мысық пен тышқандар»), Қарағанды — «Мектептегі оқу» («Ауылға келген мұғалім»), Шымкент — «Оқушы Шоқан».</li>
      <li><b>Бағалау:</b> әр тапсырма 1–3 балл (жұлдыз) → пайыз → 5 балдық баға (85% «5», 65% «4», 40% «3»). Оқушыда — «Менің бағаларым» және басып шығаратын бағалау парағы; мұғалімде — «Күнделікке бағалар» кестесі және CSV.</li>
      <li><b>Аудиогид Алдар:</b> барлық мәтін қазақ тілінде дыбысталады — әлі еркін оқи алмайтын балаға да қолжетімді.</li>
      <li><b>Деңгейлік саралау:</b> әр ертегі 4 деңгейден тұрады — жылыну, 2, 3, 4-сынып.</li></ul>
      <h3>Құрылымы</h3>
      <table><tr><th>№</th><th>Ертегі</th><th>Әлем</th><th>Деңгейлер</th><th>Сыйлық</th></tr>
      ${D.TALES.map((t, i) => `<tr><td>${i + 1}</td><td><b>${esc(t.title)}</b></td><td>${esc(t.place)}</td><td>${t.levels.map((l) => esc(l.t)).join(' → ')}</td><td>${esc(t.reward[1])}</td></tr>`).join('')}</table>
      <h3>Дағдылар картасы</h3>
      <div class="skbars">${Object.entries(D.SKILLS).map(([k, [icn, n, c]]) => `<div class="skbar"><span>${ic(icn)} ${n}</span><div class="tr"><i style="width:${(cnt[k] / 20) * 100}%;background:${c}"></i></div><b>${cnt[k]}</b></div>`).join('')}</div>
      <p style="font-size:14px;color:var(--muted)">Барлығы: 13 миссия (10 ертегі + оқулықтың 3 тақырыбы) × 4 деңгей × 2 тапсырма = 104 интерактивті тапсырма, 19 тапсырма түрі (сұрақ-кубиктер, сөзжұмбақ, сәйкестендіру қоса) — бәрі 3D әлемнің ішінде: бала заттарды жинайды, тасиды, құрастырады, жол салады; тест жоқ.</p>
      <h3>Күтілетін нәтиже</h3>
      <ul><li>оқушының оқуға деген ынтасы мен оқу сауаттылығы артады;</li><li>логикалық, алгоритмдік және кеңістіктік ойлау дамиды;</li><li>бала өз сезімін танып, кейіпкерге жанашырлық білдіруді үйренеді;</li><li>мұғалім кабинетінде (сынып коды арқылы, кез келген құрылғыдан) әр баланың дағды картасы, олқылықтары және оларды жоюға арналған ертегі-ұсыныстар көрінеді; мұғалім сыныпқа ертегілер мен «Табиғат құбылыстары» 3D кітабын тағайындайды.</li></ul>
      <div class="mbtns" style="justify-content:flex-start"><button class="btn gold" data-go="map">${ic('map')} Ертегі әлеміне кіру</button><button class="btn ghost" data-go="author">${ic('author')} Автор</button></div>
    </div></div>`;
  }

  // ───── іске қосу ─────
  let started = false;
  window.addEventListener('DOMContentLoaded', () => {
    try { W.init(); } catch (e) { console.error(e); }
    go('title');
    setTimeout(() => $('#loader').classList.add('off'), 500);
    // #demo=<экран>[:ертегі[:деңгей[:тапсырма]]] — көрсетілім/тексеру үшін
    const dm = location.hash.match(/^#demo=(\w+)(?::(\w+))?(?::(\d))?(?::(\d))?/);
    if (dm) {
      if (!ST.me) { ST.s.profiles.push({ id: 'demo', name: 'Айару', grade: 3, answers: { place: 'makta', like: 'create', mood: 'joy', trait: 'kind', pace: 'slow', pal: 'cat' }, route: buildRoute({ place: 'makta', like: 'create' }), progress: {}, moods: {} }); ST.cur = 'demo'; }
      if (dm[2] && dm[3] != null) { const g = prog(ST.me, dm[2]); for (let k = 0; k < +dm[3]; k++) g.lv[k] = g.lv[k] || 3; }
      started = true; go(dm[1], dm[2]);
      if (dm[3] != null) { const wait = () => { if (!cur || !cur.ready) return setTimeout(wait, 200); openLevel(+dm[3]); if (dm[4] != null) { const s = W.stations[+dm[3]]; W.setHero(new THREE.Vector3(s.p.x - 1, 0, s.p.z + 1.4)); openTask(+dm[4]); setTimeout(() => $('#mGo') && $('#mGo').click(), 400); } }; setTimeout(wait, 300); }
      return;
    }
    const u = $('#unlock'); u.hidden = false;
    u.onclick = () => { u.hidden = true; started = true; E.ac(); if (ST.s.music) E.music(true); const v = $('#gVid'); v.play().then(() => v.pause()).catch(() => {}); showTitle(); };
  });
})();
