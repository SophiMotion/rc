import {cornerInk} from './sketch-body.mjs?v=70';
// Orthographic references are registered to the side sketch's bounding box.
// Keep a symmetric body by measuring the span, not the paper's center line.
const clamp=(x,a,b)=>Math.min(b,Math.max(x,a));
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
export function sampleAt(line,t){
 const u=clamp(t,0,1)*(line.length-1),i=Math.floor(u);
 return line[i]+((line[i+1]??line[i])-line[i])*(u-i);
}
function largestBand(counts){
 let best,run;
 counts.forEach((n,i)=>{
  if(n<2)return;
  if(!run||i-run.b>Math.max(5,counts.length*.025))run={a:i,score:0};
  run.b=i;run.score+=n;
  if(!best||run.score>best.score)best=run;
 });
 if(!best||best.b-best.a<counts.length*.15)throw Error('No outline');
 return [best.a,best.b];
}
export function traceView({data,width:w,height:h},kind){
 const gray=new Uint8Array(w*h),hist=new Uint32Array(256);
 for(let i=0;i<gray.length;i++){
  gray[i]=Math.round(.3*data[i*4]+.59*data[i*4+1]+.11*data[i*4+2]);hist[gray[i]]++;
 }
 function pct(p){let n=gray.length*p;for(let i=0;i<256;i++)if((n-=hist[i])<=0)return i;return 255}
 const paper=pct(.8),limit=paper-Math.max(28,(paper-pct(.005))*.38);
 const rows=new Uint32Array(h),cols=new Uint32Array(w);
 for(let i=0;i<gray.length;i++)if(gray[i]<limit)rows[Math.floor(i/w)]++;
 const [top,base]=largestBand(rows);
 for(let y=top;y<=base;y++)for(let x=0;x<w;x++)if(gray[y*w+x]<limit)cols[x]++;
 const [left,right]=largestBand(cols);
 const across=right-left,down=base-top,plan=kind==='top',portrait=plan&&down>across;
 if(Math.min(across,down)<30||(!plan&&down>across*1.18))throw Error('View proportions');
 // Plan starts at the nose (left or up). Elevations run from sill to roof.
 const along=plan&&!portrait?across:down,cross=plan&&!portrait?down:across;
 const widths=[];
 for(let i=0;i<=along;i++){
  let first=cross,last=0;
  for(let j=0;j<=cross;j++){
   const x=plan&&!portrait?left+i:left+j,y=plan?(portrait?top+i:top+j):base-i;
   if(gray[y*w+x]<limit){first=Math.min(first,j);last=j}
  }
  widths.push((last-first)/cross);
 }
 if(widths.filter(n=>n>.25).length<along*.55)throw Error('Incomplete outline');
 const raw=Array.from({length:101},(_,i)=>{
  const p=Math.round(i*along/100),r=Math.max(2,Math.round(along*.014));
  const near=widths.slice(Math.max(0,p-r),p+r+1).filter(n=>n>.2);
  return near.length?median(near):null;
 });
 const filled=raw.map((v,i)=>{
  if(v!==null)return v;
  let a=i,b=i;while(raw[a]===null)a--;while(raw[b]===null)b++;
  if(a<0||b>100)return raw[a]??raw[b];
  return raw[a]+(raw[b]-raw[a])*(i-a)/(b-a);
 });
 const smooth=filled.map((v,i)=>(2*v+(filled[i-1]??v)+(filled[i+1]??v))/4);
 const peak=Math.max(...smooth);
 const profile=smooth.map(n=>clamp(n/peak,plan?.61:.44,1));
 const lamps=plan?null:faceLights(data,w,left,right,top,base);
 return {profile,lamps,corner:plan?null:cornerInk(gray,w,left,right,top,base,limit,'face')};
}

