/* Assemble dist/index.html : CSS, JS, exercices (et three.js si présent) dans un seul fichier. */
var fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
function rd(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }
var order = ['js/engine/engine.js', 'js/engine/strong.js', 'js/game/state.js', 'js/game/controller.js', 'js/learn/solver.js', 'js/coach/analyze.js', 'js/coach/explain.js',
  'js/learn/progress.js', 'js/learn/curriculum.js', 'js/learn/course.js', 'js/learn/trainer.js', 'js/audio/sfx.js', 'js/audio/music.js', 'js/audio/atmos-core.js', 'js/audio/atmos-uni.js', 'js/audio/atmos.js', 'js/audio/voicemgr.js', 'js/audio/cast.js', 'js/audio/cast-lines.js', 'js/audio/narrator.js', 'js/audio/voicefx.js', 'js/audio/voice.js', 'js/ui/view2d.js'];
var with3d = fs.existsSync(path.join(root, 'js/ui/view3d.js')) && process.argv.indexOf('--no3d') < 0;
if (with3d) order.push('js/vendor/three.min.js', 'js/ui/pieces3d.js', 'js/ui/view3d.js', 'js/ui/themes.js');
order.push('js/ui/impact.js', 'js/ui/moveanim.js', 'js/ui/flat2d.js', 'js/ui/fx.js', 'js/ui/atmosui.js', 'js/ui/app.js');
/* Images d'ambiance : cherche assets/accueil.* (ou accueil.* à la racine du dépôt), réduit en JPEG si possible, sinon garde l'original. */
var cp = require('child_process'), os = require('os');
/* Modifications envoyées sous forme de patchs (patch.diff, patch2.diff, ...) : appliqués une seule fois, dans l'ordre, sur les sources de base. */
fs.readdirSync(root).filter(function (f) { return /^patch.*\.diff$/.test(f); }).sort().forEach(function (f) {
  if (fs.existsSync(path.join(root, '.done-' + f))) return;
  cp.execSync('patch -p1 -N -s < ' + f, { cwd: root, stdio: 'inherit' });
  fs.writeFileSync(path.join(root, '.done-' + f), '1');
});
function art(name) {
  /* image déjà réduite et coupée en morceaux texte : assets/<nom>.webp.p1.b64, .p2.b64... (GitHub n'accepte ici que du texte) */
  try {
    var ad = path.join(root, 'assets'), rx = new RegExp('^' + name + '\\.(webp|jpe?g|png)\\.p(\\d+)\\.b64$', 'i');
    var pf = fs.existsSync(ad) ? fs.readdirSync(ad).filter(function (f) { return rx.test(f); }) : [];
    if (pf.length) {
      pf.sort(function (a, b) { return +a.match(rx)[2] - +b.match(rx)[2]; });
      var ex = pf[0].match(rx)[1].toLowerCase(), b64 = pf.map(function (f) { return fs.readFileSync(path.join(ad, f), 'utf8').trim(); }).join('');
      console.log('image', name, (b64.length * 0.75 / 1024).toFixed(0) + ' Ko', '(morceaux : ' + pf.length + ')');
      return 'data:image/' + (ex === 'jpg' ? 'jpeg' : ex) + ';base64,' + b64;
    }
  } catch (e) { console.log('image en morceaux ignorée', e.message); }
  var dirs = [path.join(root, 'assets'), path.join(root, '..')], exts = ['png', 'jpg', 'jpeg', 'webp'], src = null;
  dirs.forEach(function (d) { exts.forEach(function (e) { var f = path.join(d, name + '.' + e); if (!src && fs.existsSync(f)) src = f; }); });
  if (!src && name === 'accueil') { try { var up = path.join(root, '..'); var l = fs.readdirSync(up).filter(function (f) { return /\.(png|jpe?g|webp)$/i.test(f); }).sort(); if (l.length) src = path.join(up, l[0]); } catch (e) {} }
  if (!src) return null;
  var out = path.join(os.tmpdir(), 'em-' + name + '.jpg'), made = false;
  try { fs.unlinkSync(out); } catch (e) {}
  var tries = [['ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=900:-2', '-q:v', '4', out]], ['convert', [src, '-resize', '900x', '-quality', '80', out]]];
  tries.forEach(function (t) { if (made) return; try { cp.execFileSync(t[0], t[1], { stdio: 'ignore' }); made = fs.existsSync(out) && fs.statSync(out).size > 1000; } catch (e) {} });
  var buf = fs.readFileSync(made ? out : src), mime = made ? 'image/jpeg' : (/\.png$/i.test(src) ? 'image/png' : /\.webp$/i.test(src) ? 'image/webp' : 'image/jpeg');
  console.log('image', name, (buf.length / 1024).toFixed(0) + ' Ko', made ? '(réduite)' : '(originale)');
  return 'data:' + mime + ';base64,' + buf.toString('base64');
}
var ART = {}; var a1 = art('accueil'); if (a1) ART.accueil = a1;
/* Embarquer les voix dans l'index autonome, car le workflow Android ne copie pas les dossiers d'assets dans www/. */
var HUMAN = {};
function voiceAssets(dir, prefix, out) {
  if (!fs.existsSync(dir)) return out;
  var parts = {};
  fs.readdirSync(dir).sort().forEach(function (name) {
    var file = path.join(dir, name), rel = prefix ? prefix + '/' + name : name, stat = fs.statSync(file);
    if (stat.isDirectory()) voiceAssets(file, rel, out);
    else if (/\.wav$/i.test(name)) out[rel.replace(/\.wav$/i, '')] = 'data:audio/wav;base64,' + fs.readFileSync(file).toString('base64');
    else if (/\.ogg$/i.test(name)) out[rel.replace(/\.ogg$/i, '')] = 'data:audio/ogg;base64,' + fs.readFileSync(file).toString('base64');
    else if (/\.ogg\.p\d+\.b64$/i.test(name)) { var key = rel.replace(/\.ogg\.p\d+\.b64$/i, ''); parts[key] = parts[key] || []; parts[key].push([+name.match(/\.p(\d+)\.b64$/i)[1], fs.readFileSync(file, 'utf8').trim()]); }
  });
  /* voix longues : le texte base64 d'un clip Opus est coupé en morceaux .ogg.p1.b64, .p2.b64... (plus facile à envoyer sur GitHub) */
  Object.keys(parts).forEach(function (k) { HUMAN[k] = 1; out[k] = 'data:audio/ogg;base64,' + parts[k].sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; }).join(''); });
  return out;
}
/* voix françaises manquantes : fabriquées par tools/synth.js (seulement sur GitHub) ; si ça échoue, le jeu garde la voix du téléphone */
try { cp.execFileSync('node', [path.join(__dirname, 'synth.js')], { cwd: root, stdio: 'inherit', timeout: 20 * 60 * 1000 }); } catch (e) { console.log('voix fabriquées : ignorées (' + String(e.message).split('\n')[0] + ')'); }
var VOICE_ASSETS = voiceAssets(path.join(root, 'assets', 'voix'), '', {});
console.log('voix embarquées', Object.keys(VOICE_ASSETS).length);
var puzList = JSON.parse(rd('js/learn/puzzles.json'));
if (fs.existsSync(path.join(root, 'js/learn/puzzles-extra.json'))) puzList = puzList.concat(JSON.parse(rd('js/learn/puzzles-extra.json')));
var puz = JSON.stringify(puzList);
var js = 'window.Club=window.Club||{};window.PUZZLES=' + puz + ';window.ART=' + JSON.stringify(ART) + ';window.VOICE_HUMAN=' + JSON.stringify(HUMAN) + ';window.VOICE_ASSETS=' + JSON.stringify(VOICE_ASSETS) + ';\n' + order.map(function (f) { return '/* ' + f + ' */\n' + rd(f).replace(/<\/script/g, '<\\/script'); }).join('\n;\n');
var html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Josmar Club de l\'Échec Mortel</title>\n<style>' + rd('css/style.css') + '\n' + rd('css/ui.css') + '</style></head><body><div id="app"></div>\n<script>' + js + '</script></body></html>';
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' Ko', with3d ? '(avec 3D)' : '(sans 3D)');
