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