// Fold the markings from both halves onto a single lamp outline.
function faceLights(data,w,left,right,top,base){
 const h=base-top,half=(right-left)/2,mid=left+half,bins=Array.from({length:81},()=>[]);
 for(let x=left;x<=right;x++)for(let y=Math.round(top+.21*h);y<base-.14*h;y++){
  const k=4*(y*w+x),r=data[k],g=data[k+1],b=data[k+2];
  if(r-Math.max(g,b)>25||Math.min(r,g)-b>50)bins[Math.round(Math.abs(x-mid)*80/half)].push((base-y)/h);
 }
 let best,run;
 bins.forEach((points,i)=>{
  if(!points.length)return;
  const lo=Math.min(...points),hi=Math.max(...points);
  if(hi-lo>.24)return;
  if(!run||i-80*run.at(-1)[0]>3.01)run=[];
  run.push([i/80,lo,hi]);
  if(!best||run.length>best.length)best=run;
 });
 if(!best||best.length<6||best.at(-1)[0]<.43)return null;
 return best.map(([u,lo,hi],i)=>{
  const near=best.slice(Math.max(0,i-1),i+2);
  return [u,(lo+median(near.map(p=>p[1])))/2,(hi+median(near.map(p=>p[2])))/2];
 });
}
export function applyViews(sections,views,length,width,height){
 if(!views||!Object.keys(views).length)return;
 const {top,front,rear}=views;
 if(top){
  const spans=sections.map(s=>{
   const t=.5-s.x/length;
   const v=sampleAt(top.profile,top.flip?1-t:t);
   // Avoid pinching the fenders and keep the deck wide enough for post holes.
   const axle=Math.abs(s.x-(s.x>0?103:-106.4));
   const f=clamp((61-axle)/35,0,1);
   return Math.max(v,.66+.31*f*f*(3-2*f));
  });
  const peak=Math.max(...spans);
  sections.forEach((s,i)=>{
   const y=width*.5*spans[i]/peak;
   s.roof+=y-s.y;s.y=y;
  });
 }
 for(const s of sections){
  const t=clamp(.5+s.x/length*1.55,0,1);
  const mix=z=>{
   const ratio=view=>view?sampleAt(view.profile,z/height):1;
   return (1-t)*ratio(rear)+t*ratio(front);
  };
  const influence=(front?t:0)+(rear?1-t:0);
  if(influence){
   const ratio=mix(Math.min(s.z,height*.965));
   const taper=clamp((s.z-50)/30,0,1);
   const estimate=(width*.5)*(ratio-1)+(width*.5-6-s.roof)*influence;
   s.roof+=estimate*taper;
   const base=mix(.15*height);
   s.skirt=clamp((1-base)*s.y,0,12);
   s.shoulder=clamp((1-mix(s.belt))*s.y,0,9);
   // End sections also determine the front and rear corner width.
   const tip=clamp((Math.abs(s.x)-length*.37)/(length*.13),0,1);
   if(!top)s.y-=tip*clamp((1-mix(s.z*.6))*s.y,0,11);
  }
  s.roof=clamp(s.roof,40,s.y-13);
 }
 // Smooth the roof in millimetres so the denser wheel and post samples
 // do not bias the result. Leave the actual mounting deck and axle data fixed.
 const roof=sections.map(s=>s.roof);
 for(let i=1;i<sections.length-1;i++){
  const s=sections[i];
  let sum=0,total=0;
  for(let k=1;k<sections.length-1;k++){
   const a=sections[k],q=Math.max(0,1-Math.abs(a.x-s.x)/18);
   const weight=q*q*(sections[k+1].x-sections[k-1].x);
   sum+=weight*roof[k];total+=weight;
  }
  s.roof=clamp(sum/total,40,s.y-13);
 }
}
export function drawFace(lines,row,sign,front,height,lens,trim,quad){
 const x=row[0][0],maxZ=row[0][2]-2,minZ=row.at(-1)[2]+4;
 const upper=Math.max(...lines.map(l=>l[2]))*height;
 const shift=Math.min(0,maxZ-upper-1);
 const strip=lines.map(([u,b,t])=>{
  const z=clamp((b+t)*height/2+shift,minZ+1.5,maxZ-1.5);
  const r=clamp((t-b)*height/2,1,Math.min(z-minZ,maxZ-z)-.25);
  return [u,z,r];
 });
 const point=([u,z,r],side,pad)=>{
  const level=z+side*(r+pad);
  const k=Math.max(4,row.findIndex(q=>q[2]<=level));
  const a=row[k-1],b=row[k],edge=a[1]+(b[1]-a[1])*(a[2]-level)/(a[2]-b[2]||1);
  return [x+Math.sign(x)*.25,u*edge,level];
 };
 for(let i=1;i<strip.length;i++){
  const a=strip[i-1],b=strip[i];
  const corners=[point(a,-1,0),point(b,-1,0),point(b,1,0),point(a,1,0)];
  quad(lens,...(sign===(front?1:-1)?corners:corners.reverse()));
  for(const side of [-1,1])quad(trim,point(a,side,0),point(b,side,0),point(b,side,.85),point(a,side,.85));
 }
 return Math.min(...strip.map(([,z,r])=>z-r))-2;
}
