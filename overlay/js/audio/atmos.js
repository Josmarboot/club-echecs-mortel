/* Univers sonores (3/3) — le chef d'orchestre : scènes (menu, étude, partie, fin), tension adaptative, fondus enchaînés, réglages,
   interruptions Android, et branchement sur Club.Music (même API) et Club.Sfx.play. Le moteur d'échecs n'est jamais touché. */
(function () {
  'use strict';
  var C = window.Club = window.Club || {}, Music = C.Music, Sfx = C.Sfx, K = C.AtmosKit;
  if (!Music || !Sfx || !K || !K.UNI) return;
  var mk = K.mk, hz = K.hz, rnd = K.rnd, pick = K.pick, clamp = K.clamp, UNI = K.UNI, EVT = K.EVT, evName = K.evName, KEYS = Object.keys(UNI);
  var KEY = 'em-atmos-v1', XF = 2.2;
  var cfg = { universe: 'cathedral', master: 0.9, sfx: 0.8, immersive: true };
  try { var sv = JSON.parse(localStorage.getItem(KEY) || '{}'); if (sv.universe) cfg.universe = String(sv.universe); ['master', 'sfx'].forEach(function (k) { if (typeof sv[k] === 'number') cfg[k] = Math.max(0, Math.min(1, sv[k])); }); if (typeof sv.immersive === 'boolean') cfg.immersive = sv.immersive; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }

  /* ---------- sons des coups (remplacent les sons simples : bois réaliste, impact sombre, échec dérangeant) ---------- */
  try {
    Sfx.define('pose', function () { var K = Sfx.kit, f = 1800 + Math.random() * 500 - 250; K.noise(0, 0.05, 0.3, f, 2.5); K.tone(210 + Math.random() * 30, 0, 0.1, 'sine', 0.3, 120); K.noise(0.004, 0.14, 0.07, 700, 0.8); });
    Sfx.define('prise', function () { var K = Sfx.kit; K.tone(110, 0, 0.35, 'sine', 0.5, 34); K.noise(0, 0.22, 0.3, 500, 0.7); K.tone(80, 0, 0.4, 'triangle', 0.2, 40); K.noise(0.02, 0.08, 0.2, 2200, 1); });
    Sfx.define('echec', function () { var K = Sfx.kit; K.tone(466, 0, 0.8, 'sawtooth', 0.07, 440); K.tone(659, 0, 0.8, 'sawtooth', 0.07, 620); K.tone(880, 0.05, 0.6, 'square', 0.03, 300); });
  } catch (e) {}

  /* ---------- le chef d'orchestre en direct ---------- */
  var A = { ctx: null, E: null, enabled: true, unlocked: false, wanted: null, cur: null, stages: [], ten: 0, moves: 0, consec: 0, musVol: 0.4, timer: null, lastEv: 0, pv: null, pvT: null, surprise: null, log: [], app: null, scene: null, mateT: null };
  function uniKey() { var u = A.pv ? A.pv.key : cfg.universe; if (u === 'surprise') { if (!A.surprise) A.surprise = pick(KEYS); u = A.surprise; } return UNI[u] ? u : 'cathedral'; }
  function kOf(scene, st) {
    var x, imm = st.imm, ten = st.ten;
    if (scene === 'pv') { x = 0.62; ten = Math.max(ten, 0.3); } else if (scene === 'menu') x = 0.16; else if (scene === 'etude') x = 0.3; else if (scene === 'fin') x = 0.38; else x = Math.min(1, 0.14 + st.moves * 0.012 + ten * 0.62);
    if (!imm) { x = Math.min(x, 0.55); ten = Math.min(ten, 0.5); }
    return { x: x, ten: ten, scene: scene, imm: imm, moves: st.moves };
  }
  function live() { return { imm: cfg.immersive, ten: A.ten, moves: A.moves }; }
  function spbOf(u, scene, k) { return 60 / (u.bpm * (scene === 'duel' || scene === 'pv' ? 0.88 + 0.2 * k.x : 1)); }
  function musGain() { return A.musVol * cfg.master * 2; }
  function applyGains() {
    var E = A.E; if (!E) return; var t = A.ctx.currentTime;
    E.mus.gain.setTargetAtTime(musGain(), t, 0.05); E.evb.gain.setTargetAtTime(cfg.sfx * cfg.master * 1.1, t, 0.05);
    try { Sfx.setVolume(clamp(cfg.sfx * cfg.master, 0, 1)); } catch (e) {}
  }
  function ensure() {
    if (A.ctx) return A.ctx;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { A.ctx = new AC(); A.E = mk(A.ctx); A.ctx.onstatechange = onState; applyGains(); } catch (e) { A.ctx = null; A.E = null; }
    return A.ctx;
  }
  function run() { var c = A.ctx; if (c && c.state !== 'running') { try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} } }
  var armed = false;
  function onState() { var c = A.ctx; if (c && c.state !== 'running' && !document.hidden && wantsSound()) rearm(); }
  function rearm() { if (armed) return; armed = true; var h = function () { armed = false; ['touchend', 'pointerdown', 'keydown'].forEach(function (e) { document.removeEventListener(e, h, true); }); run(); }; ['touchend', 'pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, h, true); }); }
  function wantsSound() { return A.enabled && (A.stages.length > 0 || Date.now() - A.lastEv < 5000); }
  function startStage(scene) {
    var c = A.ctx, E = A.E, now = c.currentTime, u = UNI[uniKey()], st = { u: u, key: u.id, scene: scene, bus: c.createGain(), nextT: now + 0.15, i: 0, fading: false };
    st.bus.gain.setValueAtTime(0.0001, now); st.bus.gain.linearRampToValueAtTime(1, now + XF); st.bus.connect(E.mus);
    A.stages.forEach(function (s) { if (!s.fading) fade(s, now); });
    A.stages.push(st); A.cur = scene; sched();
    if (!A.timer) A.timer = setInterval(sched, 400);
  }
  function fade(s, now) { s.fading = true; try { s.bus.gain.cancelScheduledValues(now); s.bus.gain.setTargetAtTime(0.0001, now, 0.7); } catch (e) {} s.dead = now + 4; }
  function sched() {
    var c = A.ctx; if (!c) return; var now = c.currentTime;
    A.stages.forEach(function (s) {
      if (s.fading) return; var guard = 0;
      while (s.nextT < now + 1.7 && guard++ < 6) { var k = kOf(s.scene, live()), spb = spbOf(s.u, s.scene, k); A.E.out = s.bus; try { s.u.bar(A.E, s.nextT, s.i++, spb, k); } catch (e) {} s.nextT += 4 * spb; }
    });
    A.stages = A.stages.filter(function (s) { if (s.fading && now > s.dead) { try { s.bus.disconnect(); } catch (e) {} return false; } return true; });
    A.ten = Math.max(0, A.ten - 0.004);
    if (!A.stages.length && !A.cur && Date.now() - A.lastEv > 5000) { clearInterval(A.timer); A.timer = null; if (c.state === 'running' && !A.pv) { try { c.suspend(); } catch (e) {} } }
  }
  function halt() { var c = A.ctx; clearTimeout(A.mateT); if (c) A.stages.forEach(function (s) { if (!s.fading) fade(s, c.currentTime); }); A.cur = null; }
  function setScene(name) {
    A.wanted = name;
    if (!name) { halt(); return; }
    if (!A.enabled || !A.unlocked) return;
    var c = ensure(); if (!c) return; run();
    if (name === 'duel' && A.scene !== 'duel') { A.moves = 0; A.ten = 0; A.consec = 0; A.surprise = null; }
    A.scene = name;
    var live1 = A.stages.filter(function (s) { return !s.fading; })[0];
    if (live1 && live1.scene === name && live1.key === uniKey() && !A.pv) return;
    startStage(A.pv ? 'pv' : name);
  }
  function unlock() {
    A.unlocked = true; var c = ensure(); if (!c) return; run();
    if (A.wanted && !A.cur) setScene(A.wanted);
  }
  function duck(sec, lvl) { if (!A.E) return; A.E.duck(A.ctx.currentTime, sec == null ? 4 : sec, lvl == null ? 0.12 : lvl); }
  /* un effet ou une cue : joue sur le bus des effets */
  function cue(name, opt) {
    var c = ensure(); if (!c || !A.unlocked) return false; run(); A.lastEv = Date.now();
    var f = EVT[name]; if (!f) return false;
    if (!A.timer) A.timer = setInterval(sched, 400);
    A.E.out = A.E.evb; try { f(A.E, c.currentTime + 0.02, kOf(A.cur || 'duel', live()), UNI[uniKey()]); } catch (e) { return false; }
    return true;
  }
  function handle(name, silent) {
    var n = evName(name); if (!n) return;
    A.log.push({ n: name, e: n, t: Date.now() }); if (A.log.length > 60) A.log.shift();
    if (n === 'move') { A.moves++; A.consec = 0; A.ten = Math.max(0, A.ten - 0.03); } else if (n === 'capture') { A.moves++; A.ten = Math.min(1, A.ten + 0.12); } else if (n === 'check') { A.moves++; A.consec++; A.ten = Math.min(1, A.ten + 0.28 + 0.12 * (A.consec - 1)); }
    if (silent || n === 'move' || !Sfx.isEnabled()) return;
    cue(n);
    if (n === 'mate' || n === 'win' || n === 'lose' || n === 'draw') { clearTimeout(A.mateT); A.mateT = setTimeout(function () { if (A.enabled && A.wanted) { A.scene = 'fin'; startStage('fin'); } }, n === 'mate' ? 6500 : 2500); }
  }
  /* on écoute Sfx.play sans rien changer au jeu : chaque son joué devient un événement pour l'ambiance */
  var sfxPlay = Sfx.play;
  Sfx.play = function (name) { var r = sfxPlay.apply(this, arguments); try { handle(name, r === false); } catch (e) {} return r; };

  /* ---------- Club.Music : même API qu'avant, moteur remplacé ---------- */
  Object.assign(Music, {
    unlock: unlock,
    play: function (n) { setScene(n === 'etude' || n === 'menu' || n === 'duel' || n === 'fin' ? n : 'duel'); },
    stop: function () { A.wanted = null; halt(); },
    setEnabled: function (b) { b = !!b; if (b === A.enabled) return; A.enabled = b; if (!b) halt(); else if (A.wanted) setScene(A.wanted); },
    setVolume: function (v) { A.musVol = clamp(+v || 0, 0, 1); applyGains(); },
    duck: duck, unduck: function () { if (A.E) { var t = A.ctx.currentTime; A.E.duckG.gain.cancelScheduledValues(t); A.E.duckG.gain.setTargetAtTime(1, t, 0.6); } },
    state: function () { return { track: A.enabled && A.cur ? (A.cur === 'pv' ? A.scene : A.cur) : null, ctx: A.ctx ? A.ctx.state : 'aucun', enabled: A.enabled, unlocked: A.unlocked, universe: uniKey() }; }
  });

  /* interruptions : appli en arrière-plan, appel, verrouillage de l'écran */
  function hide() { if (A.ctx && A.ctx.state === 'running') { try { A.ctx.suspend(); } catch (e) {} } }
  function show() { if (A.ctx && A.unlocked && (A.cur || wantsSound())) run(); }
  var onVis = function () { if (document.hidden) hide(); else show(); };
  document.addEventListener('visibilitychange', onVis); window.addEventListener('pagehide', hide); window.addEventListener('pageshow', show); document.addEventListener('pause', hide); document.addEventListener('resume', show);
  /* première touche de l'écran : le son est autorisé par le navigateur */
  var first = function () { ['pointerdown', 'touchend', 'keydown'].forEach(function (e) { document.removeEventListener(e, first, true); }); unlock(); };
  ['pointerdown', 'touchend', 'keydown'].forEach(function (e) { document.addEventListener(e, first, true); });

  /* ---------- l'API publique ---------- */
  function render(key, scene, sec, o) {
    o = o || {}; var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, u = UNI[key]; if (!OAC || !u) return Promise.resolve(null);
    var sr = o.rate || 32000, oc = new OAC(2, Math.floor(sr * sec), sr), E = mk(oc), st = { imm: o.imm !== false, ten: o.ten || 0, moves: o.moves || 0 };
    E.mus.gain.value = (o.vol == null ? 0.4 : o.vol) * cfg.master * 2; E.evb.gain.value = cfg.sfx * cfg.master * 1.1;
    var t = 0.05, i = 0; E.out = E.mus;
    while (t < sec) { var k = kOf(scene, st), spb = spbOf(u, scene, k); u.bar(E, t, i++, spb, k); t += 4 * spb; }
    (o.events || []).forEach(function (ev) { var f = EVT[evName(ev.name) || ev.name]; if (f) { E.out = E.evb; f(E, ev.t, kOf(scene, st), u); } });
    return oc.startRendering().then(function (b) { return { rate: sr, left: b.getChannelData(0), right: b.getChannelData(1) }; });
  }
  C.Atmos = {
    universes: KEYS.map(function (k) { return { id: k, n: UNI[k].n, d: UNI[k].d }; }).concat([{ id: 'surprise', n: 'Surprise', d: 'Un univers différent est choisi au hasard à chaque nouvelle partie.' }]),
    config: function () { return JSON.parse(JSON.stringify(cfg)); },
    setConfig: function (o) {
      o = o || {}; var changed = false;
      if (o.universe && (UNI[o.universe] || o.universe === 'surprise') && o.universe !== cfg.universe) { cfg.universe = o.universe; A.surprise = null; changed = true; }
      ['master', 'sfx'].forEach(function (k) { if (typeof o[k] === 'number') cfg[k] = clamp(o[k], 0, 1); });
      if (typeof o.immersive === 'boolean') cfg.immersive = o.immersive;
      save(); applyGains(); if (changed && A.wanted && A.cur) setScene(A.wanted);
    },
    unlock: unlock, init: function () { return !!ensure(); },
    setScene: setScene, event: function (n, o) { handle(n, o && o.silent); }, setTension: function (v) { A.ten = clamp(+v || 0, 0, 1); },
    preview: function (key, ms) {
      if (!UNI[key] && key !== 'surprise') return false; A.unlocked = true; var c = ensure(); if (!c) return false; run();
      clearTimeout(A.pvT); A.pv = { key: key === 'surprise' ? pick(KEYS) : key }; startStage('pv');
      A.pvT = setTimeout(function () { A.pv = null; if (A.enabled && A.wanted) { A.cur = A.wanted; startStage(A.wanted); } else halt(); }, ms || 9000); return true;
    },
    testEvent: function (n) { A.unlocked = true; ensure(); run(); return cue(n); },
    stop: function () { clearTimeout(A.pvT); A.pv = null; A.wanted = null; halt(); },
    state: function () { var s = Music.state(); s.tension = A.ten; s.moves = A.moves; s.stages = A.stages.length; s.log = A.log.slice(-10); s.scene = A.cur; return s; },
    levels: function () { if (!A.E) return { rms: 0, peak: 0 }; var d = new Float32Array(1024), i, s = 0, p = 0; A.E.an.getFloatTimeDomainData(d); for (i = 0; i < d.length; i++) { s += d[i] * d[i]; if (Math.abs(d[i]) > p) p = Math.abs(d[i]); } return { rms: Math.sqrt(s / d.length), peak: p }; },
    render: render, EVENTS: Object.keys(EVT),
    bindApp: function (h) { A.app = h; },
    appSettings: function () { return A.app && A.app.get ? A.app.get() : null },
    setApp: function (k, v) { if (A.app && A.app.set) A.app.set(k, v); },
    dispose: function () { clearInterval(A.timer); clearTimeout(A.pvT); clearTimeout(A.mateT); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', hide); window.removeEventListener('pageshow', show); document.removeEventListener('pause', hide); document.removeEventListener('resume', show); Sfx.play = sfxPlay; if (A.ctx) { try { A.ctx.close(); } catch (e) {} } A.ctx = null; A.E = null; A.stages = []; A.cur = null; }
  };
})();
