/* Panneau « Univers sonores » : choisir l'ambiance, écouter chaque univers, régler les volumes, tester les effets. */
(function () {
  var C = window.Club = window.Club || {}, A = C.Atmos;
  if (!A) return;
  var CSS = '#atmUI{position:fixed;inset:0;z-index:9999;overflow-y:auto;background:linear-gradient(#25172f,#150d1c);color:#efe6d6;font-family:inherit;padding:calc(12px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px))}' +
    '#atmUI h2{margin:0;font-size:20px;letter-spacing:.5px}#atmUI small{color:#b9a9c9}' +
    '#atmUI .ah{display:flex;align-items:center;gap:12px;margin-bottom:14px}#atmUI .ab{border:1px solid #d9b45a55;background:#2a1b36;color:#f2d27a;border-radius:12px;padding:10px 14px;font-size:15px}' +
    '#atmUI .ag{background:#ffffff0d;border:1px solid #ffffff14;border-radius:16px;padding:6px 14px;margin:8px 0 14px}' +
    '#atmUI .ar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #ffffff10}#atmUI .ar:last-child{border-bottom:0}' +
    '#atmUI .ar b{display:block;font-size:15px}#atmUI input[type=range]{width:44%;accent-color:#d9b45a}' +
    '#atmUI .sect{margin:16px 2px 4px;color:#d9b45a;font-size:12px;letter-spacing:1.5px;text-transform:uppercase}' +
    '#atmUI .uc{display:flex;gap:10px;align-items:center;padding:12px;border:1px solid #ffffff18;border-radius:14px;margin:8px 0;background:#ffffff08}' +
    '#atmUI .uc.on{border-color:#d9b45a;background:#d9b45a18}#atmUI .uc .ut{flex:1;min-width:0}#atmUI .uc b{display:block;font-size:16px}#atmUI .uc small{display:block;margin-top:2px;line-height:1.3}' +
    '#atmUI .pl{border:1px solid #d9b45a88;background:#2a1b36;color:#f2d27a;border-radius:20px;padding:9px 12px;font-size:14px;white-space:nowrap}' +
    '#atmUI .tb{display:flex;gap:8px;flex-wrap:wrap}#atmUI .tb button{flex:1;min-width:30%;border:1px solid #ffffff22;background:#ffffff10;color:#efe6d6;border-radius:12px;padding:12px 6px;font-size:14px}' +
    '#atmUI .sw2{position:relative;width:50px;height:28px;flex:none}#atmUI .sw2 input{opacity:0;position:absolute;inset:0;width:100%;height:100%;margin:0}#atmUI .sw2 i{position:absolute;inset:0;border-radius:14px;background:#4a3a58;transition:.2s}#atmUI .sw2 i:after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#efe6d6;transition:.2s}#atmUI .sw2 input:checked+i{background:#9b6bd1}#atmUI .sw2 input:checked+i:after{left:25px}';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var el = null, pvKey = null, tmr = null;
  function app() { return A.appSettings() || { music: true, mvol: 0.4 }; }
  function close() { if (tmr) clearInterval(tmr); tmr = null; if (pvKey) { A.preview(pvKey, 1); pvKey = null; } if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }
  function open() {
    if (el) close();
    if (!document.getElementById('atmUIcss')) { var st = document.createElement('style'); st.id = 'atmUIcss'; st.textContent = CSS; document.head.appendChild(st); }
    var cfg = A.config(), ap = app();
    el = document.createElement('div'); el.id = 'atmUI';
    el.innerHTML = '<div class="ah"><button class="ab" id="atmBack" type="button">‹ Retour</button><div><h2>Univers sonores</h2><small>6 ambiances pour tes parties</small></div></div>' +
      '<div class="ag">' +
      '<div class="ar"><span><b>Musique</b><small>Allume ou coupe la musique d\'ambiance</small></span><label class="sw2"><input type="checkbox" id="atmMus"' + (ap.music !== false ? ' checked' : '') + '><i></i></label></div>' +
      '<div class="ar"><span><b>Mode immersif</b><small>Plus de textures et de surprises sonores</small></span><label class="sw2"><input type="checkbox" id="atmImm"' + (cfg.immersive ? ' checked' : '') + '><i></i></label></div>' +
      '<div class="ar"><span><b>Volume général</b></span><input type="range" id="atmMas" min="0" max="100" value="' + Math.round(cfg.master * 100) + '"></div>' +
      '<div class="ar"><span><b>Volume de la musique</b></span><input type="range" id="atmMv" min="0" max="100" value="' + Math.round((ap.mvol == null ? 0.4 : ap.mvol) * 100) + '"></div>' +
      '<div class="ar"><span><b>Volume des effets</b></span><input type="range" id="atmSfx" min="0" max="100" value="' + Math.round(cfg.sfx * 100) + '"></div></div>' +
      '<div class="sect">Choisis ton univers</div><div id="atmList"></div>' +
      '<div class="sect">Tester les effets</div><div class="tb"><button type="button" data-t="prise">⚔ Une prise</button><button type="button" data-t="echec">⚠ Un échec</button><button type="button" data-t="mat">☠ Un mat</button></div>' +
      '<p><small id="atmInfo"></small></p>';
    document.body.appendChild(el);
    function list() {
      var c2 = A.config().universe;
      el.querySelector('#atmList').innerHTML = A.universes.map(function (u) {
        return '<div class="uc' + (u.id === c2 ? ' on' : '') + '" data-u="' + u.id + '"><div class="ut"><b>' + esc(u.n) + (u.id === c2 ? ' ✓' : '') + '</b><small>' + esc(u.d) + '</small></div><button type="button" class="pl" data-p="' + u.id + '">' + (pvKey === u.id ? '■ Stop' : '▶ Écouter') + '</button></div>';
      }).join('');
    }
    function info() {
      var s = A.state(), n = A.universes.filter(function (u) { return u.id === A.config().universe; })[0];
      el.querySelector('#atmInfo').textContent = 'Univers : ' + (n ? n.n : '') + ' · Musique : ' + (s.track || 'en attente') + ' · Son : ' + (s.ctx === 'running' ? 'actif' : s.ctx === 'aucun' ? 'démarre au premier toucher' : 'en pause');
    }
    list(); info(); tmr = setInterval(function () { if (!el) return; info(); if (pvKey && A.state().scene !== 'pv') { pvKey = null; list(); } }, 700);
    el.querySelector('#atmBack').onclick = close;
    el.querySelector('#atmMus').onchange = function () { A.setApp('music', this.checked); info(); };
    el.querySelector('#atmImm').onchange = function () { A.setConfig({ immersive: this.checked }); };
    el.querySelector('#atmMas').oninput = function () { A.setConfig({ master: this.value / 100 }); };
    el.querySelector('#atmMv').oninput = function () { A.setApp('mvol', this.value / 100); };
    el.querySelector('#atmSfx').oninput = function () { A.setConfig({ sfx: this.value / 100 }); };
    el.querySelector('#atmList').onclick = function (e) {
      var pb = e.target.closest('[data-p]'), ub = e.target.closest('[data-u]');
      if (pb) { var k = pb.getAttribute('data-p'); if (pvKey === k) { A.preview(k, 1); pvKey = null; } else { pvKey = k; A.preview(k, 9000); } list(); info(); return; }
      if (ub) { A.setConfig({ universe: ub.getAttribute('data-u') }); list(); info(); }
    };
    Array.prototype.forEach.call(el.querySelectorAll('[data-t]'), function (b) { b.onclick = function () { A.testEvent(b.getAttribute('data-t')); }; });
  }
  C.AtmosUI = { open: open, close: close, isOpen: function () { return !!el; } };
})();
