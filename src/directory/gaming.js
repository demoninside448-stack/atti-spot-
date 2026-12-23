// Console data stays tied to a single directory business. Unknown data is never
// inferred from a venue name, its photos, or a user's selected filter.
export const CONSOLE_IDS = ['PS2','PS4','PS5'];
export const consoleName = id => ({PS2:'PlayStation 2',PS4:'PlayStation 4',PS5:'PlayStation 5'})[id] || id;
export function normalizeConsoles(records) {
  if(!Array.isArray(records)) return [];
  const byId = new Map();
  for(const entry of records) {
    const row = typeof entry==='string' ? {id:entry} : entry;
    if(!row || !CONSOLE_IDS.includes(row.id) || byId.has(row.id)) continue;
    const games = Array.isArray(row.games) ? row.games.filter(g=>typeof g==='string'&&g.trim()).map(g=>g.trim()) : [];
    byId.set(row.id,{id:row.id,hourlyPrice:Number.isFinite(row.hourlyPrice)&&row.hourlyPrice>=0?row.hourlyPrice:null,games:[...new Set(games)]});
  }
  return CONSOLE_IDS.map(id=>byId.get(id)).filter(Boolean);
}
const demoConsoles = ids => normalizeConsoles(ids.map(id=>({id,games:['Football','Racing','Fighting']})));
export const consolesFor = b => b?.source==='Demo' && !b.consoles?.length ? demoConsoles(CONSOLE_IDS) : normalizeConsoles(b?.consoles);
// Explicit visual preview only. Never add these to maps, global search or real directory data.
export const previewGaming = loc => [
  ['a','Demo Gaming Centre A',['PS2','PS4','PS5']],
  ['b','Demo Gaming Centre B',['PS4','PS5']],
  ['c','Demo Gaming Centre C',['PS2','PS5']]
].map(([id,name,ids])=>({id:'gaming-preview-'+id,name,source:'Demo',verificationStatus:'demo',
  primaryCategory:'gaming',categoryTags:[],categories:['gaming'],locationId:loc.id,locality:loc.name,
  description:'Illustrative layout only. This is not a real gaming centre.',images:[],consoles:demoConsoles(ids)}));
export const isGamingPreview = id => /^gaming-preview-[abc]$/.test(id||'');
export const gamingPreviewRecord = (id,loc,search) => new URLSearchParams(search).get('sample')==='1'
  ? previewGaming(loc).find(b=>b.id===id) : undefined;
