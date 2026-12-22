const printGroups={
  "Cybertruck_Front_Lower_Lamp": [
    "Cybertruck_Front_Lower_Lamp_L",
    "Cybertruck_Front_Lower_Lamp_R"
  ],
  "Retro_Headlamp_Lens": [
    "Retro_Headlamp_Lens_L",
    "Retro_Headlamp_Lens_R"
  ],
  "Kart_Rear_Fender": [
    "Kart_Rear_Fender_L",
    "Kart_Rear_Fender_R"
  ],
  "Kart_Front_Lamp_Housing": [
    "Kart_Front_Lamp_Housing_L",
    "Kart_Front_Lamp_Housing_R"
  ],
  "Kart_Front_Lamp_Lens": [
    "Kart_Front_Lamp_Lens_L",
    "Kart_Front_Lamp_Lens_R"
  ],
  "Kart_Rear_Lamp_Housing": [
    "Kart_Rear_Lamp_Housing_L",
    "Kart_Rear_Lamp_Housing_R"
  ],
  "Kart_Rear_Lamp_Lens": [
    "Kart_Rear_Lamp_Lens_L",
    "Kart_Rear_Lamp_Lens_R"
  ],
  "Rally_Auxiliary_Lens": [
    "Rally_Auxiliary_Lens_1",
    "Rally_Auxiliary_Lens_2",
    "Rally_Auxiliary_Lens_3",
    "Rally_Auxiliary_Lens_4"
  ],
  "Rally_Pod_Nut_Retainer": [
    "Rally_Pod_Nut_Retainer_-25",
    "Rally_Pod_Nut_Retainer_25"
  ]
};
const exteriorManifests={};
async function selectAssembly(name){
 if(!['track','formula','rally','retro','cybertruck','kart'].includes(name))name='track';
 document.querySelectorAll('[data-assembly]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.assembly===name)));
 const manifest=exteriorManifests[name]||(exteriorManifests[name]=await fetch(`./assets/${name}-exterior-only.json?v=parts-list-45`).then(r=>{if(!r.ok)throw Error('Exterior file list unavailable');return r.json();}));
 window.setDownloadModel?.(name);
 const title=manifest.title==='Retro'?'Retro GT':manifest.title;
 document.querySelector('#assembly-name').textContent=title;
 document.querySelector('#assembly-description').textContent=name==='kart'?'Join the body halves, then glue the cockpit tray from underneath with the shallow end toward the windshield. Use the full-size SVG in the Clear folder to cut the 1 mm windshield insert.':name==='track'?'Two body halves, four headlight pieces, two rear-light inserts and four window inserts. Exterior only; no mounting blocks.':'Exterior shell modules and visible lamp pieces only. Chassis and mounting parts are omitted.';
 document.querySelector('#assembly-part-count').textContent=manifest.parts.length;
 document.querySelector('#assembly-span').textContent=Math.max(...manifest.parts.flatMap(p=>p.size_mm)).toFixed(1)+' mm';
 document.querySelector('#assembly-kit').href=`./assets/${name[0].toUpperCase()+name.slice(1)}_Exterior_Only.zip?v=print-45`;
 document.querySelector('#assembly-full-kit').href=`./assets/${name[0].toUpperCase()+name.slice(1)}_Shell_Chassis.zip?v=print-45`;
 const rows=[];
 for(const p of manifest.parts){
  const group=Object.entries(printGroups).find(([,parts])=>parts.includes(p.name));
  if(group && group[1][0]!==p.name)continue;
  const base=group?group[0]:p.name;
  const count=group?group[1].length:1;
  const label=base.replace(/^[^_]+_/, '').replaceAll('_',' ')+(count>1?' &times;'+count:'');
  const links=['step','stl'].map(format=>{
   const flat=format==='stl' && name==='kart' && (base.includes('_Lamp_')||base==='Kart_Logo_Badge');
   const path=flat?base+'_Print_Flat.stl':'parts/'+name+'/'+encodeURIComponent(p[format].split('/').pop());
   const file=group?base+(flat?'_Print_Flat':'')+'_x'+count+'.'+format:path.split('/').pop();
   return `<a class="part-file" href="./assets/${path}?v=print-45" download="${file}" title="${file}" aria-label="${label} ${format.toUpperCase()}">${format.toUpperCase()} <svg aria-hidden="true"><use href="#download"/></svg></a>`;
  }).join('');
  rows.push(`<tr><th scope="row">${label}</th><td class="part-dimensions">${p.size_mm.map(n=>n.toFixed(1)).join(' &times; ')}</td><td><div class="part-files">${links}</div></td></tr>`);
 }
 document.querySelector('#assembly-parts').innerHTML=rows.join('');
}
document.querySelectorAll('[data-assembly]').forEach(b=>b.addEventListener('click',()=>selectAssembly(b.dataset.assembly).catch(()=>{document.querySelector('#assembly-description').textContent='The exterior file list could not load. Reload the page or use the ZIP download.';})));
