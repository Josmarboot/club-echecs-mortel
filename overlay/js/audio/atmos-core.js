/* Univers sonores (1/3) — le moteur de sons : voix, bruits, cloches, orgue, chœur, réverbération. Web Audio, aucun fichier son.
   6 univers + « Surprise », musique qui s'adapte à la partie (calme au début, plus tendue avec les coups, les prises et les échecs),
   effets du jeu (coup, prise, échec, mat…), réglages mémorisés, pause quand l'appli passe en arrière-plan.
   Le module remplace seulement l'intérieur de Club.Music (même API) et écoute Club.Sfx.play : le moteur d'échecs n'est jamais touché. */
(function () {
  'use strict';
  var C = window.Club = window.Club || {};
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- le moteur : un graphe audio complet pour un contexte (direct ou « hors ligne » pour les tests) ---------- */
  function mk(ctx) {
    var E = { ctx: ctx, out: null }, sr = ctx.sampleRate, i, ch;
    var nb = ctx.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var irLen = Math.floor(sr * 2.8), ir = ctx.createBuffer(2, irLen, sr);
    for (ch = 0; ch < 2; ch++) { var id = ir.getChannelData(ch); for (i = 0; i < irLen; i++) id[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6); }
    var conv = ctx.createConvolver(); conv.buffer = ir;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.01; comp.release.value = 0.25;
    var master = ctx.createGain(); master.gain.value = 1; comp.connect(master); master.connect(ctx.destination);
    var an = ctx.createAnalyser(); an.fftSize = 1024; master.connect(an);
    var duckG = ctx.createGain(); duckG.connect(comp);
    var mus = ctx.createGain(); mus.connect(duckG);
    var evb = ctx.createGain(); evb.connect(comp);
    var revIn = ctx.createGain(); revIn.connect(conv); var revOut = ctx.createGain(); revOut.gain.value = 0.9; conv.connect(revOut); revOut.connect(mus);
    E.mus = mus; E.evb = evb; E.duckG = duckG; E.an = an; E.master = master; E.comp = comp;
    function wire(g, o, nodes, t, dur) {
      var tail = g;
      if (o.pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); tail = p; nodes.push(p); }
      tail.connect(o.out || E.out);
      if (o.send) { var s = ctx.createGain(); s.gain.value = o.send; g.connect(s); s.connect(revIn); nodes.push(s); }
    }
    function env(g, o, t, dur) {
      var a = Math.min(o.a == null ? 0.03 : o.a, dur * 0.5), r = o.r == null ? Math.min(dur * 0.5, 1) : o.r;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0002, o.g), t + a);
      g.gain.setValueAtTime(Math.max(0.0002, o.g), t + Math.max(a, dur - r)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    }
    function filt(o, t, dur, nodes, last) {
      ['lp', 'bp', 'hp'].forEach(function (k) {
        if (o[k] == null) return;
        var f = ctx.createBiquadFilter(); f.type = k === 'lp' ? 'lowpass' : k === 'bp' ? 'bandpass' : 'highpass'; f.Q.value = o.q || 0.7;
        f.frequency.setValueAtTime(o[k], t); if (o[k + 'To']) f.frequency.exponentialRampToValueAtTime(o[k + 'To'], t + dur);
        last.connect(f); last = f; nodes.push(f);
      });
      return last;
    }
    function done(src, nodes) { src.onended = function () { nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} }); }; }
    /* une voix d'oscillateur : o = {type,f,t,dur,g,a,r,det,glide,lp,lpTo,bp,bpTo,q,trem:[Hz,profondeur],send,pan,out} */
    E.v = function (o) {
      var t = o.t, dur = o.dur, osc = ctx.createOscillator(), g = ctx.createGain(), nodes = [osc, g], last = osc;
      osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t);
      if (o.glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.glide), t + dur);
      if (o.det) osc.detune.value = o.det;
      last = filt(o, t, dur, nodes, last);
      if (o.trem) {
        var tg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); tg.gain.value = 1 - o.trem[1] / 2; lg.gain.value = o.trem[1] / 2; lfo.frequency.value = o.trem[0];
        lfo.connect(lg); lg.connect(tg.gain); lfo.start(t); lfo.stop(t + dur + 0.1); last.connect(tg); last = tg; nodes.push(tg, lfo, lg);
      }
      last.connect(g); env(g, o, t, dur); wire(g, o, nodes, t, dur);
      osc.start(t); osc.stop(t + dur + 0.1); done(osc, nodes);
    };
    /* un souffle de bruit filtré : o = {type:'bp'|'lp'|'hp', f, fTo, q, t, dur, g, a, r, send, pan} */
    E.nz = function (o) {
      var t = o.t, dur = o.dur, s = ctx.createBufferSource(), g = ctx.createGain(), nodes = [s, g], last = s, k = o.type || 'bp', oo = { q: o.q };
      s.buffer = nb; s.loop = true; oo[k] = o.f; if (o.fTo) oo[k + 'To'] = o.fTo;
      last = filt(oo, t, dur, nodes, last); last.connect(g); env(g, o, t, dur); wire(g, o, nodes, t, dur);
      s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.1); done(s, nodes);
    };
    E.thump = function (t, g, f0, f1, dur) { E.v({ type: 'sine', f: f0 || 120, glide: f1 || 40, t: t, dur: dur || 0.5, g: g, a: 0.004, r: (dur || 0.5) * 0.9, send: 0.12 }); E.nz({ type: 'lp', f: 220, t: t, dur: 0.12, g: g * 0.5, a: 0.002, r: 0.1 }); };
    E.tick = function (t, g, f, tock) { E.nz({ type: 'hp', f: tock ? 1800 : 3200, t: t, dur: 0.035, g: g, a: 0.001, r: 0.03, pan: rnd(-0.3, 0.3) }); E.v({ type: 'sine', f: f || 1500, glide: (f || 1500) * 0.6, t: t, dur: 0.05, g: g * 0.6, a: 0.001, r: 0.045 }); };
    E.bell = function (t, f, g, dur) {
      dur = dur || 5; var P = [[1, 1, 1], [2.01, 0.5, 0.7], [2.76, 0.32, 0.5], [5.4, 0.2, 0.3], [8.9, 0.1, 0.18]];
      P.forEach(function (p) { E.v({ type: 'sine', f: f * p[0], t: t, dur: dur * p[2], g: g * p[1], a: 0.004, r: dur * p[2] * 0.95, send: 0.6, pan: rnd(-0.4, 0.4) }); });
    };
    E.organ = function (t, f, dur, g) { [[1, 1], [2, 0.5], [3, 0.3], [4, 0.16], [6, 0.08]].forEach(function (h) { E.v({ type: 'sine', f: f * h[0], t: t, dur: dur, g: g * h[1], a: Math.min(1.1, dur * 0.3), r: Math.min(1.8, dur * 0.4), send: 0.35 }); }); };
    E.choir = function (t, fs, dur, g) { fs.forEach(function (f, j) { [-9, 8].forEach(function (de) { E.v({ type: 'sawtooth', f: f, det: de, t: t, dur: dur, g: g, a: dur * 0.4, r: dur * 0.4, bp: 850 + j * 120, q: 2.5, send: 0.7, pan: (j - 1) * 0.5 }); }); }); };
    E.pluck = function (t, f, g, dur) { dur = dur || 1.6; E.v({ type: 'triangle', f: f, t: t, dur: dur, g: g, a: 0.004, r: dur * 0.95, lp: 2600, lpTo: 500, send: 0.5 }); E.v({ type: 'sine', f: f * 2, det: 6, t: t, dur: dur * 0.5, g: g * 0.35, a: 0.003, r: dur * 0.45, send: 0.4 }); E.v({ type: 'sine', f: f * 3.01, t: t, dur: dur * 0.25, g: g * 0.12, a: 0.002, r: dur * 0.22 }); };
    E.duck = function (t, sec, lvl) { var p = duckG.gain; p.cancelScheduledValues(t); p.setTargetAtTime(lvl, t, 0.15); p.setTargetAtTime(1, t + sec, 0.8); };
    return E;
  }
  C.AtmosKit = { mk: mk, hz: hz, rnd: rnd, pick: pick, clamp: clamp };
})();
