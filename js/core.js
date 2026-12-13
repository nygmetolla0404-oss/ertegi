// Негізгі құралдар: DOM, сақтау, аудиогид (Алдар), дыбыс эффектілері, сүйреу жүйесі.
(function () {
  const D = window.DATA;
  const E = (window.E = {});
  window.addEventListener('error', (e) => { document.title = 'ERR: ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno; });
  E.$ = (s, r = document) => r.querySelector(s);
  E.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  E.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  E.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  E.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  E.pick = (a) => a[(Math.random() * a.length) | 0];
  E.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  E.tale = (id) => D.TALES.find((t) => t.id === id);

  // ───── сақтау (бірнеше оқушы профилі) ─────
  const KEY = 'ertegi-gazhayip-v1';
  let S; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
  S.profiles = S.profiles || []; S.music = S.music !== false;
  E.store = {
    get s() { return S; },
    save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} },
    get me() { return S.profiles.find((p) => p.id === S.cur) || null; },
    set cur(id) { S.cur = id; this.save(); },
  };

  // ───── дыбыс эффектілері (WebAudio) ─────
  let AC = null, musicNode = null;
  E.ac = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
  function tone(f, t0, d, type = 'sine', v = 0.12) {
    const a = E.ac(); if (!a || E.muted) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; o.connect(g); g.connect(a.destination);
    const t = a.currentTime + t0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.start(t); o.stop(t + d + 0.05);
  }
  E.sfx = {
    pick() { tone(660, 0, 0.12, 'triangle', 0.08); },
    drop() { tone(520, 0, 0.1, 'triangle', 0.1); tone(780, 0.05, 0.12, 'triangle', 0.08); },
    ok() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.12)); },
    bad() { tone(220, 0, 0.18, 'sawtooth', 0.05); tone(180, 0.1, 0.22, 'sawtooth', 0.05); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.13)); },
    step() { tone(440 + Math.random() * 80, 0, 0.08, 'sine', 0.07); },
    door() { [392, 523, 659, 880].forEach((f, i) => tone(f, i * 0.07, 0.4, 'sine', 0.1)); },
  };
  // жұмсақ фон әуені (пентатоника)
  E.music = (on) => {
    S.music = on; E.store.save();
    if (!on) { if (musicNode) { clearInterval(musicNode); musicNode = null; } return; }
    if (musicNode) return;
    const scale = [392, 440, 523, 587, 659, 784, 880]; let i = 0;
    musicNode = setInterval(() => {
      if (E.muted || G.busy) return;
      const a = E.ac(); if (!a) return;
      if (i % 4 === 0) tone(scale[(Math.random() * 3) | 0] / 2, 0, 1.6, 'sine', 0.035);
      if (Math.random() < 0.7) tone(E.pick(scale), 0, 0.9, 'triangle', 0.025);
      i++;
    }, 520);
  };

  // ───── тост, конфетти ─────
  let toastT;
  E.toast = (t) => { const el = E.$('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); };
  E.confetti = (n = 36, set = ['#f2b705', '#e4572e', '#17a398', '#3a6ea5', '#ffffff', '#c03bff']) => {
    const fx = E.$('#fx');
    for (let k = 0; k < n; k++) {
      const i = document.createElement('i'); i.className = 'cf'; i.style.background = E.pick(set); i.style.width = 6 + Math.random() * 6 + 'px'; i.style.height = 10 + Math.random() * 10 + 'px';
      i.style.left = Math.random() * 100 + 'vw'; i.style.top = -5 + Math.random() * 30 + 'vh';
      i.style.setProperty('--dy', 60 + Math.random() * 50 + 'vh'); i.style.setProperty('--dx', (Math.random() - 0.5) * 30 + 'vw');
      i.style.animationDelay = Math.random() * 0.5 + 's'; i.style.fontSize = 18 + Math.random() * 22 + 'px';
      fx.append(i); setTimeout(() => i.remove(), 2300);
    }
  };

  // ───── АУДИОГИД: мәтін → mp3 + мөлдір фондағы бейне ─────
  const isSafari = /Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//.test(navigator.userAgent);
  const audio = new Audio(); audio.preload = 'auto';
  let token = 0, last = [], paused = false, blocked = null;
  const el = () => ({ g: E.$('#guide'), sub: E.$('#gSub'), vid: E.$('#gVid'), play: E.$('#gPlay') });
  function talk(on) {
    const x = el(); G.busy = on; x.g.classList.toggle('talking', on);
    if (on) x.vid.play().catch(() => {}); else { x.vid.pause(); }
  }
  function one(text, my) {
    return new Promise((res) => {
      const x = el(); x.sub.textContent = text;
      const f = D.AUDIO[text];
      const fallback = () => { talk(true); setTimeout(res, Math.max(1600, text.length * 62)); };
      if (!f) return fallback();
      audio.src = `assets/audio/${f}.mp3`; audio.muted = !!E.muted;
      audio.onended = () => { audio._res = null; res(); };
      audio.onerror = () => { audio._res = null; fallback(); };
      audio._res = res;
      audio.play().then(() => { if (my === token) talk(true); }).catch((e) => {
        if (e && e.name === 'NotAllowedError') {
          x.sub.innerHTML = `${E.esc(text)}<br><small style="color:#2bb6a0">${ic('play')} Тыңдау үшін экранның кез келген жерін бас</small>`;
          G.blocked = true; blocked = () => audio.play().then(() => talk(true)).catch(() => res());
        } else { audio._res = null; fallback(); }
      });
    });
  }
  async function run(list, my) {
    for (const t of list) {
      if (my !== token) return false;
      await one(t, my);
      if (my !== token) return false;
      talk(false); await E.sleep(260);
    }
    return my === token;
  }
  const G = (E.guide = {
    busy: false,
    // say(«мәтін» | 'lineKey' | [..]) → Promise<true егер үзілмесе>
    say(list) {
      list = (Array.isArray(list) ? list : [list]).map((k) => D.LINES[k] || k).filter(Boolean);
      this.stop(); last = list; paused = false; ui(); G.blocked = false;
      return (G._p = run(list, ++token));
    },
    // queue: алдыңғы сөз толық айтылып біткен соң ғана айтады (сөзді үзбейді)
    queue(list) { const p = (G._p || Promise.resolve()).then(() => G.say(list)); G._p = p; return p; },
    text(t) { this.stop(); el().sub.textContent = t; },
    stop() { token++; audio.pause(); if (audio._res) { const r = audio._res; audio._res = null; r(); } talk(false); blocked = null; },
    replay() { if (last.length) return G.say(last); },
  });
  function ui() { el().play.innerHTML = ic(paused ? 'play' : 'pause'); }

  document.addEventListener('DOMContentLoaded', () => {
    const x = el();
    x.vid.innerHTML = isSafari
      ? `<source src="assets/video/guide-hevc.mov" type='video/mp4; codecs="hvc1"'><source src="assets/video/guide.webm" type="video/webm">`
      : `<source src="assets/video/guide.webm" type="video/webm"><source src="assets/video/guide-hevc.mov" type='video/mp4; codecs="hvc1"'>`;
    x.vid.load();
    x.play.onclick = () => {
      if (paused) { paused = false; audio.play().then(() => talk(true)).catch(() => {}); }
      else if (G.busy) { paused = true; audio.pause(); talk(false); }
      else G.replay();
      ui();
    };
    E.$('#gRe').onclick = () => G.replay();
    E.$('#gMute').onclick = (e) => { E.muted = !E.muted; audio.muted = E.muted; e.currentTarget.innerHTML = ic(E.muted ? 'mute' : 'sound'); };
    E.$('#gMusic').onclick = (e) => { E.music(!S.music); e.currentTarget.classList.toggle('off', !S.music); };
    E.$('#gMusic').classList.toggle('off', !S.music);
    E.$('#gMin').onclick = () => x.g.classList.toggle('min');
    // субтитр: әдепкіде жасырын (экранда мәтін аз болсын)
    const txt = (on) => { x.g.classList.toggle('txt', on); E.$('#gTxt').classList.toggle('on', on); localStorage.setItem('ertegi-txt', on ? '1' : ''); };
    txt(!!localStorage.getItem('ertegi-txt')); E.$('#gTxt').onclick = () => txt(!x.g.classList.contains('txt'));
    // Алдарды сүйреп жылжытуға болады; екі рет басса — орнына қайтады
    const who = E.$('#gWho'); let drag = null, moved = false;
    const put = (l, t) => { const r = x.g.getBoundingClientRect(); l = Math.max(0, Math.min(innerWidth - r.width, l)); t = Math.max(0, Math.min(innerHeight - r.height, t)); Object.assign(x.g.style, { left: l + 'px', top: t + 'px', right: 'auto', bottom: 'auto' }); x.g.classList.add('moved'); };
    try { const sv = JSON.parse(localStorage.getItem('ertegi-gpos') || 'null'); if (sv) requestAnimationFrame(() => put(sv[0] * innerWidth, sv[1] * innerHeight)); } catch (e) {}
    who.addEventListener('pointerdown', (e) => { const r = x.g.getBoundingClientRect(); drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY }; moved = false; who.setPointerCapture(e.pointerId); e.preventDefault(); });
    who.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; moved = true; x.g.classList.add('dragging'); put(e.clientX - drag.dx, e.clientY - drag.dy); });
    who.addEventListener('pointerup', () => { if (!drag) return; drag = null; x.g.classList.remove('dragging'); if (moved) { const r = x.g.getBoundingClientRect(); localStorage.setItem('ertegi-gpos', JSON.stringify([r.left / innerWidth, r.top / innerHeight])); } });
    who.addEventListener('dblclick', () => { localStorage.removeItem('ertegi-gpos'); x.g.removeAttribute('style'); x.g.classList.remove('moved'); });
    who.onclick = () => { if (moved) return; if (x.g.classList.contains('min')) x.g.classList.remove('min'); else G.replay(); };
    document.addEventListener('pointerdown', () => { E.ac(); if (blocked) { const f = blocked; blocked = null; f(); } }, true);
  });

  // ───── СҮЙРЕУ ЖҮЙЕСІ (тышқан + сенсорлы экран) ─────
  // E.drag(el, {zones: () => [elements], onDrop(zone), onTap(), clone: bool})
  E.drag = (src, o) => {
    src.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0) return;
      ev.preventDefault();
      const r = src.getBoundingClientRect();
      const ox = ev.clientX - r.left, oy = ev.clientY - r.top;
      let ghost = null, moved = false, hot = null;
      const sx = ev.clientX, sy = ev.clientY;
      const zones = () => (o.zones ? o.zones() : []);
      const move = (e) => {
        if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 6) return;
        if (!moved) {
          moved = true; E.sfx.pick();
          ghost = src.cloneNode(true); ghost.classList.add('drag'); ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
          document.body.append(ghost); if (!o.clone) src.classList.add('ghost');
        }
        ghost.style.left = e.clientX - ox + 'px'; ghost.style.top = e.clientY - oy + 'px';
        const z = zones().find((z) => { const b = z.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; });
        if (z !== hot) { if (hot) hot.classList.remove('hot'); hot = z || null; if (hot) hot.classList.add('hot'); }
      };
      const up = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (ghost) ghost.remove(); src.classList.remove('ghost');
        if (hot) hot.classList.remove('hot');
        if (!moved) { o.onTap && o.onTap(); return; }
        if (hot) { E.sfx.drop(); o.onDrop && o.onDrop(hot); }
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  };
})();
