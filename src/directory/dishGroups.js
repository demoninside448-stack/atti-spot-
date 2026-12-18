// Shared dish sections across businesses and data sources. A new section is
// automatically shown when a restaurant supplies a dish with that section.
const icons = {
  Biryani: '🍛', Dosa: '🥞', Parotta: '🫓', 'Kothu Parotta': '🫓',
  Lappa: '🫓', 'Coin Parotta': '🫓', 'Fried Rice': '🍚', Noodles: '🍜',
  'Side Dishes': '🍗', Meals: '🍱', Drinks: '☕', Snacks: '🥐'
};
const order = Object.keys(icons);
const rank = (label) => order.includes(label) ? order.indexOf(label) : order.length;
export const sectionOf = (dish) => dish.section?.trim() || dish.foodCategory?.trim() || 'Other Dishes';
export function groupDishes(dishes) {
  const groups = new Map();
  for (const dish of dishes) {
    const label = sectionOf(dish);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(dish);
  }
  return [...groups].map(([label, entries]) => {
    const items = [...entries].sort((a,b) => Number(a.source === 'Demo') - Number(b.source === 'Demo') || a.name.localeCompare(b.name));
    const actual = items.filter(d => d.source !== 'Demo');
    const demo = items.length - actual.length;
    return { label, icon: icons[label] || '🍽️', items, realCount: actual.length, demoCount: demo,
      realPlaces: new Set(actual.map(d => d.businessId)).size };
  }).sort((a,b) => rank(a.label) - rank(b.label) || a.label.localeCompare(b.label));
}
