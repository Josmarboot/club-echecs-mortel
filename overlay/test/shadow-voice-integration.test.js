'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var queued = [], calls = [], stored = {};
var C = {
  Audio: { speak: function (text, job) { calls.push({ text: text, job: job }); return 71; } },
  VoiceMgr: {
    registerVoice: function () {},
    registerLines: function (map) { Object.keys(map || {}).forEach(function (id) { queued.push(id); }); },
    lang: function () { return 'fr'; },
    stop: function () {},
    speak: function () { throw new Error('la façade audio devrait être utilisée'); }
  }
};
var assets = { 'fr/welcome_8': 'data:audio/mpeg;base64,SUQz' };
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
assert(queued.indexOf('welcome_8') >= 0, 'l’URL réelle doit être raccordée à la ligne welcome_8');
C.Narrator.configure({ chars: { narrator: false, shadow: true, observer: false }, gap: 0, timeScale: 0 });
C.Narrator.seed(function () { return 0; });
var result = C.Narrator.startGame({ mode: 'bot', you: 'w' });
assert.strictEqual(result.line, 'welcome_8', 'l’événement de début sélectionne la bienvenue THE SHADOW enregistrée');
setTimeout(function () {
  try {
    assert.strictEqual(calls.length, 1, 'une réplique doit être envoyée au système audio');
    assert.strictEqual(calls[0].job.line, 'welcome_8');
    assert.strictEqual(calls[0].job.voice, 'shadow');
    assert.strictEqual(calls[0].job.source, 'narration');
    assert.strictEqual(calls[0].job.voice && C.Cast.get(calls[0].job.voice).name, 'THE SHADOW');
    C.Narrator.stop();
    console.log('SHADOW VOICE EVENT INTEGRATION OK');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
}, 20);
