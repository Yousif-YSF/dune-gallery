// Test the bundled HTML in a Node VM, with actual image codecs, a minimal
// DOM stand-in and a separate ZIP reader. Never calls a remote service.
// Test dependencies only: @napi-rs/canvas and jszip.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {createCanvas,loadImage, Image}=require('@napi-rs/canvas');
const JSZip=require('jszip');
const dir=path.resolve(__dirname,'..','..');
const html=fs.readFileSync(path.join(dir,'Dune-Gallery.html'),'utf8');
const script=html.match(/<script>([\s\S]+?)<\/script>/)[1];
const ids={},save=new Map(),blobs=new Map();
let counter=0;
class El{
  constructor(type){
    this.type=type; this.children=[]; this.attributes={}; this.disabled=false;
    this.styles=new Set();
    this.classList={toggle:(k,v)=>v?this.styles.add(k):this.styles.delete(k),contains:k=>this.styles.has(k)};
  }
  setAttribute(k,v){this.attributes[k]=v;}
  append(x){this.children.push(x);}
  appendChild(x){this.append(x);}
  querySelector(){return this.sub ||=new El('img');}
  click(){
    assert(!this.disabled,'disabled button');
    if (this.type==='a') save.set(this.download,blobs.get(this.href));
    else this.onclick({detail:1});
  }
  setPointerCapture(){}
  remove(){}
  focus(){}
  close(){this.open=false;}
  showModal(){this.open=true;}
}
for (const [,tag,id] of html.matchAll(/<(\w+)[^>]*?\sid="([^"]+)"/g)) {
  assert(!ids[id],'duplicate ID '+id);ids[id]=new El(tag);
}
ids.quality.value='86';ids.detail.checked=true;
const dots=Array.from({length:5},()=>new El('span'));
const document={body:new El('body'),getElementById(id){assert(ids[id],id);return ids[id];},
  createElement:t=>t==='canvas'?createCanvas(408,480):new El(t),
  querySelectorAll:s=>s.startsWith('.points')?dots:Object.values(ids).filter(x=>['button','input'].includes(x.type)),
  querySelector:()=>new El('div')
};
const win={};
const localURLs={createObjectURL(blob){const u='blob:local'+counter++;blobs.set(u,blob);return u;},revokeObjectURL(u){blobs.delete(u);}};
class LocalImage extends Image {
  set src(url){super.src=blobs.get(url)?.image || url;}
}
const sandbox={document,window:win,TextEncoder,URL:localURLs,Image:LocalImage,navigator:{},atob,Blob,File,
 performance,console,setTimeout(){},clearTimeout(){}};
