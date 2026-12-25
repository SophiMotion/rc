// Run one local recognition worker. The original sheet is shared by its four crops.
const scans=new WeakMap();
let worker,queue=Promise.resolve();
const url=name=>new URL('./ocr/'+name,import.meta.url).href;
async function start(){
 if(!globalThis.Tesseract)await new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  tag.src=url('tesseract.min.js');tag.onload=resolve;tag.onerror=reject;
  document.head.append(tag);
 });
 const engine=await Tesseract.createWorker('eng',1,{
  workerPath:url('worker.min.js'),corePath:url('tesseract-core-lstm.wasm.js'),
  langPath:url('').slice(0,-1),workerBlobURL:false,cacheMethod:'none'
 });
 await engine.setParameters({tessedit_pageseg_mode:'11',user_defined_dpi:'300'});
 return engine;
}
// Pack detached text lines onto clean white strips. Sparse page analysis
// often drops short numeric labels when a large diagram fills the page.
function textRows(canvas,p){
 const w=canvas.width,h=canvas.height,mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
 for(let i=0;i<mask.length;i++)mask[i]=Number(p[4*i]<148);
 const glyphs=[];
 for(let j=0;j<mask.length;j++){
  if(!mask[j])continue;
  let n=1,l=w,r=0,t=h,b=0;
  queue[0]=j;mask[j]=0;
  for(let i=0;i<n;i++){
   const q=queue[i],x=q%w,y=Math.floor(q/w);
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   for(let a=-1;a<=1;a++)for(let d=-1;d<=1;d++){
    const k=q+a*w+d;
    if(x+d>=0&&x+d<w&&mask[k]){mask[k]=0;queue[n++]=k}
   }
  }
  const H=b-t+1,W=r-l+1;
  if(H>=7&&H<=135&&W>=H*.12&&W<H*1.65&&n>H*W*.09)glyphs.push({l,r,t,b,H});
 }
 const runs=[];
 for(const g of glyphs.sort((a,b)=>a.l-b.l).slice(0,6000)){
  const row=runs.find(r=>g.l>=r.r-2&&g.l-r.r<g.H*1.5&&Math.abs(g.b-r.b)<g.H*.27&&g.H/r.H>.55&&g.H/r.H<1.7);
  if(!row)runs.push({...g,n:1});
  else{row.n++;row.r=g.r;row.t=Math.min(row.t,g.t);row.b=Math.max(row.b,g.b)}
 }
 const rows=runs.filter(r=>r.n>=2&&r.r-r.l>r.H*.68).sort((a,b)=>b.n-a.n).slice(0,32);
 if(!rows.length)return;
 const sheet=document.createElement('canvas');
 sheet.width=1050;sheet.height=rows.length*75;
 const ctx=sheet.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,sheet.width,sheet.height);
 rows.forEach(({l,r,t,b,H},i)=>{
  const pad=Math.ceil(H*.11),W=r-l+1+2*pad,D=b-t+1+2*pad,k=Math.min(980/W,50/D);
  ctx.drawImage(canvas,l-pad,t-pad,W,D,25,i*75+10,W*k,D*k);
 });
 return {sheet,rows};
}

