var assert = require('assert');
var fs = require('fs');
var html = fs.readFileSync('dist/index.html', 'utf8');
var match = html.match(/window\.VOICE_ASSETS=(\{.*?\});\n\/\* js\/engine\/engine\.js \*\//);
assert(match, 'la table des voix doit être incluse avant les modules du jeu');
var assets = JSON.parse(match[1]);
var expected = ['fr/welcome_1', 'fr/capture_queen_1', 'fr/check_you_3', 'fr/lose_queen_4', 'fr/win_1', 'fr/lose_1', 'fr/resign_3'];
expected.forEach(function (id) {
  assert(/^data:audio\/wav;base64,[A-Za-z0-9+/=]+$/.test(assets[id] || ''), 'voix absente ou invalide : ' + id);
});
assert(/^data:audio\/mpeg;base64,[A-Za-z0-9+/=]+$/.test(assets['fr/welcome_8'] || ''), 'MP3 de THE SHADOW absent ou invalide');
assert.strictEqual(Buffer.from(assets['fr/welcome_8'].split(',')[1], 'base64').toString('ascii', 0, 3), 'ID3', 'l’enregistrement source est embarqué sans substitution');
assert(/^data:audio\/mpeg;base64,[A-Za-z0-9+/=]+$/.test(assets['fr/ignored_warning_4'] || ''), 'MP3 de THE OBSERVER absent ou invalide');
assert.strictEqual(Buffer.from(assets['fr/ignored_warning_4'].split(',')[1], 'base64').toString('ascii', 0, 3), 'ID3', 'l’enregistrement Observer est embarqué sans substitution');
assert(html.indexOf("assets['fr/' + l.id]") >= 0, 'les répliques doivent résoudre les voix embarquées par leur identifiant réel');
console.log('VOICE ASSETS OK', expected.length, 'WAV + MP3 THE SHADOW + THE OBSERVER,', Math.round(match[1].length / 1024), 'Ko encodés');
