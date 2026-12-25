// AP214 faceted solids. The audited STL payload is the assembled, unanimated
// source of truth. Share exact vertices between adjacent polygon loops.
import {unzipSync,zipSync,strToU8} from './browser.js';

const real=n=>Number.isInteger(n)?n+'.':n.toString().replace('e','E').replace(/^(\-?\d+)E/,'$1.E');
const tuple=v=>'('+v.map(real).join(',')+')';
function step(name,parts){
 let id=0;
 const lines=["ISO-10303-21;","HEADER;","FILE_DESCRIPTION(('SophiRC faceted solid in millimetres'),'2;1');",
  "FILE_NAME('"+name+".step','"+new Date().toISOString().slice(0,19)+"',('SophiRC'),('SophiMotion'),'SophiRC','Design Lab','');",
  "FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));","ENDSEC;","DATA;"];
 const put=s=>{const k='#'+(++id);lines.push(k+'='+s+';');return k};
 const app=put("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
 put("APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,"+app+")");
 const pc=put("PRODUCT_CONTEXT('',"+app+",'mechanical')");
 const prod=put("PRODUCT('"+name+"','"+name+"','',("+pc+"))");
 const form=put("PRODUCT_DEFINITION_FORMATION('','',"+prod+")");
 const ctx=put("PRODUCT_DEFINITION_CONTEXT('part definition',"+app+",'design')");
 const def=put("PRODUCT_DEFINITION('design','',"+form+","+ctx+")");
 const shape=put("PRODUCT_DEFINITION_SHAPE('','',"+def+")");
 const mm=put("(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))");
 const rad=put("(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))");
 const sr=put("(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())");
 const tol=put("UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-7),"+mm+",'distance_accuracy_value','')");
 const context=put("(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT(("+tol+"))GLOBAL_UNIT_ASSIGNED_CONTEXT(("+[mm,rad,sr]+"))REPRESENTATION_CONTEXT('','3D'))");
 const bodies=[];
 for(const [file,data] of parts){
  const d=new DataView(data.buffer,data.byteOffset,data.byteLength),points=new Map(),faces=[];
  const count=d.getUint32(80,true);
  if(!count||84+count*50!==data.length)throw Error('Invalid part');
  for(let i=84;i<data.length;i+=50){
   const xyz=j=>[0,4,8].map(k=>d.getFloat32(i+j+k,true));
   const vertices=[xyz(12),xyz(24),xyz(36)];
   const ids=vertices.map(v=>{
    const key=tuple(v);
    if(!points.has(key))points.set(key,put("CARTESIAN_POINT('',"+key+")"));
    return points.get(key);
   });
   const loop=put("POLY_LOOP('',("+ids+"))");
   const bound=put("FACE_OUTER_BOUND('',"+loop+",.T.)");
   const [a,b,c]=vertices,u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
   const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const dir=w=>{const length=Math.hypot(...w);if(!length)throw Error('Degenerate facet');
    return put("DIRECTION('',"+tuple(w.map(t=>t/length))+")")};
   const axis=put("AXIS2_PLACEMENT_3D('',"+[ids[0],dir(normal),dir(u)]+")");
   const plane=put("PLANE('',"+axis+")");
   faces.push(put("FACE_SURFACE('',("+bound+"),"+plane+",.T.)"));
  }
  const shell=put("CLOSED_SHELL('',("+faces.join(',\n')+"))");
  bodies.push(put("FACETED_BREP('"+file.split('/').pop().slice(0,-4)+"',"+shell+")"));
 }
 const rep=put("FACETED_BREP_SHAPE_REPRESENTATION('',("+bodies+"),"+context+")");
 put("SHAPE_DEFINITION_REPRESENTATION("+shape+","+rep+")");
 lines.push("ENDSEC;","END-ISO-10303-21;","");
 return strToU8(lines.join('\n'));
}
export function exportStep(zip,progress=()=>{}){
 const source=unzipSync(zip);
 const parts=Object.entries(source).filter(([k])=>k.endsWith('.stl'));
 if(!parts.length)throw Error('Empty shell');
 const files={};
 for(const [i,part] of parts.entries()){
  progress(i,parts.length+1);
  const name=part[0].slice(0,-4);
  files[name+'.step']=step(name.split('/').pop(),[part]);
 }
 progress(parts.length,parts.length+1);
 files['Shell.step']=step('Shell',parts);
 files['Assembly.txt']=source['Assembly.txt'];
 return zipSync(files,{level:1});
}
