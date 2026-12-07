/* Fabrique les voix françaises qui n'ont pas de fichier enregistré (hors ligne ensuite : tout est embarqué dans le jeu).
   Ne s'exécute que sur GitHub (ou avec SYNTH_VOICES=1). En cas de problème : on continue sans, le jeu utilise la voix du téléphone. */
var fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm'), os = require('os');
var root = path.join(__dirname, '..'), out = path.join(root, 'assets', 'voix', 'fr');
if (!process.env.GITHUB_ACTIONS && !process.env.SYNTH_VOICES) { console.log('synthèse des voix : ignorée (hors GitHub)'); process.exit(0); }
var win = { Club: {} }; win.window = win;
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/audio/cast-lines.js'), 'utf8'), win);
var all = win.Club.CastLines.all();
fs.mkdirSync(out, { recursive: true });
var have = fs.readdirSync(out).map(function (f) { return f.replace(/\.(wav|ogg)(\.p\d+\.b64)?$/i, ''); });
var todo = all.filter(function (l) { return have.indexOf(l.id) < 0; }).map(function (l) { return { id: l.id, who: l.who, fr: l.fr }; });
console.log('voix : ' + all.length + ' répliques, ' + (all.length - todo.length) + ' déjà enregistrées, ' + todo.length + ' à fabriquer');
if (!todo.length) process.exit(0);
function run(c, a, o) { return cp.spawnSync(c, a, Object.assign({ stdio: 'inherit' }, o || {})).status === 0; }
if (!run('ffmpeg', ['-version'], { stdio: 'ignore' })) { console.log('installation de ffmpeg'); run('sudo', ['apt-get', 'install', '-y', '-qq', 'ffmpeg']) || run('sudo', ['sh', '-c', 'apt-get update -qq && apt-get install -y -qq ffmpeg']); }
if (!run('python3', ['-c', 'import piper, numpy'], { stdio: 'ignore' })) run('python3', ['-m', 'pip', 'install', '--quiet', '--break-system-packages', 'piper-tts', 'numpy']) || run('python3', ['-m', 'pip', 'install', '--quiet', 'piper-tts', 'numpy']);
var js = path.join(os.tmpdir(), 'lignes-voix.json'); fs.writeFileSync(js, JSON.stringify(todo));
var models = process.env.VOICE_MODELS || path.join(os.tmpdir(), 'modeles-voix');
var ok = run('python3', [path.join(__dirname, 'synth.py'), js, out, models]);
var n = fs.readdirSync(out).filter(function (f) { return /\.ogg$/i.test(f); }).length;
console.log('voix fabriquées dans assets/voix/fr :', n, ok ? '' : '(avec des erreurs)');
