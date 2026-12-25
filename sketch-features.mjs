// Measure enclosed ink and paper regions in drawing coordinates.
// A feature needs visible evidence; a body silhouette alone is insufficient.
export function features(data,gray,w,left,right,top,base,limit,kind){
 const W=right-left+1,H=base-top+1,size=W*H;
 const vents=[],panes=[],lamps=[[],[]],screens=[];
 const plan=kind==='top',side=kind==='side';
 const mask=new Uint8Array(size),queue=new Int32Array(size);
 for(let j=0;j<size;j++){
  const i=(top+Math.floor(j/W))*w+left+j%W,k=4*i;
  const r=data[k],g=data[k+1],b=data[k+2];
  mask[j]=r-Math.max(g,b)>25||Math.min(r,g)-b>50?3:gray[i]<limit?2:1;
 }
 // Seal fine breaks in the window outline before looking for enclosed paper.
 if(side&&W>=300){
  const ink=mask.slice();
  for(let j=W+1;j<size-W-1;j++){
   if(j%W&&j%W!==W-1&&ink[j]===1&&[j-1,j+1,j-W,j+W].some(k=>ink[k]===2))mask[j]=2;
  }
 }
 for(let seed=0;seed<size;seed++){
  const type=mask[seed];if(!type)continue;
  let n=1,x0=W,x1=0,y0=H,y1=0;
  queue[0]=seed;mask[seed]=0;
  function visit(j){if(mask[j]===type){queue[n++]=j;mask[j]=0}}
  for(let k=0;k<n;k++){
   const j=queue[k],x=j%W,y=Math.floor(j/W);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   if(x)visit(j-1);if(x<W-1)visit(j+1);
   if(y)visit(j-W);if(y<H-1)visit(j+W);
  }
  if(type===1&&(!x0||!y0||x1===W-1||y1===H-1))continue;
  const dx=x1-x0+1,dy=y1-y0+1,X=dx/W,Y=dy/H;
  if(dx<3||dy<2||n<Math.max(10,size*.00018)||n/(dx*dy)<.21)continue;
  const cx=(x0+x1)/(2*W),cy=(y0+y1)/(2*H);
  // Measure upper/lower edges for the side and lamps, and lateral extents
  // for the windscreens. Keep the pillars between disconnected panes.
  function bounds(vertical=false){
   const lo=vertical?y0:x0,hi=vertical?y1:x1;
   const min=new Int32Array(hi-lo+1).fill(size),max=new Int32Array(hi-lo+1);
   for(let k=0;k<n;k++){
    const x=queue[k]%W,y=Math.floor(queue[k]/W);
    const i=(vertical?y:x)-lo,v=vertical?x:y;
    min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v);
   }
   const count=Math.min(64,hi-lo);
   return Array.from({length:count+1},(_,j)=>{
    const i=Math.round(j*(hi-lo)/count);
    const avg=a=>(a[Math.max(0,i-1)]+2*a[i]+a[Math.min(hi-lo,i+1)])/4;
    return [(lo+i)/(vertical?H-1:W-1),avg(min)/(vertical?W-1:H-1),avg(max)/(vertical?W-1:H-1)];
   });
  }
  if(plan){
   const portrait=H>W,along=portrait?Y:X,across=portrait?X:Y;
   const center=portrait?cy:cx;
   if(type!==3&&along>.045&&along<.235&&across>.36&&across<.95&&Math.abs((portrait?cx:cy)-.5)<.09&&Math.abs(center-.5)>.07)
    screens.push(bounds(portrait));
   continue;
  }
  if(type!==3&&y1/H<.41&&cy<.255&&Y>.055&&X>.047&&x0/W>.105&&x1/W<.92){
   if(side&&X<.62&&dx>dy*.38&&x0/W>.14)
    panes.push(bounds().map(([x,a,b])=>[x,1-a,1-b,seed]));
   if(!side&&X>.32&&Math.abs(cx-.5)<.13)screens.push(bounds(true));
   continue;
  }
  // Central closed apertures and lower bumper slots are not headlamps.
  if(!side&&type!==3&&cy>.36&&cy<.89&&X>.057&&X<.85&&Y>.025&&Y<.23&&dx>dy*.72&&x0/W>.045&&x1/W<.955&&
    (Math.abs(cx-.5)+X/2<.235||cy>.73||Math.abs(cx-.5)<.06)){
   vents.push({lines:bounds().map(([u,a,b])=>[2*u-1,1-b,1-a]),area:n});
   continue;
  }
  if(side||cy<.22||cy>.73||Y>.23||Y<.009||X<.035||X>.97)continue;
  if(type!==3&&(dx<dy*.85||X>.44||Math.abs(cx-.5)<.15||Y<.023))continue;
  for(let i=0;i<2;i++){
   const lines=bounds().filter(([u])=>i?u>=.5:u<=.5).map(([u,a,b])=>[Math.abs(2*u-1),1-b,1-a]);
   if(!i)lines.reverse();
   if(lines.length>=3&&lines.at(-1)[0]>.42)lamps[i].push({lines,score:n*(type===3?50:1)});
  }
 }
 const glass=[];
 for(const pane of panes.sort((a,b)=>a[0][0]-b[0][0])){
  if(!glass.length||pane[0][0]>glass.at(-1)[0])glass.push(...pane);
 }
 return {vents:vents.sort((a,b)=>b.area-a.area).slice(0,10),glass:glass.length?glass:null,screens,faces:lamps.map(group=>group.sort((a,b)=>b.score-a.score)[0]?.lines??null)};
}

function extent(lines,u){
 if(u<lines[0][0]||u>lines.at(-1)[0])return null;
 const j=Math.max(1,lines.findIndex(p=>p[0]>=u));
 const a=lines[j-1],b=lines[j],t=(u-a[0])/(b[0]-a[0]);
 return [1,2].map(k=>a[k]+t*(b[k]-a[k]));
}
export function screenSpan(s,views,length,height,width){
 if(Math.abs(s.x)>150)return null;
 const plan=views?.top;
 const u=.5-s.x/length;
 for(const lines of plan?.screens||[]){
  const span=extent(lines,plan.flip?1-u:u);
  if(span)return span.map(v=>(v-.5)*width);
 }
 const front=s.x>0;
 const view=views?.[front?'front':'rear'];
 for(const lines of view?.screens||[]){
  const span=extent(lines,1-s.z/height);
  if(span)return span.map(v=>(v-.5)*width*(front?1:-1)).sort((a,b)=>a-b);
 }
 return null;
}

// A plan view and an elevation can both trace the same pane. Keep one
// continuous run per end, favouring the largest drop from roof to deck.
export function fitScreens(sections,views,length,height,width){
 for(const s of sections)s.screen=null;
 for(const dir of [-1,1]){
  const rows=sections.filter(s=>s.x*dir>0).sort((a,b)=>dir*(a.x-b.x));
  let best=[],score=0,run=[];
  for(let i=0;i<rows.length;i++){
   const s=rows[i];
   let a=i,b=i;
   while(a>0&&Math.abs(rows[a].x-s.x)<5)a--;
   while(b+1<rows.length&&Math.abs(rows[b].x-s.x)<5)b++;
   const slope=(rows[a].z-rows[b].z)/Math.max(.01,Math.abs(rows[b].x-rows[a].x));
   const span=slope>.16&&s.z>height*.5&&screenSpan(s,views,length,height,width);
   if(!span){run=[];continue}
   run.push([s,span]);
   const drop=run[0][0].z-s.z;
   if(drop>score){best=run;score=drop}
  }
  if(score>2)for(const [s,span] of best)s.screen=span;
 }
}
