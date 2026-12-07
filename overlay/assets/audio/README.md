# Bibliothèque audio

Les sous-dossiers accueillent les vrais assets du jeu, classés par personnage et langue (`voices/<personnage>/fr/`). Un enregistrement ne devient jouable qu'une fois relié à un identifiant du registre de dialogues.

- `voices/the-narrator/`, `voices/the-shadow/`, `voices/the-observer/` : enregistrements humains.
- `music/menu/`, `gameplay/`, `suspense/`, `victory/`, `defeat/` : futurs fichiers musicaux.
- `sfx/chess/`, `magic/`, `atmosphere/` : futurs effets audio.

Enregistrements intégrés, conservés tels quels :

- `voices/the-shadow/fr/welcome_8.mp3` : bienvenue de THE SHADOW, embarquée sous la clé `fr/welcome_8`.
- `voices/the-observer/fr/ignored_warning_4.mp3` : réplique THE OBSERVER déclenchée quand le joueur confirme un coup après un avertissement, embarquée sous la clé `fr/ignored_warning_4`.

Le constructeur embarque les MP3 dans l'index autonome; le gestionnaire les décode avec Web Audio et le profil audio du personnage.

Les sept vrais WAV existants dans `assets/voix/fr/` restent à leur emplacement historique. La musique et les effets actuels sont générés par Web Audio (`js/audio/music.js` et `js/audio/sfx.js`).
