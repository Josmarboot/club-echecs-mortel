/* Habillage Android : icône d'échecs (cavalier doré) + fond d'écran de démarrage sombre.
   Lancé automatiquement par "npm install" (postinstall). Il modifie le modèle Android de Capacitor
   AVANT "npx cap add android". Si quelque chose échoue, on ne bloque pas la fabrication : on garde l'icône par défaut. */
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var KNIGHT = "M790 1254Q827 1277 827 1316Q827 1341 812.0 1369.5Q797 1398 797 1420Q797 1466 855 1496Q940 1415 947.5 1370.5Q955 1326 955 1313Q955 1266 921 1254H925Q925 1253 923 1253Q1459 913 1504 0H534Q521 56 521 114Q521 274 723.5 415.5Q926 557 926 670Q926 678 925 685Q859 518 742 518Q742 518 732 518Q642 372 539 372Q535 372 532 372L580 476L473 396Q359 424 332 507Q420 736 420 926Q420 953 418 979Q466 1088 565 1192Q568 1202 568 1211Q568 1239 545.5 1252.0Q523 1265 523 1300Q523 1337 543 1403Q647 1376 703 1254ZM533 999V983Q537 953 545 953H566Q635 953 635 1002Q635 1036 678 1084H672Q576 1084 539 1020ZM424 549V525Q424 496 452 496H462Q534 511 534 564L527 598Q465 598 424 549ZM922 1174 974 1085Q1349 816 1355 52H1432Q1387 902 922 1174Z"; // contour d'un cavalier (police DejaVu, licence libre), coordonnées de la police
function fond(w) {
  var s = '';
  for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if ((r + c) % 2) s += '<rect x="' + c * 128 + '" y="' + r * 128 + '" width="128" height="128"/>';
  return '<defs><radialGradient id="g" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#43207a"/><stop offset=".55" stop-color="#1a0b2b"/><stop offset="1" stop-color="#07040b"/></radialGradient>' +
    '<radialGradient id="r" cx="50%" cy="100%" r="60%"><stop offset="0" stop-color="#a3122f" stop-opacity=".75"/><stop offset="1" stop-color="#a3122f" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="1024" height="1024" fill="url(#g)"/><g fill="#ffffff" fill-opacity=".05">' + s + '</g><rect width="1024" height="1024" fill="url(#r)"/>';
}
function cavalier(taille) {
  var k = taille / 1496, tx = 512 - 918 * k, ty = 512 + 748 * k;
  var p = '<path d="' + KNIGHT + '" transform="translate(' + tx + ' ' + ty + ') scale(' + k + ' ' + (-k) + ')"';
  return '<defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#e2bb62"/><stop offset="1" stop-color="#8a5a16"/></linearGradient>' +
    '<radialGradient id="h" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient>' +
    '<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter></defs>' +
    '<circle cx="512" cy="512" r="330" fill="url(#h)"/>' +
    '<circle cx="512" cy="512" r="318" fill="none" stroke="#d9b45a" stroke-width="9"/><circle cx="512" cy="512" r="296" fill="none" stroke="#d9b45a" stroke-opacity=".45" stroke-width="3"/>' +
    p + ' fill="#000" fill-opacity=".7" filter="url(#b)" /><g transform="translate(0 14)">' + p + ' fill="#000" fill-opacity=".55"/></g>' +
    p + ' fill="url(#o)" stroke="#5a360a" stroke-width="' + (5 / k) + '"/>';
}
function svg(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">' + inner + '</svg>'; }
function ecrire(f, buf) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); }
async function main() {
  var sharp = require('sharp');
  var cli = path.dirname(require.resolve('@capacitor/cli/package.json'));
  var tpl = path.join(cli, 'assets', 'android-template.tar.gz');
  if (!fs.existsSync(tpl)) { console.log('habillage : modèle Android introuvable, rien à faire'); return; }
  var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'habillage-'));
  cp.execFileSync('tar', ['xzf', tpl, '-C', tmp]);
  var res = path.join(tmp, 'app/src/main/res');
  var fg = await sharp(Buffer.from(svg(cavalier(500)))).png().toBuffer();            // premier plan (transparent)
  var bg = await sharp(Buffer.from(svg(fond()))).png().toBuffer();                    // fond
  var plein = await sharp(Buffer.from(svg(fond() + cavalier(560)))).png().toBuffer(); // icône complète
  var masque = function (r) { return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" rx="' + r + '" fill="#fff"/></svg>'); };
  var carre = await sharp(plein).composite([{ input: masque(230), blend: 'dest-in' }]).png().toBuffer();
  var rond = await sharp(plein).composite([{ input: masque(512), blend: 'dest-in' }]).png().toBuffer();
  var ad = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 }, lg = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (var d in ad) {
    var m = path.join(res, 'mipmap-' + d);
    ecrire(path.join(m, 'ic_launcher_foreground.png'), await sharp(fg).resize(ad[d]).png().toBuffer());
    ecrire(path.join(m, 'ic_launcher_background.png'), await sharp(bg).resize(ad[d]).png().toBuffer());
    ecrire(path.join(m, 'ic_launcher.png'), await sharp(carre).resize(lg[d]).png().toBuffer());
    ecrire(path.join(m, 'ic_launcher_round.png'), await sharp(rond).resize(lg[d]).png().toBuffer());
  }
  var xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
  ecrire(path.join(res, 'mipmap-anydpi-v26/ic_launcher.xml'), xml);
  ecrire(path.join(res, 'mipmap-anydpi-v26/ic_launcher_round.xml'), xml);
  // écran de démarrage : une couleur sombre unie (étirée) à la place de l'image bleue par défaut
  var sombre = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#09060d' } }).png().toBuffer();
  fs.readdirSync(res).filter(function (n) { return /^drawable(-(land|port))?(-(m|h|xh|xxh|xxxh)dpi)?$/.test(n); }).forEach(function (n) {
    var f = path.join(res, n, 'splash.png'); if (fs.existsSync(f)) ecrire(f, sombre);
  });
  // on remballe le modèle (mêmes noms de fichiers qu'avant)
  var tops = fs.readdirSync(tmp);
  var out = path.join(os.tmpdir(), 'android-template-' + Date.now() + '.tar.gz');
  cp.execFileSync('tar', ['czf', out, '-C', tmp].concat(tops));
  fs.copyFileSync(out, tpl);
  console.log('habillage : icône d\'échecs installée dans le modèle Android');
}
main().catch(function (e) { console.log('habillage ignoré (' + (e && e.message) + ') : icône par défaut conservée'); });
