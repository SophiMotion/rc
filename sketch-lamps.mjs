// Each station is [inward distance, bottom, top] or [height, near, far]
// as a fraction of the sketch bounds. Cross sections preserve hooked tips.
export const defaults=[
 {vertical:true,red:true,lines:[[.525,.063,.064],[.539,.029,.059],[.553,.030,.044],[.58,.034,.045],[.62,.043,.051],[.66,.056,.058]]},
 {vertical:false,red:true,lines:[[.012,.668,.676],[.03,.665,.69],[.09,.676,.704],[.14,.683,.713],[.16,.706,.708]]}
];

export function detectLamps(data,w,start,end,roof,base){
 const span=end-start,h=base-roof;
 return [start,end].map((origin,side)=>{
  // Limit the search to outboard bodywork. Red pencil or yellow marker
  // separates a lamp from black construction lines and white reflections.
  const points=[];
  for(let i=0;i<.205*span;i++){
   const x=origin+(side?-i:i);
   for(let y=Math.ceil(roof+.21*h);y<base-.32*h;y++){
    const k=4*(w*y+x),r=data[k],g=data[k+1],b=data[k+2];
    const red=r-Math.max(g,b),gold=Math.min(r,g)-b;
    if(red>19||gold>44)points.push({i,j:base-y,red:red>19});
   }
  }
  if(!points.length)return null;
  // Cluster contiguous marks and discard stray labels or colored body fills.
  const key=p=>p.j*w+p.i,lookup=new Map(points.map(p=>[key(p),p]));
  let best=[];
  for(const p of points){
   if(!lookup.delete(key(p)))continue;
   const group=[p];
   for(const q of group)for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
    const k=key(q)+dx+w*dy;
    if(lookup.has(k)){group.push(lookup.get(k));lookup.delete(k)}
   }
   if(group.length>best.length)best=group;
  }
  if(best.length<Math.max(8,span*h*.00024)||best.length>span*h*.025)return null;
  const bounds=k=>best.reduce(([a,b],p)=>[Math.min(a,p[k]),Math.max(b,p[k])],[Infinity,0]);
  const [x0,x1]=bounds('i'),[y0,y1]=bounds('j');
  if(x0>span*.105||x1-x0<span*.013||y1-y0>h*.245)return null;
  const vertical=(y1-y0)>.42*(x1-x0);
  const [u,v,du,dv]=vertical?['j','i',h,span]:['i','j',span,h];
  const [lo,hi]=bounds(u),lines=[];
  const radius=vertical?0:Math.max(1,Math.round(span*.003));
  const step=vertical?1:Math.max(1,Math.round(span*.004));
  for(let a=lo;a<=hi;a+=step){
   const slice=best.filter(p=>Math.abs(a-p[u])<=radius).map(p=>p[v]);
   if(slice.length)lines.push([a/du,(Math.min(...slice)-.45)/dv,(Math.max(...slice)+.45)/dv]);
  }
  if(lines.length<3)return null;
  const smooth=lines.map(([u,l,r],i)=>{
   const a=lines[i-1]??lines[i],b=lines[i+1]??lines[i];
   return [u,(a[1]+2*l+b[1])/4,(a[2]+2*r+b[2])/4];
  });
  // Fit straight LED strips only when the residual is within the ink stroke.
  if(!vertical&&smooth.length>=8){
   const avg=fn=>smooth.reduce((s,p)=>s+fn(p),0)/smooth.length;
   const cx=avg(p=>p[0]),cy=avg(p=>(p[1]+p[2])/2);
   const slope=avg(p=>(p[0]-cx)*((p[1]+p[2])/2-cy))/avg(p=>(p[0]-cx)**2);
   const axis=p=>cy+slope*(p[0]-cx);
   const half=avg(p=>p[2]-p[1])/2;
   if(smooth.every(p=>Math.abs((p[1]+p[2])/2-axis(p))<half)){
    for(const p of smooth){
     const r=(p[2]-p[1])*.12+half*.76;
     p[1]=axis(p)-r;p[2]=axis(p)+r;
    }
   }
  }
  return {vertical,lines:smooth,red:best.filter(p=>p.red).length>best.length/2};
 });
}

