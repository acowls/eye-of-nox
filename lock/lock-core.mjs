export const GEMS = Object.freeze([
  { id: 'amethyst', name: 'Amethyst' },
  { id: 'ruby', name: 'Ruby' },
  { id: 'emerald', name: 'Emerald' },
  { id: 'sapphire', name: 'Sapphire' }
]);

const ids = new Set(GEMS.map((gem) => gem.id));

export function isValidSelection(selection) {
  return Array.isArray(selection) && selection.length <= GEMS.length &&
    selection.every((id) => ids.has(id)) && new Set(selection).size === selection.length;
}

export function toggleGem(selection, id) {
  if (!isValidSelection(selection) || !ids.has(id)) throw new Error('Invalid gem selection');
  return selection.includes(id) ? selection.filter((item) => item !== id) : [...selection, id];
}

/** All four distinct gems are used once, so every non-exact gem is elsewhere. */
export function scoreGuess(secret, guess) {
  if (!isValidSelection(secret) || !isValidSelection(guess) || secret.length !== 4 || guess.length !== 4) {
    throw new Error('A complete order needs each gem exactly once');
  }
  const inPlace = guess.reduce((total, gem, index) => total + Number(gem === secret[index]), 0);
  return { inPlace, elsewhere: 4 - inPlace };
}

function permutations(items) {
  if (!items.length) return [[]];
  return items.flatMap((item, index) =>
    permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));
}

const ORDERS = permutations(GEMS.map((gem) => gem.id));

/** Choose a new order uniformly, excluding the immediately previous one. */
export function chooseSecret(previous = [], random = Math.random) {
  const choices = ORDERS.filter((order) => !isValidSelection(previous) || previous.length !== 4 ||
    order.some((gem, index) => gem !== previous[index]));
  return [...choices[Math.floor(random() * choices.length)]];
}
