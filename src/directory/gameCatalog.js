// Reference catalogue, not a gaming centre's inventory.
// URLs were checked against each game's IGDB press kit. No cover files are copied.
// Rights for publishing these specific cover images have not yet been cleared.
// The reference covers are only enabled in local dev. Published builds use original
// genre illustrations until the owner confirms the required permissions.
const entry=(name,genre,slug,url)=>({name,genre,source:'https://www.igdb.com/games/'+slug+'/presskit',cover:url,publicationAllowed:false});
const gta=entry('Grand Theft Auto: San Andreas','Action','grand-theft-auto-san-andreas','https://images.igdb.com/igdb/image/upload/t_cover_big/co2lb9.jpg');
const vice=entry('Grand Theft Auto: Vice City','Action','grand-theft-auto-vice-city','https://images.igdb.com/igdb/image/upload/t_cover_big/co2lbb.jpg');
const colossus=entry('Shadow of the Colossus','Adventure','shadow-of-the-colossus','https://images.igdb.com/igdb/image/upload/t_cover_big/co1ozz.jpg');
const fifa=entry('FIFA 23','Sports','fifa-23','https://images.igdb.com/igdb/image/upload/t_cover_big/co4zw5.jpg');
const gran=entry('Gran Turismo 7','Racing','gran-turismo-7','https://images.igdb.com/igdb/image/upload/t_cover_big/co2g84.jpg');
const ratchet=entry('Ratchet & Clank','Adventure','ratchet-and-clank','https://images.igdb.com/igdb/image/upload/t_cover_big/co230k.jpg');
const horizon=entry('Horizon Forbidden West','Adventure','horizon-forbidden-west','https://images.igdb.com/igdb/image/upload/t_cover_big/co2gvu.jpg');
const tekken=entry('Tekken 8','Fighting','tekken-8','https://images.igdb.com/igdb/image/upload/t_cover_big/co7lbb.jpg');
const astro=entry('Astro Bot','Adventure','astro-bot','https://images.igdb.com/igdb/image/upload/t_cover_big/coba3k.jpg');
const rift=entry('Ratchet & Clank: Rift Apart','Adventure','ratchet-and-clank-rift-apart','https://images.igdb.com/igdb/image/upload/t_cover_big/co2str.jpg');

const catalogue={
  PS2:[gta,vice,colossus],
  PS4:[fifa,gran,ratchet,horizon],
  PS5:[tekken,gran,astro,rift,fifa]
};
export const examplesFor=id=>catalogue[id]||[];
export function collectionFor(console,{demo=false}={}){
  const examples=examplesFor(console.id);
  // Demo or unconfirmed titles never become real venue availability records.
  if(demo||!console.games?.length)return {example:true,items:examples};
  return {example:false,items:console.games.map(name=>examples.find(g=>g.name.toLowerCase()===name.toLowerCase())||{name,genre:'Other',cover:null,source:null,publicationAllowed:false})};
}
export function displayCover(game,localPreview=false){
  return (localPreview||game?.publicationAllowed===true)&&/^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_cover_big\/[a-zA-Z0-9]+\.jpg$/.test(game?.cover||'')?game.cover:null;
}
