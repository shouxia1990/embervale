// Crafting: what the player can build from gathered resources, and what it
// costs. Pure data + rules, no drawing.
export const RECIPES = [
  {
    key: '1',
    id: 'campfire',
    name: 'Campfire',
    cost: { wood: 3, stone: 2 },
    blurb: 'Light that holds wolves off and warms you',
  },
  {
    key: '2',
    id: 'shelter',
    name: 'Shelter',
    cost: { wood: 5, stone: 3 },
    blurb: 'A hut that mends you while you rest nearby',
  },
  {
    key: '3',
    id: 'torch',
    name: 'Torch',
    cost: { wood: 2 },
    blurb: 'Carried light. Press F to scare wolves off',
  },
  {
    key: '4',
    id: 'eat',
    name: 'Eat berry',
    cost: { berry: 1 },
    blurb: '+26 hunger, +5 health',
  },
];

export function canAfford(inv, recipe) {
  for (const [k, v] of Object.entries(recipe.cost)) {
    if ((inv[k] || 0) < v) return false;
  }
  return true;
}

export function pay(inv, recipe) {
  for (const [k, v] of Object.entries(recipe.cost)) inv[k] -= v;
}

export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([k, v]) => `${v} ${k}`)
    .join(' + ');
}

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key === key) || null;
}
