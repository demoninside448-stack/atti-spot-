import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const origin='https://atti.test', events={}, stores=new Map();
const key=r=>new URL(typeof r==='string'?r:r.url,origin).href;
const request=(path,mode='cors')=>({url:key(path),method:'GET',mode});
class Req {constructor(path){this.url=key(path);this.method='GET'}}
let online=true, calls=0, claimed=false;
const fetch=async r=>{calls++;if(!online)throw Error('offline');return new Response(key(r),{headers:{'content-type':key(r).includes('/assets/')?'application/javascript':'text/html'}})};
const caches={async keys(){return [...stores.keys()]},async delete(n){return stores.delete(n)},async open(n){if(!stores.has(n))stores.set(n,new Map());const map=stores.get(n);return {async add(r){map.set(key(r),await fetch(r))},async addAll(rs){for(const r of rs)await this.add(r)},async match(r){return map.get(key(r))?.clone()},async put(r,res){map.set(key(r),res.clone())},async keys(){return [...map.keys()]},async delete(r){return map.delete(key(r))}}}};
const self={location:{origin},clients:{async claim(){claimed=true}},addEventListener(type,fn){events[type]=fn}};
vm.runInNewContext(readFileSync('dist/sw.js','utf8'),{self,caches,Request:Req,Response,URL,fetch,console});
async function lifecycle(type){let p;events[type]({waitUntil(x){p=x}});await p;}
function serve(r){let p;events.fetch({request:r,respondWith(x){p=x}});return p;}
await caches.open('atti-spot-shell-old');await caches.open('other-app');
await lifecycle('install');await lifecycle('activate');
assert(claimed);assert(!(await caches.keys()).includes('atti-spot-shell-old'));assert((await caches.keys()).includes('other-app'));
assert.equal(await (await serve(request('/','navigate'))).text(),origin+'/');
await serve(request('/assets/sample.js'));const before=calls;
online=false;
assert.equal(await (await serve(request('/','navigate'))).text(),origin+'/');
assert.equal(await (await serve(request('/assets/sample.js'))).text(),origin+'/assets/sample.js');
assert.equal(calls,before+1);
assert.equal(serve(request('https://third-party.test/image.png')),undefined);
assert.equal(serve(request('/api/business')),undefined);
console.log('PASS: install, old cache cleanup, fresh navigation, offline shell, asset cache hit, external/API bypass');
