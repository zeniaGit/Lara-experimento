import test from 'node:test';
import assert from 'node:assert/strict';
import { clockRoundScore, clockFinalScore } from '../src/clockRules.js';

test('el scoring del reloj combina puntos base y velocidad', () => {
  assert.equal(clockRoundScore(0), 200);
  assert.equal(clockRoundScore(5), 150);
  assert.equal(clockRoundScore(12), 100);
  assert.equal(clockFinalScore([200, 150, 100]), 450);
});
