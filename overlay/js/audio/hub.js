/* Façade centrale de l'audio. Les moteurs spécialisés restent responsables de leur rendu,
   mais l'application ne devrait piloter que ce contrat commun : volumes, canaux, cycle de vie. */
(function () {
  var C = window.Club = window.Club || {};
  var levels = { master: 1, voices: 1, music: 1, effects: 1 };
  var enabled = { voices: true, music: true, effects: true };
  var listeners = {}, errors = [], unlocked = false, resumeOnShow = false;
  var CHANNELS = { voice: 'voices', voices: 'voices', music: 'music', effect: 'effects', effects: 'effects', sfx: 'effects' };
  function clamp(v) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; }
  function channel(k) { return CHANNELS[k] || (k === 'master' ? 'master' : null); }
  function emit(type, detail) { (listeners[type] || []).slice().forEach(function (fn) { try { fn(detail); } catch (e) {} }); }
  function on(type, fn) {
    if (typeof fn !== 'function') return function () {};
    (listeners[type] = listeners[type] || []).push(fn);
    return function () { listeners[type] = (listeners[type] || []).filter(function (x) { return x !== fn; }); };
  }
  function call(label, obj, method) {
    var args = Array.prototype.slice.call(arguments, 3);
    if (!obj || typeof obj[method] !== 'function') return undefined;
    try { return obj[method].apply(obj, args); }
    catch (e) {
      var rec = { module: label, method: method, message: String(e && e.message || e), at: Date.now() };
      errors.push(rec); if (errors.length > 20) errors.shift(); emit('error', rec); return undefined;
    }
  }
  function masterGain(k) { return clamp(levels.master * (k === 'master' ? 1 : levels[k])); }
  function applyLevels() {
    call('VoiceMgr', C.VoiceMgr, 'setVolume', masterGain('voices'));
    call('Music', C.Music, 'setVolume', masterGain('music'));
    call('Sfx', C.Sfx, 'setVolume', masterGain('effects'));
    emit('volumes', Object.assign({}, levels));
  }
  function setVolume(k, v) {
    k = channel(k); if (!k) return false;
    levels[k] = clamp(v); applyLevels();
    emit('volumechange', { channel: k, value: levels[k] });
    return true;
  }
  function setEnabled(k, value) {
    k = channel(k); if (!k || k === 'master') return false;
    enabled[k] = !!value;
    if (k === 'voices') call('VoiceMgr', C.VoiceMgr, 'setEnabled', enabled[k]);
    if (k === 'music') call('Music', C.Music, 'setEnabled', enabled[k]);
    if (k === 'effects') call('Sfx', C.Sfx, 'setEnabled', enabled[k]);
    emit('enabled', { channel: k, value: enabled[k] });
    return true;
  }
  function configure(o) {
    o = o || {};
    var v = o.volumes || {}, e = o.enabled || {};
    Object.keys(v).forEach(function (k) { var c = channel(k); if (c) levels[c] = clamp(v[k]); });
    applyLevels();
    if (o.language != null) call('VoiceMgr', C.VoiceMgr, 'setLang', o.language);
    Object.keys(e).forEach(function (k) { setEnabled(k, e[k]); });
    return state();
  }
  function configureCoach(o) {
    o = o || {};
    if (o.enabled != null) call('Voice', C.Voice, 'setEnabled', !!o.enabled);
    if (o.persona != null) call('Voice', C.Voice, 'setPersona', o.persona);
    return true;
  }
  function narrate(method) {
    var allowed = { startGame: 1, onMove: 1, onEnd: 1, event: 1, stop: 1, resigned: 1, configure: 1 };
    if (!allowed[method]) return undefined;
    return call.apply(null, ['Narrator', C.Narrator, method].concat(Array.prototype.slice.call(arguments, 1)));
  }
  function unlock() {
    unlocked = true;
    call('Sfx', C.Sfx, 'unlock'); call('VoiceMgr', C.VoiceMgr, 'unlock'); call('Music', C.Music, 'unlock');
    if (resumeOnShow) resume();
    emit('unlock', state()); return true;
  }
  function effect(name) { return call('Sfx', C.Sfx, 'play', name) || false; }
  function playMusic(name) { if (!enabled.music || !C.Music) return false; call('Music', C.Music, 'play', name); return true; }
  function ambience(on) { if (!enabled.effects || !C.Sfx) on = false; if (!C.Sfx) return false; call('Sfx', C.Sfx, 'ambience', !!on); return true; }
  function duck(seconds, level) { return call('Music', C.Music, 'duck', seconds, level); }
  function unduck() { return call('Music', C.Music, 'unduck'); }
  function coach(text) { return call('Voice', C.Voice, 'say', text); }
  function previewVoice(id, lang) { return call('Narrator', C.Narrator, 'preview', id, lang); }
  function speak(text, options) {
    options = Object.assign({ text: text, source: 'audio-hub' }, options || {});
    return call('VoiceMgr', C.VoiceMgr, 'speak', options);
  }
  function pause(which) {
    which = channel(which) || 'all';
    if (which === 'all' || which === 'music') call('Music', C.Music, 'pause');
    if (which === 'all' || which === 'voices') call('VoiceMgr', C.VoiceMgr, 'pause');
    if (which === 'all' || which === 'effects') call('Sfx', C.Sfx, 'pause');
    emit('pause', which); return state();
  }
  function resume(which) {
    which = channel(which) || 'all';
    if (which === 'all' || which === 'music') call('Music', C.Music, 'resume');
    if (which === 'all' || which === 'voices') call('VoiceMgr', C.VoiceMgr, 'resume');
    if (which === 'all' || which === 'effects') call('Sfx', C.Sfx, 'resume');
    emit('resume', which); return state();
  }
  function stop(which) {
    which = channel(which) || 'all';
    if (which === 'all' || which === 'music') call('Music', C.Music, 'stop');
    if (which === 'all' || which === 'voices') {
      call('Narrator', C.Narrator, 'stop');
      call('Voice', C.Voice, 'stop');
      call('VoiceMgr', C.VoiceMgr, 'stop');
    }
    if (which === 'all' || which === 'effects') { call('Sfx', C.Sfx, 'ambience', false); call('Sfx', C.Sfx, 'stopAll'); }
    emit('stop', which); return state();
  }
  function state() {
    return { volumes: Object.assign({}, levels), enabled: Object.assign({}, enabled), unlocked: unlocked,
      music: call('Music', C.Music, 'state') || null, effects: call('Sfx', C.Sfx, 'state') || null,
      voices: call('VoiceMgr', C.VoiceMgr, 'state') || null, errors: errors.slice() };
  }
  var api = { configure: configure, setVolume: setVolume, volume: function (k) { var c = channel(k); return c ? levels[c] : null; },
    setEnabled: setEnabled, isEnabled: function (k) { var c = channel(k); return c === 'master' ? levels.master > 0 : !!enabled[c]; },
    unlock: unlock, playMusic: playMusic, stopMusic: function () { return call('Music', C.Music, 'stop'); },
    effect: effect, ambience: ambience, duck: duck, unduck: unduck, speak: speak, coach: coach, previewVoice: previewVoice,
    configureCoach: configureCoach, narrate: narrate, pause: pause, resume: resume, stop: stop, on: on,
    state: state, errors: function () { return errors.slice(); } };
  C.Audio = api;

  /* Les navigateurs mobiles suspendent souvent le contexte en arrière-plan. Ne rien démarrer
     avant le premier geste ; après un retour, ne reprendre que si le son avait déjà été déverrouillé. */
  function hidden() {
    var st = state();
    resumeOnShow = !!(st.music && st.music.track || st.voices && st.voices.playing || st.effects && st.effects.ambience);
    if (resumeOnShow) pause('all');
  }
  function visible() { if (resumeOnShow && unlocked) { resumeOnShow = false; resume('all'); } }
  try {
    if (document && document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.hidden) hidden(); else visible(); });
    if (window && window.addEventListener) {
      window.addEventListener('pagehide', function () { stop('all'); resumeOnShow = false; });
      window.addEventListener('pageshow', function (e) {
        if (e && e.persisted) { if (resumeOnShow && unlocked) visible(); else resume('all'); }
      });
    }
  } catch (e) { /* Environnements sans cycle de vie DOM : les commandes explicites restent utilisables. */ }
})();
