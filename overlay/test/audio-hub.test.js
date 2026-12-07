'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var events = { doc: {}, win: {} }, calls = [], gains = {};
function record(name) { return function () { calls.push([name].concat(Array.prototype.slice.call(arguments))); }; }
var C = {
  VoiceMgr: { setVolume: function (v) { gains.voices = v; }, setEnabled: record('voiceEnabled'), setLang: record('voiceLang'), unlock: record('voiceUnlock'), pause: record('voicePause'), resume: record('voiceResume'), stop: record('voiceStop'), speak: function () { calls.push(['speak']); return 11; }, state: function () { return { playing: null }; } },
  Voice: { unlock: record('coachUnlock'), stop: record('coachStop'), setEnabled: record('coachEnabled'), setPersona: record('coachPersona'), say: function (t) { calls.push(['coach', t]); return true; } },
  Narrator: { preview: function (id) { calls.push(['preview', id]); return true; }, startGame: record('narratorStart'), onMove: record('narratorMove'), onEnd: record('narratorEnd'), event: record('narratorEvent'), configure: record('narratorConfigure'), stop: record('narratorStop') },
  Music: { setVolume: function (v) { gains.music = v; }, setEnabled: record('musicEnabled'), unlock: record('musicUnlock'), pause: record('musicPause'), resume: record('musicResume'), stop: record('musicStop'), play: function (n) { calls.push(['musicPlay', n]); }, duck: record('duck'), state: function () { return { track: 'duel' }; } },
  Sfx: { setVolume: function (v) { gains.effects = v; }, setEnabled: record('effectsEnabled'), unlock: record('effectsUnlock'), pause: record('effectsPause'), resume: record('effectsResume'), stopAll: record('effectsStop'), play: function (n) { calls.push(['effect', n]); return true; }, ambience: record('ambience'), state: function () { return { ambience: false }; } }
};
var win = { Club: C, addEventListener: function (n, f) { events.win[n] = f; } };
var doc = { hidden: false, addEventListener: function (n, f) { events.doc[n] = f; } };
vm.runInNewContext(fs.readFileSync('js/audio/hub.js', 'utf8'), { window: win, document: doc, Date: Date, isFinite: isFinite, Object: Object, Array: Array, Math: Math, String: String, Number: Number });
var A = C.Audio;
A.configure({ volumes: { master: 0.5, voices: 0.4, music: 0.8, effects: 0.6 }, language: 'fr' });
A.configureCoach({ enabled: true, persona: 'maitre' });
assert.strictEqual(gains.voices, 0.2, 'master × voices');
assert.strictEqual(gains.music, 0.4, 'master × music');
assert.strictEqual(gains.effects, 0.3, 'master × effects');
assert.strictEqual(A.setVolume('effects', 2), true);
assert.strictEqual(A.volume('effects'), 1, 'volume limitée à 0–1');
assert.strictEqual(A.setVolume('unknown', 0.5), false);
assert.strictEqual(A.effect('capture'), true);
assert.strictEqual(A.playMusic('duel'), true);
assert.strictEqual(A.speak('bonjour'), 11);
assert.strictEqual(A.coach('conseil'), true);
assert.strictEqual(A.narrate('event', 'win'), undefined);
assert(calls.some(function (c) { return c[0] === 'narratorEvent' && c[1] === 'win'; }), 'l’événement narratif passe par le hub');
assert(calls.some(function (c) { return c[0] === 'voiceLang' && c[1] === 'fr'; }), 'la langue est configurée par le hub');
assert(calls.some(function (c) { return c[0] === 'coachPersona' && c[1] === 'maitre'; }), 'la configuration du coach passe par le hub');
A.pause(); A.resume(); A.stop();
['musicPause', 'voicePause', 'effectsPause', 'musicResume', 'voiceResume', 'effectsResume', 'musicStop', 'voiceStop', 'effectsStop'].forEach(function (n) {
  assert(calls.some(function (c) { return c[0] === n; }), 'commande manquante : ' + n);
});
['narratorStop', 'coachStop'].forEach(function (n) { assert(calls.some(function (c) { return c[0] === n; }), 'arrêt incomplet : ' + n); });
A.unlock(); doc.hidden = true; events.doc.visibilitychange();
doc.hidden = false; events.doc.visibilitychange();
assert(calls.some(function (c) { return c[0] === 'musicPause'; }), 'pause à l’arrière-plan');
assert(calls.some(function (c) { return c[0] === 'musicResume'; }), 'reprise quand le contexte était déverrouillé');
var beforeRestore = calls.length;
doc.hidden = true; events.doc.visibilitychange(); events.win.pagehide();
events.win.pageshow({ persisted: true });
var restored = calls.slice(beforeRestore).map(function (c) { return c[0]; });
['musicResume', 'voiceResume', 'effectsResume'].forEach(function (n) { assert(restored.indexOf(n) >= 0, 'reprise BFCache manquante : ' + n); });
var previous = gains.effects;
C.Music.setVolume = function () { throw new Error('sortie audio indisponible'); };
A.setVolume('master', 0.25);
assert.strictEqual(gains.effects, 0.25, 'un canal défaillant ne bloque pas les autres');
assert.notStrictEqual(gains.effects, previous, 'le canal sain applique le nouveau volume master');
assert(A.errors().some(function (e) { return e.module === 'Music'; }), 'erreur remontée au diagnostic');
console.log('AUDIO HUB OK');
