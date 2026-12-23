// A programme is specific to a cinema and date. Never carry a previous day's times forward.
export const THEATRE_FACILITIES = {airConditioning:'AC / Non-AC',sound:'Sound system',seating:'Seating',parking:'Parking',snacks:'Snacks'};
const clean = value => typeof value === 'string' ? value.trim() : '';
export function validDate(value) {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value+'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0,10)===value;
}
const price = value => typeof value==='number' && Number.isFinite(value) && value>=0 ? value : null;
const timeValid = value => typeof value==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const poster = value => typeof value==='string' && /^(?:https:\/\/|\/assets\/)/.test(value) ? value : null;
function movie(row) {
  return {title:clean(row.title),language:clean(row.language),poster:poster(row.poster),
    durationMinutes:Number.isInteger(row.durationMinutes)&&row.durationMinutes>0?row.durationMinutes:null};
}
export function normalizeTheatre(r) {
  const programme=(Array.isArray(r.movieSchedule)?r.movieSchedule:[]).filter(row=>row&&clean(row.title)&&validDate(row.date)).map(row=>{
    const shows=(Array.isArray(row.shows)?row.shows:[]).filter(s=>s&&timeValid(s.time)).map(s=>({time:s.time,price:price(s.price)}));
    return {...movie(row),date:row.date,shows:[...new Map(shows.map(s=>[s.time,s])).values()].sort((a,b)=>a.time.localeCompare(b.time))};
  });
  const upcoming=(Array.isArray(r.upcomingMovies)?r.upcomingMovies:[]).filter(row=>row&&clean(row.title)&&validDate(row.releaseDate)).map(row=>({...movie(row),releaseDate:row.releaseDate}));
  const theatreFacilities=Object.fromEntries(Object.keys(THEATRE_FACILITIES).map(key=>[key,clean(r.theatreFacilities?.[key])||null]));
  return {theatreFacilities,screenCount:Number.isInteger(r.screenCount)&&r.screenCount>0?r.screenCount:null,movieSchedule:programme,upcomingMovies:upcoming};
}
export const dateInIndia = (now=new Date()) => {
  const parts=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const value=type=>parts.find(p=>p.type===type).value;
  return value('year')+'-'+value('month')+'-'+value('day');
};
export const todayMovies = (b,now) => normalizeTheatre(b).movieSchedule.filter(m=>m.date===dateInIndia(now)).sort((a,b)=>(a.shows[0]?.time||'99:99').localeCompare(b.shows[0]?.time||'99:99'));
export const upcomingMovies = (b,now) => normalizeTheatre(b).upcomingMovies.filter(m=>m.releaseDate>dateInIndia(now)).sort((a,b)=>a.releaseDate.localeCompare(b.releaseDate));
export const showTime = value => {
  const [h,m]=value.split(':').map(Number);
  return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM');
};
export const screenLabel = n => n===1?'Single screen':Number.isInteger(n)&&n>1?n+' screens':null;
