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
    categories: ['restaurant', 'biryani'],
    locationId: 'attur',
    locality: 'Attur',
    address: 'Attur, Salem district, Tamil Nadu',
    lat: 11.5987276,
    lng: 78.5969559,
    mapsUrl: 'https://maps.app.goo.gl/26LR16meyXDj7o416',
    description: 'Biryani restaurant in Attur, Tamil Nadu.',
    verificationStatus: 'unverified',
    updatedAt: '2026-12-18'
  }
];
export const manualBusinesses = raw.map(normalizeBusiness);
export const manualDishes = []; // { id, name, foodCategory, businessId, locationId, diet, price:null, source:'Manual' }
