// Сызықтық SVG белгішелер (смайликтердің орнына). IC.x → svg жолы, E.ic('x') → <svg>
(function () {
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 000-6H9a3 3 0 010-6h6.5"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-2-4-6-4-6-1.5S9 9 12 9zM12 9c2-4 6-4 6-1.5S15 9 12 9z"/>',
    idea: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0012 3z"/>',
    teacher: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    author: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-7 8-7s7 2.5 8 7"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor"/>',
    replay: '<path d="M4 12a8 8 0 108-8H8"/><path d="M8 1L5 4l3 3"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    minus: '<path d="M5 12h14"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', up: '<path d="M5 15l7-7 7 7"/>', down: '<path d="M5 9l7 7 7-7"/>',
    arrowR: '<path d="M4 12h15M13 6l6 6-6 6"/>', arrowL: '<path d="M20 12H5M11 6l-6 6 6 6"/>', arrowU: '<path d="M12 20V5M6 11l6-6 6 6"/>', arrowD: '<path d="M12 4v15M6 13l6 6 6-6"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z" fill="currentColor"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    spark: '<path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 01-8 0z"/><path d="M8 6H4a3 3 0 003 4M16 6h4a3 3 0 01-3 4M12 14v4M8 21h8M9 18h6"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7"/>',
    puzzle: '<path d="M10 3h4v3a1.5 1.5 0 103 0V5h3v5h-1a1.5 1.5 0 100 3h1v6h-6v-1a1.5 1.5 0 10-3 0v1H5v-6h1a1.5 1.5 0 100-3H5V5h5z"/>',
    blocks: '<rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><rect x="8" y="3" width="8" height="8" rx="1"/>',
    leaf: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19L13 11"/>',
    heart: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 018.6-4.2L12 7.6l.4-.8A4.8 4.8 0 0121 11c-2 4.6-9 9-9 9z"/>',
    count: '<path d="M5 7h2v10M11 9a2 2 0 114 0c0 2-4 4-4 8h4.5M18.5 7h2.5l-2 3a2.5 2.5 0 11-2 4"/>',
    joystick: '<circle cx="12" cy="7" r="3"/><path d="M12 10v6"/><rect x="4" y="16" width="16" height="5" rx="2"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="M9 21l2.5-6 3 3V21M11.5 15l1-6 3.5 4h3M12.5 9L9 11l-1 3"/>',
    hint: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0012 3z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    back: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    owl: '<circle cx="8.5" cy="10" r="3"/><circle cx="15.5" cy="10" r="3"/><path d="M4 5l3 2M20 5l-3 2M12 13l-1 2h2zM6 15c1 4 3 6 6 6s5-2 6-6"/>',
    hammer: '<path d="M14 6l4 4M5 19l8-8M12 4l3-1 6 6-1 3-3-1-4-4z"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21c.8-4 3.6-6 7-6s6.2 2 7 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.6 0 4.4 1.7 5 5"/>',
    chart: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
    door: '<path d="M6 21V4a1 1 0 011-1h10a1 1 0 011 1v17M3 21h18"/><circle cx="14.5" cy="12" r="1" fill="currentColor"/>',
    mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8 3l4 6 4-6M12 12.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/>',
    pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0114 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    school: '<path d="M3 10l9-6 9 6-9 6z"/><path d="M7 12.5V17c3 2 7 2 10 0v-4.5"/>',
    drum: '<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8M8 3l3 5M16 3l-3 5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    mountain: '<path d="M2 20l7-12 4 6 3-4 6 10z"/><path d="M7.5 11l1.5 1 1-1"/>',
  };
  const svg = (k, cls = '') => `<svg class="si ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || P.spark}</svg>`;
  window.IC = P;
  window.ic = svg;

  // Эмоция беттері (суреттемелер, UI және 3D текстура үшін)
  const FACE = {
    joy: { c: '#ffd23f', e: 'M8.5 10.5h.01M15.5 10.5h.01', m: '<path d="M7.5 14.5c1.2 2.2 2.7 3.2 4.5 3.2s3.3-1 4.5-3.2" stroke-width="1.8"/>' },
    sad: { c: '#7cc4f5', e: '', m: '<path d="M8 17c1.1-1.6 2.4-2.3 4-2.3s2.9.7 4 2.3" stroke-width="1.8"/><path d="M8.6 12.6c-.4 1-.9 1.7-.9 2.2a.9.9 0 001.8 0c0-.5-.5-1.2-.9-2.2z" fill="#2f7bd6" stroke="none"/>' },
    angry: { c: '#ff7a59', e: '', m: '<path d="M8.5 17c1-1 2.2-1.5 3.5-1.5s2.5.5 3.5 1.5" stroke-width="1.8"/><path d="M6.8 8.2l3.3 1.6M17.2 8.2l-3.3 1.6" stroke-width="1.8"/>' },
    fear: { c: '#c9b6ff', e: '', m: '<ellipse cx="12" cy="16.3" rx="2" ry="2.4" stroke-width="1.8"/><path d="M7.5 8.6c.8-.8 1.8-1.1 2.8-1M16.5 8.6c-.8-.8-1.8-1.1-2.8-1" stroke-width="1.5"/>' },
    wow: { c: '#ffb347', e: '', m: '<circle cx="12" cy="16" r="2.2" stroke-width="1.8"/>' },
    love: { c: '#ff8fb1', e: '', m: '<path d="M7.5 14.5c1.2 2.2 2.7 3.2 4.5 3.2s3.3-1 4.5-3.2" stroke-width="1.8"/>', heart: true },
    party: { c: '#7ee081', e: '', m: '<path d="M7 14h10c0 3-2.2 4.4-5 4.4S7 17 7 14z" fill="#3a1f0f" stroke-width="1.4"/>' },
    calm: { c: '#9be3c8', e: '', m: '<path d="M8.5 15.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8" stroke-width="1.8"/>' },
    tired: { c: '#d7c9a8', e: '', m: '<path d="M9.5 16.5h5" stroke-width="1.8"/>' },
    meh: { c: '#b8c4d6', e: '', m: '<path d="M8.5 16.5h7" stroke-width="1.8"/>' },
  };
  const faceSVG = (k, size = 56) => {
    const f = FACE[k] || FACE.joy;
    const eyes = f.heart ? '<path d="M8.5 11.6l-1.7-1.6a1 1 0 011.7-1 1 1 0 011.7 1zM15.5 11.6l-1.7-1.6a1 1 0 011.7-1 1 1 0 011.7 1z" fill="#e0245e" stroke="none"/>'
      : k === 'wow' || k === 'fear' ? '<circle cx="8.8" cy="10.6" r="1.4" fill="#3a1f0f" stroke="none"/><circle cx="15.2" cy="10.6" r="1.4" fill="#3a1f0f" stroke="none"/>'
      : k === 'calm' ? '<path d="M7.6 10.6c.7.7 1.7.7 2.4 0M14 10.6c.7.7 1.7.7 2.4 0" stroke-width="1.5"/>'
      : k === 'tired' ? '<path d="M7.4 10.2h2.8M13.8 10.2h2.8" stroke-width="1.6"/><path d="M8 11.2c.4.5 1.2.5 1.6 0M14.4 11.2c.4.5 1.2.5 1.6 0" stroke-width="1.2"/>'
      : k === 'party' ? '<path d="M7.5 10.5l1.3-1.3 1.3 1.3M13.9 10.5l1.3-1.3 1.3 1.3" stroke-width="1.6"/>'
      : '<circle cx="8.8" cy="10.6" r="1.1" fill="#3a1f0f" stroke="none"/><circle cx="15.2" cy="10.6" r="1.1" fill="#3a1f0f" stroke="none"/>';
    return `<svg class="face" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#3a1f0f" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10.2" fill="${f.c}" stroke="#3a1f0f" stroke-width="1.2"/><circle cx="12" cy="12" r="10.2" fill="url(#fg)" stroke="none" opacity=".0"/>${eyes}${f.m}</svg>`;
  };
  window.FACE_SVG = faceSVG;
  window.FACE_KEYS = Object.keys(FACE);
})();
