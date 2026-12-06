/* Impact des captures : vibration du téléphone + « sting » sonore qui fait peur, plus fort quand la pièce est importante.
   - Vibration : plugin Android « Haptics » s'il est présent (il déclare la permission VIBRATE), sinon navigator.vibrate.
   - Sons : synthétisés (aucun fichier), ajoutés au moteur de sons existant (Sfx.define). Jouables aussi en test hors ligne (Sfx.render).
   - Rien ici ne touche au jeu d'échecs : app.js appelle Impact.onMove(info, faits, qui) après chaque coup. */
(function () {
  var C = window.Club = window.Club || {}, S = C.Sfx;
  var cfg = { vib: true, sting: true, power: 1 };      /* power : 0.6 doux, 1 moyen, 1.5 fort */
  var log = [], timers = [];

  /* ---------- vibration ---------- */
  function haptics() { try { var c = window.Capacitor; if (c && c.isPluginAvailable && c.isPluginAvailable('Haptics') && c.Plugins && c.Plugins.Haptics) return c.Plugins.Haptics; } catch (e) {} return null; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  /* pattern : [vibre, pause, vibre, pause, …] en millisecondes */
  function buzz(pattern, force) {
    if (!cfg.vib && !force) return false;
    var p = (Array.isArray(pattern) ? pattern : [pattern]).map(function (x) { return Math.max(1, Math.round(x * cfg.power)); });
    log.push({ t: Date.now(), p: p });
    if (log.length > 40) log.shift();
    var h = haptics();
    if (h && h.vibrate) {
      clearTimers(); var at = 0;
      p.forEach(function (ms, i) { if (i % 2 === 0) { var d = ms, w = at; timers.push(setTimeout(function () { try { h.vibrate({ duration: d }); } catch (e) {} }, w)); } at += ms; });
      return true;
    }
    try { if (navigator.vibrate) { navigator.vibrate(p); return true; } } catch (e) {}
    return false;
  }

  /* ---------- sons qui font peur ---------- */
  var K = S && S.kit;
  /* note qui gonfle puis s'éteint (contrairement à tone(), qui est un coup sec) */
  function swell(f0, f1, t0, dur, type, gain, lp) {
    var c = K.ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0, out = g;
    o.type = type || 'sawtooth'; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (lp) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(K.out()); o.start(t); o.stop(t + dur + 0.05);
  }
  /* cri aigu qui monte, avec vibrato : le « sting » classique des films d'horreur */
  function screech(t0, dur, from, to, gain) {
    var c = K.ctx(), t = c.currentTime + t0, g = c.createGain(), bp = c.createBiquadFilter(), i, o, lfo = c.createOscillator(), lg = c.createGain();
    bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(from * 1.5, t); bp.frequency.exponentialRampToValueAtTime(to * 1.5, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lfo.frequency.value = 9; lg.gain.value = from * 0.04; lfo.connect(lg);
    [1, 1.012, 0.994].forEach(function (d) { o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(from * d, t); o.frequency.exponentialRampToValueAtTime(to * d, t + dur); lg.connect(o.frequency); o.connect(bp); o.start(t); o.stop(t + dur + 0.05); });
    bp.connect(g); g.connect(K.out()); lfo.start(t); lfo.stop(t + dur + 0.05);
  }
  function boom(t0, f0, f1, dur, gain) { K.tone(f0, t0, dur, 'sine', gain, f1); K.noise(t0, dur * 0.7, gain * 0.6, 160, 0.6); }

  /* tu captures : coup de marteau puis nappe dissonante (la gravité dépend de la pièce prise) */
  function stingMinor() { boom(0, 150, 60, .35, .7); K.noise(0, .1, .5, 2600, 1); swell(466, 440, 0, .8, 'triangle', .32); swell(494, 466, 0, .8, 'triangle', .28); swell(698, 659, .05, .7, 'sine', .12); }
  function stingRook() { boom(0, 100, 36, .8, .95); swell(110, 98, 0, 1.2, 'sawtooth', .13, 700); swell(116.5, 104, 0, 1.2, 'sawtooth', .11, 700); swell(164.8, 150, .1, 1.1, 'sawtooth', .08, 900); K.noise(.05, .5, .5, 700, .8); }
  function stingQueen() { boom(0, 90, 30, 1.0, 1); screech(0.02, .9, 700, 2600, .2); swell(220, 208, 0, 1.6, 'sawtooth', .12, 1300); swell(233, 220, 0, 1.6, 'sawtooth', .1, 1300); swell(349, 330, .1, 1.5, 'sawtooth', .07, 1500); K.noise(0, .35, .7, 3400, .6); }
  /* tu perds une pièce : plus lent, plus sombre, ça descend (on te l'arrache) */
  function stingLoseMinor() { boom(0, 120, 45, .5, .8); swell(330, 262, 0, 1.0, 'triangle', .3); swell(349, 277, 0, 1.0, 'triangle', .26); K.noise(.1, .4, .35, 500, .8); }
  function stingLoseRook() { boom(0, 80, 28, 1.0, 1); swell(147, 82, 0, 1.4, 'sawtooth', .14, 600); swell(155.6, 87, 0, 1.4, 'sawtooth', .12, 600); K.noise(0, .8, .55, 260, .6); K.tone(60, .55, .14, 'sine', .8, 40); K.tone(60, .78, .12, 'sine', .6, 40); }
  function stingLoseQueen() { boom(0, 70, 24, 1.3, 1); screech(0.05, 1.2, 2200, 520, .2); swell(196, 98, 0, 1.9, 'sawtooth', .13, 900); swell(207.7, 104, 0, 1.9, 'sawtooth', .11, 900); K.noise(0, .5, .8, 220, .5); K.tone(60, .9, .14, 'sine', .9, 40); K.tone(60, 1.15, .12, 'sine', .7, 40); }
  var STING = { minor: 'stg_minor', rook: 'stg_rook', queen: 'stg_queen', lose_minor: 'stg_lose_minor', lose_rook: 'stg_lose_rook', lose_queen: 'stg_lose_queen' };
  if (K) { S.define('stg_minor', stingMinor); S.define('stg_rook', stingRook); S.define('stg_queen', stingQueen); S.define('stg_lose_minor', stingLoseMinor); S.define('stg_lose_rook', stingLoseRook); S.define('stg_lose_queen', stingLoseQueen); }

  /* vibrations : plus la pièce est grosse, plus c'est long ; quand c'est toi qui perds, c'est plus lourd */
  var BUZZ = {
    pawn: [22], minor: [38, 40, 48], rook: [60, 45, 80, 45, 110], queen: [90, 50, 90, 50, 200, 60, 260],
    lose_pawn: [40], lose_minor: [70, 50, 90], lose_rook: [110, 60, 130, 60, 190], lose_queen: [160, 70, 160, 70, 280, 80, 420],
    check: [35, 60, 35], check_you: [60, 70, 60, 70, 120], mate: [200, 90, 200, 90, 450]
  };
  var CLASS = { Q: 'queen', R: 'rook', B: 'minor', N: 'minor', P: 'pawn' };

  /* après chaque coup. actor : 'you' | 'bot' | 'w' | 'b' (partie à deux : personne ne « perd », on traite comme une prise normale) */
  function onMove(info, f, actor) {
    f = f || {}; var res = { vib: null, sting: null }, kind = null, lose = actor === 'bot';
    if (info && info.mate) { res.vib = 'mate'; buzz(BUZZ.mate); return res; }
    if (f.capture) {
      kind = CLASS[String(f.capture).toUpperCase()] || 'pawn';
      var key = (lose ? 'lose_' : '') + kind;
      res.vib = key; buzz(BUZZ[key]);
      if (cfg.sting && STING[key] && S && S.play) { res.sting = STING[key]; S.play(STING[key]); }
    } else if (f.check) { res.vib = lose ? 'check_you' : 'check'; buzz(BUZZ[res.vib]); }
    log.push({ t: Date.now(), ev: res }); if (log.length > 40) log.shift();
    return res;
  }

  C.Impact = {
    onMove: onMove, buzz: buzz, BUZZ: BUZZ, STING: STING,
    configure: function (o) { o = o || {}; if (o.vib != null) cfg.vib = !!o.vib; if (o.sting != null) cfg.sting = !!o.sting; if (o.power != null) cfg.power = Math.max(0.3, Math.min(2, +o.power)); },
    config: function () { return Object.assign({}, cfg); },
    /* bouton « Tester » des réglages */
    test: function (key) { buzz(BUZZ[key || 'queen'], true); if (S) S.play(STING[key || 'queen'] || 'stg_queen'); },
    log: function () { return log.slice(); }, haptics: function () { return !!haptics(); }
  };
})();
