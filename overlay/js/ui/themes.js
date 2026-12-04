/* Apparence : échiquiers (textures peintes par le code), décors, styles de pièces et leurs « sprites » (pièces 3D photographiées de face). */
(function () {
  var C = window.Club = window.Club || {}, T = window.THREE, KEY = 'em-look-v1';
  var look = { board: 'noyer', pieces: 'bois', stage: 'lune' };
  try { Object.assign(look, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(look)); } catch (e) {} }
  function rng(seed) { var s = (seed | 0) % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function shade(hex, f) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; function k(v) { return Math.max(0, Math.min(255, Math.round(v * f))); } return 'rgb(' + k(r) + ',' + k(g) + ',' + k(b) + ')'; }

  /* ---------- échiquiers ---------- */
  var BOARDS = [
    { id: 'noyer', n: 'Noyer et érable', kind: 'wood', l: '#ead4a8', d: '#8a5530' },
    { id: 'marbre', n: 'Marbre royal', kind: 'marble', l: '#efe9dc', d: '#1d1b22', vl: 'rgba(185,150,80,.5)', vd: 'rgba(225,200,130,.45)' },
    { id: 'crypte', n: 'Crypte améthyste', kind: 'stone', l: '#b9a8d8', d: '#2f1b50' },
    { id: 'sang', n: 'Sang et os', kind: 'marble', l: '#ddd3c2', d: '#2b0b10', vl: 'rgba(120,70,60,.45)', vd: 'rgba(190,20,50,.55)' },
    { id: 'glace', n: 'Glace éternelle', kind: 'marble', l: '#eaf4ff', d: '#6d92b8', vl: 'rgba(255,255,255,.7)', vd: 'rgba(220,240,255,.6)' },
    { id: 'emeraude', n: 'Émeraude', kind: 'plain', l: '#efefd6', d: '#5b8a48' }
  ];
  function paintSq(x, px, py, s, th, light, r) {
    var base = light ? th.l : th.d, i, n;
    x.save(); x.beginPath(); x.rect(px, py, s, s); x.clip();
    var g = x.createLinearGradient(px, py, px + s, py + s), t = .94 + r() * .12;
    g.addColorStop(0, shade(base, t * 1.05)); g.addColorStop(1, shade(base, t * .93)); x.fillStyle = g; x.fillRect(px, py, s, s);
    if (th.kind === 'wood') {
      var ph = r() * 6.28, ang = (r() - .5) * .25;
      x.translate(px + s / 2, py + s / 2); x.rotate(ang + (light ? 0 : 1.5708)); x.translate(-s / 2, -s / 2);
      for (i = 0; i < 46; i++) {
        var yy = r() * s * 1.2 - s * .1, w = .5 + r() * 1.8, a = .05 + r() * .16, amp = 2 + r() * 7, fr = .02 + r() * .05;
        x.strokeStyle = r() > .45 ? 'rgba(60,30,10,' + a + ')' : 'rgba(255,240,205,' + a * .9 + ')'; x.lineWidth = w; x.beginPath();
        for (n = -4; n <= s + 4; n += 6) { var q = yy + Math.sin(n * fr + ph + i) * amp + Math.sin(n * fr * 2.3 + i * 1.7) * amp * .4; if (n === -4) x.moveTo(n, q); else x.lineTo(n, q); }
        x.stroke();
      }
      for (i = 0; i < 7; i++) { var bx = r() * s, by = r() * s, br = 6 + r() * 18, gg = x.createRadialGradient(bx, by, 0, bx, by, br); gg.addColorStop(0, 'rgba(80,40,15,' + (.05 + r() * .09) + ')'); gg.addColorStop(1, 'rgba(80,40,15,0)'); x.fillStyle = gg; x.fillRect(bx - br, by - br, br * 2, br * 2); }
    } else if (th.kind === 'marble') {
      for (n = 0; n < s * 1.3; n++) { x.fillStyle = 'rgba(' + (light ? '140,125,105' : '110,90,150') + ',' + (r() * .05) + ')'; x.fillRect(px + r() * s, py + r() * s, 1 + r() * 7, 1 + r() * 4); }
      for (n = 0; n < 4; n++) {
        var vx = px + r() * s, vy = py + r() * s; x.strokeStyle = light ? th.vl : th.vd; x.lineWidth = .5 + r() * (n ? 1.2 : 2.2); x.beginPath(); x.moveTo(vx, vy);
        for (i = 0; i < 7; i++) { vx += (r() - .35) * s * .3; vy += (r() - .5) * s * .3; x.quadraticCurveTo(vx + (r() - .5) * s * .2, vy + (r() - .5) * s * .2, vx, vy); }
        x.stroke();
      }
    } else if (th.kind === 'stone') {
      for (n = 0; n < s * 2.2; n++) { x.fillStyle = 'rgba(' + (light ? '60,40,100' : '170,120,255') + ',' + (r() * .09) + ')'; x.fillRect(px + r() * s, py + r() * s, 1 + r() * 4, 1 + r() * 4); }
      x.strokeStyle = light ? 'rgba(70,40,110,.35)' : 'rgba(190,140,255,.25)'; x.lineWidth = 1;
      for (n = 0; n < 2; n++) { var cx = px + r() * s, cy = py + r() * s; x.beginPath(); x.moveTo(cx, cy); for (i = 0; i < 5; i++) { cx += (r() - .5) * s * .35; cy += (r() - .5) * s * .35; x.lineTo(cx, cy); } x.stroke(); }
      if (!light) { x.strokeStyle = 'rgba(230,190,90,.35)'; x.lineWidth = 1.2; x.beginPath(); x.arc(px + s / 2, py + s / 2, s * .3, 0, 6.283); x.stroke(); }
    } else {
      for (n = 0; n < s * 1.5; n++) { x.fillStyle = 'rgba(0,0,0,' + (r() * .035) + ')'; x.fillRect(px + r() * s, py + r() * s, 1 + r() * 3, 1 + r() * 3); }
    }
    x.restore();
    x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(px, py, s, 1.5); x.fillRect(px, py, 1.5, s);
    x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(px, py + s - 1.5, s, 1.5); x.fillRect(px + s - 1.5, py, 1.5, s);
  }
  var boardCache = {};
  function boardURL(id, sq, fmt) {
    var th = BOARDS.filter(function (b) { return b.id === id; })[0] || BOARDS[0], key = id + sq + (fmt || ''); if (boardCache[key]) return boardCache[key];
    var N = fmt === 'mini' ? 2 : 8, c = cv(sq * N, sq * N), x = c.getContext('2d'), r = rng(id.length * 977 + 31), row, col;
    for (row = 0; row < N; row++) for (col = 0; col < N; col++) paintSq(x, col * sq, row * sq, sq, th, (row + col) % 2 === 0, r);
    return (boardCache[key] = c.toDataURL('image/jpeg', .86));
  }

  /* ---------- décors ---------- */
  var STAGES = [{ id: 'lune', n: 'Nuit de pleine lune' }, { id: 'cosmos', n: 'Dans l\'espace' }, { id: 'crypte', n: 'Crypte aux torches' }];
  function blob(x, cx, cy, rx, ry, col, a) { var g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); x.save(); x.translate(cx, cy); x.scale(rx, ry); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 6.283); x.fill(); x.restore(); }
  var stageCache = {};
  function stageURL(id) {
    if (stageCache[id]) return stageCache[id];
    var W = 360, H = 640, c = cv(W, H), x = c.getContext('2d'), r = rng(id.length * 131 + 7), i, g;
    if (id === 'cosmos') {
      g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05030d'); g.addColorStop(.6, '#120726'); g.addColorStop(1, '#1b0a2e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      blob(x, 90, 140, 210, 150, 'rgba(120,60,220,A)', .5); blob(x, 290, 330, 190, 130, 'rgba(210,60,160,A)', .32); blob(x, 120, 520, 220, 120, 'rgba(40,120,220,A)', .35);
      for (i = 0; i < 260; i++) { var sz = r() < .06 ? 1.6 : .7, al = .35 + r() * .65; x.fillStyle = 'rgba(255,255,255,' + al + ')'; x.fillRect(r() * W, r() * H, sz, sz); }
      blob(x, 290, 90, 38, 38, 'rgba(255,200,150,A)', .9); blob(x, 290, 90, 80, 80, 'rgba(255,170,120,A)', .18);
    } else if (id === 'crypte') {
      g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0610'); g.addColorStop(1, '#1a0f24'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (i = 0; i < 4; i++) { var ax = 45 + i * 90; x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.moveTo(ax - 38, 360); x.lineTo(ax - 38, 150); x.quadraticCurveTo(ax, 70, ax + 38, 150); x.lineTo(ax + 38, 360); x.fill(); }
      for (i = 0; i < 900; i++) { x.fillStyle = 'rgba(' + (r() < .5 ? '255,255,255' : '0,0,0') + ',' + r() * .04 + ')'; x.fillRect(r() * W, r() * 360, 2 + r() * 6, 1 + r() * 3); }
      blob(x, 50, 110, 70, 90, 'rgba(255,140,50,A)', .55); blob(x, 310, 110, 70, 90, 'rgba(255,140,50,A)', .55); blob(x, 180, 420, 240, 90, 'rgba(160,90,255,A)', .2);
      g = x.createLinearGradient(0, 520, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.65)'); x.fillStyle = g; x.fillRect(0, 520, W, 120);
    } else {
      g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0d13'); g.addColorStop(.5, '#272c36'); g.addColorStop(1, '#0d0f12'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (i = 0; i < 34; i++) blob(x, r() * W, 20 + r() * 330, 70 + r() * 120, 24 + r() * 40, 'rgba(150,158,172,A)', .06 + r() * .1);
      blob(x, 105, 190, 120, 120, 'rgba(210,215,225,A)', .22);
      x.save(); x.beginPath(); x.arc(105, 190, 62, 0, 6.283); x.clip(); g = x.createRadialGradient(95, 180, 5, 105, 190, 66); g.addColorStop(0, '#e9ecf1'); g.addColorStop(1, '#8c929e'); x.fillStyle = g; x.fillRect(35, 120, 140, 140);
      for (i = 0; i < 22; i++) { x.fillStyle = 'rgba(70,75,88,' + (.1 + r() * .22) + ')'; x.beginPath(); x.arc(60 + r() * 90, 140 + r() * 100, 3 + r() * 11, 0, 6.283); x.fill(); } x.restore();
      for (i = 0; i < 8; i++) blob(x, r() * W, 150 + r() * 230, 120 + r() * 80, 20 + r() * 20, 'rgba(120,128,142,A)', .1 + r() * .1);
      g = x.createLinearGradient(0, 470, 0, H); g.addColorStop(0, '#1c1b19'); g.addColorStop(1, '#070706'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 480); x.quadraticCurveTo(120, 450, 220, 478); x.quadraticCurveTo(300, 498, W, 470); x.lineTo(W, H); x.lineTo(0, H); x.fill();
      for (i = 0; i < 700; i++) { var gx = r() * W, gy = 480 + r() * 160; x.strokeStyle = 'rgba(' + (r() < .5 ? '90,86,76' : '8,8,6') + ',' + (.15 + r() * .35) + ')'; x.lineWidth = 1; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (r() - .5) * 6, gy - 5 - r() * 12); x.stroke(); }
      blob(x, 180, 470, 260, 36, 'rgba(160,168,180,A)', .22);
    }
    return (stageCache[id] = c.toDataURL('image/jpeg', .82));
  }

  /* ---------- sprites : chaque pièce 3D photographiée de face, fond transparent ---------- */
  var SW = 192, SH = 288, S = null, sprites = {};
  function sprInit() {
    var r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(SW, SH, false); r.setClearColor(0x000000, 0);
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    var sc = new T.Scene(), ec = cv(512, 256), x = ec.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#d9d4cc'); g.addColorStop(.5, '#6a6068'); g.addColorStop(1, '#1d1620'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    blob(x, 130, 70, 110, 50, 'rgba(255,250,240,A)', 1); blob(x, 400, 80, 60, 40, 'rgba(210,225,255,A)', .8); blob(x, 260, 200, 150, 40, 'rgba(255,170,100,A)', .6);
    var tx = new T.CanvasTexture(ec); tx.mapping = T.EquirectangularReflectionMapping; var pm = new T.PMREMGenerator(r); sc.environment = pm.fromEquirectangular(tx).texture; pm.dispose(); tx.dispose();
    sc.add(new T.AmbientLight(0xffffff, .38)); var k = new T.DirectionalLight(0xfff2e0, 1.05); k.position.set(-2.5, 4, 5); sc.add(k);
    var rim = new T.DirectionalLight(0xbcd0ff, .6); rim.position.set(3, 2, -3); sc.add(rim);
    var cam = new T.OrthographicCamera(-.5, .5, .78, -.72, .1, 30), tilt = .26, d = 8;
    cam.position.set(0, .62 + d * Math.sin(tilt), d * Math.cos(tilt)); cam.lookAt(0, .62, 0);
    S = { r: r, sc: sc, cam: cam };
  }
  function sprite(ch) {
    if (!T || !C.Pieces3D) return null;
    var st = C.Pieces3D.style(), key = st + ch; if (sprites[key]) return sprites[key];
    try {
      if (!S) sprInit();
      var white = ch === ch.toUpperCase(), g = C.Pieces3D.build(ch);
      if (ch.toUpperCase() === 'N') g.rotation.y = white ? Math.PI / 2 - .4 : -Math.PI / 2 + .4;
      g.scale.set(1, .88, 1); S.sc.add(g); S.r.render(S.sc, S.cam); S.sc.remove(g);
      return (sprites[key] = S.r.domElement.toDataURL('image/png'));
    } catch (e) { return null; }
  }
  function applyBoard() {
    var st = document.getElementById('boardTheme'); if (!st) { st = document.createElement('style'); st.id = 'boardTheme'; document.head.appendChild(st); }
    st.textContent = '.board.tx{background-image:url(' + boardURL(look.board, 128) + ');background-size:100% 100%}';
  }
  function setPieces(id) { if (C.Pieces3D && C.Pieces3D.styles[id]) { C.Pieces3D.setStyle(id); } }
  function init() { setPieces(look.pieces); try { applyBoard(); } catch (e) {} }
  C.Themes = {
    look: look, BOARDS: BOARDS, STAGES: STAGES, init: init,
    styles: function () { return C.Pieces3D ? Object.keys(C.Pieces3D.styles).map(function (k) { return { id: k, n: C.Pieces3D.styles[k].n }; }) : []; },
    set: function (what, id) { look[what] = id; save(); if (what === 'pieces') setPieces(id); if (what === 'board') applyBoard(); },
    boardURL: boardURL, stageURL: stageURL, applyBoard: applyBoard, sprite: sprite,
    preview: function (id) { return boardURL(id, 40, 'mini'); }
  };
  init();
})();
