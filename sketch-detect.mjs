// Find disconnected drawings before assigning views. All coordinates refer
// to the preview bitmap, with the original image reserved for final tracing.
export function detectSheet({width:w,height:h,data}){
 const gray=new Uint8Array(w*h),hist=new Uint32Array(256);
 for(let i=0;i<gray.length;i++){
  const j=i*4;
  gray[i]=Math.round(.3*data[j]+.59*data[j+1]+.11*data[j+2]);
  hist[gray[i]]++;
 }
 function percentile(q){
  let n=w*h*q;
  for(let i=0;i<256;i++)if((n-=hist[i])<=0)return i;
  return 255;
 }
 const dark=percentile(.5)<120;
 const paper=percentile(dark ? .18 : .82),ink=percentile(dark ? .995 : .005);
 const contrast=Math.max(26,.34*Math.abs(paper-ink));
 const block=Math.max(2,Math.round(Math.max(w,h)/600));
 const cols=Math.ceil(w/block),rows=Math.ceil(h/block);
 const occupied=new Uint8Array(cols*rows);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;
  gray[i]=Number((dark?gray[i]-paper:paper-gray[i])>contrast);
  if(gray[i])occupied[Math.floor(y/block)*cols+Math.floor(x/block)]=1;
 }
 // Close small breaks in hand-drawn contours without assuming rows or columns.
 function components(radius){
  const grid=occupied.slice();
  const regions=[],stack=[];
  for(let k=0;k<grid.length;k++){
   if(!grid[k])continue;
   let left=cols,right=0,top=rows,bottom=0,count=0;
   grid[k]=0;stack.push(k);
   while(stack.length){
    const i=stack.pop(),x=i%cols,y=Math.floor(i/cols);
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);count++;
    for(let v=Math.max(0,y-radius);v<=Math.min(rows-1,y+radius);v++)
     for(let u=Math.max(0,x-radius);u<=Math.min(cols-1,x+radius);u++){
      const j=v*cols+u;
      if(grid[j]){grid[j]=0;stack.push(j)}
     }
   }
   const x=left*block,y=top*block,W=Math.min(w,(right+1)*block)-x,H=Math.min(h,(bottom+1)*block)-y;
   if(count<30||Math.min(W,H)<Math.max(12,Math.min(w,h)*.045)||W*H<w*h*.006||W*H>w*h*.78||Math.max(W/H,H/W)>5.8)continue;
   regions.push({x,y,W,H,area:W*H});
  }
  const found=[];
  for(const r of regions.sort((a,b)=>b.area-a.area)){
   if(found.some(b=>Math.max(0,Math.min(r.x+r.W,b.x+b.W)-Math.max(r.x,b.x))*Math.max(0,Math.min(r.y+r.H,b.y+b.H)-Math.max(r.y,b.y))>.32*r.area))continue;
   found.push(r);
   if(found.length===4)break;
  }
  return found;
 }
 // Retry separated pen strokes with progressively larger gap tolerances.
 let found;
 for(const radius of [2,4,7]){
  const candidate=components(radius);
  if(candidate.length===4&&candidate[3].area>=.075*candidate[0].area&&candidate.filter(r=>r.H<=r.W*1.17).length>=3){
   found=candidate;
   break;
  }
 }
 if(!found)return {dark};
 for(const r of found){
  const {x,y,W,H}=r;
  let red=0,marks=0,asymmetry=0,spans=0;
  for(let u=x;u<x+W;u++){
   let a=H,b=-1;
   for(let v=0;v<H;v++){
    const i=(y+v)*w+u,j=i*4;
    if(data[j]>110&&data[j]>data[j+1]*1.55&&data[j]>data[j+2]*1.4)red++;
    if(!gray[i])continue;
    marks++;a=Math.min(a,v);b=v;
   }
   if(b-a>H*.2){asymmetry+=Math.abs(a+b-H+1)/H;spans++}
  }
  r.asym=asymmetry/Math.max(1,spans);
  r.red=red/Math.max(1,marks);
 }
 // Fit the long side silhouette and symmetric plan first. Use red lamps
 // and conventional reading order to distinguish similar end elevations.
 const cost=(r,ratio)=>Math.abs(Math.log(r.W/r.H/ratio));
 let best=Infinity,ordered;
 for(const side of found)for(const top of found){
  if(side===top||side.W<side.H*1.2)continue;
  let [front,rear]=found.filter(r=>r!==side&&r!==top);
  if([front,rear].some(r=>r.H>r.W*1.17))continue;
  const score=cost(side,2.95)+Math.min(cost(top,2.25),cost(top,1/2.25))
   +cost(front,1.35)+cost(rear,1.35)+Math.abs(Math.log(front.W/rear.W))*.55
   +(top.W>top.H?top.asym*2:0)-side.asym*2;
  if(score>=best)continue;
  const reverse=Math.abs(front.red-rear.red)>.012?front.red>rear.red:
   Math.abs(front.y-rear.y)<Math.min(front.H,rear.H)*.45?front.x>rear.x:front.y>rear.y;
  if(reverse)[front,rear]=[rear,front];
  ordered=[side,top,front,rear];best=score;
 }
 if(!ordered)return {dark};
 const boxes=ordered.map(r=>{
  let pad=Math.max(3,Math.round(.045*Math.min(r.W,r.H)));
  for(const b of found)if(b!==r){
   const gap=Math.max(r.x-b.x-b.W,b.x-r.x-r.W,r.y-b.y-b.H,b.y-r.y-r.H);
   if(gap>=0)pad=Math.min(pad,Math.floor(gap/2));
  }
  const x=Math.max(0,r.x-pad),y=Math.max(0,r.y-pad);
  return [x,y,Math.min(w,r.x+r.W+pad)-x,Math.min(h,r.y+r.H+pad)-y];
 });
 return {boxes,dark};
}
