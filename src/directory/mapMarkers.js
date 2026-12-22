// Marker elements use textContent, never HTML supplied by directory records.
export function shopPin(b){
  const el=document.createElement('div');el.className='venue-map-pin';el.title=b.name;
  const dot=document.createElement('span'); dot.className='venue-map-pin-dot';
  const name=document.createElement('span'); name.className='venue-map-pin-label';name.textContent=b.name;
  el.append(dot,name);return el;
}
export function userPin(){
  const el=document.createElement('span');el.className='atti-gps-dot';el.title='Your location';
  el.setAttribute('role','img');el.setAttribute('aria-label','Your location');return el;
}
