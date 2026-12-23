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
  },
  {
    "id": "vishwanath-cineplex-attur",
    "name": "Vishwanath Cineplex",
    "categories": [
      "theatre"
    ],
    "screenCount": 1,
    "theatreFacilities": {"airConditioning": "AC (listed)", "sound": "7.1 Dolby (listed)"},
    "address": "Ranipet, Bazaar Street, Attur, Tamil Nadu 636102",
    "lat": 11.59962,
    "lng": 78.60002,
    "sourceUrl": "https://mapcarta.com/W1193903862",
    "website": "https://in.bookmyshow.com/cinemas-list/vwnt/attur/vwnt",
    "description": "Cinema listed on BookMyShow as an A/C venue with 7.1 Dolby sound. Check current shows and ticket prices with the cinema.",
    "source": "Manual",
    "locationId": "attur",
    "locality": "Attur",
    "verificationStatus": "unverified",
    "updatedAt": "2026-12-18"
  },
  {
    "id": "padmalaya-theatre-attur",
    "name": "Padmalaya Theatre",
    "categories": [
      "theatre"
    ],
    "screenCount": 1,
    "address": "Padmalaya Complex, Attur Main Road, Attur, Tamil Nadu 636102",
    "lat": 11.60074,
    "lng": 78.59786,
    "sourceUrl": "https://mapcarta.com/W1193903861",
    "website": "https://in.bookmyshow.com/cinemas-list/ptra/attur/ptra",
    "description": "Listed cinema at the Padmalaya & Priyalaya complex. The map pin represents the shared complex; current operating status and showtimes require confirmation.",
    "source": "Manual",
    "locationId": "attur",
    "locality": "Attur",
    "verificationStatus": "unverified",
    "updatedAt": "2026-12-18"
  },
  {
    "id": "priyalaya-theatre-attur",
    "name": "Priyalaya Theatre",
    "categories": [
      "theatre"
    ],
    "screenCount": 1,
    "address": "Padmalaya Complex, near Bus Stand, Attur, Tamil Nadu 636102",
    "lat": 11.60074,
    "lng": 78.59786,
    "sourceUrl": "https://mapcarta.com/W1193903861",
    "description": "Listed cinema at the Padmalaya & Priyalaya complex. The map pin represents the shared complex; current operating status and showtimes require confirmation.",
    "source": "Manual",
    "locationId": "attur",
    "locality": "Attur",
    "verificationStatus": "unverified",
    "updatedAt": "2026-12-18"
  },
  {
    "id": "ns-theatre-attur",
    "name": "NS Theatre",
    "categories": [
      "theatre"
    ],
    "screenCount": 1,
    "address": "Marimuthu Road, Attur, Tamil Nadu 636102",
    "lat": 11.60089,
    "lng": 78.59736,
    "sourceUrl": "https://mapcarta.com/N11082561400",
    "website": "https://in.bookmyshow.com/cinemas-list/ns-theatre-attur/attur/nsta",
    "description": "Listed cinema. Check current operating status, shows and prices directly.",
    "source": "Manual",
    "locationId": "attur",
    "locality": "Attur",
    "verificationStatus": "unverified",
    "updatedAt": "2026-12-18"
  },
  {
    "id": "sri-kesavan-theatre-attur",
    "name": "Sri Kesavan Theatre",
    "categories": [
      "theatre"
    ],
    "screenCount": 1,
    "address": "Kesavalu Street, near Periyar Circle, Attur, Tamil Nadu 636102",
    "lat": 11.59844,
    "lng": 78.59728,
    "sourceUrl": "https://mapcarta.com/W1193903859",
    "description": "Listed cinema near Periyar Circle. Check current operating status and showtimes locally.",
    "source": "Manual",
    "locationId": "attur",
    "locality": "Attur",
    "verificationStatus": "unverified",
    "updatedAt": "2026-12-18"
  },
  {
    "id": "aj-gaming-world-attur",
    "name": "AJ Gaming World",
    "categories": [
      "gaming"
    ],
    "address": "Anandhar Street, Pungavadi Puthur, Attur, Tamil Nadu 636102",
    "lat": 11.5978908,
    "lng": 78.6006994,
    "mapsUrl": "https://maps.app.goo.gl/KqUasDdn5qDAuFE67",
    "phone": "8939797749",
    "description": "Gaming centre with PlayStation 2, PlayStation 4 and PlayStation 5. AC and multiplayer available. Contact the centre for game titles, hourly rates and opening hours.",
    "consoles": ["PS2", "PS4", "PS5"],
    "facilities": ["AC", "Multiplayer"],
    "source": "Manual",
    "locationId": "attur",
    "locality": "Attur",
    "verificationStatus": "unverified",
    "updatedAt": "2026-12-23"
  },
  // Name and locality corroborated by a local school (rkeducationattur.com)
  // and OneFiveNine. Position is the centre of the independently listed plus code
  // HHWV+J99 (Trip.com). Entrance, fees, facilities, and hours are not verified.
  {
    id:'nehru-childrens-park-attur',
    name:"Nehru Children's Park",
    categories:['park'],
    source:'Manual',
    locationId:'attur',
    locality:'Gandhi Nagar, Attur',
    address:'Gandhi Nagar, Attur, Tamil Nadu 636102',
    lat:11.5965375,
    lng:78.593484375,
    sourceUrl:'https://www.onefivenine.com/india/Listing/Town/parks/Salem/Attur',
    description:'Public park in Gandhi Nagar. Check local access, opening hours and facilities before visiting. Map pin is based on the listed area.',
    verificationStatus:'unverified',
    updatedAt:'2026-12-23'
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
