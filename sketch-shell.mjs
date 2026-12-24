// Concept surfaces in chassis coordinates (mm). X points toward the nose.
export const sample=[.58,.69,.73,.74,.75,.75,.75,.76,.79,.84,.91,.98,1,1,.999,.99,.976,.95,.91,.86,.81,.76,.72,.68,.64];
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
function median(xs){return xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)]}

// Use the top envelope, suppress isolated dots, bridge gaps and discard margins.
export function trace({data,width:w,height:h}){
 const gray=new Float32Array(w*h),hist=new Uint32Array(256);
 for(let i=0;i<gray.length;i++){
  const g=Math.round(.3*data[i*4]+.59*data[i*4+1]+.11*data[i*4+2]);
  hist[g]++;gray[i]=g;
 }
 function pct(t){for(let i=0;i<256;i++)if((t-=hist[i]/gray.length)<=0)return i;return 255}
 const paper=pct(.75),ink=pct(.005),limit=paper-Math.max(24,(paper-ink)*.45);
 // Pick the widest band of connected drawing rows, excluding screenshot controls.
 let band,run;
 for(let y=0;y<h;y++){
  let count=0;
  for(let x=0;x<w;x++)if(gray[y*w+x]<limit)count++;
  if(count<Math.max(3,w*.006))continue;
  if(!run||y-run.last>Math.max(6,h*.022))run={first:y,score:0};
  run.last=y;run.score+=count;
  if(!band||run.score>band.score)band=run;
 }
 if(!band)throw Error('trace');
 const cols=[];
 for(let x=0;x<w;x++){
  let top=h,bottom=-1;
  for(let y=band.first;y<=band.last;y++)if(gray[y*w+x]<limit){top=Math.min(top,y);bottom=y}
  cols.push({x,top,bottom});
 }
 const good=cols.filter(({x,bottom})=>bottom>=0&&cols.slice(Math.max(0,x-4),x+5).filter(c=>c.bottom>=0).length>=5);
 if(good.length<w*.25)throw Error('trace');
 const start=good[0].x,end=good.at(-1).x;
 const roof=good.map(c=>c.top).sort((a,b)=>a-b)[Math.floor(good.length*.025)];
 const base=good.map(c=>c.bottom).sort((a,b)=>b-a)[Math.floor(good.length*.025)];
 if(base-roof<8||base-roof>(end-start)*.95)throw Error('trace');
 const line=Array.from({length:65},(_,i)=>{
  const x=start+(end-start)*i/64;
  const near=good.filter(c=>Math.abs(c.x-x)<=(end-start)/50);
  return near.length?clamp((base-median(near.map(c=>c.top)))/(base-roof),.16,1):null;
 });
 const filled=line.map((v,i)=>{
  if(v!==null)return v;
  let a=i,b=i;while(line[a]===null)a--;while(line[b]===null)b++;
  return line[a]+(line[b]-line[a])*(i-a)/(b-a);
 });
 const profile=filled.map((p,i)=>median(filled.slice(Math.max(0,i-2),i+3)));
 const high=profile.flatMap((v,i)=>v>.93?[i]:[]);
 const left=high.length>0&&(high[0]+high.at(-1))/2>34;
 const ratio=(base-roof)/(end-start);
 const length=ratio<.27?352:380;
 return {profile,left,length,height:clamp(Math.round(length*ratio-10),88,148)};
}
export function surfaces(profile,[length,width,height]){
 length-=.5; // Reserve 0.25 mm for the light and grille faces at either end.
 const body=[],glass=[],trim=[],light=[],tail=[];
 function quad(dst,a,b,c,d){dst.push(...a,...b,...c,...a,...c,...d)}
 const xs=new Set(Array.from({length:161},(_,i)=>length*(i/160-.5)));
 for(const sign of [-1,1]){
  for(let i=0;i<=24;i++)xs.add(sign*159+4*Math.cos(i*Math.PI/24));
  for(let i=0;i<=40;i++)xs.add((sign>0?102.8:-106.6)+37*Math.cos(i*Math.PI/40));
 }
 const smoothed=profile.map((p,i)=>(2*p+(profile[i-1]??p)+(profile[i+1]??p))/4);
 // Calibrate the height to the free span between the mounting decks.
 const peak=Math.max(...smoothed.filter((_,i)=>Math.abs((i/(profile.length-1)-.5)*length)<110));
 const sections=[...xs].sort((a,b)=>a-b).map(x=>{
  const t=clamp((x/length+.5)*(profile.length-1),0,profile.length-1),j=Math.floor(t);
  const u=t-j;
  const a=smoothed[j],b=smoothed[j+1]??a;
  const m=(b-(smoothed[j-1]??a))/2,n=((smoothed[j+2]??b)-a)/2;
  const requested=height*(a+(b-a)*u*u*(3-2*u)+u*(1-u)*(m*(1-u)-n*u))/peak;
  const end=clamp((Math.abs(x)-length/2+33)/33,0,1)**2;
  const dx=Math.abs(x-(x>0?102.8:-106.6));
  const floor=dx<=37?19+Math.sqrt(Math.max(0,37**2-dx**2)):Math.max(9*end,19-16*(dx-37));
  const low=clamp((110-height)/22,0,1);
  const cap=height-(height-82)*clamp((Math.abs(x)-115)/39,0,1)-(18-10*low)*end;
  // Blend a continuous windscreen over the camera instead of stepping around it.
  const rack=86-22*clamp((Math.abs(x-6)/77)**2,0,1);
  const minZ=Math.max(66-2*low-21*end,rack-22*end);
  const blend=Math.max(0,4-Math.abs(requested-minZ));
  const z=Math.min(cap,Math.max(requested,minZ)+blend*blend/16);
  const y=width/2-13*end;
  const arch=Math.max(0,1-(dx/46)**2);
  const belt=Math.min(z-8,70-10*low-10*end+low*(6*arch+9*clamp((-x-60)/45,0,1)));
  const lift=Math.max(0,z-belt-8),roof=y-13-.36*lift;
  const gap=Math.sqrt(Math.max(0,16-(Math.abs(x)-159)**2));
  return {x,y,z,roof,belt,lift,floor,gap};
 });
 // Keep glazing continuous even when the pencil line has small ripples.
 const panes=new Set();
 for(const direction of [-1,1]){
  const span=sections.filter(s=>s.x*direction>0&&s.lift>6&&Math.abs(s.x)<(height<101?105:151));
  if(span.length<3)continue;
  const edge=direction>0?span.at(-1):span[0];
  const top=Math.max(...span.map(s=>s.z));
  for(const s of span){
   if(Math.abs(edge.x-s.x)<53&&s.z<top-(height<101?2:5))panes.add(s);
  }
 }
 for(const sign of [-1,1]){
  function section({x,y,z,roof,belt,lift,floor,gap}){
   const point=(a,b)=>[x,sign*a,b];
   return [point(0,z),point(32.75-gap,z),point(32.75+gap,z),point(roof,z),
    point(roof+5,z-2),point(roof+7,z-5),point(y-7,belt+2),point(y-3,belt),
    point(y,belt-Math.min(3,(belt-floor)*.22)),point(y-.7,belt-Math.min(7,(belt-floor)*.5)),point(y-4,floor+Math.min(2,(belt-floor)*.25)),point(y-4,floor)];
  }
  const rows=sections.map(section);
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],s=sections[i],prev=sections[i-1];
   for(let k=0;k<a.length-1;k++){
    if(k===1&&(s.gap||prev.gap))continue;
    let dst=body;
    if(k===5&&s.lift>5&&(height<101?Math.abs(s.x)<92:Math.abs(s.x)>2.5&&Math.abs(s.x)<151))dst=glass;
    if(k<3&&panes.has(s))dst=glass;
    if(k===10)dst=trim;
    quad(dst,a[k],b[k],b[k+1],a[k+1]);
   }
  }
  for(const i of [0,rows.length-1]){
   const row=rows[i],x=row[0][0],z=row[0][2],y=sign*sections[i].y;
   // Fill the end face in bands with an inset grille and light strips.
   const center=p=>[x,0,p[2]];
   for(let k=3;k<11;k++)quad(k===10?trim:body,center(row[k]),row[k],row[k+1],center(row[k+1]));
   function panel(dst,lo,hi,b,t){
    const p=(u,v)=>[x+Math.sign(x)*.25,y*u,v];
    quad(dst,p(lo,b),p(hi,b),p(hi,t),p(lo,t));
   }
   panel(i?light:tail,.48,.9,z-15,z-10);
   panel(trim,0,.55,row[11][2]+4,z-20);
  }
 }
 return [body,glass,trim,light,tail];
}
export function sketchPreview(original,binary,profile,values,mode){
 const doc=structuredClone(original);delete doc.animations;
 const root=doc.nodes[0];
 root.children=mode==='shell'?[]:root.children.filter(i=>!doc.nodes[i].name?.startsWith('Formula_'));
 const colors=[[.025,.22,.82],[.014,.032,.062],[.018,.021,.03],[.85,.96,1],[.94,.015,.025]];
 const parts=surfaces(profile,values);
 let offset=(binary.length+3)&~3;
 const bytes=new Uint8Array(offset+parts.reduce((n,p)=>n+p.length*4,0));bytes.set(binary);
 parts.forEach((p,i)=>{
  if(!p.length)return;
  const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
  p.forEach((v,k)=>{const a=k%3;min[a]=Math.min(min[a],v);max[a]=Math.max(max[a],v)});
  const array=new Float32Array(p);bytes.set(new Uint8Array(array.buffer),offset);
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:array.byteLength,target:34962})-1;
  const POSITION=doc.accessors.push({bufferView,componentType:5126,count:p.length/3,type:'VEC3',min,max})-1;
  const material=doc.materials.push({doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...colors[i],1],metallicFactor:.19,roughnessFactor:.35}})-1;
  const mesh=doc.meshes.push({primitives:[{attributes:{POSITION},material}]})-1;
  root.children.push(doc.nodes.push({name:'Sketch_'+i,mesh})-1);
  offset+=array.byteLength;
 });
 doc.buffers[0].byteLength=bytes.length;
 return {document:doc,binary:bytes};
}
