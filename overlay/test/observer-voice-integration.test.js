'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var registered = {}, calls = [], stored = {};
var C = {
  Audio: { speak: function (text, job) { calls.push({ text: text, job: job }); return calls.length; } },
  VoiceMgr: {
    registerVoice: function () {},
    registerLines: function (map) { Object.keys(map || {}).forEach(function (id) { registered[id] = map[id]; }); },
    lang: function () { return 'fr'; },
    stop: function () {},
    speak: function () { throw new Error('la façade audio devrait être utilisée'); }
  }
};
var assets = { 'fr/ignored_warning_4': 'data:audio/mpeg;base64,SUQz' };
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
assert(registered.ignored_warning_4 && registered.ignored_warning_4.fr.url === assets['fr/ignored_warning_4'], 'le MP3 doit être associé à la ligne Observer');
C.Narrator.configure({ chars: { narrator: false, shadow: false, observer: true }, gap: 0, timeScale: 0 });
C.Narrator.seed(function () { return 0; });
C.Narrator.startGame({ mode: 'bot', you: 'w' });
var result = C.Narrator.event('ignored_warning', { sure: true });
assert.strictEqual(result.line, 'ignored_warning_4', 'l’événement d’avertissement ignoré doit sélectionner la ligne enregistrée');
setTimeout(function () {
  try {
    var spoken = calls.filter(function (entry) { return entry.job.line === 'ignored_warning_4'; });
    assert.strictEqual(spoken.length, 1, 'le MP3 Observer doit être envoyé une fois au système audio');
    assert.strictEqual(spoken[0].job.voice, 'observer');
    assert.strictEqual(spoken[0].job.source, 'narration');
    assert.strictEqual(C.Cast.get(spoken[0].job.voice).name, 'THE OBSERVER');
    C.Narrator.stop();
    console.log('OBSERVER IGNORED-WARNING VOICE INTEGRATION OK');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
}, 20);
