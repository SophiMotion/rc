import {detectSheet} from './sketch-detect.mjs?v=66';
// The scaled bitmap is display-only. Trace each crop from the original pixels.
export function sheetEditor(readImage,traceCrop,commit){
 const el=id=>document.getElementById(id);
 const dialog=el('sheet'),canvas=el('sheet-canvas'),ctx=canvas.getContext('2d');
 const tabs=[...dialog.querySelectorAll('[data-kind]')],error=el('sheet-error');
 let image,boxes,selected,start,detected;
 function draw(){
  ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const unit=Math.max(1,canvas.width/canvas.clientWidth);
  for(const i of [0,1,2,3].filter(i=>i!==selected).concat(selected)){
   const [x,y,w,h]=boxes[i],active=i===selected;
   ctx.save();
   ctx.fillStyle=active?'#0672ff22':'#111a2726';ctx.fillRect(x,y,w,h);
   ctx.strokeStyle=active?'#0767f7':'#456079';ctx.lineWidth=(active?3:1.5)*unit;
   ctx.strokeRect(x,y,w,h);
   ctx.font='bold '+12*unit+'px system-ui';
   const label=tabs[i].textContent;
   ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(x,y,ctx.measureText(label).width+14*unit,23*unit);
   ctx.fillStyle='#fff';ctx.fillText(label,x+7*unit,y+16*unit);
   ctx.restore();
  }
 }
 function select(i){
  selected=i;
  tabs.forEach((t,j)=>t.setAttribute('aria-pressed',i===j));
  draw();
 }
 function reset(){
  const w=canvas.width/2,h=canvas.height/2;
  boxes=detected.boxes?.map(b=>b.slice())??[[0,0,w,h],[w,0,w,h],[0,h,w,h],[w,h,w,h]];
  error.textContent='';select(0);
 }
 tabs.forEach((tab,i)=>tab.onclick=()=>select(i));
 el('sheet-reset').onclick=reset;
 el('sheet-close').onclick=()=>dialog.close();
 dialog.onclose=()=>{image?.close();image=null;start=null;canvas.width=1};
 el('pick-sheet').onclick=()=>el('drawing-sheet').click();
 el('drawing-sheet').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';el('pick-sheet').disabled=true;el('sketch-error').textContent='';
  try{
   image=await readImage(file);
   const scale=1800/Math.max(image.width,image.height);
   canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   detected=detectSheet(ctx.getImageData(0,0,canvas.width,canvas.height));
   el('sheet-detection').textContent=detected.boxes?'Four drawings found. Check the labels, especially front and rear.':'Could not separate four drawings. Select each view and drag around it.';
   dialog.showModal();reset();
  }catch{
   el('sketch-error').textContent='Use a PNG, JPG or WebP up to 12 MB.';
  }finally{el('pick-sheet').disabled=false}
 };
 function point(e){
  const r=canvas.getBoundingClientRect(),clamp=t=>Math.max(0,Math.min(1,t));
  return [clamp((e.clientX-r.left)/r.width)*canvas.width,clamp((e.clientY-r.top)/r.height)*canvas.height];
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);start=point(e);
 };
 canvas.onpointermove=e=>{
  if(!start||!canvas.hasPointerCapture(e.pointerId))return;
  const [x,y]=point(e),[a,b]=start,w=Math.abs(x-a),h=Math.abs(y-b);
  if(Math.min(w,h)<6)return;
  boxes[selected]=[Math.min(a,x),Math.min(b,y),w,h];error.textContent='';draw();
 };
 canvas.onpointerup=e=>{
  if(!start||!canvas.hasPointerCapture(e.pointerId))return;
  const [x,y]=point(e);
  if(Math.hypot(x-start[0],y-start[1])<6){
   const other=boxes.findIndex(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
   if(other>=0&&other!==selected){
    [boxes[selected],boxes[other]]=[boxes[other],boxes[selected]];
    error.textContent='';draw();
   }
  }else canvas.onpointermove(e);
  start=null;
 };
 canvas.onpointercancel=()=>{start=null};
 el('sheet-apply').onclick=()=>{
  const results=[];
  for(const [i,tab] of tabs.entries()){
   const crop=boxes[i].map((v,k)=>v*(k%2?image.height/canvas.height:image.width/canvas.width));
   try{results.push(traceCrop(tab.dataset.kind,image,crop,detected.dark))}
   catch{select(i);error.textContent='Redraw the highlighted crop around one complete car on a light background.';return}
  }
  commit(results);dialog.close();
 };
}
