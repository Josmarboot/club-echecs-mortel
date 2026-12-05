/* Distribution vocale : les trois présences qui observent la partie.
   Chaque personnage = un profil du gestionnaire de voix (hauteur, vitesse, volume, côté stéréo, préférence de voix système, style d'effets).
   Les répliques sont dans cast-lines.js ; les effets (réverbération, écho…) dans voicefx.js. */
(function () {
  var C = window.Club = window.Club || {}, M = C.VoiceMgr;
  /* hint : noms de voix système préférés (si l'appareil en a plusieurs) ; style : effets utilisés quand la voix est un fichier audio. */
  var CAST = {
    narrator: {
      id: 'narrator', name: 'THE NARRATOR', short: 'N', icon: '🕯️',
      fr: { title: 'Le Narrateur', desc: 'Voix grave, mystérieuse et calme. Il raconte la partie comme une légende.' },
      en: { title: 'The Narrator', desc: 'Deep, mysterious and calm. He tells the game like a legend.' },
      pitch: 0.62, rate: 0.82, volume: 1, pan: 0, lang: { fr: 'fr-FR', en: 'en-GB' },
      hint: [/thomas|paul|henri|nicolas|daniel|claude|male|homme|hugo|antoine|google/i],
      style: { reverb: 0.38, echo: 0.1, breath: 0.0, swell: 0.5 }
    },
    shadow: {
      id: 'shadow', name: 'THE SHADOW', short: 'S', icon: '🌑',
      fr: { title: 'L\'Ombre', desc: 'Voix sombre, chuchotée et inquiétante. Elle parle de très près, par l\'oreille.' },
      en: { title: 'The Shadow', desc: 'Dark, whispered and unsettling. It speaks from very close, right in your ear.' },
      pitch: 0.34, rate: 0.7, volume: 0.55, pan: 0.6, wander: true, lang: { fr: 'fr-FR', en: 'en-GB' },
      hint: [/thomas|paul|henri|nicolas|daniel|claude|male|homme/i],
      style: { reverb: 0.62, echo: 0.3, breath: 0.5, swell: 0.8 }
    },
    observer: {
      id: 'observer', name: 'THE OBSERVER', short: 'O', icon: '👁️',
      fr: { title: 'L\'Observateur', desc: 'Voix froide, intelligente et calculatrice. Elle analyse tes décisions.' },
      en: { title: 'The Observer', desc: 'Cold, intelligent and calculating. It analyses your decisions.' },
      pitch: 0.98, rate: 0.96, volume: 0.9, pan: -0.35, lang: { fr: 'fr-FR', en: 'en-US' },
      hint: [/amelie|amélie|audrey|marie|julie|hortense|virginie|female|femme|aria|jenny/i],
      style: { reverb: 0.12, echo: 0.0, breath: 0.0, swell: 0.2 }
    }
  };
  var ORDER = ['narrator', 'shadow', 'observer'];
  ORDER.forEach(function (k) {
    var c = CAST[k];
    M.registerVoice(k, { name: c.name, pitch: c.pitch, rate: c.rate, volume: c.volume, pan: c.pan, wander: !!c.wander, lang: c.lang, hint: c.hint, style: c.style });
  });
  C.Cast = { CAST: CAST, ORDER: ORDER, get: function (id) { return CAST[id] || null; }, text: function (id, lang) { var c = CAST[id]; return c ? c[lang] || c.fr : null; } };
})();
