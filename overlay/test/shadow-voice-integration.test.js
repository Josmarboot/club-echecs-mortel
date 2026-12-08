'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var queued = [], calls = [], stored = {};
var C = {
  VoiceMgr: {
    registerVoice: function () {},
    registerLines: function (map) { Object.keys(map || {}).forEach(function (id) { queued.push(id); }); },
    lang: function () { return 'fr'; },
    stop: function () {},
    speak: function (job) { calls.push({ text: job.text, job: job }); return 71; }
  }
};
var assets = { 'fr/welcome_4': 'data:audio/mpeg;base64,SUQz' };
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
assert(queued.indexOf('welcome_4') >= 0, 'la réplique existante de THE SHADOW doit être enregistrée');
C.Narrator.configure({ chars: { narrator: false, shadow: true, observer: false }, gap: 0, timeScale: 0 });
C.Narrator.seed(function () { return 0; });
var result = C.Narrator.startGame({ mode: 'bot', you: 'w' });
assert.strictEqual(result.line, 'welcome_4', 'l’événement de début sélectionne la bienvenue THE SHADOW existante');
setTimeout(function () {
  try {
    assert.strictEqual(calls.length, 1, 'une réplique doit être envoyée au système audio');
    assert.strictEqual(calls[0].job.line, 'welcome_4');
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
