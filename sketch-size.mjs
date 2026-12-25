// Look for matching wheel outlines in the lower half of the side drawing.
// Score angular coverage rather than counting spokes or dark pixels.
export function wheelFraction(gray,w,left,right,top,base,limit){
 const W=right-left,H=base-top;
 if(W<140||H<40)return null;
 const rays=Array.from({length:40},(_,i)=>[Math.cos(i*Math.PI/20),Math.sin(i*Math.PI/20)]);
 function find(dir){
  let best={score:0};
  const step=Math.max(1,Math.round(W/430));
  for(let r=Math.round(.063*W);r<=Math.min(.145*W,H*.4);r+=step){
   for(let y=base-r-Math.round(.04*H);y<=base-r+.018*H;y+=step){
    for(let u=Math.max(r,.12*W);u<.32*W;u+=step){
     const x=dir===1?left+u:right-u;
     let score=0;
     for(const [a,b] of rays){
      const hit=d=>gray[Math.round(y+b*d)*w+Math.round(x+a*d)]<limit;
      if(hit(r)||hit(r-step)||hit(r+step))score+=hit(r+step*3)?.45:1;
     }
     if(score>best.score)best={score,r,x,y};
    }
   }
  }
  return best;
 }
 const a=find(1),b=find(-1),ratio=(b.x-a.x)/W;
 return Math.min(a.score,b.score)>=24&&Math.abs(a.r-b.r)<.18*a.r&&Math.abs(a.y-b.y)<.05*H&&ratio>.46&&ratio<.73?ratio:null;
}
export function drawingSize(side,views,measurements=[]){
 const [L,W,H,B]=measurements;
 const scale=B?209.4/B:1;
 const bounded=(n,min,max)=>Math.min(max,Math.max(min,Math.round(n)));
 const ends=[views.front,views.rear].filter(Boolean);
 const aspect=ends.reduce((s,e)=>s+e.aspect,0)/ends.length;
 const length=bounded(L?L*scale:side?.axles?209.4/side.axles:side&&views.top&&views.top.aspect<.45&&!W?Math.round(209.4/.58):views.top?(W?W*scale:200)/views.top.aspect:side?.length||352,342,430);
 const width=bounded(W?W*scale:views.top?length*views.top.aspect:side&&ends.length?length*side.aspect/aspect:200,194,222);
 const height=bounded(H?H*scale:side?length*side.aspect-(side.repaired?4:10):ends.length?width*aspect-10:88,88,148);
 return [length,width,height];
}
