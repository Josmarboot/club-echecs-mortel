/* Catalogue audio déclaratif : aucune phrase ni aucun média ne sont fabriqués ici.
   Les dialogues et événements proviennent du registre réellement chargé par CastLines. */
(function () {
  var C = window.Club = window.Club || {}, cast = C.Cast, lines = C.CastLines;
  var folders = { narrator: 'assets/audio/voices/the-narrator/', shadow: 'assets/audio/voices/the-shadow/', observer: 'assets/audio/voices/the-observer/' };
  var manifest = {};
  if (cast && lines) cast.ORDER.forEach(function (id) {
    var person = cast.CAST[id];
    var entries = lines.all().filter(function (line) { return line.who === id; }).map(function (line) {
      return { id: line.id, event: line.event, recorded: !!(window.VOICE_ASSETS && window.VOICE_ASSETS['fr/' + line.id]) };
    });
    var events = [];
    entries.forEach(function (entry) { if (events.indexOf(entry.event) < 0) events.push(entry.event); });
    manifest[id] = { id: person.id, name: person.name, description: person.fr.desc, folder: folders[id],
      legacyRecordingsFolder: 'assets/voix/fr/', dialogues: entries, events: events };
  });
  C.AudioCatalog = { version: 1, characters: manifest,
    resources: { voices: 'assets/audio/voices/', music: 'assets/audio/music/', effects: 'assets/audio/sfx/' },
    current: { music: 'Web Audio procédural', effects: 'Web Audio procédural', recordings: 'WAV existants sous assets/voix/fr/' },
    list: function () { return Object.keys(manifest).map(function (id) { return manifest[id]; }); },
    get: function (id) { return manifest[id] || null; } };
})();
