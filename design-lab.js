import {anchoredPreview} from './design-lab-anchors.mjs?v=fit-66';
import {designs,readGlb,measureExterior,previewDocument,packGlb} from './design-lab-model.mjs?v=formula-flow-85';
import {editor} from './sketch-input.mjs?v=79';
import {sketchPreview} from './sketch-shell.mjs?v=80';
designs.sketch={label:'Sketch',file:designs.formula.file,prefix:'Formula_',limits:[[342,430],[194,222],[88,148]]};
designs.m3={label:'M3 Coupe',file:designs.formula.file,prefix:'Formula_',limits:[[382,408],[200,220],[112,120]]};
const requested=new URLSearchParams(location.search).get('car'),key=Object.hasOwn(designs,requested)?requested:'cybertruck',design=designs[key];
const viewer=document.querySelector('#preview'),status=document.querySelector('#status'),mode=document.querySelector('#mode');
document.querySelector('h1').textContent=design.label+' design lab';document.title='SophiRC — '+design.label+' design lab';
document.querySelector('#car-choice').value=key;
document.querySelector('#car-choice').onchange=e=>location.href='./design-lab.html?v=formula-flow-85&car='+e.target.value;
document.querySelector('#back').href='./#'+(key==='track'?'model':key);
viewer.alt=design.label+' live exterior dimension preview';
const downloads={formula:'Formula_Exterior_Only.zip?v=formula-flow-85',cybertruck:'Cybertruck_Exterior_Only.zip?v=cabin-49',track:'Track_Exterior_Only.zip?v=cabin-49',rally:'Rally_Exterior_Only.zip?v=cabin-49'};
const sketch=key==='sketch',study=key==='m3';
document.body.classList.toggle('drawing',sketch);
document.querySelector('#sketch').hidden=!sketch;
document.querySelector('#base-download').hidden=sketch||study;
if(study){
 document.querySelector('#back').href='./design-lab.html?car=sketch';
 document.querySelector('#fit-note').textContent='Two body halves, separate glass, lamp housings, lenses and open grilles. Check fit before gluing.';
 document.querySelector('#intro').textContent='E92 coupe study · Fixed wheel arches and four mounting holes';
 viewer.cameraOrbit='53deg 73deg 105%';
}else if(!sketch){
document.querySelector('#base-download').download=downloads[key].split('_')[0]+' Shell.zip';
document.querySelector('#base-download').href='./assets/'+downloads[key];
}else{
 document.querySelector('#back').href='./';
 document.querySelector('#fit-note').textContent='Concept preview. Width and windows are estimated. The shape adapts to the wheels and posts. Print fit has not been verified.';
}
let profile,left=true;
function orient(facing,length,height,width=200){
 left=facing;
 const orbit=(left?'180':'0')+'deg 90deg 105%';
 document.querySelectorAll('[data-view]')[2].dataset.view=orbit;
 document.querySelector('#camera-view').value='side';
 viewer.cameraOrbit=orbit;
 if(length){
  measure.base=[length,width,height];
  values=[...measure.base];sync();
 }
}
let original,binary,measure,values,timer,currentUrl,anchors,preset;const retired=[];
const axes=['Length','Width','Height'];let controls=[];
function sync(){
 controls.forEach((row,i)=>{
  const min=Math.max(i===0&&sketch&&printSwitch.checked?354:0,Math.round(measure.base[i]));
  if(values[i]<min&&sketch)values[i]=min;
  row.querySelector('.bounds span').textContent=min+' mm';
  row.querySelectorAll('input').forEach(el=>{el.min=min;el.value=values[i].toFixed(0);});
 });
 document.querySelector('#dimension-summary').textContent=values.map(n=>n.toFixed(0)).join(' × ')+' mm';
}
const presetSize=[411,206,129];
function matchesPreset(){return key==='cybertruck'&&values.every((v,i)=>Math.abs(v-presetSize[i])<.01);}
const printSwitch=document.querySelector('#print-mode'),download=document.querySelector('#print-zip'),note=document.querySelector('#print-note');
const printTools=document.querySelector('#print-tools');
printTools.hidden=!(sketch||study);
document.querySelector('#print-switch').hidden=!sketch;
document.querySelector('#print-help').hidden=study;
let worker,packageURL,buildId=0,built=false,solidData;
const motion=document.querySelector('#motion'),amount=document.querySelector('#explode-amount');
const explode=document.querySelector('#explode'),assemble=document.querySelector('#assemble'),pause=document.querySelector('#pause-motion');
const home=document.querySelector('#home-view');
if(study||sketch){
 document.body.classList.add('lab-view');
 document.querySelector('#view-panel').hidden=false;
 const camera=document.querySelector('#camera-view');
 const viewButtons=document.querySelectorAll('[data-view]');
 camera.onchange=()=>{viewer.cameraOrbit=viewButtons[camera.selectedIndex].dataset.view};
 const badge=document.querySelector('.badge');
 document.querySelector('#controls').before(badge);
 mode.add(new Option('Chassis','chassis'));
 home.hidden=false;viewer.setAttribute('max-field-of-view','60deg');viewer.setAttribute('interaction-prompt','none');
 home.onclick=()=>{
  camera.value=study?'front':'side';
  viewer.cameraOrbit=study?'53deg 73deg 105%':(left?'180':'0')+'deg 90deg 105%';
  viewer.cameraTarget='auto auto auto';viewer.fieldOfView='auto';
  if(progress)frameModel(progress);
 };
}
let frame=0,progress=0;
function frameModel(t){
 const lift=mode.value==='full'?Math.min(1,t/.37)*50:0;
 viewer.cameraTarget=lift?'0m '+(45+lift)+'m 0m':'auto auto auto';
 viewer.fieldOfView=(30+17*t)+'deg';
}
function seek(t){
 progress=Math.min(1,Math.max(0,t));
 // Avoid wrapping to the first keyframe at the clip duration.
 viewer.currentTime=Math.min(progress,.99999)*(viewer.duration||1);
 frameModel(progress);
 amount.value=Math.round(progress*100);
 document.querySelector('#explode-percent').textContent=amount.value+'%';
 explode.disabled=progress>=1;assemble.disabled=progress<=0;pause.disabled=!frame;
}
function stop(){cancelAnimationFrame(frame);frame=0;pause.disabled=true}
function run(target){
 stop();
 const start=performance.now(),from=progress;
 const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.max(150,2100*Math.abs(target-from));
 function tick(now){
  const u=Math.min(1,(now-start)/duration);
  if(u===1)stop();else frame=requestAnimationFrame(tick);
  seek(from+(target-from)*u*u*(3-2*u));
 }
 frame=requestAnimationFrame(tick);
}
explode.onclick=()=>run(1);assemble.onclick=()=>run(0);pause.onclick=stop;
amount.oninput=()=>{stop();seek(Number(amount.value)/100)};
viewer.addEventListener('load',()=>{
 motion.hidden=!built||mode.value==='chassis'||!viewer.availableAnimations.length;
 if(!motion.hidden){viewer.animationName='Exploded view';viewer.play();viewer.pause();seek(0)}
});
function renderSolid(){
 stop();motion.hidden=true;progress=0;frameModel(0);
 show(sketchPreview(original,binary,null,values,mode.value,null,null,{study:true,solids:solidData.parts,offsets:solidData.offsets},values));
}
const printing=()=>study||(sketch&&printSwitch.checked);
const stepButton=document.querySelector('#step-zip'),stepNote=document.querySelector('#step-note');
const stepHelp='Smooth STEP includes the assembled shell and separate CAD parts. Allow a few minutes.';
let stepWorker,stepURL;
function saveFile(url,suffix){
 const a=document.createElement('a');
 a.href=url;a.download=(study?'M3':'Sketch')+' Shell '+values.join('x')+suffix+'.zip';
 a.click();
}
stepButton.onclick=()=>{
 if(!built||stepWorker)return;
 if(stepURL){saveFile(stepURL,' Smooth STEP');return}
 const token=buildId;
 stepButton.disabled=true;
 stepNote.textContent='Preparing STEP…';
 function fail(){
  if(token!==buildId)return;
  stepWorker?.terminate();stepWorker=null;stepButton.disabled=false;
  stepNote.textContent='Smooth STEP failed. Try a different profile or use the STL ZIP.';
 }
 try{
  stepWorker=new Worker(new URL('./solid/step-worker.mjs?v=83',import.meta.url),{type:'module'});
  stepWorker.onerror=fail;
  stepWorker.onmessage=({data})=>{
   if(token!==buildId)return;
   if(data.error){fail();return}
   if(!data.zip){stepNote.textContent='STEP · '+data.done+' / '+data.total;return}
   stepWorker.terminate();stepWorker=null;
   stepURL=URL.createObjectURL(new Blob([data.zip],{type:'application/zip'}));
   stepButton.disabled=false;stepNote.textContent=stepHelp;
   saveFile(stepURL,' Smooth STEP');
  };
  stepWorker.postMessage(solidData.cad);
 }catch{fail()}
};
function invalidate(){
 stepWorker?.terminate();stepWorker=null;stepButton.disabled=true;
 if(stepURL)URL.revokeObjectURL(stepURL);
 stepURL=null;stepNote.textContent=stepHelp;
 if(sketch)document.querySelector('#trace-result').hidden=true;
 ++buildId;
 worker?.terminate();worker=null;built=false;
 if(packageURL)URL.revokeObjectURL(packageURL);
 packageURL=null;download.disabled=true;stop();motion.hidden=true;if(progress){frameModel(0);progress=0}solidData=null;

}
function show(result){
 const next=URL.createObjectURL(packGlb(result.document,result.binary));
 if(currentUrl)retired.push(currentUrl);
 currentUrl=next;viewer.src=next;status.textContent='Updating proportions…';
}
function generate(){
 const token=buildId;
 const dims=[...values];
 note.textContent='Building solid parts…';
 status.textContent='';
 const fail=e=>{
  if(token!==buildId)return;
  console.error(e);
  invalidate();note.textContent='Could not build this shell. Adjust the profile or dimensions.';
  status.textContent='Previous preview retained.';
 };
 try{
  worker=new Worker(new URL('./solid/worker.mjs?v=83',import.meta.url),{type:'module'});
  worker.onerror=fail;
  worker.onmessage=({data})=>{
   if(token!==buildId)return;
   if(data.error){fail(data.error);return}
   try{
    worker.terminate();worker=null;
    solidData=data;renderSolid();built=true;
    packageURL=URL.createObjectURL(new Blob([data.zip],{type:'application/zip'}));
    stepButton.disabled=download.disabled=false;
    if(sketch){
     const matched=new Set(data.matched);
     const labels=[['windows','Side windows'],['windshield','Windshield'],['back','Rear window'],['head','Headlights'],['tail','Taillights'],['upper','Upper grille'],['lower','Lower grille']];
     if(profile.views.repaired)matched.delete('windows');if(matched.has('split'))matched.add('upper');
     const list=document.querySelector('#trace-result');
     list.hidden=false;
     list.replaceChildren(...labels.map(([key,label])=>{
      const row=document.createElement('div'),title=document.createElement('span'),value=document.createElement('strong');
      title.textContent=label;value.textContent=matched.has(key)?'Traced':'Estimated';
      row.append(title,value);return row;
     }));
    }
    note.textContent='Prototype · Verify clearances and supports in your slicer.';
   }catch(e){fail(e)}
  };
  const top=profile?.views?.top;
  const ref=sketch&&profile.details?{
   front:profile.views.front,rear:profile.views.rear,top,
   glass:profile.hasSide?(left?profile.glazing?.map(([u,a,b,id])=>[1-u,a,b,id]).reverse():profile.glazing):null,
   lamps:left?[...profile.lamps].reverse():profile.lamps
  }:null;
  worker.postMessage({values:dims,ref,profile:sketch?(left?[...profile].reverse():[...profile]):null,plan:top?.profile,flip:top?.flip});
 }catch(e){fail(e)}
}
download.onclick=()=>{
 if(!packageURL||!built)return;
 saveFile(packageURL,'');
};
printSwitch.onchange=()=>{sync();update()};
function update(){
 invalidate();
 document.querySelector("#kits").hidden=stepNote.hidden=download.hidden=stepButton.hidden=!printing();note.textContent='';
 if(sketch){
  document.querySelector('#fit-note').textContent=printing()?'Two body halves, separate glass, lamp housings, lenses and open grilles. Check fit before gluing.':'Concept preview. Width and windows are estimated. The shape adapts to the wheels and posts. Print fit has not been verified.';
 }
 if(printing()){
  if(values[0]<354){values[0]=354;sync()}
  generate();return;
 }
 try{
  const matched=matchesPreset();
  document.querySelector('#adjusted-download').hidden=!matched;
  document.querySelector('#export-note').textContent=sketch||study?'':key==='cybertruck'?(matched?'This size has a matching CAD STEP export.':'Adjusted STEP available for 411 x 206 x 129 mm only. Other sizes are live previews.'):'Downloads use base dimensions.';
  const result=study?sketchPreview(original,binary,null,values,mode.value,null,null,{study:true},measure.base):sketch?sketchPreview(original,binary,left?[...profile].reverse():profile,values,mode.value,left?profile.glazing?.map(([u,t,b,id])=>[1-u,t,b,id]).reverse():profile.glazing,left?[...profile.lamps].reverse():profile.lamps,{...profile.views,details:profile.details},measure.base):matched&&preset?{document:previewDocument(preset.document,preset.measure,preset.measure.base,mode.value),binary:preset.binary}:anchors?anchoredPreview(original,binary,measure,values,mode.value,anchors):{document:previewDocument(original,measure,values,mode.value),binary};
  show(result);
 }catch(e){status.textContent=e.message;status.classList.add('error');}
}
viewer.addEventListener('load',()=>{retired.splice(0).forEach(u=>URL.revokeObjectURL(u));status.classList.remove('error');status.textContent=built?'Solid shell preview':study?'M3 Coupe · Live preview':sketch?'Sketch to 3D · Live preview':key==='formula'?'Preview ready · Four post holes and side fasteners fixed':anchors?'Preview ready - wheel-opening position/profile and four post holes preserved':'Preview ready - chassis unchanged - downloads use base dimensions';});
viewer.addEventListener('error',()=>{status.textContent='The preview could not load. Reload to retry.';status.classList.add('error');});
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>viewer.cameraOrbit=button.dataset.view);
try{
 if(key==='cybertruck'){const pr=await fetch('./assets/cybertruck-adjusted-411-206-129-full.glb?v=lamp-corners-32');if(pr.ok){preset=readGlb(await pr.arrayBuffer());preset.measure=measureExterior(preset.document,'Cybertruck_');}}
 const response=await fetch('./assets/'+design.file);if(!response.ok)throw Error('Model download failed');
 const parsed=readGlb(await response.arrayBuffer());original=parsed.document;binary=parsed.binary;
 measure=measureExterior(original,design.prefix);if(study)measure.base=[382,200,112];if(sketch){
  orient(true,352,88);
  const views={front:'90deg 90deg 105%',rear:'270deg 90deg 105%',top:'180deg 0deg 105%'};
  document.querySelectorAll('[data-view]').forEach((b,i)=>{
   const view=['front','rear',null,'top'][i];if(view)b.dataset.view=views[view];
  });
  profile=editor(update,orient,kind=>{
   document.querySelector('#camera-view').value=kind;viewer.cameraOrbit=views[kind];
  });document.querySelector('#sketch').removeAttribute('inert');
 }
 values=[...measure.base];
 if(key==='cybertruck'){const r=await fetch('./assets/cybertruck-anchors.json');if(!r.ok)throw Error('Chassis anchors unavailable');anchors=await r.json();
 document.querySelector('#fit-note').textContent='Length extends the ends. Width moves the fenders outward. Height raises the upper body from 126 to 132 mm. Wheel arches and four post holes stay aligned. Check adjusted dimensions in CAD before printing.';}
 if(key==='rally'||key==='track'){
  anchors={model:key};
  document.querySelector('#fit-note').textContent='Length extends the nose and tail. Wheel arches stay centered on the axles and all four post holes stay in place. Check adjusted dimensions in CAD before printing.';
 }
 if(key==='formula'){
  anchors={model:key,limits:design.limits};
  document.querySelector('#fit-note').textContent='Length moves the nose forward or back. Width changes the wing spans. Height raises the rear wing. The chassis, cockpit, electronics cover, four post holes and four side fasteners stay in place. Adjusted sizes are previews only.';
 }
 axes.forEach((name,i)=>{
  const min=Math.max(i===0&&sketch&&printSwitch.checked?354:0,Math.round(measure.base[i]));
  const max=design.limits?.[i][1] ?? (key==='cybertruck'&&i===2?132:Math.floor(measure.base[i]*1.15));
  const row=document.createElement('div');row.className='control';
  row.innerHTML=`<div class="control-head"><label for="dimension-${i}">${name}</label><div class="number"><input id="dimension-${i}" type="number" step="1" min="${min}" max="${max}" aria-label="${name} in millimetres"><span>mm</span></div></div><input aria-label="${name} slider" type="range" step="1" min="${min}" max="${max}"><div class="bounds"><span>${min} mm</span><span>${max} mm</span></div>`;
  document.querySelector('#controls').append(row);controls.push(row);
  const [number,slider]=row.querySelectorAll('input');
  function set(input,commit=false){
   const n=input.valueAsNumber;
   if(!Number.isFinite(n)){if(commit)sync();return;}
   // The first whole-mm tick represents the exact original CAD dimension.
   invalidate();values[i]=Math.round(n)<=Number(slider.min)?(sketch?Number(slider.min):measure.base[i]):Math.min(max,Math.round(n));
   (input===number?slider:number).value=values[i].toFixed(0);
   if(commit)input.value=values[i].toFixed(0);
   document.querySelector('#dimension-summary').textContent=values.map(v=>v.toFixed(0)).join(' × ')+' mm';
   clearTimeout(timer);timer=setTimeout(update,180);
  }
  [number,slider].forEach(input=>input.addEventListener('input',()=>set(input)));
  number.addEventListener('change',()=>set(number,true));number.addEventListener('blur',()=>set(number,true));
 });
 document.querySelector('#reset').disabled=false;mode.disabled=false;
 document.querySelector('#reset').onclick=()=>{clearTimeout(timer);values=[...measure.base];sync();update();};
 document.querySelector('#load-preset').hidden=key!=='cybertruck';
 document.querySelector('#load-preset').onclick=()=>{clearTimeout(timer);values=[...presetSize];sync();update();};
 mode.onchange=()=>{clearTimeout(timer);if(built)renderSolid();else update();};sync();update();
}catch(e){status.textContent='Unable to load '+design.label+': '+e.message;status.classList.add('error');}
window.addEventListener('pagehide',()=>{invalidate();clearTimeout(timer);if(currentUrl)URL.revokeObjectURL(currentUrl);retired.forEach(u=>URL.revokeObjectURL(u));});
