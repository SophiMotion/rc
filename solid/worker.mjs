import {build} from './shell.mjs?v=79';
onmessage=async({data})=>{
 try{
  let result;
  // Changing the section spacing avoids coincident triangle vertices
  // without relaxing the STL, fit or collision checks.
  async function attempt(input){
   try{return await build(input)}
   catch(e){
    if(!input.profile||!/seam|triangle|Invalid part/.test(String(e)))throw e;
    return build({...input,sections:51});
   }
  }
  try{result=await attempt(data)}
  catch(error){
   if(!data.ref)throw error;
   // A low roof or noisy outline can break a flange. Retry without the
   // conflicting class and keep all fit and manifold checks enabled.
   const glass=/Glass|Camera/.test(String(error));
   const reduced=glass?{...data.ref,glass:null,top:null,front:{...data.ref.front,screens:[]},rear:{...data.ref.rear,screens:[]}}:{glass:data.ref.glass,top:data.ref.top};
   try{result=await attempt({...data,ref:reduced})}
   catch{result=await attempt({...data,ref:null})}
   result.repaired=true;
  }
  postMessage(result,[result.zip.buffer,...result.parts.map(p=>p.buffer)]);
 }catch(error){postMessage({error:String(error)})}
};
