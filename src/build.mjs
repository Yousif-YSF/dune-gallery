// Node 20+ creates a single HTML file. No dependencies, network or SDK.
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const txt=p=>readFileSync(p,'utf8');
const watch={};
function collect(dir) {
  for(const name of readdirSync(dir)){
    const f=dir+'/'+name;
    if(statSync(f).isDirectory()) collect(f);
    else if(!f.endsWith('.jpg')) watch[f.slice(6)]=txt(f);
  }
}
collect('watch');
const samples=[1,2,3,4,5].map(n=>'data:image/jpeg;base64,'+readFileSync('samples/'+n+'.jpg').toString('base64'));
const html=txt('studio.html').replace('/* WATCH_SOURCES */',()=>JSON.stringify(watch))
    .replace('/* VIEWER */',()=>JSON.stringify(txt('viewer.html')).replaceAll('<','\\u003c'))
    .replace('/* SAMPLES */',()=>JSON.stringify(samples)).replace('/* STUDIO */',()=>txt('studio.js'));
writeFileSync('../Dune-Gallery.html',html);
