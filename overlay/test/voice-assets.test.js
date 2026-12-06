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
assert(html.indexOf("window.VOICE_ASSETS['fr/' + id]") >= 0, 'les répliques doivent résoudre les voix embarquées');
console.log('VOICE ASSETS OK', expected.length, 'clips,', Math.round(match[1].length / 1024), 'Ko encodés');
