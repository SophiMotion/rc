import {previewDocument} from './design-lab-model.mjs?v=dimensions-1';
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function lockedRegion([x,y,z],anchors){
 const hole=Math.max(...anchors.posts.map(([px,py])=>1-smooth(8,28,Math.hypot(x-px,y-py))));
 const arch=Math.max(...anchors.axles.map(ax=> (1-smooth(46,64,Math.abs(x-ax)))*(1-smooth(66,88,z))));
 return Math.max(hole,arch);
}
// Fade from a rigid wheel opening into the shoulders and the central side panel.
function spread(x,y,z,anchors){
 const dx=Math.abs(x-(x>0?103:-106.4));
 const free=anchors.axles
  ? Math.max(smooth(48,74,dx),smooth(66,88,z))
  : smooth(46,69,Math.hypot(dx,Math.max(0,z-19)));
 const lateral=anchors.axles?Math.max(1-smooth(110,145,Math.abs(x)),smooth(44,78,Math.abs(y))):smooth(45,80,Math.abs(y));
 return y*free*lateral;
}
export function deformPoint(p,measure,values,anchors){
 let [x,y,z]=p;
 const width=anchors.spreadScale??(values[1]-measure.base[1])/measure.base[1];
 if(anchors.model==='rally'||anchors.model==='track'){
  // Both axles, arch lips and post bores lie inside the fixed 332 mm span.
  const end=x<0?-measure.low[0]:measure.high[0];
  return [
   x+Math.sign(x)*(values[0]-measure.base[0])*.5*smooth(166,end,Math.abs(x)),
   y+width*spread(x,y,z,anchors),
   z+(values[2]-measure.base[2])*Math.max(0,(z-88)/(measure.high[2]-88))
  ];
 }
 if(anchors.model==='formula'){
  // Keep the central seam, post seats and electronics bay rigid. Move the
  // endplates as units and vary the wing spans and rear stay lengths.
  return [
   x+(values[0]-measure.base[0])*smooth(169,188,x),
   y+Math.sign(y)*(values[1]-measure.base[1])*.5*smooth(70,94,Math.abs(y)),
   z+(values[2]-measure.base[2])*smooth(95,140,-x)*smooth(66,85,z)
  ];
 }
 const free=1-lockedRegion(p,anchors),delta=values.map((v,i)=>v-measure.base[i]);
 // Length changes outside the post/arch zone. Height changes above the bonnet.
 const end=x<0?Math.abs(measure.low[0]):measure.high[0];
 const longitudinal=Math.sign(x)*delta[0]/2*smooth(172,end,Math.abs(x));
 return [x+longitudinal*free,y+width*spread(x,y,z,anchors),z+delta[2]*Math.max(0,(z-95)/(measure.high[2]-95))*free];
}
export function anchoredPreview(source,binary,measure,values,mode,anchors){
 if(anchors.model==='formula'){
  if(values.some((v,i)=>v!==measure.base[i]&&(!Number.isInteger(v)||v<anchors.limits[i][0]||v>anchors.limits[i][1])))throw Error('Dimensions outside Formula preview range');
 }else if(values[0]<measure.base[0]-10-1e-5||values[1]<measure.base[1]-1e-5)throw Error('These dimensions would shrink into the fixed chassis features');
 const d=previewDocument(source,measure,measure.base,mode);
 if(values.every((v,i)=>v===measure.base[i]))return {document:d,binary};
 const bytes=binary.slice(),original=new DataView(binary.buffer,binary.byteOffset,binary.byteLength),out=new DataView(bytes.buffer);
 const done=new Set(),normalDone=new Set();
 function accessor(id){const a=d.accessors[id],v=d.bufferViews[a.bufferView];if(a.componentType!==5126||a.type!=='VEC3')throw Error('Unsupported mesh format');return {a,offset:(v.byteOffset||0)+(a.byteOffset||0),stride:v.byteStride||12};}
 function read(v,i){return [0,1,2].map(k=>original.getFloat32(v.offset+i*v.stride+k*4,true));}
 function write(v,i,p){for(let k=0;k<3;k++)out.setFloat32(v.offset+i*v.stride+k*4,p[k],true);}
 // The widest vertex can itself be on the fixed rim. Find the first
 // movable vertex to reach the requested half-width on each side.
 if(anchors.model!=='formula'&&values[1]>measure.base[1]){
  let scale=Infinity;
  for(const ni of measure.indices)for(const primitive of d.meshes[d.nodes[ni].mesh].primitives){
   const pos=accessor(primitive.attributes.POSITION);
   for(let i=0;i<pos.a.count;i++){
    const [x,y,z]=read(pos,i),weight=Math.abs(spread(x,y,z,anchors));
    if(weight>0)scale=Math.min(scale,(values[1]/2-Math.abs(y))/weight);
   }
  }
  if(!Number.isFinite(scale))throw Error('No adjustable width region');
  anchors={...anchors,spreadScale:scale};
 }
 for(const ni of measure.indices)for(const primitive of d.meshes[d.nodes[ni].mesh].primitives){
  const pid=primitive.attributes.POSITION,pos=accessor(pid),nid=primitive.attributes.NORMAL;
  const normal=nid===undefined?null:accessor(nid);
  if(!done.has(pid)){
   const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<pos.a.count;i++){
    const p=read(pos,i),q=deformPoint(p,measure,values,anchors);write(pos,i,q);
    for(let k=0;k<3;k++){low[k]=Math.min(low[k],q[k]);high[k]=Math.max(high[k],q[k]);}
   }
   pos.a.min=low;pos.a.max=high;done.add(pid);
  }
  if(normal&&!normalDone.has(nid)){
   for(let i=0;i<pos.a.count;i++){
    const p=read(pos,i),n=read(normal,i),eps=.02;
    const columns=[0,1,2].map(k=>{const a=[...p],b=[...p];a[k]+=eps;b[k]-=eps;const fa=deformPoint(a,measure,values,anchors),fb=deformPoint(b,measure,values,anchors);return fa.map((v,j)=>(v-fb[j])/(2*eps));});
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const co=[cross(columns[1],columns[2]),cross(columns[2],columns[0]),cross(columns[0],columns[1])];
    const nn=[0,1,2].map(k=>co[0][k]*n[0]+co[1][k]*n[1]+co[2][k]*n[2]),length=Math.hypot(...nn);
    write(normal,i,length>1e-8?nn.map(v=>v/length):n);
   }
   normalDone.add(nid);
  }
 }
 return {document:d,binary:bytes};
}
