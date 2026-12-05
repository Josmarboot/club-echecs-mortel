/* Qualité cinématographique des voix : réverbération, écho discret, souffle chuchoté, spatialisation stéréo, entrées/sorties douces,
   et synchronisation avec la musique (la musique s'efface sous la voix, puis revient).
   - Voix en FICHIERS audio : tout est appliqué pour de vrai dans le graphe Web Audio (réverbération à convolution, écho « ping-pong »…).
   - Voix SYNTHÉTIQUES (téléphone) : le système ne laisse pas traiter le son. On ne peut donc pas y ajouter de réverbération ;
     on ajoute à la place une « présence » autour de la voix (souffle, souffle grave), et la musique s'efface comme pour les fichiers. */
(function () {
  var C = window.Club = window.Club || {}, M = C.VoiceMgr;
  var cfg = { enabled: true, reverb: 1, echo: 1, breath: 1, duck: 1, presence: true };
  var graphs = typeof WeakMap === 'function' ? new WeakMap() : null, last = null, pres = null;

  /* ---------- réponse impulsionnelle fabriquée : bruit stéréo décorrélé, extinction exponentielle, aigus qui s'éteignent plus vite ---------- */
  function impulse(c, sec) {
    var rate = c.sampleRate, n = Math.floor(rate * sec), b = c.createBuffer(2, n, rate), ch, i, lp, x, seed;
    for (ch = 0; ch < 2; ch++) {
      var d = b.getChannelData(ch); lp = 0; seed = 1234567 + ch * 7919;
      for (i = 0; i < n; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0; x = (seed / 4294967296) * 2 - 1;
        var t = i / n, k = 0.18 + 0.78 * t;           /* plus on avance, plus le filtre est fermé */
        lp += (x - lp) * (1 - k); d[i] = lp * Math.pow(1 - t, 2.6) * (i < 220 ? i / 220 : 1);
      }
    }
    return b;
  }
  function noise(c, sec) {
    var n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), seed = 99991, i;
    for (i = 0; i < n; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = (seed / 4294967296) * 2 - 1; }
    return b;
  }
  function pan(c, v) { if (!c.createStereoPanner) return null; var p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, v || 0)); return p; }

  /* ---------- graphe commun à toutes les voix d'un même contexte audio : réverbération + écho « ping-pong » ---------- */
  function graph(c, dest) {
    var key = dest, g = graphs && graphs.get(key);
    if (g && g.ctx === c) return g;
    g = { ctx: c, dest: dest };
    g.dry = c.createGain(); g.dry.connect(dest);
    g.revIn = c.createGain(); g.conv = c.createConvolver(); g.conv.buffer = impulse(c, 2.6); g.revOut = c.createGain(); g.revOut.gain.value = 0.9;
    g.revIn.connect(g.conv); g.conv.connect(g.revOut); g.revOut.connect(dest);
    g.echoIn = c.createGain(); g.dL = c.createDelay(1.5); g.dR = c.createDelay(1.5); g.dL.delayTime.value = 0.31; g.dR.delayTime.value = 0.47;
    g.fbL = c.createGain(); g.fbR = c.createGain(); g.fbL.gain.value = 0.38; g.fbR.gain.value = 0.38;
    g.tone = c.createBiquadFilter(); g.tone.type = 'lowpass'; g.tone.frequency.value = 1700;
    g.echoOut = c.createGain(); g.echoOut.gain.value = 0.8;
    var pl = pan(c, -0.6), pr = pan(c, 0.6);
    g.echoIn.connect(g.tone); g.tone.connect(g.dL);
    g.dL.connect(g.fbL); g.fbL.connect(g.dR); g.dR.connect(g.fbR); g.fbR.connect(g.dL);
    if (pl && pr) { g.dL.connect(pl); g.dR.connect(pr); pl.connect(g.echoOut); pr.connect(g.echoOut); } else { g.dL.connect(g.echoOut); g.dR.connect(g.echoOut); }
    g.echoOut.connect(dest);
    g.noise = noise(c, 2);
    if (graphs) graphs.set(key, g);
    return g;
  }

  function lvl(x) { return Math.max(0, Math.min(1, x || 0)); }
  function styleOf(p, job) { var s = Object.assign({ reverb: 0.2, echo: 0, breath: 0, swell: 0.2 }, p && p.style || {}); if (job && job.style) Object.assign(s, job.style); return s; }

  /* ---------- le crochet utilisé par le gestionnaire de voix pour chaque réplique en fichier audio ---------- */
  function attach(c, node, dest, p, job, buf) {
    if (!cfg.enabled) { node.connect(dest); return null; }
    var g = graph(c, dest), s = styleOf(p, job), t = c.currentTime, dur = buf ? buf.duration : 3;
    var env = c.createGain(), atk = Math.min(0.06 + lvl(s.swell) * 0.5, dur * 0.4), rel = Math.min(0.12 + lvl(s.swell) * 0.25, dur * 0.3);
    env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(1, t + atk);
    env.gain.setValueAtTime(1, Math.max(t + atk, t + dur - rel)); env.gain.linearRampToValueAtTime(0.0001, t + dur);
    node.connect(env);
    env.connect(g.dry);
    var rv = lvl(s.reverb * cfg.reverb), ec = lvl(s.echo * cfg.echo), sr = null, se = null;
    if (rv > 0) { sr = c.createGain(); sr.gain.value = rv; env.connect(sr); sr.connect(g.revIn); }
    if (ec > 0) { se = c.createGain(); se.gain.value = ec; env.connect(se); se.connect(g.echoIn); }
    var breath = lvl(s.breath * cfg.breath), bn = null;
    if (breath > 0) {                                  /* souffle chuchoté : bruit filtré qui monte avant la voix et s'éteint après */
      var src = c.createBufferSource(); src.buffer = g.noise; src.loop = true;
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = 0.7;
      var bg = c.createGain(), peak = 0.09 * breath * (p && p.volume != null ? p.volume : 1);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(peak, t + Math.min(0.35, dur * 0.3)); bg.gain.setValueAtTime(peak, t + dur); bg.gain.linearRampToValueAtTime(0.0001, t + dur + 0.7);
      var pn = pan(c, job && job.pan != null ? job.pan : (p && p.pan) || 0), out = pn || bg;
      src.connect(bp); bp.connect(bg); if (pn) { bg.connect(pn); } out.connect(g.dry); if (rv > 0) { var br = c.createGain(); br.gain.value = rv * 0.6; out.connect(br); br.connect(g.revIn); }
      src.start(t); src.stop(t + dur + 0.8); bn = src;
    }
    /* synchronisation avec la musique : elle s'efface pendant la voix, puis revient doucement */
    var duckLevel = Math.max(0.12, 0.42 - lvl(s.swell) * 0.2) * (cfg.duck <= 0 ? 1 : 1);
    if (cfg.duck > 0 && C.Music && C.Music.duck) { try { C.Music.duck(dur + 0.35, duckLevel); } catch (e) {} }
    last = { kind: 'file', reverb: rv, echo: ec, breath: breath, atk: atk, rel: rel, dur: dur, duck: duckLevel, pan: job && job.pan != null ? job.pan : (p && p.pan) || 0 };
    return last;
  }

  /* ---------- voix synthétiques : présence autour de la voix (pas de traitement possible du son lui-même) ---------- */
  function startPresence(rec) {
    if (!cfg.enabled || !cfg.presence || !M || rec.backend === 'file') return;
    var a = M.audio && M.audio(); if (!a) return;
    var prof = (rec.voice && (M.voices() || []).filter(function (v) { return v.id === rec.voice; })[0]) || null, s = styleOf(prof, null);
    var c = a.ctx, g = graph(c, a.input), t = c.currentTime;
    stopPresence(0.25);
    var nodes = [], master = c.createGain(); master.gain.setValueAtTime(0.0001, t); master.gain.linearRampToValueAtTime(1, t + 0.5);
    var pn = pan(c, (prof && prof.pan) || 0), out = pn || master; if (pn) master.connect(pn);
    out.connect(g.dry); var rv = lvl(s.reverb * cfg.reverb); if (rv > 0) { var sr = c.createGain(); sr.gain.value = rv * 0.7; out.connect(sr); sr.connect(g.revIn); }
    var breath = lvl(s.breath * cfg.breath), sw = lvl(s.swell);
    if (breath > 0) { var src = c.createBufferSource(); src.buffer = g.noise; src.loop = true; var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = 0.7; var bg = c.createGain(); bg.gain.value = 0.055 * breath; src.connect(bp); bp.connect(bg); bg.connect(master); src.start(t); nodes.push(src); }
    if (sw > 0.25) { var o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 55; var og = c.createGain(); og.gain.value = 0.035 * sw; o.connect(og); og.connect(master); o.start(t); nodes.push(o); }
    pres = { master: master, nodes: nodes, ctx: c };
    var est = Math.max(1.2, ((rec.text || '').length || 40) * 0.075);
    if (cfg.duck > 0 && C.Music && C.Music.duck) { try { C.Music.duck(est + 0.6, Math.max(0.12, 0.42 - sw * 0.2)); } catch (e) {} }
    last = { kind: 'presence', breath: breath, swell: sw, voice: rec.voice || null };
  }
  function stopPresence(fade) {
    if (!pres) return; var p = pres, c = p.ctx, t = c.currentTime; pres = null; fade = fade == null ? 0.6 : fade;
    try { p.master.gain.cancelScheduledValues(t); p.master.gain.setValueAtTime(p.master.gain.value, t); p.master.gain.linearRampToValueAtTime(0.0001, t + fade); } catch (e) {}
    setTimeout(function () { p.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); try { p.master.disconnect(); } catch (e) {} }, fade * 1000 + 80);
  }
  function release(rec) { if (rec && rec.backend === 'file') return; stopPresence(0.7); if (C.Music && C.Music.unduck) { try { C.Music.unduck(); } catch (e) {} } }

  if (M) {
    M.setFxHook(attach);
    M.on('start', startPresence); M.on('end', release); M.on('stop', function () { stopPresence(0.3); });
  }

  C.VoiceFx = {
    attach: attach, impulse: impulse, graph: graph,
    configure: function (o) { Object.assign(cfg, o || {}); },
    config: function () { return Object.assign({}, cfg); },
    setEnabled: function (b) { cfg.enabled = !!b; if (!b) stopPresence(0.2); },
    isEnabled: function () { return cfg.enabled; },
    last: function () { return last; },
    presence: function () { return !!pres; }
  };
})();
