export const INGREDIENTS = Object.freeze([
  { id: 'dragon-scale', name: 'Dragon Scale' },
  { id: 'moonflower', name: 'Moonflower' },
  { id: 'phoenix-ash', name: 'Phoenix Ash' },
  { id: 'basilisk-venom', name: 'Basilisk Venom' }
]);

const ingredientIds = new Set(INGREDIENTS.map((ingredient) => ingredient.id));

export function isValidSelection(selection) {
  return Array.isArray(selection) && selection.length <= INGREDIENTS.length &&
    selection.every((id) => ingredientIds.has(id)) && new Set(selection).size === selection.length;
}

// A selected ingredient can be removed and re-added without giving away any
// information about whether it is in the right place.
export function toggleIngredient(selection, id) {
  if (!isValidSelection(selection) || !ingredientIds.has(id)) throw new Error('Invalid ingredient selection');
  return selection.includes(id) ? selection.filter((item) => item !== id) : [...selection, id];
}

// Check only complete submissions. These are the three written clues, not
// per-step hints; together they have exactly one solution.
export function isCorrectOrder(selection) {
  if (!isValidSelection(selection) || selection.length !== INGREDIENTS.length) return false;
  const flower = selection.indexOf('moonflower');
  const scale = selection.indexOf('dragon-scale');
  const ash = selection.indexOf('phoenix-ash');
  return flower < ash && selection[3] === 'basilisk-venom' && flower < scale && scale < ash;
}
