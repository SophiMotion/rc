// Hand-shaped E92-inspired visualization in chassis millimetres. X is forward.
export const m3Size=[358,200,104];
const clip=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,x)=>{const t=clip((x-a)/(b-a));return t*t*(3-2*t)};
const bell=(x,w)=>Math.exp(-((x/w)**2));
const tau=Math.PI*2;
function curve(nodes,x){
 let i=1;
 while(i<nodes.length-1&&x>nodes[i][0])i++;
 const [a,A]=nodes[i-1],[b,B]=nodes[i],p=nodes[i-2]||nodes[i-1],q=nodes[i+1]||nodes[i];
 const t=clip((x-a)/(b-a)),m=(B-p[1])/(b-p[0]),n=(q[1]-A)/(q[0]-a);
 return A+(B-A)*t*t*(3-2*t)+(b-a)*t*(1-t)*((1-t)*m-t*n);
}
const line=[[-180,59],[-175,64],[-155,67],[-126,68],[-114,71],[-76,94],[-58,101],[-30,104],[0,103],[15,99],[55,74],[65,71],[103,68],[147,62],[164,59],[174,56],[178,52]];
const shoulder=[[-180,52],[-163,59],[-106,63],[-55,61],[0,59],[60,58],[102,62],[135,59],[164,53],[178,47]];
const wline=[[-180,81],[-170,90],[-148,95],[-106,100],[-66,96],[0,94],[52,95],[103,100],[139,97],[164,91],[178,83]];
export function coupe([length,width,height]){
 const body=[],glass=[],trim=[],lens=[],silver=[],detail=[],roof=[],tint=[];
 const parts=[body,glass,trim,lens,silver,detail,roof,tint];
 const dw=(width-200)/2,dh=height-104,dl=(length-358)/2-1.2-.015*dw; // Include projecting lamp and exhaust trim.
 const quad=(dst,a,b,c,d)=>dst.push(...a,...b,...c,...a,...c,...d);
 function strip(dst,rows){
  for(let i=1;i<rows.length;i++)quad(dst,rows[i-1][0],rows[i][0],rows[i][1],rows[i-1][1]);
 }
 const span=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));
 const warp=x=>x+Math.sign(x)*dl*smooth(164,x>0?178:180,Math.abs(x));
 const bend=(x,y)=>warp(x)-Math.sign(x)*smooth(164,x>0?178:180,Math.abs(x))*10*(Math.abs(y)/(84+dw))**3;
 function station(x){
  const dx=Math.abs(x-(x>0?103:-106.4));
  const z=curve(line,x)+dh*smooth(72,101,curve(line,x));
  const belt=curve(shoulder,x);
  const lift=clip((z-belt-9)/30);
  const y=curve(wline,x)+dw;
  const edge=y-8-24*lift;
  const floor=dx<=37?19+Math.sqrt(Math.max(0,1369-dx*dx)):Math.max(0,19-(dx-37)*22);
  const rim=y-dw*(1-smooth(38,60,dx))-3;
  return {x,z,belt,y,edge,floor,rim,lift};
 }
 function top(s,y){
  // Hold the deck at the post seats fixed when the shoulders widen.
  const d=y/(s.edge-dw*(1-smooth(5,13,Math.abs(Math.abs(s.x)-159))));
  const dome=3*bell(s.x-103,40)*(1-smooth(10,24,y))*smooth(53,72,s.x)*(1-smooth(130,151,s.x));
  return s.z-2.3*d*d+dome;
 }
 const xs=new Set(span(-180,178,240,x=>x));
 for(const sign of [-1,1]){
  for(let i=0;i<=32;i++)xs.add(sign*159+4*Math.cos(i*Math.PI/32));
  for(let i=0;i<=56;i++)xs.add((sign>0?103:-106.4)+37*Math.cos(i*Math.PI/56));
 }
 for(const x of [-110,-93,-77,-64,-28,-23,12,16,48,54,60,159,-159])xs.add(x);
 const sections=[...xs].sort((a,b)=>a-b).map(station);
 for(const sign of [-1,1]){
  const point=(x,y,z)=>[bend(x,y),sign*y,z];
  const rows=sections.map(s=>{
   const {x,z,belt,y,edge,floor,rim,lift}=s;
   const gap=Math.sqrt(Math.max(0,16-(Math.abs(x)-159)**2));
   const P=(v,h)=>point(x,v,h);
   const cap=v=>P(v,top(s,v));
   const side=h=>P(edge+3+(y-7-edge-3)*clip((z-4-h)/Math.max(.01,z-4-belt)),h);
   const glassTop=Math.max(belt+3,Math.min(z-6,z-6-10*smooth(-72,-96,x)-3*smooth(40,51,x)));
   const glassLow=Math.min(glassTop-.3,belt+3+3*lift+4*smooth(-80,-96,x));
   const base=belt-3;
   const flank=t=>P(y-(1-t)*2.5-1.4*Math.sin(t*Math.PI),floor+(base-floor)*t);
   return [cap(0),cap(16),cap(27),cap(Math.min(32.75-gap,edge-6)),cap(32.75+gap),
    cap(43),cap(edge-3),cap(edge),P(edge+3,z-4),side(glassTop),side(glassLow),
    P(y-7,belt),P(y-3,belt-1),P(y,base),flank(.93),flank(.79),flank(.32),flank(.17),
    P(rim+1,floor+1.6),P(rim,floor)];
  });
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],x=(sections[i-1].x+sections[i].x)/2;
   for(let k=0;k<a.length-1;k++){
    if(k===3&&Math.abs(Math.abs(x)-159)<4)continue;
    let dst=body;
    if(k<=5&&((x>16&&x<54)||(x>-110&&x< -64)))dst=glass;
    if(k<=5&&x>=-64&&x<=16)dst=roof;
    if(k===9&&x> -93&&x<48)dst=x> -28&&x< -23?trim:glass;
    if(k===18)dst=trim;
    quad(dst,a[k],b[k],b[k+1],a[k+1]);
   }
  }
  // Close each end with transverse bands following the bumper's plan curvature.
  for(const i of [0,rows.length-1]){
   const row=rows[i],x=sections[i].x;
   const boundary=[...row.slice(0,8),...row.slice(8,12)];
   for(let j=1;j<boundary.length;j++){
    const p=boundary[j-1],q=boundary[j];
    quad(body,p,q,point(x,Math.abs(q[1]),row[11][2]),point(x,Math.abs(p[1]),row[11][2]));
   }
   for(let k=11;k<19;k++){
    const at=(a,t)=>point(x,Math.abs(a[1])*t,a[2]);
    for(let j=0;j<30;j++)quad(k===18?trim:body,at(row[k],j/30),at(row[k],(j+1)/30),at(row[k+1],(j+1)/30),at(row[k+1],j/30));
   }
  }
  // Paired curves form the upper and lower edges of each opening.
  for(const dir of [-1,1]){
   const x=dir>0?178:-180;
   const face=(y,z,d)=>[bend(x,y)+dir*d,sign*y,z];
   function band(dst,keys,d){
    strip(dst,span(keys[0][0],keys.at(-1)[0],32,y=>[1,2].map(k=>face(y,curve(keys.map(p=>[p[0],p[k]]),y),d))));
   }
   function oval(dst,y,z,ry,rz,d,inner=0){
    strip(dst,span(0,tau,36,t=>[inner,1].map(r=>face(y+ry*r*Math.cos(t),z+rz*r*Math.sin(t),d))));
   }
   if(dir>0){
    band(silver,[[1.6,39,42],[4,32,46],[17,30,46],[26,32,45],[29,39,43],[29.4,42,42.1]],.46);
    band(trim,[[2.8,39,42],[5,33,44.9],[17,31.3,44.8],[25,33,44],[28,41,42]],.85);
    for(let j=0;j<7;j++){
     const y=5+j*3.15;
     band(detail,[[y,33.4,44.3],[y+.9,33.4,44.3]],1.06);
    }
    band(trim,[[30,38,44],[35,32,45],[56,32,46],[72,35,47],[79,42,46],[80,45,45.2]],.7);
    band(tint,[[32,39,43],[37,33,44],[56,33,45],[72,36,46],[78,44,45]],1.1);
    for(const [y,z,r] of [[42,38.6,5.1],[56,39.3,5.5]]){
     oval(trim,y,z,r,r,1.4);
     oval(lens,y,z,r,r,1.75,.79);
     oval(detail,y,z,r*.55,r*.55,1.95);
     oval(silver,y-.8,z+1,1,1,2.1);
    }
    band(lens,[[64,39,40],[72,41,43],[77,44,44.2]],1.4);
    band(trim,[[0,6,22],[33,6,22],[44,8,21],[49,17,20]],.42);
    for(const z of [10,14,18])band(detail,[[0,z,z+.8],[42,z,z+.8]],.65);
    band(trim,[[50,19,20],[56,9,22],[70,9,25],[76,17,24],[76.8,23,23.1]],.7);
    band(detail,[[56,15,16],[72,17,18]],1);
    band(trim,[[0,0,3],[54,0,3],[74,1,4],[80,2,3]],.55);
   }else{
    band(trim,[[31,43,53],[45,38,54],[67,37,54],[79,40,51],[80,49,50]],.75);
    band(tint,[[33,44,52],[46,39,53],[66,38,53],[78,41,50]],1.1);
    for(const z of [42,46,50])band(silver,[[37,z+1,z+1.8],[58,z,z+1.1],[76,z+.6,z+1.3]],1.5);
    band(trim,[[0,28,43],[18,28,43],[23,32,40],[24,37,38]],.65);
    band(detail,[[0,30,41],[17,30,41]],1);
    band(trim,[[0,0,10],[21,0,13],[39,0,12],[65,1,6],[74,2,4]],.45);
    for(const y of [24,34]){
     oval(silver,y,6,4.2,4.2,1.25);
     oval(trim,y,6,3.1,3.1,1.5);
    }
   }
  }
  // Raked mirror arms with body-colour caps and a rear-facing glass inset.
  const mirrorZ=67+dh*.12;
  for(const [cx,cy,cz,rx,ry,rz,material] of [
   [42,88,mirrorZ-2,3,7,2.1,trim],[41,94,mirrorZ,4,6,3.2,body],
   [37.7,94,mirrorZ,1,5.3,2.6,trim],[37,94,mirrorZ,.45,4.6,2.1,silver]
  ]){
   const rings=span(-Math.PI/2,Math.PI/2,12,a=>span(0,tau,24,b=>
    point(cx+rx*Math.cos(a)*Math.cos(b),cy+dw+ry*Math.cos(a)*Math.sin(b),cz+rz*Math.sin(a))));
   for(let i=1;i<rings.length;i++)strip(material,rings[i].map((v,j)=>[v,rings[i-1][j]]));
  }
  // Door shut lines, fender vents and rocker trim follow the side surface.
  const flank=(x,z,d=.72)=>{
   const s=station(x),t=clip((z-s.floor)/(s.belt-3-s.floor));
   return point(x,s.y-(1-t)*2.5-1.4*Math.sin(t*Math.PI)+d,z);
  };
  const seam=(x0,x1,z0,z1)=>strip(detail,span(0,1,24,t=>{
   const x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
   return [flank(x,z),flank(x+.55,z)];
  }));
  seam(51,48,8,55);seam(-31,-38,56,8);
  strip(detail,span(-38,51,50,x=>[flank(x,8),flank(x,8.6)]));
  strip(trim,span(-64,61,50,x=>[flank(x,2,1.1),flank(x,4.5,1.1)]));
  strip(trim,span(52,64,15,x=>[flank(x,46+(x-52)*.26,.8),flank(x,46.6+(x-52)*.60,.8)]));
  strip(silver,span(55,63,10,x=>[flank(x,47.5+(x-55)*.29,1),flank(x,48.4+(x-55)*.29,1)]));
  strip(detail,span(-25,-9,16,x=>[flank(x,49,.6),flank(x,49+2.4*Math.sin((x+25)*Math.PI/16)**.5,.6)]));
  for(const [y0,y1] of [[21,27],[46,47]]){
   strip(y0===21?trim:detail,span(y0===21?92:63,y0===21?116:150,42,x=>{
    const s=station(x);
    return [y0,y1].map(y=>point(x,y,top(s,y)+.32));
   }));
  }
 }
 return parts;
}
