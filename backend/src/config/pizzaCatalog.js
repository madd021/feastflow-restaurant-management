const BASE_CRUST_PRICE = 120;

const SAUCES = [
  { id: 'marinara', name: 'Marinara', price: 20 },
  { id: 'garlic-cream', name: 'Garlic cream', price: 35 },
  { id: 'basil-pesto', name: 'Basil pesto', price: 45 },
  { id: 'peri-peri', name: 'Peri-Peri sauce', price: 40 },
  { id: 'makhani', name: 'Makhani sauce', price: 45 },
  { id: 'bbq', name: 'BBQ sauce', price: 40 },
];

const CHEESES = [
  { id: 'mozzarella', name: 'Fresh Mozzarella', price: 40 },
  { id: 'cheddar', name: 'Aged Cheddar', price: 35 },
  { id: 'parmesan', name: 'Parmesan', price: 45 },
  { id: 'gorgonzola', name: 'Gorgonzola', price: 50 },
  { id: 'feta', name: 'Feta', price: 40 },
  { id: 'emmental', name: 'Swiss Emmental', price: 45 },
  { id: 'gouda', name: 'Gouda', price: 45 },
];

const TOPPINGS = [
  { id: 'pepperoni', name: 'Pepperoni', price: 45 },
  { id: 'mushrooms', name: 'Mushrooms', price: 35 },
  { id: 'basil', name: 'Fresh basil', price: 25 },
  { id: 'olives', name: 'Black olives', price: 30 },
  { id: 'tomato', name: 'Heirloom tomato', price: 25 },
  { id: 'paneer-tikka', name: 'Paneer tikka', price: 45 },
  { id: 'bell-pepper', name: 'Bell pepper', price: 30 },
  { id: 'onions', name: 'Red onions', price: 25 },
  { id: 'bacon', name: 'Bacon', price: 55 },
  { id: 'pineapple', name: 'Pineapple', price: 35 },
  { id: 'jalapenos', name: 'Jalapeños', price: 25 },
  { id: 'spinach', name: 'Spinach', price: 25 },
];

const SAUCE_MAP = new Map(SAUCES.map((s) => [s.id, s]));
const CHEESE_MAP = new Map(CHEESES.map((c) => [c.id, c]));
const TOPPING_MAP = new Map(TOPPINGS.map((t) => [t.id, t]));

/**
 * Compute authoritative server-side pricing and display name for a customized pizza.
 * Returns { error } if any selected ingredient is unknown.
 */
function resolvePizzaCustomization(customization) {
  if (!customization || customization.type !== 'PIZZA') {
    return null;
  }

  const sauce = SAUCE_MAP.get(customization.sauceId);
  if (!sauce) {
    return { error: `Unknown pizza sauce: ${customization.sauceId}` };
  }

  const uniqueCheeseIds = [...new Set(customization.cheeseIds || [])];
  const cheeseItems = [];
  for (const id of uniqueCheeseIds) {
    const item = CHEESE_MAP.get(id);
    if (!item) return { error: `Unknown pizza cheese: ${id}` };
    cheeseItems.push(item);
  }

  const uniqueToppingIds = [...new Set(customization.toppingIds || [])];
  const toppingItems = [];
  for (const id of uniqueToppingIds) {
    const item = TOPPING_MAP.get(id);
    if (!item) return { error: `Unknown pizza topping: ${id}` };
    toppingItems.push(item);
  }

  const cheeseSum = cheeseItems.reduce((s, c) => s + c.price, 0);
  const toppingSum = toppingItems.reduce((s, t) => s + t.price, 0);
  const unitPrice = Number((BASE_CRUST_PRICE + sauce.price + cheeseSum + toppingSum).toFixed(2));

  const sortedCheeseKey = [...uniqueCheeseIds].sort().join(',');
  const sortedToppingKey = [...uniqueToppingIds].sort().join(',');
  const signature = `pizza:${sauce.id}|c:${sortedCheeseKey}|t:${sortedToppingKey}`;

  const sections = [
    `Crust: 12" hand-stretched`,
    `Sauce: ${sauce.name}`,
  ];
  if (cheeseItems.length > 0) {
    sections.push(`Cheese: ${cheeseItems.map((c) => c.name).join(', ')}`);
  }
  if (toppingItems.length > 0) {
    sections.push(`Toppings: ${toppingItems.map((t) => t.name).join(', ')}`);
  }

  const displayName = `Custom Wood-Fired Pizza (${sections.join(' | ')})`;

  return {
    signature,
    displayName,
    unitPrice,
    sauce,
    cheeseItems,
    toppingItems,
  };
}

module.exports = {
  BASE_CRUST_PRICE,
  SAUCES,
  CHEESES,
  TOPPINGS,
  resolvePizzaCustomization,
};
