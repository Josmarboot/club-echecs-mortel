/* Voix du coach : adaptateur au-dessus du gestionnaire de voix (voicemgr.js). Garde l'ancienne interface (say, stop, unlock, setPersona…). */
(function () {
  var M = window.Club.VoiceMgr, enabled = true, persona = 'maitre', spoken = [];
  var PERS = { neutre: { pitch: 1, rate: 1 }, maitre: { pitch: 0.7, rate: 0.88 }, lutin: { pitch: 1.6, rate: 1.12 }, spectre: { pitch: 0.2, rate: 0.7 }, sergent: { pitch: 0.9, rate: 1.3 }, sorciere: { pitch: 1.35, rate: 0.85 } };
  Object.keys(PERS).forEach(function (k) { M.registerVoice('coach-' + k, { name: 'Coach ' + k, pitch: PERS[k].pitch, rate: PERS[k].rate }); });
  function say(text) {
    spoken.push(text);
    if (!enabled || !text) return false;
    return M.speak({ text: text, voice: 'coach-' + (PERS[persona] ? persona : 'neutre'), source: 'coach', priority: 1, supersede: true, maxAge: 4000, backends: ['native', 'web'] }) != null;
  }
  var api = {
    say: say, stop: function () { M.stop({ source: 'coach' }); }, unlock: function () { M.unlock(); }, spoken: spoken, PERSONAS: PERS,
    setEnabled: function (b) { enabled = !!b; if (!b) M.stop({ source: 'coach' }); }, isEnabled: function () { return enabled; },
    setPersona: function (p) { if (PERS[p]) persona = p; }, persona: function () { return persona; },
    supported: function () { return M.supported(); },
    available: function () { return M.supported() && M.sysVoices() > 0; },
    refresh: function () { M.refresh(); }, voiceCount: function () { return M.sysVoices(); }
  };
  window.Club = Object.assign(window.Club || {}, { Voice: api });
})();
