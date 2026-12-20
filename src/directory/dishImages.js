// AI-generated reference photos, not verified photos of actual menu items.
// Keep these separate from restaurant-owned images so real photos always win.
const illustrations = import.meta.glob('../assets/dishes/*.webp', { eager: true, query: '?url', import: 'default' });
const alias = { 'plain-dosa': 'roast-dosa', 'saucy-chicken-lollipop': 'chicken-lollipop' };
export function dishIllustration(dish) {
  const slug = (dish?.name || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return illustrations['../assets/dishes/' + (alias[slug] || slug) + '.webp'] || null;
}