export function scanSource(img){
 if(scans.has(img))return scans.get(img);
 const canvas=document.createElement('canvas'),scale=Math.min(2,2600/Math.max(img.width,img.height));
 canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
 const c=canvas.getContext('2d');
 c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);
 c.drawImage(img,0,0,canvas.width,canvas.height);
 const pixels=c.getImageData(0,0,canvas.width,canvas.height),p=pixels.data;
 let light=0;
 for(let i=0;i<p.length;i+=64)if(p[i+1]>128)light++;
 const dark=light<p.length/128;
 for(let i=0;i<p.length;i+=4){
  const v=(p[i]+2*p[i+1]+p[i+2])/4;
  p[i]=p[i+1]=p[i+2]=((dark?255-v:v)-165)*1.65+165;
 }
 c.putImageData(pixels,0,0);
 const task=queue.then(async()=>{
  let timer;
  try{
   const run=async()=>{
    worker??=start();
    const engine=await worker;
    const {data}=await engine.recognize(canvas,{}, {blocks:true,text:true});
    const lines=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.map(l=>({
     text:l.text.trim(),confidence:l.confidence,x:(l.bbox.x0+l.bbox.x1)/2/canvas.width,y:(l.bbox.y0+l.bbox.y1)/2/canvas.height
    }))));
    const atlas=textRows(canvas,p);
    if(atlas){
     await engine.setParameters({tessedit_pageseg_mode:'6'});
     const pass=await engine.recognize(atlas.sheet,{}, {blocks:true,text:true});
     await engine.setParameters({tessedit_pageseg_mode:'11'});
     for(const block of pass.data.blocks||[])for(const para of block.paragraphs)for(const line of para.lines){
      const row=atlas.rows[Math.floor((line.bbox.y0+line.bbox.y1)/150)];
      if(row)lines.push({text:line.text.trim(),confidence:line.confidence,x:(row.l+row.r)/2/canvas.width,y:(row.t+row.b)/2/canvas.height});
     }
    }
    return lines;
   };
   return await Promise.race([run(),new Promise((_,fail)=>timer=setTimeout(()=>fail(Error('OCR timeout')),35000))]);
  }catch{
   worker?.then(w=>w.terminate()).catch(()=>{});worker=null;return null;
  }finally{clearTimeout(timer);canvas.width=1}
 });
 queue=task.catch(()=>{});scans.set(img,task);return task;
}
const labels=/\b(wheel\s*base|wb|length|width|height|l|w|h)\b\s*(?:\(?mm\)?)?\s*[:=.-]?\s*(\d{2,5}(?:[.,]\d{1,3})?)\s*(mm|cm|inches|inch|in\b|"|m\b)?/gi;
function mm(value,unit=''){
 const n=Number(value.replace(/^(\d),(\d{3})$/,'$1$2').replace(',','.'));
 return Math.round(n*({cm:10,m:1000,in:25.4,inch:25.4,inches:25.4,'"':25.4}[unit.toLowerCase()]||1)*10)/10;
}
export function readings(groups){
 const choices=[[],[],[],[]];
 const ranges=[[300,500,2800,6900],[140,265,1300,2700],[65,200,900,2600],[155,330,1700,4200]];
 function add(i,n,score){
  const [a,b,c,d]=ranges[i];
  if((n>=a&&n<=b)||(n>=c&&n<=d))choices[i].push({n,score});
 }
 for(const {lines,kind} of groups){
  const lone=[];
  for(const {text,confidence,x,y} of lines||[]){
   if(confidence<45)continue;
   const line=text.replace(/(\d)\s(?=\d{3}\b)/g,'$1').replace(/\u00d7/g,'x');
   for(const [,key,value,unit] of line.matchAll(labels)){
    const id=key.toLowerCase();
    add(id==='wb'||id.startsWith('wheel')?3:'lwh'.indexOf(id[0]),mm(value,unit),3);
   }
   const triple=line.match(/\b(\d{3,4})\s*[xX*]\s*(\d{3,4})\s*[xX*]\s*(\d{2,4})\s*(mm|cm)?\b/);
   if(triple)for(let i=0;i<3;i++)add(i,mm(triple[i+1],triple[4]),2);
   const single=line.match(/^[\s|<>-]*(\d{2,4}(?:[.,]\d{1,3})?)\s*(mm|cm|in|")?[\s|<>-]*$/i);
   if(single&&confidence>=68)lone.push({n:mm(single[1],single[2]),x,y});
  }
  // Unlabelled callouts need both a plausible location and a compatible pair.
  const lower=lone.filter(a=>a.y>.63&&Math.abs(a.x-.5)<.26).sort((a,b)=>b.n-a.n);
  if(kind==='side'||kind==='sheet'){
   const l=lower[0]?.n,b=lower.find(a=>a.n/l>.5&&a.n/l<.72)?.n;
   if(l&&b){add(0,l,1);add(3,b,1)}
  }
  if(kind==='front'||kind==='rear')for(const a of lower.slice(0,1))add(1,a.n,1);
  if(['side','front','rear'].includes(kind))for(const a of lone)if((a.x<.13||a.x>.87)&&Math.abs(a.y-.5)<.25)add(2,a.n,1);
 }
 const result=choices.map(items=>{
  const best=items.sort((a,b)=>b.score-a.score)[0];
  if(!best||items.some(a=>a.score===best.score&&Math.abs(a.n-best.n)>1))return 0;
  return best.n;
 });
 const full=result.some(n=>n>800);
 if(full){
  for(let i=0;i<4;i++)if(result[i]<800)result[i]=0;
  if(result[3]&&result[0]&&(result[3]/result[0]<.45||result[3]/result[0]>.8))result[3]=0;
 }
 return result;
}
