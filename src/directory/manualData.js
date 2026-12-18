// Hand-entered businesses (clearly labelled "Manually added"). Add a record ONCE here and it appears everywhere.
// Use verificationStatus:'verified' only after you have checked the details yourself. Example (remove the // to use):
// { id:'manual-attur-example', source:'Manual', name:'Example Store', categories:['supermarket'], locationId:'attur',
//   address:'...', locality:'...', lat:11.59, lng:78.60, phone:null, website:null, openingHours:null,
//   verificationStatus:'unverified', updatedAt:'2026-10-30' }
import { normalizeBusiness } from './normalize.js';
const raw = [
  {
    id: 'al-mohideen-biryani-attur',
    source: 'Manual',
    name: 'Al-Mohideen Biryani',
    categories: ['restaurant', 'biryani', 'south-indian', 'chinese'],
    cuisine: 'Indian;Indo-Chinese',
    diet: 'both',
    phone: '9787276158',
    alternatePhone: '9698480017',
    locationId: 'attur',
    locality: 'Attur',
    address: 'Attur, Salem district, Tamil Nadu',
    lat: 11.5987276,
    lng: 78.5969559,
    mapsUrl: 'https://maps.app.goo.gl/26LR16meyXDj7o416',
    description: 'Al-Mohideen Biryani in Attur serves chicken and mutton biryani, Veechu Parotta, dosas and Indo-Chinese dishes.',
    verificationStatus: 'unverified',
    updatedAt: '2026-12-18'
  }
];
export const manualBusinesses = raw.map(normalizeBusiness);

// Each item is [name, diet, optional food filter override]. Leave unspecified diets unset.
const menu = [
  ['Biryani', 'Biryani', [['Chicken Biryani', 'non-veg'], ['Mutton Biryani', 'non-veg']]],
  ['Parotta', 'Parotta', [['Veechu Parotta']]],
  ['Dosa', 'Dosa', [['Egg Dosa', 'non-veg'], ['Plain Dosa'], ['Roast Dosa'], ['Kal Dosa']]],
  ['Kothu Parotta', 'Parotta', [
    ['Chicken Kothu Parotta', 'non-veg'], ['Veg Kothu Parotta', 'veg'], ['Egg Kothu Parotta', 'non-veg']
  ]],
  ['Lappa', 'Lappa', [['Egg Lappa', 'non-veg'], ['Chicken Lappa', 'non-veg']]],
  ['Coin Parotta', 'Parotta', [['Coin Parotta with Egg Gravy', 'non-veg']]],
  ['Fried Rice', 'Chinese', [
    ['Chicken Fried Rice', 'non-veg'], ['Egg Fried Rice', 'non-veg'], ['Veg Fried Rice', 'veg']
  ]],
  ['Noodles', 'Chinese', [
    ['Chicken Noodles', 'non-veg'], ['Egg Noodles', 'non-veg'], ['Veg Noodles', 'veg']
  ]],
  ['Side Dishes', 'South Indian', [
    ['Chicken Gravy', 'non-veg'], ['Pepper Chicken', 'non-veg'], ['Chettinad Chicken', 'non-veg'],
    ['Chicken Manchurian', 'non-veg', 'Chinese'], ['Chilli Chicken', 'non-veg', 'Chinese'], ['Chicken 65', 'non-veg'],
    ['Chicken Lollipop', 'non-veg', 'Chinese'], ['Saucy Chicken Lollipop', 'non-veg', 'Chinese']
  ]]
];
export const manualDishes = menu.flatMap(([section, category, items]) =>
  items.map(([name, diet = null, foodCategory = category]) => ({
    id: 'al-mohideen-attur-' + name.toLowerCase().replaceAll(' ', '-'),
    businessId: 'al-mohideen-biryani-attur', locationId: 'attur', source: 'Manual',
    name, section, foodCategory, diet, price: null
  }))
);
