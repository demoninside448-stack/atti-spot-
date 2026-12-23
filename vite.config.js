import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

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
export default defineConfig({ plugins: [react(), responsiveQA] });
