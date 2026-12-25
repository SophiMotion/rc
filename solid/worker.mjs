import {build} from './shell.mjs?v=78';
onmessage=async({data})=>{
 try{
  const result=await build(data);
  postMessage(result,[result.zip.buffer,...result.parts.map(p=>p.buffer)]);
 }catch(error){postMessage({error:String(error)})}
};
