const BASE_GLASS_PRICE = 60;
const TALL_GLASS_EXTRA = 30;

const DRINK_OPTIONS = {
  ice: [
    { name: 'Clear cubes', price: 0 },
    { name: 'Crushed ice', price: 0 },
    { name: 'Pebble ice', price: 15 },
  ],
  syrup: [
    { name: 'Raspberry rose', price: 30 },
    { name: 'Pomegranate', price: 30 },
    { name: 'Hibiscus', price: 35 },
  ],
  puree: [
    { name: 'Alphonso mango', price: 40 },
    { name: 'Passionfruit', price: 40 },
    { name: 'White peach', price: 45 },
  ],
  juice: [
    { name: 'Blood orange', price: 35 },
    { name: 'Pink grapefruit', price: 35 },
    { name: 'Yuzu', price: 50 },
  ],
  sparkle: [
    { name: 'Elderflower tonic', price: 25 },
    { name: 'Ginger fizz', price: 25 },
    { name: 'Saline soda', price: 20 },
  ],
  float: [
    { name: 'Butterfly pea', price: 35 },
    { name: 'Blue spirulina', price: 35 },
    { name: 'Ube cloud', price: 45 },
  ],
  garnish: [
    { name: 'Mint & orange wheel', price: 20 },
    { name: 'Dried citrus fan', price: 25 },
    { name: 'Edible flowers', price: 35 },
  ],
};

function resolveDrinkCustomization(customization) {
  if (!customization || customization.type !== 'DRINK') {
    return null;
  }

  const glassSize = customization.glassSize === 'TALL' ? 'TALL' : 'REGULAR';
  const sweetness = customization.sweetness || 'Balanced';
  const picks = Array.isArray(customization.picks) ? customization.picks : [];
  const validatedPicks = [];

  for (const pick of picks) {
    const stepList = DRINK_OPTIONS[pick.stepKey];
    if (!stepList) {
      return { error: `Unknown drink layer step: ${pick.stepKey}` };
    }
    const found = stepList.find((opt) => opt.name === pick.name);
    if (!found) {
      return { error: `Unknown drink option "${pick.name}" for ${pick.stepKey}` };
    }
    validatedPicks.push({ stepKey: pick.stepKey, name: found.name, price: found.price });
  }

  const layersSum = validatedPicks.reduce((sum, p) => sum + p.price, 0);
  const tallExtra = glassSize === 'TALL' ? TALL_GLASS_EXTRA : 0;
  const unitPrice = Number((BASE_GLASS_PRICE + layersSum + tallExtra).toFixed(2));

  const sigPicks = validatedPicks.map((p) => `${p.stepKey}:${p.name}`).join('|');
  const signature = `drink:${glassSize}|${sweetness}|${sigPicks}`;
  const layersText = validatedPicks.map((p) => p.name).join(' · ');
  const sizeText = glassSize === 'TALL' ? 'Tall 450ml' : 'Regular 350ml';
  const displayName = layersText
    ? `Custom Ombra Sunset (${sizeText}, ${sweetness} | ${layersText})`
    : `Custom Ombra Sunset (${sizeText}, ${sweetness})`;

  return {
    signature,
    displayName,
    unitPrice,
    glassSize,
    sweetness,
    validatedPicks,
  };
}

module.exports = {
  BASE_GLASS_PRICE,
  TALL_GLASS_EXTRA,
  DRINK_OPTIONS,
  resolveDrinkCustomization,
};
