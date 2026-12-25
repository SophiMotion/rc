import {cabinScreens} from './sketch-cabin.mjs?v=76';
import {wheelFraction} from './sketch-size.mjs?v=76';
import {sideDetails,endDetails} from './sketch-detail.mjs?v=73';
import {coupe} from './m3-study.mjs?v=72';
import {features,fitScreens} from './sketch-features.mjs?v=73';
import {cornerInk,fittedBody,panelNormals} from './sketch-body.mjs?v=78';
import {cabinInk,refine} from './sketch-hybrid.mjs?v=71';
import {applyViews,drawFace,sampleAt} from './sketch-views.mjs?v=73';
import {detectLamps,lampGeometry,paint} from './sketch-lamps.mjs?v=71';
// Concept surfaces in chassis coordinates (mm). X points toward the nose.
export const sample=[.58,.69,.73,.74,.75,.75,.75,.76,.79,.84,.91,.98,1,1,.999,.99,.976,.95,.91,.86,.81,.76,.72,.68,.64];
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
function median(xs){return xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)]}

// Coordinates are fractions of the drawing bounds, from left and bottom.
export const sampleGlass=[[.38,.80,.795],[.41,.854,.79],[.475,.955,.783],
 [.5,.968,.78],[.6,.947,.762],[.62,.936,.76],[.661,.915,.834],
 [.72,.885,.83],[.75,.821,.819]];

