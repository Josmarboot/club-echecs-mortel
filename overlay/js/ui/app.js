/* Application : écrans, branchement jeu / exercices / coach / son / voix. */
(function () {
  var C = window.Club, E = window.E, $ = function (s, r) { return (r || document).querySelector(s); };
  var root, view = null, cur = null, settings = { persona: 'maitre', sound: true, voice: true, level: 2, side: 'w', mode: 'bot', help: true, view: '2d', amb: true, music: true, mvol: 0.4, audio: { master: 1, effects: 0.7 }, autorot: 'two' };
  var SKEY = 'em-settings-v1';
  try { var raw = localStorage.getItem(SKEY); if (raw) Object.assign(settings, JSON.parse(raw)); } catch (e) {}
  if (settings.v5 !== 1) { settings.view = '2d'; settings.v5 = 1; }
  var NARR0 = { on: true, chars: { narrator: true, shadow: true, observer: true }, freq: 'normal', vol: 0.8, lang: 'fr', fx: true, duck: true };
  settings.audio = Object.assign({ master: 1, effects: 0.7 }, settings.audio || {});
  settings.imp = Object.assign({ vib: true, sting: true, power: 1 }, settings.imp || {});
  settings.narr = Object.assign({}, NARR0, settings.narr || {}); settings.narr.chars = Object.assign({}, NARR0.chars, settings.narr.chars || {});
  function saveSet() { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (e) {} }
  var AV = { neutre: '🧙', maitre: '🧙‍♂️', lutin: '🧚', spectre: '💀', sergent: '🪖', sorciere: '🧙‍♀️' };
  var PNAME = { neutre: 'Neutre', maitre: 'Vieux maître (grave)', lutin: 'Lutin rigolo (aigu)', spectre: 'Spectre (voix d\'outre-tombe)', sergent: 'Sergent (rapide, strict)', sorciere: 'Sorcière (cackle)' };
  var LVNAME = { 1: 'Débutant (au hasard)', 2: 'Apprenti', 3: 'Sorcier', 4: 'Archimage', 5: 'Expert', 6: 'Senior' };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var PIECES = [
    ['K', 'Roi', 'King', 'La pièce la plus importante : s\'il est pris (mat), la partie est perdue.', 'Une case dans toutes les directions.'],
    ['Q', 'Dame', 'Queen', 'La pièce la plus puissante.', 'Dans toutes les directions, aussi loin qu\'elle veut.'],
    ['B', 'Fou', 'Bishop', 'Il reste toute la partie sur des cases de la même couleur.', 'En diagonale.'],
    ['N', 'Cavalier', 'Knight', 'Le seul qui saute par-dessus les autres pièces.', 'En L : deux cases, puis une sur le côté.'],
    ['R', 'Tour', 'Rook', 'Forte sur les lignes ouvertes. Elle participe au roque.', 'Horizontalement et verticalement.'],
    ['P', 'Pion', 'Pawn', 'Petit, mais il devient une dame s\'il arrive au bout.', 'Avance d\'une case (deux au premier coup) et prend en diagonale.']
  ];
  var GL = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  function SQ(i) { return E.sqName(i).toUpperCase(); }
  function guide(white) {
    var o = $('#ovl'), box = $('#ovlBox');
    box.style.maxHeight = '82vh'; box.style.overflow = 'auto'; box.style.textAlign = 'left';
    box.innerHTML = '<div class="row"><button class="btn ' + (white ? 'gold' : 'alt') + '" data-w="1">⚪ Ivoire sacré</button><button class="btn ' + (white ? 'alt' : 'gold') + '" data-w="0">🟣 Améthyste obscur</button></div>' +
      PIECES.map(function (p) {
        var ch = white ? p[0] : p[0].toLowerCase(), im = C.Pieces3D && C.Pieces3D.thumb ? C.Pieces3D.thumb(ch, 160) : null;
        return '<div class="card pcard">' + (im ? '<img alt="' + p[1] + '" src="' + im + '" width="64" height="64">' : '<span class="gl">' + GL[p[0]] + '</span>') +
          '<div><b>' + p[1] + '</b> <span class="tag">' + p[2] + '</span><div>' + p[3] + '</div><div class="mv">➜ ' + p[4] + '</div></div></div>';
      }).join('') + '<button class="btn alt" style="width:100%;margin-top:8px" id="gClose">Fermer</button>';
    o.hidden = false;
    Array.prototype.forEach.call(box.querySelectorAll('[data-w]'), function (b) { b.onclick = function () { guide(b.dataset.w === '1'); }; });
    $('#gClose').onclick = function () { o.hidden = true; box.style.maxHeight = ''; box.style.overflow = ''; box.style.textAlign = ''; };
  }
  function applyAudio() { var n = settings.narr; C.Audio.configure({ volumes: { master: settings.audio.master, voices: n.vol, music: settings.mvol, effects: settings.audio.effects }, enabled: { voices: !!(settings.voice || n.on), music: settings.sound && settings.music, effects: settings.sound }, language: n.lang }); C.Audio.configureCoach({ enabled: settings.voice, persona: settings.persona });
    C.VoiceFx.configure({ duck: n.duck ? 1 : 0 }); C.VoiceFx.setEnabled(n.fx); C.Audio.narrate('configure', { enabled: !!n.on, chars: n.chars, freq: n.freq }); C.Impact.configure(settings.imp); }
  function unlockAudio() { C.Audio.unlock(); }
  function music(kind) { if (kind) C.Audio.playMusic(kind); else C.Audio.stopMusic(); }
  function ambience() { C.Audio.ambience(settings.amb && settings.sound && !settings.music); }
  var MATE_SUB = { P: 'Le soldat frappe le roi', N: 'La charge du cavalier', B: 'Les deux lames du fou', R: 'La tour fait s\'effondrer le château', Q: 'La foudre de la dame', K: 'Le roi s\'incline' };
  function mateKind(info) { var p = info.before && info.before.b[info.m.f]; return p ? p.toUpperCase() : 'K'; }
  function markMate(info) { if (cur) { cur.mateKind = mateKind(info); cur.mateFrom = info.m.t; } C.Audio.duck(5); }
  function mateTitle(kind) {
    var d = document.createElement('div'); d.id = 'mateTitle'; d.innerHTML = '<div><b>ÉCHEC<br>ET MAT</b><small>' + esc(MATE_SUB[kind || 'K'] || '') + '</small></div>'; document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2900);
  }
  function say(text) { setCoach(text); C.Audio.coach(text); }
  function setCoach(t) { var el = $('#coachTx'); if (el) el.textContent = t; var av = $('#coachAv'); if (av) av.textContent = AV[settings.persona]; }
  function sfxFor(info) {
    if (info.mate) return 'mat' + mateKind(info); if (info.check) return 'echec';
    if (info.m.pr) return 'promotion'; if (info.m.fl === 'ck' || info.m.fl === 'cq') return 'roque';
    return info.capture ? 'prise' : 'pose';
  }
  function kingSq(s) { var k = s.w ? 'K' : 'k', i; for (i = 0; i < 64; i++) if (s.b[i] === k) return i; return -1; }
  function makeView(host, cb) { return (C.makeView3D && settings.view === '3d') ? C.makeView3D(host, cb) : new C.View2D(host, cb); }

  /* ---------- écrans ---------- */
  function show(html, plain) {
    root.innerHTML = html;
    document.body.classList.toggle('calm', !!plain); document.body.classList.remove('game', 'float'); var gbx = document.getElementById('gbar'); if (gbx && gbx.parentNode) gbx.parentNode.removeChild(gbx);
    var stg = document.getElementById('stage'); if (stg) stg.hidden = true;
    root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter');
    window.scrollTo(0, 0);
  }
  var IC = {
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18.5h16M5 18.5L3.5 8.5l4.7 3.6L12 5l3.8 7.1 4.7-3.6L19 18.5"/><circle cx="12" cy="3.6" r=".6"/></svg>',
    swords: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L16 8M13.5 5.5l5 5M18 4h2v2M20 20L8 8M10.5 5.5l-5 5M6 4H4v2"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5h6a2 2 0 0 1 2.5 2v12a2 2 0 0 0-2-2h-6.5zM20.5 5.5h-6a2 2 0 0 0-2.5 2v12a2 2 0 0 1 2-2h6.5z"/></svg>',
    medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"/><path d="M8.6 13.2L7 21l5-2.8L17 21l-1.6-7.8M12 6.5v5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 20h8M9.5 18h5"/></svg>',
    vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/></svg>',
    king: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 2h2v2h2v2h-2v2.2c3 .6 5 3 5 6 0 1.6-.6 3-1.5 4H18v3H6v-3h1.5C6.6 16.2 6 14.8 6 13.2c0-3 2-5.4 5-6V6H9V4h2z"/></svg>'
  };
  function home() {
    destroyGame(); C.Audio.ambience(false); music('menu');
    var P = C.Progress, xp = P.load().xp, r = P.rankOf(xp), n = P.nextRank(xp);
    var pct = n ? Math.round(100 * (xp - r.xp) / (n.xp - r.xp)) : 100;
    var art = window.ART && window.ART.accueil, crest = '';
    if (!art) { try { crest = C.Pieces3D && C.Pieces3D.thumb ? C.Pieces3D.thumb('k', 320) : ''; } catch (e) { crest = ''; } }
    function pill(id, ico, t, sub, cls) { return '<button class="pill ' + (cls || '') + '" id="' + id + '"><span class="pi">' + ico + '</span><span class="pt"><b>' + t + '</b><small>' + sub + '</small></span><span class="pc2">' + IC.chev + '</span></button>'; }
    show('<div class="topbar stag s1"><div class="pbadge">' + IC.crown + '<div class="pbt"><b>JOSMAR</b><small>' + esc(r.n) + ' · ' + xp + ' XP · série ' + P.load().streak.count + ' j</small><div class="bar"><i style="width:0" data-w="' + pct + '"></i></div></div></div>' +
      '<button class="rnd tap" id="bSnd" aria-label="Sons">' + (settings.sound ? IC.vol : IC.mute) + '</button></div>' +
      (art ? '<img class="art stag s2" alt="Club de l\'Échec Mortel" src="' + art + '">' :
        '<div class="hero stag s2"><div class="crest">' + (crest ? '<img alt="" src="' + crest + '">' : IC.king.replace('<svg', '<svg style="color:#d9b45a"')) + '</div>' +
        '<div class="kicker">Josmar</div><h1 class="logo">Club de l\'Échec<em>Mortel</em></h1><div class="rule"><i></i><b></b><i></i></div></div>') +
      '<div class="menu stag s3">' +
      pill('bPlay', IC.play, 'Jouer', 'Contre le robot ou à deux', 'main') +
      pill('bCourse', IC.crown, 'Ma première victoire', 'Pas à pas, de zéro jusqu\'au mat') +
      pill('bLearn', IC.book, 'Apprendre', 'Les tactiques mortelles') +
      pill('bBadge', IC.cup, 'Badges', 'Tes exploits') +
      pill('bSet', IC.gear, 'Paramètres', 'Voix, musique, plateau') + '</div>' +
      '<div class="footbar stag s4"><span>' + AV[settings.persona] + ' Coach : ' + PNAME[settings.persona] + '</span><i></i><span>★ Version 1.0</span></div>');
    setTimeout(function () { var f = $('.pbadge .bar>i'); if (f) f.style.width = f.dataset.w + '%'; }, 350);
    $('#bSnd').onclick = function () { settings.sound = !settings.sound; applyAudio(); saveSet(); this.innerHTML = settings.sound ? IC.vol : IC.mute; if (settings.sound) { unlockAudio(); C.Audio.effect('clic'); } };
    $('#bCourse').onclick = function () { unlockAudio(); C.Audio.effect('clic'); courseHome(); };
    $('#bPlay').onclick = function () { unlockAudio(); C.Audio.effect('clic'); setup(); };
    $('#bLearn').onclick = function () { unlockAudio(); C.Audio.effect('clic'); learn(); };
    $('#bSet').onclick = function () { unlockAudio(); settingsScreen(); };
    $('#bBadge').onclick = badges;
  }
  function badges() {
    var P = C.Progress, got = P.load().badges;
    show('<div class="top"><h2>Badges</h2><button class="btn alt" id="bBack">Retour</button></div>' +
      P.BADGES.map(function (b) { return '<div class="card' + (got[b.id] ? '' : ' lock') + '">' + (got[b.id] ? '🏅 ' : '🔒 ') + esc(b.label) + '</div>'; }).join(''));
    $('#bBack').onclick = home;
  }
  function opts(map, cur) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (String(cur) === k ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
  /* ---------- composants maison : en-tête, interrupteurs, cartes, fenêtre qui glisse du bas ---------- */
  IC.back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  IC.bot = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 8V4.5M9.5 4.5h5M9 13h.01M15 13h.01M9.5 16.2h5"/></svg>';
  IC.duo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M3 19c.5-3.5 3-5 5.5-5s5 1.5 5.5 5M14.5 14.3c2.5-.4 5 .8 6 4.2"/></svg>';
  var PERS = [
    ['neutre', 'Neutre', 'Voix posée, sans personnage'], ['maitre', 'Vieux maître', 'Voix grave et calme'], ['lutin', 'Lutin rigolo', 'Voix aiguë et taquine'],
    ['spectre', 'Spectre', 'Voix d\'outre-tombe'], ['sergent', 'Sergent', 'Rapide et strict'], ['sorciere', 'Sorcière', 'Ricanements garantis']
  ];
  var ROTS = [['off', 'Jamais', 'Le plateau reste fixe'], ['two', 'À chaque tour', 'Seulement à deux joueurs'], ['always', 'Toujours', 'Aussi contre le robot']];
  var LVINFO = { 1: ['I', 'Débutant', 'Joue presque au hasard. Parfait pour apprendre les déplacements.'], 2: ['II', 'Apprenti', 'Regarde un coup devant lui. Laisse parfois traîner une pièce.'],
    3: ['III', 'Sorcier', 'Réfléchit deux coups à l\'avance et punit tes oublis.'], 4: ['IV', 'Archimage', 'Calcule trois coups à l\'avance. Très redoutable.'],
    5: ['V', 'Expert', 'Moteur de calcul profond (environ 1 seconde par coup). Très dur : ne laisse presque rien traîner.'], 6: ['VI', 'Senior', 'Le même moteur, avec plus de temps (environ 3 secondes). Le plus fort du club, mais pas invincible.'] };
  function head(t, sub) { return '<div class="ph stag s1"><button class="back tap" id="bBack" aria-label="Retour">' + IC.back + '</button><div class="pht"><h2>' + t + '</h2>' + (sub ? '<small>' + sub + '</small>' : '') + '</div></div>'; }
  function sect(t, cls) { return '<div class="sect stag ' + (cls || '') + '">' + t + '</div>'; }
  function sw(id, label, sub, on) { return '<label class="sw tap"><span class="swt"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i class="trk"><i class="knb"></i></i></label>'; }
  function seg(id, list, cur, big) {
    return '<div class="seg' + (big ? ' big' : '') + '" id="' + id + '" data-v="' + esc(cur) + '">' + list.map(function (x) {
      return '<button type="button" class="sg tap' + (String(x.v) === String(cur) ? ' on' : '') + '" data-v="' + esc(x.v) + '">' + (x.i ? '<span class="sgi">' + x.i + '</span>' : '') + '<b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function bindSeg(id, cb) {
    var box = $('#' + id); if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.sg'), function (b) {
      b.onclick = function () {
        Array.prototype.forEach.call(box.querySelectorAll('.sg'), function (o) { o.classList.toggle('on', o === b); });
        box.dataset.v = b.dataset.v; C.Audio.effect('clic'); if (cb) cb(b.dataset.v);
      };
    });
  }
  function field(id, label, list, cur) {
    var it = list.filter(function (x) { return String(x[0]) === String(cur); })[0] || list[0];
    return '<button type="button" class="fld tap" id="' + id + '" data-v="' + esc(it[0]) + '"><span class="fl">' + label + '</span><span class="fv">' + esc(it[1]) + '</span><span class="fc">' + IC.chev + '</span></button>';
  }
  function bindField(id, title, list, cb) {
    var f = $('#' + id); if (!f) return;
    f.onclick = function () {
      sheet({ title: title, value: f.dataset.v, options: list.map(function (x) { return { v: x[0], t: x[1], s: x[2], i: x[3] }; }), onPick: function (v) {
        var it = list.filter(function (x) { return String(x[0]) === String(v); })[0];
        f.dataset.v = v; $('.fv', f).textContent = it[1]; if (cb) cb(v);
      } });
    };
  }
  function sheet(o) {
    var old = $('#sheet'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var w = document.createElement('div'); w.id = 'sheet'; w.className = 'sheetw';
    w.innerHTML = '<div class="sbk"></div><div class="spn" role="dialog" aria-label="' + esc(o.title) + '"><div class="sgrip"></div><h3>' + esc(o.title) + '</h3><div class="slist">' +
      o.options.map(function (x) {
        return '<button type="button" class="sopt tap' + (String(x.v) === String(o.value) ? ' on' : '') + '" data-v="' + esc(x.v) + '">' + (x.i ? '<span class="sic">' + x.i + '</span>' : '') +
          '<span class="stx"><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span><span class="rad"></span></button>';
      }).join('') + '</div></div>';
    document.body.appendChild(w);
    var closed = false;
    function close() { if (closed) return; closed = true; w.classList.remove('open'); setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, 280); }
    requestAnimationFrame(function () { requestAnimationFrame(function () { w.classList.add('open'); }); });
    $('.sbk', w).onclick = close;
    Array.prototype.forEach.call(w.querySelectorAll('.sopt'), function (b) {
      b.onclick = function () {
        Array.prototype.forEach.call(w.querySelectorAll('.sopt'), function (x) { x.classList.toggle('on', x === b); });
        C.Audio.effect('clic'); o.onPick(b.dataset.v); setTimeout(close, 180);
      };
    });
  }
  /* ---------- centre de contrôle des voix : narration, personnages, volumes, langue, extraits ---------- */
  var FREQS = [{ v: 'rare', t: 'Rare', s: 'Seulement les grands moments' }, { v: 'normal', t: 'Normale', s: 'Équilibrée' }, { v: 'frequent', t: 'Fréquente', s: 'Souvent' }];
  var NVOLS = [{ v: 0.4, t: 'Doux' }, { v: 0.8, t: 'Moyen' }, { v: 1, t: 'Fort' }];
  var VLANG = [{ v: 'fr', t: 'Français' }, { v: 'en', t: 'English' }];
  function voiceCenter() {
    var n = settings.narr, T = function (id) { return C.Cast.text(id, n.lang === 'en' ? 'en' : 'fr'); };
    function stat() { var st = C.VoiceMgr.state(); return 'Voix du téléphone : ' + (C.VoiceMgr.sysVoices() > 0 ? 'trouvée' : 'pas encore chargée') + ' · ' + (st.unlocked ? 'son prêt' : 'touche un bouton pour activer le son') + '.'; }
    show(head('Voix off', 'Le Narrateur, l\'Ombre et l\'Observateur') +
      sect('La narration', 's2') + '<div class="grp stag s2">' + sw('vOn', 'Narration pendant les parties', 'Des voix rares et choisies commentent la partie', n.on) + '</div>' +
      sect('Les trois voix', 's3') + '<div class="grp stag s3">' + C.Cast.ORDER.map(function (id) {
        var c = C.Cast.CAST[id], t = T(id);
        return sw('vc_' + id, c.icon + ' ' + esc(t.title), esc(t.desc), n.chars[id]) + '<button type="button" class="ghostb tap vprev" data-c="' + id + '">▶ Écouter ' + esc(t.title) + '</button>';
      }).join('') + '</div>' +
      sect('Réglages', 's4') + '<div class="grp stag s4"><div class="fl2">Fréquence des interventions</div>' + seg('vFreq', FREQS, n.freq) +
      '<div class="fl2">Volume des voix</div>' + seg('vVol', NVOLS, String(n.vol)) +
      '<div class="fl2">Langue</div>' + seg('vLang', VLANG, n.lang) +
      sw('vFx', 'Effets cinéma', 'Réverbération, écho, souffle chuchoté', n.fx) +
      sw('vDuck', 'Musique qui s\'efface sous la voix', 'Elle revient doucement après', n.duck) + '</div>' +
      '<p class="tag" id="vInfo">' + stat() + ' Les effets de réverbération et d\'écho marchent sur des voix enregistrées (fichiers). Avec la voix du téléphone, on ajoute seulement le souffle et la musique qui s\'efface.</p>');
    $('#bBack').onclick = settingsScreen;
    var up = function () { applyAudio(); saveSet(); };
    $('#vOn').onchange = function () { n.on = this.checked; up(); };
    C.Cast.ORDER.forEach(function (id) { $('#vc_' + id).onchange = function () { n.chars[id] = this.checked; up(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.vprev'), function (b) { b.onclick = function () { unlockAudio(); applyAudio(); C.Audio.previewVoice(b.dataset.c, n.lang); $('#vInfo').textContent = stat(); }; });
    bindSeg('vFreq', function (v) { n.freq = v; up(); });
    bindSeg('vVol', function (v) { n.vol = +v; up(); });
    bindSeg('vLang', function (v) { n.lang = v; up(); voiceCenter(); });
    $('#vFx').onchange = function () { n.fx = this.checked; up(); };
    $('#vDuck').onchange = function () { n.duck = this.checked; up(); };
  }
  function settingsScreen() {
    show(head('Réglages', 'Voix, musique et plateau') +
      sect('Le coach', 's2') + '<div class="grp stag s2">' + field('sPers', 'Voix du coach', PERS.map(function (p) { return [p[0], p[1], p[2], '<span class="av2">' + AV[p[0]] + '</span>']; }), settings.persona) +
      sw('sVoc', 'Voix parlée', 'Le coach lit ses conseils à voix haute', settings.voice) +
      '<button type="button" class="ghostb tap" id="sTest">Tester la voix</button><p class="tag" id="sInfo">' + (C.Voice.supported() ? 'Voix du téléphone : ' + (C.Voice.available() ? 'trouvée' : 'pas encore chargée') : 'Voix non disponible : le coach écrit seulement.') + '</p></div>' +
      '<button type="button" class="ghostb tap" id="sVC">🎭 Voix off et narration (centre de contrôle)</button>' +
      sect('Son et ambiance', 's3') + '<div class="grp stag s3">' + sw('sSnd', 'Sons', 'Pas, prises, échecs, mat', settings.sound) +
      sw('sMus', 'Musique de fond', 'Parcours, exercices et parties', settings.music) +
      '<div class="fl2">Volume de la musique</div>' + seg('sMvol', [{ v: 0.2, t: 'Faible' }, { v: 0.4, t: 'Moyen' }, { v: 0.7, t: 'Fort' }], String(settings.mvol)) +
      sw('sAmb', 'Ambiance de crypte', 'Vent et grincements sous la musique', settings.amb) + '</div>' +
      sect('Frisson', 's3') + '<div class="grp stag s3">' + sw('sVib', 'Vibration', 'Le téléphone vibre quand une pièce tombe', settings.imp.vib) +
      sw('sSting', 'Son qui fait peur', 'Un cri sombre quand une grosse pièce est prise', settings.imp.sting) +
      '<div class="fl2">Force</div>' + seg('sPow', [{ v: 0.6, t: 'Douce' }, { v: 1, t: 'Moyenne' }, { v: 1.5, t: 'Forte' }], String(settings.imp.power)) +
      '<button type="button" class="ghostb tap" id="sFear">Tester la peur</button></div>' +
      sect('Le plateau', 's4') + '<div class="grp stag s4">' + (C.makeView3D ? '<div class="fl2">Affichage</div>' + seg('sView', [{ v: '3d', t: '3D' }, { v: '2d', t: '2D' }], settings.view) : '') +
      field('sRot', 'Rotation du plateau', ROTS, settings.autorot) +
      sw('sHelp', 'Montrer les cases possibles', 'Points sur les coups autorisés', settings.help) + '</div>');
    $('#bBack').onclick = home;
    bindField('sPers', 'Voix du coach', PERS.map(function (p) { return [p[0], p[1], p[2], '<span class="av2">' + AV[p[0]] + '</span>']; }), function (v) { settings.persona = v; applyAudio(); saveSet(); });
    $('#sSnd').onchange = function () { settings.sound = this.checked; applyAudio(); saveSet(); };
    $('#sVoc').onchange = function () { settings.voice = this.checked; applyAudio(); saveSet(); };
    $('#sMus').onchange = function () { settings.music = this.checked; applyAudio(); saveSet(); };
    bindSeg('sMvol', function (v) { settings.mvol = +v; applyAudio(); saveSet(); if (settings.music) { unlockAudio(); music('etude'); } });
    bindField('sRot', 'Rotation du plateau', ROTS, function (v) { settings.autorot = v; saveSet(); });
    $('#sAmb').onchange = function () { settings.amb = this.checked; saveSet(); ambience(); };
    $('#sHelp').onchange = function () { settings.help = this.checked; saveSet(); };
    bindSeg('sView', function (v) { settings.view = v; saveSet(); });
    $('#sVC').onclick = function () { unlockAudio(); voiceCenter(); };
    $('#sVib').onchange = function () { settings.imp.vib = this.checked; applyAudio(); saveSet(); };
    $('#sSting').onchange = function () { settings.imp.sting = this.checked; applyAudio(); saveSet(); };
    bindSeg('sPow', function (v) { settings.imp.power = +v; applyAudio(); saveSet(); });
    $('#sFear').onclick = function () { unlockAudio(); applyAudio(); C.Impact.test('queen'); };
    $('#sTest').onclick = function () {
      unlockAudio(); C.Audio.effect('tonnerre'); C.Audio.coach('Bonjour ! Je suis ton coach. Allons jouer aux échecs.');
      var st = C.Audio.state().effects; $('#sInfo').textContent = 'Son : ' + (st.enabled ? 'activé' : 'coupé') + ' · moteur audio : ' + st.ctx + ' · voix : ' + (C.Voice.supported() ? (C.Voice.available() ? 'française trouvée' : 'aucune voix française trouvée') : 'non disponible sur cet appareil') + '. Si tu n\'entends rien : monte le volume média et coupe le mode silencieux.';
    };
  }
  function pthumb(ch) { try { return C.Pieces3D && C.Pieces3D.thumb ? C.Pieces3D.thumb(ch, 150) : ''; } catch (e) { return ''; } }
  function setup() {
    var bot = settings.mode !== 'two';
    var lv = [1, 2, 3, 4, 5, 6].map(function (n) {
      var d = LVINFO[n], f = ''; for (var i = 1; i <= 4; i++) f += '<i class="dm' + (i <= n ? ' on' : '') + (n >= 5 ? ' x' + (n - 4) : '') + '"></i>';
      return '<button type="button" class="lv tap' + (settings.level === n ? ' on' : '') + '" data-v="' + n + '"><span class="lvn">' + d[0] + '</span><span class="lvt"><b>' + d[1] + '</b><small>' + d[2] + '</small></span><span class="dms">' + f + '</span></button>';
    }).join('');
    function sd(ch) { var im = pthumb(ch); return im ? '<img alt="" src="' + im + '" width="56" height="56">' : '<span class="gl">' + GL.K + '</span>'; }
    show(head('Nouveau duel', 'Prépare ta partie') +
      sect('Adversaire', 's2') + '<div class="stag s2">' + seg('pMode', [{ v: 'bot', i: IC.bot, t: 'Robot', s: 'Un adversaire de la crypte' }, { v: 'two', i: IC.duo, t: 'Deux joueurs', s: 'Sur le même téléphone' }], settings.mode, true) + '</div>' +
      '<div id="botOpts"' + (bot ? '' : ' hidden') + '>' + sect('Niveau du robot', 's3') + '<div class="lvs stag s3" id="pLv" data-v="' + settings.level + '">' + lv + '</div>' +
      sect('Tes pièces', 's4') + '<div class="stag s4">' + seg('pSide', [{ v: 'w', i: sd('K'), t: 'Ivoire sacré', s: 'Tu joues les blancs' }, { v: 'b', i: sd('k'), t: 'Améthyste obscur', s: 'Tu joues les noirs' }], settings.side, true) + '</div></div>' +
      '<button type="button" class="cta2 tap stag s5" id="pGo"><span>Commencer le duel</span>' + IC.swords + '</button>');
    $('#bBack').onclick = home;
    bindSeg('pMode', function (v) { $('#botOpts').hidden = (v === 'two'); });
    bindSeg('pSide');
    var lvs = $('#pLv');
    Array.prototype.forEach.call(lvs.querySelectorAll('.lv'), function (b) {
      b.onclick = function () { Array.prototype.forEach.call(lvs.querySelectorAll('.lv'), function (o) { o.classList.toggle('on', o === b); }); lvs.dataset.v = b.dataset.v; C.Audio.effect('clic'); };
    });
    $('#pGo').onclick = function () {
      settings.mode = $('#pMode').dataset.v; settings.level = +lvs.dataset.v; settings.side = $('#pSide').dataset.v; saveSet(); unlockAudio(); playGame();
    };
  }

  /* ---------- partie ---------- */
  function destroyGame() { if (cur) { if (cur.ctl) cur.ctl.cancel(); if (view) view.destroy(); } cur = null; view = null; C.Audio.stop('voices'); }
  function boardShell(title, extra) {
    show('<div class="top"><h3>' + esc(title) + '</h3><button class="btn alt" id="bMenu">Menu</button></div><div id="host"></div><div id="bar"></div><div class="tag" id="coordLine"></div>' +
      '<div class="coach"><div class="av" id="coachAv">' + AV[settings.persona] + '</div><div class="tx" id="coachTx"></div></div>' + extra +
      '<div class="layer" id="ovl" hidden><div class="box" id="ovlBox"></div></div>', true);
    $('#bMenu').onclick = home;
  }
  function overlay(html, btns) {
    var o = $('#ovl'); $('#ovlBox').style.maxHeight = ''; $('#ovlBox').style.textAlign = ''; $('#ovlBox').innerHTML = html + '<div class="row" style="margin-top:12px">' + btns.map(function (b, i) { return '<button class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + esc(b.t) + '</button>'; }).join('') + '</div>';
    o.hidden = false;
    Array.prototype.forEach.call(o.querySelectorAll('button'), function (el) { el.onclick = function () { o.hidden = true; btns[+el.dataset.i].f(); }; });
  }
  /* ---------- écran de partie plein écran (comme les grands jeux d'échecs) ---------- */
  IC.menu = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/></svg>';
  IC.flag = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h2v18H5zM8 4h11l-3 4.5L19 13H8z"/></svg>';
  IC.bulb = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>';
  IC.undo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
  function applyStage() {
    var T = C.Themes; if (!T) return;
    var st = document.getElementById('stage');
    if (!st) { st = document.createElement('div'); st.id = 'stage'; st.className = 'stage'; document.body.insertBefore(st, document.body.firstChild); }
    st.hidden = false; st.style.backgroundImage = 'url(' + T.stageURL(T.look.stage) + ')';
    document.body.classList.toggle('float', T.look.stage === 'cosmos');
  }
  function gameShell(title) {
    show('<div class="gtop"><button class="ib tap" id="bMenu" aria-label="Menu">' + IC.back + '</button><div class="ttl">' + esc(title) + '</div><button class="ib tap" id="bCfg" aria-label="Réglages">' + IC.gear + '</button></div>' +
      '<div class="gcoach"><div class="av3" id="coachAv">' + AV[settings.persona] + '</div><div class="bub" id="coachTx"></div></div>' +
      '<div class="gname" id="plTop"></div><div class="gboard" id="host"></div><div class="gname" id="plBot"></div><div class="sr" id="coordLine" aria-live="polite"></div>' +
      '<div class="layer" id="ovl" hidden><div class="box" id="ovlBox"></div></div>', true);
    var gb = document.createElement('div'); gb.id = 'gbar'; gb.className = 'gbar';
    gb.innerHTML = '<button class="tap" id="bOpt">' + IC.menu + 'Options</button><button class="tap" id="bRes">' + IC.flag + 'Abandonner</button><button class="tap" id="bHint">' + IC.bulb + 'Indice</button><button class="tap" id="bUndo">' + IC.undo + 'Annuler</button>';
    document.body.appendChild(gb);
    document.body.classList.add('game'); applyStage();
    $('#bMenu').onclick = home; $('#bCfg').onclick = function () { if (view || cur) { destroyGame(); } settingsScreen(); };
  }
  function pickList(kind) {
    var T = C.Themes;
    if (kind === 'board') return T.BOARDS.map(function (b) { return [b.id, b.n, '', '<span class="sw-prev" style="background-image:url(' + T.preview(b.id) + ')"></span>']; });
    if (kind === 'pieces') return T.styles().map(function (x) { return [x.id, x.n, '', '<span class="sw-prev" style="display:grid;place-items:center;background:#3b2a1d"><img alt="" width="34" height="34" style="object-fit:contain" src="' + pieceIcon(x.id) + '"></span>']; });
    return T.STAGES.map(function (x) { return [x.id, x.n, '', '<span class="sw-prev" style="background-image:url(' + T.stageURL(x.id) + ')"></span>']; });
  }
  function pieceIcon(styleId) {
    var P = C.Pieces3D, T = C.Themes, was = P.style(), u;
    P.setStyle(styleId); u = T.sprite('N'); P.setStyle(was); return u || '';
  }
  function afterLook(kind) {
    var T = C.Themes;
    if (kind === 'stage') { if (document.body.classList.contains('game')) applyStage(); return; }
    if (kind === 'board') T.applyBoard();
    if (cur && cur.g && view) {
      if ((kind === 'pieces' || kind === 'board') && view.kind === '3d') { view.destroy(); view = makeView($('#host'), onSquare); }
      draw();
    }
  }
  function openLook(kind, title) {
    var T = C.Themes, key = kind === 'board' ? 'board' : kind === 'pieces' ? 'pieces' : 'stage';
    sheet({ title: title, value: T.look[key], options: pickList(kind).map(function (x) { return { v: x[0], t: x[1], s: x[2], i: x[3] }; }), onPick: function (v) { T.set(key, v); afterLook(kind); } });
  }
  function optionsSheet() {
    if (!cur || !cur.g) return;
    var T = C.Themes, o = [['board', 'Thème de l\'échiquier', 'Bois, marbre, crypte…'], ['pieces', 'Style des pièces', 'Bois, ivoire, marbre, or'], ['stage', 'Décor', 'Lune, espace, crypte'],
      ['view', settings.view === '3d' ? 'Passer en plein écran 2D' : 'Passer en 3D', 'Change la vue du plateau'], ['hist', 'Historique des coups', ''], ['guide', 'Les pièces', 'Comment elles bougent'], ['new', 'Nouvelle partie', ''], ['menu', 'Menu principal', '']];
    sheet({ title: 'Options', value: '', options: o.map(function (x) { return { v: x[0], t: x[1], s: x[2] }; }), onPick: function (v) {
      setTimeout(function () {
        if (v === 'board') openLook('board', 'Thème de l\'échiquier'); else if (v === 'pieces') openLook('pieces', 'Style des pièces'); else if (v === 'stage') openLook('stage', 'Décor');
        else if (v === 'view') { settings.view = settings.view === '3d' ? '2d' : '3d'; saveSet(); view.destroy(); view = makeView($('#host'), onSquare); draw(); }
        else if (v === 'hist') histView(); else if (v === 'guide') guide(true); else if (v === 'new') playGame(); else home();
      }, 300);
    } });
  }
  function histView() {
    var h = cur && cur.g ? cur.g.hist : [], out = '', i;
    for (i = 0; i < h.length; i += 2) out += '<div><b>' + (i / 2 + 1) + '.</b> ' + h[i].san + (h[i + 1] ? ' &nbsp; ' + h[i + 1].san : '') + '</div>';
    overlay('<h2>Historique</h2><div style="text-align:left;max-height:50vh;overflow:auto">' + (out || 'Aucun coup pour l\'instant.') + '</div>', [{ t: 'Fermer', cls: 'alt', f: function () {} }]);
  }
  function resign() {
    if (!cur || !cur.g || cur.g.over) return;
    overlay('<h2>Abandonner la partie ?</h2>', [{ t: 'Oui, j\'abandonne', f: function () {
      if (cur && cur.ctl) cur.ctl.cancel(); if (settings.mode === 'bot') C.Progress.recordGame(false); C.Audio.effect('defaite'); music('defeat');
      if (C.MoveFx && C.MoveFx.outcome && !cur.resultPlayed) { cur.resultPlayed = true; C.MoveFx.outcome('defaite', view); }
      C.Audio.narrate('resigned');
      overlay('<h2>Partie abandonnée.</h2>', [{ t: 'Rejouer', cls: 'gold', f: playGame }, { t: 'Menu', cls: 'alt', f: home }]);
    } }, { t: 'Continuer', cls: 'alt', f: function () {} }]);
  }
  function playGame() {
    destroyGame(); ambience(); music('duel');
    gameShell('Partie · ' + (settings.mode === 'bot' ? 'robot ' + LVNAME[settings.level].replace(' (au hasard)', '') : '2 joueurs'));
    $('#bOpt').onclick = optionsSheet; $('#bRes').onclick = resign;
    var g = new C.Game(), ctl = new C.Controller(g, { mode: settings.mode, botSide: settings.side === 'w' ? 'b' : 'w', level: settings.level });
    cur = { g: g, ctl: ctl, sel: null, warned: null, hint: null, anim: null, pending: null };
    view = makeView($('#host'), onSquare); unlockAudio(); applyAudio();
    C.Audio.narrate('startGame', { mode: settings.mode, you: settings.mode === 'bot' ? settings.side : null });
    g.on('move', function (info) {
      var impactCfg = C.Impact.config ? C.Impact.config() : {};
      if (!(info.capture && !info.check && !info.mate && !info.m.pr && impactCfg.sting)) C.Audio.effect(sfxFor(info));
      if (info.mate) { markMate(info); mateTitle(mateKind(info)); music('mate'); }
      else if (info.check) { music('suspense'); clearTimeout(cur.checkMusicTimer); cur.checkMusicTimer = setTimeout(function () { if (cur && cur.g === g && !g.over) music('duel'); }, 10000); }
      else { clearTimeout(cur.checkMusicTimer); if (C.Music && C.Music.state().track === 'suspense') music('duel'); }
      var actor = settings.mode === 'two' ? info.side : (info.side === settings.side ? 'you' : 'bot');
      var f = C.Analyze.facts(info.before, info.m, info.after);
      C.Audio.narrate('onMove', info, f); C.Impact.onMove(info, f, actor);
      var checkSqNow = info.check ? kingSq(info.after) : -1;
      cur.checkAttackers = checkSqNow >= 0 ? E.attackers(info.after.b, checkSqNow, !info.after.w) : [];
      say(info.san + ' — ' + C.Explain.describe(f, actor, settings.persona));
      cur.anim = { f: info.m.f, t: info.m.t, x: info.m.x || null }; cur.hint = null;
      if (view.kind === '2d' && wantFocus()) { cur.holdFlip = true; setTimeout(function () { if (cur && cur.g === g) { cur.holdFlip = false; draw(); } }, 550); }
      draw();
    });
    g.on('end', function (o) { C.Audio.narrate('onEnd', o || g.over, settings.mode === 'bot' ? settings.side : null); setTimeout(endGame, 3000); });
    ctl.on('thinking', function (v) { if (v) setCoach('Le robot réfléchit…'); });
    $('#bHint').onclick = function () {
      if (!ctl.humanCanMove()) return; setCoach('Je cherche…');
      ctl.hint(function (m) { if (!m) return; cur.hint = { from: m.f, to: m.t }; say('Indice : regarde ' + E.san(g.s, m, g.legalMoves) + '.'); draw(); });
    };
    $('#bUndo').onclick = function () { if (ctl.undo()) { cur.sel = null; cur.hint = null; cur.anim = null; setCoach('Coup annulé.'); draw(); } };
    say(settings.mode === 'bot' ? 'Une nouvelle partie commence. Les blancs jouent en premier.' : 'Deux joueurs : les blancs commencent.');
    draw(); ctl.maybeBot();
  }
  function flipNow() { return settings.mode === 'bot' ? settings.side === 'b' : false; }
  function wantFocus() {
    var m = settings.autorot; if (!cur || !cur.g || cur.puzzle) return null;
    return (m === 'always' || (m === 'two' && settings.mode === 'two')) ? (cur.g.s.w ? 'w' : 'b') : null;
  }
  function draw() {
    if (!cur || !cur.g) return;
    var g = cur.g, s = g.s, targets = [];
    if (cur.sel != null) targets = g.legalMoves.filter(function (m) { return m.f === cur.sel; }).map(function (m) { return { t: m.t, cap: !!m.x }; });
    var foc = wantFocus(), flip = flipNow();
    if (foc && view.kind === '2d') flip = foc === 'b';
    if (cur.holdFlip && cur.lastFlip !== undefined) flip = cur.lastFlip;
    cur.lastFlip = flip;
    view.render({ s: s, flip: flip, focus: foc, last: g.last, sel: cur.sel, checkSq: E.inCheck(s) ? kingSq(s) : -1, checkAttackers: cur.checkAttackers || [], hint: cur.hint, help: settings.help, targets: targets, anim: cur.anim, mate: g.over && g.over.t === 'mat' ? kingSq(s) : -1, mateKind: cur.mateKind, mateFrom: cur.mateFrom });
    cur.anim = null; info(targets);
  }
  function info(targets) {
    var g = cur.g, s = g.s, bot = settings.mode === 'bot', bar = $('#bar'), cl = $('#coordLine'), hs = $('#hist'), me = settings.side === 'w';
    var wn = bot ? (me ? 'Toi' : 'Robot ' + LVNAME[settings.level]) : 'Joueur 1', bn = bot ? (me ? 'Robot ' + LVNAME[settings.level] : 'Toi') : 'Joueur 2';
    if (bar) bar.innerHTML = '<div class="pl' + (s.w && !g.over ? ' act' : '') + '">⚪ ' + esc(wn) + '<small>Ivoire sacré</small></div><div class="pl' + (!s.w && !g.over ? ' act' : '') + '">🟣 ' + esc(bn) + '<small>Améthyste obscur</small></div>';
    var pT = $('#plTop'), pB = $('#plBot');
    if (pT && pB) {
      var foc = wantFocus(), botW = foc ? foc === 'w' : !cur.lastFlip, W = [wn, s.w && !g.over], B = [bn, !s.w && !g.over], tp = botW ? B : W, bt = botW ? W : B;
      pT.className = 'gname' + (tp[1] ? ' act' : ''); pB.className = 'gname' + (bt[1] ? ' act' : '');
      pT.innerHTML = '<i></i>' + esc(tp[0]) + '<small>' + (botW ? 'Noirs' : 'Blancs') + '</small>'; pB.innerHTML = '<i></i>' + esc(bt[0]) + '<small>' + (botW ? 'Blancs' : 'Noirs') + '</small>';
    }
    if (cl) {
      var t = g.over ? 'Partie terminée' : (E.inCheck(s) ? 'ÉCHEC ! ' : '') + (s.w ? 'Trait aux Blancs' : 'Trait aux Noirs');
      if (cur.sel != null) t += ' · Case ' + SQ(cur.sel) + (targets.length ? ' → ' + targets.map(function (x) { return SQ(x.t); }).join(', ') : ' : aucun coup');
      else if (cur.touch != null) t += ' · Case touchée : ' + SQ(cur.touch);
      else if (g.last) t += ' · Dernier coup : ' + SQ(g.last[0]) + ' → ' + SQ(g.last[1]);
      cl.textContent = t;
    }
    if (hs) {
      var h = g.hist, out = '', i;
      for (i = 0; i < h.length; i += 2) out += '<div><b>' + (i / 2 + 1) + '.</b> ' + h[i].san + ' <small>' + SQ(h[i].m.f) + '→' + SQ(h[i].m.t) + '</small>' + (h[i + 1] ? ' &nbsp; ' + h[i + 1].san + ' <small>' + SQ(h[i + 1].m.f) + '→' + SQ(h[i + 1].m.t) + '</small>' : '') + '</div>';
      hs.innerHTML = '<b>Historique</b>' + (out || '<div class="tag">Aucun coup pour l\'instant.</div>'); hs.scrollTop = hs.scrollHeight;
    }
  }
  function ownPiece(g, sq) { var p = g.s.b[sq]; return p && ((p >= 'A' && p <= 'Z') === g.s.w); }
  function onSquare(sq) {
    if (!cur) return; unlockAudio();
    if (cur.click) return cur.click(sq);
    if (cur.puzzle) return onPuzzleSquare(sq);
    var g = cur.g, ctl = cur.ctl;
    cur.touch = sq;
    if (!ctl.humanCanMove()) { draw(); return; }
    if (cur.sel != null) {
      var ms = g.legalMoves.filter(function (m) { return m.f === cur.sel && m.t === sq; });
      if (ms.length) return tryMove(ms);
    }
    if (ownPiece(g, sq)) { cur.sel = sq; C.Audio.effect('clic'); } else { if (cur.sel != null) C.Audio.effect('refus'); cur.sel = null; }
    draw();
  }
  function pickPromo(ms, done) {
    overlay('<h3>Promotion : choisis la pièce</h3>', ['q', 'r', 'b', 'n'].map(function (c) {
      return { t: { q: 'Dame', r: 'Tour', b: 'Fou', n: 'Cavalier' }[c], f: function () { done(ms.filter(function (m) { return m.pr && m.pr.toLowerCase() === c; })[0]); } };
    }));
  }
  function tryMove(ms) {
    var g = cur.g;
    if (ms.length > 1) return pickPromo(ms, function (m) { commit(m); });
    var m = ms[0], key = m.f + '-' + m.t;
    var w = C.Analyze.warn(g.s, m);
    if (w && cur.warned !== key && settings.mode === 'bot') {
      cur.warned = key; say(C.Explain.warnText(w, settings.persona) + ' Touche encore la case pour jouer quand même.'); C.Audio.effect('refus'); return;
    }
    if (w && cur.warned === key) C.Audio.narrate('event', 'ignored_warning');
    commit(m);
  }
  function commit(m) { cur.touch = null; cur.sel = null; cur.warned = null; cur.ctl.humanMove(m); }
  function endGame() {
    if (!cur || !cur.g || !cur.g.over || cur.resultPlayed) return;
    cur.resultPlayed = true;
    var o = cur.g.over, you = settings.mode === 'bot' ? settings.side : null, txt, snd, txt0 = '';
    if (o.t === 'mat') {
      var win = o.winner === you;
      if (win && cur.courseId) { var gx = C.Progress.chapterDone(cur.courseId); txt0 = 'Chapitre terminé : ta première victoire ! ' + (gx ? '+' + gx + ' XP. ' : ''); } txt = 'Échec et mat ! ' + (you ? (win ? 'Tu as gagné 🎉' : 'Le robot gagne.') : (o.winner === 'w' ? 'Les blancs' : 'Les noirs') + ' gagnent.');
      snd = you && !win ? 'defaite' : 'victoire';
      if (you) { var nb = C.Progress.recordGame(win); if (nb.length) txt += ' Badge : ' + nb.join(', '); }
    } else { txt = { pat: 'Pat : partie nulle.', insuffisant: 'Matériel insuffisant : nulle.', cinquante: 'Règle des 50 coups : nulle.', repetition: 'Même position 3 fois : nulle.' }[o.t]; snd = 'nulle'; }
    if (o.t !== 'mat') C.Audio.effect(snd); music(snd === 'victoire' ? 'victory' : snd === 'defaite' ? 'defeat' : 'draw');
    if (C.MoveFx && C.MoveFx.outcome) C.MoveFx.outcome(snd, view);
    C.Audio.coach(txt);
    var cid = cur.courseId; txt = txt0 + txt;
    overlay('<h2>' + esc(txt) + '</h2>', [{ t: 'Rejouer', cls: 'gold', f: function () { if (cid) courseGame(cid); else playGame(); } }, { t: cid ? 'Parcours' : 'Menu', cls: 'alt', f: cid ? courseHome : home }]);
  }

  /* ---------- apprendre ---------- */
  function learn() {
    destroyGame(); music('etude'); var P = C.Progress, Cu = C.Curriculum;
    show('<div class="top"><h2>Apprendre</h2><button class="btn alt" id="bBack">Retour</button></div>' + Cu.LEVELS.map(function (L) {
      var open = P.unlocked(L.n), ts = Cu.themesOf(L.n);
      return '<div class="card' + (open ? '' : ' lock') + '"><b>' + (open ? '' : '🔒 ') + 'Niveau ' + L.n + ' · ' + L.name + '</b><div class="tag">' + esc(L.blurb) + '</div>' +
        (open ? ts.map(function (t) { var all = Cu.puzzlesOf(t.id), d = all.filter(function (p) { return P.isSolved(p.id); }).length;
          return '<button class="btn alt" style="width:100%;margin-top:6px;text-align:left" data-th="' + t.id + '">' + esc(t.title) + ' <span class="tag">' + d + '/' + all.length + '</span></button>'; }).join('') :
          '<div class="tag">Réussis 5 exercices du niveau ' + (L.n - 1) + ' pour ouvrir.</div>') + '</div>';
    }).join(''));
    $('#bBack').onclick = home;
    Array.prototype.forEach.call(root.querySelectorAll('[data-th]'), function (b) { b.onclick = function () { lesson(b.dataset.th); }; });
  }
  function lesson(id) {
    music('etude');
    var t = C.Curriculum.theme(id), ps = C.Curriculum.puzzlesOf(id), P = C.Progress;
    show('<div class="top"><h2>' + esc(t.title) + '</h2><button class="btn alt" id="bBack">Retour</button></div><div class="card">' + esc(t.text) + '</div>' +
      ps.map(function (p, i) { return '<button class="btn ' + (P.isSolved(p.id) ? 'alt' : '') + '" style="width:100%;margin:4px 0" data-p="' + p.id + '">' + (P.isSolved(p.id) ? '✅ ' : '▶ ') + 'Exercice ' + (i + 1) + '</button>'; }).join(''));
    C.Audio.coach(t.text);
    $('#bBack').onclick = learn;
    Array.prototype.forEach.call(root.querySelectorAll('[data-p]'), function (b) { b.onclick = function () { unlockAudio(); puzzle(b.dataset.p); }; });
  }
  function puzzle(id, ctx) {
    destroyGame(); ambience(); music('etude');
    var p = C.Curriculum.get(id), th = C.Curriculum.theme(p.theme), tr = new C.Trainer(p), siblings = C.Curriculum.puzzlesOf(p.theme), idx = siblings.indexOf(p);
    boardShell(ctx ? ctx.title : th.title + ' · ' + (idx + 1) + '/' + siblings.length,
      '<div class="row"><button class="btn alt" id="bHint">💡 Indice</button><button class="btn alt" id="bGuide">📜 Pièces</button><button class="btn alt" id="bBackL">Liste</button><button class="btn" id="bNext" hidden>Suivant ▶</button></div>');
    cur = { puzzle: p, tr: tr, g: tr.g, sel: null, hint: null, anim: null, busy: false, hintLv: 0, flip: p.side === 'b' };
    view = makeView($('#host'), onSquare);
    var goal = p.type === 'mate' ? 'Trouve le mat en ' + p.n + (p.n > 1 ? ' coups.' : ' coup.') : p.type === 'defend' ? 'Ton adversaire menace de te mettre mat : trouve la parade.' : p.type === 'choice' ? 'Choisis un bon coup d\'ouverture.' : 'Trouve le meilleur coup.';
    say((p.side === 'w' ? 'Les blancs jouent. ' : 'Les noirs jouent. ') + goal);
    $('#bGuide').onclick = function () { guide(p.side === 'w'); };
    $('#bBackL').onclick = function () { if (ctx) ctx.exit(); else lesson(p.theme); };
    $('#bNext').onclick = function () { if (ctx) return ctx.next(); var n = siblings[idx + 1]; if (n) puzzle(n.id); else lesson(p.theme); };
    $('#bHint').onclick = function () {
      if (cur.busy || tr.done) return; cur.hintLv = Math.min(2, cur.hintLv + 1);
      var h = tr.hint(cur.hintLv); if (!h) return; cur.hint = h; cur.hint = { from: h.from, to: h.to };
      say(cur.hintLv === 1 ? 'Regarde cette pièce.' : 'Voilà la pièce et la case.'); drawPuzzle();
    };
    drawPuzzle();
  }
  function drawPuzzle() {
    var g = cur.g, s = g.s, targets = [];
    if (cur.sel != null) targets = g.legalMoves.filter(function (m) { return m.f === cur.sel; }).map(function (m) { return { t: m.t, cap: !!m.x }; });
    view.render({ s: s, flip: cur.flip, last: g.last, sel: cur.sel, checkSq: E.inCheck(s) ? kingSq(s) : -1, checkAttackers: cur.checkAttackers || [], hint: cur.hint, help: settings.help, targets: targets, anim: cur.anim, mate: g.over && g.over.t === 'mat' ? kingSq(s) : -1, mateKind: cur.mateKind, mateFrom: cur.mateFrom });
    cur.anim = null;
  }
  function onPuzzleSquare(sq) {
    var g = cur.g, tr = cur.tr; if (cur.busy || tr.done) return;
    if (cur.sel != null) {
      var ms = g.legalMoves.filter(function (m) { return m.f === cur.sel && m.t === sq; });
      if (ms.length) { if (ms.length > 1) return pickPromo(ms, function (m) { puzzleMove(m); }); return puzzleMove(ms[0]); }
    }
    if (ownPiece(g, sq)) { cur.sel = sq; C.Audio.effect('clic'); } else { cur.sel = null; }
    drawPuzzle();
  }
  function puzzleMove(m) {
    var tr = cur.tr, r; cur.sel = null; cur.hint = null;
    r = tr.try(m, settings.persona);
    if (!r.ok) { C.Audio.effect('rate'); say(r.text); drawPuzzle(); return; }
    C.Audio.effect(sfxFor(r.info)); if (r.info.mate) { markMate(r.info); mateTitle(mateKind(r.info)); } cur.anim = { f: m.f, t: m.t, x: m.x || null }; drawPuzzle();
    if (r.reply) {
      cur.busy = true; setCoach(r.text);
      setTimeout(function () { C.Audio.effect(sfxFor(r.replyInfo)); cur.anim = { f: r.reply.f, t: r.reply.t, x: r.reply.x || null }; drawPuzzle(); cur.busy = false; C.Audio.coach(r.text); }, 600);
      return;
    }
    if (r.done) {
      var res = C.Progress.solve(cur.puzzle.id, tr.hinted), extra = '';
      if (!r.info.mate) C.Audio.effect('ok');
      if (res.gained) extra = ' +' + res.gained + ' XP.'; if (res.rankUp) { extra += ' Nouveau rang : ' + res.rankUp + ' !'; C.Audio.effect('rang'); }
      if (res.badges.length) extra += ' Badge : ' + res.badges.join(', ') + '.';
      say(r.text + extra); var nx = $('#bNext'); if (nx) nx.hidden = false;
    } else say(r.text);
  }


  /* ---------- parcours « Ma première victoire » ---------- */
  var COURSE_JUDGE = [['echec', 'Échec (il peut s\'en sortir)'], ['mat', 'Échec et mat'], ['pat', 'Pat (nulle)'], ['rien', 'Rien de spécial']];
  function courseHome() {
    destroyGame(); C.Audio.ambience(false); music('etude'); var P = C.Progress, chs = C.Course.CHAPTERS, nextI = -1;
    chs.forEach(function (c, i) { if (nextI < 0 && !P.chapterIsDone(c.id)) nextI = i; });
    show('<div class="top"><h2>Ma première victoire</h2><button class="btn alt" id="bBack">Retour</button></div><p class="tag">Pour chaque chapitre : explication, démonstration, puis à toi.</p>' +
      chs.map(function (c, i) { var d = P.chapterIsDone(c.id); return '<button class="btn ' + (i === nextI ? 'gold' : 'alt') + '" style="width:100%;margin:4px 0;text-align:left" data-ch="' + i + '">' + (d ? '✅ ' : (i === nextI ? '▶ ' : '')) + (i + 1) + '. ' + esc(c.title) + '</button>'; }).join(''));
    $('#bBack').onclick = home;
    Array.prototype.forEach.call(root.querySelectorAll('[data-ch]'), function (b) { b.onclick = function () { unlockAudio(); courseStep(+b.dataset.ch, 0); }; });
  }
  function expand(ch) {
    var out = [];
    ch.steps.forEach(function (st) {
      if (st.t === 'theme') C.Curriculum.puzzlesOf(st.theme).slice(0, st.n).forEach(function (p, j, a) { out.push({ t: 'puz', id: p.id, k: j + 1, of: a.length }); });
      else out.push(st);
    });
    return out;
  }
  function stShell(ch, i, steps, withBoard) {
    show('<div class="top"><h3>' + (C.Course.CHAPTERS.indexOf(ch) + 1) + '. ' + esc(ch.title) + '</h3><button class="btn alt" id="bMenu">Parcours</button></div><p class="tag">Étape ' + (i + 1) + ' sur ' + steps.length + '</p>' +
      (withBoard ? '<div id="host"></div><div class="tag" id="coordLine"></div>' : '') +
      '<div class="coach"><div class="av" id="coachAv">' + AV[settings.persona] + '</div><div class="tx" id="coachTx"></div></div><div class="row" id="act"></div>' +
      '<div class="layer" id="ovl" hidden><div class="box" id="ovlBox"></div></div>');
    $('#bMenu').onclick = courseHome;
  }
  function actBtns(list) {
    var a = $('#act'); a.innerHTML = list.map(function (b, i) { return '<button class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + esc(b.t) + '</button>'; }).join('');
    Array.prototype.forEach.call(a.querySelectorAll('button'), function (el) { el.onclick = function () { unlockAudio(); list[+el.dataset.i].f(); }; });
  }
  function staticBoard(s, flip, extra) {
    view = makeView($('#host'), function () { if (cur && cur.click) cur.click.apply(null, arguments); });
    cur.flip = flip; cur.s = s; cur.extra = extra || {};
    redrawStatic();
  }
  function redrawStatic() {
    var g = cur.g, s = g ? g.s : cur.s, targets = [];
    if (g && cur.sel != null) targets = g.legalMoves.filter(function (m) { return m.f === cur.sel; }).map(function (m) { return { t: m.t, cap: !!m.x }; });
    view.render({ s: s, flip: cur.flip, last: g ? g.last : null, sel: cur.sel == null ? -1 : cur.sel, checkSq: E.inCheck(s) ? kingSq(s) : -1, checkAttackers: cur.checkAttackers || [], hint: null, help: settings.help, targets: targets, anim: cur.anim, mate: g && g.over && g.over.t === 'mat' ? kingSq(s) : -1, mateKind: cur.mateKind, mateFrom: cur.mateFrom });
    cur.anim = null;
  }
  function courseStep(ci, i) {
    var ch = C.Course.CHAPTERS[ci], steps = expand(ch), st = steps[i], Co = C.Course, next;
    destroyGame(); ambience(); music('etude');
    if (!st) { var gx = C.Progress.chapterDone(ch.id); C.Audio.effect('rang'); show('<div class="card"><h2>Chapitre terminé ! 🎉</h2><p>' + esc(ch.title) + (gx ? ' · +' + gx + ' XP' : '') + '</p></div><div class="row"><button class="btn gold" id="cNext">' + (C.Course.CHAPTERS[ci + 1] ? 'Chapitre suivant ▶' : 'Terminer') + '</button><button class="btn alt" id="cList">Parcours</button></div>'); $('#cList').onclick = courseHome; $('#cNext').onclick = function () { if (C.Course.CHAPTERS[ci + 1]) courseStep(ci + 1, 0); else courseHome(); }; C.Audio.coach('Chapitre terminé. Bravo !'); return; }
    next = function () { courseStep(ci, i + 1); };
    if (st.t === 'puz') {
      puzzle(st.id, { title: (ci + 1) + '. ' + ch.title + ' · exercice ' + st.k + '/' + st.of, next: next, exit: courseHome }); return;
    }
    if (st.t === 'game') { stShell(ch, i, steps, false); say('Prêt ? Touche le bouton pour commencer ta première partie.'); actBtns([{ t: '⚔️ Jouer ma première partie', cls: 'gold', f: function () { courseGame(ch.id); } }]); return; }
    if (st.t === 'text') {
      stShell(ch, i, steps, !!st.fen); cur = {}; if (st.fen) staticBoard(E.fromFEN(st.fen), false);
      say(st.text); actBtns([{ t: 'Continuer ➜', cls: 'gold', f: next }]); return;
    }
    if (st.t === 'demo') {
      stShell(ch, i, steps, true); var g = new C.Game(st.fen), k = 0;
      cur = { g: g, sel: null }; staticBoard(g.s, false);
      setCoach('Regarde bien. Touche « Regarder » pour voir le coup.');
      var btns = function () {
        actBtns(k < st.moves.length ? [{ t: k ? 'Coup suivant ▶' : '▶ Regarder', cls: 'gold', f: play }] : [{ t: '↺ Revoir', cls: 'alt', f: function () { courseStep(ci, i); } }, { t: 'Continuer ➜', cls: 'gold', f: next }]);
      };
      var play = function () {
        var u = st.moves[k], m = g.find('abcdefgh'.indexOf(u[0]) + (8 - +u[1]) * 8, 'abcdefgh'.indexOf(u[2]) + (8 - +u[3]) * 8, u[4] || null);
        var info = g.play(m), after = g.s, cap = st.caps[k], cons = '';
        var cl = Co.classify(after);
        if (cl === 'mat') cons = ' → ÉCHEC ET MAT. ' + Co.explainMate(after); else if (cl === 'pat') cons = ' → PAT ! Le roi n\'est pas attaqué mais ne peut plus bouger : partie nulle. Personne ne gagne.'; else if (cl === 'echec') cons = ' → ÉCHEC : le roi doit réagir.';
        C.Audio.effect(sfxFor(info));
        if (info.mate) { markMate(info); mateTitle(mateKind(info)); }
        cur.anim = { f: m.f, t: m.t, x: m.x || null }; k++; redrawStatic(); say(cap + cons); btns();
      };
      btns(); return;
    }
    if (st.t === 'judge') {
      stShell(ch, i, steps, true); var s = E.fromFEN(st.fen), truth = Co.classify(s), side = s.w ? 'Blancs' : 'Noirs';
      cur = { click: function () {} }; staticBoard(s, !s.w);
      say('Question : pour les ' + side + ', que se passe-t-il ? Réfléchis : le roi est-il attaqué ? Peut-il s\'échapper ?');
      actBtns(COURSE_JUDGE.map(function (o) {
        return { t: o[1], cls: 'alt', f: function () {
          var right = o[0] === truth; C.Audio.effect(right ? 'ok' : 'rate');
          say((right ? 'Exact ! ' : 'Pas tout à fait : c\'est ' + COURSE_JUDGE.filter(function (x) { return x[0] === truth; })[0][1] + '. ') + Co.explainJudge(s, truth));
          actBtns([{ t: 'Continuer ➜', cls: 'gold', f: next }]);
        } };
      })); return;
    }
    if (st.t === 'escape') {
      stShell(ch, i, steps, true); var g2 = new C.Game(st.fen);
      cur = { g: g2, sel: null, click: function (sq) {
        if (g2.hist.length) return;
        if (cur.sel != null) {
          var ms = g2.legalMoves.filter(function (m) { return m.f === cur.sel && m.t === sq; });
          if (ms.length) {
            var m = ms[0], kind = Co.escapeKind(m);
            if (kind !== st.want) { C.Audio.effect('rate'); cur.sel = null; say('C\'est une parade valable, mais ici je te demande de ' + Co.KIND[st.want] + '. Essaie encore.'); redrawStatic(); return; }
            var info = g2.play(m); C.Audio.effect(sfxFor(info)); cur.anim = { f: m.f, t: m.t, x: m.x || null }; cur.sel = null; redrawStatic();
            say('Bien joué ! Tu as réussi à ' + Co.KIND[kind] + '. Ton roi n\'est plus en échec.'); actBtns([{ t: 'Continuer ➜', cls: 'gold', f: next }]); return;
          }
        }
        var p = g2.s.b[sq]; if (p && (p >= 'A' && p <= 'Z') === g2.s.w) { cur.sel = sq; C.Audio.effect('clic'); } else cur.sel = null;
        redrawStatic();
      } };
      staticBoard(g2.s, !g2.s.w); say(st.text); actBtns([]); return;
    }
  }
  function courseGame(chId) {
    settings.mode = 'bot'; settings.level = 1; settings.side = 'w'; playGame(); cur.courseId = chId;
    say('Ta première partie ! Joue les blancs. Cherche un mat ou une fourchette, et sors tes pièces.');
  }

  function boot() {
    root = $('#app'); applyAudio(); if (C.Fx) C.Fx.init();
    C.Curriculum.setPuzzles(window.PUZZLES || []); C.Progress.setCatalog(window.PUZZLES || []);
    home();
  }
  window.Club.App = { boot: boot, settings: settings, getView: function () { return view; }, getCur: function () { return cur; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
