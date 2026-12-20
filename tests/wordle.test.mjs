import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { SOLUTIONS, chooseWord, isFantasyWord, scoreGuess } from '../wordle/game-core.mjs';

test('answers are exactly the 250 agreed five-letter words', () => {
  assert.equal(SOLUTIONS.length, 250);
  assert.equal(new Set(SOLUTIONS).size, SOLUTIONS.length);
  assert.ok(SOLUTIONS.every((word) => /^[A-Z]{5}$/.test(word)));
  const checksum = createHash('sha256').update([...SOLUTIONS].sort().join('\n')).digest('hex');
  assert.equal(checksum, 'f757e3a6d9bfb0e99600ebfe571cb305900b6e985c1ff2bb4fabcc2b9809fef7');
});

test('fantasy-word recognition does not restrict ordinary guesses', () => {
  assert.equal(isFantasyWord('WITCH'), true);
  assert.equal(isFantasyWord('SPELL'), true);
  assert.equal(isFantasyWord('APPLE'), false);
  assert.equal(isFantasyWord('ELDER'), false);
});

test('scores correct, present and absent letters', () => {
  assert.deepEqual(scoreGuess('SPELL', 'APPLE'), ['absent', 'correct', 'absent', 'correct', 'present']);
  assert.deepEqual(scoreGuess('SPELL', 'SPELL'), Array(5).fill('correct'));
});

test('counts repeated letters and prioritises exact matches', () => {
  assert.deepEqual(scoreGuess('APPLE', 'ALLOT'), ['correct', 'present', 'absent', 'absent', 'absent']);
  assert.deepEqual(scoreGuess('LEVER', 'ELLES'), ['present', 'present', 'absent', 'correct', 'absent']);
  assert.deepEqual(scoreGuess('SHEEP', 'EERIE'), ['present', 'present', 'absent', 'absent', 'absent']);
});

test('rejects malformed input', () => {
  assert.throws(() => scoreGuess('SPELL', 'SP'), /five uppercase letters/);
  assert.throws(() => scoreGuess('spell', 'SPELL'), /five uppercase letters/);
});

test('a new word differs from the immediately previous word', () => {
  assert.notEqual(chooseWord('SPELL', () => 0), 'SPELL');
  assert.notEqual(chooseWord('HASTE', () => 0.99999), 'HASTE');
  const choices = new Set(Array.from({ length: 249 }, (_, i) => chooseWord('SPELL', () => (i + 0.5) / 249)));
  assert.equal(choices.size, 249);
  assert.ok([...choices].every((word) => SOLUTIONS.includes(word) && word !== 'SPELL'));
});

test('vendored dictionary contains common valid guesses', async () => {
  const text = await readFile(new URL('../wordle/allowed-words.txt', import.meta.url), 'utf8');
  const words = new Set(text.trim().split(/\s+/));
  assert.ok(words.size > 8000);
  for (const word of ['APPLE', 'SWORD', 'STONE', 'ROGUE', 'MAGIC', 'HOUSE', 'ELDER', 'CROWN', 'EVOKE', 'LEAFY']) assert.ok(words.has(word), word);
  assert.ok(SOLUTIONS.every((word) => words.has(word)));
});
