import {repairCabin,smoothReference} from './sketch-cabin.mjs?v=75';
import {scanSource,readings} from './sketch-ocr.mjs?v=74';
import {cleanDrawing} from './sketch-clean.mjs?v=75';
import {drawingSize} from './sketch-size.mjs?v=75';
import {inferBody} from './sketch-body.mjs?v=71';
import {batchEditor} from './sketch-batch.mjs?v=68';
import {sheetEditor} from './sketch-sheet.mjs?v=67';
import {sample,trace,sampleGlass} from './sketch-shell.mjs?v=75';
import {traceView} from './sketch-views.mjs?v=73';
export function editor(update,orient,showView){
 const el=id=>document.getElementById(id);
 const canvas=el('outline'),ctx=canvas.getContext('2d');
 const profile=Array.from({length:65},(_,i)=>{
  const t=i*24/64,j=Math.floor(t);
  return sample[j]+((sample[j+1]??sample[j])-sample[j])*(t-j);
 });
 const initial=profile.slice();profile.glazing=sampleGlass;profile.lamps=[];
 function draw(){
  ctx.clearRect(0,0,600,204);
  ctx.beginPath();
  profile.forEach((v,i)=>ctx.lineTo(20+i*560/64,183-160*v));
  ctx.strokeStyle='#99ccff';ctx.lineWidth=5;ctx.lineJoin='round';ctx.stroke();
  ctx.lineTo(580,183);ctx.lineTo(20,183);
  ctx.fillStyle='#3679ee55';ctx.fill();
  const panes=new Map();
  for(const p of profile.glazing||[]){
   if(!panes.has(p[3]))panes.set(p[3],[]);
   panes.get(p[3]).push(p);
  }
  for(const glass of panes.values()){
   ctx.save();ctx.beginPath();
   for(const [u,top] of glass)ctx.lineTo(20+560*u,183-160*top);
   for(const [u,,bottom] of [...glass].reverse())ctx.lineTo(20+560*u,183-160*bottom);
   ctx.closePath();ctx.fillStyle='#101c2f';ctx.fill();
   ctx.lineWidth=1.5;ctx.strokeStyle='#84b9f2';ctx.stroke();ctx.restore();
  }
  profile.lamps.forEach((lamp,i)=>{
   if(!lamp)return;
   const vertex=(u,v)=>{
    const [d,h]=lamp.vertical?[v,u]:[u,v];
    ctx.lineTo(20+560*(i?1-d:d),183-160*h);
   };
   ctx.beginPath();
   for(const [u,v] of lamp.lines)vertex(u,v);
   for(const [u,,v] of [...lamp.lines].reverse())vertex(u,v);
   ctx.closePath();ctx.fillStyle='#e8f1fc';ctx.fill();
  });
  for(const x of [134,466]){
   ctx.beginPath();ctx.arc(x,153,41,0,2*Math.PI);ctx.fillStyle='#141920';ctx.fill();
   ctx.lineWidth=3;ctx.strokeStyle='#839bb7';ctx.stroke();
   ctx.beginPath();ctx.arc(x,153,16,0,2*Math.PI);ctx.stroke();
  }
 }
 let timer,last,left=true;
 const local=location.origin==='http://127.0.0.1:8980';
 const toggle=el('hybrid-mode'),info=el('hybrid-info');
 el('hybrid-tools').hidden=!local;
 let side;
 const detail=el('detail-mode');
 const fields=['Length','Width','Height','Wheelbase'].map(name=>{
  const label=document.createElement('label');
  label.textContent=name;
  const input=document.createElement('input');
  input.type='number';input.min=1;input.step='any';input.style.cssText='display:block;width:100%;margin-top:3px';
  label.append(input);el('drawing-size').append(label);return input;
 });
 const activeScans=new Map(),status=el('scan-status');
 let generation=0,scanTimer;
 function cancelScan(){
  generation++;clearTimeout(scanTimer);status.textContent='';
 }
 fields.forEach(input=>input.addEventListener('input',cancelScan));
 el('controls').addEventListener('input',cancelScan);
 function scan(){
  cancelScan();
  if(!activeScans.size)return;
  const token=generation;
  status.textContent='Reading drawing dimensions…';
  scanTimer=setTimeout(async()=>{
   const distinct=new Set([...activeScans.values()].map(s=>s.task));
   const groups=await Promise.all([...distinct].map(async task=>{
    const entries=[...activeScans].filter(([,s])=>s.task===task);
    const lines=await task;
    if(entries.length===1)return [{kind:entries[0][0],lines}];
    const groups=[{kind:'labels',lines}];
    for(const [kind,{crop:[x,y,w,h]}] of entries){
     // Associate unlabelled figures with the nearest view's margins.
     const relative=(lines||[]).map(line=>({...line,x:(line.x-x)/w,y:(line.y-y)/h}));
     groups.push({kind,lines:relative.filter(l=>l.x>-.24&&l.x<1.24&&l.y>-.15&&l.y<1.45)});
    }
    return groups;
   }));
   if(token!==generation)return;
   const numbers=readings(groups.flat());
   if(!numbers.some(Boolean)){
    status.textContent=groups.flat().some(g=>!g.lines)?'Text reader unavailable. Using estimated sizes.':'No clear dimensions found. Using estimated sizes.';
    return;
   }
   fields.forEach((field,i)=>field.value=numbers[i]||'');
   el('measurements').open=true;
   resize(false);
   status.textContent='Dimensions detected. Check the values below.';
   change();
  },80);
 }
 function resize(clear=true){
  if(clear)fields.forEach(i=>i.value='');
  const mm=fields.map(i=>i.valueAsNumber>0?i.valueAsNumber:0);
  // Without a printed wheelbase, scale a full-size length to the estimated
  // chassis span. Never interpret a 4,600 mm car as a 4,600 mm shell.
  let estimated=false;
  if(!mm[3]&&mm.some(n=>n>800)){
   const base=drawingSize(side,profile.views);
   const i=mm.findIndex(n=>n>800);
   mm[3]=mm[i]*209.4/base[i];estimated=true;
  }
  const [l,w,h]=drawingSize(side,profile.views,mm);
  orient(left,l,h,w);
  el('size-source').textContent=estimated?'Wheelbase missing. Scale estimated from the drawing.':mm.some(Boolean)?'Entered sizes fitted to slider limits.':side?.axles?'Estimated from wheel spacing and outlines.':'Estimated from view proportions and chassis limits.';
 }
 el('apply-size').onclick=()=>{cancelScan();resize(false);change()};
 detail.onchange=()=>{profile.details=detail.checked&&!!(side||profile.views.top||profile.views.front||profile.views.rear);change()};
 profile.details=false;
 let ink,corners,version=0,analysisTimer;
 function analyze(){
  profile.details=detail.checked&&!!(side||profile.views.top||profile.views.front||profile.views.rear);
  if(side?.repaired)profile.views.repaired=true;else delete profile.views.repaired;
  el('cabin-note').hidden=!side?.repaired;
  if(!ink)profile.glazing=['front','rear','top'].some(k=>profile.views[k])?null:sampleGlass;
  if(!local)return;
  const id=++version;
  clearTimeout(analysisTimer);
  delete profile.views.cabin;delete profile.views.body;
  if(!toggle.checked){info.textContent='Original outline tracing';return}
  if(!ink&&!Object.keys(profile.views).length){info.textContent='Add sketches to estimate the body and lights.';return}
  info.textContent='Analyzing body contours and lights…';
  analysisTimer=setTimeout(async()=>{
   try{
    const result=await inferBody(profile,ink,left,corners);
    if(id!==version)return;
    profile.views.body=result;
    if(result.landmarks)profile.views.cabin=result.landmarks;
    const found=Object.values(result.lights).some(Boolean)||profile.lamps.some(Boolean)||profile.views.front?.lamps||profile.views.rear?.lamps;
    info.textContent=found?'Local model applied. Check the traced details.':'Local model applied. No clear lamp outlines found.';
    draw();update();
   }catch{
    if(id===version)info.textContent='Local model unavailable. Using outline tracing.';
   }
  },220);
 }
 toggle.onchange=()=>{analyze();change()};
 function change(){draw();clearTimeout(timer);timer=setTimeout(update,200)}
 function edit(e){
  const r=canvas.getBoundingClientRect(),x=Math.max(0,Math.min(64,Math.round(((e.clientX-r.left)/r.width*600-20)*64/560)));
  const y=Math.max(.16,Math.min(1,(183-(e.clientY-r.top)/r.height*204)/160));
  const [a,b]=last??[x,y];
  for(let j=Math.min(a,x);j<=Math.max(a,x);j++)profile[j]=x===a?y:b+(y-b)*(j-a)/(x-a);
  last=[x,y];analyze();change();
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=null;edit(e)};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))edit(e)};
 el('flip').onclick=()=>{left=!left;orient(left);analyze();change()};
 function restoreSide(){
  left=true;side=null;profile.glazing=sampleGlass;profile.lamps=[];
  profile.splice(0,65,...initial);ink=null;analyze();
 }
 el('example').onclick=()=>{
  for(const reset of resets)reset();
  el('reset').click();el('sketch-error').textContent='';change();
 };
 profile.views={};
 const resets=[],handlers={};
 async function readImage(file){
  return createImageBitmap(file);
 }
 function traceCrop(kind,img,[x,y,w,h],dark=false){
  const work=document.createElement('canvas'),scale=900/Math.max(w,h);
  work.width=Math.round(w*scale);work.height=Math.round(h*scale);
  const c=work.getContext('2d');c.fillStyle='white';c.fillRect(0,0,work.width,work.height);
  c.drawImage(img,x,y,w,h,0,0,work.width,work.height);
  const data=c.getImageData(0,0,work.width,work.height);
  if(dark){
   // Trace pale blueprint lines as dark ink, retaining colored lamp marks.
   const pixels=data.data;
   for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(r>120&&r>b*1.5&&r>g*.9)continue;
    pixels[i]=pixels[i+1]=pixels[i+2]=255-Math.round(.3*r+.59*g+.11*b);
   }
  }
  cleanDrawing(data,kind);
  const result=kind==='side'?trace(data):traceView(data,kind);
  if(kind==='side')repairCabin(result,data,w<260);
  else if(Math.max(w,h)<300)smoothReference(result,kind);
  result.scan={task:scanSource(img),crop:[x/img.width,y/img.height,w/img.width,h/img.height]};
  return {kind,result,work};
 }
 // Share the picker and drop path so validation, cancellation and tracing agree.
 const uploads=new Map();
 let busy=false;
 function register(input,button,load){
  input.multiple=true;
  async function accept(list){
   if(busy||button.disabled||!list.length)return;
   const files=Array.from(list),error=el('sketch-error');
   if(files.length!==1&&files.length!==4){
    error.textContent='Choose one image or four separate views.';
    return;
   }
   if(files.some(file=>!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)){
    error.textContent='Use a PNG, JPG or WebP up to 12 MB.';
    return;
   }
   if(files.length===1){load(files[0]);return}
   error.textContent='';busy=true;
   el('references').setAttribute('inert','');
   try{await loadBatch(files)}
   catch{error.textContent='Could not read all four drawings. Check for blank or damaged files.'}
   finally{busy=false;el('references').removeAttribute('inert')}
  }
  uploads.set(button,accept);
  button.onclick=()=>input.click();
  input.onchange=()=>{accept(input.files);input.value=''};
 }
 let active;
 function highlight(button){
  if(active===button)return;
  active?.classList.remove('drag-over');
  active=button;active?.classList.add('drag-over');
 }
 // Prevent a missed file drop from navigating away from unsaved work.
 function handleDrag(e){
  if(!e.dataTransfer?.types.includes('Files'))return;
  e.preventDefault();
  const target=e.target.closest?.('button');
  const batch=e.dataTransfer.items.length===4&&e.target.closest?.('#references');
  const button=batch?el('pick-sheet'):target;
  const valid=uploads.has(button)&&!button.disabled&&!busy&&!document.querySelector('dialog[open]');
  if(e.type==='drop'){
   highlight(null);
   if(valid)uploads.get(button)(e.dataTransfer.files);
  }else{
   e.dataTransfer.dropEffect=valid?'copy':'none';
   highlight(valid?button:null);
  }
 }
 for(const type of ['dragenter','dragover','drop'])window.addEventListener(type,handleDrag);
 window.addEventListener('dragleave',e=>{if(!e.relatedTarget)highlight(null)});
 window.addEventListener('dragend',()=>highlight(null));
 function bind(input,button,kind,apply){
  let generation=0;
  register(input,button,async file=>{
   const id=++generation;
   el('sketch-error').textContent='';button.disabled=true;
   try{
    const img=await readImage(file);
    try{
     if(id!==generation)return;
     const {result,work}=traceCrop(kind,img,[0,0,img.width,img.height]);
     apply(result,work);
    }finally{img.close()}
    change();
   }catch{
    el('sketch-error').textContent=kind!=='side'?'Use a clear outline on a light background. Keep the whole car in view.':'Try a clear dark outline on white paper, cropped to the car. PNG, JPG or WebP up to 12 MB.';
   }finally{if(id===generation)button.disabled=false}
  });
  return ()=>{generation++;button.disabled=false};
 }
 for(const kind of ['front','rear','side','top']){
  const card=document.createElement('div');card.className='ref';
  const title=kind[0].toUpperCase()+kind.slice(1);
  card.innerHTML=`<button id="pick-${kind}"><b aria-hidden="true">+</b><canvas hidden></canvas><span>${title}</span></button>
   <input id="drawing-${kind}" type="file" accept="image/png,image/jpeg,image/webp" hidden>
   <button class="clear" aria-label="Remove ${kind} view" hidden>×</button>`;
  el('view-grid').append(card);
  const pick=card.firstElementChild,thumb=card.querySelector('canvas'),clear=card.lastElementChild;
  handlers[kind]=(result,source)=>{
   if(kind==='side'){
    left=result.left;side=result;
    profile.glazing=result.glazing;profile.lamps=result.lamps;profile.splice(0,65,...result.profile);ink=result.ink;corners=result.corners;
   }else profile.views[kind]=result;
   activeScans.set(kind,result.scan);resize();scan();
   analyze();
   thumb.width=source.width;thumb.height=source.height;
   thumb.getContext('2d').drawImage(source,0,0);
   thumb.style.transform='';thumb.hidden=clear.hidden=false;
   pick.classList.add('loaded');pick.querySelector('b').hidden=true;
   if(kind==='top')el('turn-plan').hidden=false;
   if(kind!=='side')showView(kind);
  };
  const cancel=bind(el('drawing-'+kind),pick,kind,handlers[kind]);
  function remove(){
   cancel();
   if(kind==='side')restoreSide();else{delete profile.views[kind];analyze()}
   activeScans.delete(kind);resize();scan();
   thumb.width=1;thumb.hidden=clear.hidden=true;
   pick.classList.remove('loaded');pick.querySelector('b').hidden=false;
   if(kind==='top')el('turn-plan').hidden=true;
  }
  resets.push(remove);
  clear.onclick=()=>{remove();el('sketch-error').textContent='';if(kind!=='side')showView(kind);change()};
  if(kind==='top')el('turn-plan').onclick=()=>{
   const plan=profile.views.top;plan.flip=!plan.flip;
   thumb.style.transform=plan.flip?'rotate(180deg)':'';
   showView('top');change();
  };
 }
 function commit(results){
  for(const reset of resets)reset();
  for(const {kind,result,work} of results)handlers[kind](result,work);
  resize();el('reset').click();draw();
 }
 const loadBatch=batchEditor(readImage,traceCrop,commit);
 sheetEditor(register,readImage,traceCrop,commit);
 draw();return profile;
}
