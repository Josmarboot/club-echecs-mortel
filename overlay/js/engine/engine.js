var FILES = 'abcdefgh';
function sqName(i) { return FILES[i & 7] + (8 - (i >> 3)); }
function isW(p) { return p >= 'A' && p <= 'Z'; }

function startState() {
  var b = new Array(64).fill(null), back = 'rnbqkbnr';
  for (var c = 0; c < 8; c++) {
    b[c] = back[c]; b[8 + c] = 'p';
    b[48 + c] = 'P'; b[56 + c] = back[c].toUpperCase();
  }
  return { b: b, w: true, cr: { K: true, Q: true, k: true, q: true }, ep: -1, hm: 0, fm: 1 };
}

function fromFEN(fen) {
  var parts = fen.split(' '), b = new Array(64).fill(null), i = 0;
  parts[0].split('').forEach(function (ch) {
    if (ch === '/') return;
    if (ch >= '1' && ch <= '8') { i += +ch; return; }
    b[i++] = ch;
  });
  var cr = { K: parts[2].indexOf('K') >= 0, Q: parts[2].indexOf('Q') >= 0, k: parts[2].indexOf('k') >= 0, q: parts[2].indexOf('q') >= 0 };
  var ep = parts[3] === '-' ? -1 : (8 - +parts[3][1]) * 8 + FILES.indexOf(parts[3][0]);
  return { b: b, w: parts[1] === 'w', cr: cr, ep: ep, hm: +(parts[4] || 0), fm: +(parts[5] || 1) };
}

var ND = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
var KD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
var BD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
var RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function attackers(b, sq, byW) {
  var out = [], r = sq >> 3, c = sq & 7, i, d, rr, cc, p;
  var pr = byW ? r + 1 : r - 1, pc = byW ? 'P' : 'p';
  if (pr >= 0 && pr < 8) {
    if (c > 0 && b[pr * 8 + c - 1] === pc) out.push(pr * 8 + c - 1);
    if (c < 7 && b[pr * 8 + c + 1] === pc) out.push(pr * 8 + c + 1);
  }
  var n = byW ? 'N' : 'n', k = byW ? 'K' : 'k';
  for (i = 0; i < 8; i++) {
    rr = r + ND[i][0]; cc = c + ND[i][1];
    if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === n) out.push(rr * 8 + cc);
    rr = r + KD[i][0]; cc = c + KD[i][1];
    if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === k) out.push(rr * 8 + cc);
  }
  var bi = byW ? 'B' : 'b', ro = byW ? 'R' : 'r', q = byW ? 'Q' : 'q';
  for (d = 0; d < 4; d++) {
    rr = r + BD[d][0]; cc = c + BD[d][1];
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
      p = b[rr * 8 + cc]; if (p) { if (p === bi || p === q) out.push(rr * 8 + cc); break; }
      rr += BD[d][0]; cc += BD[d][1];
    }
    rr = r + RD[d][0]; cc = c + RD[d][1];
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
      p = b[rr * 8 + cc]; if (p) { if (p === ro || p === q) out.push(rr * 8 + cc); break; }
      rr += RD[d][0]; cc += RD[d][1];
    }
  }
  return out;
}
function attacked(b, sq, byW) { return attackers(b, sq, byW).length > 0; }

