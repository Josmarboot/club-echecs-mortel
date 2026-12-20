/* Bibliothèque de répliques originales (français + traduction anglaise).
   N = THE NARRATOR (grave, légende), S = THE SHADOW (murmure, menace), O = THE OBSERVER (froid, calcul).
   Chaque réplique : [personnage, français, anglais]. L'identifiant est <événement>_<numéro> (ex. capture_queen_2) :
   c'est aussi le nom des futurs fichiers audio (assets/voix/fr/capture_queen_2.ogg). */
(function () {
  var C = window.Club = window.Club || {};
  var W = {
    welcome: [
      ['N', 'Le plateau est prêt. Les pièces dorment encore. Réveille-les avec prudence.', 'The board is set. The pieces still sleep. Wake them with care.'],
      ['N', 'Il y a longtemps, ce club n\'accueillait que ceux qui n\'avaient plus rien à perdre. Assieds-toi.', 'Long ago, this club welcomed only those with nothing left to lose. Sit down.'],
      ['N', 'Chaque partie ici est une veillée. Certaines finissent à l\'aube. D\'autres, jamais.', 'Every game here is a vigil. Some end at dawn. Others never do.'],
      ['S', 'Tu es revenu... Je t\'attendais.', 'You came back... I was waiting.'],
      ['S', 'Chut. Ils écoutent déjà. Joue doucement.', 'Hush. They are already listening. Play softly.'],
      ['O', 'Nouvelle partie. Je note déjà ta façon de t\'asseoir.', 'New game. I am already noting how you sit.'],
      ['O', 'Soixante-quatre cases, trente-deux pièces, une seule vérité. Commençons.', 'Sixty-four squares, thirty-two pieces, one truth. Let us begin.']
    ],
    first_move: [
      ['N', 'Le premier pas est fait. On ne revient jamais tout à fait de la première case.', 'The first step is taken. One never quite returns from the first square.'],
      ['N', 'Ainsi commence l\'histoire.', 'And so the story begins.'],
      ['O', 'Premier coup enregistré. Les statistiques commencent.', 'First move recorded. The statistics begin.'],
      ['O', 'Ouverture intéressante. Pas la meilleure. Pas la pire.', 'An interesting opening. Not the best. Not the worst.']
    ],
    castle: [
      ['N', 'Le roi se cache derrière ses murs. Les murs aussi ont des oreilles.', 'The king hides behind his walls. Walls have ears too.'],
      ['N', 'Roque. Un roi prudent vit plus longtemps. Rarement beaucoup plus.', 'Castling. A careful king lives longer. Rarely much longer.'],
      ['O', 'Roque effectué. Sécurité du roi : améliorée. Pas garantie.', 'Castled. King safety: improved. Not guaranteed.'],
      ['O', 'Tu mets ton roi à l\'abri. Je note que tu as peur.', 'You shelter your king. I note that you are afraid.'],
      ['S', 'Cache-toi, petit roi... je sais où tu dors.', 'Hide, little king... I know where you sleep.']
    ],
    promotion: [
      ['N', 'Un simple pion traverse tout le plateau. Voilà comment naissent les reines.', 'A mere pawn crosses the entire board. That is how queens are born.'],
      ['N', 'Il a marché toute sa vie vers cette case. Regarde-le changer.', 'He walked his whole life toward this square. Watch him change.'],
      ['S', 'Il était si petit... Qu\'est-ce que tu viens de créer ?', 'He was so small... What have you just created?'],
      ['S', 'Chaque couronne coûte quelque chose. Tu le sauras plus tard.', 'Every crown costs something. You will learn what, later.'],
      ['O', 'Promotion. La balance matérielle vient de basculer.', 'Promotion. The material balance has just tipped.']
    ],
    capture_pawn: [
      ['O', 'Un pion de moins. Presque rien. Presque.', 'One pawn fewer. Almost nothing. Almost.'],
      ['O', 'Matériel : un point. Je le garde en mémoire.', 'Material: one point. I keep it in memory.'],
      ['N', 'Le pion tombe en silence. Les pions tombent toujours en silence.', 'The pawn falls in silence. Pawns always fall in silence.'],
      ['S', 'Il ne criera même pas.', 'He will not even scream.']
    ],
    capture_minor: [
      ['N', 'Un cavalier ou un fou s\'éteint. Une lumière de moins sur le plateau.', 'A knight or a bishop goes out. One light fewer on the board.'],
      ['N', 'Le plateau retient son souffle. Une pièce noble vient de disparaître.', 'The board holds its breath. A noble piece has vanished.'],
      ['S', 'Écoute... il y en a un qui pleure encore.', 'Listen... one of them is still weeping.'],
      ['S', 'Dans la boîte avec les autres. Il fait noir, là-dedans.', 'Into the box with the others. It is dark in there.'],
      ['O', 'Pièce mineure capturée. Trois points. Bien calculé, ou bien chanceux ?', 'Minor piece taken. Three points. Well calculated, or merely lucky?']
    ],
    capture_rook: [
      ['N', 'Une tour s\'effondre. Il faut longtemps pour bâtir ce qu\'un seul coup renverse.', 'A tower collapses. It takes long to build what one blow overturns.'],
      ['N', 'La pierre a cédé. Écoute l\'écho dans le plateau.', 'The stone has given way. Listen to the echo across the board.'],
      ['S', 'Les murs tombent... plus rien ne te protège.', 'The walls fall... nothing protects you now.'],
      ['O', 'Tour capturée. Cinq points. Position critique pour le perdant.', 'Rook captured. Five points. Critical position for the loser.'],
      ['O', 'Un échange de ce genre ne se fait pas par hasard. Ou alors si.', 'An exchange like that is no accident. Or perhaps it is.']
    ],
    capture_queen: [
      ['N', 'La reine est tombée. Le silence qui suit est plus lourd que n\'importe quelle musique.', 'The queen has fallen. The silence that follows is heavier than any music.'],
      ['N', 'On dit qu\'une reine ne meurt qu\'une fois. On se trompe.', 'They say a queen dies only once. They are wrong.'],
      ['S', 'Tu l\'as entendue ? Elle a murmuré ton nom.', 'Did you hear her? She whispered your name.'],
      ['S', 'Une reine ne s\'oublie pas. Elle revient, la nuit.', 'A queen is never forgotten. She returns at night.'],
      ['O', 'Dame capturée. Neuf points. L\'avantage change de camp.', 'Queen captured. Nine points. The advantage changes sides.'],
      ['O', 'Coup décisif. Je recalcule tout.', 'A decisive blow. I am recalculating everything.']
    ],
    lose_pawn: [
      ['S', 'Un des tiens vient de tomber. Ce n\'était qu\'un pion... pour l\'instant.', 'One of yours has just fallen. Only a pawn... for now.'],
      ['S', 'Tu les entends compter ? Ils savent qu\'ils sont les prochains.', 'Can you hear them counting? They know they are next.'],
      ['O', 'Tu perds un pion. Légère perte. Les légères pertes s\'additionnent.', 'You lose a pawn. A slight loss. Slight losses add up.']
    ],
    lose_minor: [
      ['S', 'Il est parti. Sans un mot. Comme ils partent tous.', 'He is gone. Without a word. As they all go.'],
      ['S', 'Une de tes lumières s\'est éteinte. Regarde comme le plateau est plus sombre.', 'One of your lights has gone out. See how much darker the board is.'],
      ['N', 'Tu perds une pièce noble. Le courage se paie, parfois trop cher.', 'You lose a noble piece. Courage is paid for, sometimes too dearly.'],
      ['O', 'Tu perds trois points de matériel. Tu veux que je te montre l\'erreur ?', 'You lose three points of material. Shall I show you the mistake?']
    ],
    lose_rook: [
      ['S', 'Ta tour est tombée. Entends-tu le vent passer dans la brèche ?', 'Your rook has fallen. Can you hear the wind through the breach?'],
      ['S', 'Plus personne pour garder la porte...', 'No one left to guard the door...'],
      ['N', 'Un rempart de moins. L\'ennemi le sait déjà.', 'One rampart fewer. The enemy already knows it.'],
      ['O', 'Tour perdue. Cinq points. Ton roi te paraît-il encore en sécurité ?', 'Rook lost. Five points. Does your king still feel safe?']
    ],
    lose_queen: [
      ['S', 'Elle est partie... Tu ne l\'entendras plus jamais respirer.', 'She is gone... You will never hear her breathe again.'],
      ['S', 'Ta reine est dans le noir, maintenant. Avec nous.', 'Your queen is in the dark now. With us.'],
      ['S', 'Plus rien ne pourra te défendre.', 'Nothing can defend you now.'],
      ['N', 'La reine est perdue. Même les légendes ne disent pas ce qui vient après.', 'The queen is lost. Even legends do not say what comes next.'],
      ['N', 'Voilà le prix de l\'audace. Et il n\'y a pas de remboursement.', 'That is the price of boldness. And there are no refunds.'],
      ['O', 'Perte de la dame. Neuf points. Probabilité de victoire : en forte baisse.', 'Queen lost. Nine points. Probability of victory: sharply down.']
    ],
    check_you: [
      ['S', 'Ton roi est vu. Il tremble. Moi aussi, je tremble... de plaisir.', 'Your king is seen. He trembles. So do I... with pleasure.'],
      ['S', 'Échec. Je suis derrière lui.', 'Check. I am right behind him.'],
      ['N', 'Le roi est menacé. Le plateau entier se tourne vers lui.', 'The king is threatened. The whole board turns toward him.'],
      ['O', 'Échec. Tu as peu d\'options. Choisis bien.', 'Check. You have few options. Choose well.']
    ],
    check_bot: [
      ['N', 'Tu donnes l\'échec. Le roi adverse cherche une porte de sortie.', 'You give check. The enemy king searches for a way out.'],
      ['O', 'Échec adverse. Bonne initiative. Je regarde comment il va réagir.', 'Check against the enemy. Good initiative. I watch how he will react.'],
      ['O', 'Tu forces le trait. Efficace. Ou imprudent. On verra.', 'You force the move. Efficient. Or reckless. We shall see.'],
      ['S', 'Tu l\'effraies. J\'aime quand tu l\'effraies.', 'You frighten him. I like it when you frighten him.']
    ],
    fork_you: [
      ['O', 'Fourchette. Deux de tes pièces attaquées en même temps. Tu n\'en sauveras qu\'une.', 'A fork. Two of your pieces attacked at once. You can save only one.'],
      ['O', 'Double attaque détectée. Laquelle abandonnes-tu ?', 'Double attack detected. Which one do you abandon?'],
      ['S', 'Deux à la fois. Tu ne peux pas les sauver tous les deux. Tu le sais.', 'Two at once. You cannot save them both. You know it.']
    ],
    threat_queen: [
      ['S', 'Ta reine est dans leur regard... Elle ne le sait pas encore.', 'Your queen is in their sight... She does not know it yet.'],
      ['S', 'Elle est observée. Regarde-la. Elle a peur.', 'She is being watched. Look at her. She is afraid.'],
      ['O', 'Dame menacée. Tu as un coup pour la sauver, peut-être deux.', 'Queen threatened. You have one move to save her, perhaps two.'],
      ['N', 'La reine est en danger. Le temps ralentit.', 'The queen is in danger. Time slows down.']
    ],
    mate_threat: [
      ['S', 'Je vois la fin. Elle est très proche. Tu ne la vois pas ?', 'I can see the end. It is very close. Can you not see it?'],
      ['S', 'Un seul coup, et tout s\'éteint.', 'One single move, and everything goes dark.'],
      ['N', 'Le piège se referme sans bruit.', 'The trap closes without a sound.'],
      ['O', 'Menace de mat. Tu as très peu de temps.', 'Mate threat. You have very little time.']
    ],
    hesitate: [
      ['S', 'Tu hésites. Ils sentent ta peur.', 'You hesitate. They can smell your fear.'],
      ['S', 'Plus tu attends, plus la nuit avance...', 'The longer you wait, the further the night advances...'],
      ['S', 'Je peux attendre toute la nuit. Et toi ?', 'I can wait all night. Can you?'],
      ['O', 'Tu réfléchis depuis longtemps. Soit tu vois quelque chose, soit tu cherches à ne rien voir.', 'You have been thinking for a long time. Either you see something, or you are trying not to.'],
      ['O', 'Silence prolongé. Je note la durée.', 'Extended silence. I note the duration.'],
      ['N', 'Un joueur qui doute écoute le plateau. Écoute.', 'A player who doubts listens to the board. Listen.']
    ],
    ignored_warning: [
      ['O', 'Je t\'avais prévenu. Les avertissements sont gratuits. Les erreurs, non.', 'I warned you. Warnings are free. Mistakes are not.'],
      ['O', 'Tu as choisi d\'ignorer le danger. Intéressant.', 'You chose to ignore the danger. Interesting.'],
      ['S', 'Il y avait une voix qui te disait non. Tu l\'as étouffée.', 'There was a voice telling you no. You silenced it.']
    ],
    long_game: [
      ['N', 'La partie s\'allonge. Les bougies ont brûlé de moitié.', 'The game stretches on. The candles have burned halfway.'],
      ['N', 'Plus on joue, plus le plateau se souvient.', 'The longer we play, the more the board remembers.'],
      ['O', 'Trente coups. Ta précision est en train de baisser. La mienne, non.', 'Thirty moves. Your accuracy is dropping. Mine is not.']
    ],
    win: [
      ['N', 'Il est écrit que certains quittent cette salle vainqueurs. Ce soir, c\'est toi.', 'It is written that some leave this room as victors. Tonight, it is you.'],
      ['N', 'La victoire est à toi. Garde-la tant que le plateau dort.', 'The victory is yours. Keep it while the board sleeps.'],
      ['S', 'Tu as gagné... cette fois. Je suis impatient de la prochaine.', 'You won... this time. I am impatient for the next.'],
      ['S', 'Bravo. Ils t\'ont laissé gagner. Ou peut-être pas.', 'Well done. They let you win. Or perhaps not.'],
      ['O', 'Résultat : victoire. Je révise mon estimation de ton niveau à la hausse.', 'Result: victory. I revise my estimate of your skill upward.'],
      ['O', 'Partie terminée. Tu as gagné. Je veux revoir le coup décisif.', 'Game over. You won. I want to review the decisive move.']
    ],
    lose: [
      ['N', 'La nuit s\'achève sans toi. Reviens quand tu auras appris à la regarder en face.', 'The night ends without you. Return when you have learned to face it.'],
      ['N', 'Chaque défaite est un chapitre. Celui-ci est sombre.', 'Every defeat is a chapter. This one is dark.'],
      ['S', 'Fini. Il ne reste plus que moi. Et toi. Dans le noir.', 'It is over. Only I remain. And you. In the dark.'],
      ['S', 'Dors bien... si tu y arrives.', 'Sleep well... if you can.'],
      ['O', 'Défaite. Ton erreur principale était au milieu de partie. Je peux te la montrer.', 'Defeat. Your main error came in the middlegame. I can show you.'],
      ['O', 'Résultat : défaite. Ce n\'est qu\'une donnée. Utilise-la.', 'Result: defeat. It is only data. Use it.']
    ],
    draw: [
      ['N', 'Personne ne l\'emporte. Le plateau garde le silence, déçu.', 'No one prevails. The board stays silent, disappointed.'],
      ['S', 'Nulle... Même moi, je n\'avais pas prévu ça.', 'A draw... Even I had not foreseen that.'],
      ['O', 'Partie nulle. Équilibre atteint. Je n\'aime pas l\'équilibre.', 'Draw. Balance reached. I dislike balance.'],
      ['O', 'Aucun vainqueur. Les chiffres sont satisfaits, moi non.', 'No winner. The numbers are satisfied, I am not.']
    ],
    resign: [
      ['S', 'Tu abandonnes... Je savais que tu ne tiendrais pas.', 'You give up... I knew you would not last.'],
      ['S', 'La porte était ouverte depuis le début. Tu viens de la franchir.', 'The door was open from the start. You have just walked through.'],
      ['N', 'Parfois, se retirer est le dernier coup digne.', 'Sometimes withdrawing is the last dignified move.']
    ]
  };
  var WHO = { N: 'narrator', S: 'shadow', O: 'observer' }, LINES = {}, BY_EVENT = {}, all = [];
  Object.keys(W).forEach(function (ev) {
    BY_EVENT[ev] = W[ev].map(function (a, i) {
      var l = { id: ev + '_' + (i + 1), event: ev, who: WHO[a[0]], fr: a[1], en: a[2] };
      LINES[l.id] = l; all.push(l); return l;
    });
  });
  /* enregistre toutes les répliques auprès du gestionnaire de voix (texte FR/EN ; url ajoutée plus tard si des fichiers audio existent) */
  var reg = {}; all.forEach(function (l) { reg[l.id] = { fr: { text: l.fr }, en: { text: l.en } }; });
  if (C.VoiceMgr) C.VoiceMgr.registerLines(reg);
  /* Extension réelle des enregistrements présents dans assets/voix/fr : ce sont des .wav ; toute autre réplique reste en .ogg.
     (Avant, useFiles supposait toujours .ogg : les .wav fournis n'étaient donc jamais trouvés et la synthèse vocale prenait le relais.) */
  var FILE_EXT = { capture_queen_1: 'wav', check_you_3: 'wav', lose_1: 'wav', lose_queen_4: 'wav', resign_3: 'wav', welcome_1: 'wav', win_1: 'wav' };
  /* fichiers audio préenregistrés : Cast.useFiles('assets/voix/') ou Cast.useFiles('assets/voix/', ['capture_queen_1', ...]) pour n'en indiquer que certains */
  function useFiles(base, only) {
    var upd = {}; (only || Object.keys(LINES)).forEach(function (id) { if (LINES[id]) upd[id] = { fr: { text: LINES[id].fr, url: base + 'fr/' + id + '.' + (FILE_EXT[id] || 'ogg') }, en: { text: LINES[id].en, url: base + 'en/' + id + '.ogg' } }; });
    if (C.VoiceMgr) C.VoiceMgr.registerLines(upd);
  }
  /* branche d'office les enregistrements fournis (français seulement : il n'existe pas de dossier en/) ; si un fichier est introuvable, la synthèse vocale reprend */
  (function () {
    var upd = {}; Object.keys(FILE_EXT).forEach(function (id) { if (LINES[id]) upd[id] = { fr: { text: LINES[id].fr, url: 'assets/voix/fr/' + id + '.' + FILE_EXT[id] } }; });
    if (C.VoiceMgr) C.VoiceMgr.registerLines(upd);
  })();
  C.CastLines = {
    EVENTS: Object.keys(BY_EVENT), LINES: LINES, all: function () { return all.slice(); }, byEvent: function (ev) { return (BY_EVENT[ev] || []).slice(); },
    text: function (id, lang) { var l = LINES[id]; return l ? (l[lang] || l.fr) : null; }, useFiles: useFiles
  };
})();
