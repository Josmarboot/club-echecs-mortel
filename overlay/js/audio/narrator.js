/* Narration : relie les trois voix aux vrais événements de la partie.
   Rares, jamais deux fois la même phrase, jamais en rafale : probabilités, délais, priorités, temps de repos, plafonds par partie.
   Aucune dépendance au moteur d'échecs : on lui donne les infos d'un coup (info + faits) et il décide s'il parle. */
(function () {
  var C = window.Club = window.Club || {}, M = C.VoiceMgr, L = C.CastLines, K = C.Cast;
  var SEEN_KEY = 'em-narr-seen';
  /* p = probabilité de base ; delay = [min,max] ms avant de parler ; prio = priorité (≥7 coupe la voix en cours) ; cd = repos entre deux fois ; max = plafond par partie ;
     who = poids des personnages ; force = ignore le repos général et la probabilité (accueil, fin de partie). */
  var EV = {
    welcome:         { p: 1,   delay: [1400, 2400], prio: 6, cd: 0,     max: 1, force: 1, who: { narrator: 3, shadow: 2, observer: 1 } },
    first_move:      { p: .45, delay: [900, 1600],  prio: 2, cd: 0,     max: 1, who: { narrator: 2, observer: 2 } },
    castle:          { p: .45, delay: [1000, 1800], prio: 3, cd: 90000, max: 1, who: { narrator: 2, observer: 2, shadow: 1 } },
    promotion:       { p: .95, delay: [900, 1600],  prio: 6, cd: 30000, max: 2, who: { narrator: 2, shadow: 2, observer: 1 } },
    capture_pawn:    { p: .12, delay: [900, 1700],  prio: 2, cd: 70000, max: 2, who: { observer: 3, narrator: 1, shadow: 1 } },
    capture_minor:   { p: .38, delay: [900, 1800],  prio: 4, cd: 50000, max: 3, who: { narrator: 2, shadow: 2, observer: 1 } },
    capture_rook:    { p: .6,  delay: [900, 1800],  prio: 5, cd: 50000, max: 3, who: { narrator: 2, shadow: 1, observer: 2 } },
    capture_queen:   { p: .92, delay: [800, 1500],  prio: 7, cd: 40000, max: 2, who: { narrator: 2, shadow: 2, observer: 2 } },
    lose_pawn:       { p: .12, delay: [1000, 1900], prio: 2, cd: 70000, max: 2, who: { shadow: 2, observer: 1 } },
    lose_minor:      { p: .42, delay: [1000, 1900], prio: 4, cd: 50000, max: 3, who: { shadow: 2, narrator: 1, observer: 1 } },
    lose_rook:       { p: .62, delay: [1000, 1900], prio: 5, cd: 50000, max: 3, who: { shadow: 2, narrator: 1, observer: 1 } },
    lose_queen:      { p: .95, delay: [900, 1700],  prio: 7, cd: 40000, max: 2, who: { shadow: 3, narrator: 2, observer: 1 } },
    check_you:       { p: .38, delay: [700, 1400],  prio: 4, cd: 60000, max: 3, who: { shadow: 2, narrator: 1, observer: 1 } },
    check_bot:       { p: .3,  delay: [700, 1400],  prio: 3, cd: 70000, max: 2, who: { observer: 2, narrator: 1, shadow: 1 } },
    fork_you:        { p: .6,  delay: [800, 1500],  prio: 5, cd: 90000, max: 2, who: { observer: 2, shadow: 1 } },
    threat_queen:    { p: .5,  delay: [800, 1500],  prio: 5, cd: 60000, max: 2, who: { shadow: 2, observer: 1, narrator: 1 } },
    mate_threat:     { p: .65, delay: [700, 1300],  prio: 6, cd: 60000, max: 2, who: { shadow: 2, narrator: 1, observer: 1 } },
    hesitate:        { p: .85, delay: [0, 0],       prio: 3, cd: 70000, max: 2, who: { shadow: 3, observer: 2, narrator: 1 } },
    ignored_warning: { p: .6,  delay: [1000, 1800], prio: 4, cd: 90000, max: 2, who: { observer: 3, shadow: 1 } },
    long_game:       { p: 1,   delay: [1500, 2500], prio: 2, cd: 0,     max: 1, who: { narrator: 2, observer: 1 } },
    win:             { p: 1,   delay: [1200, 1800], prio: 9, cd: 0,     max: 1, force: 1, who: { narrator: 2, shadow: 2, observer: 2 } },
    lose:            { p: 1,   delay: [1200, 1800], prio: 9, cd: 0,     max: 1, force: 1, who: { narrator: 2, shadow: 2, observer: 2 } },
    draw:            { p: 1,   delay: [1200, 1800], prio: 9, cd: 0,     max: 1, force: 1, who: { narrator: 1, shadow: 1, observer: 2 } },
    resign:          { p: 1,   delay: [500, 900],   prio: 8, cd: 0,     max: 1, force: 1, who: { shadow: 3, narrator: 1 } }
  };
  var FREQ = { rare: { prob: .5, gap: 2, cap: 7, name: 'Rare' }, normal: { prob: 1, gap: 1, cap: 14, name: 'Normale' }, frequent: { prob: 1.6, gap: .55, cap: 24, name: 'Fréquente' } };
  var cfg = { enabled: true, chars: { narrator: true, shadow: true, observer: true }, freq: 'normal', gap: 16000, idle: 28000, timeScale: 1 };
  var rand = Math.random, G = null, hist = [], timers = [], idleT = null, seen = [], listeners = [];
  try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]') || []; } catch (e) { seen = []; }
  function saveSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-60))); } catch (e) {} }
  function now() { return Date.now(); }
  function ts() { return cfg.timeScale; }
  function fire(ev) { listeners.forEach(function (f) { try { f(ev); } catch (e) {} }); }
  function currentLang() { try { return M && M.lang ? (M.lang() || 'fr') : 'fr'; } catch (e) { return 'fr'; } }
  function hasRecordedLine(line, lang) { var assets = window.VOICE_ASSETS || {}; return !!assets[(lang || 'fr') + '/' + line.id]; }

  /* ---------- choix de la réplique : personnage pondéré, jamais deux fois la même phrase, pas trois fois de suite le même personnage ---------- */
  function choose(evName) {
    var def = EV[evName], pool = L.byEvent(evName), i;
    if (!pool.length) return null;
    var active = pool.filter(function (l) { return cfg.chars[l.who]; });
    if (currentLang() === 'fr') active = active.filter(function (l) { return l.who !== 'narrator' || hasRecordedLine(l, 'fr'); });
    if (!active.length) return null;
    var fresh = active.filter(function (l) { return !G.used[l.id] && seen.indexOf(l.id) < 0; });
    if (!fresh.length) fresh = active.filter(function (l) { return !G.used[l.id]; });
    if (!fresh.length) fresh = active;
    var last2 = G.lastWho.slice(-2), noStreak = fresh.filter(function (l) { return !(last2.length === 2 && last2[0] === last2[1] && last2[1] === l.who); });
    if (noStreak.length) fresh = noStreak;
    var tot = 0, w = fresh.map(function (l) { var x = (def.who[l.who] || .5) * (G.lastWho[G.lastWho.length - 1] === l.who ? .6 : 1); tot += x; return x; }), r = rand() * tot;
    for (i = 0; i < fresh.length; i++) { r -= w[i]; if (r <= 0) return fresh[i]; }
    return fresh[fresh.length - 1];
  }

  /* ---------- décision : parler ou se taire ---------- */
  function decide(evName, opt) {
    opt = opt || {};
    var def = EV[evName], t = now(), F = FREQ[cfg.freq] || FREQ.normal, r = { event: evName, spoken: false, reason: '' };
    if (!def) { r.reason = 'événement inconnu'; return r; }
    if (!cfg.enabled) { r.reason = 'désactivée'; return r; }
    if (!G) { r.reason = 'pas de partie'; return r; }
    if (!Object.keys(cfg.chars).some(function (k) { return cfg.chars[k]; })) { r.reason = 'aucun personnage'; return r; }
    var cnt = G.count[evName] || 0;
    if (cnt >= def.max) { r.reason = 'plafond de l\'événement'; return r; }
    if (!def.force && G.total >= F.cap) { r.reason = 'plafond de la partie'; return r; }
    if (def.cd && G.last[evName] && t - G.last[evName] < def.cd * ts()) { r.reason = 'repos de l\'événement'; return r; }
    if (!def.force && !opt.ignoreGap && G.lastAt && t - G.lastAt < cfg.gap * F.gap * ts()) { r.reason = 'trop tôt après la dernière voix'; return r; }
    if (!def.force && !opt.sure && rand() > Math.min(.98, def.p * F.prob)) { r.reason = 'tirage perdu'; return r; }
    var line = choose(evName); if (!line) { r.reason = 'aucune réplique disponible'; return r; }
    G.count[evName] = cnt + 1; G.total++; G.last[evName] = t; G.lastAt = t + 6000 * ts();    /* on compte déjà la durée approximative de la réplique */
    G.used[line.id] = 1; G.lastWho.push(line.who); seen.push(line.id); saveSeen();
    var d = def.delay[0] + rand() * (def.delay[1] - def.delay[0]); d = Math.max(0, d * ts());
    r.spoken = true; r.line = line.id; r.who = line.who; r.delay = Math.round(d); r.reason = 'ok';
    var token = G.token, ply = G.ply;
    var h = setTimeout(function () {
      timers = timers.filter(function (x) { return x !== h; });
      if (!G || G.token !== token) return;
      if (!def.force && evName !== 'hesitate' && G.ply > ply + 2 && def.prio < 6) { fire({ type: 'stale', event: evName, line: line.id }); return; }
      speakLine(line, def, evName);
    }, d);
    timers.push(h);
    return r;
  }
  function speakLine(line, def, evName) {
    var t0 = now(), lang = currentLang();
    var opts = { line: line.id, voice: line.who, source: 'narration', priority: def.prio, interrupt: def.prio >= 7, maxAge: 7000, key: 'n:' + line.id,
      onstart: function () { if (G) G.lastAt = now(); }, onend: function () { if (G) G.lastAt = now(); } };
    if (line.who === 'narrator' && lang === 'fr') opts.backends = ['file'];
    var id = M.speak(opts);
    var rec = { event: evName, line: line.id, who: line.who, t: t0, job: id }; hist.push(rec); if (hist.length > 100) hist.shift(); fire(Object.assign({ type: 'speak' }, rec));
    return id;
  }

  /* ---------- lecture d'un coup : quel événement ? ---------- */
  function classify(info, f, ctx) {
    var you = ctx.you, bot = ctx.mode === 'bot', actor = bot ? (info.side === you ? 'you' : 'bot') : 'both', list = [], v;
    if (info.mate) return list;                                   // la fin de partie a ses propres répliques
    if (f.promo) list.push(['promotion', 6]);
    if (f.capture) {
      v = f.capture;
      var kind = v === 'Q' ? 'queen' : v === 'R' ? 'rook' : (v === 'B' || v === 'N') ? 'minor' : 'pawn';
      if (actor === 'bot') list.push(['lose_' + kind, { queen: 7, rook: 5, minor: 4, pawn: 2 }[kind]]); else list.push(['capture_' + kind, { queen: 7, rook: 5, minor: 4, pawn: 2 }[kind]]);
    }
    if (f.check) { if (actor === 'bot') list.push(['check_you', 4]); else if (actor === 'you') list.push(['check_bot', 3]); }
    if (actor === 'bot') {
      if (f.fork) list.push(['fork_you', 5]);
      if (f.attacks && f.attacks.some(function (a) { return a.p === 'Q'; })) list.push(['threat_queen', 5]);
      if (f.threatMate) list.push(['mate_threat', 6]);
    }
    if (f.castle && actor !== 'bot') list.push(['castle', 3]);
    if (info.ply === 1 || (info.ply === 2 && actor === 'you')) list.push(['first_move', 2]);
    if (info.ply === 60) list.push(['long_game', 2]);
    list.sort(function (a, b) { return b[1] - a[1]; });
    return list;
  }

  var api = {
    EVENTS: EV, FREQ: FREQ,
    configure: function (o) { o = o || {}; if (o.chars) Object.assign(cfg.chars, o.chars); ['enabled', 'freq', 'gap', 'idle', 'timeScale'].forEach(function (k) { if (o[k] != null) cfg[k] = o[k]; }); if (o.enabled === false) api.stop(); },
    config: function () { return JSON.parse(JSON.stringify(cfg)); },
    setEnabled: function (b) { api.configure({ enabled: !!b }); }, isEnabled: function () { return cfg.enabled; },
    setChar: function (id, b) { if (cfg.chars.hasOwnProperty(id)) cfg.chars[id] = !!b; }, charOn: function (id) { return !!cfg.chars[id]; },
    setFreq: function (f) { if (FREQ[f]) cfg.freq = f; }, freq: function () { return cfg.freq; },
    onEvent: function (f) { listeners.push(f); },
    seed: function (fn) { rand = fn || Math.random; },
    /* début de partie : { mode:'bot'|'two', you:'w'|'b' } */
    startGame: function (o) {
      api.stop(); o = o || {};
      G = { token: Math.random(), mode: o.mode || 'bot', you: o.you || 'w', ply: 0, total: 0, count: {}, last: {}, lastAt: 0, used: {}, lastWho: [], over: false, idleN: 0 };
      var r = decide('welcome'); return r;
    },
    /* après chaque coup : info (partie), f (faits du coup, Analyze.facts) */
    onMove: function (info, f) {
      if (!G || G.over) return { spoken: false, reason: 'pas de partie' };
      G.ply = info.ply || G.ply + 1; clearTimeout(idleT);
      var list = classify(info, f || {}, G), res = { spoken: false, reason: 'rien à dire', candidates: list.map(function (x) { return x[0]; }) }, i;
      for (i = 0; i < list.length; i++) { var r = decide(list[i][0]); if (r.spoken) { res = Object.assign(r, { candidates: res.candidates }); break; } res.reason = r.reason; }
      var botTurn = G.mode === 'bot' && info.side !== G.you;   // vient de jouer le robot -> au joueur de jouer
      if (G.mode === 'bot' && botTurn) api.armIdle();
      return res;
    },
    event: function (name, opt) { return decide(name, opt); },
    armIdle: function () {
      clearTimeout(idleT); if (!G || G.over || !cfg.enabled) return; var token = G.token;
      idleT = setTimeout(function () { if (!G || G.token !== token || G.over) return; decide('hesitate'); api.armIdle(); }, cfg.idle * ts());
    },
    disarmIdle: function () { clearTimeout(idleT); },
    /* fin : over = g.over, you = 'w'|'b'|null */
    onEnd: function (over, you) {
      if (!G) return { spoken: false, reason: 'pas de partie' };
      clearTimeout(idleT); G.over = true; var name = 'draw';
      if (over && over.t === 'mat') name = G.mode === 'bot' ? (over.winner === (you || G.you) ? 'win' : 'lose') : 'win';
      var tok = G.token; var r = decide(name, { ignoreGap: true }); G.token = tok; return r;
    },
    resigned: function () { if (!G) return null; clearTimeout(idleT); G.over = true; return decide('resign', { ignoreGap: true }); },
    stop: function () { timers.forEach(clearTimeout); timers = []; clearTimeout(idleT); if (M) M.stop({ source: 'narration' }); G = null; },
    /* écouter un personnage (centre de contrôle) : une réplique « d'accueil », sans toucher aux compteurs de la partie */
    preview: function (id, lang) {
      lang = lang || currentLang();
      var pool = L.all().filter(function (l) { return l.who === id && /^(welcome|win|lose|hesitate|check_you|capture_queen)_/.test(l.id); });
      if (id === 'narrator' && lang === 'fr') pool = pool.filter(function (l) { return hasRecordedLine(l, 'fr'); });
      if (!pool.length) return null;
      var l = pool[Math.floor(rand() * pool.length)];
      var opts = { line: l.id, voice: id, source: 'preview', priority: 9, interrupt: true, supersede: true, lang: lang };
      if (id === 'narrator' && lang === 'fr') opts.backends = ['file'];
      return M.speak(opts);
    },
    _reset: function (keepWho) { if (G) { G.count = {}; G.total = 0; G.last = {}; G.lastAt = 0; if (!keepWho) { G.used = {}; G.lastWho = []; } } },
    state: function () { return { enabled: cfg.enabled, game: !!G, total: G ? G.total : 0, count: G ? Object.assign({}, G.count) : {}, ply: G ? G.ply : 0, timers: timers.length, seen: seen.length }; },
    history: function () { return hist.slice(); },
    resetSeen: function () { seen = []; saveSeen(); }
  };
  C.Narrator = api;
})();
