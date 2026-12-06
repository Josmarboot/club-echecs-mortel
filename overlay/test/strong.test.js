var assert = require('assert');
var E = require('../js/engine/engine.js');
var Strong = require('../js/engine/strong.js');
var core = Strong.Core();

var positions = [
  { name: 'départ', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', perft2: 400 },
  { name: 'roques et captures', fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', perft2: 2039 }
];
positions.forEach(function (p) {
  var state = E.fromFEN(p.fen);
  assert.strictEqual(core.perft(state, 2), p.perft2, 'perft moteur fort : ' + p.name);
});

var state = E.startState();
var t0 = Date.now();
var result = core.think(state, [], { ms: 180 });
var elapsed = Date.now() - t0;
assert(result && result.move, 'le moteur doit retourner un coup');
assert(E.legal(state).some(function (m) {
  return m.f === result.move.f && m.t === result.move.t && m.pr === result.move.pr;
}), 'le moteur fort doit retourner un coup légal');
assert(result.depth >= 1, 'la recherche doit terminer au moins une profondeur');
assert(elapsed <= 1800, 'le délai de recherche ne doit pas dériver excessivement : ' + elapsed + ' ms');
console.log('STRONG OK', JSON.stringify({ depth: result.depth, nodes: result.nodes, elapsed: elapsed }));
