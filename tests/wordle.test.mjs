import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SOLUTIONS, chooseWord, scoreGuess } from '../wordle/game-core.mjs';

test('answers are unique five-letter words', () => {
  assert.ok(SOLUTIONS.length >= 30);
  assert.equal(new Set(SOLUTIONS).size, SOLUTIONS.length);
  assert.ok(SOLUTIONS.every((word) => /^[A-Z]{5}$/.test(word)));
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
});

test('vendored dictionary contains common valid guesses', async () => {
  const text = await readFile(new URL('../wordle/allowed-words.txt', import.meta.url), 'utf8');
  const words = new Set(text.trim().split(/\s+/));
  assert.ok(words.size > 8000);
  for (const word of ['APPLE', 'SWORD', 'STONE', 'ROGUE', 'MAGIC', 'HOUSE']) assert.ok(words.has(word), word);
});
