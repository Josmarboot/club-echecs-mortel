'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var win = { Club: {} };
var sandbox = { window: win, Date: Date, Math: Math, Object: Object, Array: Array, Promise: Promise, setTimeout: setTimeout, clearTimeout: clearTimeout, setInterval: setInterval, clearInterval: clearInterval };
vm.runInNewContext(fs.readFileSync('js/audio/voicemgr.js', 'utf8'), sandbox);
function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
(async function () {
  var M = win.Club.VoiceMgr;
  M.registerBackend({ name: 'never-finishes', can: function () { return true; }, play: function () { return { stop: function () {} }; } });
  M.setOrder(['never-finishes']); M.unlock();
  M.speak({ text: 'test', timeout: 70 });
  await wait(15);
  assert.strictEqual(M.state().playing.backend, 'never-finishes');
  M.pause();
  await wait(110);
  assert(M.state().playing, 'la garde ne doit pas expirer pendant la pause');
  assert.strictEqual(M.state().counts.watchdog, 0);
  M.resume();
  await wait(100);
  assert.strictEqual(M.state().playing, null, 'le délai reprend après reprise');
  assert.strictEqual(M.state().counts.watchdog, 1);
  console.log('AUDIO WATCHDOG PAUSE OK');
})().catch(function (e) { console.error(e); process.exitCode = 1; });
