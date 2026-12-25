import {anchoredPreview} from './design-lab-anchors.mjs?v=fit-66';
import {designs,readGlb,measureExterior,previewDocument,packGlb} from './design-lab-model.mjs?v=halo-56';
import {editor} from './sketch-input.mjs?v=72';
import {sketchPreview} from './sketch-shell.mjs?v=72';
designs.sketch={label:'Sketch',file:designs.formula.file,prefix:'Formula_',limits:[[342,430],[194,222],[88,148]]};
designs.m3={label:'M3 Coupe',file:designs.formula.file,prefix:'Formula_',limits:[[358,408],[200,220],[104,120]]};
const requested=new URLSearchParams(location.search).get('car'),key=Object.hasOwn(designs,requested)?requested:'cybertruck',design=designs[key];
const viewer=document.querySelector('#preview'),status=document.querySelector('#status'),mode=document.querySelector('#mode');
document.querySelector('h1').textContent=design.label+' design lab';document.title='SophiRC — '+design.label+' design lab';
document.querySelector('#car-choice').value=key;
document.querySelector('#car-choice').onchange=e=>location.href='./design-lab.html?v=coupe-72&car='+e.target.value;
document.querySelector('#back').href='./#'+(key==='track'?'model':key);
viewer.alt=design.label+' live exterior dimension preview';
const downloads={formula:'Formula_Exterior_Only.zip?v=halo-56',cybertruck:'Cybertruck_Exterior_Only.zip?v=cabin-49',track:'Track_Exterior_Only.zip?v=cabin-49',rally:'Rally_Exterior_Only.zip?v=cabin-49'};
const sketch=key==='sketch',study=key==='m3';
document.body.classList.toggle('drawing',sketch);
document.querySelector('#sketch').hidden=!sketch;
document.querySelector('#base-download').hidden=sketch||study;
if(study){
 document.querySelector('#back').href='./design-lab.html?car=sketch';
 document.querySelector('#fit-note').textContent='Hand-shaped E92 coupe study for the RC chassis. Preview only.';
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
function orient(facing,length,height){
 left=facing;
 const orbit=(left?'180':'0')+'deg 90deg 105%';
 document.querySelectorAll('[data-view]')[2].dataset.view=orbit;
 viewer.cameraOrbit=orbit;
 if(length){
  const previous=measure.base;
  measure.base=[length,200,height];
  values=measure.base.map((v,i)=>values&&values[i]!==previous[i]?Math.max(v,values[i]):v);sync();
 }
}
let original,binary,measure,values,timer,currentUrl,anchors,preset;const retired=[];
const axes=['Length','Width','Height'];let controls=[];
function sync(){
 controls.forEach((row,i)=>{
  const min=Math.round(measure.base[i]);
  row.querySelector('.bounds span').textContent=min+' mm';
  row.querySelectorAll('input').forEach(el=>{el.min=min;el.value=values[i].toFixed(0);});
 });
 document.querySelector('#dimension-summary').textContent=values.map(n=>n.toFixed(0)).join(' × ')+' mm';
}
const presetSize=[411,206,129];
function matchesPreset(){return key==='cybertruck'&&values.every((v,i)=>Math.abs(v-presetSize[i])<.01);}
function update(){
 try{
  const matched=matchesPreset();
  document.querySelector('#adjusted-download').hidden=!matched;
  document.querySelector('#export-note').textContent=sketch||study?'':key==='cybertruck'?(matched?'This size has a matching CAD STEP export.':'Adjusted STEP available for 411 x 206 x 129 mm only. Other sizes are live previews.'):'Downloads use base dimensions.';
  const result=study?sketchPreview(original,binary,null,values,mode.value,null,null,{study:true},measure.base):sketch?sketchPreview(original,binary,left?[...profile].reverse():profile,values,mode.value,left?profile.glazing?.map(([u,t,b,id])=>[1-u,t,b,id]).reverse():profile.glazing,left?[...profile.lamps].reverse():profile.lamps,profile.views,measure.base):matched&&preset?{document:previewDocument(preset.document,preset.measure,preset.measure.base,mode.value),binary:preset.binary}:anchors?anchoredPreview(original,binary,measure,values,mode.value,anchors):{document:previewDocument(original,measure,values,mode.value),binary};
  const next=URL.createObjectURL(packGlb(result.document,result.binary));
  if(currentUrl)retired.push(currentUrl);currentUrl=next;viewer.src=next;status.textContent='Updating proportions…';
 }catch(e){status.textContent=e.message;status.classList.add('error');}
}
viewer.addEventListener('load',()=>{retired.splice(0).forEach(u=>URL.revokeObjectURL(u));status.classList.remove('error');status.textContent=study?'M3 Coupe · Live preview':sketch?'Sketch to 3D · Live preview':key==='formula'?'Preview ready · Four post holes and side fasteners fixed':anchors?'Preview ready - wheel-opening position/profile and four post holes preserved':'Preview ready - chassis unchanged - downloads use base dimensions';});
viewer.addEventListener('error',()=>{status.textContent='The preview could not load. Reload to retry.';status.classList.add('error');});
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>viewer.cameraOrbit=button.dataset.view);
try{
 if(key==='cybertruck'){const pr=await fetch('./assets/cybertruck-adjusted-411-206-129-full.glb?v=lamp-corners-32');if(pr.ok){preset=readGlb(await pr.arrayBuffer());preset.measure=measureExterior(preset.document,'Cybertruck_');}}
 const response=await fetch('./assets/'+design.file);if(!response.ok)throw Error('Model download failed');
 const parsed=readGlb(await response.arrayBuffer());original=parsed.document;binary=parsed.binary;
 measure=measureExterior(original,design.prefix);if(study)measure.base=[358,200,104];if(sketch){
  orient(true,352,88);
  const views={front:'90deg 90deg 105%',rear:'270deg 90deg 105%',top:'180deg 0deg 105%'};
  document.querySelectorAll('[data-view]').forEach((b,i)=>{
   const view=['front','rear',null,'top'][i];if(view)b.dataset.view=views[view];
  });
  profile=editor(update,orient,kind=>{
   viewer.cameraOrbit=views[kind];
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
  const min=Math.round(measure.base[i]);
  const max=design.limits?.[i][1] ?? (key==='cybertruck'&&i===2?132:Math.floor(measure.base[i]*1.15));
  const row=document.createElement('div');row.className='control';
  row.innerHTML=`<div class="control-head"><label for="dimension-${i}">${name}</label><div class="number"><input id="dimension-${i}" type="number" step="1" min="${min}" max="${max}" aria-label="${name} in millimetres"><span>mm</span></div></div><input aria-label="${name} slider" type="range" step="1" min="${min}" max="${max}"><div class="bounds"><span>${min} mm</span><span>${max} mm</span></div>`;
  document.querySelector('#controls').append(row);controls.push(row);
  const [number,slider]=row.querySelectorAll('input');
  function set(input,commit=false){
   const n=input.valueAsNumber;
   if(!Number.isFinite(n)){if(commit)sync();return;}
   // The first whole-mm tick represents the exact original CAD dimension.
   values[i]=Math.round(n)<=Number(slider.min)?measure.base[i]:Math.min(max,Math.round(n));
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
 mode.onchange=()=>{clearTimeout(timer);update();};sync();update();
}catch(e){status.textContent='Unable to load '+design.label+': '+e.message;status.classList.add('error');}
window.addEventListener('pagehide',()=>{clearTimeout(timer);if(currentUrl)URL.revokeObjectURL(currentUrl);retired.forEach(u=>URL.revokeObjectURL(u));});
