import test from 'node:test';
import assert from 'node:assert/strict';
import { INGREDIENTS, isCorrectOrder, isValidSelection, toggleIngredient } from '../alchemist/puzzle-core.mjs';

function permutations(items) {
  if (!items.length) return [[]];
  return items.flatMap((item, index) =>
    permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));
}

test('the written clues have exactly one solution out of all 24 orders', () => {
  const orders = permutations(INGREDIENTS.map(({ id }) => id));
  assert.equal(orders.length, 24);
  assert.deepEqual(orders.filter(isCorrectOrder), [[
    'moonflower', 'dragon-scale', 'phoenix-ash', 'basilisk-venom'
  ]]);
});

test('partial, repeated and unknown ingredients are never correct', () => {
  assert.equal(isCorrectOrder(['moonflower', 'dragon-scale']), false);
  assert.equal(isCorrectOrder(['moonflower', 'dragon-scale', 'phoenix-ash', 'phoenix-ash']), false);
  assert.equal(isCorrectOrder(['moonflower', 'dragon-scale', 'phoenix-ash', 'unknown']), false);
  assert.equal(isValidSelection(['moonflower', 'moonflower']), false);
  assert.equal(isValidSelection(null), false);
});

test('selecting toggles ingredients without mutating the original order', () => {
  const original = ['moonflower', 'dragon-scale', 'phoenix-ash'];
  assert.deepEqual(toggleIngredient(original, 'dragon-scale'), ['moonflower', 'phoenix-ash']);
  assert.deepEqual(original, ['moonflower', 'dragon-scale', 'phoenix-ash']);
  assert.deepEqual(toggleIngredient(original, 'basilisk-venom'), [
    'moonflower', 'dragon-scale', 'phoenix-ash', 'basilisk-venom'
  ]);
  assert.throws(() => toggleIngredient(original, 'unknown'), /Invalid ingredient/);
});
