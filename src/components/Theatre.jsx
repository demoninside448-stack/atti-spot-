import {useState} from 'react';
import {usePlan,money} from '../Planner.jsx';
import {todayMovies,upcomingMovies,showTime,dateInIndia,screenLabel,THEATRE_FACILITIES} from '../directory/theatre.js';
import './theatre.css';

const dateLabel=date=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
function MovieInfo({movie}){
  const [broken,setBroken]=useState(false);
  return <div className="theatre-movie-info">
    {movie.poster&&!broken&&<img src={movie.poster} alt={movie.title+' poster'} onError={()=>setBroken(true)} loading="lazy"/>}
    <div><h3>{movie.title}</h3>{(movie.language||movie.durationMinutes)&&<p className="small muted">{[movie.language,movie.durationMinutes?movie.durationMinutes+' min':''].filter(Boolean).join(' · ')}</p>}</div>
  </div>;
}
export default function TheatreProgramme({business}){
  const {now}=usePlan();
  const today=todayMovies(business,now),upcoming=upcomingMovies(business,now);
  const screen=screenLabel(business.screenCount);
  const facilities=business.theatreFacilities||{};
  return <div className="theatre-programme">
    <section className="venue-panel theatre-section" aria-labelledby="now-showing-title">
      <div className="theatre-section-head"><h2 id="now-showing-title">Now showing</h2>{screen&&<span className="theatre-pill">{screen}</span>}</div>
      <p className="small muted theatre-date">Showtimes · {dateLabel(dateInIndia(now))}</p>
      {today.length?today.map((m,i)=><article className="theatre-movie" key={m.title+'-'+i}>
        <MovieInfo movie={m}/>
        {m.shows.length?<div className="theatre-showtimes">{m.shows.map(s=><div className="theatre-show" key={s.time}><strong>{showTime(s.time)}</strong><span>{s.price===null?'Price on enquiry':money(s.price)}</span></div>)}</div>:<p className="muted small">Show timings and prices not confirmed.</p>}
      </article>):<div className="theatre-empty"><span className="theatre-empty-icon" aria-hidden="true">🎬</span><div><strong>Today's programme not confirmed</strong><p className="small muted">Movie names, show timings and ticket prices will appear here once confirmed.</p></div></div>}
      {!today.length&&business.website&&<a className="theatre-source" href={business.website} target="_blank" rel="noreferrer">Check cinema's show listings ↗</a>}
    </section>
    <section className="venue-panel theatre-section" aria-labelledby="cinema-facilities-title">
      <h2 id="cinema-facilities-title">Facilities</h2>
      <div className="theatre-facilities">
        {screen&&<div className="theatre-facility"><strong>Screen</strong><span>{screen}</span></div>}
        {Object.entries(THEATRE_FACILITIES).map(([key,label])=><div className="theatre-facility" key={key}><strong>{label}</strong><span>{facilities[key]||'Not confirmed'}</span></div>)}
      </div>
    </section>
    <section className="venue-panel theatre-section" aria-labelledby="upcoming-movies-title">
      <h2 id="upcoming-movies-title">Upcoming movies</h2>
      {upcoming.length?upcoming.map((m,i)=><article className="theatre-movie" key={m.title+'-'+i}><MovieInfo movie={m}/><p className="small muted">From {dateLabel(m.releaseDate)}</p></article>):<p className="small muted">No upcoming movies confirmed yet.</p>}
    </section>
  </div>;
}
