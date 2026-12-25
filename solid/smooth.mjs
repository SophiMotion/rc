import init from './replicad_single.mjs';
import {zipSync,strToU8} from './browser.js';
export async function smooth(cad,progress=()=>{}){
 const o=await init({print:()=>{},printErr:()=>{}});
 const {end,W,skins}=cad;
 const vec=(...v)=>new o.gp_Vec(...v),point=v=>new o.gp_Pnt(...v);
 const files={},items=[],scope=new o.Message_ProgressRange();
 const valid=s=>new o.BRepCheck_Analyzer(s).IsValid();
 const solids=s=>{
  const exp=new o.TopExp_Explorer(s,o.TopAbs_ShapeEnum.TopAbs_SOLID,o.TopAbs_ShapeEnum.TopAbs_SHAPE);
  const out=[];while(exp.More()){out.push(exp.Current());exp.Next()}return out
 };
 function step(s){
  const writer=new o.STEPControl_Writer();
  const ok=o.IFSelect_ReturnStatus.IFSelect_RetDone;
  if(writer.Transfer(s,o.STEPControl_StepModelType.STEPControl_AsIs,true,scope)!==ok||writer.Write('kit.step')!==ok)throw Error('STEP writer');
  const bytes=o.FS.readFile('kit.step');o.FS.unlink('kit.step');writer.delete();return bytes;
 }
 function add(name,s){
  const list=solids(s);
  if(list.length!==1||!valid(s))throw Error('Invalid '+name+' '+list.length);
  items.push(list[0]);files[name+'.step']=step(list[0]);progress(name);
 }
 function move(s,x,y,z){
  const tr=new o.gp_Trsf();tr.SetTranslation(vec(x,y,z));
  return new o.BRepBuilderAPI_Transform(s,tr,true).Shape();
 }
 function mirror(s){
  const tr=new o.gp_Trsf();tr.SetMirror(new o.gp_Ax2(point([0,0,0]),new o.gp_Dir(0,1,0)));
  return new o.BRepBuilderAPI_Transform(s,tr,true).Shape();
 }
 function pair(name,s,both=true){if(both){add(name+' L',s);add(name+' R',mirror(s))}else add(name,s)}
 function op(type,s,t){
  const b=new o['BRepAlgoAPI_'+type](s,t,scope);
  if(!b.IsDone())throw Error('Boolean '+type);
  const shape=b.Shape();b.delete();return shape;
 }
 const cut=(s,t)=>op('Cut',s,t),common=(s,t)=>op('Common',s,t),join=(s,t)=>op('Fuse',s,t);
 const box=(x,y,z,a,b,c)=>new o.BRepPrimAPI_MakeBox(point([x,y,z]),a,b,c).Shape();
 const cyl=(p,d,r,h)=>new o.BRepPrimAPI_MakeCylinder(new o.gp_Ax2(point(p),new o.gp_Dir(...d)),r,h).Shape();
 const face=w=>new o.BRepBuilderAPI_MakeFace(w,true).Face();
 const prism=(s,...d)=>new o.BRepPrimAPI_MakePrism(s,vec(...d),false,true).Shape();
 const knots=(n,k)=>{
  const len=n-k+1,a=new o.NCollection_Array1_double(1,len),b=new o.NCollection_Array1_int(1,len);
  for(let i=1;i<=len;i++){a.SetValue(i,i-1);b.SetValue(i,i===1||i===len?k+1:1)}
  return [a,b]
 };
 function patch(grid,u=3,v=3){
  const a=grid.length,b=grid[0].length;
  const poles=new o.NCollection_Array2_gp_Pnt(1,a,1,b);
  grid.forEach((row,i)=>row.forEach((p,j)=>{const pt=point(p);poles.SetValue(i+1,j+1,pt);pt.delete()}));
  const [us,um]=knots(a,u),[vs,vm]=knots(b,v);
  const surf=new o.Geom_BSplineSurface(poles,us,vs,um,vm,u,v,false,false);
  for(const x of [poles,us,vs,um,vm])x.delete();
  return surf;
 }
 const surface=s=>new o.BRepBuilderAPI_MakeFace(s,1e-7).Face();
 function loft(depth){
  const rows=skins[depth].map(({x,half})=>{
   const pts=half.map(([y,z])=>[x,y,z]);
   const center=[x,0,half[10][1]+.5];
   return [...pts,center,...pts.slice().reverse().map(([x,y,z])=>[x,-y,z])];
  });
  for(const [i,sign] of [[0,-1],[rows.length-1,1]])rows[i].forEach(p=>p[0]=sign*(end+5));
  const sew=new o.BRepBuilderAPI_Sewing(1e-5);
  const caps=[new o.BRepBuilderAPI_MakeWire(),new o.BRepBuilderAPI_MakeWire()];
  for(const ids of [[0,1,2,3],[3,4,5,6],[6,7],[7,8,9,10,11,12,13,14,15],[15,16],[16,17,18,19],[19,20,21,22],[22,0]]){
   const s=patch(rows.map(row=>ids.map(i=>row[i])),3,Math.min(3,ids.length-1));
   sew.Add(surface(s));
   caps.forEach((cap,i)=>cap.Add(new o.BRepBuilderAPI_MakeEdge(s.UIso(i*(rows.length-3))).Edge()));
  }
  for(const cap of caps)sew.Add(face(cap.Wire()));
  sew.Perform(scope);
  const shell=o.TopoDS.Shell(sew.SewedShape());
  const solid=new o.BRepBuilderAPI_MakeSolid(shell).Solid();
  if(!o.BRepLib.OrientClosedSolid(solid)||!valid(solid))throw Error('Loft '+depth);
  return solid
 }
 const panels={};
 function cap(dir){
  // Cubic transverse and vertical splines reproduce the bumper roll.
  const grid=Array.from({length:5},(_,i)=>Array.from({length:14},(_,j)=>{
   const y=(i-2)*60,z=j*8-16,u=120/(W/2-12);
   const ease=v=>{const t=Math.max(0,Math.min(v,1));return t*t*(3-2*t)};
   const roll=2.1*Math.exp(-(((z-(dir>0?25:22))/8)**2))-2.2*(1-ease(z/10))-(dir>0?2:1.6)*ease((z-39)/22);
   return [dir*(end+roll-(dir>0?4:3)*[1,0,-1/3,0,1][i]*u*u-(dir>0?8:7)*(-1)**i*u**4),y,z]
  }));
  return panels[dir]??=surface(patch(grid,4))
 }
 const layers=new Map();
 function layer(dir,a,b){
  const key=[dir,a,b].join();
  if(!layers.has(key))layers.set(key,prism(move(cap(dir),dir*a,0,0),dir*(b-a),0,0));
  return layers.get(key)
 }
 const outer=loft(0);progress('outer');
 const inner=loft(3.2);progress('inner');
 let outside=outer,inside=inner;
 for(const d of [-1,1]){
  outside=cut(outside,layer(d,0,60));
  inside=cut(inside,layer(d,-3.2,60));
 }
 let shell=cut(outside,inside);progress('caps');
 for(const x of [103,-106.4]){
  shell=cut(shell,join(cyl([x,-130,19],[0,1,0],37,260),box(x-37,-130,-5,74,260,24)));
 }
 for(const x of [-159,159])for(const y of [-32.75,32.75])shell=cut(shell,cyl([x,y,-10],[0,0,1],4,190));
 progress('arches');

 // Replace the drawing tool's short corner chords with circular arcs.
 function wire(path,xyz){
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const p=[];
  for(const pt of path)if(!p.length||dist(p.at(-1),pt)>.005)p.push(pt);
  if(dist(p.at(-1),p[0])<.005)p.pop();
  if(p.length<3)throw Error('Incomplete outline');
  let start=0;
  for(let i=1;i<p.length;i++)if(dist(p[i],p[i-1])>dist(p[start],p.at(start-1)))start=i;
  const q=[...p.slice(start),...p.slice(0,start+1)];
  const w=new o.BRepBuilderAPI_MakeWire();
  for(let i=0;i<q.length-1;){
   const a=q[i];let best=i+1,mid;
   for(let j=i+2;j<q.length&&j<=i+40;j++){
    const b=q[(i+j)>>1],c=q[j],x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1];
    const det=2*(x*v-y*u);
    if(Math.abs(det)<1e-7)continue;
    const h=x*x+y*y,k=u*u+v*v;
    const center=[a[0]+(h*v-k*y)/det,a[1]+(x*k-u*h)/det],r=dist(a,center);
    if(r>30||r<.25||dist(q[j],q[j-1])>r*.59||dist(a,q[i+1])>r*.59)continue;
    const run=q.slice(i,j+1);
    if(run.some((t,l)=>Math.abs(dist(t,center)-r)>.018||(l&&dist(t,run[l-1])>r*.59)))continue;
    // Check between samples as well. A long flat chord next to
    // a tiny fillet must not turn into a bowed mating edge.
    if(run.slice(1).some(([x,y],l)=>Math.abs(dist([(x+run[l][0])/2,(y+run[l][1])/2],center)-r)>.03))continue;
    if(run.slice(1).reduce((sum,t,l)=>sum+dist(t,run[l]),0)>r*3.12)continue;
    best=j;mid=b;
   }
   const x=point(xyz(a)),y=point(xyz(q[best]));
   const edge=mid?new o.BRepBuilderAPI_MakeEdge(new o.GC_MakeArcOfCircle(x,point(xyz(mid)),y).Value()):new o.BRepBuilderAPI_MakeEdge(x,y);
   w.Add(edge.Edge());i=best;
  }
  return w.Wire();
 }
 const sideTool=(path,base=60)=>prism(face(wire(path,([x,z])=>[x,base,z])),0,65,0);
 const screen=path=>prism(face(wire(path,([x,y])=>[x,y,51])),0,0,125);
 const symCut=tool=>{shell=cut(cut(shell,tool),mirror(tool))};

 const lining=cut(loft(3.32),loft(5.4));
 const stock=cut(outer,loft(4.1));
 for(const {name,side,paths} of cad.windows){
  const tool=side?sideTool:screen;
  const opening=tool(paths[0]);
  if(side)symCut(opening);else shell=cut(shell,opening);
  const pane=join(common(stock,tool(paths[1])),common(lining,tool(paths[2])));
  pair(name,pane,side);
 }
 const lip=move(outer,0,-.75,0);
 const groove=cut(cut(sideTool(cad.door[0],68),sideTool(cad.door[1],67)),lip);
 symCut(groove);
 const handle=cut(common(sideTool(cad.handle,68),move(outer,0,1.6,0)),lip);
 shell=join(join(shell,handle),mirror(handle));
 symCut(box(38.75,W/2-16,49.75,6.5,23,4.5));
 const shift=cad.sketch?3:0;
 const foot=box(39,W/2-12,50,6,16+shift,4);
 const sphere=(x,y,z,r)=>new o.BRepPrimAPI_MakeSphere(point([x,W/2+y+shift,z]),r).Shape();
 const pod=join(join(cyl([42,W/2+2+shift,55],[0,1,0],4,5.5),sphere(42,2,55,4)),sphere(42,7.5,55,4));
 pair('Trim/Mirror',join(foot,pod));
 for(const spec of cad.inserts){
  const {dir:d,both,paths:[opening,path,flange],name,inner:recess,lens}=spec;
  const tool=p=>prism(face(wire(p,([y,z])=>[d*(end-24),y,z])),d*42,0,0);
  const limit=(s,a,b)=>common(s,layer(d,a,b));
  const slab=(p,a,b)=>limit(tool(p),a,b);
  const round=(y,z,r)=>cyl([d*(end-24),y,z],[d,0,0],r,42);
  const disk=(y,z,r,a,b)=>limit(round(y,z,r),a,b);
  const cutter=tool(opening);
  if(both)symCut(cutter);else shell=cut(shell,cutter);
  let part=join(slab(flange,-5.4,-3.48),slab(path,-3.8,1.5));
  if(spec.hole){
   part=cut(part,tool(spec.hole));
   const {vertical,bounds}=spec,k=vertical?0:1;
   const span=bounds.max[k]-bounds.min[k],count=Math.max(1,Math.floor(span/4.8));
   const stock=slab(spec.limit,-4.1,.4);
   for(let i=1;i<=count;i++){
    const u=bounds.min[k]+i*span/(count+1)-.84;
    const bar=vertical?box(end-23,u,-10,40,1.68,90):box(end-23,-110,u,40,220,1.68);
    part=join(part,common(stock,bar));
   }
  }
  if(recess){
   const a=name.includes('Headlight')?-1.65:name.includes('Taillight')?-.95:name.includes('Plate')?-2:-1.7;
   part=cut(part,slab(recess,a,4));
  }
  if(lens){
   part=cut(part,tool(lens[0]));
   const glass=join(slab(lens[1],-5.85,recess?1.1:.8),slab(lens[2],-7.6,-5.68));
   pair('Lights/'+(d>0?'Front':'Rear')+' lens',glass);
  }else if(name.includes('Headlight')){
   for(const y of [46,61.5]){
    part=cut(join(part,disk(y,39.9,6.85,-2,1)),round(y,39.9,5.05));
    const plug=join(disk(y,39.9,6.45,-7.4,-5.6),disk(y,39.9,4.8,-5.8,2));
    pair(y===46?'Lights/Inner lens':'Lights/Outer lens',cut(plug,disk(y,39.9,3.12,.4,4)));
   }
  }else if(name.includes('Diffuser')){
   for(const y of [-15,0,15])part=join(part,limit(box(-end-10,y-1,6,32,2,11),-2,2));
   for(const y of [-36,-26,26,36])part=cut(join(part,disk(y,11,4.55,-2,2)),disk(y,11,2.8,-3.35,4));
  }
  pair(name,part,both);
 }
 add('Body/Front',common(shell,box(0,-140,-5,240,280,190)));
 add('Body/Rear',common(shell,box(-240,-140,-5,240,280,190)));
 const all=new o.TopoDS_Compound(),builder=new o.TopoDS_Builder();
 builder.MakeCompound(all);for(const item of items)builder.Add(all,item);
 files['Shell.step']=step(all);
 files['Assembly.txt']=strToU8(new TextDecoder().decode(new Uint8Array(cad.notes)).replace('Print one of each STL','Use one of each individual STEP part')+
  '\nShell.step contains the complete assembled shell. All parts use the same origin.\nThe smooth CAD version fits splines and arcs to the design sections. Use one set throughout the build.\n');
 return zipSync(files,{level:1});
}