function pseudo(s) {
  var b = s.b, w = s.w, out = [];
  function addP(f, t, p, x) {
    var pcs = ['q', 'r', 'b', 'n'];
    for (var k = 0; k < 4; k++) out.push({ f: f, t: t, p: p, x: x, pr: pcs[k], fl: null });
  }
  for (var i = 0; i < 64; i++) {
    var p = b[i];
    if (!p || isW(p) !== w) continue;
    var r = i >> 3, c = i & 7, t = p.toUpperCase(), rr, cc, j, q, tq;
    if (t === 'P') {
      var d = w ? -1 : 1, st = w ? 6 : 1, last = w ? 0 : 7, r1 = r + d;
      if (r1 >= 0 && r1 < 8) {
        if (!b[r1 * 8 + c]) {
          if (r1 === last) addP(i, r1 * 8 + c, p, null);
          else {
            out.push({ f: i, t: r1 * 8 + c, p: p, x: null, pr: null, fl: null });
            if (r === st && !b[(r + 2 * d) * 8 + c]) out.push({ f: i, t: (r + 2 * d) * 8 + c, p: p, x: null, pr: null, fl: 'dp' });
          }
        }
        for (j = -1; j <= 1; j += 2) {
          cc = c + j; if (cc < 0 || cc > 7) continue;
          tq = r1 * 8 + cc; q = b[tq];
          if (q && isW(q) !== w) {
            if (r1 === last) addP(i, tq, p, q);
            else out.push({ f: i, t: tq, p: p, x: q, pr: null, fl: null });
          } else if (!q && tq === s.ep) {
            out.push({ f: i, t: tq, p: p, x: w ? 'p' : 'P', pr: null, fl: 'ep' });
          }
        }
      }
    } else if (t === 'N' || t === 'K') {
      var D = t === 'N' ? ND : KD;
      for (j = 0; j < 8; j++) {
        rr = r + D[j][0]; cc = c + D[j][1];
        if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue;
        q = b[rr * 8 + cc];
        if (!q || isW(q) !== w) out.push({ f: i, t: rr * 8 + cc, p: p, x: q, pr: null, fl: null });
      }
      if (t === 'K') {
        var home = w ? 60 : 4;
        if (i === home && !attacked(b, home, !w)) {
          if ((w ? s.cr.K : s.cr.k) && !b[home + 1] && !b[home + 2] && b[home + 3] === (w ? 'R' : 'r') &&
              !attacked(b, home + 1, !w) && !attacked(b, home + 2, !w))
            out.push({ f: home, t: home + 2, p: p, x: null, pr: null, fl: 'ck' });
          if ((w ? s.cr.Q : s.cr.q) && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === (w ? 'R' : 'r') &&
              !attacked(b, home - 1, !w) && !attacked(b, home - 2, !w))
            out.push({ f: home, t: home - 2, p: p, x: null, pr: null, fl: 'cq' });
        }
      }
    } else {
      var dirs = t === 'B' ? BD : t === 'R' ? RD : BD.concat(RD);
      for (j = 0; j < dirs.length; j++) {
        rr = r + dirs[j][0]; cc = c + dirs[j][1];
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          q = b[rr * 8 + cc];
          if (!q) out.push({ f: i, t: rr * 8 + cc, p: p, x: null, pr: null, fl: null });
          else { if (isW(q) !== w) out.push({ f: i, t: rr * 8 + cc, p: p, x: q, pr: null, fl: null }); break; }
          rr += dirs[j][0]; cc += dirs[j][1];
        }
      }
    }
  }
  return out;
}

function make(s, m) {
  var b = s.b.slice(), w = s.w, p = m.p;
  b[m.f] = null;
  if (m.fl === 'ep') b[m.t + (w ? 8 : -8)] = null;
  b[m.t] = m.pr ? (w ? m.pr.toUpperCase() : m.pr) : p;
  if (m.fl === 'ck') { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = null; }
  if (m.fl === 'cq') { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = null; }
  var cr = { K: s.cr.K, Q: s.cr.Q, k: s.cr.k, q: s.cr.q };
  if (p === 'K') { cr.K = false; cr.Q = false; }
  if (p === 'k') { cr.k = false; cr.q = false; }
  if (m.f === 63 || m.t === 63) cr.K = false;
  if (m.f === 56 || m.t === 56) cr.Q = false;
  if (m.f === 7 || m.t === 7) cr.k = false;
  if (m.f === 0 || m.t === 0) cr.q = false;
  var ep = m.fl === 'dp' ? (m.f + m.t) >> 1 : -1;
  var hm = (p === 'P' || p === 'p' || m.x) ? 0 : s.hm + 1;
  return { b: b, w: !w, cr: cr, ep: ep, hm: hm, fm: s.fm + (w ? 0 : 1) };
}

function inCheck(s) { return attacked(s.b, s.b.indexOf(s.w ? 'K' : 'k'), !s.w); }

function legal(s) {
  var ps = pseudo(s), out = [], k = s.w ? 'K' : 'k';
  for (var i = 0; i < ps.length; i++) {
    var ns = make(s, ps[i]);
    if (!attacked(ns.b, ns.b.indexOf(k), !s.w)) out.push(ps[i]);
  }
  return out;
}

function perft(s, d) {
  if (d === 0) return 1;
  var ms = legal(s), n = 0;
  if (d === 1) return ms.length;
  for (var i = 0; i < ms.length; i++) n += perft(make(s, ms[i]), d - 1);
  return n;
}