// Prefer a sustained patch of shading to isolated roof strokes or wheel spokes.
function traceGlass(gray,w,start,end,roof,base,ink,paper){
 const span=end-start,h=base-roof;
 const dark=ink+.36*(paper-ink);
 const candidates=[];
 for(let x=Math.ceil(start+.16*span);x<=end-.16*span;x++){
  let best=null,first=-1;
  const runs=[];
  for(let y=roof;y<=roof+.345*h+1;y++){
   if(y<=roof+.345*h&&gray[y*w+x]<dark){
    if(first<0)first=y;
   }else if(first>=0){
    const depth=y-first;
    if(depth>=Math.max(2,.015*h)){
     const prev=runs.at(-1);
     if(prev&&first-prev.bottom<=h*.068){
      prev.bottom=y-1;prev.depth+=depth;
     }else runs.push({x,depth,top:first,bottom:y-1});
    }
    first=-1;
   }
  }
  for(const run of runs)if(run.top<roof+.215*h&&(!best||run.depth>best.depth))best=run;
  if(best&&best.depth>=Math.max(3,.029*h))candidates.push(best);
 }
 let group,winner;
 for(const c of candidates){
  if(!group||c.x-group.last>span*.024)group={points:[],score:0};
  group.last=c.x;group.points.push(c);group.score+=c.depth;
  if(!winner||group.score>winner.score)winner=group;
 }
 if(!winner)return null;
 const pts=winner.points,lo=pts[0].x,hi=pts.at(-1).x;
 if(hi-lo<span*.12||hi-lo>span*.61||pts.length<(hi-lo)*.62||winner.score<.012*span*h)return null;
 const steps=Math.ceil((hi-lo)/span*160);
 const contour=Array.from({length:steps+1},(_,i)=>{
  const x=lo+(hi-lo)*i/steps;
  let near=pts.filter(p=>Math.abs(p.x-x)<=span*.009);
  if(!near.length)near=pts.filter(p=>Math.abs(p.x-x)<=span*.025);
  const quantile=(key,t)=>near.map(p=>p[key]).sort((a,b)=>a-b)[Math.floor(t*near.length)];
  const top=quantile('top',.35),bottom=quantile('bottom',.75);
  return [(x-start)/span,(base-top)/h,(base-bottom)/h];
 });
 // Reject isolated construction marks below the sill without flattening the rear kick-up.
 const clean=contour.map(([u,t,b],i)=>{
  const neighbors=contour.slice(Math.max(0,i-6),i+7);
  return [u,t,Math.max(b,median(neighbors.map(p=>p[2]))-.003)];
 });
 return clean.map(([u],i)=>{
  const avg=k=>[1,2,3,4,3,2,1].reduce((v,w,j)=>v+w*clean[clamp(i+j-3,0,steps)][k],0)/16;
  const middle=(avg(1)+avg(2))/2;
  const half=Math.max(.001,(avg(1)-avg(2))*.5*Math.min(1,.1+Math.min(i,steps-i)*.35));
  return [u,middle+half,middle-half];
 });
}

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
  let count=0,first=w,last=-1;
  for(let x=0;x<w;x++)if(gray[y*w+x]<limit){
   count++;first=Math.min(first,x);last=x;
  }
  if(count<Math.max(3,w*.006)&&last-first<w*.25)continue;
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
 let outlined=features(data,gray,w,start,end,roof,base,limit,'side').glass;
 // Thin blueprint strokes can break when reduced to the tracing canvas.
 // Retry faint lines and bridge small gaps only within the cabin band.
 if(!outlined){
  const repaired=gray.slice(),threshold=paper-Math.max(15,(paper-ink)*.23);
  for(let y=roof;y<roof+.42*(base-roof);y++)for(let x=start+4;x<end-4;x++){
   const i=y*w+x;
   if(gray[i]>=threshold)continue;
   for(const step of [1,w,w-1,w+1]){
    for(let n=2;n<=5;n++){
     if(gray[i+n*step]<threshold){
      for(let k=1;k<n;k++)repaired[i+k*step]=0;
      break;
     }
    }
   }
  }
  const panes=features(data,repaired,w,start,end,roof,base,threshold,'side').glass;
  if(panes&&panes.at(-1)[0]-panes[0][0]>.14)outlined=panes;
 }
 const shaded=traceGlass(gray,w,start,end,roof,base,ink,paper);
 // A narrow enclosed glint on a shaded window is not the full pane.
 const area=p=>p?.reduce((v,[x,t,b,id],i)=>i&&id===p[i-1][3]?v+(x-p[i-1][0])*(t-b):v,0)??0;
 const glazing=area(shaded)>area(outlined)*1.45?shaded:outlined;
 const lamps=detectLamps(data,w,start,end,roof,base);
 const corners=['left','right'].map(k=>cornerInk(gray,w,start,end,roof,base,limit,k));
 for(const [i,region] of corners.entries()){
  const line=region.candidates.find(c=>c[0][0]<.49&&c.at(-1)[0]<.9&&c.every(([,a,b])=>a>.14&&b-a<.38));
  if(!lamps[i]&&line)lamps[i]={vertical:false,red:false,lines:line.map(([u,b,t])=>[.18*u,.30+.48*b,.30+.48*t])};
 }
 return {aspect:ratio,axles:wheelFraction(gray,w,start,end,roof,base,limit),corners,ink:cabinInk(gray,w,start,end,roof,base,limit),profile,left,lamps,length,height:clamp(Math.round(length*ratio-10),88,148),glazing};
}
function sectionsFor(profile,[length,width,height],glazing,lamps,views,fixed){
 length-=.5; // Reserve 0.25 mm for the light and grille faces at either end.
 const xs=new Set(Array.from({length:161},(_,i)=>length*(i/160-.5)));
 const pane=glazing?.map(([u,top,bottom,id])=>[(u-.5)*length,top*height,bottom*height,id]);
 if(pane)for(const [x] of pane)xs.add(x);
 function edges(x){
  if(!pane||x<pane[0][0]||x>pane.at(-1)[0])return null;
  const i=Math.max(1,pane.findIndex(p=>p[0]>=x)),a=pane[i-1],b=pane[i];
  if(a[3]!==b[3]&&x<b[0])return null;
  const t=(x-a[0])/(b[0]-a[0]);
  return [a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),b[3]];
 }
 for(const sign of [-1,1]){
  for(let i=0;i<=24;i++)xs.add(sign*159+4*Math.cos(i*Math.PI/24));
  for(let i=0;i<=40;i++)xs.add((sign>0?103:-106.4)+37*Math.cos(i*Math.PI/40));
 }
 // Keep exactly the same tessellation through the arches and post bores.
 if(fixed){
  const locked=x=>Math.abs(x-(x>0?103:-106.4))<=39||Math.abs(Math.abs(x)-159)<=5;
  for(const x of xs)if(locked(x))xs.delete(x);
  for(const {x} of fixed)if(locked(x))xs.add(x);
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
  const dx=Math.abs(x-(x>0?103:-106.4));
  const floor=dx<=37?19+Math.sqrt(Math.max(0,37**2-dx**2)):Math.max(9*end,19-16*(dx-37));
  const low=clamp((110-height)/22,0,1);
  const cap=height-(height-82)*clamp((Math.abs(x)-115)/39,0,1)-(18-10*low)*end;
  // Blend a continuous windscreen over the camera instead of stepping around it.
  const rack=86-22*clamp((Math.abs(x-6)/77)**2,0,1);
  const minZ=Math.max(66-2*low-21*end,rack-22*end);
  const blend=Math.max(0,4-Math.abs(requested-minZ));
  // The outermost pencil stroke can fall below the lamp after roof smoothing.
  // Keep a narrow lip over the traced strip within the original post cap.
  const strip=lamps[x>0?1:0];
  const lip=strip&&!strip.vertical ? (strip.lines[0][2]*height+5)*(1-clamp((length/2-Math.abs(x)-16)/45,0,1)**2) : 0;
  const z=Math.min(cap,Math.max(lip,Math.max(requested,minZ)+blend*blend/16));
  const y=width/2-13*end;
  const arch=Math.max(0,1-(dx/46)**2);
  const belt=Math.min(z-8,70-10*low-10*end+low*(6*arch+9*clamp((-x-60)/45,0,1)));
  const lift=Math.max(0,z-belt-8),roof=y-13-.36*lift;
  const gap=Math.sqrt(Math.max(0,16-(Math.abs(x)-159)**2));
  return {x,y,z,roof,belt,lift,floor,gap,edge:edges(x)};
 });
 applyViews(sections,views,length,width,height);
 return sections;
}
export function surfaces(profile,values,glazing,lamps=[],views,base=values){
 const [size,width,height]=values,length=size-.5;
 const reference=sectionsFor(profile,base,glazing,lamps,views);
 if(views?.body){
  const fitted=fittedBody(profile,lamps,views);
  lamps=fitted.lamps;
  if(!views.repaired){profile=fitted.profile;views=fitted.views}
 }
 const sections=views?.body||values.some((v,i)=>v!==base[i])?sectionsFor(profile,values,glazing,lamps,views,reference):reference;
 const body=[],glass=[],trim=[],light=[],tail=[],accent=[],steel=[];
 const detailed=views?.details&&(glazing||views.front||views.rear||views.top)&&glazing!==sampleGlass;
 const palette={body,glass,trim,light,tail,accent,steel,quad};
 function quad(dst,a,b,c,d){dst.push(...a,...b,...c,...a,...c,...d)}
 // Sample the original sketch at the same chassis X, even after a length edit.
 let j=0;
 for(const s of sections){
  while(j<reference.length-2&&reference[j+1].x<s.x)j++;
  const a=reference[j],b=reference[j+1],t=clamp((s.x-a.x)/(b.x-a.x),0,1);
  const original=fn=>fn(a)+(fn(b)-fn(a))*t;
  const mix=(u,v,k)=>u+(v-u)*k*k*(3-2*k);
  const mount=clamp((Math.abs(Math.abs(s.x)-159)-5)/12,0,1);
  s.z=mix(original(p=>p.z),s.z,mount);
  s.belt=Math.min(s.belt,s.z-8);
  const free=clamp((Math.abs(s.x-(s.x>0?103:-106.4))-39)/20,0,1);
  s.rim=mix(original(p=>p.y-4-(p.skirt||0)),s.y-4-(s.skirt||0),free);
  s.floor=mix(original(p=>p.floor),s.floor,free);
 }
 // Fit the plan above the original lip, leaving room for the fixed wheel opening.
 if(views?.body&&views.top){
  for(const s of sections){
   const u=.5-s.x/length,span=sampleAt(views.top.profile,views.top.flip?1-u:u);
   const y=Math.max(s.rim+2,span*width/2);
   s.roof=clamp(s.roof+y-s.y,40,y-10);s.y=y;
  }
 }
 if(views?.cabin&&!views.repaired)refine(sections,views.cabin,length,height,glazing);
 const ends=[-1,1].map((dir,i)=>lamps[i]
  ?lampGeometry(lamps[i],dir,length,height,sections,trim,light,tail,false):{patches:[]});
 if(detailed){
  // Smooth noisy changes in perspective above the sills. Keep the original
  // arch lip and deck heights, including the four mounting seats.
  const raw=sections.map(s=>({...s}));
  for(const s of sections){
   let sum=0,y=0,roof=0,belt=0;
   for(let j=1;j<raw.length-1;j++){
    const a=raw[j],dx=Math.abs(a.x-s.x);
    if(dx>23)continue;
    const w=(raw[j+1].x-raw[j-1].x)*(1-dx/23)**2;
    sum+=w;y+=w*a.y;roof+=w*a.roof;belt+=w*a.belt;
   }
   if(!sum)continue;
   const fade=clamp((length/2-Math.abs(s.x))/22,0,1);
   s.y=clamp(s.y+(y/sum-s.y)*fade*.9,s.rim+1,width/2);
   s.roof=clamp(s.roof+(roof/sum-s.roof)*fade*.9,40,s.y-12);
   s.belt=clamp(s.belt+(belt/sum-s.belt)*fade*.9,s.floor+3,s.z-8);
  }
 }
 fitScreens(sections,views,length,height,width);
 if(views?.repaired&&glazing?.length){
  cabinScreens(sections,height);
  // Carry the same belt height through pillar stations without a pane.
  const sill=Math.min(...glazing.map(p=>p[2]))*height-2;
  for(const s of sections){
   const blend=clamp((125-Math.abs(s.x))/36,0,1);
   s.belt=Math.max(s.floor+3,Math.min(s.z-8,s.belt+blend*(sill-s.belt)));
  }
 }
 for(const s of sections){
  if(s.edge)s.belt=Math.max(s.floor+3,Math.min(s.belt,s.edge[1]-1.5));
 }
 for(const sign of [-1,1]){
  function section({x,y,z,roof,belt,lift,floor,gap,edge,rim,skirt=0,shoulder=0}){
   const point=(a,b)=>[x,sign*a,b];
   const upper=edge?clamp(edge[0],belt+2,z-2.2):z-5;
   const lower=edge?clamp(edge[1],belt+.5,upper-.2):belt+2;
   const side=h=>point(roof+5+(y-roof-8)*(z-2-h)/(z-2-belt),h);
   return [point(0,z),point(32.75-gap,z),point(32.75+gap,z),point(roof,z),
    point(roof+5,z-2),side(upper),side(lower),point(y-3-shoulder*.45,belt),
    point(y,belt-Math.min(3,(belt-floor)*.22)),point(y-.7-skirt*.22,belt-Math.min(7,(belt-floor)*.5)),point(rim,floor+2),point(rim,floor)];
  }
  const rows=sections.map(section);
  if(detailed&&glazing)sideDetails(rows,sections,sign,width,palette);
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],s=sections[i],prev=sections[i-1];
   for(let k=0;k<a.length-1;k++){
    if(k===1&&(s.gap||prev.gap))continue;
    let dst=body;
    if(k===5&&s.edge&&prev.edge&&s.edge[2]===prev.edge[2])dst=glass;
    if(k<3&&s.screen&&prev.screen){
     const split=(row,span)=>{
      const y0=sign*row[k][1],y1=sign*row[k+1][1];
      const edge=sign>0?span[1]:-span[0];
      return [row[k][0],sign*clamp(edge,y0,y1),row[k][2]];
     };
     const p=split(a,prev.screen),q=split(b,s.screen);
     quad(glass,a[k],b[k],q,p);
     quad(body,p,q,b[k+1],a[k+1]);
     continue;
    }
    if(k===10)dst=trim;
    if(k>=3&&k<10&&Math.abs(s.x)>length*.27){
     const patches=ends[s.x>0?1:0].patches;
     paint(patches,sign>0?[a[k],b[k],b[k+1]]:[a[k],b[k+1],b[k]],dst);
     paint(patches,sign>0?[a[k],b[k+1],a[k+1]]:[a[k],a[k+1],b[k+1]],dst);
    }else quad(dst,a[k],b[k],b[k+1],a[k+1]);
   }
  }
  for(const i of [0,rows.length-1]){
   const row=rows[i],x=row[0][0];
   // A blank end view stays plain.
   const center=p=>[x,0,p[2]];
   for(let k=3;k<11;k++)quad(k===10?trim:body,center(row[k]),row[k],row[k+1],center(row[k+1]));
   const reference=views?.[i?'front':'rear'];
   const face=reference?.faces?reference.faces[sign===(i?1:-1)?1:0]:reference?.lamps;
   if(detailed&&reference)endDetails(row,sign,!!i,height,face,reference,palette);
   else if(face)drawFace(face,row,sign,!!i,height,i?light:tail,trim,quad);
  }
 }
 return detailed?[body,glass,trim,light,tail,accent,steel]:[body,glass,trim,light,tail];
}
export function sketchPreview(original,binary,profile,values,mode,glazing,lamps,views,base){
 const doc=structuredClone(original);delete doc.animations;
 const root=doc.nodes[0];
 root.children=mode==='shell'?[]:root.children.filter(i=>!doc.nodes[i].name?.startsWith('Formula_'));
 const colors=[[.025,.22,.82],[.014,.032,.062],[.018,.021,.03],[.85,.96,1],[.93,.009,.014]];
 const study=views?.study;
 if(!study&&views?.details)colors.push([.065,.09,.14],[.38,.46,.56]);
 if(study)colors.push([.063,.084,.12],[.02,.027,.042],[.13,.18,.25]);
 const motion=[];
 const parts=mode==="chassis"?[]:views?.solids||(study?coupe(values):surfaces(profile,values,glazing,lamps,views,base));
 let offset=(binary.length+3)&~3;
 const bytes=new Uint8Array(offset+parts.reduce((n,p,i)=>n+p.length*((views?.body||views?.details||study)&&i<2?8:4),0));bytes.set(binary);
 parts.forEach((p,i)=>{
  if(!p.length)return;
  const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
  p.forEach((v,k)=>{const a=k%3;min[a]=Math.min(min[a],v);max[a]=Math.max(max[a],v)});
  const array=new Float32Array(p);bytes.set(new Uint8Array(array.buffer),offset);
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:array.byteLength,target:34962})-1;
  const POSITION=doc.accessors.push({bufferView,componentType:5126,count:p.length/3,type:'VEC3',min,max})-1;
  const material=doc.materials.push({doubleSided:study||!!views?.details||i<3,pbrMetallicRoughness:{baseColorFactor:[...colors[i],1],metallicFactor:.19,roughnessFactor:views?.solids&&i===1?.65:.35}})-1;
  const attributes={POSITION};
  offset+=array.byteLength;
  if((views?.body||views?.details||study)&&i<2){
   const normals=panelNormals(p);
   bytes.set(new Uint8Array(normals.buffer),offset);
   const view=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:normals.byteLength,target:34962})-1;
   attributes.NORMAL=doc.accessors.push({bufferView:view,componentType:5126,count:p.length/3,type:'VEC3'})-1;
   offset+=normals.byteLength;
  }
  const ranges=views?.offsets?.[i]||[[p.length,0,0,0]];
  // Keep the assembled buffers intact. Each printed part has a node
  // with its own contiguous position and normal accessors.
  let start=0;
  for(const [length,dx,dy,dz] of ranges){
   const attrs={};
   for(const [kind,id] of Object.entries(attributes)){
    const acc={...doc.accessors[id],byteOffset:start*4,count:length/3};
    if(kind==='POSITION'){
     acc.min=[Infinity,Infinity,Infinity];acc.max=[-Infinity,-Infinity,-Infinity];
     for(let j=start;j<start+length;j++){
      const k=j%3;acc.min[k]=Math.min(acc.min[k],p[j]);acc.max[k]=Math.max(acc.max[k],p[j]);
     }
    }
    attrs[kind]=doc.accessors.push(acc)-1;
   }
   const mesh=doc.meshes.push({primitives:[{attributes:attrs,material}]})-1;
   const node=doc.nodes.push({name:'Sketch_'+i+'_'+start,mesh})-1;
   root.children.push(node);start+=length;
   if(views?.offsets)motion.push([node,dx+(dy&&i===2?22:0),dy,dz]);
  }
 });
 if(motion.length){
  const animation={name:'Exploded view',samplers:[],channels:[]};
  const out=new Uint8Array(bytes.length+12+motion.length*36);out.set(bytes);
  let cursor=bytes.length;
  function track(values,type){
   const bufferView=doc.bufferViews.push({buffer:0,byteOffset:cursor,byteLength:values.length*4})-1;
   new Float32Array(out.buffer,cursor,values.length).set(values);cursor+=values.length*4;
   return doc.accessors.push({bufferView,type,componentType:5126,count:3,...(type==='SCALAR'?{min:[0],max:[1]}:{})})-1;
  }
  const lift=mode==='full'?100:0,input=track([0,lift?.37:.1,1],'SCALAR');
  for(const [node,x,y,z] of motion){
   const output=track([0,0,0,0,0,lift,x,y,z+lift],'VEC3');
   const sampler=animation.samplers.push({input,output,interpolation:'LINEAR'})-1;
   animation.channels.push({sampler,target:{node,path:'translation'}});
  }
  doc.animations=[animation];doc.buffers[0].byteLength=out.length;
  return {document:doc,binary:out};
 }
 doc.buffers[0].byteLength=bytes.length;
 return {document:doc,binary:bytes};
}
