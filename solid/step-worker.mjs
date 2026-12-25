import {exportStep} from './step.mjs?v=81';
onmessage=({data})=>{
 try{
  const zip=exportStep(data,(done,total)=>postMessage({done,total}));
  postMessage({zip},[zip.buffer]);
 }catch(e){postMessage({error:String(e)})}
};
