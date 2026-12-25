// Map measured bands into printable zones. Keep the fitted outline and
// derive both mating pieces from it. Coordinates are millimetres.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function resample(lines,n=9){
 const sorted=lines.slice().sort((a,b)=>a[0]-b[0]);
 const first=sorted[0][0],span=sorted.at(-1)[0]-first;
 return Array.from({length:n},(_,i)=>{
  const x=first+i*span/(n-1);
  let k=1;while(k<sorted.length-1&&sorted[k][0]<x)k++;
  const a=sorted[k-1],b=sorted[k],t=(x-a[0])/(b[0]-a[0]||1);
  return [x,a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
 });
}
function loop(rows){
 return [...rows.map(([x,y])=>[x,y]),...rows.slice().reverse().map(([x,,z])=>[x,z])];
}
function fit(lines,left,right,bottom,top,minW,minH){
 if(!lines||lines.length<3)return;
 const rows=resample(lines),x0=rows[0][0],x1=rows.at(-1)[0];
 const lo=Math.min(...rows.map(r=>r[1])),hi=Math.max(...rows.map(r=>r[2]));
 if(x1-x0<3||hi-lo<1)return;
 const w=clamp(x1-x0,minW,right-left),h=clamp(hi-lo,minH,top-bottom);
 const x=clamp((x1+x0-w)/2,left,right-w),z=clamp((lo+hi-h)/2,bottom,top-h);
 return loop(rows.map(([u,a,b])=>{
  const center=clamp((a+b-2*lo)/(2*(hi-lo)),.32,.68);
  const half=clamp((b-a)/(2*(hi-lo)),.27,.5);
  return [x+w*(u-x0)/(x1-x0),z+h*Math.max(0,center-half),z+h*Math.min(1,center+half)];
 }));
}
export function traceParts(ref,L,W,H,crown){
 const result={};
 if(!ref)return result;
 const {front,rear,top,glass,lamps}=ref;
 const mm=lines=>lines.map(([u,a,b])=>[u*W/2,a*H,b*H]);
 for(const [name,view,index] of [['head',front,1],['tail',rear,0]]){
  const lines=view?.faces?.filter(Boolean).sort((a,b)=>(b.at(-1)[0]-b[0][0])-(a.at(-1)[0]-a[0][0]))[0];
  const bounds=index?[36,76,31,48]:[30,75,32,50];
  if(lines)result[name]=fit(mm(lines),...bounds,23,12);
  else if(lamps?.[index]){
   const side=lamps[index];
   const rows=side.vertical?side.lines.map(([z,a,b])=>[z*H,a*L,b*L]):side.lines.map(([u,a,b])=>[u*L,a*H,b*H]);
   if(side.vertical){
    const path=fit(rows,bounds[2],bounds[3],bounds[0],bounds[1],12,24);
    result[name]=path?.map(([z,y])=>[y,z]);
   }else result[name]=fit(rows.map(([u,a,b])=>[76-u,a,b]),...bounds,24,12);
  }
  const screens=top?.screens?.map(lines=>lines.map(([u,a,b])=>[(.5-u)*L*(top.flip?-1:1),a,b]))
   .filter(rows=>rows[Math.floor(rows.length/2)][0]*(index?1:-1)>0);
  const face=view?.screens?.[0];
  if(screens?.length||face?.length){
   const [start,end]=index?[12,62]:[-108,-64];
   const rows=screens?.[0]||face.map(([t,a,b])=>[index?start+t*H:end-t*H,a,b]);
   if(rows.length<3)continue;
   const stations=resample(rows,7),a=stations[0][0],b=stations.at(-1)[0];
   const width=clamp(b-a,25,end-start),base=clamp((a+b-width)/2,start,end-width);
   result[index?'windshield':'back']=loop(stations.map(([u,l,r],i)=>{
    const half=clamp((r-l)*W/2,33,53);
    return [base+i*width/6,-half,half];
   }));
  }
 }
 for(const {lines} of front?.vents||[]){
  let rows=mm(lines);
  const left=rows[0][0],right=rows.at(-1)[0];
  const z=rows.reduce((s,r)=>s+r[1]+r[2],0)/(2*rows.length);
  if(z<26&&left<0&&right>0)result.lower??=fit(rows,-47,47,6,22,38,12);
  else if(z>=26&&z<.68*H&&Math.max(Math.abs(left),Math.abs(right))<W*.36){
   if(left<0&&right>0)result.upper??=fit(rows,-29,29,29,47,29,12);
   else if(!result.upper)result.split??=fit(rows.map(([x,a,b])=>[Math.abs(x),a,b]),3.3,29,29,47,17,12);
  }
 }
 const groups=new Map();
 for(const [u,a,b,id] of glass||[]){
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push([(u-.5)*L,b*H,a*H]);
 }
 const panes=[...groups.values()].filter(p=>p.length>=3&&p.at(-1)[0]-p[0][0]>12)
  .sort((a,b)=>b.at(-1)[0]-b[0][0]-a.at(-1)[0]+a[0][0]).slice(0,2).sort((a,b)=>a[0][0]-b[0][0]);
 if(panes.length){
  const divider=panes.length===2?clamp((panes[0].at(-1)[0]+panes[1][0][0])/2,-42,-6):-25;
  const windows=panes.map((p,i)=>{
   const left=panes.length===2&&i?divider+3.5:-96,right=panes.length===2&&!i?divider-3.5:49;
   const x0=panes.length===2&&i?left:clamp(p[0][0],left,right-22);
   const x1=panes.length===2&&!i?right:clamp(p.at(-1)[0],x0+22,right);
   const rows=resample(p,8).map(([,a,b],j,samples)=>{
    const x=x0+j*(x1-x0)/(samples.length-1),roof=crown(x)-6;
    const sill=clamp(a,64,Math.min(73,roof-7));
    return [x,sill,clamp(b,sill+6,roof)];
   });
   return loop(rows.map(r=>r.map(v=>Math.round(v*10)/10)));
  });
  result.windows=windows;
 }
 return result;
}