const pause=()=>new Promise(r=>setTimeout(r,10));
async function ready(){
 for (let i=0;i<350;i++) {if(!ids.all.disabled)return;await pause();}
 throw new Error('timeout '+ids.toast.textContent);
}
function checkPage(file,hasZoom){
 const def=vm.runInNewContext('('+file.replace('export default','').trim().replace(/;$/,'')+')');
 const page={...def,...def.data};
 assert.equal(page.hasDetails,hasZoom);
 for(const d of ['left','right','up','down']){
   const step=(d==='left'||d==='up')?1:-1;
   for(let i=0;i<5;i++){
     const previous=page.current;
     assert.equal(page.photo,'/common/p'+(previous+1)+'.jpg');
     if(hasZoom) {
       page.toggleZoom();assert.equal(page.photo,'/common/z'+(previous+1)+'.jpg');
       page.toggleZoom();assert.equal(page.photo,'/common/p'+(previous+1)+'.jpg');
       page.toggleZoom();
     }
     page.swiped({direction:d});
     assert.equal(page.current,(previous+5+step)%5);
     assert.equal(page.zoomed,false);
   }
   assert.equal(page.current,0);
 }
 page.swiped({direction:'none'});page.swiped(null);assert.equal(page.current,0);
 if(!hasZoom){page.toggleZoom();assert.equal(page.current,1);}
}
async function archive(name){
 const raw=Buffer.from(await save.get(name).arrayBuffer());
 if(process.env.WRITE_SAMPLES && !fs.existsSync(path.join(process.env.WRITE_SAMPLES,name)))fs.writeFileSync(path.join(process.env.WRITE_SAMPLES,name),raw);
 return JSZip.loadAsync(raw,{checkCRC32:true});
}
async function validatePhoto(jpeg){
 const im=await loadImage(jpeg);
 assert.deepEqual([im.width,im.height],[408,480]);
 assert.equal(jpeg[0],255);assert.equal(jpeg[1],216);
 assert(!jpeg.includes(Buffer.from('Exif\0\0')),'metadata present');
}
async function test(){
 vm.runInNewContext(script,sandbox);await ready();
 const slots=ids.slots.children;
 assert.equal(slots.length,5);
 const original=ids.photo.src,initial=ids.total.textContent;
 assert(new Set(slots.map(node=>node.sub.src)).size===5);
 ids.all.click();ids.one.click();ids.project.click();ids.albumFile.click();
 const player=await save.get('My-Dune-Gallery.html').text();
 assert.equal((player.match(/data:image\/jpeg;base64,/g)||[]).length,10);
 assert(!player.includes('/* PICTURES */'));assert(!player.includes('Dunes at dusk'));
 const playerEls={};
 for (const [,tag,id] of player.matchAll(/<(\w+)[^>]*?\sid="([^"]+)"/g)) playerEls[id]=new El(tag);
 vm.runInNewContext(player.match(/<script>([\s\S]+?)<\/script>/)[1],{document:{getElementById:id=>playerEls[id]},window:{},performance});
 assert.equal(playerEls.image.src,original);
 playerEls.zoom.click();assert.notEqual(playerEls.image.src,original);
 playerEls.prev.click();assert.equal(playerEls.count.textContent,'5 / 5');
 playerEls.next.click();assert.equal(playerEls.image.src,original);
 console.log('PASS – reopened offline viewer, 10 images, zoom and wrap');
 const five=await archive('Dune-Photos.zip');
 assert.equal(Object.keys(five.files).length,5);
 const single=Buffer.from(await save.get('Dune-1.jpg').arrayBuffer());
 assert(single.equals(await five.file('Dune-1.jpg').async('nodebuffer')));
 const root='entry/src/main/js/default/';
 for(const detailed of [true,false]){
  if(!detailed){ids.detail.checked=false;ids.project.click();}
  const watch=await archive('Dune-Watch-Source.zip');
  assert.equal(Object.keys(watch.files).length,detailed?15:10);
  checkPage(await watch.file(root+'pages/index/index.js').async('string'),detailed);
  for(let i=1;i<=5;i++){
    const normal=await five.file('Dune-'+i+'.jpg').async('nodebuffer');
    await validatePhoto(normal);
    assert(normal.equals(await watch.file(root+'common/p'+i+'.jpg').async('nodebuffer')));
    if(detailed){
      const zoom=await watch.file(root+'common/z'+i+'.jpg').async('nodebuffer');
      assert(!zoom.equals(normal));await validatePhoto(zoom);
    }
  }
 }
 console.log('PASS – 5 sample JPEGs, individual download, both watch exports, CRC and dimensions');
 console.log('PASS – both watch scripts, wrap in four directions, tap and zoom reset');
 ids.screen.click();assert.notEqual(ids.photo.src,original);
 ids.screen.click();assert.equal(ids.photo.src,original);
 ids.prev.click();assert(ids.filename.textContent.startsWith('5 / 5'));
 ids.next.click();assert.equal(ids.photo.src,original);
 ids.expand.click();assert(document.body.styles.has('viewer'));
 ids.closeViewer.click();assert(!document.body.styles.has('viewer'));
 ids.screen.onpointerdown({isPrimary:true,button:0,pointerId:7,clientX:70,clientY:55});
 ids.screen.onpointerup({pointerId:7,clientX:10,clientY:52});
 assert(ids.filename.textContent.startsWith('2 / 5'));
 slots[0].click();ids.fit.click();assert(ids.focus.disabled);assert.notEqual(ids.photo.src,original);
 ids.fill.click();assert.equal(ids.photo.src,original);
 ids.rotate.click();assert.notEqual(ids.photo.src,original);
 ids.reset.click();assert.equal(ids.photo.src,original);
 ids.focus.oninput({target:{value:'3'}});assert.notEqual(ids.photo.src,original);
 ids.reset.click();ids.quality.value=42;ids.quality.oninput();
 assert(parseFloat(initial)>parseFloat(ids.total.textContent));
 ids.quality.value=86;ids.quality.oninput();assert.equal(ids.photo.src,original);
 ids.clockToggle.checked=true;ids.clockToggle.onchange();assert(!ids.clock.hidden);assert.equal(ids.photo.src,original);
 ids.swap.click();assert.equal(slots[1].sub.src,original);
 console.log('PASS – pointer swipe, wrap, 2×, viewer, position, rotate, reset, quality, clock, reorder');
 const f={type:'image/jpeg',name:'local.jpg',size:single.length,image:single};
 const upload=async files=>{ids.files.onchange({target:{files}});await ready();};
 await upload(Array(6).fill(f));assert(ids.toast.textContent.includes('five photos'));
 await upload([f,{type:'text/plain'}]);assert.equal(ids.photo.src,original);
 await upload([{...f,size:34*1024*1024}]);assert.equal(ids.photo.src,original);
 slots[4].click();
 const c=createCanvas(200,600);c.getContext('2d').fillRect(0,0,200,600);
 await upload([f,{...f,name:'vertical.png',type:'image/png',image:c.toBuffer('image/png')},
    {...f,name:'test.webp',type:'image/webp',image:c.toBuffer('image/webp')}]);
 assert(ids.filename.textContent.includes('local.jpg'));
 ids.next.click();assert(ids.filename.textContent.includes('vertical.png'));assert.equal(ids.focusLabel.textContent,'Vertical');
 ids.next.click();assert(ids.filename.textContent.includes('test.webp'));
 console.log('PASS – sample JPEG, PNG and WebP import, wrap, type/count/size validation, no partial commit on invalid file');
}
test().catch(err=>{console.error(err);process.exitCode=1;});
