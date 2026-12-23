import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

// Deploy preview only: a standalone same-origin iframe for checking actual
// responsive widths in the browser. Never emitted in production builds.
const responsiveQA = {
  name:'atti-responsive-qa',
  generateBundle(){
    if(process.env.CONTEXT==='deploy-preview'){
      this.emitFile({type:'asset',fileName:'__qa-layout.html',source:readFileSync(new URL('./qa/responsive.html',import.meta.url),'utf8')});
    }
  }
};
// Inject an immutable build identifier and exact entry dependencies in the
// worker. Dynamic route/map chunks are cached only after use.
const pwaShell = {
 name:'atti-pwa-shell',apply:'build',enforce:'post',
 writeBundle(options,bundle){
   const dir=options.dir||'dist';
   const files=new Set();
   const visit=name=>{
     if(files.has(name))return;
     const item=bundle[name];if(!item)return;
     files.add(name);
     if(item.type==='chunk'){
       for(const dep of item.imports)visit(dep);
       for(const css of item.viteMetadata?.importedCss||[])files.add(css);
     }
   };
   for(const item of Object.values(bundle))if(item.type==='chunk'&&item.isEntry)visit(item.fileName);
   const worker=readFileSync(resolve('public/sw.js'),'utf8');
   const hash=createHash('sha256').update(Object.keys(bundle).sort().join('|')).update(worker);
   for(const path of readdirSync(resolve('public'),{recursive:true}).sort()){
     try{hash.update(String(path)).update(readFileSync(resolve('public',String(path))))}catch{}
   }
   const result=worker.replace('__ATTI_BUILD_ID__',hash.digest('hex').slice(0,16))
     .replace('/*__ATTI_SHELL_FILES__*/ []',JSON.stringify([...files].map(f=>'/'+f).sort()));
   writeFileSync(resolve(dir,'sw.js'),result);
 }
};
export default defineConfig({ plugins: [react(), responsiveQA, pwaShell] });

