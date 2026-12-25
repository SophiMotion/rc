// Model inputs are a normalized 65-point roofline and 48 x 12 cabin ink cells.
// Reverse the drawing into nose-left coordinates for the regressor.
export function cabinInk(gray,w,start,end,roof,base,limit){
 const cells=Array(576).fill(0),h=base-roof;
 for(let x=start;x<=end;x++){
  const col=Math.round(47*(x-start)/(end-start));
  let edge=-1;
  for(let y=roof;y<=roof+.5*h;y++){
   if(gray[y*w+x]>=limit)continue;
   if(edge<0)edge=y;
   if(y-edge<.032*h)continue;
   const i=48*Math.round(22*(y-roof)/h)+col;
   cells[i]=Math.min(1,cells[i]+45/(end-start));
  }
 }
 return cells;
}
export async function inferCabin(profile,ink,left){
 const line=Array.from(profile),grid=ink.slice();
 if(!left){
  line.reverse();
  for(let i=0;i<576;i+=48)grid.splice(i,48,...grid.slice(i,i+48).reverse());
 }
 const response=await fetch('/api/sketch/cabin',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({features:[...line,...grid]}),signal:AbortSignal.timeout(6000)});
 if(!response.ok)throw Error('Local inference unavailable');
 const {landmarks:p,model}=await response.json();
 if(model!=='cabin-1'||p?.length!==5||!p.every(n=>Number.isFinite(n)&&n>0&&n<1))throw Error('Invalid landmarks');
 return p;
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function cabinPane([l,a,b,r,sill]){
 return Array.from({length:49},(_,i)=>{
  const t=i/48,x=l+t*(r-l);
  const u=clamp(Math.min((x-l)/(a-l),(r-x)/(r-b)),0,1);
  const bottom=sill+.035*t;
  return [x,bottom+.004+(.947-bottom)*(u+.14*u*(1-u)),bottom];
 });
}
// Operate on free surfaces only, after sampling the original rims and mounts.
// Distance-based filtering avoids bias from densely sampled arch sections.
export function refine(sections,landmarks,length,height,glazing){
 const [l,a,b,r,sill]=landmarks;
 const sillLine=glazing?Math.min(...glazing.map(p=>p[2]))*.8+sill*.2:sill;
 const source=sections.map(s=>({...s}));
 const windscreens=new Set();
 for(let i=0;i<sections.length;i++){
  const s=sections[i],u=.5-s.x/length;
  const blend=clamp((150-Math.abs(s.x))/38,0,1);
  const weight=blend*blend*(3-2*blend);
  let sum=0,z=0,y=0,roof=0,shoulder=0;
  for(let k=1;k<source.length-1;k++){
   const p=source[k],dx=Math.abs(p.x-s.x);
   if(dx>28)continue;
   const w=(1-dx/28)**2*(source[k+1].x-source[k-1].x);
   sum+=w;z+=w*p.z;y+=w*p.y;roof+=w*p.roof;shoulder+=w*(p.shoulder||0);
  }
  if(sum&&weight>0){
   // Preserve the requested peak height and width.
   if(s.z<height-.05)s.z+=weight*(z/sum-s.z)*.86;
   s.y+=weight*(y/sum-s.y)*.92;
   s.roof+=weight*(roof/sum-s.roof)*.92;
   s.shoulder=(s.shoulder||0)*(1-weight)+weight*shoulder/sum;
  }
  const belt=height*(sillLine+.035*clamp((u-l)/(r-l),0,1))-3;
  s.belt=clamp(s.belt+weight*(belt-s.belt),s.floor+4,s.z-8);
  s.lift=Math.max(0,s.z-s.belt-8);
  const v=clamp(Math.min((u-l)/(a-l),(r-u)/(r-b)),0,1);
  const bottom=height*(sill+.035*(u-l)/(r-l));
  if(!glazing)s.edge=u>=l&&u<=r&&s.z>bottom+3?[bottom+.004*height+(.947*height-bottom)*(v+.14*v*(1-v)),bottom]:null;
  if(((u>l-.025&&u<a-.008)||(u>b+.008&&u<r+.018))&&s.z>belt+5&&Math.abs(s.x)<150)windscreens.add(s);
 }
 return windscreens;
}
