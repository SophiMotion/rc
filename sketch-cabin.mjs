// Fit a cabin to a broken elevation only when there are interior strokes
// below a raised roof. Keep clear, complete pane outlines as drawn.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function smooth(line,r){
 return line.map((_,i)=>{
  let sum=0,n=0;
  for(let j=-r;j<=r;j++){
   const w=r+1-Math.abs(j);
   sum+=w*line[clamp(i+j,0,line.length-1)];n+=w;
  }
  return sum/n;
 });
}
export function repairCabin(side,{data,width:w,height:h},tiny){
 const {profile,glazing,left}=side;
 const high=profile.flatMap((z,i)=>z>.89?[i]:[]);
 const a=high[0],b=high.at(-1);
 if(!(a>=10&&b<=55&&b-a>=6&&b-a<=30))return;
 const span=glazing?glazing.at(-1)[0]-glazing[0][0]:0;
 const depth=glazing?.filter(p=>p[1]-p[2]>.09).length/(glazing?.length||1);
 if(span>.18&&depth>.62&&!tiny)return;
 const ink=(x,y)=>data[(y*w+x)*4+1]<171;
 let y0=h,y1=0;
 for(let y=0;y<h;y++){
  let n=0;
  for(let x=0;x<w;x++)if(ink(x,y))n++;
  if(n>.045*w){y0=Math.min(y0,y);y1=y}
 }
 let votes=0,sill=.73;
 for(let y=Math.round(y0+.20*(y1-y0));y<y0+.39*(y1-y0);y++){
  let n=0;
  for(let x=Math.round(a*w/64);x<b*w/64;x++)if(ink(x,y))n++;
  if(n>votes){votes=n;sill=(y1-y)/(y1-y0)}
 }
 if(votes<.16*(b-a)*w/64)return;
 // Repair short dips in the hood, then round the roof between its two pillars.
 const z=profile.map((v,i)=>Math.max(v,Math.min(profile[i-3]||0,profile[i+3]||0)));
 for(let i=a;i<=b;i++){
  const u=(i-a)/(b-a);
  z[i]=.94+.06*Math.sin(Math.PI*u);
 }
 for(const dir of [-1,1]){
  const edge=dir<0?a:b;
  const hood=(dir<0)===left;
  const foot=clamp(edge+dir*(hood?9:8),4,60);
  const low=clamp(z[foot],hood?.62:.66,hood?.71:.76);
  for(let i=edge;i!==foot;i+=dir)z[i]=.94+(low-.94)*(i-edge)/(foot-edge);
  const end=dir<0?0:64;
  for(let i=foot;i!==end;i+=dir){
   const u=(i-foot)/(end-foot);
   z[i]=low-(hood?.14:.085)*u*u;
  }
  z[end]=low-(hood?.19:.14);
 }
 const shape=smooth(z,2);
 const start=a-(left?6:5),stop=b+(left?5:6);
 const split=start+(stop-start)*(left?.655:.345);
 const panes=[];
 for(const [l,r,id] of [[start,split-.45,1],[split+.45,stop,2]]){
  for(let i=0;i<=36;i++){
   const u=l+(r-l)*i/36,j=Math.floor(u);
   const t=left?(u-start)/(stop-start):(stop-u)/(stop-start);
   const top=shape[j]+(shape[j+1]-shape[j])*(u-j)-.052;
   const bottom=clamp(sill,.686,.72)+.035*t+.055*Math.max(0,(t-.86)/.14)**2;
   if(top>bottom+.012)panes.push([u/64,top,bottom,id]);
  }
 }
 if(panes.length<36)return;
 side.profile=shape;side.glazing=panes;side.repaired=true;
}
export function smoothReference(view,kind){
 // Filter missing columns from faint line art before it can pinch a fender.
 const plan=kind==='top';
 const line=view.profile.map((v,i)=>{
  const near=view.profile.slice(Math.max(0,i-6),i+7).sort((a,b)=>a-b);
  return near[Math.floor(near.length*.7)];
 });
 if(!plan){
  // Symmetrize a broken pair of lamp traces only in thumbnail mode.
  const faces=view.faces.filter(Boolean);
  if(faces.length){
   const avg=fn=>faces.reduce((a,f)=>a+fn(f),0)/2;
   const start=clamp(avg(f=>f[0][0]),.38,.59),stop=clamp(avg(f=>f.at(-1)[0]),start+.26,.95);
   const mid=avg(f=>f.reduce((a,p)=>a+(p[1]+p[2])/2,0)/f.length);
   const depth=clamp(avg(f=>Math.max(...f.map(p=>p[2]-p[1])))*.41,.049,.075);
   const path=Array.from({length:29},(_,i)=>{
    const t=i/28,z=mid+.038*(t-.5),r=depth*(.32+.68*Math.sin(Math.PI*t)**.42);
    return [start+(stop-start)*t,z-r,z+r];
   });
   view.faces=[path,path];
  }
  view.vents=view.vents.filter(v=>v.lines.length>6&&v.lines.at(-1)[0]-v.lines[0][0]>.14).map(v=>{
   const a=v.lines[0][0],b=v.lines.at(-1)[0],z=v.lines.reduce((s,p)=>s+(p[1]+p[2])/2,0)/v.lines.length;
   const r=v.lines.reduce((s,p)=>s+p[2]-p[1],0)/(2*v.lines.length);
   return {...v,lines:v.lines.map(([u])=>{
    const t=(u-a)/(b-a),half=r*(.48+.6*Math.sin(Math.PI*t)**.24);
    return [u,z-half,z+half];
   })};
  });
  const symmetric=[];
  for(const v of view.vents){
   const a=v.lines[0][0],b=v.lines.at(-1)[0];
   if(a<-.1&&b>.1){
    const w=Math.min(.87,(b-a)/2);
    symmetric.push({...v,lines:v.lines.map(([u,l,h])=>[2*w*((u-a)/(b-a)-.5),l,h])});
   }else{
    const inner=Math.min(Math.abs(a),Math.abs(b)),outer=Math.max(Math.abs(a),Math.abs(b));
    const central=kind==='front'&&inner<.12&&outer<.52;
    const lines=v.lines.map(([u,l,h])=>[clamp(Math.abs(u),.028,central?.32:.96),l,h]).sort((a,b)=>a[0]-b[0]);
    if(lines.at(-1)[0]-lines[0][0]<.12)continue;
    const [u,l,h]=lines[Math.floor(lines.length/2)];
    if(!central&&symmetric.some(t=>t.lines.some(([x,y,z])=>Math.abs(x-u)<.1&&l<z&&h>y)))continue;
    symmetric.push({...v,lines},{...v,lines:lines.map(([x,l,h])=>[-x,l,h]).reverse()});
   }
  }
  view.vents=symmetric;
 }
 view.profile=smooth(line.map((v,i)=>plan?Math.max(v,.97-.14*Math.pow(Math.abs(i-50)/50,8)):v),5);
}
export function cabinScreens(rows,height){
 for(const dir of [-1,1]){
  const side=rows.filter(s=>s.x*dir>0&&Math.abs(s.x)<140);
  for(const s of side)s.screen=null;
  for(let i=1;i<side.length-1;i++){
   const s=side[i];
   const slope=-dir*(side[i+1].z-side[i-1].z)/(side[i+1].x-side[i-1].x);
   if(s.z>height*(dir>0?.735:.775)&&s.z<height*.955&&slope>.18)s.screen=[4-s.roof,s.roof-4];
  }
 }
}
