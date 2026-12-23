/* Cache only our immutable build assets and the versioned app shell.
 * No third-party API requests, live location data, map tiles, or user data
 * are stored in the service worker. Network-first navigation stays fresh. */
const BUILD_ID = '__ATTI_BUILD_ID__';
const SHELL_FILES = /*__ATTI_SHELL_FILES__*/ [];
const SHELL_CACHE = 'atti-spot-shell-'+BUILD_ID;
const ASSET_CACHE = 'atti-spot-assets-'+BUILD_ID;
const OFFLINE_URL = '/offline.html';
const MAX_RUNTIME = 120;

self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    try {
      const cache=await caches.open(SHELL_CACHE);
      await cache.add(new Request(OFFLINE_URL,{cache:'reload'}));
      // Exact, generated entry dependencies. The HTTP cache can supply the
      // already-loaded hashed JS/CSS without a second download.
      await cache.addAll([new Request('/',{cache:'reload'}),...SHELL_FILES]);
    } catch(error) {console.warn('Atti Spot offline cache not available:',error);}
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    try {
      const keys=await caches.keys();
      await Promise.all(keys.filter(k=>
        (k.startsWith('atti-spot-offline-')||k.startsWith('atti-spot-shell-')||k.startsWith('atti-spot-assets-'))&&
        k!==SHELL_CACHE&&k!==ASSET_CACHE).map(k=>caches.delete(k)));
    } catch {}
    await self.clients.claim();
  })());
});
async function navigation(request) {
  try {
    const fresh=await fetch(request);
    if(fresh.status<500)return fresh;
  } catch {}
  try {
    const shell=await caches.open(SHELL_CACHE);
    const cached=await shell.match('/')||await shell.match(OFFLINE_URL);
    if(cached)return cached;
  } catch {}
  return new Response('Atti Spot needs an internet connection. Reconnect and try again.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
async function staticAsset(request) {
  try {
    const shell=await caches.open(SHELL_CACHE);
    const cached=await shell.match(request);
    if(cached)return cached;
    const runtime=await caches.open(ASSET_CACHE);
    const hit=await runtime.match(request);
    if(hit)return hit;
    const response=await fetch(request);
    if(response.ok&&response.type!=='opaque'&&!response.headers.get('content-type')?.includes('text/html')){
      try {
        await runtime.put(request,response.clone());
        const keys=await runtime.keys();
        await Promise.all(keys.slice(0,Math.max(0,keys.length-MAX_RUNTIME)).map(k=>runtime.delete(k)));
      }catch{}
    }
    return response;
  } catch {return fetch(request);}
}
self.addEventListener('fetch', event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  if(request.mode==='navigate'&&['/','/index.html'].includes(url.pathname)){
    event.respondWith(navigation(request));return;
  }
  if(url.pathname.startsWith('/assets/')||url.pathname.startsWith('/game-covers/')||url.pathname.startsWith('/icons/'))
    event.respondWith(staticAsset(request));
});
