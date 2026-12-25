// Work on the tracing copy only. Suppress detached headers and dimension
// rails before measuring roof height, windows, wheelbase or plan widths.
export function cleanDrawing({data:p,width:w,height:h},kind){
 const gray=new Uint8Array(w*h),hist=new Uint32Array(256);
 for(let j=0;j<gray.length;j++){
  const k=4*j;
  gray[j]=(p[k]+p[k+1]*2+p[k+2])>>2;hist[gray[j]]++;
 }
 function pct(t){let a=w*h*t;for(let i=0;i<256;i++)if((a-=hist[i])<=0)return i;return 255}
 const paper=pct(.8),limit=paper-Math.max(20,(paper-pct(.006))*.29);
 if(kind==='side'&&elevation(p,gray,w,h,paper))return;
 const queue=new Int32Array(w*h),mask=gray.map(g=>Number(g<limit));
 const parts=[];
 for(let seed=0;seed<mask.length;seed++){
  if(!mask[seed])continue;
  let n=1,x0=w,x1=0,y0=h,y1=0;
  mask[seed]=0;queue[0]=seed;
  for(let i=0;i<n;i++){
   const j=queue[i],x=j%w,y=Math.floor(j/w);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const v=j+a*w+b;
    if(x+b>=0&&x+b<w&&mask[v]){mask[v]=0;queue[n++]=v}
   }
  }
  if(n>25)parts.push({x0,x1,y0,y1,n});
 }
 const main=parts.filter(a=>a.x1-a.x0>w*.46&&a.y1-a.y0>h*.28).sort((a,b)=>b.n-a.n)[0];
 if(!main)return;
 let {x0,x1,y0,y1}=main;
 for(const a of parts){
  if(a.n<main.n*.02||a.y1-a.y0<h*.11||a.x1-a.x0<w*.07)continue;
  if(a.y0<=main.y1+h*.035&&a.y1>=main.y0-h*.035){
   x0=Math.min(x0,a.x0);x1=Math.max(x1,a.x1);y0=Math.min(y0,a.y0);y1=Math.max(y1,a.y1);
  }
 }
 if(kind==='side'&&(x1-x0)/(y1-y0)>5.7)return;
 for(let j=0;j<gray.length;j++){
  const x=j%w,y=Math.floor(j/w),k=j*4;
  if(x<x0-2||x>x1+2||y<y0-2||y>y1+2)p[k]=p[k+1]=p[k+2]=255;
  else if(paper<249&&paper>165&&Math.max(p[k],p[k+1],p[k+2])-Math.min(p[k],p[k+1],p[k+2])<80){
   p[k]=p[k+1]=p[k+2]=255-(paper-gray[j])*1.45;
  }
 }
}
// Separate the sustained car drawing from short text bands and long
// dimension rails, even if ink is too broken to form one component.
function elevation(p,gray,w,h,paper){
 const rows=[];
 for(let y=0;y<h;y++){
  let count=0;
  for(let x=0;x<w;x++)if(gray[y*w+x]<paper-23)count++;
  rows.push(count/w);
 }
 let run;
 const bands=[];
 for(let y=0;y<h;y++){
  if(rows[y]<.037||rows[y]>.78)continue;
  if(!run||y-run.end>Math.max(2,h*.018)){
   run={start:y,end:y,score:0};bands.push(run);
  }
  run.end=y;run.score+=Math.min(.21,rows[y]);
 }
 const best=bands.sort((a,b)=>b.score-a.score)[0];
 if(!best||best.score<.039*h||best.end-best.start<w*.18||best.end-best.start>w*.52)return false;
 const pad=Math.round(h*.012);
 for(let j=0;j<gray.length;j++){
  const y=Math.floor(j/w),k=j*4;
  if(y<best.start-pad||y>best.end+pad)p[k]=p[k+1]=p[k+2]=255;
  else if(Math.max(p[k],p[k+1],p[k+2])-Math.min(p[k],p[k+1],p[k+2])<75)
   p[k]=p[k+1]=p[k+2]=255-Math.max(0,paper-gray[j])*2.8;
 }
 return true;
}
