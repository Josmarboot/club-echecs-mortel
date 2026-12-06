/* Sons synthétisés avec Web Audio : aucun fichier audio. Le contexte démarre au premier toucher de l'utilisateur. */
(function () {
  var ctx = null, master = null, noiseBuf = null, unlocked = false, enabled = true, vol = 0.7;
  var played = [];
  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock() {
    unlocked = true;
    var c = ensure();
    if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
  }
  function tone(freq, t0, dur, type, gain, slideTo) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t0, dur, gain, freq, q) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + t0;
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  }
  function arp(notes, step, type, gain, len) { notes.forEach(function (n, i) { tone(n, i * step, len || 0.22, type || 'sine', gain || 0.3); }); }
  function pose(o) { noise(o, 0.05, 0.5, 1400, 1.2); tone(180, o, 0.12, 'sine', 0.5, 90); }
  var SOUNDS = {
    pose: function () { pose(0); },
    prise: function () { noise(0, 0.12, 0.8, 900, 0.8); tone(140, 0, 0.18, 'triangle', 0.6, 70); noise(0.06, 0.1, 0.4, 2200, 1); },
    roque: function () { pose(0); pose(0.14); },
    echec: function () { tone(660, 0, 0.12, 'triangle', 0.35); tone(880, 0.12, 0.2, 'triangle', 0.35); },
    mat: function () { tone(110, 0, 1.6, 'sine', 0.6); tone(165, 0, 1.4, 'sine', 0.35); tone(220.5, 0, 1.2, 'sine', 0.25); noise(0, 0.25, 0.5, 600, 0.6); arp([392, 494, 587, 784], 0.16, 'triangle', 0.3, 0.3); },
    promotion: function () { arp([523, 659, 784, 1047], 0.08, 'sine', 0.3, 0.2); },
    refus: function () { tone(150, 0, 0.15, 'square', 0.12); },
    ok: function () { arp([523, 659, 784], 0.09, 'sine', 0.32); },
    rate: function () { tone(330, 0, 0.16, 'triangle', 0.3); tone(247, 0.16, 0.22, 'triangle', 0.3); },
    victoire: function () { arp([392, 523, 659, 784, 1047], 0.12, 'triangle', 0.32, 0.3); },
    defaite: function () { arp([392, 349, 294, 220], 0.2, 'triangle', 0.3, 0.35); },
    nulle: function () { arp([440, 440], 0.22, 'sine', 0.3, 0.3); },
    rang: function () { tone(262, 0, 0.7, 'triangle', 0.25); tone(330, 0, 0.7, 'triangle', 0.25); tone(392, 0, 0.7, 'triangle', 0.25); arp([523, 659, 784, 1047, 1319], 0.1, 'sine', 0.28, 0.3); },
    clic: function () { tone(900, 0, 0.04, 'sine', 0.15); },
    tonnerre: function () { noise(0, 1.8, 0.9, 120, 0.5); noise(0.05, 1.2, 0.6, 300, 0.4); tone(55, 0, 1.6, 'sawtooth', 0.35, 30); },
    cloche: function () { tone(98, 0, 3, 'sine', 0.5); tone(196.5, 0, 2.6, 'sine', 0.3); tone(294, 0, 2, 'sine', 0.18); },
    coeur: function () { tone(60, 0, 0.14, 'sine', 0.7, 40); tone(60, 0.22, 0.12, 'sine', 0.5, 40); },
    rire: function () { [0, .12, .24, .36].forEach(function (d, i) { tone(300 + i * 60, d, 0.1, 'square', 0.12, 200 + i * 40); }); },
    matB: function () { [0, .3].forEach(function (d, i) { noise(d, .2, .7, 5200, .8); tone(2400 + i * 700, d + .03, .7, 'sine', .16, 1900 + i * 500); tone(3300 + i * 600, d + .03, .5, 'sine', .08); }); setTimeout(function () { SOUNDS.cloche(); }, 650); },
    matN: function () { var i, t; for (i = 0; i < 10; i++) { t = i * .12 - i * i * .004; noise(t, .08, .55, 320, 1); tone(95, t, .09, 'sine', .45, 60); } tone(620, .45, .9, 'sawtooth', .22, 1150); tone(1150, .95, .6, 'sawtooth', .16, 430); setTimeout(function () { SOUNDS.tonnerre(); }, 1100); },
    matR: function () { noise(0, 1.5, .9, 180, .5); noise(0, .7, .8, 900, .7); tone(45, 0, 1.4, 'sine', .9, 26); [1, 1.3, 1.6, 1.9, 2.2].forEach(function (d) { noise(d, .12, .3, 700 + Math.random() * 900, 1); tone(120, d, .1, 'sine', .2, 70); }); setTimeout(function () { SOUNDS.cloche(); }, 900); },
    matP: function () { [0, .4, .8].forEach(function (d) { tone(120, d, .4, 'sine', .85, 42); noise(d, .15, .55, 220, 1); }); tone(90, 1.4, .8, 'sine', 1, 30); noise(1.4, .5, .8, 300, .6); setTimeout(function () { SOUNDS.cloche(); }, 1500); },
    matQ: function () { [220, 261.6, 329.6, 440, 110].forEach(function (f) { tone(f, 0, 2.8, 'sawtooth', .07, f * 1.01); }); [0, .15, .4].forEach(function (d) { noise(d, .3, .8, 3200, .5); }); SOUNDS.tonnerre(); setTimeout(function () { SOUNDS.cloche(); }, 500); },
    matK: function () { SOUNDS.matscene(); },
    matscene: function () { SOUNDS.tonnerre(); setTimeout(function () { SOUNDS.cloche(); }, 350); setTimeout(function () { SOUNDS.coeur(); }, 1400); setTimeout(function () { SOUNDS.coeur(); }, 2200); }
  };
  function play(name) {
    played.push(name + (enabled && unlocked ? '' : ':muet'));
    if (!enabled || !unlocked || !SOUNDS[name]) return false;
    var c = ensure(); if (!c) return false;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    try { SOUNDS[name](); return true; } catch (e) { return false; }
  }
  /* Ambiance de crypte : bourdon grave + vent filtré + goutte d'eau de temps en temps. */
  var amb = null;
  function ambience(on) {
    if (!on) { if (amb) { try { amb.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); var a = amb; setTimeout(function () { try { a.o1.stop(); a.o2.stop(); a.src.stop(); } catch (e) {} }, 1500); } catch (e) {} clearInterval(amb && amb.iv); amb = null; } return; }
    if (amb || !enabled || !unlocked) return;
    var c = ensure(); if (!c) return;
    var g = c.createGain(); g.gain.value = 0.0001; g.connect(master); g.gain.setTargetAtTime(0.16, c.currentTime, 1.2);
    var o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'sine'; o1.frequency.value = 41; o2.frequency.value = 61.5;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140; o1.connect(lp); lp.connect(g); o2.connect(g);
    var nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0), i; for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = nb; src.loop = true; var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 400; bp.Q.value = 0.6;
    var ng = c.createGain(); ng.gain.value = 0.05; src.connect(bp); bp.connect(ng); ng.connect(g);
    var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.15; lg.gain.value = 200; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    o1.start(); o2.start(); src.start();
    amb = { g: g, o1: o1, o2: o2, src: src, iv: setInterval(function () { if (enabled && ctx) tone(1200 + Math.random() * 600, 0, 0.25, 'sine', 0.05, 500); }, 7000) };
  }
  /* Outils pour ajouter des sons depuis un autre fichier (impact.js) et pour les mesurer : render() joue un son dans un contexte « hors ligne »
     (calculé, pas joué) et rend les échantillons, ce qui permet de tester le vrai signal sans haut-parleur. */
  function render(name, sec) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC || !SOUNDS[name]) return Promise.resolve(null);
    var sr = 44100, off = new OAC(2, Math.floor(sr * (sec || 2)), sr), keep = { c: ctx, m: master, nb: noiseBuf };
    ctx = off; master = off.createGain(); master.gain.value = vol; master.connect(off.destination); noiseBuf = null;
    try { SOUNDS[name](); } catch (e) { ctx = keep.c; master = keep.m; noiseBuf = keep.nb; return Promise.resolve(null); }
    var p = off.startRendering();
    ctx = keep.c; master = keep.m; noiseBuf = keep.nb;
    return p.then(function (buf) { return { rate: sr, left: buf.getChannelData(0), right: buf.getChannelData(1) }; });
  }
  var kit = { ctx: function () { return ctx; }, out: function () { return master; }, tone: tone, noise: noise, arp: arp };
  var api = {
    define: function (name, fn) { SOUNDS[name] = fn; api.names = Object.keys(SOUNDS); }, render: render, kit: kit,
    ambience: ambience, state: function () { return { ctx: ctx ? ctx.state : 'aucun', unlocked: unlocked, enabled: enabled }; },
    unlock: unlock, play: play, names: Object.keys(SOUNDS), played: played,
    setEnabled: function (b) { enabled = !!b; if (!b) ambience(false); }, isEnabled: function () { return enabled; },
    setVolume: function (v) { vol = Math.max(0, Math.min(1, v)); if (master) master.gain.value = vol; },
    supported: function () { return !!(window.AudioContext || window.webkitAudioContext); },
    isUnlocked: function () { return unlocked; }
  };
  window.Club = Object.assign(window.Club || {}, { Sfx: api });
})();
