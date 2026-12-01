import test from 'node:test';
import assert from 'node:assert/strict';
import {
  executePlayerTurn,
  getTypeEffectiveness,
  nextWildEncounter,
  selectStarter,
} from './pokemonEngine';

test('elemental type effectiveness returns 2x, 0.5x, and 1x accurately', () => {
  assert.equal(getTypeEffectiveness('Fire', 'Grass'), 2);
  assert.equal(getTypeEffectiveness('Water', 'Fire'), 2);
  assert.equal(getTypeEffectiveness('Grass', 'Water'), 2);
  assert.equal(getTypeEffectiveness('Fire', 'Water'), 0.5);
  assert.equal(getTypeEffectiveness('Normal', 'Fire'), 1);
});

test('player attack reduces wild enemy HP and victory levels up companion', () => {
  // rng = 0 selects Bramblex (Grass) against Pyrokit (Fire)
  const battle = selectStarter('pyrokit', () => 0);
  assert.equal(battle.phase, 'BATTLE');
  assert.equal(battle.player?.name, 'Pyrokit');
  assert.equal(battle.enemy?.name, 'Bramblex');

  const afterTurn1 = executePlayerTurn(battle, 'ember', () => 0.5);
  assert.ok((afterTurn1.enemy?.hp ?? 999) < (battle.enemy?.hp ?? 0));
  assert.equal(afterTurn1.lastEffect, 'SUPER');

  // Force defeat of enemy on next hit
  const lowEnemy = {
    ...afterTurn1,
    enemy: afterTurn1.enemy ? { ...afterTurn1.enemy, hp: 5 } : null,
  };
  const won = executePlayerTurn(lowEnemy, 'ember', () => 0.5);
  assert.equal(won.phase, 'VICTORY');
  assert.equal(won.streak, 1);
  assert.ok(won.score > 0);

  const next = nextWildEncounter(won, () => 0.5);
  assert.equal(next.phase, 'BATTLE');
  assert.equal(next.player?.level, 6);
});

test('capture orb succeeds against weakened wild creature and decrements orb count', () => {
  const battle = selectStarter('aquafin', () => 0.3);
  const weakened = {
    ...battle,
    enemy: battle.enemy ? { ...battle.enemy, hp: 8 } : null,
  };
  const captured = executePlayerTurn(weakened, 'orb', () => 0.1);
  assert.equal(captured.phase, 'VICTORY');
  assert.equal(captured.capturedCount, 1);
  assert.equal(captured.orbsRemaining, 3);
  assert.equal(captured.lastEffect, 'CAPTURE');
});
