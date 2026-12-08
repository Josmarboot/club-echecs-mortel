/* Gestionnaire de voix (indépendant du moteur d'échecs).
   - Plusieurs « moteurs » de voix interchangeables : fichiers audio (Web Audio), synthèse native Android (plugin Capacitor), synthèse du navigateur.
   - Une seule voix à la fois : file d'attente avec priorités, remplacement, expiration, garde-fou si un moteur ne rend jamais la main.
   - Rien ici ne touche au moteur d'échecs ni à la musique : l'extérieur s'abonne aux événements (on) et appelle speak().
   Contrat d'un moteur : { name, can(job) -> bool, play(job, done) -> { stop() }, unlock?(), info?() }. */
(function () {
  var C = window.Club = window.Club || {};
  var cfg = { enabled: true, volume: 1, lang: 'fr', maxQueue: 4, maxAge: 8000, gap: 220 };
  var backends = {}, order = ['file', 'native', 'web'], profiles = {}, lines = {}, listeners = {};
  var wanderSign = 1, queue = [], current = null, seq = 0, unlocked = false, paused = false, timerGap = null, history = [], counts = { played: 0, dropped: 0, interrupted: 0, watchdog: 0 };
  var ctx = null, bus = null, fxIn = null, bufCache = {}, loading = {}; var fxHook = null;

  function now() { return Date.now(); }
  function emit(evt, a) { (listeners[evt] || []).slice().forEach(function (f) { try { f(a); } catch (e) {} }); }
  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); return function () { listeners[evt] = (listeners[evt] || []).filter(function (f) { return f !== fn; }); }; }

  /* ---------- profils de voix (caractères) ---------- */
  function registerVoice(id, p) { profiles[id] = Object.assign({ id: id, name: id, pitch: 1, rate: 1, volume: 1, pan: 0, lang: { fr: 'fr-FR', en: 'en-US' } }, p || {}); return profiles[id]; }
  registerVoice('default', { name: 'Voix par défaut' });
  function profileOf(job) {
    var p = job.voice; if (typeof p === 'string') p = profiles[p]; else if (p && typeof p === 'object') p = Object.assign({}, profiles['default'], p);
    return p || profiles['default'];
  }

  /* ---------- bibliothèque de répliques : id -> { fr: { text, url }, en: { text, url } } ---------- */
  function registerLines(map) { Object.keys(map || {}).forEach(function (k) { lines[k] = Object.assign(lines[k] || {}, map[k]); }); }
  function lineText(id, lang) { var l = lines[id]; if (!l) return null; var x = l[lang] || l[cfg.lang] || l.fr; return x ? x.text || null : null; }
  function lineUrl(id, lang) { var l = lines[id]; if (!l) return null; var x = l[lang]; return x ? x.url || null : null; }

  /* ---------- contexte Web Audio de la voix (créé seulement si un fichier est joué) ---------- */
  function ensureCtx() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); fxIn = ctx.createGain(); bus = ctx.createGain(); bus.gain.value = cfg.volume; fxIn.connect(bus); bus.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  /* ---------- moteur 1 : fichiers audio ---------- */
  function fetchBuf(url, cb) {
    function fail(e) { cb(null, e); }
    try {
      var x = new XMLHttpRequest(); x.open('GET', url, true); x.responseType = 'arraybuffer';
      x.onload = function () { if ((x.status === 200 || x.status === 0) && x.response && x.response.byteLength) cb(x.response); else fail('http ' + x.status); };
      x.onerror = function () { fail('réseau'); }; x.send();
    } catch (e) { fail(e); }
  }
  function decode(c, ab, cb) {
    var done = false; function ok(b) { if (!done) { done = true; cb(b); } } function ko() { if (!done) { done = true; cb(null); } }
    try { var r = c.decodeAudioData(ab, ok, ko); if (r && r.then) r.then(ok, ko); } catch (e) { ko(); }
  }
  function loadBuffer(url, cb) {
    if (bufCache[url]) return cb(bufCache[url]);
    if (loading[url]) return loading[url].push(cb);
    loading[url] = [cb];
    var c = ensureCtx(); function finish(b) { if (b) bufCache[url] = b; var l = loading[url]; delete loading[url]; l.forEach(function (f) { f(b); }); }
    if (!c) return finish(null);
    fetchBuf(url, function (ab) { if (!ab) return finish(null); decode(c, ab, finish); });
  }
  function urlFor(job) { return job.url || (job.line ? lineUrl(job.line, job.lang || cfg.lang) : null); }
  backends.file = {
    name: 'file',
    can: function (job) { return !!urlFor(job) && !!(window.AudioContext || window.webkitAudioContext); },
    play: function (job, done) {
      var stopped = false, src = null, url = urlFor(job), p = profileOf(job);
      loadBuffer(url, function (buf) {
        if (stopped) return;
        if (!buf) return done('fichier illisible : ' + url);
        try {
          var c = ensureCtx(); if (c.state === 'suspended') c.resume();
          src = c.createBufferSource(); src.buffer = buf; var g = c.createGain(); g.gain.value = Math.max(0, Math.min(1, (p.volume == null ? 1 : p.volume) * (job.volume == null ? 1 : job.volume)));
          var out = g;
          if (c.createStereoPanner && (p.pan || job.pan)) { var pn = c.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, job.pan != null ? job.pan : p.pan)); g.connect(pn); out = pn; }
          src.connect(g); if (fxHook) { try { fxHook(c, out, fxIn, p, job, buf); } catch (e) { out.connect(fxIn); } } else out.connect(fxIn); src.onended = function () { if (!stopped) done(); }; src.start();
          job.duration = buf.duration;
        } catch (e) { done('lecture impossible'); }
      });
      return { stop: function () { stopped = true; try { if (src) { src.onended = null; src.stop(); } } catch (e) {} } };
    },
    info: function () { return { cached: Object.keys(bufCache).length }; }
  };

  /* ---------- moteur 2 : synthèse native Android (plugin Capacitor « TextToSpeech », à installer plus tard) ---------- */
  function nativePlugin() {
    try { var cap = window.Capacitor; if (!cap) return null; if (cap.isPluginAvailable && !cap.isPluginAvailable('TextToSpeech')) return null; return (cap.Plugins && cap.Plugins.TextToSpeech) || null; } catch (e) { return null; }
  }
  backends.native = {
    name: 'native',
    can: function (job) { return !!job.text && !!nativePlugin(); },
    play: function (job, done) {
      var pl = nativePlugin(), p = profileOf(job), lang = (p.lang && p.lang[job.lang || cfg.lang]) || 'fr-FR', dead = false;
      try {
        var r = pl.speak({ text: job.text, lang: lang, rate: (p.rate || 1) * (job.rate || 1), pitch: p.pitch || 1, volume: Math.max(0, Math.min(1, cfg.volume * (p.volume == null ? 1 : p.volume))), category: 'ambient' });
        if (r && r.then) r.then(function () { if (!dead) done(); }, function (e) { if (!dead) done('tts natif : ' + (e && e.message || e)); }); else setTimeout(function () { if (!dead) done(); }, 50);
      } catch (e) { done('tts natif indisponible'); }
      return { stop: function () { dead = true; try { pl.stop(); } catch (e) {} } };
    }
  };

  /* ---------- moteur 3 : synthèse du navigateur (speechSynthesis) ---------- */
  var synth = (typeof window !== 'undefined' && window.speechSynthesis) || null, hasUtter = typeof window !== 'undefined' && 'SpeechSynthesisUtterance' in window, sysVoices = [];
  function loadSys() { try { sysVoices = synth ? synth.getVoices() || [] : []; } catch (e) { sysVoices = []; } }
  if (synth) { loadSys(); try { if (synth.addEventListener) synth.addEventListener('voiceschanged', loadSys); else synth.onvoiceschanged = loadSys; } catch (e) {} }
  function sysVoiceFor(lang, hints) {
    var pre = lang.slice(0, 2).toLowerCase(), cand = sysVoices.filter(function (v) { return new RegExp('^' + pre, 'i').test(String(v.lang).replace('_', '-')); }), i, j;
    if (!cand.length) return null;
    for (i = 0; hints && i < hints.length; i++) for (j = 0; j < cand.length; j++) if (hints[i].test(cand[j].name || '')) return cand[j];
    for (j = 0; j < cand.length; j++) if (String(cand[j].lang).replace('_', '-').toLowerCase() === lang.toLowerCase()) return cand[j];
    return cand[0];
  }
  function chunks(text) {
    var parts = text.match(/[^.!?]+[.!?]*/g) || [text], out = [];
    parts.forEach(function (p) { p = p.trim(); if (!p) return; while (p.length > 190) { var cut = p.lastIndexOf(' ', 190); if (cut < 60) cut = 190; out.push(p.slice(0, cut)); p = p.slice(cut).trim(); } if (p) out.push(p); });
    return out;
  }
  backends.web = {
    name: 'web',
    can: function (job) { return !!job.text && !!synth && hasUtter && unlocked; },
    play: function (job, done) {
      var p = profileOf(job), lang = (p.lang && p.lang[job.lang || cfg.lang]) || 'fr-FR', v = sysVoiceFor(lang, p.hint), parts = chunks(job.text), n = 0, dead = false;
      function next() {
        if (dead) return; if (n >= parts.length) return done();
        var u = new SpeechSynthesisUtterance(parts[n++]); u.lang = v ? v.lang : lang; if (v) u.voice = v;
        u.pitch = p.pitch || 1; u.rate = (p.rate || 1) * (job.rate || 1); u.volume = Math.max(0, Math.min(1, cfg.volume * (p.volume == null ? 1 : p.volume)));
        u.onend = next; u.onerror = function () { if (!dead) done('synthèse du navigateur en erreur'); };
        try { synth.speak(u); } catch (e) { done('synthèse impossible'); }
      }
      next();
      return { stop: function () { dead = true; try { synth.cancel(); } catch (e) {} } };
    },
    unlock: function () { if (synth && hasUtter) { try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) {} } },
    info: function () { return { voices: sysVoices.length }; }
  };

  /* ---------- file d'attente ---------- */
  function estimate(job) {
    var n = (job.text || '').length, r = (profileOf(job).rate || 1) * (job.rate || 1);
    return job.duration ? job.duration * 1000 + 1500 : Math.max(2500, n * 110 / Math.max(.4, r) + 2000);
  }
  function chooseBackend(job) {
    var list = job.backends || order, i;
    for (i = 0; i < list.length; i++) { var b = backends[list[i]]; if (b && (job._tried || []).indexOf(b.name) < 0 && b.can(job)) return b; }
    return null;
  }
  function finish(job, why) {
    if (current !== job) return;
    clearTimeout(job._wd); current = null; job._expire = null; job._deadline = null; job._remaining = null;
    var rec = { id: job.id, line: job.line || null, text: job.text || null, source: job.source, backend: job._backend, voice: typeof job.voice === 'string' ? job.voice : null, pan: job.pan != null ? job.pan : (profileOf(job).pan || 0), why: why || 'fin', t: now() };
    history.push(rec); if (history.length > 80) history.shift();
    if (!why || why === 'fin') counts.played++;
    emit('end', rec); if (job.onend) { try { job.onend(rec); } catch (e) {} }
    clearTimeout(timerGap); timerGap = setTimeout(pump, cfg.gap);
  }
  function drop(job, reason) { counts.dropped++; emit('drop', { id: job.id, line: job.line || null, source: job.source, reason: reason }); if (job.ondrop) { try { job.ondrop(reason); } catch (e) {} } }
  function pump() {
    if (current || !cfg.enabled || paused) return;
    var t = now(), job;
    while (queue.length) {
      job = queue.shift();
      if (t - job.t0 > job.maxAge) { drop(job, 'expirée'); job = null; continue; }
      break;
    }
    if (!job) return;
    run(job);
  }
  /* lance la réplique sur le premier moteur possible ; si ce moteur échoue, essaie le suivant (ex. fichier absent -> synthèse vocale) */
  function run(job) {
    var b = chooseBackend(job);
    if (!b) { if (current === job) { clearTimeout(job._wd); current = null; } drop(job, job._tried ? 'tous les moteurs ont échoué' : 'aucun moteur de voix disponible'); return pump(); }
    (job._tried = job._tried || []).push(b.name); job._backend = b.name; current = job; job._h = null;
    var closed = false, first = job._tried.length === 1;
    function done(err) {
      if (closed) return; closed = true; clearTimeout(job._wd);
      if (err && current === job && chooseBackend(job)) { try { if (job._h) job._h.stop(); } catch (e) {} emit('fallback', { id: job.id, from: b.name, why: err }); return run(job); }
      finish(job, err ? 'erreur : ' + err : 'fin');
    }
    function expire() { if (!closed && current === job && !paused) { closed = true; counts.watchdog++; try { if (job._h) job._h.stop(); } catch (e) {} finish(job, 'garde-fou'); } }
    function armWatchdog(ms) { clearTimeout(job._wd); job._deadline = now() + ms; job._wd = setTimeout(expire, ms); }
    job._expire = expire; job._armWatchdog = armWatchdog;
    armWatchdog(job.timeout || estimate(job));
    if (first) {
      emit('start', { id: job.id, line: job.line || null, text: job.text || null, source: job.source, backend: b.name, priority: job.priority, voice: typeof job.voice === 'string' ? job.voice : null });
      if (job.onstart) { try { job.onstart(); } catch (e) {} }
    }
    try { job._h = b.play(job, done); } catch (e) { done('moteur ' + b.name + ' : ' + e.message); }
  }
  function stopCurrent(why) {
    var j = current; if (!j) return;
    try { if (j._h) j._h.stop(); } catch (e) {}
    counts.interrupted++; finish(j, why || 'interrompue');
  }
  function pause() {
    if (paused) return;
    paused = true;
    if (current && current._wd) {
      current._remaining = Math.max(0, current._deadline - now());
      clearTimeout(current._wd); current._wd = null;
    }
    try { if (ctx && ctx.state === 'running' && ctx.suspend) ctx.suspend(); } catch (e) {}
    try { if (synth && synth.pause) synth.pause(); } catch (e) {}
  }
  function resume() {
    if (!paused) return;
    paused = false;
    try { if (ctx && ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) {}
    try { if (synth && synth.resume) synth.resume(); } catch (e) {}
    if (current && current._armWatchdog && current._remaining != null) {
      var job = current, remaining = job._remaining;
      job._remaining = null; job._armWatchdog(remaining);
    } else if (!current) pump();
  }

  /* Démarrage différé d'un instant : si plusieurs répliques arrivent d'un coup, seule la bonne démarre (pas de bribe de voix coupée aussitôt). */
  var soonOn = false;
  function soon() { if (soonOn) return; soonOn = true; Promise.resolve().then(function () { soonOn = false; pump(); }); }
  /* speak({ text | line, voice, priority 0-9, source, lang, interrupt, supersede, key, maxAge, url, rate, volume, pan, backends, onstart, onend }) */
  function speak(o) {
    o = o || {};
    var job = { id: ++seq, priority: o.priority == null ? 1 : o.priority, source: o.source || 'jeu', lang: o.lang || cfg.lang, voice: o.voice, text: o.text, line: o.line, url: o.url, key: o.key,
      maxAge: o.maxAge || cfg.maxAge, timeout: o.timeout, rate: o.rate, volume: o.volume, pan: o.pan, backends: o.backends, onstart: o.onstart, onend: o.onend, ondrop: o.ondrop, t0: now() };
    if (!job.text && job.line) job.text = lineText(job.line, job.lang);
    var pf = profileOf(job); if (pf.wander && job.pan == null) { wanderSign = -wanderSign; job.pan = wanderSign * Math.abs(pf.pan || .6); }
    if (!job.text && !urlFor(job)) return null;
    if (!cfg.enabled) { drop(job, 'voix désactivées'); return null; }
    if (job.key && ((current && current.key === job.key) || queue.some(function (q) { return q.key === job.key; }))) { drop(job, 'doublon'); return null; }
    if (o.supersede) {
      queue = queue.filter(function (q) { if (q.source === job.source && q.priority <= job.priority) { drop(q, 'remplacée'); return false; } return true; });
      if (current && current.source === job.source && current.priority <= job.priority) stopCurrent('remplacée');
    }
    queue.push(job);
    queue.sort(function (a, b) { return b.priority - a.priority || a.id - b.id; });
    while (queue.length > cfg.maxQueue) { var lost = queue.pop(); drop(lost, 'file pleine'); }
    if (current && (o.interrupt || job.priority > current.priority) && o.interrupt !== false && queue[0] === job) { stopCurrent('interrompue par plus importante'); }
    if (!current) { clearTimeout(timerGap); soon(); }
    return job.id;
  }
  function stop(opts) {
    opts = opts || {};
    queue = queue.filter(function (q) { if (!opts.source || q.source === opts.source) { drop(q, 'arrêt'); return false; } return true; });
    if (current && (!opts.source || current.source === opts.source)) stopCurrent('arrêt');
    emit('stop', opts);
  }
  function unlock() {
    if (unlocked) return; unlocked = true;
    Object.keys(backends).forEach(function (k) { try { if (backends[k].unlock) backends[k].unlock(); } catch (e) {} });
    var c = ensureCtx(); if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    pump();
  }
  function preload(ids, cb) {
    var urls = (ids || []).map(function (id) { return lineUrl(id, cfg.lang); }).filter(Boolean), n = urls.length, ok = 0;
    if (!n) return cb && cb(0, 0);
    urls.forEach(function (u) { loadBuffer(u, function (b) { if (b) ok++; if (--n === 0 && cb) cb(ok, urls.length); }); });
  }

  C.VoiceMgr = {
    speak: speak, stop: stop, pause: pause, resume: resume, unlock: unlock, on: on, preload: preload,
    registerVoice: registerVoice, voices: function () { return Object.keys(profiles).map(function (k) { return profiles[k]; }); },
    registerLines: registerLines, lineText: lineText,
    registerBackend: function (b, first) { if (!b || !b.name) return; backends[b.name] = b; if (order.indexOf(b.name) < 0) { if (first) order.unshift(b.name); else order.push(b.name); } },
    setOrder: function (o) { order = o.slice(); },
    setEnabled: function (b) { cfg.enabled = !!b; if (!b) stop(); },
    isEnabled: function () { return cfg.enabled; },
    setVolume: function (v) { cfg.volume = Math.max(0, Math.min(1, v)); if (bus) { try { bus.gain.setTargetAtTime(cfg.volume, ctx.currentTime, .05); } catch (e) { bus.gain.value = cfg.volume; } } },
    volume: function () { return cfg.volume; },
    setLang: function (l) { if (l === 'fr' || l === 'en') cfg.lang = l; }, lang: function () { return cfg.lang; },
    configure: function (o) { Object.assign(cfg, o || {}); },
    /* pour les effets cinématographiques (réverbération, écho…) : brancher des nœuds entre l'entrée et la sortie de la voix */
    setFxHook: function (f) { fxHook = typeof f === 'function' ? f : null; },
    audio: function () { var c = ensureCtx(); return c ? { ctx: c, input: fxIn, output: bus } : null; },
    sysVoices: function () { return sysVoices.length; }, refresh: loadSys,
    supported: function () { return !!(synth && hasUtter); },
    canSpeak: function () { return !!((synth && hasUtter) || nativePlugin() || (window.AudioContext || window.webkitAudioContext)); },
    state: function () {
      var inf = {}; Object.keys(backends).forEach(function (k) { inf[k] = Object.assign({ order: order.indexOf(k) }, backends[k].info ? backends[k].info() : {}); });
      return { enabled: cfg.enabled, volume: cfg.volume, lang: cfg.lang, unlocked: unlocked, paused: paused, playing: current ? { id: current.id, line: current.line || null, source: current.source, backend: current._backend, priority: current.priority } : null, queued: queue.length, counts: Object.assign({}, counts), backends: inf, order: order.slice() };
    },
    history: function () { return history.slice(); }
  };
})();
