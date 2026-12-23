// Owner-selected reference catalogue, not a verified venue inventory.
// All artwork files are the owner's supplied local copies. No remote cover
// requests or third-party cover links are needed to render these cards.
const entry=(name,genre,file,extra={})=>({
  name,genre,cover:file?'/game-covers/'+file+'.webp':null,
  ...extra
});
// Pixel bounds of the actual artwork on the few supplied images containing
// background margins or a full front/back wrap. Original WebP files are retained.
const godOfWar2018=entry('God of War (2018)','Action adventure','ps4-god-of-war-2018',{coverCrop:{sourceWidth:185,sourceHeight:220,x:18,y:10,width:155,height:200}});
const catalogue={
  PS2:[
    entry('God of War','Action adventure','ps2-god-of-war'),
    entry('God of War II','Action adventure','ps2-god-of-war-ii'),
    entry('Need for Speed: Most Wanted (2005)','Racing','ps2-nfs-most-wanted'),
    entry('Grand Theft Auto: Vice City','Action adventure','ps2-gta-vice-city'),
    entry('Grand Theft Auto: San Andreas','Action adventure','ps2-gta-san-andreas'),
    entry('Resident Evil 4 (2005)','Survival horror','ps2-resident-evil-4'),
    entry('WWE SmackDown! Here Comes the Pain','Wrestling','ps2-wwe-smackdown-pain'),
    entry('Downhill Domination','Racing','ps2-downhill-domination'),
    entry('Burnout Dominator','Racing','ps2-burnout-dominator'),
    entry('Ben 10: Protector of Earth','Action adventure','ps2-ben-10-protector'),
    entry('Ben 10: Alien Force','Action adventure','ps2-ben-10-alien-force')
  ],
  PS4:[
    entry('Grand Theft Auto V','Action adventure',null),
    entry('Gran Turismo 7','Racing','ps4-gran-turismo-7'),
    entry('WWE 2K25','Wrestling','ps4-wwe-2k25'),
    entry('Ghost of Tsushima','Action adventure','ps4-ghost-of-tsushima'),
    entry('Call of Duty: Modern Warfare II','Shooter','ps4-modern-warfare-ii',{coverCrop:{sourceWidth:220,sourceHeight:220,x:35,y:14,width:150,height:192}}),
    entry('Call of Duty: Modern Warfare III','Shooter','ps4-modern-warfare-iii'),
    entry('God of War III Remastered','Action adventure','ps4-god-of-war-iii'),
    godOfWar2018,
    entry('Resident Evil 4 (2023)','Survival horror','ps4-resident-evil-4')
  ],
  PS5:[
    entry('Cricket 26','Sports','ps5-cricket-26'),
    entry('WWE 2K24','Wrestling','ps5-wwe-2k24',{frontOnly:true,coverCrop:{sourceWidth:404,sourceHeight:220,x:215,y:0,width:189,height:220}}),
    {...godOfWar2018,note:'PS4 edition · playable on PS5'},
    entry('Grand Theft Auto VI','Action adventure','ps5-gta-vi')
  ]
};
export const examplesFor=id=>catalogue[id]||[];
export function collectionFor(console,{demo=false}={}){
  const examples=examplesFor(console.id);
  if(demo||!console.games?.length)return {example:true,items:examples};
  return {example:false,items:console.games.map(name=>examples.find(g=>g.name.toLowerCase()===name.toLowerCase())||{name,genre:'Other',cover:null})};
}
export function displayCover(game){
  return /^\/game-covers\/[a-z0-9-]+\.webp$/.test(game?.cover||'')?game.cover:null;
}

// Largest centered 3:4 rectangle inside the actual cover bounds. The complete
// source is scaled uniformly and clipped by the artwork viewport; no stretching.
export function coverFrame(game){
  const crop=game?.coverCrop;
  if(!crop)return undefined;
  const {sourceWidth,sourceHeight,x,y,width,height}=crop;
  const ratio=3/4;
  const frameWidth=Math.min(width,height*ratio),frameHeight=frameWidth/ratio;
  const frameX=x+(width-frameWidth)/2,frameY=y+(height-frameHeight)/2;
  return {
    width:(sourceWidth/frameWidth*100)+'%',
    height:(sourceHeight/frameHeight*100)+'%',
    left:(-frameX/frameWidth*100)+'%',
    top:(-frameY/frameHeight*100)+'%'
  };
}
