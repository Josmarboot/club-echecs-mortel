/* Musique de fond composée par le code (aucun fichier audio) : 2 ambiances qui se répètent sans fin.
   etude = calme et mystérieuse (parcours, exercices) ; duel = tendue, avec tambours (parties). */
(function () {
  var ctx = null, out = null, delay = null, bus = null, unlocked = false, enabled = true, paused = false, vol = 0.4, cur = null, wanted = null, timer = null, nextBar = 0, barIdx = 0, played = [], duckG = null;
  function ensure() {
    if (ctx && ctx.state !== 'closed') return ctx;
    ctx = out = delay = bus = duckG = null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); duckG = ctx.createGain(); out = ctx.createGain(); out.gain.value = vol; out.connect(duckG); duckG.connect(ctx.destination);
      delay = ctx.createDelay(1); delay.delayTime.value = 0.42; var fb = ctx.createGain(); fb.gain.value = 0.35; var dl = ctx.createGain(); dl.gain.value = 0.5;
      delay.connect(fb); fb.connect(delay); delay.connect(dl); dl.connect(out);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pad(notes, t, dur, g) {
    notes.forEach(function (n) {
      [-7, 7].forEach(function (d) {
        var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), e = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d; f.type = 'lowpass'; f.frequency.value = 520;
        e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + dur * 0.35); e.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(f); f.connect(e); e.connect(bus); o.start(t); o.stop(t + dur + 0.1);
      });
    });
  }
  function pluck(n, t, g, wet) {
    var o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(n);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(e); e.connect(bus); if (wet) e.connect(delay); o.start(t); o.stop(t + 1);
  }
  function bass(n, t, dur, g) {
    var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), e = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = 260;
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(e); e.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function drum(t, g) {
    var o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
    e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(e); e.connect(bus); o.start(t); o.stop(t + 0.45);
  }
  function tick(t, g) {
    var n = ctx.createBufferSource(), b = ctx.createBuffer(1, 800, ctx.sampleRate), d = b.getChannelData(0), i;
    for (i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    n.buffer = b; var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000; var e = ctx.createGain(); e.gain.value = g;
    n.connect(f); f.connect(e); e.connect(bus); n.start(t);
  }
  /* --- couleurs d'épouvante --- */
  function heartbeat(t, g) { drum(t, g); drum(t + 0.2, g * 0.7); }
  function bell(n, t, g) {
    [1, 2.76, 5.4, 8.93].forEach(function (k, i) {
      var o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(n) * k;
      e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g / (i + 1), t + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t + 4.5 - i * 0.8);
      o.connect(e); e.connect(bus); e.connect(delay); o.start(t); o.stop(t + 4.6);
    });
  }
  function whisper(t, dur, g) {
    var n = ctx.createBufferSource(), len = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0), i;
    for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(1800, t); f.frequency.linearRampToValueAtTime(3200, t + dur); f.Q.value = 6;
    var e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + dur * 0.5); e.gain.linearRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(e); e.connect(bus); e.connect(delay); n.start(t);
  }
  var TRACKS = {
    etude: { bpm: 58, bar: function (t, i, spb) {
      var P = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], c = P[i % 4], j;
      pad(c.map(function (n) { return n - 12; }), t, spb * 4.2, 0.05);
      for (j = 0; j < 8; j++) if (Math.random() < 0.72) pluck(c[j % 3] + (j % 4 === 3 ? 24 : 12), t + j * spb / 2, 0.07, true);
      if (i % 2 === 0) bass(c[0] - 24, t, spb * 3.5, 0.12);
      if (i % 4 === 1) whisper(t + spb, spb * 2.5, 0.03);
      if (i % 3 === 2) bell(c[0] + 19, t + Math.random() * spb * 2, 0.04);
    } },
    menu: { bpm: 62, bar: function (t, i, spb) {
      var P = [[57,60,64],[53,57,60],[50,53,57],[55,59,62]], c=P[i%4], j;
      pad(c.map(function(n){return n-12;}),t,spb*4.2,.045);
      bell(c[0]+12,t+spb*1.5,.055); if(i%2===0) pluck(c[2]+12,t+spb*2.5,.045,true);
      if(i%4===3) whisper(t+spb*2,spb*1.4,.018);
    } },
    suspense: { bpm: 48, bar: function(t,i,spb) { var root=[45,43,41,38][i%4]; pad([root,root+6,root+12],t,spb*4.2,.04); heartbeat(t+spb, .18); heartbeat(t+spb*3,.24); if(i%2===0) bell(root+19,t+spb*2,.035); } },
    mate: { bpm: 54, bar: function(t,i,spb) { var r=[38,37,34,33][i%4]; pad([r,r+6,r+12,r+19],t,spb*4.2,.075); drum(t,.75); drum(t+spb*2,.58); bell(r+24,t+spb,.08); if(i%2===0) whisper(t+spb*2,spb*1.6,.045); } },
    victory: { bpm: 72, bar: function(t,i,spb) { var c=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]][i%4]; pad(c,t,spb*4.2,.045); [0,1,2,3].forEach(function(j){pluck(c[j%3]+12,t+j*spb,.065,true);}); if(i%2===0) bell(c[2]+19,t,.05); } },
    defeat: { bpm: 52, bar: function(t,i,spb) { var r=[40,39,36,35][i%4]; pad([r,r+6,r+12],t,spb*4.2,.055); bass(r-12,t,spb*3,.12); heartbeat(t+spb*2,.27); if(i%2===0) whisper(t+spb,spb*2,.05); } },
    draw: { bpm: 58, bar: function(t,i,spb) { var c=[[50,53,57],[48,52,55],[50,53,57],[45,48,52]][i%4]; pad(c,t,spb*4.2,.04); bell(c[0]+19,t+spb*2,.045); if(i%2===0) pluck(c[1]+12,t+spb,.04,true); } },
    duel: { bpm: 84, bar: function (t, i, spb) {
      var P = [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], c = P[i % 4], j, pent = [62, 65, 67, 69, 72, 74];
      pad(c, t, spb * 4.2, 0.035);
      for (j = 0; j < 8; j++) bass(c[0] - 24, t + j * spb / 2, spb * 0.4, j % 2 ? 0.07 : 0.13);
      drum(t, 0.5); drum(t + 2 * spb, 0.4); if (i % 2) drum(t + 3.5 * spb, 0.25);
      for (j = 0; j < 8; j++) tick(t + j * spb / 2, 0.04);
      pad([c[0] - 12 + 6, c[0] - 24 + 1], t, spb * 4.2, 0.03);     // triton et seconde mineure : malaise
      heartbeat(t + spb, 0.3); heartbeat(t + 3 * spb, 0.26);
      if (i % 4 === 3) whisper(t + spb, spb * 2.5, 0.05);
      if (i % 3 === 0) bell(c[0] + 18, t + Math.random() * spb, 0.05);
      if (i % 2 === 1) for (j = 0; j < 3; j++) if (Math.random() < 0.8) pluck(pick(pent), t + (j * 1.25 + 0.5) * spb, 0.09, true);
    } }
  };
  function sched() {
    if (!cur || !ctx) return;
    var T = TRACKS[cur], spb = 60 / T.bpm;
    while (nextBar < ctx.currentTime + 1.8) { T.bar(nextBar, barIdx++, spb); nextBar += 4 * spb; }
  }
  function halt() {
    clearInterval(timer); timer = null;
    if (bus) { var b = bus; try { b.gain.cancelScheduledValues(ctx.currentTime); b.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.38); } catch (e) {} setTimeout(function () { try { b.disconnect(); } catch (e) {} }, 2200); bus = null; }
    cur = null;
  }
  function start(name) {
    var c = ensure(); if (!c || !unlocked || !enabled || paused) return;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    if (cur === name) return; halt();
    bus = c.createGain(); bus.gain.setValueAtTime(0.0001, c.currentTime); bus.gain.linearRampToValueAtTime(1, c.currentTime + 0.8); bus.connect(out);
    cur = name; barIdx = 0; nextBar = c.currentTime + 0.1; played.push(name); sched(); timer = setInterval(sched, 400);
  }
  var api = {
    played: played,
    unlock: function () { unlocked = true; var c = ensure(); if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} } if (wanted) start(wanted); },
    play: function (name) { if (name === 'game') name = 'duel'; if (name === 'check') name = 'suspense'; wanted = name; if (enabled) start(name); },
    stop: function () { wanted = null; paused = false; halt(); },
    pause: function () { if (paused) return; paused = true; if (ctx && ctx.state === 'running') { try { var p = ctx.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) {} } },
    resume: function () { if (!paused) return; paused = false; if (!enabled || !wanted) return; var c = ensure(); if (c && c.state === 'suspended') { try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} } if (!cur) start(wanted); },
    setEnabled: function (b) { enabled = !!b; if (!b) halt(); else if (wanted && !paused) start(wanted); },
    setVolume: function (v) { vol = Math.max(0, Math.min(1, v)); if (out) out.gain.value = vol; },
    duck: function (sec, lvl) { if (!duckG) return; var t = ctx.currentTime; duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(lvl == null ? 0.12 : lvl, t, 0.15); duckG.gain.setTargetAtTime(1, t + sec, 0.8); },
    unduck: function () { if (!duckG) return; var t = ctx.currentTime; duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(1, t, 0.6); },
    state: function () { return { track: cur, ctx: ctx ? ctx.state : 'aucun', enabled: enabled, unlocked: unlocked, paused: paused }; }
  };
  window.Club = Object.assign(window.Club || {}, { Music: api });
})();
