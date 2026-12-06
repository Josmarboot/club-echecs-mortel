/* Moteur fort (niveaux Expert et Senior) : recherche alpha-bêta rapide, écrite pour ce jeu.
   - Cœur autonome : la fonction StrongCore() ne dépend de rien d'autre, donc on peut la copier dans un Web Worker
     (le téléphone ne se fige pas pendant que le robot réfléchit). Sans Worker : repli sur le fil principal.
   - Technique : approfondissement itératif, table de transposition, PVS, coup nul, réductions (LMR), élagages,
     recherche de quiétude, évaluation « tapered » (milieu/fin de partie) + structure de pions, mobilité, sécurité du roi.
   - Entrée/sortie : mêmes états et mêmes coups que engine.js ({b, w, cr, ep, hm}, coups {f, t, pr}). */
function StrongCore() {
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  var MATE = 30000, INF = 32000, MAXPLY = 96;
  var LET = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6 }, LETB = ['', 'p', 'n', 'b', 'r', 'q', 'k'];

  /* ---------- tables ---------- */
  var MGV = [0, 82, 337, 365, 477, 1025, 0], EGV = [0, 94, 281, 297, 512, 936, 0], PH = [0, 0, 1, 1, 2, 4, 0];
  var PST = {
    mg: [null,
      [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0],
      [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23],
      [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2, -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21],
      [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26],
      [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50],
      [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14]],
    eg: [null,
      [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17, 13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0],
      [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18, -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64],
      [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2, -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17],
      [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2, 3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20],
      [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36, -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41],
      [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3, -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43]]
  };
  /* pièce (0..14) × case → valeur vue des blancs (noirs : négatif, case miroir) */
  var TMG = new Int32Array(16 * 64), TEG = new Int32Array(16 * 64), t, s;
  for (t = 1; t <= 6; t++) for (s = 0; s < 64; s++) {
    TMG[t * 64 + s] = MGV[t] + PST.mg[t][s]; TEG[t * 64 + s] = EGV[t] + PST.eg[t][s];
    TMG[(t + 8) * 64 + s] = -(MGV[t] + PST.mg[t][s ^ 56]); TEG[(t + 8) * 64 + s] = -(EGV[t] + PST.eg[t][s ^ 56]);
  }
  var SEEV = [0, 100, 320, 330, 500, 900, 20000];

  /* ---------- géométrie ---------- */
  var KN = [], KG = [], RAY = [], PCAP = [[], []], PATT = [[], []], d, i, r, c, k;
  var ND = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var KD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];   /* 0..3 tour, 4..7 fou */
  function ok(rr, cc) { return rr >= 0 && rr < 8 && cc >= 0 && cc < 8; }
  for (s = 0; s < 64; s++) {
    r = s >> 3; c = s & 7;
    KN[s] = []; KG[s] = []; RAY[s] = [];
    for (i = 0; i < 8; i++) {
      if (ok(r + ND[i][0], c + ND[i][1])) KN[s].push((r + ND[i][0]) * 8 + c + ND[i][1]);
      if (ok(r + KD[i][0], c + KD[i][1])) KG[s].push((r + KD[i][0]) * 8 + c + KD[i][1]);
      var ray = [], rr = r + DIRS[i][0], cc = c + DIRS[i][1];
      while (ok(rr, cc)) { ray.push(rr * 8 + cc); rr += DIRS[i][0]; cc += DIRS[i][1]; }
      RAY[s][i] = ray;
    }
    /* cases que le pion de couleur col attaque depuis s ; et cases d'où un pion col attaquerait s */
    PCAP[0][s] = []; PCAP[1][s] = []; PATT[0][s] = []; PATT[1][s] = [];
    if (r > 0) { if (c > 0) PCAP[0][s].push(s - 9); if (c < 7) PCAP[0][s].push(s - 7); }
    if (r < 7) { if (c > 0) PCAP[1][s].push(s + 7); if (c < 7) PCAP[1][s].push(s + 9); }
    if (r < 7) { if (c > 0) PATT[0][s].push(s + 7); if (c < 7) PATT[0][s].push(s + 9); }   /* un pion blanc en s+7/s+9 attaque s */
    if (r > 0) { if (c > 0) PATT[1][s].push(s - 9); if (c < 7) PATT[1][s].push(s - 7); }
  }
  var CRM = new Int32Array(64).fill(15); CRM[60] = 12; CRM[63] = 14; CRM[56] = 13; CRM[4] = 3; CRM[7] = 11; CRM[0] = 7;

  /* ---------- hachage de Zobrist ---------- */
  var seed = 0x9E3779B9 | 0;
  function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  var ZL = new Int32Array(16 * 64), ZH = new Int32Array(16 * 64), ZCL = new Int32Array(16), ZCH = new Int32Array(16), ZEL = new Int32Array(8), ZEH = new Int32Array(8), ZSL, ZSH;
  for (i = 0; i < 1024; i++) { ZL[i] = rnd(); ZH[i] = rnd(); }
  for (i = 0; i < 16; i++) { ZCL[i] = rnd(); ZCH[i] = rnd(); }
  for (i = 0; i < 8; i++) { ZEL[i] = rnd(); ZEH[i] = rnd(); }
  ZSL = rnd(); ZSH = rnd();

  /* ---------- position ---------- */
  var b = new Int8Array(64), side = 0, cr = 0, ep = -1, hm = 0, hl = 0, hh = 0, mg = 0, eg = 0, ph = 0, ksq = [60, 4];
  var SPN = 2400, sCap = new Int8Array(SPN), sCr = new Int8Array(SPN), sEp = new Int8Array(SPN), sHm = new Int16Array(SPN);
  var sHL = new Int32Array(SPN), sHH = new Int32Array(SPN), pHL = new Int32Array(SPN), pHH = new Int32Array(SPN), sp = 0;

  function put(p, sq) { b[sq] = p; hl ^= ZL[p * 64 + sq]; hh ^= ZH[p * 64 + sq]; mg += TMG[p * 64 + sq]; eg += TEG[p * 64 + sq]; ph += PH[p & 7]; if ((p & 7) === 6) ksq[p >> 3] = sq; }
  function rem(p, sq) { b[sq] = 0; hl ^= ZL[p * 64 + sq]; hh ^= ZH[p * 64 + sq]; mg -= TMG[p * 64 + sq]; eg -= TEG[p * 64 + sq]; ph -= PH[p & 7]; }

  function setState(st) {
    var i2, p, ch;
    b.fill(0); mg = 0; eg = 0; ph = 0; hl = 0; hh = 0; sp = 0;
    for (i2 = 0; i2 < 64; i2++) {
      ch = st.b[i2]; if (!ch) continue;
      p = LET[ch.toUpperCase()] + (ch === ch.toUpperCase() ? 0 : 8); put(p, i2);
    }
    side = st.w ? 0 : 1; cr = (st.cr.K ? 1 : 0) | (st.cr.Q ? 2 : 0) | (st.cr.k ? 4 : 0) | (st.cr.q ? 8 : 0);
    ep = st.ep == null ? -1 : st.ep; hm = st.hm || 0;
    if (side) { hl ^= ZSL; hh ^= ZSH; }
    hl ^= ZCL[cr]; hh ^= ZCH[cr]; if (ep >= 0) { hl ^= ZEL[ep & 7]; hh ^= ZEH[ep & 7]; }
  }
  /* hachage d'un état d'historique (pour détecter les répétitions) */
  function hashOf(st) { var sv = [side, cr, ep, hm, hl, hh, mg, eg, ph, ksq[0], ksq[1]], sb = b.slice(), out; setState(st); out = [hl, hh]; b.set(sb); side = sv[0]; cr = sv[1]; ep = sv[2]; hm = sv[3]; hl = sv[4]; hh = sv[5]; mg = sv[6]; eg = sv[7]; ph = sv[8]; ksq[0] = sv[9]; ksq[1] = sv[10]; return out; }

  /* ---------- attaques ---------- */
  function attacked(sq, by) {
    var a, j, p, ray, n;
    a = PATT[by][sq]; p = (by << 3) | 1; for (j = 0; j < a.length; j++) if (b[a[j]] === p) return true;
    a = KN[sq]; p = (by << 3) | 2; for (j = 0; j < a.length; j++) if (b[a[j]] === p) return true;
    a = KG[sq]; p = (by << 3) | 6; for (j = 0; j < a.length; j++) if (b[a[j]] === p) return true;
    var rk = (by << 3) | 4, qn = (by << 3) | 5, bs = (by << 3) | 3;
    for (d = 0; d < 4; d++) { ray = RAY[sq][d]; for (j = 0; j < ray.length; j++) { p = b[ray[j]]; if (p) { if (p === rk || p === qn) return true; break; } } }
    for (d = 4; d < 8; d++) { ray = RAY[sq][d]; for (j = 0; j < ray.length; j++) { p = b[ray[j]]; if (p) { if (p === bs || p === qn) return true; break; } } }
    return false;
  }
  function inCheck(col) { return attacked(ksq[col], col ^ 1); }

  /* ---------- génération des coups ---------- */
  var MAXM = 256, MV = new Int32Array(MAXM * (MAXPLY + 8)), SC = new Int32Array(MAXM * (MAXPLY + 8));
  var KIL = new Int32Array((MAXPLY + 8) * 2), HIST = new Int32Array(2 * 4096);
  function mk(from, to, promo, fl) { return from | (to << 6) | (promo << 12) | (fl << 16); }

  function gen(ply, caps) {
    var base = ply * MAXM, n = 0, us = side, them = us ^ 1, sq, p, ty, a, j, to, q, ray, dd, tt, dir, sr, pr, cap;
    function add(m, score) { MV[base + n] = m; SC[base + n] = score; n++; }
    function quiet(from, to2) { var m = mk(from, to2, 0, 0), sc = HIST[(us * 64 + from) * 64 + to2]; if (m === KIL[ply * 2]) sc = 90000; else if (m === KIL[ply * 2 + 1]) sc = 80000; add(m, sc); }
    function capt(from, to2, fl, vict) { add(mk(from, to2, 0, fl | 1), 100000 + vict * 16 - (b[from] & 7)); }
    for (sq = 0; sq < 64; sq++) {
      p = b[sq]; if (!p || (p >> 3) !== us) continue; ty = p & 7;
      if (ty === 1) {
        dir = us ? 8 : -8; to = sq + dir; pr = us ? (sq >> 3) === 6 : (sq >> 3) === 1; sr = us ? (sq >> 3) === 1 : (sq >> 3) === 6;
        if (!b[to]) {
          if (pr) { add(mk(sq, to, 5, 0), 95000 + 5); if (!caps) { add(mk(sq, to, 2, 0), 1000); add(mk(sq, to, 4, 0), 900); add(mk(sq, to, 3, 0), 800); } }
          else if (!caps) { quiet(sq, to); if (sr && !b[to + dir]) { var m2 = mk(sq, to + dir, 0, 4), sc2 = HIST[(us * 64 + sq) * 64 + to + dir]; if (m2 === KIL[ply * 2]) sc2 = 90000; else if (m2 === KIL[ply * 2 + 1]) sc2 = 80000; add(m2, sc2); } }
        }
        a = PCAP[us][sq];
        for (j = 0; j < a.length; j++) {
          to = a[j]; q = b[to];
          if (q && (q >> 3) === them) {
            if (pr) { add(mk(sq, to, 5, 1), 105000 + (q & 7)); if (!caps) { add(mk(sq, to, 2, 1), 2000); add(mk(sq, to, 4, 1), 1900); add(mk(sq, to, 3, 1), 1800); } }
            else capt(sq, to, 0, q & 7);
          } else if (to === ep && !q) add(mk(sq, to, 0, 3), 100000 + 16 - 1 + 16);
        }
      } else if (ty === 2 || ty === 6) {
        a = ty === 2 ? KN[sq] : KG[sq];
        for (j = 0; j < a.length; j++) { to = a[j]; q = b[to]; if (!q) { if (!caps) quiet(sq, to); } else if ((q >> 3) === them) capt(sq, to, 0, q & 7); }
        if (ty === 6 && !caps) {
          if (us === 0 && sq === 60) {
            if ((cr & 1) && !b[61] && !b[62] && b[63] === 4 && !attacked(60, 1) && !attacked(61, 1) && !attacked(62, 1)) add(mk(60, 62, 0, 8), 500);
            if ((cr & 2) && !b[59] && !b[58] && !b[57] && b[56] === 4 && !attacked(60, 1) && !attacked(59, 1) && !attacked(58, 1)) add(mk(60, 58, 0, 16), 500);
          } else if (us === 1 && sq === 4) {
            if ((cr & 4) && !b[5] && !b[6] && b[7] === 12 && !attacked(4, 0) && !attacked(5, 0) && !attacked(6, 0)) add(mk(4, 6, 0, 8), 500);
            if ((cr & 8) && !b[3] && !b[2] && !b[1] && b[0] === 12 && !attacked(4, 0) && !attacked(3, 0) && !attacked(2, 0)) add(mk(4, 2, 0, 16), 500);
          }
        }
      } else {
        var d0 = ty === 3 ? 4 : 0, d1 = ty === 4 ? 4 : 8;
        for (dd = d0; dd < d1; dd++) {
          ray = RAY[sq][dd];
          for (j = 0; j < ray.length; j++) { to = ray[j]; q = b[to]; if (!q) { if (!caps) quiet(sq, to); } else { if ((q >> 3) === them) capt(sq, to, 0, q & 7); break; } }
        }
      }
    }
    return n;
  }

  /* ---------- jouer / reprendre un coup ---------- */
  function make(m) {
    var from = m & 63, to = (m >> 6) & 63, promo = (m >> 12) & 15, fl = m >> 16, p = b[from], us = p >> 3, cap = 0, capsq;
    sHL[sp] = hl; sHH[sp] = hh; sCr[sp] = cr; sEp[sp] = ep; sHm[sp] = hm;
    hl ^= ZCL[cr]; hh ^= ZCH[cr]; if (ep >= 0) { hl ^= ZEL[ep & 7]; hh ^= ZEH[ep & 7]; }
    if (fl & 2) { capsq = us ? to - 8 : to + 8; cap = b[capsq]; rem(cap, capsq); }
    else if (b[to]) { cap = b[to]; rem(cap, to); }
    sCap[sp] = cap;
    rem(p, from); put(promo ? (us << 3) | promo : p, to);
    if (fl & 8) { rem((us << 3) | 4, to + 1); put((us << 3) | 4, to - 1); }
    else if (fl & 16) { rem((us << 3) | 4, to - 2); put((us << 3) | 4, to + 1); }
    cr &= CRM[from] & CRM[to];
    ep = (fl & 4) ? (from + to) >> 1 : -1;
    hm = ((p & 7) === 1 || cap) ? 0 : hm + 1;
    side ^= 1; hl ^= ZSL; hh ^= ZSH; hl ^= ZCL[cr]; hh ^= ZCH[cr]; if (ep >= 0) { hl ^= ZEL[ep & 7]; hh ^= ZEH[ep & 7]; }
    sp++; pHL[sp] = hl; pHH[sp] = hh;
  }
  function unmake(m) {
    var from = m & 63, to = (m >> 6) & 63, promo = (m >> 12) & 15, fl = m >> 16, us, cap, capsq, p;
    sp--; side ^= 1; us = side; cap = sCap[sp];
    p = b[to]; rem(p, to); put(promo ? (us << 3) | 1 : p, from);
    if (fl & 2) { capsq = us ? to - 8 : to + 8; put(cap, capsq); }
    else if (cap) put(cap, to);
    if (fl & 8) { rem((us << 3) | 4, to - 1); put((us << 3) | 4, to + 1); }
    else if (fl & 16) { rem((us << 3) | 4, to + 1); put((us << 3) | 4, to - 2); }
    cr = sCr[sp]; ep = sEp[sp]; hm = sHm[sp]; hl = sHL[sp]; hh = sHH[sp];
  }
  function makeNull() { sHL[sp] = hl; sHH[sp] = hh; sEp[sp] = ep; sHm[sp] = hm; if (ep >= 0) { hl ^= ZEL[ep & 7]; hh ^= ZEH[ep & 7]; } ep = -1; side ^= 1; hl ^= ZSL; hh ^= ZSH; hm++; sp++; pHL[sp] = hl; pHH[sp] = hh; }
  function unmakeNull() { sp--; side ^= 1; ep = sEp[sp]; hm = sHm[sp]; hl = sHL[sp]; hh = sHH[sp]; }

  /* ---------- évaluation ---------- */
  var PCNT = new Int8Array(20), WMAX = new Int8Array(10), BMIN = new Int8Array(10);
  var PASS_MG = [0, 0, 5, 10, 20, 38, 62, 0], PASS_EG = [0, 0, 12, 22, 40, 70, 115, 0];
  function evaluate() {
    var m = mg, e = eg, sq, p, ty, col, f, rw, j, ray, q, cnt, a, bp0 = 0, bp1 = 0, ks, sh, k2;
    PCNT.fill(0); WMAX.fill(-1); BMIN.fill(8);
    for (sq = 0; sq < 64; sq++) {
      p = b[sq]; if (p === 1) { f = (sq & 7) + 1; PCNT[f]++; rw = sq >> 3; if (rw > WMAX[f]) WMAX[f] = rw; }
      else if (p === 9) { f = (sq & 7) + 1; PCNT[10 + f]++; rw = sq >> 3; if (rw < BMIN[f]) BMIN[f] = rw; }
    }
    for (sq = 0; sq < 64; sq++) {
      p = b[sq]; if (!p) continue; ty = p & 7; col = p >> 3; f = (sq & 7) + 1; rw = sq >> 3;
      var sg = col ? -1 : 1;
      if (ty === 1) {
        var own = col * 10;
        if (PCNT[own + f] > 1) { m -= sg * 8; e -= sg * 14; }
        if (!PCNT[own + f - 1] && !PCNT[own + f + 1]) { m -= sg * 10; e -= sg * 12; }
        if (col === 0) { if (BMIN[f - 1 < 1 ? 9 : f - 1] >= rw && BMIN[f] >= rw && BMIN[f + 1 > 8 ? 9 : f + 1] >= rw) { var rr = 7 - rw; m += PASS_MG[rr]; e += PASS_EG[rr]; } }
        else { if (WMAX[f - 1 < 1 ? 0 : f - 1] <= rw && WMAX[f] <= rw && WMAX[f + 1 > 8 ? 0 : f + 1] <= rw) { var rb = rw; m -= PASS_MG[rb]; e -= PASS_EG[rb]; } }
      } else if (ty === 2) {
        a = KN[sq]; cnt = 0; for (j = 0; j < a.length; j++) { q = b[a[j]]; if (!q || (q >> 3) !== col) cnt++; }
        m += sg * (cnt - 4) * 4; e += sg * (cnt - 4) * 4;
      } else if (ty === 3) {
        if (col) bp1++; else bp0++;
        cnt = 0; for (k2 = 4; k2 < 8; k2++) { ray = RAY[sq][k2]; for (j = 0; j < ray.length; j++) { q = b[ray[j]]; if (!q) cnt++; else { if ((q >> 3) !== col) cnt++; break; } } }
        m += sg * (cnt - 6) * 5; e += sg * (cnt - 6) * 5;
      } else if (ty === 4) {
        cnt = 0; for (k2 = 0; k2 < 4; k2++) { ray = RAY[sq][k2]; for (j = 0; j < ray.length; j++) { q = b[ray[j]]; if (!q) cnt++; else { if ((q >> 3) !== col) cnt++; break; } } }
        m += sg * (cnt - 7) * 2; e += sg * (cnt - 7) * 4;
        if (!PCNT[col * 10 + f]) { if (!PCNT[(col ^ 1) * 10 + f]) { m += sg * 22; e += sg * 10; } else { m += sg * 11; e += sg * 6; } }
      } else if (ty === 5) {
        cnt = 0; for (k2 = 0; k2 < 8; k2++) { ray = RAY[sq][k2]; for (j = 0; j < ray.length; j++) { q = b[ray[j]]; if (!q) cnt++; else { if ((q >> 3) !== col) cnt++; break; } } }
        m += sg * (cnt - 13); e += sg * (cnt - 13) * 2;
      }
    }
    if (bp0 > 1) { m += 30; e += 45; } if (bp1 > 1) { m -= 30; e -= 45; }
    /* sécurité du roi : pions devant le roi (milieu de partie seulement) */
    for (col = 0; col < 2; col++) {
      ks = ksq[col]; f = ks & 7; rw = ks >> 3; sh = 0;
      var d1 = col ? 1 : -1, pc = col ? 9 : 1, rr1 = rw + d1, rr2 = rw + 2 * d1;
      for (j = f - 1; j <= f + 1; j++) { if (j < 0 || j > 7) continue; if (rr1 >= 0 && rr1 < 8 && b[rr1 * 8 + j] === pc) sh += 2; else if (rr2 >= 0 && rr2 < 8 && b[rr2 * 8 + j] === pc) sh += 1; }
      var home = col ? rw <= 1 : rw >= 6;
      var v = home ? (sh - 4) * 9 : -30;
      if (col) m -= v; else m += v;
    }
    var phase = ph > 24 ? 24 : ph, sc = ((m * phase + e * (24 - phase)) / 24) | 0;
    return (side ? -sc : sc) + 10;
  }

  /* ---------- table de transposition ---------- */
  var TT_BITS = 20, TT_SIZE, TT_MASK, tHi, tLo, tMv, tSc, tD, tF;
  function allocTT(bits) { TT_BITS = bits; TT_SIZE = 1 << bits; TT_MASK = TT_SIZE - 1; tHi = new Int32Array(TT_SIZE); tLo = new Int32Array(TT_SIZE); tMv = new Int32Array(TT_SIZE); tSc = new Int16Array(TT_SIZE); tD = new Int8Array(TT_SIZE); tF = new Int8Array(TT_SIZE); }
  allocTT(20);

  /* ---------- recherche ---------- */
  var nodes = 0, stop = false, deadline = 0, maxNodes = 0, rootPly = 0;
  var LMR = [];
  for (i = 0; i < 64; i++) { LMR[i] = []; for (var jj = 0; jj < 64; jj++) LMR[i][jj] = i < 1 || jj < 1 ? 0 : Math.floor(0.6 + Math.log(i) * Math.log(jj) / 2.3); }

  function isRep() {
    var lim = sp - hm, j;
    if (lim < 0) lim = 0;
    for (j = sp - 4; j >= lim; j -= 2) if (pHL[j] === hl && pHH[j] === hh) return true;
    return false;
  }
  function nonPawn(col) { var j; for (j = 0; j < 64; j++) { var p = b[j]; if (p && (p >> 3) === col) { var t2 = p & 7; if (t2 > 1 && t2 < 6) return true; } } return false; }
  function pick(base, n, from) { var best = from, bs = SC[base + from], j, tmp; for (j = from + 1; j < n; j++) if (SC[base + j] > bs) { bs = SC[base + j]; best = j; } if (best !== from) { tmp = MV[base + from]; MV[base + from] = MV[base + best]; MV[base + best] = tmp; tmp = SC[base + from]; SC[base + from] = SC[base + best]; SC[base + best] = tmp; } return MV[base + from]; }

  function qsearch(alpha, beta, ply, qd) {
    nodes++;
    if ((nodes & 2047) === 0 && (Date.now() > deadline || (maxNodes && nodes > maxNodes))) stop = true;
    if (stop) return 0;
    if (ply >= MAXPLY - 1) return evaluate();
    var chk = qd > -5 && inCheck(side), best, sc, n, j, m, base = ply * MAXM, legalN = 0;
    if (chk) best = -MATE + ply;
    else {
      best = evaluate(); if (best >= beta) return best; if (best > alpha) alpha = best;
    }
    n = gen(ply, !chk);
    for (j = 0; j < n; j++) {
      m = pick(base, n, j);
      if (!chk && ((m >> 16) & 1) && !((m >> 12) & 15)) { /* delta : la prise ne peut plus remonter assez */
        var vic = b[(m >> 6) & 63] & 7; if (((m >> 16) & 2)) vic = 1;
        if (best + SEEV[vic] + 200 < alpha) continue;
      }
      make(m);
      if (attacked(ksq[side ^ 1], side)) { unmake(m); continue; }
      legalN++;
      sc = -qsearch(-beta, -alpha, ply + 1, qd - 1);
      unmake(m);
      if (stop) return 0;
      if (sc > best) { best = sc; if (sc > alpha) { alpha = sc; if (sc >= beta) return sc; } }
    }
    if (chk && !legalN) return -MATE + ply;
    return best;
  }

  var pvMove = 0;
  function search(depth, alpha, beta, ply, nullOk) {
    var pvNode = beta - alpha > 1, chk, ev, n, j, m, sc, best = -INF, bestMove = 0, base = ply * MAXM, legalN = 0, flag = 0, idx, ttm = 0, orig = alpha, quietsTried = 0;
    nodes++;
    if ((nodes & 2047) === 0 && (Date.now() > deadline || (maxNodes && nodes > maxNodes))) stop = true;
    if (stop) return 0;
    if (ply > 0) {
      if (hm >= 100 || isRep()) return 0;
      /* distance de mat */
      if (alpha < -MATE + ply) alpha = -MATE + ply; if (beta > MATE - ply - 1) beta = MATE - ply - 1; if (alpha >= beta) return alpha;
    }
    if (ply >= MAXPLY - 1) return evaluate();
    chk = inCheck(side);
    if (chk) depth++;
    if (depth <= 0) return qsearch(alpha, beta, ply, 0);

    idx = hl & TT_MASK;
    if (tHi[idx] === hh && tLo[idx] === hl) {
      ttm = tMv[idx];
      if (tD[idx] >= depth && ply > 0) {
        sc = tSc[idx]; if (sc > MATE - 200) sc -= ply; else if (sc < -MATE + 200) sc += ply;
        var f = tF[idx];
        if (f === 0 && (!pvNode || true)) { if (!pvNode) return sc; }
        else if (f === 1 && sc >= beta) return sc;
        else if (f === 2 && sc <= alpha) return sc;
      }
    }
    ev = chk ? -INF : evaluate();
    if (!pvNode && !chk) {
      if (depth <= 4 && ev - 110 * depth >= beta && Math.abs(beta) < MATE - 200) return ev;            /* élagage « trop bon » */
      if (nullOk && depth >= 3 && ev >= beta && nonPawn(side)) {                                          /* coup nul */
        var R = 2 + (depth >= 6 ? 1 : 0) + (ev - beta > 200 ? 1 : 0);
        makeNull(); sc = -search(depth - 1 - R, -beta, -beta + 1, ply + 1, false); unmakeNull();
        if (stop) return 0;
        if (sc >= beta) return sc >= MATE - 200 ? beta : sc;
      }
    }
    n = gen(ply, false);
    if (ttm) for (j = 0; j < n; j++) if (MV[base + j] === ttm) { SC[base + j] = 2000000; break; }
    var lmrOk = !chk;
    for (j = 0; j < n; j++) {
      m = pick(base, n, j);
      var isCap = (m >> 16) & 1, isPro = (m >> 12) & 15;
      if (!pvNode && !chk && legalN > 0 && !isCap && !isPro && depth <= 3 && ev + 90 + 110 * depth <= alpha && SC[base + j] < 80000) { continue; }     /* futilité */
      if (!pvNode && !chk && legalN > 3 && !isCap && !isPro && depth <= 4 && quietsTried > 6 + depth * depth && SC[base + j] < 80000) continue;            /* trop de coups calmes */
      make(m);
      if (attacked(ksq[side ^ 1], side)) { unmake(m); continue; }
      legalN++; if (!isCap && !isPro) quietsTried++;
      var givesChk = inCheck(side), nd = depth - 1;
      if (legalN === 1) sc = -search(nd, -beta, -alpha, ply + 1, true);
      else {
        var red = 0;
        if (depth >= 3 && legalN > 3 && !isCap && !isPro && lmrOk && !givesChk) {
          red = LMR[depth > 63 ? 63 : depth][legalN > 63 ? 63 : legalN];
          if (pvNode) red--; if (SC[base + j] >= 80000) red--; if (red < 0) red = 0; if (red > nd - 1) red = nd - 1;
        }
        sc = -search(nd - red, -alpha - 1, -alpha, ply + 1, true);
        if (sc > alpha && red) sc = -search(nd, -alpha - 1, -alpha, ply + 1, true);
        if (sc > alpha && sc < beta) sc = -search(nd, -beta, -alpha, ply + 1, true);
      }
      unmake(m);
      if (stop) return 0;
      if (sc > best) {
        best = sc; bestMove = m;
        if (sc > alpha) {
          alpha = sc; flag = 0;
          if (ply === 0) pvMove = m;
          if (sc >= beta) {
            if (!isCap && !isPro) {
              if (KIL[ply * 2] !== m) { KIL[ply * 2 + 1] = KIL[ply * 2]; KIL[ply * 2] = m; }
              var hi = (side * 64 + (m & 63)) * 64 + ((m >> 6) & 63); HIST[hi] += depth * depth; if (HIST[hi] > 60000) for (var z = 0; z < HIST.length; z++) HIST[z] >>= 1;
            }
            flag = 1; break;
          }
        }
      }
    }
    if (!legalN) return chk ? -MATE + ply : 0;
    if (!flag && best <= orig) flag = 2;
    if (!stop) {
      sc = best; if (sc > MATE - 200) sc += ply; else if (sc < -MATE + 200) sc -= ply;
      if (tD[idx] <= depth || tHi[idx] !== hh || tLo[idx] !== hl) { tHi[idx] = hh; tLo[idx] = hl; tMv[idx] = bestMove; tSc[idx] = sc; tD[idx] = depth; tF[idx] = flag; }
    }
    return best;
  }

  function toMove(m) { var pr = (m >> 12) & 15; return { f: m & 63, t: (m >> 6) & 63, pr: pr ? LETB[pr] : null }; }

  /* Réfléchir. st : état au trait ; hist : états précédents de la partie ; o : {ms, depth, nodes}. */
  function think(st, hist, o) {
    o = o || {}; var ms = o.ms || 1000, maxD = Math.min(o.depth || 40, MAXPLY - 4), t0 = Date.now(), d2, score = 0, bestM = 0, info = null, H, hs, j;
    setState(st);
    hs = (hist || []).slice(-100); H = hs.length;
    /* l'historique avant la racine occupe pHL[0..H-1] ; la racine est à l'indice H */
    var rootHL = hl, rootHH = hh;
    for (j = 0; j < H; j++) { var hv = hashOf(hs[j]); pHL[j] = hv[0]; pHH[j] = hv[1]; }
    setState(st); sp = H; pHL[sp] = hl; pHH[sp] = hh;
    for (j = 0; j < KIL.length; j++) KIL[j] = 0;
    for (j = 0; j < HIST.length; j++) HIST[j] >>= 2;
    nodes = 0; stop = false; deadline = t0 + ms; maxNodes = o.nodes || 0; pvMove = 0;
    var n = gen(0, false), legalList = [], base = 0, mm;
    for (j = 0; j < n; j++) { mm = MV[j]; make(mm); if (!attacked(ksq[side ^ 1], side)) legalList.push(mm); unmake(mm); }
    if (!legalList.length) return { move: null, score: 0, depth: 0, nodes: 0 };
    if (legalList.length === 1) return { move: toMove(legalList[0]), score: 0, depth: 0, nodes: 1, forced: true };
    bestM = legalList[0];
    var ttI = hl & TT_MASK; if (tHi[ttI] === hh && tLo[ttI] === hl && tMv[ttI] && legalList.indexOf(tMv[ttI]) >= 0) bestM = tMv[ttI];
    for (d2 = 1; d2 <= maxD; d2++) {
      var alpha = -INF, beta = INF, w = 28, sc2;
      if (d2 >= 5) { alpha = score - w; beta = score + w; }
      for (;;) {
        pvMove = 0; sc2 = search(d2, alpha, beta, 0, false);
        if (stop) break;
        if (sc2 <= alpha && alpha > -INF) { alpha = Math.max(-INF, alpha - w * 3); w *= 3; if (w > 600) { alpha = -INF; beta = INF; } continue; }
        if (sc2 >= beta && beta < INF) { beta = Math.min(INF, beta + w * 3); w *= 3; if (w > 600) { alpha = -INF; beta = INF; } continue; }
        break;
      }
      if (stop) { if (pvMove && d2 > 1 && false) bestM = pvMove; break; }
      score = sc2; if (pvMove) bestM = pvMove;
      info = { depth: d2, score: score, nodes: nodes };
      if (Math.abs(score) > MATE - 100 && d2 >= 3) break;
      if (Date.now() - t0 > ms * 0.5) break;
    }
    return { move: toMove(bestM), score: info ? info.score : score, depth: info ? info.depth : 0, nodes: nodes, ms: Date.now() - t0 };
  }

  function perft(st, depth) {
    setState(st); sp = 0;
    function rec(dd, ply) {
      var n = gen(ply, false), cnt = 0, j, m;
      for (j = 0; j < n; j++) { m = MV[ply * MAXM + j]; make(m); if (!attacked(ksq[side ^ 1], side)) cnt += dd === 1 ? 1 : rec(dd - 1, ply + 1); unmake(m); }
      return cnt;
    }
    return rec(depth, 0);
  }
  function evalState(st) { setState(st); return evaluate(); }
  function newGame() { HIST.fill(0); tHi.fill(0); tLo.fill(0); tMv.fill(0); tD.fill(0); }
  return { think: think, perft: perft, evalState: evalState, newGame: newGame, allocTT: allocTT };
}

