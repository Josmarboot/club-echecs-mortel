# Synthèse des voix françaises manquantes (Piper), lancée au moment de la fabrication.
# usage : python3 synth.py lignes.json dossier_sortie dossier_modeles
import json, os, subprocess, sys, tempfile, time, urllib.request, tarfile
import numpy as np, wave
import warnings
warnings.simplefilter('ignore')
from piper import PiperVoice, SynthesisConfig

lignes, sortie, modeles = sys.argv[1], sys.argv[2], sys.argv[3]
# personnage -> (modèle, vitesse, filtre) : narrateur grave et posé ; ombre = même voix masculine, plus lente et plus basse ; observateur froid et net.
# (le modèle « gilles » n'a pas les voyelles nasales, on ne l'utilise pas)
VOIX = {'narrator': ('vits-piper-fr_FR-tom-medium', 0.9, ''), 'shadow': ('vits-piper-fr_FR-tom-medium', 0.92, 'asetrate=%d*0.82,'), 'observer': ('vits-piper-fr_FR-siwis-medium', 0.98, '')}
URL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/%s.tar.bz2'

def modele(nom):
    d = os.path.join(modeles, nom)
    if not os.path.isdir(d):
        os.makedirs(modeles, exist_ok=True)
        arc = d + '.tar.bz2'
        for essai in range(3):
            try:
                urllib.request.urlretrieve(URL % nom, arc); break
            except Exception as e:
                print('téléchargement raté', nom, e); time.sleep(3)
        with tarfile.open(arc) as t: t.extractall(modeles)
    f = [x for x in os.listdir(d) if x.endswith('.onnx')][0]
    return PiperVoice.load(os.path.join(d, f), config_path=os.path.join(d, f + '.json'))

def ecrire_wav(chemin, x, sr):
    x = np.asarray(x, dtype=np.float32); pic = float(np.max(np.abs(x))) or 1.0
    x = x / pic * 0.9
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(chemin, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())

todo = json.load(open(lignes, encoding='utf8'))
os.makedirs(sortie, exist_ok=True)
moteurs = {}
ok = 0
t0 = time.time()
for l in todo:
    nom, vit, filtre = VOIX.get(l['who'], VOIX['narrator'])
    try:
        if nom not in moteurs: moteurs[nom] = modele(nom)
        v = moteurs[nom]; sr = v.config.sample_rate
        morceaux = [np.asarray(c.audio_float_array, dtype=np.float32) for c in v.synthesize(l['fr'], syn_config=SynthesisConfig(length_scale=1.0 / vit))]
        voix = np.concatenate(morceaux) if morceaux else np.zeros(0, dtype=np.float32)
        if len(voix) < sr * 0.3: raise RuntimeError('audio trop court')
        # un peu de silence à la fin pour que l'écho ne soit pas coupé
        x = np.concatenate([np.zeros(int(sr * 0.05), dtype=np.float32), voix, np.zeros(int(sr * 0.25), dtype=np.float32)])
        with tempfile.TemporaryDirectory() as tmp:
            w = os.path.join(tmp, 'a.wav'); ecrire_wav(w, x, sr)
            out = os.path.join(sortie, l['id'] + '.ogg')
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-ar', '24000', '-af', (filtre % sr if '%d' in filtre else filtre) + 'aresample=24000,highpass=f=70', '-c:a', 'libopus', '-b:a', '22k', '-application', 'voip', out], check=True)
        ok += 1
    except Exception as e:
        print('voix ratée', l['id'], e)
print('voix synthétisées : %d / %d en %.0f s' % (ok, len(todo), time.time() - t0))
