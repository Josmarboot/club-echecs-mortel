const assert = require('node:assert/strict');
const E = require('../js/engine/engine.js');
function board(entries) { const b = Array(64).fill(null); for (const [sq, p] of entries) b[sq] = p; return b; }
function hasType(b, sq, type) { return E.attackers(b, sq, true).some(i => b[i] && b[i].toUpperCase() === type); }
const k = 4; // roi noir e8
for (const [type, sq, piece] of [['P',11,'P'],['N',21,'N'],['B',25,'B'],['R',60,'R'],['Q',36,'Q']]) {
  const b = board([[k,'k'],[sq,piece]]);
  assert.equal(hasType(b,k,type), true, `${type} doit être identifié comme attaquant`);
}
// Échec découvert : après le déplacement du fou, la tour a8 retrouve la ligne vers le roi h8.
const discovered = board([[7,'k'],[0,'R'],[12,'B']]);
assert.deepEqual(E.attackers(discovered,7,true),[0]);
// Échec double : tour e1 et fou b5 attaquent simultanément le roi e8.
const doubled = board([[4,'k'],[60,'R'],[25,'B']]);
assert.deepEqual(E.attackers(doubled,4,true).sort((a,b)=>a-b),[25,60]);
// Le prédicat historique conserve son contrat booléen.
assert.equal(E.attacked(doubled,4,true),true);
assert.equal(E.attacked(board([[4,'k']]),4,true),false);
console.log('OK attackers : pion, cavalier, fou, tour, dame, échec découvert, double échec et compatibilité attacked');
