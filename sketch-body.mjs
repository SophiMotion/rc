// Normalize each corner into outer-to-inner columns and bottom-to-top rows.
// Fold the two ends of a front/rear drawing together, keeping bilateral detail.
export function cornerInk(gray,w,x0,x1,top,base,limit,kind){
 const grid=new Float32Array(640);
 const span=x1-x0,h=base-top,side=kind!=='face',depth=span*(side ? .18 : .5);
 for(let y=Math.ceil(base-.78*h);y<=base-.30*h;y++){
  const row=Math.round(((base-y)/h-.30)*19/.48);
  for(let x=x0;x<=x1;x++){
   if(gray[y*w+x]>=limit)continue;
   const d=side?(kind==='left'?x-x0:x1-x):Math.min(x-x0,x1-x);
   if(d>depth)continue;
   const j=row*32+Math.round(d*31/depth);
   grid[j]+=1;
  }
 }
 const scale=1/Math.max(1,Math.min(depth/31,.48*h/19)*(side?1:1.7));
 return {samples:Array.from(grid,n=>Math.min(1,Math.round(100*n*scale)/100)),
  candidates:outlines(gray,w,x0,x1,top,base,limit,kind)};
}

export async function inferBody(profile,ink,left,corners){
 const outlines={},regions={},payload={outlines,regions};
 if(ink){
  const line=Array.from(profile),grid=ink.slice();
  if(!left){
   line.reverse();
   for(let i=0;i<576;i+=48)grid.splice(i,48,...grid.slice(i,i+48).reverse());
  }
  outlines.side=line;
  payload.features=[...line,...grid];
  [regions.nose,regions.tail]=left?corners:[...corners].reverse();
 }
 for(const k of ['top','front','rear']){
  const view=profile.views[k];
  if(!view)continue;
  outlines[k]=view.profile;
  if(view.corner)regions[k]=view.corner;
 }
 const candidates={};
 for(const [key,region] of Object.entries(regions)){
  candidates[key]=region.candidates;regions[key]=region.samples;
 }
 const response=await fetch('/api/sketch/body',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)});
 if(!response.ok)throw Error('Local inference unavailable');
 const result=await response.json();
 if(result.model!=='body-1'||!result.profiles||!result.lights)throw Error('Invalid body prediction');
 for(const [key,set] of Object.entries(candidates))result.lights[key]=matchInk(result.lights[key],set);
 return result;
}

// Return separate estimated surfaces, leaving the input samples intact for
// editing and for the fixed arch and post reference.
export function fittedBody(profile,lamps,views){
 const {profiles,lights}=views.body;
 const fitted={...views};
 for(const key of ['top','front','rear']){
  if(profiles[key]&&views[key])fitted[key]={...views[key],profile:profiles[key]};
 }
 const sides=[...lamps];
 for(const [i,key] of ['rear','front'].entries()){
  const face=lights[key],corner=lights[i?'nose':'tail'];
  if(face&&fitted[key]&&!fitted[key].faces&&!fitted[key].lamps){
   fitted[key].lamps=face.map(([u,b,t])=>[1-u,.30+.48*b,.30+.48*t]).reverse();
  }
  if(!sides[i]&&corner){
   const lines=corner.map(([u,b,t])=>[.18*u,.30+.48*b,.30+.48*t]);
   sides[i]={vertical:false,lines,red:false};
  }
 }
 return {profile:profiles.side?[...profiles.side].reverse():profile,views:fitted,lamps:sides};
}

