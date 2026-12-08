'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var calls = [], registered = {}, stored = {};
var assets = { 'fr/welcome_1': 'data:audio/wav;base64,UklGRg==' };
var C = {
  VoiceMgr: {
    registerVoice: function () {},
    registerLines: function (map) { Object.keys(map || {}).forEach(function (id) { registered[id] = map[id]; }); },
    lang: function () { return 'fr'; },
    stop: function () {},
    speak: function (job) { calls.push(job); return calls.length; }
  }
};
var localStorage = {
  getItem: function (key) { return stored[key] || null; },
  setItem: function (key, value) { stored[key] = value; }
};
var win = { Club: C, VOICE_ASSETS: assets, localStorage: localStorage };
var context = {
  window: win, VOICE_ASSETS: assets, localStorage: localStorage,
  Object: Object, Array: Array, Math: Math, JSON: JSON, Date: Date, String: String,
  RegExp: RegExp, setTimeout: setTimeout, clearTimeout: clearTimeout
};
['js/audio/cast.js', 'js/audio/cast-lines.js', 'js/audio/narrator.js'].forEach(function (file) {
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
});
assert.strictEqual(registered.welcome_1.fr.url, assets['fr/welcome_1'], 'le WAV français doit être relié à l’identifiant de réplique');
C.Narrator.configure({ chars: { narrator: true, shadow: false, observer: false }, gap: 0, timeScale: 0 });
C.Narrator.seed(function () { return 0; });
var opening = C.Narrator.startGame({ mode: 'bot', you: 'w' });
assert.strictEqual(opening.line, 'welcome_1', 'l’accueil doit choisir uniquement la réplique enregistrée du Narrateur');
var missingClip = C.Narrator.event('check_bot', { sure: true, ignoreGap: true });
assert.strictEqual(missingClip.spoken, false, 'sans WAV correspondant, le Narrateur ne doit pas basculer vers la synthèse système');
setTimeout(function () {
  try {
    assert.strictEqual(calls.length, 1, 'une seule lecture est programmée pour l’accueil');
    assert.strictEqual(calls[0].line, 'welcome_1');
    assert.strictEqual(calls[0].backends.join(','), 'file', 'aucun backend TTS ne doit servir de secours pour le Narrateur français');
    assert.strictEqual(C.Narrator.preview('narrator', 'fr'), 2, 'l’aperçu utilise l’enregistrement disponible');
    assert.strictEqual(calls[1].backends.join(','), 'file');
    delete assets['fr/welcome_1'];
    assert.strictEqual(C.Narrator.preview('narrator', 'fr'), null, 'l’aperçu ne doit pas synthétiser une réplique non enregistrée');
    C.Narrator.stop();
    console.log('NARRATOR RECORDED-ONLY ROUTING OK');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
}, 20);
