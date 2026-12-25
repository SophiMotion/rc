import {traceParts} from './trace.mjs?v=79';
// SophiRC shell prototype. Coordinates in mm, positive X towards the nose.
// Build in a dedicated worker so the WASM heap is released after each build.
import init from './manifold.js';
import {zipSync,strToU8} from './browser.js';
const clip=(v,l,h)=>Math.min(h,Math.max(l,v));
const ease=t=>{t=clip(t,0,1);return t*t*(3-2*t)};
function sample(keys,x){
 let i=1;
 while(i<keys.length-1&&keys[i][0]<x)i++;
 const [a,u]=keys[i-1],[b,v]=keys[i],p=keys[i-2]||keys[i-1],q=keys[i+1]||keys[i];
 const t=clip((x-a)/(b-a),0,1);
 return u+(v-u)*ease(t)+(b-a)*t*(1-t)*((1-t)*(v-p[1])/(b-p[0])-t*(q[1]-u)/(q[0]-a));
}
function stl(points){
 const data=new Uint8Array(84+points.length/9*50),view=new DataView(data.buffer);
 view.setUint32(80,points.length/9,true);
 for(let i=0,o=84;i<points.length;i+=9,o+=50){
  const [x,y,z,a,b,c,d,e,f]=points.subarray(i,i+9);
  const normal=[(b-y)*(f-z)-(c-z)*(e-y),(c-z)*(d-x)-(a-x)*(f-z),(a-x)*(e-y)-(b-y)*(d-x)];
  const size=Math.hypot(...normal);
  if(!size)throw Error('Collapsed STL triangle');
  for(let j=0;j<3;j++)view.setFloat32(o+4*j,normal[j]/size,true);
  for(let j=0;j<9;j++)view.setFloat32(o+12+4*j,points[i+j],true);
 }
 return data;
}
export async function build({values,profile,plan,flip,ref,sections,audit=true}){
 const m=await init();m.setup();
 const {Manifold:M,CrossSection:C,Mesh}=m;
 const [L,W,H]=values;
 if(![L,W,H].every(Number.isFinite)||L<354||L>430||W<194||W>222||H<88||H>148)throw Error('Outside shell envelope');
 const end=L/2-2;
 // Keep the construction sections and original sketch profiles for CAD.
 const cad={end,W,H,sketch:!!ref,skins:{},windows:[],inserts:[]};
 const outline=path=>path.toPolygons()[0];
 const offsets=(path,...ds)=>ds.map(d=>outline(d?path.offset(d):path));
 const box=(x,y,z,a,b,c)=>M.cube([a,b,c]).translate([x,y,z]);
 const cyl=(x,y,z,r,h)=>M.cylinder(h,r,r,64).translate([x,y,z]);
 const poly=(points,r=1.5)=>new C([points],'EvenOdd').offset(-r,'Round',2,32).offset(r,'Round',2,32);
 const parts=[],files={},groups=Array.from({length:8},()=>[]);
 // The same longitudinal displacement is applied to seats and inserts.
 // Keep it independent of X throughout the mating zone, so every insert
 // still slides in axially. The blend ends before the fixed post bores.
 function sculpt(solid){
  const bounds=solid.boundingBox();
  if(Math.max(bounds.max[0],-bounds.min[0])<143)return solid;
  return solid.refineToLength(3).warp(p=>{
   const x=Math.abs(p[0]),y=Math.abs(p[1]),z=p[2],dir=Math.sign(p[0]);
   const u=y/(W/2-12),corner=ease((y-42)/25);
   const start=164-20*corner;
   if(x<=start)return;
   const t=clip((x-start)/(end-7.5-start),0,1);
   const wrap=(dir>0?4:3)*u*u+(dir>0?8:7)*u**4;
   const bumper=dir>0?25:22;
   const roll=2.1*Math.exp(-(((z-bumper)/8)**2))-2.2*(1-ease(z/10))
    -(dir>0?2:1.6)*ease((z-39)/22);
   p[0]+=dir*t*(roll-wrap);
  }).simplify(.009);
 }
 function add(name,solid,color,write=true){
  const chunks=solid.decompose().filter(q=>Math.abs(q.volume())>.00001);
  if(chunks.length===1)solid=chunks[0].simplify(.002);
  solid=sculpt(solid);
  const bounds=solid.boundingBox();
  if(solid.status()!=='NoError'||solid.volume()<5||solid.decompose().length!==1||
   bounds.max.some((v,i)=>v-bounds.min[i]>250))throw Error('Invalid part '+name);
  const mesh=solid.getMesh(),p=mesh.vertProperties,t=mesh.triVerts;
  // STL loses vertex indices. Reject any coincident edge that would turn
  // into an open or multiply connected seam after float serialization.
  const ids=new Map(),edges=new Set(),remap=[];
  for(let i=0;i<p.length;i+=mesh.numProp){
   const key=p.subarray(i,i+3).join();
   if(!ids.has(key))ids.set(key,ids.size);
   remap.push(ids.get(key));
  }
  const stride=ids.size;
  for(let i=0;i<t.length;i++){
   const a=remap[t[i]],b=remap[t[i%3===2?i-2:i+1]];
   if(a===b||edges.has(a*stride+b))throw Error('Non-manifold seam '+name);
   edges.add(a*stride+b);
  }
  for(const k of edges)if(!edges.has(k%stride*stride+Math.floor(k/stride)))throw Error('Open seam '+name);
  const points=new Float32Array(t.length*3);
  for(let i=0;i<t.length;i++)for(let j=0;j<3;j++)points[3*i+j]=p[t[i]*mesh.numProp+j];
  if(write)files[name+'.stl']=stl(points);
  const dir=Math.sign(bounds.min[0]+bounds.max[0]);
  const side=Math.sign(bounds.min[1]+bounds.max[1]);
  // Windshields follow their own body half and lift along the centerline.
  // The bounding box can be a few microns off center after tessellation.
  const delta=name==='Glass/Windshield'?[44,0,52]:
   name==='Glass/Rear'?[-44,0,52]:
   name.startsWith("Trim/")?[0,side*48,0]:color===0?[dir*22,0,0]:
   color===1?[name.startsWith('Glass/Quarter')?-22:22,side*42,14]:
   [dir*(color===3||color===4?99:62),0,0];
  groups[color].push({points,delta});parts.push({name,solid,bounds});
 }
 const mirror=s=>s.mirror([0,1,0]);
 function pair(name,s,color){add(name+' L',s,color);add(name+' R',mirror(s),color)}
 const top=[[-end,59],[-end+8,64],[-126,68],[-112,71],[-77,94],[-58,101],[-30,104],[0,103],[15,99],[43,86],[63,75],[78,71],[104,69],[147,65],[end-11,61],[end,55]];
 const line=profile?.map((v,i)=>[(i/(profile.length-1)-.5)*L,v]);
 const widthLine=plan?.map((v,i)=>[L*(i/(plan.length-1)-.5),flip?v:plan[plan.length-1-i]]);
 const crown=x=>{
  const q=sample(top,x),t=ease((q-71)/31);
  const target=q+(H-104)*t;
  const sketch=line?sample(line,x)*H:target;
  const rack=sample([[-end,44],[-98,62],[-35,72],[5,82],[27,87],[43,85],[54,81],[70,70],[98,63],[end,43]],x);
  const raw=target+(sketch-target)*ease((150-Math.abs(x))/40);
  return Math.min(H,Math.max(raw,rack));
 };
 // Ruled transverse sections with a rolled shoulder and a hollow underside.
 const traces=traceParts(ref,L,W,H,crown);
 const count=sections??(ref?.glass?.length?49:48);
 const stations=Array.from({length:2*count+1},(_,i)=>end*(i/count-1));
 const outerWidth=x=>{
  const arch=Math.min(Math.abs(x-103),Math.abs(x+106.4));
  const waist=5*(1-ease((76-Math.abs(x))/65));
  const taper=ease((Math.abs(x)-145)/(end-145));
  const y=W/2-6+waist+ease((49-arch)/22)-5*taper;
  const span=widthLine?sample(widthLine,x)*W/2:y;
  return clip(y+(span-y)*.6*ease((150-Math.abs(x))/48),Math.abs(x)<145?W/2-8:84,W/2);
 };
 function loft(inset){
  const e=end-inset;
  const xs=[-e,...stations.filter(x=>Math.abs(x)<e-.1),e];
  const v=[],tri=[];
  const skin=cad.skins[inset]=[];
  let N;
  for(const x of xs){
   const rise=crown(x),y=outerWidth(x),cab=ease((rise-68)/31);
   const z=rise-inset*(1+.21*cab);
   const shoulder=sample([[-end,51],[-160,57],[-106,63],[-55,61],[0,59],[60,58],[102,62],[135,59],[end,46]],x);
   const belt=Math.min(rise-9,shoulder)-inset*.45;
   const view=x>0?ref?.front:ref?.rear;
   const ratio=view?.profile?.[Math.round(100*clip(rise/H*.91,0,1))];
   const slope=ratio?clip((1-ratio)*W/2,15,26):23;
   const rail=y-8-slope*clip((rise-shoulder-9)/34,0,1)-inset*.55;
   const edge=y-inset;
   const half=[[edge-3,inset?-8:0],[edge-2,6],[edge-1.9,belt*.55],[edge,belt-3],[edge-1,belt-1],
    [edge-4,belt],[edge-7,belt+1],[rail+3,z-5],[rail+1,z-3],[rail-3,z-1.8],[rail*.55,z-.5]];
   const row=[[...half].reverse().map(([a,b])=>[-a,b]),half,[[0,z]]].flat();
   skin.push({x,half});
   N=row.length;
   for(const [a,b] of row)v.push(x,a,b);
  }
  for(let i=1;i<xs.length;i++)for(let j=0;j<N;j++){
   const a=(i-1)*N+j,b=(i-1)*N+(j+1)%N;
   if(j<10||j===N-1)tri.push(a,b,a+N,b,b+N,a+N);
   else tri.push(a,b,b+N,a,b+N,a+N);
  }
  for(const k of [0,xs.length-1]){
   const center=v.length/3;v.push(xs[k],0,30);
   for(let j=0;j<N;j++){
    const a=k*N+j,b=k*N+(j+1)%N;
    tri.push(center,k?a:b,k?b:a);
   }
  }
  const s=new M(new Mesh({numProp:3,vertProperties:new Float32Array(v),triVerts:new Uint32Array(tri)}));
  if(s.volume()<0||s.status()!=='NoError')throw Error('Invalid loft');
  return s;
 }
 const outer=loft(0),inner=loft(3.2);
 let shell=outer.subtract(inner);
 for(const x of [103,-106.4]){
  const opening=M.cylinder(260,37,37,96).rotate([90,0,0]).translate([x,130,19]);
  shell=shell.subtract(opening.add(box(x-37,-130,-5,74,260,24)));
 }
 for(const x of [-159,159])for(const y of [-32.75,32.75])shell=shell.subtract(cyl(x,y,-10,4,190));
 // Glass follows the same shell wall. The wider inner lip sets the depth.
 const lining=loft(3.32).subtract(loft(5.4));
 const windowStock=outer.subtract(loft(4.1));
 function pane(name,path,side=false){
  cad.windows.push({name,side,paths:offsets(path,0,-.26,2.5)});
  const extrude=c=>side?c.extrude(57).rotate([-90,0,0]).mirror([0,0,1]).translate([0,60,0]):c.extrude(115).translate([0,0,51]);
  const cut=extrude(path),glass=windowStock.intersect(extrude(path.offset(-.26)));
  const ledge=lining.intersect(extrude(path.offset(2.5)));
  const solid=glass.add(ledge);
  if(side){shell=shell.subtract(cut).subtract(mirror(cut));pair(name,solid,1)}
  else{shell=shell.subtract(cut);add(name,solid,1)}
 }
 const low=Math.min(66,H-19),roof=H-7;
 if(traces.windows){
  const [quarter,door]=traces.windows;
  pane('Glass/Door',poly(door||quarter,2),true);
  if(door)pane('Glass/Quarter',poly(quarter,2),true);
 }else{
 pane('Glass/Door',poly([[-22,low], [49,low-3],[48,Math.min(73,H-16)],[14,roof-5],[-5,roof-1],[-22,roof]],2.4),true);
 pane('Glass/Quarter',poly([[-92,low+3],[-64,roof-5],[-49,roof-1],[-28,roof],[-28,low],[-74,low+1]],2.4),true);
 }
 pane('Glass/Windshield',poly(traces.windshield||[[15,-48],[15,48],[54,55],[60,41],[60,-41],[54,-55]],4));
 pane('Glass/Rear',poly(traces.back||[[-104,-55],[-104,55],[-68,50],[-68,-50]],4));

 // Local insert coordinates are transverse, vertical, outward depth.
 const at=(s,dir)=>s.rotate([90,0,90]).translate([end,0,0]).scale([dir,1,1]);
 const slab=(path,a,b)=>path.extrude(b-a).translate([0,0,a]);
 function insert(path,dir,both=true){
  cad.inserts.push({dir,both,paths:offsets(path,.25,0,2.65)});
  const opening=at(slab(path.offset(.25),-9,5),dir);
  shell=shell.subtract(opening);
  if(both)shell=shell.subtract(mirror(opening));
  return slab(path.offset(2.65),-5.4,-3.48).add(slab(path,-3.8,1.5));
 }
 function vent(name,path,dir,vertical,both=true){
  const hole=path.offset(-2.15);
  const surround=insert(path,dir,both).subtract(slab(hole,-6,3));
  Object.assign(cad.inserts.at(-1),{name,vertical,hole:outline(hole),limit:outline(path.offset(-1.1)),bounds:hole.bounds()});
  const bars=[];
  const bounds=hole.bounds();
  const k=vertical?0:1;
  const span=bounds.max[k]-bounds.min[k],count=Math.max(1,Math.floor(span/4.8));
  for(let i=1;i<=count;i++){
   const u=bounds.min[k]+i*span/(count+1)-.84;
   bars.push(vertical?box(u,-10,-4.1,1.68,90,4.5):box(-110,u,-4.1,220,1.68,4.5));
  }
  const grille=surround.add(M.union(bars).intersect(slab(path.offset(-1.1),-5,1)));
  const part=at(grille,dir);
  if(both)pair(name,part,2);else add(name,part,2);
 }
 if(traces.upper)vent('Grilles/Upper',poly(traces.upper,2),1,false,false);
 else vent('Grilles/Kidney',poly(traces.split||[[3.2,45],[8,29],[25,29],[30,41],[28,46],[6,47]],3),1,true);
 vent('Grilles/Center',poly(traces.lower||[[-49,22],[-43,6],[43,6],[49,22]],2.8),1,false,false);
 vent('Grilles/Corner',poly([[53,21],[58,7],[74,9],[77,25],[57,24]],2.3),1,false);
 // The measured housing defines the aperture, glue lip and inset lens.
 function tracedLamp(name,outline,dir){
  const path=poly(outline,2.1),lens=path.offset(-2.2,'Round');
  const rim=insert(path,dir).subtract(slab(lens.offset(.25),-6,3));
  Object.assign(cad.inserts.at(-1),{name:'Lights/'+name,lens:offsets(lens,.25,0,1.65)});
  const glass=slab(lens,-5.85,.8).add(slab(lens.offset(1.65),-7.6,-5.68));
  pair('Lights/'+name,at(rim,dir),2);
  pair('Lights/'+(dir>0?'Front':'Rear')+' lens',at(glass,dir),dir>0?3:4);
 }
 if(traces.head)tracedLamp('Headlight',traces.head,1);
 else{
 const light=poly([[35,44],[39,31],[59,31],[72,34],[78,45],[75,49],[50,48]],2.6);
 let cup=insert(light,1).subtract(slab(light.offset(-1.8),-1.65,3));
 Object.assign(cad.inserts.at(-1),{name:"Lights/Headlight",inner:outline(light.offset(-1.8))});
 for(const y of [46,61.5]){
  cup=cup.add(cyl(y,39.9,-2,6.85,3)).subtract(cyl(y,39.9,-7,5.05,10));
  const disk=cyl(y,39.9,-7.4,6.45,1.8).add(cyl(y,39.9,-5.8,4.8,7.8))
   .subtract(cyl(y,39.9,.4,3.12,3));
  const projector=at(disk,1);
  pair(y===46?'Lights/Inner lens':'Lights/Outer lens',projector,3);
 }
 pair('Lights/Headlight',at(cup,1),2);
 }
 if(traces.tail)tracedLamp('Taillight',traces.tail,-1);
 else{
 const rear=poly([[29,49],[30,38],[44,33],[71,33],[77,39],[76,50],[54,51]],2.7);
 const blade=poly([[34,46],[72,46],[70,38],[47,38],[43,41],[67,41],[68,43],[34,43]],1);
 const housing=insert(rear,-1).subtract(slab(rear.offset(-2),-.95,3)).subtract(slab(blade.offset(.25),-6,2));
 Object.assign(cad.inserts.at(-1),{name:"Lights/Taillight",inner:outline(rear.offset(-2)),lens:offsets(blade,.25,0,1.8)});
 const tail=slab(blade,-5.8,1.1).add(slab(blade.offset(1.8),-7.4,-5.6));
 pair('Lights/Taillight',at(housing,-1),2);
 pair('Lights/Rear lens',at(tail,-1),4);
 }
 const plate=poly([[-24,39],[-20,25],[20,25],[24,39]],2.8);
 add('Bumpers/Plate pocket',at(insert(plate,-1,false).subtract(slab(plate.offset(-2.4),-2,3)),-1),5);
 Object.assign(cad.inserts.at(-1),{name:"Bumpers/Plate pocket",inner:outline(plate.offset(-2.4))});
 const apron=poly([[-71,5],[-68,14],[-39,18],[39,18],[68,14],[71,5]],2);
 let diffuser=insert(apron,-1,false).subtract(slab(apron.offset(-2),-1.7,3));
 Object.assign(cad.inserts.at(-1),{name:"Bumpers/Diffuser",inner:outline(apron.offset(-2))});
 for(const y of [-15,0,15])diffuser=diffuser.add(box(y-1,6,-2,2,11,4));
 for(const y of [-36,-26,26,36])diffuser=diffuser.add(cyl(y,11,-2,4.55,4)).subtract(cyl(y,11,-3.35,2.8,6));
 add('Bumpers/Diffuser',at(diffuser,-1),2);
 const sideTool=path=>path.extrude(50).rotate([-90,0,0]).mirror([0,0,1]).translate([0,68,0]);
 const door=poly([[-34,8],[54,8],[52,56],[-30,57]],4);
 cad.door=offsets(door,0,-1.05);
 cad.handle=outline(poly([[-23,48],[-9,48],[-9,51.5],[-23,51.5]],1.65));
 const seam=sideTool(door.subtract(door.offset(-1.05))).subtract(outer.translate([0,-.75,0]));
 shell=shell.subtract(seam).subtract(mirror(seam));
 const handle=sideTool(poly([[-23,48],[-9,48],[-9,51.5],[-23,51.5]],1.65)).intersect(outer.translate([0,1.6,0]).subtract(outer.translate([0,-.6,0])));
 shell=shell.add(handle).add(mirror(handle));
 const socket=box(38.75,W/2-16,49.75,6.5,23,4.5);
 shell=shell.subtract(socket).subtract(mirror(socket));
 const foot=box(39,W/2-12,50,6,ref?19:16,4);
 const pod=M.hull([[42,2,55,4],[44,8,56,3.6],[40,8,56,3.4]].map(([x,y,z,r])=>M.sphere(r,24).translate([x,W/2+y+(ref?3:0),z])));
 pair('Trim/Mirror',foot.add(pod),2);
 const [front,rearBody]=shell.splitByPlane([1,0,0],0);
 add('Body/Front',front,0);add('Body/Rear',rearBody,0);
 for(const x of [-159,159])for(const y of [-32.75,32.75]){
  if(parts.at(x>0?-2:-1).solid.intersect(cyl(x,y,0,3.98,155)).volume()>.001)throw Error('Blocked post');
 }
 if(audit)for(const a of parts)for(const b of parts){
  if(parts.indexOf(a)>=parts.indexOf(b)||a.bounds.min.some((x,j)=>x>=b.bounds.max[j]||b.bounds.min[j]>=a.bounds.max[j]))continue;
  const vol=a.solid.intersect(b.solid).volume();
  if(vol>.001)throw Error('Overlap '+a.name+' / '+b.name);
 }
 files['Assembly.txt']=strToU8(['SophiRC | Prototype shell in mm | '+values.join(' x '),
  'Print one of each STL. Use red for rear lenses and white for front lenses. Keep L and R on their marked sides.',
  'Check the fit on your chassis before bonding. Orient and support each part in your slicer.',
  'Test the two body halves on the four posts. Align and bond the center seam.',
  'Fit the window panels from inside. Bond the inner ledges around each opening.',
  'Insert the lenses into their dark housings from behind. Apply glue to their rear flanges.',
  'Fit housings, grilles and rear trim from inside. Apply glue to the curved flange against the shell.',
  'Slide mirrors in from outside and glue the tabs inside. Body width excludes mirrors.',
  'Prototype. Check clearances, material shrinkage and steering before use.'].join('\n'));
 const rack=box(20,-34,2,30,60,72);
 if(parts.some(p=>p.solid.intersect(rack).volume()>.001))throw Error('Camera clearance');
 cad.notes=files['Assembly.txt'];
 return {cad,matched:Object.keys(traces).filter(k=>traces[k]&&(k!=='split'||!traces.upper)),zip:zipSync(files,{level:1}),offsets:groups.map(list=>list.map(({points,delta})=>[points.length,...delta])),parts:groups.map(list=>{
  const out=new Float32Array(list.reduce((n,p)=>n+p.points.length,0));
  let start=0;for(const {points:p} of list){out.set(p,start);start+=p.length}
  return out;
 })};
}
