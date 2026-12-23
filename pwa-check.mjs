import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=p=>readFileSync(new URL(p,import.meta.url));
const manifest=JSON.parse(file('./dist/manifest.webmanifest'));
assert.equal(manifest.name,'Atti Spot');
assert.equal(manifest.id,'/');
assert.equal(manifest.scope,'/');
assert.equal(manifest.start_url,'/#/');
assert.equal(manifest.display,'standalone');
assert.equal(manifest.prefer_related_applications,false);
for(const size of [192,512]){
  const icon=manifest.icons.find(i=>i.sizes===size+'x'+size&&i.purpose==='any');
  assert(icon);
  const bytes=file('./dist'+icon.src);
  assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),size);
  assert.equal(bytes.readUInt32BE(20),size);
}
assert(manifest.icons.some(i=>i.purpose==='maskable'));
assert(file('./dist/index.html').toString().includes('rel="manifest"'));
assert(file('./dist/offline.html').toString().includes('window.location.reload()'));
assert(file('./dist/sw.js').toString().includes("request.mode !== 'navigate'"));
console.log('PASS: app manifest, install icons, offline fallback and worker build.');
