// Local category illustrations are never written to a business record's image
// field. Real listing photos always take precedence; missing photos stay honest.
import restaurants from '../assets/cards/Restaurants.webp';
import cafe from '../assets/cards/Cafes.webp';
import gaming from '../assets/cards/Gaming.webp';
import theatre from '../assets/cards/Theatres.webp';
import parks from '../assets/cards/Parks.webp';
import hangout from '../assets/cards/Hangout.webp';
import shopping from '../assets/cards/Shopping.webp';
import biryani from '../assets/dishes/chicken-biryani.webp';
import parotta from '../assets/dishes/veechu-parotta.webp';
import noodles from '../assets/dishes/veg-noodles.webp';
import {categoryById} from './categories.js';

const specific={restaurant:restaurants,'south-indian':parotta,'biryani':biryani,'meals-mess':restaurants,'fast-food':restaurants,chinese:noodles,cafe,bakery:cafe,sweets:cafe,juice:cafe,'ice-cream':cafe,gaming,theatre,park:parks,tourist:parks,'hangout-other':hangout};
export function businessIllustration(b){
  const primary=b.primaryCategory||b.categories?.[0];
  if(primary==='restaurant'){
    const tags=b.categories||b.categoryTags||[];
    if(tags.includes('biryani'))return biryani;
    if(tags.includes('south-indian'))return parotta;
    if(tags.includes('chinese'))return noodles;
  }
  return specific[primary]||(categoryById[primary]?.group==='shopping'?shopping:hangout);
}
