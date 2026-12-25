// Fit decorative meshes in the same local coordinates as the traced panels.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const range=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
function ribbon(dst,pairs,quad){
 for(let i=1;i<pairs.length;i++)quad(dst,pairs[i-1][0],pairs[i][0],pairs[i][1],pairs[i-1][1]);
}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function sideDetails(rows,sections,sign,width,{quad,trim,accent,steel,body}){
 const panes=[];
 sections.forEach((s,i)=>{
  if(!s.edge||rows[i][5][2]-rows[i][6][2]<.4)return;
  if(!panes.length||panes.at(-1).id!==s.edge[2])panes.push({id:s.edge[2],list:[]});
  panes.at(-1).list.push(i);
 });
 const usable=panes.map(p=>p.list).filter(p=>sections[p.at(-1)].x-sections[p[0]].x>12);
 if(!usable.length)return;
 const shift=(p,d)=>[p[0],p[1]+sign*d,p[2]];
 for(const ids of usable){
  for(const k of [5,6])ribbon(trim,ids.map(i=>{
   const a=rows[i][k],b=rows[i][11-k];
   return [shift(a,.26),shift(mix(a,b,Math.min(.28,1.1/(a[2]-b[2]||1))),.26)];
  }),quad);
 }
 // Interpolate the actual panel edges to keep seams attached after resizing.
 function at(x,t,d=.38){
  const i=Math.max(1,sections.findIndex(s=>s.x>=x)),a=rows[i-1],b=rows[i];
  const edge=k=>mix(a[k],b[k],clamp((x-a[0][0])/(b[0][0]-a[0][0]||1),0,1));
  const p=edge(9),q=edge(10);
  return shift(mix(p,q,t),d);
 }
 const front=usable.at(-1),end=front.at(-1);
 const right=clamp(sections[end].x,12,59),left=clamp(sections[front[0]].x,-62,right-26);
 const boundaries=[left,right];
 if(usable.length>1&&left> -29&&sections[usable[0][0]].x<left-26)boundaries.unshift(Math.max(-62,sections[usable[0][0]].x));
 for(const x of boundaries)ribbon(accent,range(16,t=>[at(x-2*t,t*.9),at(x-2*t+.62,t*.9)]),quad);
 ribbon(accent,range(60,t=>{
  const x=boundaries[0]-1.8+(right-boundaries[0])*t;
  return [at(x,.89),at(x,.90)];
 }),quad);
 for(const x of boundaries.slice(0,-1))ribbon(steel,range(16,t=>{
  const r=Math.sqrt(Math.max(0,4*t*(1-t)))*.024;
  return [at(x+4+12*t,.15-r,.8),at(x+4+12*t,.15+r,.8)];
 }),quad);
 ribbon(trim,range(60,t=>[at(120*t-62,.95),at(120*t-62,.995)]),quad);
 const i=front[Math.floor((front.length-1)*.88)],anchor=rows[i][6];
 const [x,y,z]=[anchor[0],Math.abs(anchor[1]),anchor[2]+1.6];
 const mid=Math.min(width/2-5,y+9);
 function ellipsoid(dst,X,Y,Z,rx,ry,rz){
  const rings=range(10,t=>range(20,u=>{
   const a=Math.PI*(t-.5),b=2*Math.PI*u;
   return [X+rx*Math.cos(a)*Math.cos(b),sign*(Y+ry*Math.cos(a)*Math.sin(b)),Z+rz*Math.sin(a)];
  }));
  for(let j=1;j<rings.length;j++)ribbon(dst,rings[j].map((p,k)=>[p,rings[j-1][k]]),quad);
 }
 ellipsoid(trim,x,(y+mid)/2,z,2.1,Math.abs(mid-y)/2+2,1.6);
 ellipsoid(body,x,mid,z+1.5,3.8,5,3);
 ellipsoid(steel,x-3,mid,z+1.5,1,4.4,2.3);
}

export function endDetails(row,sign,front,height,face,view,{quad,trim,light,tail,accent,steel}){
 const dir=front?1:-1,x=row[0][0],lo=row.at(-1)[2]+1,hi=row[0][2]-1;
 const point=(u,z,d)=>{
  const k=Math.max(4,row.findIndex(p=>p[2]<=z)),a=row[k-1],b=row[k];
  const y=a[1]+(b[1]-a[1])*(a[2]-z)/(a[2]-b[2]||1);
  return [x+dir*d,u*y,z];
 };
 // Preserve the traced outlines and inset successive bands within them.
 function fit(lines){
  const top=Math.max(...lines.map(p=>p[2]))*height;
  const shift=Math.min(0,hi-top);
  return lines.map(([u,b,t])=>[u,clamp(b*height+shift,lo,hi),clamp(t*height+shift,lo,hi)]);
 }
 function band(dst,path,a,b,d){
  ribbon(dst,path.map(([u,l,h])=>[point(u,l+a*(h-l),d),point(u,l+b*(h-l),d)]),quad);
 }
 for(const vent of view.vents||[]){
  const s=sign*dir;
  const lines=vent.lines.filter(([u])=>s*u>=0).map(([u,b,t])=>[Math.abs(u),b,t]);
  if(lines.length<2)continue;
  if(s<0)lines.reverse();
  if(vent.lines[0][0]<0&&vent.lines.at(-1)[0]>0)lines[0][0]=0;
  const path=fit(lines);
  if(face&&path.some(([u,l,h])=>face.some(([v,b,t])=>Math.abs(u-v)<.02&&h>b*height&&l<t*height)))continue;
  band(steel,path,0,1,.05);band(trim,path,.07,.93,.09);
  if(front){
   const n=clamp(Math.round(Math.max(...path.map(p=>p[2]-p[1]))/4),1,6);
   for(let i=1;i<=n;i++)band(accent,path,i/(n+1)-.031,i/(n+1)+.031,.12);
  }else band(accent,path,.16,.84,.12);
 }
 if(!face||face.length<2)return;
 const path=fit(face);
 band(trim,path,0,1,.14);
 band(accent,path,.1,.9,.17);
 if(!front){
  for(const t of [.31,.61])band(tail,path,t,t+.12,.22);
  return;
 }
 band(light,path,.14,.26,.2);
 const width=(path.at(-1)[0]-path[0][0])*Math.abs(row[8][1]);
 const count=width>26?2:1;
 for(let j=0;j<count;j++){
  const [u,b,t]=path[Math.round((path.length-1)*(j+1)/(count+1))];
  const r=Math.min((t-b)*.29,width/(count*3.3),5.4);
  if(r<1.2)continue;
  const center=point(u,b+.56*(t-b),0);
  for(const [dst,f,d] of [[steel,1,.21],[light,.84,.225],[trim,.61,.24],[accent,.36,.25]]){
   ribbon(dst,range(28,v=>[[x+dir*d,center[1],center[2]],[x+dir*d,center[1]+r*f*Math.cos(v*2*Math.PI),center[2]+r*f*Math.sin(v*2*Math.PI)]]),quad);
  }
 }
}
