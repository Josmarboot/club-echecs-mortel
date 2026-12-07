/* Animations des coups : roque (la tour glisse aussi), prise (éclats + secousse), échec (onde rouge sur le roi), promotion (étincelles dorées).
   Ce module ne change pas les règles : il « s'accroche » aux vues 2D et 3D existantes (il enveloppe View2D.animate et View3D.render)
   et lit le dernier coup joué dans la partie (cur.g.hist). Si quelque chose manque, il se tait : le jeu marche comme avant. */
(function () {
  var C = window.Club = window.Club || {};
  var reduce = false;
  try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  var log = [];                                   /* trace pour les tests : {kind, view, ...} */
  function note(o) { log.push(o); if (log.length > 60) log.shift(); }

  /* ---------- ce qui s'est passé sur ce coup ---------- */
  function describe(a, vs) {
    var cur = null, g = null, h = null, m = null, b = vs.s.b, piece = b[a.t], d = { castle: false, ep: false, promo: null, check: false, cap: null, capSq: a.t };
    try { cur = C.App && C.App.getCur && C.App.getCur(); g = cur && cur.g; h = g && g.hist && g.hist[g.hist.length - 1]; m = h && h.m; } catch (e) {}
    if (m && !(m.f === a.f && m.t === a.t)) m = null;
    d.castle = m ? (m.fl === 'ck' || m.fl === 'cq') : !!(piece && piece.toUpperCase() === 'K' && Math.abs(a.t - a.f) === 2 && (a.t >> 3) === (a.f >> 3));
    if (d.castle) { var ks = a.t > a.f; d.rf = ks ? a.f + 3 : a.f - 4; d.rt = ks ? a.f + 1 : a.f - 1; }
    d.ep = !!(m && m.fl === 'ep');
    if (d.ep) { d.capSq = a.t + (piece === 'P' ? 8 : -8); d.cap = 'P'; if (piece === 'P') d.cap = 'p'; else d.cap = 'P'; }
    else if (a.x) d.cap = a.x;
    d.promo = m && m.pr ? m.pr : null;
    d.check = vs.checkSq >= 0;
    d.king = vs.checkSq;
    d.attackers = d.check && Array.isArray(vs.checkAttackers) ? vs.checkAttackers.slice() : [];
    return d;
  }
  function power(cap) { var t = cap ? String(cap).toUpperCase() : ''; return t === 'Q' ? 3 : t === 'R' ? 2 : (t === 'B' || t === 'N') ? 1.4 : 1; }
  function isWhite(p) { return p >= 'A' && p <= 'Z'; }

  /* ---------- 2D ---------- */
  var CSS = '.mfx-ov{position:absolute;pointer-events:none;z-index:30;overflow:visible}' +
    '.mfx-p{position:absolute;width:var(--sz,7px);height:var(--sz,7px);margin:calc(var(--sz,7px)/-2) 0 0 calc(var(--sz,7px)/-2);background:var(--c,#f5c451);border-radius:var(--r,2px);transform:rotate(var(--rot,0deg));box-shadow:0 0 6px var(--c,#f5c451);animation:mfxp var(--t,.7s) cubic-bezier(.15,.7,.35,1) forwards}' +
    '@keyframes mfxp{0%{opacity:1;transform:translate(0,0) rotate(0) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--rot,180deg)) scale(.15)}}' +
    '.mfx-ring{position:absolute;width:var(--d,40px);height:var(--d,40px);margin:calc(var(--d,40px)/-2) 0 0 calc(var(--d,40px)/-2);border-radius:50%;border:3px solid var(--c,#ff3b3b);box-shadow:0 0 14px var(--c,#ff3b3b),inset 0 0 12px var(--c,#ff3b3b);animation:mfxr var(--t,.75s) ease-out forwards}' +
    '@keyframes mfxr{0%{opacity:.95;transform:scale(.25)}100%{opacity:0;transform:scale(var(--k,2.6))}}' +
    '.mfx-glow{position:absolute;width:var(--d,60px);height:var(--d,60px);margin:calc(var(--d,60px)/-2) 0 0 calc(var(--d,60px)/-2);border-radius:50%;background:radial-gradient(circle,var(--c,#ff3b3b) 0%,transparent 70%);animation:mfxg .55s ease-out forwards}' +
    '@keyframes mfxg{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.8)}}' +
    '.mfx-ghost{position:absolute;display:flex;align-items:center;justify-content:center;font-size:var(--fs,34px);line-height:1;animation:mfxgh .6s ease-out forwards}' +
    '@keyframes mfxgh{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(.4) translateY(-10px)}}' +
    '.board.mfx-shake{animation:mfxs .3s linear 1}' +
    '@keyframes mfxs{0%,100%{transform:translate(0,0)}15%{transform:translate(calc(var(--amp,3px)*-1),calc(var(--amp,3px)*.5))}35%{transform:translate(var(--amp,3px),calc(var(--amp,3px)*-.6))}55%{transform:translate(calc(var(--amp,3px)*-.7),calc(var(--amp,3px)*.4))}75%{transform:translate(calc(var(--amp,3px)*.4),calc(var(--amp,3px)*-.3))}}' +
    '.pc.mfx-throb{animation:mfxt .5s ease-in-out 3;filter:drop-shadow(0 0 7px #ff2a2a)}' +
    '@keyframes mfxt{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}' +
    '.pc.mfx-pop{animation:mfxpop .55s cubic-bezier(.2,1.4,.4,1) 1;filter:drop-shadow(0 0 9px #ffd45a)}' +
    '@keyframes mfxpop{0%{transform:scale(.3) rotate(-25deg)}60%{transform:scale(1.35) rotate(8deg)}100%{transform:scale(1) rotate(0)}}';
  function injectCss() { if (document.getElementById('mfx-css')) return; var s = document.createElement('style'); s.id = 'mfx-css'; s.textContent = CSS; document.head.appendChild(s); }

  function overlay(v) {
    var el = v.el, host = el.parentNode, o = v._mfx;
    if (!host) return null;
    if (!o || o.parentNode !== host) { o = document.createElement('div'); o.className = 'mfx-ov'; host.appendChild(o); v._mfx = o; }
    try { if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; } catch (e) {}
    o.style.left = el.offsetLeft + 'px'; o.style.top = el.offsetTop + 'px'; o.style.width = el.clientWidth + 'px'; o.style.height = el.clientHeight + 'px';
    return o;
  }
  function kill(node, ms) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, ms); }
  function ring2(o, x, y, color, d, k, t) { var r = document.createElement('i'); r.className = 'mfx-ring'; r.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--c:' + color + ';--d:' + d + 'px;--k:' + (k || 2.6) + ';--t:' + (t || .75) + 's'; o.appendChild(r); kill(r, (t || .75) * 1000 + 80); }
  function glow2(o, x, y, color, d) { var r = document.createElement('i'); r.className = 'mfx-glow'; r.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--c:' + color + ';--d:' + d + 'px'; o.appendChild(r); kill(r, 650); }
  function sparks2(o, x, y, n, colors, spread, size, up) {
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i'), ang = Math.random() * Math.PI * 2, dist = spread * (.45 + Math.random() * .75), sz = size * (.6 + Math.random() * .9);
      p.className = 'mfx-p';
      p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--dx:' + (Math.cos(ang) * dist).toFixed(1) + 'px;--dy:' + (Math.sin(ang) * dist - (up ? spread * .5 : 0)).toFixed(1) + 'px;--c:' + colors[i % colors.length] + ';--sz:' + sz.toFixed(1) + 'px;--rot:' + Math.round(Math.random() * 540 - 270) + 'deg;--t:' + (.5 + Math.random() * .4).toFixed(2) + 's;--r:' + (Math.random() < .5 ? '50%' : '2px');
      o.appendChild(p); kill(p, 1100);
    }
  }
  function shake2(v, amp) { if (reduce) return; var el = v.el; el.style.setProperty('--amp', amp + 'px'); el.classList.remove('mfx-shake'); void el.offsetWidth; el.classList.add('mfx-shake'); setTimeout(function () { el.classList.remove('mfx-shake'); }, 340); }
  function slide2(v, sq, from, vs, delay) {
    var cell = v.el.clientWidth / 8, span = v.el.querySelector('[data-pc="' + sq + '"]'); if (!span || !cell) return false;
    var f = v.cellXY(from, vs.flip), t = v.cellXY(sq, vs.flip);
    span.style.transition = 'none'; span.style.transform = 'translate(' + ((f.x - t.x) * cell) + 'px,' + ((f.y - t.y) * cell) + 'px)'; span.style.zIndex = 4;
    void span.offsetWidth;
    span.style.transition = 'transform .3s cubic-bezier(.2,.8,.3,1) ' + (delay || 0) + 's'; span.style.transform = 'translate(0,0)';
    return true;
  }

  function after2d(v, vs) {
    var a = vs.anim; if (!a) return;
    injectCss();
    var d = describe(a, vs), cell = v.el.clientWidth / 8, o = null, rec = { kind: '2d', castle: d.castle, check: d.check, attackers: d.attackers.map(function(sq){return {sq:sq,type:vs.s.b[sq]&&vs.s.b[sq].toUpperCase()};}), cap: d.cap, promo: d.promo, ep: d.ep };
    if (!cell) return;
    function xy(sq) { var p = v.cellXY(sq, vs.flip); return { x: (p.x + .5) * cell, y: (p.y + .5) * cell }; }
    if (d.castle) { rec.rook = slide2(v, d.rt, d.rf, vs, .04); }
    if (!reduce) {
      o = overlay(v);
      if (o) {
        if (d.cap) {
          var c = xy(d.capSq), pw = power(d.cap), white = isWhite(d.cap);
          var cols = white ? ['#f4ead2', '#d9b35a', '#ffffff', '#ff6a4a'] : ['#8a4dff', '#4b1f8f', '#c79bff', '#ff3b5c'];
          glow2(o, c.x, c.y, white ? '#ffd9a0' : '#a46bff', cell * (1.4 + pw * .3));
          ring2(o, c.x, c.y, '#ff4a3d', cell * .8, 1.4 + pw * .5, .6);
          sparks2(o, c.x, c.y, Math.round(8 + pw * 5), cols, cell * (.9 + pw * .3), Math.max(5, cell * .19));
          shake2(v, Math.min(7, 2 + pw * 1.5));
          rec.shards = Math.round(8 + pw * 5);
        }
        if (d.castle) { var r1 = xy(d.rt), k1 = xy(a.t); sparks2(o, r1.x, r1.y + cell * .3, 5, ['#cfc3a8', '#a89d86'], cell * .5, cell * .09); sparks2(o, k1.x, k1.y + cell * .3, 5, ['#cfc3a8', '#a89d86'], cell * .5, cell * .09); }
        if (d.promo) {
          var q = xy(a.t); ring2(o, q.x, q.y, '#ffd45a', cell * .7, 3.2, .9); glow2(o, q.x, q.y, '#ffe49a', cell * 2);
          sparks2(o, q.x, q.y, 16, ['#ffd45a', '#fff3c4', '#ffb23a'], cell * 1.1, cell * .1, true);
          var ps = v.el.querySelector('[data-pc="' + a.t + '"]'); if (ps) { ps.classList.add('mfx-pop'); setTimeout(function () { ps.classList.remove('mfx-pop'); }, 700); }
        }
        if (d.check) {
          var k = xy(d.king); ring2(o, k.x, k.y, '#ff2a2a', cell * .9, 2.8, .85); glow2(o, k.x, k.y, '#ff2a2a', cell * 1.7);
          d.attackers.forEach(function(sq){ var piece=vs.s.b[sq], kind=piece&&piece.toUpperCase(), col={P:'#e9c46a',N:'#57c7ff',B:'#9e73ff',R:'#ff8a45',Q:'#ff315a'}[kind]||'#ff315a', axy=xy(sq); ring2(o,axy.x,axy.y,col,cell*(kind==='Q'?1.05:.68),kind==='N'?3.8:2.3,.9); glow2(o,axy.x,axy.y,col,cell*(kind==='Q'?1.5:1.05)); sparks2(o,axy.x,axy.y,kind==='N'?10:6,[col,'#fff1c4'],cell*.65,cell*.09,true); });
          var ks = v.el.querySelector('[data-pc="' + d.king + '"]'); if (ks) { ks.classList.add('mfx-throb'); setTimeout(function () { ks.classList.remove('mfx-throb'); }, 1600); }
          if (!d.cap) shake2(v, 2.5);
        }
      }
    }
    note(rec);
  }

  /* ---------- 3D ---------- */
  function xz(sq) { return { x: (sq & 7) - 3.5, z: (sq >> 3) - 3.5 }; }
  function startLoop(v) {
    if (v._mfxRun) return; v._mfxRun = true;
    (function f() {
      var now = performance.now(); v._mfxList = (v._mfxList || []).filter(function (fn) { try { return fn(now); } catch (e) { return false; } });
      if (v._mfxList.length && !v.dead) requestAnimationFrame(f); else v._mfxRun = false;
    })();
  }
  function ring3(v, sq, color, delay, scaleMax, dur) {
    var T = window.THREE, p = xz(sq), t0 = performance.now() + (delay || 0), dd = dur || 800;
    var m = new T.Mesh(new T.RingGeometry(.25, .36, 40), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, .08, p.z); v.scene.add(m);
    (v._mfxList = v._mfxList || []).push(function (now) {
      var q = (now - t0) / dd; if (q < 0) return true;
      if (q >= 1) { v.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; }
      m.scale.setScalar(1 + q * (scaleMax || 6)); m.material.opacity = (1 - q) * .9; return true;
    });
    startLoop(v);
  }
  function column3(v, sq, color) {
    var T = window.THREE, p = xz(sq), t0 = performance.now(), dd = 900;
    var m = new T.Mesh(new T.CylinderGeometry(.3, .45, 3.2, 20, 1, true), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
    m.position.set(p.x, 1.6, p.z); v.scene.add(m);
    (v._mfxList = v._mfxList || []).push(function (now) {
      var q = (now - t0) / dd;
      if (q >= 1) { v.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; }
      m.material.opacity = Math.sin(q * Math.PI) * .55; m.scale.set(1 + q * .6, 1, 1 + q * .6); return true;
    });
    startLoop(v);
  }
  function shake3(v, amp, ms) {
    if (reduce) return;
    v._shk = { amp: amp, t0: performance.now(), dur: ms || 380 };
    if (!v._shkHooked && v.r && v.r.render) {
      v._shkHooked = true; var orig = v.r.render.bind(v.r);
      v.r.render = function (s, cam) {
        var k = v._shk; if (k) { var q = (performance.now() - k.t0) / k.dur; if (q >= 1) v._shk = null; else { var a = k.amp * (1 - q); cam.position.x += (Math.random() - .5) * a; cam.position.y += (Math.random() - .5) * a; } }
        return orig(s, cam);
      };
    }
  }
  function after3d(v, vs) {
    var a = vs.anim; if (!a || !v.pieces || !v.pieces[a.t] || !window.THREE) return;
    var d = describe(a, vs), tp = xz(d.capSq), rec = { kind: '3d', castle: d.castle, check: d.check, attackers: d.attackers.map(function(sq){return {sq:sq,type:vs.s.b[sq]&&vs.s.b[sq].toUpperCase()};}), cap: d.cap, promo: d.promo, ep: d.ep };
    if (d.castle && v.pieces[d.rt]) {
      var rg = v.pieces[d.rt], f = xz(d.rf), t = xz(d.rt);
      rg.position.set(f.x, 0, f.z); v.anims.push({ g: rg, f: f, t: t, t0: performance.now(), dur: 340 }); rec.rook = true;
    }
    if (!reduce) {
      if (d.cap) {
        var pw = power(d.cap), white = isWhite(d.cap);
        v.burst(tp.x, tp.z, white ? 0xf4ead2 : 0x8a4dff, Math.round(22 + pw * 14), .16);
        v.burst(tp.x, tp.z, 0xff4a3d, Math.round(8 + pw * 6), .1);
        ring3(v, d.capSq, 0xff4a3d, 0, 3 + pw * 1.5, 650); shake3(v, .05 + pw * .035, 300 + pw * 80); rec.shards = Math.round(22 + pw * 14);
      }
      if (d.promo) { var q = xz(a.t); v.burst(q.x, q.z, 0xffd45a, 50, .15); ring3(v, a.t, 0xffd45a, 0, 7, 1000); column3(v, a.t, 0xffe49a); }
      if (d.check) { var kp = xz(d.king); ring3(v, d.king, 0xff2a2a, 120, 8, 900); ring3(v, d.king, 0xff6a4a, 360, 6, 800); v.burst(kp.x, kp.z, 0xff2a2a, 20, .12);
        d.attackers.forEach(function(sq,j){ var piece=vs.s.b[sq], kind=piece&&piece.toUpperCase(), col={P:0xe9c46a,N:0x57c7ff,B:0x9e73ff,R:0xff8a45,Q:0xff315a}[kind]||0xff315a; ring3(v,sq,col,j*100,kind==='Q'?6:4,700); column3(v,sq,col); var ap=xz(sq); v.burst(ap.x,ap.z,col,kind==='N'?18:12,.1); });
        if (!d.cap) shake3(v, .05, 320); }
    }
    note(rec);
  }

  function outcome(type, v) {
    if (!v) return;
    var colors = { victoire: ['#f4cf67', '#e9f5c4'], defaite: ['#a83b54', '#56315f'], nulle: ['#b8b9d8', '#e7e1d1'] }[type] || ['#f4cf67', '#fff1c4'];
    if (!reduce && v.kind === '2d') {
      var o = overlay(v), x = v.el.clientWidth / 2, y = v.el.clientHeight / 2;
      if (o) { ring2(o, x, y, colors[0], v.el.clientWidth * .2, 5, 1.2); sparks2(o, x, y, 34, colors, v.el.clientWidth * .3, 5, true); if (type === 'defaite') shake2(v, 4); }
    } else if (!reduce && v.kind === '3d' && v.scene) {
      var c = type === 'victoire' ? 0xf4cf67 : type === 'defaite' ? 0xa83b54 : 0xb8b9d8;
      ring3(v, 27, c, 0, 9, 1200); v.burst(0, 0, c, 48, .18); if (type === 'defaite') shake3(v, .035, 420);
    }
    note({ kind: v.kind, event: 'result', result: type });
  }

  /* ---------- accroches ---------- */
  function install() {
    if (C.View2D && C.View2D.prototype && !C.View2D.prototype._mfx) {
      var o2 = C.View2D.prototype.animate; C.View2D.prototype._mfx = true;
      C.View2D.prototype.animate = function (vs) { o2.call(this, vs); try { after2d(this, vs); } catch (e) { note({ error: String(e) }); } };
    }
    if (C.makeView3D && !C.makeView3D._mfx) {
      var o3 = C.makeView3D;
      C.makeView3D = function (host, cb) {
        var v = o3(host, cb);
        if (v && v.kind === '3d' && !v._mfxWrapped) {
          v._mfxWrapped = true; var r0 = v.render.bind(v);
          v.render = function (vs) { r0(vs); try { after3d(v, vs); } catch (e) { note({ error: String(e) }); } };
        }
        return v;
      };
      C.makeView3D._mfx = true;
    }
  }
  install();
  C.MoveFx = { describe: describe, log: function () { return log.slice(); }, outcome: outcome, reduced: reduce, install: install };
})();
