(function(){
'use strict';
const $ = id => document.getElementById(id);
const W=408, H=480, size=5, root='entry/src/main/js/default/';
const sampleNames=['Dunes at dusk','Coral lagoon','Old town','Hajar sunset','Wadi pool'];
let active=0, zoom=false, busy=true, toastTimer, down=null, suppressClick=0;
const album=[], slots=[];
const canvas=document.createElement('canvas');
canvas.width=W; canvas.height=H;
const ctx=canvas.getContext('2d',{alpha:false});
const fmt=n=>(n/1024).toFixed(1)+' KB';
function note(s){
  $('toast').textContent=s; $('toast').hidden=false;
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').hidden=true,5400);
}
function setBusy(b) {
  busy=b;
  for (const btn of document.querySelectorAll('button,input')) btn.disabled=b;
  if (!b && album.length) draw();
}
function photoRecord(src,name){
  return {src,name,fill:true,pos:50,turn:0};
}
function drawImage(item,scale){
  const {src,turn,fill,pos}=item;
  const w=turn%2 ? src.height : src.width;
  const h=turn%2 ? src.width : src.height;
  const k=(fill?Math.max:Math.min)(W/w,H/h)*scale;
  // Preserve the chosen focal point in the 2x view.
  const fx=fill && W/w<H/h ? pos/100 : .5;
  const fy=fill && W/w>H/h ? pos/100 : .5;
  const x=(W-w*k)*fx, y=(H-h*k)*fy;
  ctx.save();
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.translate(x+w*k/2,y+h*k/2);ctx.rotate(turn*Math.PI/2);
  ctx.drawImage(src,-src.width*k/2,-src.height*k/2,src.width*k,src.height*k);
  ctx.restore();
  return canvas.toDataURL('image/jpeg',Number($('quality').value)/100);
}
function binary(uri){
  const raw=atob(uri.slice(uri.indexOf(',')+1));
  return Uint8Array.from(raw,s=>s.charCodeAt(0));
}
function prepare(i){
  const item=album[i];
  item.normal=drawImage(item,1); item.bytes=binary(item.normal);
  item.close=null;
  slots[i].querySelector('img').src=item.normal;
  slots[i].setAttribute('aria-label','Photo '+(i+1)+', '+item.name);
}
function draw(){
  const item=album[active];
  if(zoom && !item.close) item.close=drawImage(item,2);
  $('photo').src=zoom ? item.close : item.normal;
  $('photo').alt=item.name;
  $('screen').classList.toggle('large',zoom);
  $('screen').setAttribute('aria-pressed',String(zoom));
  $('clock').hidden=!$('clockToggle').checked;
  $('gesture').textContent=zoom?'2× detail · Tap to return':'Swipe to browse · Tap for 2×';
  slots.forEach((s,i)=>s.setAttribute('aria-pressed',String(active===i)));
  document.querySelectorAll('.points span').forEach((s,i)=>s.classList.toggle('selected',i===active));
  $('filename').textContent=(active+1)+' / 5   ·   '+item.name;
  $('singleSize').textContent=fmt(item.bytes.length);
  $('total').textContent=fmt(album.reduce((s,t)=>s+t.bytes.length,0));
  $('fill').setAttribute('aria-pressed',String(item.fill));
  $('fit').setAttribute('aria-pressed',String(!item.fill));
  const ratio=item.turn%2?item.src.height/item.src.width:item.src.width/item.src.height;
  $('focus').disabled=!item.fill || Math.abs(ratio-W/H)<.0001;
  $('focusLabel').textContent=$('focus').disabled?'Position':ratio>W/H?'Horizontal':'Vertical';
  $('focus').value=item.pos;
  $('fValue').textContent=$('focus').disabled?'Auto':item.pos+'%';
  $('qValue').textContent=$('quality').value+'%';
  $('swap').textContent=active===4?'Swap with first':'Move right →';
  $('share').hidden=!canShare();
}
function select(i){
  if(busy)return;
  active=(i+size)%size;zoom=false;draw();
}
function adjust(o){
  Object.assign(album[active],o); prepare(active); draw();
}
function toggle(){
  if(!busy){zoom=!zoom; draw();}
}
function toggleViewer(on) {
  document.body.classList.toggle('viewer',on);
  $('expand').setAttribute('aria-expanded',String(on));
  for(const q of ['header','.right','footer','.byline','#sim']) document.querySelector(q).inert=on;
  (on?$('screen'):$('expand')).focus({preventScroll:true});
}
function loadImage(url) {
  return new Promise((resolve,reject)=>{
    const im=new Image(); im.onload=()=>resolve(im);
    im.onerror=()=>reject(new Error('Cannot read that image. Choose JPEG, PNG or WebP.'));
    im.src=url;
  });
}
async function decode(file) {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>32*1024*1024)
    throw new Error('Choose JPEG, PNG or WebP files up to 32 MB each.');
  const url=URL.createObjectURL(file);
  try {
    const im=await loadImage(url);
    const c=document.createElement('canvas');
    const k=Math.min(1,1920/Math.max(im.naturalWidth,im.naturalHeight));
    c.width=Math.max(1,Math.round(im.naturalWidth*k)); c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const g=c.getContext('2d');g.imageSmoothingQuality='high';
    g.drawImage(im,0,0,c.width,c.height);
    return photoRecord(c,file.name);
  } finally { URL.revokeObjectURL(url); }
}
async function replace(files){
  if(!files.length || busy)return;
  if(files.length>5){note('Choose no more than five photos. Your album is unchanged.');return;}
  const temp=[];setBusy(true);
  try{
    for(const file of files) temp.push(await decode(file));
    temp.forEach((item,j)=>{
      const i=(active+j)%size;
      album[i]=item; prepare(i);
    });
    zoom=false;
    note(temp.length===1?'Replaced photo '+(active+1):'Replaced '+temp.length+' photos');
  }catch(e){note(e.message);}
  finally{setBusy(false);}
}

// Plain ZIP, stored entries. JPEGs already use compression. No external scripts.
const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
  return n>>>0;
});
function crc(bytes) {
  let c=0xffffffff;
  for(const b of bytes)c=(c>>>8)^crcTable[(c^b)&255];
  return (c^0xffffffff)>>>0;
}
function u16(n){return [n&255,(n>>>8)&255];}
function u32(n){return [...u16(n),...u16(n>>>16)];}
function zip(entries){
  const body=[],index=[];
  let offset=0, indexLength=0;
  for(const [path,data] of Object.entries(entries)){
    const name=encoder.encode(path), bytes=typeof data==='string'? encoder.encode(data):data;
    const len=u32(bytes.length);
    const meta=[...u16(20),...u16(2048),0,0,0,0,33,0,...u32(crc(bytes)),...len,...len,...u16(name.length),0,0];
    const header=new Uint8Array([80,75,3,4,...meta,...name]);
    body.push(header,bytes);
    const center=new Uint8Array([80,75,1,2,20,0,...meta,...Array(10).fill(0),...u32(offset),...name]);
    index.push(center);indexLength+=center.length;
    offset+=header.length+bytes.length;
  }
  const count=u16(index.length);
  const end=new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,...u32(indexLength),...u32(offset),0,0]);
  return new Blob([...body,...index,end],{type:'application/zip'});
}
function save(blob,name) {
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function jpeg(i) {return new File([album[i].bytes],'Dune-'+(i+1)+'.jpg',{type:'image/jpeg'});}
function canShare(){
  try{return !!navigator.share && !!navigator.canShare && navigator.canShare({files:[jpeg(active)]});}
  catch(_){return false;}
}
function exportPhotos(){
  const map={};
  for(let i=0;i<5;i++) map['Dune-'+(i+1)+'.jpg']=album[i].bytes;
  save(zip(map),'Dune-Photos.zip');
  note('Unzip the five JPEGs and choose them in Huawei Health → Gallery.');
}
function exportProject(){
  const files={...watchFiles};
  const js=root+'pages/index/index.js';
  const detail=$('detail').checked;
  if(!detail) files[js]=files[js].replace('hasDetails: true','hasDetails: false');
  album.forEach((item,i)=>{
    const name=(i+1)+'.jpg';
    files[root+'common/p'+name]=item.bytes;
    if(detail)files[root+'common/z'+name]=binary(item.close||drawImage(item,2));
  });
  save(zip(files),'Dune-Watch-Source.zip');
  note('Open START-HERE.txt inside the archive for the DevEco Studio steps.');
}
async function init(){
  setBusy(true);
  for(let i=0;i<5;i++){
    const btn=document.createElement('button');
    btn.className='thumb';
    btn.innerHTML='<img alt=""><span>0'+(i+1)+'</span>';
    btn.onclick=()=>select(i);
    slots.push(btn);$('slots').append(btn);
    album.push(photoRecord(await loadImage(originals[i]),sampleNames[i]));
    prepare(i);
  }
  $('pick').onclick=()=>$('files').click();
  $('files').onchange=event=>{const files=Array.from(event.target.files); event.target.value=''; replace(files);};
  $('help').onclick=()=>$('guide').showModal();
  $('dismiss').onclick=()=>$('guide').close();
  $('expand').onclick=()=>toggleViewer(true);
  $('closeViewer').onclick=()=>toggleViewer(false);
  $('next').onclick=()=>select(active+1);
  $('prev').onclick=()=>select(active-1);
  $('screen').onclick=e=>{if(e.detail===0 || performance.now()>suppressClick)toggle();};
  $('screen').onpointerdown=e=>{
    if(e.isPrimary && e.button===0){
      down={id:e.pointerId,x:e.clientX,y:e.clientY};
      $('screen').setPointerCapture(e.pointerId);
    }
  };
  $('screen').onpointercancel=()=>{down=null;};
  $('screen').onpointerup=e=>{
    if(!down||down.id!==e.pointerId)return;
    const dx=e.clientX-down.x,dy=e.clientY-down.y; down=null;
    if(Math.abs(dx)>25 && Math.abs(dx)>Math.abs(dy)){
      suppressClick=performance.now()+320;select(active+(dx<0?1:-1));
    }
  };
  $('clockToggle').onchange=draw;
  $('swap').onclick=()=>{
    const b=(active+1)%5;
    [album[active],album[b]]=[album[b],album[active]];
    prepare(active);prepare(b);select(b);
  };
  $('rotate').onclick=()=>adjust({turn:(album[active].turn+1)%4,pos:50});
  $('reset').onclick=()=>{zoom=false;adjust({fill:true,turn:0,pos:50});};
  $('fill').onclick=()=>adjust({fill:true});
  $('fit').onclick=()=>adjust({fill:false,pos:50});
  $('focus').oninput=e=>adjust({pos:Number(e.target.value)});
  $('quality').oninput=()=>{album.forEach((_,i)=>prepare(i));draw();};
  $('one').onclick=()=>save(jpeg(active),jpeg(active).name);
  $('all').onclick=exportPhotos;
  $('project').onclick=exportProject;
  $('albumFile').onclick=()=>{
    const pictures=album.map(item=>[item.normal,item.close||drawImage(item,2)]);
    const output=viewerTemplate.replace('/* PICTURES */',()=>JSON.stringify(pictures));
    save(new Blob([output],{type:'text/html;charset=utf-8'}),'My-Dune-Gallery.html');
    note('This copy contains your five pictures. Keep it private.');
  };
  $('share').onclick=async()=>{
    try{await navigator.share({files:[jpeg(active)]});}
    catch(e){if(e.name!=='AbortError')note('Sharing is unavailable. Use Save current instead.');}
  };
  window.onkeydown=e=>{
    if(busy||$('guide').open||e.target.type==='range'||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='ArrowLeft')select(active-1);
    if(e.key==='ArrowRight')select(active+1);
    if(e.key==='Escape' && document.body.classList.contains('viewer'))toggleViewer(false);
    if(e.key.toLowerCase()==='z')toggle();
  };
  window.ondragover=e=>{e.preventDefault();document.body.classList.add('dragging');};
  window.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('dragging');};
  window.ondrop=e=>{
    e.preventDefault();document.body.classList.remove('dragging');
    if(!$('guide').open)replace(Array.from(e.dataTransfer.files));
  };
  setBusy(false);
}
init().catch(e=>{note('Could not load the album. Open this file in a current browser.');console.error(e);});
})();
