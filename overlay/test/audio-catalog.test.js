'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var C = { VoiceMgr: { registerVoice: function () {}, registerLines: function () {} } };
var assets = {};
['welcome_1', 'lose_queen_4'].forEach(function (id) {
  assets['fr/' + id] = 'data:audio/wav;base64,' + fs.readFileSync('assets/voix/fr/' + id + '.wav').toString('base64');
});
assets['fr/ignored_warning_1'] = 'data:audio/mpeg;base64,SUQz';
var win = { Club: C, VOICE_ASSETS: assets };
var ctx = { window: win, VOICE_ASSETS: assets, Object: Object, Array: Array, Math: Math, RegExp: RegExp };
['js/audio/cast.js', 'js/audio/cast-lines.js', 'js/audio/catalog.js'].forEach(function (p) {
  vm.runInNewContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p });
});
var catalog = C.AudioCatalog;
assert.deepStrictEqual(Array.from(catalog.list(), function (x) { return x.id; }), ['narrator', 'shadow', 'observer']);
assert.strictEqual(catalog.get('narrator').name, 'THE NARRATOR');
assert(catalog.get('narrator').description.length > 0);
assert.strictEqual(catalog.get('narrator').folder, 'assets/audio/voices/the-narrator/');
assert.strictEqual(catalog.get('narrator').legacyRecordingsFolder, 'assets/voix/fr/');
assert(catalog.get('narrator').dialogues.some(function (x) { return x.id === 'welcome_1' && x.recorded; }));
assert(catalog.get('shadow').dialogues.some(function (x) { return x.id === 'welcome_4' && x.event === 'welcome' && !x.recorded; }));
assert(!catalog.get('shadow').dialogues.some(function (x) { return x.id === 'welcome_8'; }), 'un asset sans réplique ne doit pas être présenté comme dialogue');
assert(catalog.get('observer').dialogues.some(function (x) { return x.id === 'ignored_warning_1' && x.event === 'ignored_warning' && x.recorded; }));
assert(catalog.get('observer').dialogues.some(function (x) { return x.id === 'threat_queen_3'; }));
assert(catalog.get('shadow').events.length > 0 && catalog.get('observer').events.length > 0);
assert.strictEqual(catalog.get('unknown'), null);
console.log('AUDIO CATALOG REAL DATA OK');
