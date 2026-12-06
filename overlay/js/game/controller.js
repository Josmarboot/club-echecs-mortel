/* Boucle de jeu : humain, robot, indice. Aucun accès à l'affichage. */
(function () {
  var isNode = typeof module !== 'undefined' && module.exports;
  var E = isNode ? require('../engine/engine.js') : window.E;

  function Controller(game, cfg) {
    this.g = game; this.token = 0; this.thinking = false;
    this.cfg = Object.assign({ mode: 'bot', botSide: 'b', level: 2, delay: 350 }, cfg || {});
    this.ls = {};
  }
  Controller.prototype.on = function (ev, fn) { (this.ls[ev] = this.ls[ev] || []).push(fn); return this; };
  Controller.prototype.emit = function (ev, d) { (this.ls[ev] || []).slice().forEach(function (fn) { fn(d); }); };
  Controller.prototype.isBotTurn = function () {
    return this.cfg.mode === 'bot' && !this.g.over && (this.g.s.w ? 'w' : 'b') === this.cfg.botSide;
  };
  Controller.prototype.humanCanMove = function () {
    return !this.g.over && !this.thinking && !this.isBotTurn();
  };
  Controller.prototype.setThinking = function (v) { this.thinking = v; this.emit('thinking', v); };
  Controller.prototype.maybeBot = function () {
    var self = this;
    if (!this.isBotTurn()) return;
    var t = ++this.token;
    this.setThinking(true);
    var ST = isNode ? require('../engine/strong.js') : (window.Club && window.Club.Strong);
    if (this.cfg.level >= 5 && ST) {            /* niveaux 5 (Expert) et 6 (Senior) : moteur fort, dans un Worker si possible */
      var ms = this.cfg.level >= 6 ? (this.cfg.strongMs6 || 2500) : (this.cfg.strongMs5 || 800), t0 = Date.now();
      setTimeout(function () {
        if (t !== self.token) return;
        ST.think(self.g.s, self.g.hist.map(function (h) { return h.s; }), { ms: ms }, function (r, where) {
          if (t !== self.token) return;
          var m = r && r.move;
          if (!m) m = E.pickMove(self.g.s, 4);
          self.lastThink = { where: where, depth: r && r.depth, score: r && r.score, nodes: r && r.nodes, ms: Date.now() - t0 };
          self.setThinking(false);
          if (m) { var real = self.g.find(m.f, m.t, m.pr); self.g.play(real || m); self.maybeBot(); }
        });
      }, this.cfg.delay);
      return;
    }
    setTimeout(function () {
      if (t !== self.token) return;
      var m = E.pickMove(self.g.s, self.cfg.level);
      self.setThinking(false);
      if (m) { var real = self.g.find(m.f, m.t, m.pr); self.g.play(real || m); self.maybeBot(); }
    }, this.cfg.delay);
  };
  Controller.prototype.humanMove = function (m) {
    if (!this.humanCanMove()) return null;
    var info = this.g.play(m);
    this.maybeBot();
    return info;
  };
  Controller.prototype.hint = function (cb) {
    var self = this;
    if (!this.humanCanMove()) return;
    var t = ++this.token;
    this.setThinking(true);
    setTimeout(function () {
      if (t !== self.token) return;
      var m = E.bestMove(self.g.s, 3, 0, true);
      self.setThinking(false);
      cb(m ? self.g.find(m.f, m.t, m.pr) || m : null);
    }, 30);
  };
  Controller.prototype.undo = function () {
    if (this.thinking) return 0;
    this.token++;
    var n = 0, g = this.g;
    if (!g.hist.length) return 0;
    if (this.cfg.mode === 'bot') {
      do { n += g.undo(1); } while (g.hist.length && this.isBotTurn());
    } else n = g.undo(1);
    return n;
  };
  Controller.prototype.cancel = function () { this.token++; this.thinking = false; try { var ST = isNode ? require('../engine/strong.js') : (window.Club && window.Club.Strong); if (ST && this.cfg.level >= 5) ST.cancel(); } catch (e) {} };
  var api = { Controller: Controller };
  if (isNode) module.exports = api; else window.Club = Object.assign(window.Club || {}, api);
})();
