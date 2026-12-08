'use strict';
var assert = require('assert');
var fs = require('fs');
var vm = require('vm');
var sourceWav = fs.readFileSync('assets/voix/fr/welcome_1.wav');
assert.strictEqual(sourceWav.toString('ascii', 0, 4), 'RIFF');
assert.strictEqual(sourceWav.toString('ascii', 8, 12), 'WAVE');
var sourceMp3 = fs.readFileSync('assets/audio/voices/the-shadow/fr/welcome_8.mp3');
assert.strictEqual(sourceMp3.toString('ascii', 0, 3), 'ID3');
var observerMp3 = fs.readFileSync('assets/audio/voices/the-observer/fr/ignored_warning_4.mp3');
assert.strictEqual(observerMp3.toString('ascii', 0, 3), 'ID3');
var decoded = null, started = 0, stopped = 0, suspended = 0, resumed = 0, gains = [];
function FakeAudioContext() {
  this.state = 'running'; this.currentTime = 0; this.destination = {};
  this.createGain = function () { var g = { gain: { value: 1, setTargetAtTime: function (v) { this.value = v; } }, connect: function () {}, disconnect: function () {} }; gains.push(g); return g; };
  this.decodeAudioData = function (buf, ok) { decoded = Buffer.from(buf); setTimeout(function () { ok({ duration: 0.2 }); }, 0); };
  this.createBufferSource = function () { return { connect: function () {}, start: function () { started++; }, stop: function () { stopped++; }, onended: null }; };
  this.resume = function () { this.state = 'running'; resumed++; return Promise.resolve(); };
  this.suspend = function () { this.state = 'suspended'; suspended++; return Promise.resolve(); };
}
var wavData = 'data:audio/wav;base64,' + sourceWav.toString('base64');
var mp3Data = 'data:audio/mpeg;base64,' + sourceMp3.toString('base64');
var observerData = 'data:audio/mpeg;base64,' + observerMp3.toString('base64');
var win = { Club: {}, AudioContext: FakeAudioContext, VOICE_ASSETS: { 'fr/welcome_1': wavData, 'fr/welcome_8': mp3Data, 'fr/ignored_warning_4': observerData }, atob: function (s) { return Buffer.from(s, 'base64').toString('binary'); } };
function FakeXMLHttpRequest() {}
FakeXMLHttpRequest.prototype.open = function (method, url) { this.url = url; };
FakeXMLHttpRequest.prototype.send = function () {
  var self = this, match = /^data:[^,]*;base64,(.*)$/.exec(this.url || ''), bytes = match ? Buffer.from(match[1], 'base64') : null;
  setTimeout(function () {
    self.status = bytes ? 200 : 404;
    if (bytes) self.response = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    if (self.onload) self.onload();
  }, 0);
};
var ctx = { window: win, XMLHttpRequest: FakeXMLHttpRequest, atob: win.atob, Buffer: Buffer, Date: Date, Math: Math, Object: Object, Array: Array, Promise: Promise, setTimeout: setTimeout, clearTimeout: clearTimeout, setInterval: setInterval, clearInterval: clearInterval };
vm.runInNewContext(fs.readFileSync('js/audio/voicemgr.js', 'utf8'), ctx);
(async function () {
  var M = win.Club.VoiceMgr;
  M.registerVoice('narrator', { volume: 0.8 });
  M.registerLines({ welcome_1: { fr: { text: 'Bienvenue.', url: wavData } } });
  M.setOrder(['file']); M.setVolume(0.5); M.unlock();
  assert.strictEqual(M.speak({ line: 'welcome_1', voice: 'narrator', backends: ['file'] }), 1);
  await new Promise(function (r) { setTimeout(r, 30); });
  assert(decoded && decoded.length === sourceWav.length, 'le WAV réel est transmis au décodeur');
  assert.strictEqual(started, 1, 'le BufferSource est démarré');
  assert.strictEqual(M.state().playing.backend, 'file');
  assert.strictEqual(gains[1].gain.value, 0.5, 'volume de bus voix appliqué');
  M.pause(); assert.strictEqual(M.state().paused, true); assert.strictEqual(suspended, 1);
  M.resume(); assert.strictEqual(M.state().paused, false); assert.strictEqual(resumed >= 1, true);
  M.stop(); assert.strictEqual(stopped, 1, 'arrêt du BufferSource courant');
  assert.strictEqual(M.state().playing, null);
  M.registerLines({ welcome_8: { fr: { text: 'Tu croyais contrôler cette partie.', url: mp3Data } } });
  assert.strictEqual(M.speak({ line: 'welcome_8', voice: 'shadow', backends: ['file'] }), 2);
  await new Promise(function (r) { setTimeout(r, 30); });
  assert(decoded && decoded.length === sourceMp3.length, 'le MP3 réel de THE SHADOW est transmis au décodeur');
  assert.strictEqual(started, 2, 'le BufferSource MP3 est démarré');
  assert.strictEqual(M.state().playing.backend, 'file');
  M.stop(); assert.strictEqual(stopped, 2, 'arrêt du BufferSource MP3 courant');
  M.registerVoice('observer', { volume: 0.9 });
  M.registerLines({ ignored_warning_4: { fr: { text: 'Intéressant.', url: observerData } } });
  assert.strictEqual(M.speak({ line: 'ignored_warning_4', voice: 'observer', backends: ['file'] }), 3);
  await new Promise(function (r) { setTimeout(r, 30); });
  assert(decoded && decoded.length === observerMp3.length, 'le MP3 réel de THE OBSERVER est transmis au décodeur');
  assert.strictEqual(started, 3, 'le BufferSource MP3 de l’Observer est démarré');
  assert.strictEqual(M.state().playing.backend, 'file');
  M.stop(); assert.strictEqual(stopped, 3, 'arrêt du BufferSource MP3 de l’Observer');
  console.log('AUDIO WAV + SHADOW + OBSERVER MP3 FILE PATH OK');
})().catch(function (e) { console.error(e); process.exitCode = 1; });