// Partition the original side triangles at the traced borders. This keeps
// each lens flush on the curved shoulder without overlapping the shell.
function split(poly,A,B){
 const inside=[],outside=[];
 const distance=p=>(B[0]-A[0])*(p[2]-A[1])-(B[1]-A[1])*(p[0]-A[0]);
 let q=poly.at(-1),d=distance(q);
 for(const p of poly){
  const e=distance(p);
  if(d*e<0){
   const hit=q.map((x,i)=>x+(p[i]-x)*d/(d-e));
   inside.push(hit);outside.push(hit);
  }
  if(e>=0)inside.push(p);
  if(e<=0)outside.push(p);
  q=p;d=e;
 }
 return [inside,outside];
}
function emit(dst,poly){
 for(let i=2;i<poly.length;i++)dst.push(...poly[0],...poly[i-1],...poly[i]);
}
export function paint(patches,triangle,dst){
 let pending=[triangle];
 for(const patch of patches){
  const remaining=[];
  for(const poly of pending){
   if(poly.every(p=>p[0]<=patch.left)||poly.every(p=>p[0]>=patch.right)||
      poly.every(p=>p[2]<=patch.bottom)||poly.every(p=>p[2]>=patch.top)){
    remaining.push(poly);continue;
   }
   let part=poly;
   for(let i=0;i<4&&part.length>=3;i++){
    const [a,b]=split(part,patch.corners[i],patch.corners[(i+1)%4]);
    if(b.length>=3)remaining.push(b);
    part=a;
   }
   emit(patch.dst,part);
  }
  pending=remaining;
 }
 for(const poly of pending)emit(dst,poly);
}

export function lampGeometry(lamp,dir,length,height,sections,trim,light,tail,wrap=true){
 const patches=[],lens=dir<0||lamp.red?tail:light;
 function patch(dst,points){
  const corners=points.map(([d,z])=>[dir*(length/2-d),z]);
  if(dir>0)corners.reverse();
  const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
  patches.push({dst,corners,left:Math.min(...xs),right:Math.max(...xs),bottom:Math.min(...zs),top:Math.max(...zs)});
 }
 const lines=lamp.lines.map(([a,b,c])=>lamp.vertical?[a*height,b*length,c*length]:[a*length,b*height,c*height]);
 const at=dir>0?sections.at(-1):sections[0];
 const near=lamp.vertical?lines.reduce((a,b)=>a[1]<b[1]?a:b):lines[0];
 const center=lamp.vertical?near[0]:(near[1]+near[2])/2;
 const start=lamp.vertical?near[1]:near[0];
 const face=Math.min(center,at.z-5.5);
 // Ease a high lamp down onto the end face without a kink at the corner.
 if(!lamp.vertical){
  for(const line of lines){
   const t=Math.min(1,line[0]/30);
   const shift=(center-face)*(1-t*t*(3-2*t));
   line[1]-=shift;line[2]-=shift;
  }
 }
 const join=lamp.vertical?center:(near[1]+near[2])/2;
 const thickness=lamp.vertical?3.2:Math.max(1.7,near[2]-near[1]);
 // The front and rear elevations are inferred. Continue the line to the corner.
 for(const margin of [0,1.25]){
  const dst=margin?trim:lens;
  for(let i=1;i<lines.length;i++){
   const [a,b,c]=lines[i-1],[d,e,f]=lines[i];
   const u=a-(i===1?margin:0),v=d+(i===lines.length-1?margin:0);
   patch(dst,lamp.vertical?[[b-margin,u],[c+margin,u],[f+margin,v],[e-margin,v]]:
     [[u,b-margin],[v,e-margin],[v,f+margin],[u,c+margin]]);
  }
  if(wrap&&start>.05){
   const half=thickness/2+margin;
   patch(margin?trim:dir>0?light:lens,[[0,face-half],[start,join-half],[start,join+half],[0,face+half]]);
  }
 }
 return {patches,face,thickness};
}
