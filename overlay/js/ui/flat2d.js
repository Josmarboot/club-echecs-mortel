/* Pièces 2D simples et plates (silhouettes, comme dans les applis d'échecs classiques) : remplace seulement les pièces de la vue 2D, jamais l'échiquier ni la 3D. */
(function () {
  var C = window.Club = window.Club || {}, V = C.View2D, TH = C.Themes;
  if (!V || !TH) return;
  /* chaque pièce = une liste de formes (contour dessiné d'abord, puis remplissage) + des traits de détail */
  var BASE = '<rect x="24" y="80" width="52" height="9" rx="4.5"/>';
  var SHAPES = {
    P: ['<circle cx="50" cy="29" r="11.5"/>', '<rect x="36" y="41" width="28" height="6" rx="3"/>', '<path d="M41,47 C41,58 35,68 31,80 L69,80 C65,68 59,58 59,47 Z"/>', BASE],
    R: ['<path d="M29,13 H41 V21 H45 V13 H55 V21 H59 V13 H71 V33 H29 Z"/>', '<path d="M34,33 H66 L63,70 H37 Z"/>', '<rect x="28" y="68" width="44" height="12" rx="2"/>', BASE],
    B: ['<circle cx="50" cy="12" r="4.8"/>', '<path d="M50,16 C62,24 67,34 63,43 C61,48 58,49 58,49 H42 C42,49 39,48 37,43 C33,34 38,24 50,16 Z"/>', '<rect x="35" y="48" width="30" height="6" rx="3"/>', '<path d="M42,54 C42,63 37,71 32,80 H68 C63,71 58,63 58,54 Z"/>', BASE],
    N: ['<path d="M29,82 C29,70 33,62 41,54 C36,56 30,59 26,59 C19,59 17,52 21,46 C25,40 31,35 35,29 L35,15 L44,22 C46,20 48,18 51,16 L53,24 C67,28 77,46 74,82 Z"/>', BASE],
    Q: ['<circle cx="24" cy="26" r="4.6"/><circle cx="37" cy="19" r="4.6"/><circle cx="50" cy="15" r="4.6"/><circle cx="63" cy="19" r="4.6"/><circle cx="76" cy="26" r="4.6"/>', '<path d="M24,28 L30,47 L37,22 L43,43 L50,18 L57,43 L63,22 L70,47 L76,28 L69,62 C68,69 68,75 70,80 H30 C32,75 32,69 31,62 Z"/>', BASE],
    K: ['<rect x="47" y="6" width="6" height="24"/><rect x="40" y="13" width="20" height="6"/>', '<path d="M50,29 C63,29 69,38 67,48 C65,54 61,56 61,56 H39 C39,56 35,54 33,48 C31,38 37,29 50,29 Z"/>', '<rect x="33" y="55" width="34" height="7" rx="3.5"/>', '<path d="M38,62 C38,69 34,75 30,80 H70 C66,75 62,69 62,62 Z"/>', BASE]
  };
  var DETAIL = {
    P: [], R: ['M33,33 H67', 'M31,68 H69'], B: ['M50,24 L56,33'], N: ['M26,59 C30,59 34,57 40,54'], Q: ['M31,62 H69'], K: ['M36,56 H64', 'M31,80 H69']
  };
  var EYE = { N: '<circle cx="41" cy="35" r="2.4"/>' };
  var cache = {};
  function svg(ch) {
    var key = ch, up = ch.toUpperCase(), white = ch === up;
    if (cache[key]) return cache[key];
    var fill = white ? '#f6f0e1' : '#2c2022', line = white ? '#2a1d1f' : '#f1eadc', i, s = '';
    var shapes = SHAPES[up];
    s += '<g fill="' + line + '" stroke="' + line + '" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round">' + shapes.join('') + '</g>';
    s += '<g fill="' + fill + '" stroke="none">' + shapes.join('') + '</g>';
    s += '<g fill="none" stroke="' + line + '" stroke-width="1.6" stroke-linecap="round">';
    for (i = 0; i < DETAIL[up].length; i++) s += '<path d="' + DETAIL[up][i] + '"/>';
    s += '</g>';
    if (EYE[up]) s += '<g fill="' + line + '">' + EYE[up] + '</g>';
    var out = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + s + '</svg>');
    return (cache[key] = out);
  }
  var st = document.createElement('style');
  st.textContent = '.pc.sp.fp{bottom:2%;height:96%}.pc.sp.fp img{filter:drop-shadow(0 1px 1px rgba(0,0,0,.35));object-position:center bottom}.pc.sp.fp.fl img{transform:none}';
  document.head.appendChild(st);
  /* on emprunte temporairement Themes.sprite le temps de dessiner la vue 2D (la 3D et les vignettes de styles gardent les vraies sprites) */
  function wrap(name) {
    var orig = V.prototype[name];
    V.prototype[name] = function (vs) {
      var keep = TH.sprite; TH.sprite = svg;
      try { return orig.apply(this, arguments); } finally { TH.sprite = keep; }
    };
  }
  wrap('render'); wrap('animate');
  /* la classe « fp » repère les pièces plates (CSS) : on la pose juste après le dessin */
  var r0 = V.prototype.render;
  V.prototype.render = function (vs) {
    var out = r0.apply(this, arguments);
    Array.prototype.forEach.call(this.el.querySelectorAll('.pc.sp'), function (e) { e.classList.add('fp'); });
    return out;
  };
  var a0 = V.prototype.animate;
  V.prototype.animate = function (vs) {
    var out = a0.apply(this, arguments);
    Array.prototype.forEach.call(this.el.querySelectorAll('.pc.ghost.sp'), function (e) { e.classList.add('fp'); });
    return out;
  };
  C.Flat2D = { svg: svg };
})();
