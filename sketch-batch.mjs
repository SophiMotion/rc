const kinds=['side','top','front','rear'];
const hints=[
 /(?:^|[^a-z])(?:side|profile|left|right)(?:view)?(?![a-z])|侧面?|側面?|サイド|측면/,
 /(?:^|[^a-z])(?:top|plan|overhead)(?:view)?(?![a-z])|俯视|俯視|顶视|上面|平面|위쪽|상단|평면/,
 /(?:^|[^a-z])(?:front|nose)(?:view)?(?![a-z])|正面|前视|前視|フロント|전면|정면/,
 /(?:^|[^a-z])(?:rear|back|tail)(?:view)?(?![a-z])|后视|後視|背面|リア|후면/
];

// Measure the drawing rather than the paper size. Ignore isolated edge noise.
function describe(canvas,name){
 const {width:w,height:h}=canvas;
 const {data}=canvas.getContext('2d').getImageData(0,0,w,h);
 const grey=new Uint8Array(w*h),hist=new Uint32Array(256);
 for(let i=0;i<grey.length;i++){
  const j=i*4;
  grey[i]=Math.round(.3*data[j]+.59*data[j+1]+.11*data[j+2]);
  hist[grey[i]]++;
 }
 function pct(q){
  let n=grey.length*q;
  for(let i=0;i<256;i++)if((n-=hist[i])<=0)return i;
  return 255;
 }
 const dark=pct(.5)<120,paper=pct(dark ? .18 : .82);
 const threshold=Math.max(26,Math.abs(paper-pct(dark ? .995 : .005))*.34);
 const rows=new Uint32Array(h),cols=new Uint32Array(w);
 let count=0;
 for(let i=0;i<grey.length;i++){
  grey[i]=Number((dark?grey[i]-paper:paper-grey[i])>threshold);
  if(grey[i]){rows[Math.floor(i/w)]++;cols[i%w]++;count++}
 }
 function limits(line){
  let start=0,end=line.length-1,a=0,b=0;
  while(start<end&&a+line[start]<count*.003)a+=line[start++];
  while(end>start&&b+line[end]<count*.003)b+=line[end--];
  return [start,end];
 }
 const [x0,x1]=limits(cols),[y0,y1]=limits(rows),W=x1-x0+1,H=y1-y0+1;
 if(count<60||Math.min(W,H)<18)throw Error('Empty image');
 let asym=0,span=0,red=0,yellow=0,grille=0;
 for(let x=x0;x<=x1;x++){
  let a=H,b=-1;
  for(let y=y0;y<=y1;y++){
   const i=y*w+x,j=i*4,r=data[j],g=data[j+1],blue=data[j+2];
   if(r>110&&r>g*1.55&&r>blue*1.4)red++;
   if(r>150&&g>120&&blue<g*.6)yellow++;
   if(!grey[i])continue;
   if(Math.abs((x-x0)/W-.5)<.25&&(y-y0)/H>.58&&(y-y0)/H<.9)grille++;
   a=Math.min(a,y-y0);b=y-y0;
  }
  if(b-a>H*.18){asym+=Math.abs(a+b-H+1)/H;span++}
 }
 const ratio=W/H,skew=asym/Math.max(1,span);
 const cost=ideal=>Math.abs(Math.log(ratio/ideal));
 const end=Math.min(1,red/count*16)-Math.min(1,yellow/count*12)-Math.min(.25,grille/count);
 const scores=[cost(3.1)-2*skew,Math.min(cost(2.3)+2*skew,cost(.435)),
  cost(1.45)+end,cost(1.45)-end];
 const tokens=name.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
 const matches=hints.map(re=>re.test(tokens));
 if(matches.filter(Boolean).length===1)scores[matches.indexOf(true)]-=12;
 const pad=Math.round(Math.min(W,H)*.055),x=Math.max(0,x0-pad),y=Math.max(0,y0-pad);
 return {canvas,name,dark,scores,ratio,crop:[x,y,Math.min(w,x1+1+pad)-x,Math.min(h,y1+1+pad)-y]};
}

// Score all 24 assignments so two similar images cannot take the same slot.
function assign(images){
 let best=Infinity,order;
 function visit(left,chosen,cost){
  if(!left.length){
   cost+=.6*Math.abs(Math.log(chosen[2].ratio/chosen[3].ratio));
   if(cost<best){best=cost;order=chosen}
   return;
  }
  for(const item of left)visit(left.filter(v=>v!==item),[...chosen,item],cost+item.scores[chosen.length]);
 }
 visit(images,[],0);
 return order;
}

export function batchEditor(readImage,traceCrop,commit){
 const el=id=>document.getElementById(id);
 const dialog=el('batch'),grid=el('batch-grid'),error=el('batch-error');
 let images=[];
 const cards=kinds.map(()=>{
  const card=document.createElement('label');
  card.innerHTML='<canvas></canvas><span dir="auto"></span><select><option value="side">Side</option><option value="top">Top</option><option value="front">Front</option><option value="rear">Rear</option></select>';
  grid.append(card);
  const select=card.querySelector('select');
  select.onchange=()=>{
   const other=cards.find(c=>c.kind===select.value);
   other.select.value=other.kind=entry.kind;
   entry.kind=select.value;
   clearError();
  };
  const entry={card,select};
  return entry;
 });
 function clearError(){
  error.textContent='';
  for(const {card} of cards)card.classList.remove('invalid');
 }
 dialog.onclose=()=>{
  images=[];
  for(const {card} of cards){card.querySelector('canvas').width=1;card.querySelector('span').textContent=''}
 };
 el('batch-close').onclick=()=>dialog.close();
 el('batch-apply').onclick=()=>{
  clearError();
  const results=[];
  for(const [i,{canvas,crop,dark}] of images.entries()){
   try{results.push(traceCrop(cards[i].kind,canvas,crop,dark))}
   catch{
    cards[i].card.classList.add('invalid');cards[i].select.focus();
    error.textContent='Check the highlighted view or try a clearer drawing.';
    return;
   }
  }
  commit(results);dialog.close();
 };
 return async files=>{
  const inputs=[];
  for(const file of files){
   const img=await readImage(file);
   try{
    const c=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(img.width,img.height));
    c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
    ctx.drawImage(img,0,0,c.width,c.height);
    inputs.push(describe(c,file.name));
   }finally{img.close()}
  }
  images=assign(inputs);
  clearError();
  images.forEach(({canvas,name,crop},i)=>{
   const {card,select}=cards[i],thumb=card.querySelector('canvas');
   thumb.width=crop[2];thumb.height=crop[3];
   thumb.getContext('2d').drawImage(canvas,...crop,0,0,thumb.width,thumb.height);
   card.querySelector('span').textContent=name;
   select.value=cards[i].kind=kinds[i];
  });
  dialog.showModal();
 };
}
