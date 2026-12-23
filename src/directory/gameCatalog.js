// Owner-selected reference catalogue. Games listed here are NOT a venue inventory.
// Artwork links point to the actual covers displayed by the public IGDB press kits.
// No cover art is copied or modified; display references with visible attribution.
// Each artwork remains the property of its rights holder; confirm reuse permissions
// before commercial publication. Links can be disabled independently if necessary.
const entry=(name,genre,slug,coverId,extra={})=>({
  name,genre,source:'https://www.igdb.com/games/'+slug+'/presskit',
  cover:'https://images.igdb.com/igdb/image/upload/t_cover_big/'+coverId+'.webp',
  ...extra
});
const godOfWar2018=entry('God of War (2018)','Action adventure','god-of-war--1','cobkt6');
const catalogue={
  PS2:[
    entry('God of War','Action adventure','god-of-war','co3ddc'),
    entry('God of War II','Action adventure','551','co3dik'),
    entry('Need for Speed: Most Wanted (2005)','Racing','need-for-speed-most-wanted','co209j'),
    entry('Grand Theft Auto: Vice City','Action adventure','grand-theft-auto-vice-city','co2lbb'),
    entry('Grand Theft Auto: San Andreas','Action adventure','grand-theft-auto-san-andreas','co2lb9'),
    entry('Resident Evil 4 (2005)','Survival horror','resident-evil-4--2','co2wki'),
    entry('WWE SmackDown! Here Comes the Pain','Wrestling','wwe-smackdown-here-comes-the-pain','co4ico'),
    entry('Downhill Domination','Racing','downhill-domination','co3h0v')
  ],
  PS4:[
    entry('Grand Theft Auto V','Action adventure','grand-theft-auto-v','co2lbd'),
    entry('Gran Turismo 7','Racing','gran-turismo-7','co2g84'),
    entry('WWE 2K25','Wrestling','wwe-2k25','co9c1v'),
    entry('Ghost of Tsushima','Action adventure','ghost-of-tsushima','co2crj'),
    entry('Call of Duty: Modern Warfare II','Shooter','call-of-duty-modern-warfare-ii','co4sbw'),
    entry('Call of Duty: Modern Warfare III','Shooter','call-of-duty-modern-warfare-iii','co7ctx'),
    entry('God of War III Remastered','Action adventure','god-of-war-iii-remastered','co3koh'),
    godOfWar2018,
    entry('Resident Evil 4 (2023)','Survival horror','resident-evil-4--1','co6bo0')
  ],
  PS5:[
    entry('Cricket 26','Sports','cricket-26','coav6j'),
    entry('WWE 2K26','Wrestling','wwe-2k26','cobebd'),
    {...godOfWar2018,note:'PS4 edition · playable on PS5'},
    entry('Grand Theft Auto VI','Action adventure','grand-theft-auto-vi','cocv1v')
  ]
};
export const examplesFor=id=>catalogue[id]||[];
export function collectionFor(console,{demo=false}={}){
  const examples=examplesFor(console.id);
  if(demo||!console.games?.length)return {example:true,items:examples};
  return {example:false,items:console.games.map(name=>examples.find(g=>g.name.toLowerCase()===name.toLowerCase())||{name,genre:'Other',cover:null,source:null})};
}
export function displayCover(game){
  return /^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_cover_big\/[a-zA-Z0-9]+\.(?:webp|jpg)$/.test(game?.cover||'')?game.cover:null;
}