// Use the prediction as a search region. A closed outline supplies the actual
// borders, retaining asymmetric corners that the lower-resolution model loses.
function outlines(gray,w,x0,x1,top,base,limit,kind){
 const depth=(x1-x0)*(kind==='face' ? .5 : .18),h=base-top;
 const W=Math.floor(depth),H=Math.floor(h*.48);
 const result=[];
 if(W<10||H<10)return result;
 for(const right of kind==='face'?[false,true]:[kind==='right']){
  const open=new Uint8Array(W*H);
  for(let v=0;v<H;v++)for(let u=0;u<W;u++){
   const x=right?x1-u:x0+u,y=Math.round(base-.30*h)-v;
   open[v*W+u]=Number(gray[y*w+x]>=limit);
  }
  for(let j=0;j<open.length;j++){
   if(!open[j])continue;
   let touch=false,lo=W,hi=-1,b=H,t=0;
   const queue=[j];open[j]=0;
   for(let k=0;k<queue.length;k++){
    const i=queue[k],x=i%W,y=Math.floor(i/W);
    if(!x||!y||x===W-1||y===H-1)touch=true;
    lo=Math.min(lo,x);hi=Math.max(hi,x);b=Math.min(b,y);t=Math.max(t,y);
    for(const n of [i-1,i+1,i-W,i+W])if(open[n]){open[n]=0;queue.push(n)}
   }
   if(touch||hi-lo<.13*W||hi-lo>.93*W||t-b>.57*H||t-b<.028*H||queue.length<.007*W*H)continue;
   const bottom=new Int32Array(W).fill(H),upper=new Int32Array(W);
   for(const i of queue){
    const x=i%W,y=Math.floor(i/W);
    bottom[x]=Math.min(bottom[x],y);upper[x]=Math.max(upper[x],y);
   }
   const lines=[];
   for(let k=0;k<=32;k++){
    const x=Math.round(lo+(hi-lo)*k/32);
    lines.push([x/depth,(bottom[x]-.5)/(.48*h),(upper[x]+.5)/(.48*h)]);
   }
   result.push(lines);
  }
 }
 return result;
}
function matchInk(prediction,candidates){
 if(!prediction)return null;
 let score=.255,selected;
 for(const lines of candidates){
  const error=lines.reduce((total,[x,b,t],j)=>{
   const [u,y,z]=prediction[Math.round(j*(prediction.length-1)/(lines.length-1))];
   return total+Math.abs(x-u)*.65+Math.abs(b-y)*.5+Math.abs(t-z)*.5;
  },0)/lines.length;
  if(error<score){score=error;selected=lines}
 }
 if(!selected)return null;
 return selected.map(([x,b,t],i,all)=>{
  const a=all[i-1]||all[i],c=all[i+1]||all[i];
  return [x,(a[1]+2*b+c[1])/4,(a[2]+2*t+c[2])/4];
 });
}

// Blend shading across coincident vertices on curved panels. Keep creases
// and different materials separate and never move the geometry itself.
export function panelNormals(points){
 const normals=new Float32Array(points.length),groups=new Map();
 for(let i=0;i<points.length;i+=9){
  const [x,y,z,a,b,c,d,e,f]=points.slice(i,i+9);
  const nx=(b-y)*(f-z)-(c-z)*(e-y),ny=(c-z)*(d-x)-(a-x)*(f-z),nz=(a-x)*(e-y)-(b-y)*(d-x);
  const size=Math.hypot(nx,ny,nz);
  if(size<1e-9){for(let j=i;j<i+9;j+=3)normals[j+2]=1;continue}
  const u=nx/size,v=ny/size,w=nz/size;
  for(let j=i;j<i+9;j+=3){
   const key=points.slice(j,j+3).map(n=>Math.round(n*1000)).join(',');
   let list=groups.get(key);
   if(!list){list=[];groups.set(key,list)}
   let group=list.find(g=>g.u*u+g.v*v+g.w*w>.83);
   if(!group){group={u,v,w,x:0,y:0,z:0,indices:[]};list.push(group)}
   // Corner angles keep thin triangles from biasing the shoulder normals.
   const a=i+(j-i+3)%9,b=i+(j-i+6)%9;
   const dot=(points[a]-points[j])*(points[b]-points[j])+
    (points[a+1]-points[j+1])*(points[b+1]-points[j+1])+
    (points[a+2]-points[j+2])*(points[b+2]-points[j+2]);
   const angle=Math.atan2(size,dot);
   group.x+=u*angle;group.y+=v*angle;group.z+=w*angle;group.indices.push(j);
  }
 }
 for(const list of groups.values())for(const g of list){
  const len=Math.hypot(g.x,g.y,g.z);
  for(const j of g.indices){
   normals[j]=g.x/len;normals[j+1]=g.y/len;normals[j+2]=g.z/len;
  }
 }
 return normals;
}
