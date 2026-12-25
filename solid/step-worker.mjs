import {smooth} from './smooth.mjs?v=83';
onmessage=async({data})=>{
 try{
  const total=4+2+2+data.windows.reduce((n,w)=>n+(w.side?2:1),0)+
   data.inserts.reduce((n,p)=>n+(p.both?2:1)+(p.lens?2:p.name==='Lights/Headlight'?4:0),0)+1;
  let done=0;
  const zip=await smooth(data,()=>postMessage({done:++done,total}));
  postMessage({zip},[zip.buffer]);
 }catch(e){postMessage({error:String(e)})}
};
