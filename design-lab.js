import {anchoredPreview} from './design-lab-anchors.mjs?v=halo-56';
import {designs,readGlb,measureExterior,previewDocument,packGlb} from './design-lab-model.mjs?v=halo-56';
import {editor} from './sketch-input.mjs?v=63';
import {sketchPreview} from './sketch-shell.mjs?v=62';
designs.sketch={label:'Sketch',file:designs.formula.file,prefix:'Formula_',limits:[[342,430],[194,222],[88,148]]};
const requested=new URLSearchParams(location.search).get('car'),key=Object.hasOwn(designs,requested)?requested:'cybertruck',design=designs[key];
const viewer=document.querySelector('#preview'),status=document.querySelector('#status'),mode=document.querySelector('#mode');
document.querySelector('h1').textContent=design.label+' design lab';document.title='SophiRC — '+design.label+' design lab';
document.querySelector('#car-choice').value=key;
document.querySelector('#car-choice').onchange=e=>location.href='./design-lab.html?v=sketch-63&car='+e.target.value;
document.querySelector('#back').href='./#'+(key==='track'?'model':key);
viewer.alt=design.label+' live exterior dimension preview';
const downloads={formula:'Formula_Exterior_Only.zip?v=halo-56',cybertruck:'Cybertruck_Exterior_Only.zip?v=cabin-49',track:'Track_Exterior_Only.zip?v=cabin-49',rally:'Rally_Exterior_Only.zip?v=cabin-49'};
const sketch=key==='sketch';
document.body.classList.toggle('drawing',sketch);
document.querySelector('#sketch').hidden=!sketch;
document.querySelector('#base-download').hidden=sketch;
if(!sketch){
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
  values=measure.base.map((v,i)=>values&&values[i]!==previous[i]?values[i]:v);sync();
 }
}
let original,binary,measure,values,timer,currentUrl,anchors,preset;const retired=[];
const axes=['Length','Width','Height'];let controls=[];
function sync(){
 controls.forEach((row,i)=>row.querySelectorAll('input').forEach(el=>el.value=values[i].toFixed(0)));
 document.querySelector('#dimension-summary').textContent=values.map(n=>n.toFixed(0)).join(' × ')+' mm';
}
const presetSize=[411,206,129];
function matchesPreset(){return key==='cybertruck'&&values.every((v,i)=>Math.abs(v-presetSize[i])<.01);}
function update(){
 try{
  const matched=matchesPreset();
  document.querySelector('#adjusted-download').hidden=!matched;
  document.querySelector('#export-note').textContent=sketch?'':key==='cybertruck'?(matched?'This size has a matching CAD STEP export.':'Adjusted STEP available for 411 x 206 x 129 mm only. Other sizes are live previews.'):'Downloads use base dimensions.';
  const result=sketch?sketchPreview(original,binary,left?[...profile].reverse():profile,values,mode.value,left?profile.glazing?.map(([u,t,b])=>[1-u,t,b]).reverse():profile.glazing,left?[...profile.lamps].reverse():profile.lamps,profile.views):matched&&preset?{document:previewDocument(preset.document,preset.measure,preset.measure.base,mode.value),binary:preset.binary}:anchors?anchoredPreview(original,binary,measure,values,mode.value,anchors):{document:previewDocument(original,measure,values,mode.value),binary};
  const next=URL.createObjectURL(packGlb(result.document,result.binary));
  if(currentUrl)retired.push(currentUrl);currentUrl=next;viewer.src=next;status.textContent='Updating proportions…';
 }catch(e){status.textContent=e.message;status.classList.add('error');}
}
viewer.addEventListener('load',()=>{retired.splice(0).forEach(u=>URL.revokeObjectURL(u));status.classList.remove('error');status.textContent=sketch?'Sketch to 3D · Live preview':key==='formula'?'Preview ready · Four post holes and side fasteners fixed':anchors?'Preview ready - wheel-opening position/profile and four post holes preserved':'Preview ready - chassis unchanged - downloads use base dimensions';});
viewer.addEventListener('error',()=>{status.textContent='The preview could not load. Reload to retry.';status.classList.add('error');});
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>viewer.cameraOrbit=button.dataset.view);
try{
 if(key==='cybertruck'){const pr=await fetch('./assets/cybertruck-adjusted-411-206-129-full.glb?v=lamp-corners-32');if(pr.ok){preset=readGlb(await pr.arrayBuffer());preset.measure=measureExterior(preset.document,'Cybertruck_');}}
 const response=await fetch('./assets/'+design.file);if(!response.ok)throw Error('Model download failed');
 const parsed=readGlb(await response.arrayBuffer());original=parsed.document;binary=parsed.binary;
 measure=measureExterior(original,design.prefix);if(sketch){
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
 document.querySelector('#fit-note').textContent='Wheel openings keep their original front-to-back position, height and profile; wider fenders extend outward over the fixed wheels. All four 8 mm post holes stay fixed in all directions. Pole tips remain at least 7 mm above the body. The rear deck is lowered continuously, without recessed mounting seats. Length adjusts the overhangs; height adjusts the upper body within 118-132 mm (126 mm recommended). Width starts at the base width; wheel-opening depth follows the wider fenders. Preview only: surrounding wall thickness, print fit and clearances still need CAD validation. The 411 x 206 x 129 mm preset has a matching CAD preview and STEP download; other adjusted sizes remain previews.';}
 if(key==='formula'){
  anchors={model:key,limits:design.limits};
  document.querySelector('#fit-note').textContent='Length moves the nose forward or back. Width changes the wing spans. Height raises the rear wing. The chassis, cockpit, electronics cover, four post holes and four side fasteners stay in place. Adjusted sizes are previews only.';
 }
 axes.forEach((name,i)=>{
  const minimum=anchors?(i===0?measure.base[0]-10:i===1?measure.base[1]:118):measure.base[i]*.85;
  const [min,max]=design.limits?.[i] ?? [Math.ceil(minimum-1e-5),anchors&&i===2?132:Math.floor(measure.base[i]*1.15)];
  const row=document.createElement('div');row.className='control';
  row.innerHTML=`<div class="control-head"><label for="dimension-${i}">${name}</label><div class="number"><input id="dimension-${i}" type="number" step="1" min="${min}" max="${max}" aria-label="${name} in millimetres"><span>mm</span></div></div><input aria-label="${name} slider" type="range" step="1" min="${min}" max="${max}"><div class="bounds"><span>${min} mm</span><span>${max} mm</span></div>`;
  document.querySelector('#controls').append(row);controls.push(row);
  const [number,slider]=row.querySelectorAll('input');
  function set(input,commit=false){
   const n=input.valueAsNumber;
   if(!Number.isFinite(n)){if(commit)sync();return;}
   values[i]=Math.max(min,Math.min(max,Math.round(n)));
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
