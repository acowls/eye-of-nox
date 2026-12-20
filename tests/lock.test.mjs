import test from 'node:test';
import assert from 'node:assert/strict';
import { GEMS, chooseSecret, isValidSelection, scoreGuess, toggleGem } from '../lock/lock-core.mjs';

function permutations(items) {
  if (!items.length) return [[]];
  return items.flatMap((item, index) =>
    permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));
}

test('all 24 gem orders receive accurate position and elsewhere counts', () => {
  const orders = permutations(GEMS.map(({ id }) => id));
  assert.equal(orders.length, 24);
  for (const secret of orders) {
    for (const guess of orders) {
      const expected = guess.filter((gem, index) => gem === secret[index]).length;
      assert.deepEqual(scoreGuess(secret, guess), { inPlace: expected, elsewhere: 4 - expected });
    }
  }
});

test('partial, repeated and unknown gems are not complete guesses', () => {
  const valid = GEMS.map(({ id }) => id);
  assert.equal(isValidSelection(['ruby', 'ruby']), false);
  assert.equal(isValidSelection(['unknown']), false);
  assert.equal(isValidSelection(null), false);
  assert.throws(() => scoreGuess(valid, ['ruby']), /each gem exactly once/);
  assert.throws(() => scoreGuess(valid, ['ruby', 'ruby', 'emerald', 'sapphire']), /each gem exactly once/);
});

test('gems can be removed and re-added without mutating the previous order', () => {
  const original = ['amethyst', 'ruby', 'emerald'];
  assert.deepEqual(toggleGem(original, 'ruby'), ['amethyst', 'emerald']);
  assert.deepEqual(original, ['amethyst', 'ruby', 'emerald']);
  assert.deepEqual(toggleGem(original, 'sapphire'), ['amethyst', 'ruby', 'emerald', 'sapphire']);
  assert.throws(() => toggleGem(original, 'unknown'), /Invalid gem/);
});

test('a new lock uses all gems and differs from the previous order', () => {
  const first = chooseSecret([], () => 0);
  assert.deepEqual(first, ['amethyst', 'ruby', 'emerald', 'sapphire']);
  const choices = new Set(Array.from({ length: 23 }, (_, index) =>
    chooseSecret(first, () => (index + 0.5) / 23).join(',')));
  assert.equal(choices.size, 23);
  assert.ok(!choices.has(first.join(',')));
  assert.ok([...choices].every((order) => isValidSelection(order.split(','))));
});
