/* Univers sonores (2/3) — les 6 univers (une mesure de 4 temps par appel) et les effets du jeu (prise, échec, mat, fin de partie). */
(function () {
  'use strict';
  var C = window.Club = window.Club || {}, K = C.AtmosKit; if (!K) return;
  var hz = K.hz, rnd = K.rnd, pick = K.pick;

  /* ---------- les 6 univers : chaque « bar » joue une mesure de 4 temps ; k = {x intensité 0..1, ten tension, imm immersif, scene, moves} ---------- */
  var UNI = {
    cathedral: { id: 'cathedral', n: 'Cathédrale sombre', d: 'Orgue grave, chœurs lointains et cloche funèbre dans une nef immense.', bpm: 46, root: 38,
      bar: function (E, t, i, spb, k) {
        var P = [[38, 45, 50, 53], [34, 41, 46, 50], [31, 38, 43, 46], [33, 40, 45, 49]], c = P[i % 4], x = k.x, dur = spb * 4.15;
        c.forEach(function (n, j) { E.organ(t, hz(n), dur, (j ? 0.045 : 0.075) * (0.6 + 0.5 * x)); });
        if (x > 0.26) E.choir(t + spb * 0.3, [hz(c[1] + 12), hz(c[2] + 12), hz(c[3] + 12)], dur * 0.9, 0.022 * (0.5 + x));
        if (i % 2 === 0) E.bell(t + spb * 0.1, hz(c[0] + (k.ten > 0.45 ? 25 : 24)), 0.05 + 0.04 * x, 6);
        if (x > 0.5) { E.thump(t, 0.16 * x, 70, 36, 0.9); E.thump(t + spb * 2, 0.1 * x, 70, 36, 0.9); }
        if (k.ten > 0.5) E.v({ type: 'sine', f: hz(c[0] + 25), t: t, dur: dur, g: 0.03 * k.ten, a: 1.5, r: 1.5, send: 0.4 });
        if (k.imm) E.nz({ type: 'bp', f: rnd(250, 400), fTo: rnd(600, 900), q: 0.8, t: t, dur: dur, g: 0.018 + 0.012 * x, a: dur * 0.4, r: dur * 0.4, send: 0.5, pan: rnd(-0.6, 0.6) });
      } },
    tension: { id: 'tension', n: 'Tension psychologique', d: 'Sons étouffés, cordes qui frémissent, battements de cœur et tic-tac nerveux.', bpm: 58, root: 35,
      bar: function (E, t, i, spb, k) {
        var x = k.x, dur = spb * 4.2, A = [[47, 48, 54], [46, 47, 53], [48, 49, 55], [45, 46, 52]][i % 4], j;
        E.v({ type: 'sine', f: 55, t: t, dur: dur, g: 0.03 + 0.09 * x, a: 1, r: 1, send: 0.1 }); E.v({ type: 'sine', f: 56.6, t: t, dur: dur, g: 0.02 + 0.08 * x, a: 1, r: 1 });
        A.forEach(function (n) { E.v({ type: 'sawtooth', f: hz(n), det: rnd(-10, 10), t: t, dur: dur, g: 0.006 + 0.026 * x, a: dur * 0.35, r: dur * 0.35, lp: 600 + 900 * x, trem: [6 + 3 * x, 0.7], send: 0.5, pan: rnd(-0.5, 0.5) }); });
        E.thump(t + spb, 0.3 * x + 0.05, 90, 45, 0.35); E.thump(t + spb * 1.4, 0.2 * x + 0.03, 90, 45, 0.3);
        if (x > 0.34) { E.thump(t + spb * 3, 0.17 * x, 90, 45, 0.35); E.thump(t + spb * 3.4, 0.1 * x, 90, 45, 0.3); }
        var nt = Math.round(2 + 9 * x); for (j = 0; j < nt; j++) if (Math.random() < 0.8) E.tick(t + rnd(0, spb * 4), 0.04 + 0.03 * x, rnd(1200, 2600), Math.random() < 0.4);
        if (k.ten > 0.4 || (x > 0.6 && i % 2)) E.v({ type: 'sawtooth', f: 220, glide: 880, t: t + spb, dur: spb * 3, g: 0.02 * (0.5 + k.ten), a: spb * 2.6, r: spb * 0.3, bp: 1100, bpTo: 2400, q: 3, send: 0.5 });
        if (k.imm && i % 3 === 1) E.nz({ type: 'bp', f: 3000, fTo: 4600, q: 5, t: t + spb, dur: spb * 2.5, g: 0.03, a: spb * 1.2, r: spb * 1.2, send: 0.6, pan: rnd(-0.8, 0.8) });
      } },
    piano: { id: 'piano', n: 'Piano hanté', d: 'Un vieux piano désaccordé, une boîte à musique et des grincements dans le noir.', bpm: 54, root: 33,
      bar: function (E, t, i, spb, k) {
        var x = k.x, sc = [57, 60, 62, 64, 67, 69, 72, 76], base = [45, 41, 38, 40][i % 4], j, n;
        E.pluck(t, hz(base), 0.11, 3.2); E.pluck(t + spb * 0.01, hz(base + 12) * 1.012, 0.05, 2.4);
        var cnt = Math.round(1 + 4 * x); for (j = 0; j < cnt; j++) if (Math.random() < 0.85) { n = pick(sc) + (Math.random() < 0.15 ? 1 : 0); E.pluck(t + spb * (0.8 + j * rnd(0.6, 0.95)), hz(n) * (1 + rnd(-0.01, 0.01)), 0.055 + 0.03 * x, 2.2); }
        if (x > 0.3) { n = pick([81, 84, 88, 91]); E.v({ type: 'sine', f: hz(n), t: t + spb * 2.5, dur: 1.4, g: 0.025, a: 0.003, r: 1.3, send: 0.6, pan: 0.3 }); E.v({ type: 'sine', f: hz(n + 12), t: t + spb * 2.5, dur: 0.5, g: 0.01, a: 0.003, r: 0.45 }); }
        if (k.imm && i % 2 === 1) E.v({ type: 'sawtooth', f: rnd(110, 150), glide: rnd(70, 95), t: t + spb * rnd(0.5, 3), dur: 0.9, g: 0.02, a: 0.2, r: 0.5, bp: 420, q: 8, pan: rnd(-0.7, 0.7), send: 0.3 });
        if (k.imm && x > 0.4 && i % 3 === 0) E.nz({ type: 'bp', f: 400, fTo: 5000, q: 1.2, t: t + spb, dur: spb * 2.4, g: 0.05, a: spb * 2.3, r: 0.1, send: 0.6 });
        if (k.ten > 0.45) E.pluck(t + spb * 3, hz(base + 6), 0.08 * k.ten, 2.5);
      } },
    hour: { id: 'hour', n: 'La dernière heure', d: 'Une horloge qui accélère, des coups de cloche et des cordes qui montent.', bpm: 62, root: 33,
      bar: function (E, t, i, spb, k) {
        var x = k.x, dur = spb * 4.2, c = [[45, 52, 57], [41, 48, 53], [38, 45, 50], [40, 47, 52]][i % 4], j;
        for (j = 0; j < 4; j++) { E.tick(t + j * spb, 0.07 + 0.05 * x, j % 2 ? 1250 : 1700, j % 2 === 1); if (x > 0.45) E.tick(t + (j + 0.5) * spb, 0.04, 2200, false); }
        if (i % 4 === 0) E.bell(t, hz(33), 0.14, 7);
        c.forEach(function (n) { E.v({ type: 'sawtooth', f: hz(n), det: rnd(-8, 8), t: t, dur: dur, g: 0.014 * (0.5 + x), a: dur * 0.5, r: dur * 0.3, lp: 500 + 1100 * x, lpTo: 1100 + 1500 * x, send: 0.5, pan: rnd(-0.5, 0.5) }); });
        if (x > 0.35) E.v({ type: 'sine', f: 55, t: t + spb * 0.5, dur: spb * 3, g: 0.05 * x, a: spb, r: spb, trem: [spb ? 1 / spb : 1, 0.8] });
        if (k.ten > 0.5) E.bell(t + spb * 2, hz(57 + 6), 0.04 * k.ten, 3);
        if (k.imm && i % 4 === 2) E.nz({ type: 'bp', f: 250, fTo: 500, q: 0.7, t: t, dur: dur, g: 0.02, a: dur * 0.4, r: dur * 0.4, send: 0.4 });
      } },
    curse: { id: 'curse', n: 'La malédiction du roi', d: 'Cuivres lourds, timbales de guerre, cloches fausses : le roi est maudit.', bpm: 66, root: 38,
      bar: function (E, t, i, spb, k) {
        var x = k.x, dur = spb * 4.1, r = [38, 38, 34, 36][i % 4];
        [r, r + 7, r + 12, r + 1].forEach(function (n, j) { [-10, 10].forEach(function (de) { E.v({ type: 'sawtooth', f: hz(n), det: de, t: t, dur: dur, g: (j === 3 ? 0.012 : 0.02) * (0.5 + x), a: dur * 0.45, r: dur * 0.35, lp: 320 + 200 * j, lpTo: 900 + 1500 * x, send: 0.35 }); }); });
        E.thump(t, 0.22 * (0.5 + x), 100, 45, 0.7); if (x > 0.3) E.thump(t + spb * 2, 0.16 * x, 100, 45, 0.7); if (x > 0.55) { E.thump(t + spb * 2.5, 0.12 * x, 90, 45, 0.5); E.thump(t + spb * 3.5, 0.14 * x, 100, 45, 0.6); }
        if (i % 2 === 1) { E.bell(t + spb, hz(r + 24), 0.045, 5); E.bell(t + spb, hz(r + 24 + 6), 0.035, 5); }
        if (x > 0.3) E.choir(t + spb * 0.5, [hz(r + 19), hz(r + 24)], dur * 0.8, 0.018 * (0.5 + x));
        if (k.imm && i % 3 === 0) E.nz({ type: 'bp', f: 600, fTo: 2000, q: 0.8, t: t + spb * 3, dur: spb * 1.2, g: 0.03, a: spb * 0.9, r: 0.2, send: 0.4 });
      } },
    ritual: { id: 'ritual', n: 'Le rituel du mat', d: 'Tambours de cérémonie, chant guttural et gongs : un rituel qui mène au mat.', bpm: 72, root: 33,
      bar: function (E, t, i, spb, k) {
        var x = k.x, dur = spb * 4.1, pat = [0, 1.5, 2, 3, 3.5], j;
        pat.forEach(function (b, q) { if (q < 2 + Math.round(3 * x)) E.v({ type: 'sine', f: q % 2 ? 150 : 110, glide: q % 2 ? 80 : 55, t: t + b * spb, dur: 0.45, g: 0.17 * (0.6 + 0.5 * x), a: 0.003, r: 0.4, send: 0.25 }); });
        E.nz({ type: 'bp', f: 700, q: 1.4, t: t + 2 * spb, dur: 0.12, g: 0.05, a: 0.002, r: 0.1 });
        [55, 82.4].forEach(function (f) { E.v({ type: 'sawtooth', f: f, t: t, dur: dur, g: 0.034, a: dur * 0.3, r: dur * 0.3, bp: 350, bpTo: 900, q: 4, send: 0.3 }); });
        if (x > 0.25) { var m = [[110, 130.8, 98, 110], [110, 123.5, 98, 82.4]][Math.floor(i / 2) % 2]; for (j = 0; j < 4; j++) E.v({ type: 'sawtooth', f: m[j], t: t + j * spb, dur: spb * 0.95, g: 0.025 * (0.5 + x), a: spb * 0.3, r: spb * 0.3, bp: 650, q: 5, send: 0.55, pan: j % 2 ? 0.3 : -0.3 }); }
        if (i % 4 === 3) { E.bell(t, 98, 0.09, 8); E.bell(t, 98 * 1.52, 0.05, 6); }
        if (k.imm && i % 2 === 0) E.nz({ type: 'bp', f: 2800, fTo: 5200, q: 6, t: t + spb * rnd(0.5, 2), dur: spb * 1.6, g: 0.03, a: spb * 0.8, r: spb * 0.8, send: 0.6, pan: rnd(-0.9, 0.9) });
      } }
  };

  /* ---------- les effets du jeu (jouent par-dessus la musique, sans être effacés) ---------- */
  var EVT = {
    move: function (E) { /* le coup lui-même est joué par Sfx.pose ; ici rien de plus */ },
    capture: function (E, t) { E.thump(t, 0.5, 120, 34, 0.7); E.nz({ type: 'lp', f: 900, fTo: 150, t: t, dur: 0.5, g: 0.3, a: 0.004, r: 0.45, send: 0.3 }); E.v({ type: 'triangle', f: 90, glide: 40, t: t, dur: 0.6, g: 0.2, a: 0.004, r: 0.55 }); },
    check: function (E, t, k, u) {
      [0, 1].forEach(function (j) { E.v({ type: 'sawtooth', f: hz(u.root + 24) * (j ? 1.4142 : 1), det: j ? 14 : -14, t: t, dur: 1.5, g: 0.09, a: 0.02, r: 1.2, lp: 2600, lpTo: 220, send: 0.5 }); });
      E.v({ type: 'sine', f: 1400, glide: 520, t: t, dur: 1.2, g: 0.07, a: 0.01, r: 1, trem: [9, 0.8], send: 0.4 });
      E.thump(t + 0.12, 0.4, 100, 40, 0.3); E.thump(t + 0.42, 0.3, 100, 40, 0.3);
    },
    mate: function (E, t, k, u) {
      var r = u.root; E.duck(t, 8, 0.05);
      [0.15, 0.95, 1.75].forEach(function (b, j) { E.thump(t + b, 0.45 - j * 0.05, 100, 38, 0.4); E.thump(t + b + 0.28, 0.32 - j * 0.04, 100, 38, 0.35); });
      E.thump(t + 2.6, 0.8, 70, 24, 2.2); E.nz({ type: 'lp', f: 700, fTo: 60, t: t + 2.6, dur: 2.4, g: 0.3, a: 0.01, r: 2.2, send: 0.4 });
      [r, r + 7, r + 12, r + 15].forEach(function (n, j) { E.v({ type: 'sawtooth', f: hz(n), det: j * 3 - 4, t: t + 2.6, dur: 6, g: 0.05, a: 2.4, r: 2.6, lp: 400, lpTo: 1900, send: 0.6, pan: (j - 1.5) * 0.4 }); });
      E.choir(t + 3, [hz(r + 19), hz(r + 24), hz(r + 27)], 5, 0.045);
      [3.1, 4.9, 6.7].forEach(function (b, j) { E.bell(t + b, hz(r + 24 - j * 2), 0.11, 7); });
    },
    win: function (E, t, k, u) { var r = u.root; E.duck(t, 3, 0.35); [r + 12, r + 19, r + 24, r + 28].forEach(function (n, j) { E.v({ type: 'triangle', f: hz(n), t: t + j * 0.35, dur: 3.2, g: 0.07, a: 0.05, r: 2.6, send: 0.6 }); }); E.bell(t + 1.4, hz(r + 31), 0.08, 5); },
    lose: function (E, t, k, u) { var r = u.root; E.duck(t, 3, 0.3); [r + 19, r + 15, r + 12, r + 7].forEach(function (n, j) { E.v({ type: 'sawtooth', f: hz(n), t: t + j * 0.5, dur: 3, g: 0.045, a: 0.1, r: 2.4, lp: 1100, lpTo: 200, send: 0.6 }); }); E.thump(t + 2, 0.4, 80, 30, 1.2); },
    draw: function (E, t, k, u) { var r = u.root; E.duck(t, 3, 0.35); [r + 12, r + 19, r + 22].forEach(function (n, j) { E.v({ type: 'sine', f: hz(n), t: t + j * 0.3, dur: 4, g: 0.06, a: 0.6, r: 3, send: 0.7 }); }); E.bell(t + 1.2, hz(r + 24), 0.06, 6); }
  };
  function evName(n) { if (/^mat/.test(n)) return 'mate'; return { prise: 'capture', echec: 'check', victoire: 'win', defaite: 'lose', nulle: 'draw', pose: 'move', roque: 'move', promotion: 'move' }[n] || null; }
  K.UNI = UNI; K.EVT = EVT; K.evName = evName;
})();
