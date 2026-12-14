// Бұлттық сақтау (Firebase Firestore, REST): сынып коды, мұғалім кабинеті, оқушы прогресі.
// SDK қажет емес — қарапайым fetch; интернет болмаса, бәрі құрылғыда жұмыс істей береді.
(() => {
  const PROJECT = 'ertegi-alemi-kz', KEY = 'AIzaSyCGY8BsZQq9mytw5FpYh1EMv-Xqv3qOeU0';
  const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  const url = (path, q = '') => `${BASE}/${path}?key=${KEY}${q}`;
  const enc = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: String(v) }])) });
  const dec = (d) => { const o = {}; Object.entries((d && d.fields) || {}).forEach(([k, v]) => (o[k] = 'integerValue' in v ? +v.integerValue : v.stringValue)); o._id = d && d.name ? d.name.split('/').pop() : ''; return o; };
  const parse = (s, def) => { try { return JSON.parse(s); } catch (e) { return def; } };
  async function req(method, path, body, q) {
    const r = await fetch(url(path, q), { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) { const e = new Error('cloud ' + r.status); e.status = r.status; throw e; }
    return r.json();
  }
  async function sha(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newCode = () => Array.from({ length: 6 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
  const norm = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  const C = (window.CLOUD = {
    norm,
    // Сынып ашу → код
    async createClass({ name, teacher, pin }) {
      for (let k = 0; k < 4; k++) {
        const code = newCode();
        try {
          await req('PATCH', `classes/${code}`, enc({ name, teacher, v: 0, sig: '', data: JSON.stringify({ assigned: [], book: false }) }), '&currentDocument.exists=false');
        } catch (e) { if (e.status === 400 || e.status === 409 || e.status === 412) continue; throw e; }
        await req('PATCH', `classes/${code}/private/pin`, enc({ pin }), '&currentDocument.exists=false');
        return code;
      }
      throw new Error('code');
    },
    async getClass(code) {
      try { const c = dec(await req('GET', `classes/${norm(code)}`)); c.data = parse(c.data, { assigned: [], book: false }); c.code = norm(code); return c; }
      catch (e) { if (e.status === 404) return null; throw e; }
    },
    // Мұғалім өзгерісі: v+1, sig = sha256(PIN:v). PIN қате болса — 403.
    async saveClass(code, pin, cls, data) {
      const v = (cls.v || 0) + 1, sig = await sha(pin + ':' + v);
      const r = dec(await req('PATCH', `classes/${norm(code)}`, enc({ name: cls.name, teacher: cls.teacher || '', v, sig, data: JSON.stringify(data) })));
      cls.v = v; cls.data = data; return r;
    },
    async checkPin(code, pin) { const c = await C.getClass(code); if (!c) return null; try { await C.saveClass(code, pin, c, c.data); return c; } catch (e) { if (e.status === 403) return false; throw e; } },
    // Оқушы прогресі
    async pushStudent(p) {
      if (!p || !p.cls) return;
      const data = { key: p.key || '', grade: p.grade, answers: p.answers, route: p.route, progress: p.progress, skills: p.skills || {}, types: p.types || {}, moods: p.moods || {}, updated: new Date().toISOString() };
      await req('PATCH', `classes/${p.cls}/students/${p.id}`, enc({ name: p.name, data: JSON.stringify(data) }));
    },
    async listStudents(code) {
      const out = []; let tok = '';
      do {
        const r = await req('GET', `classes/${norm(code)}/students`, null, '&pageSize=300' + (tok ? '&pageToken=' + tok : ''));
        (r.documents || []).forEach((d) => { const s = dec(d); out.push(Object.assign({ id: s._id, name: s.name }, parse(s.data, {}))); });
        tok = r.nextPageToken || '';
      } while (tok);
      return out;
    },
  });
  // Әр оқушының жеке бұлттық жазбасы: learners/{жеке код}. Код арқылы кез келген құрылғыда траекторияны қалпына келтіруге болады.
  C.newKey = newCode;
  const pack = (p) => ({ id: p.id, grade: p.grade, answers: p.answers, route: p.route, progress: p.progress, skills: p.skills || {}, types: p.types || {}, moods: p.moods || {}, cls: p.cls || '', clsName: p.clsName || '', created: p.created || '', updated: new Date().toISOString() });
  C.pushLearner = async (p) => {
    if (!p || p.id === 'demo') return;
    if (!p.key) p.key = newCode();
    await req('PATCH', `learners/${p.key}`, enc({ name: p.name, data: JSON.stringify(pack(p)) }));
  };
  C.getLearner = async (key) => {
    try { const d = dec(await req('GET', `learners/${norm(key)}`)); const o = parse(d.data, null); if (!o) return null; return Object.assign(o, { name: d.name, key: norm(key) }); }
    catch (e) { if (e.status === 404) return null; throw e; }
  };
  // Кезекпен, қатесіз синхрондау (интернет жоқ болса — кейін қайталайды)
  let busy = false, again = false;
  C.sync = async (p) => {
    if (!p || p.id === 'demo') return;
    if (busy) { again = true; return; }
    busy = true;
    try { await C.pushLearner(p); if (p.cls) await C.pushStudent(p); p.synced = Date.now(); try { E.store.save(); } catch (e) {} } catch (e) { console.warn('sync', e.message); }
    busy = false; if (again) { again = false; C.sync(p); }
  };
})();