/* ---------- enveloppe : Worker si possible, sinon fil principal ---------- */
(function () {
  var isNode = typeof module !== 'undefined' && module.exports;
  var core = null, worker = null, workerBad = false, pending = null, seq = 0;
  function local() { if (!core) core = StrongCore(); return core; }

  function slim(st) { return { b: st.b, w: st.w, cr: st.cr, ep: st.ep, hm: st.hm }; }
  function startWorker() {
    if (worker || workerBad || isNode || typeof Worker === 'undefined' || typeof Blob === 'undefined' || !window.URL || !URL.createObjectURL) return null;
    try {
      var src = StrongCore.toString() + '\nvar __c=StrongCore();onmessage=function(e){var d=e.data;try{if(d.cmd==="new"){__c.newGame();postMessage({id:d.id,ok:1});return;}var r=__c.think(d.st,d.hist,d.o);postMessage({id:d.id,r:r});}catch(x){postMessage({id:d.id,err:String(x)});}};postMessage({id:0,ready:1});';
      var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.onmessage = function (e) {
        var d = e.data;
        if (d.ready) return;
        if (pending && d.id === pending.id) { var p = pending; pending = null; clearTimeout(p.to); if (d.err) fallback(p); else p.cb(d.r, 'worker'); }
      };
      worker.onerror = function () { workerBad = true; try { worker.terminate(); } catch (e) {} worker = null; if (pending) { var p = pending; pending = null; clearTimeout(p.to); fallback(p); } };
    } catch (e) { workerBad = true; worker = null; }
    return worker;
  }
  function fallback(p) { try { p.cb(local().think(p.st, p.hist, p.o), 'main'); } catch (e) { p.cb(null, 'error'); } }

  /* think(état, états-précédents, {ms, depth}, rappel(résultat, où)) */
  function think(st, hist, o, cb) {
    var id = ++seq, w = isNode ? null : startWorker(), job = { id: id, st: slim(st), hist: (hist || []).slice(-100).map(slim), o: o || {}, cb: cb };
    if (pending) { var old = pending; pending = null; clearTimeout(old.to); }
    if (!w) { setTimeout(function () { fallback(job); }, 0); return id; }
    pending = job;
    job.to = setTimeout(function () { if (pending && pending.id === id) { var p = pending; pending = null; workerBad = true; try { worker.terminate(); } catch (e) {} worker = null; fallback(p); } }, (o && o.ms ? o.ms : 1000) + 4000);
    w.postMessage({ id: id, st: job.st, hist: job.hist, o: job.o });
    return id;
  }
  function cancel() { if (pending) { clearTimeout(pending.to); pending = null; } if (worker) { try { worker.terminate(); } catch (e) {} worker = null; } }
  var api = { Core: StrongCore, think: think, cancel: cancel, local: local, usingWorker: function () { return !!worker; } };
  if (isNode) module.exports = api; else window.Club = Object.assign(window.Club || {}, { Strong: api });
})();