var LETTER = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C', P: '' };
function san(s, m, legalMoves) {
  var base;
  if (m.fl === 'ck') base = 'O-O';
  else if (m.fl === 'cq') base = 'O-O-O';
  else {
    var t = m.p.toUpperCase();
    if (t === 'P') {
      base = m.x ? FILES[m.f & 7] + 'x' + sqName(m.t) : sqName(m.t);
      if (m.pr) base += '=' + LETTER[m.pr.toUpperCase()];
    } else {
      var others = legalMoves.filter(function (o) { return o.f !== m.f && o.p === m.p && o.t === m.t; });
      var dis = '';
      if (others.length) {
        var sameFile = others.some(function (o) { return (o.f & 7) === (m.f & 7); });
        var sameRank = others.some(function (o) { return (o.f >> 3) === (m.f >> 3); });
        if (!sameFile) dis = FILES[m.f & 7];
        else if (!sameRank) dis = String(8 - (m.f >> 3));
        else dis = sqName(m.f);
      }
      base = LETTER[t] + dis + (m.x ? 'x' : '') + sqName(m.t);
    }
  }
  var ns = make(s, m);
  if (inCheck(ns)) base += legal(ns).length === 0 ? '#' : '+';
  return base;
}

/* ---------- Évaluation et recherche ---------- */
var VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
var PST = {
  P: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  N: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  B: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  R: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  Q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  K: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
};
var MATE = 100000;

function evalSide(s) {
  var sc = 0, b = s.b;
  for (var i = 0; i < 64; i++) {
    var p = b[i]; if (!p) continue;
    var t = p.toUpperCase();
    if (isW(p)) sc += VAL[t] + PST[t][i];
    else sc -= VAL[t] + PST[t][((7 - (i >> 3)) << 3) + (i & 7)];
  }
  return s.w ? sc : -sc;
}

function orderMoves(ms) {
  ms.forEach(function (m) {
    m.o = (m.x ? 10 * VAL[m.x.toUpperCase()] - VAL[m.p.toUpperCase()] + 1000 : 0) + (m.pr ? 800 : 0);
  });
  ms.sort(function (a, b) { return b.o - a.o; });
  return ms;
}

function quiesce(s, alpha, beta, qd) {
  var stand = evalSide(s);
  if (qd <= 0) return stand;
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  var ms = orderMoves(legal(s).filter(function (m) { return m.x || m.pr; }));
  for (var i = 0; i < ms.length; i++) {
    var sc = -quiesce(make(s, ms[i]), -beta, -alpha, qd - 1);
    if (sc >= beta) return beta;
    if (sc > alpha) alpha = sc;
  }
  return alpha;
}

function negamax(s, depth, alpha, beta, ply, useQ) {
  var ms = legal(s);
  if (!ms.length) return inCheck(s) ? -MATE + ply : 0;
  if (s.hm >= 100) return 0;
  if (depth === 0) return useQ ? quiesce(s, alpha, beta, 3) : evalSide(s);
  orderMoves(ms);
  for (var i = 0; i < ms.length; i++) {
    var sc = -negamax(make(s, ms[i]), depth - 1, -beta, -alpha, ply + 1, useQ);
    if (sc >= beta) return beta;
    if (sc > alpha) alpha = sc;
  }
  return alpha;
}

function bestMove(s, depth, noise, useQ) {
  var ms = legal(s);
  if (!ms.length) return null;
  orderMoves(ms);
  var best = null, bv = -Infinity, bestRaw = -Infinity;
  for (var i = 0; i < ms.length; i++) {
    var floor = bestRaw === -Infinity ? -Infinity : bestRaw - noise;
    var v = -negamax(make(s, ms[i]), depth - 1, -Infinity, -floor, 1, useQ);
    var vn = v + Math.random() * noise;
    if (vn > bv) { bv = vn; best = ms[i]; }
    if (v > bestRaw) bestRaw = v;
  }
  return best;
}

/* niveau 1 : hasard ; 2 : 1 coup ; 3 : 2 coups ; 4 : 3 coups */
function pickMove(s, level) {
  var ms = legal(s);
  if (!ms.length) return null;
  if (level <= 1) {
    var caps = ms.filter(function (m) { return m.x; });
    if (caps.length && Math.random() < 0.3) return caps[Math.floor(Math.random() * caps.length)];
    return ms[Math.floor(Math.random() * ms.length)];
  }
  if (level === 2) return bestMove(s, 1, 40, false);
  if (level === 3) return bestMove(s, 2, 12, true);
  return bestMove(s, 3, 4, true);
}

var __api = {
  startState: startState, fromFEN: fromFEN, legal: legal, make: make, perft: perft, inCheck: inCheck, san: san,
  pickMove: pickMove, bestMove: bestMove, sqName: sqName, attacked: attacked, attackers: attackers, pseudo: pseudo,
  evalSide: evalSide, negamax: negamax, quiesce: quiesce, orderMoves: orderMoves, VAL: VAL, MATE: MATE, isW: isW, FILES: FILES
};
if (typeof module !== 'undefined' && module.exports) module.exports = __api;
else if (typeof window !== 'undefined') window.E = __api;
