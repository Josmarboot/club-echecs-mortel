/* Effets d'interface : retour au toucher (onde + vibration), braises en arrière-plan. */
(function () {
  var C = window.Club = window.Club || {};
  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function vib(ms) { try { if (C.Impact) C.Impact.buzz(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  function ripple(e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('.btn,.tile,.cta,.tap');
    if (!b || b.disabled) return;
    vib(8);
    if (reduce) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 1.7, s = document.createElement('span');
    s.className = 'rip';
    s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    b.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 650);
  }

  function embers() {
    if (reduce || document.getElementById('embers')) return;
    var box = document.createElement('div'); box.id = 'embers'; box.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 16; i++) {
      var s = document.createElement('i'), sz = 2 + Math.random() * 4;
      s.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;animation-duration:' + (9 + Math.random() * 10).toFixed(1) + 's;animation-delay:-' + (Math.random() * 14).toFixed(1) + 's;--dx:' + Math.round(-40 + Math.random() * 80) + 'px';
      box.appendChild(s);
    }
    document.body.insertBefore(box, document.body.firstChild);
  }

  function init() {
    document.addEventListener('pointerdown', ripple, { passive: true });
    embers();
  }
  C.Fx = { vib: vib, init: init, reduced: reduce };
})();
