const partNames={
  "Cybertruck_Body_Front": "Front Body",
  "Cybertruck_Body_Rear": "Rear Body",
  "Cybertruck_Front_Bumper": "Front Bumper",
  "Cybertruck_Front_Light_Bar": "Front Light Bar",
  "Cybertruck_Front_Light_Retainer": "Front Light Retainer",
  "Cybertruck_Front_Lower_Lamp": "Lower Light",
  "Cybertruck_Front_Lower_Lamp_L": "Lower Light L",
  "Cybertruck_Front_Lower_Lamp_R": "Lower Light R",
  "Cybertruck_Rear_Bumper": "Rear Bumper",
  "Cybertruck_Rear_Light_Bar": "Rear Light Bar",
  "Cybertruck_Side_Window_L": "Side Window L",
  "Cybertruck_Side_Window_R": "Side Window R",
  "Cybertruck_Windscreen": "Windscreen",
  "Formula_Front_Module": "Front Body",
  "Formula_Middle_Module": "Middle Body",
  "Formula_Rear_Module": "Rear Body",
  "Kart_Body_Front": "Front Body",
  "Kart_Body_Rear": "Rear Body",
  "Kart_Cockpit_Tray": "Cockpit Tray",
  "Kart_Front_Bumper": "Front Bumper",
  "Kart_Front_Fender_L": "Front Fender L",
  "Kart_Front_Fender_R": "Front Fender R",
  "Kart_Front_Lamp_Housing": "Headlight",
  "Kart_Front_Lamp_Lens": "Headlight Lens",
  "Kart_Hood_Stripe": "Hood Stripe",
  "Kart_Logo_Badge": "Badge",
  "Kart_Rear_Fender": "Rear Fender",
  "Kart_Rear_Lamp_Housing": "Taillight",
  "Kart_Rear_Lamp_Lens": "Taillight Lens",
  "Kart_Windscreen_Frame": "Windscreen Frame",
  "Kart_Windscreen_Insert": "Windscreen",
  "MEV_Exterior_Front_L_FRAME_READY": "Front Body L",
  "MEV_Exterior_Front_R_FRAME_READY": "Front Body R",
  "MEV_Exterior_Hood_L_FRAME_READY": "Hood L",
  "MEV_Exterior_Hood_R_FRAME_READY": "Hood R",
  "MEV_Exterior_Intake_FRAME_READY": "Intake",
  "MEV_Exterior_Middle_L_FRAME_READY": "Middle Body L",
  "MEV_Exterior_Middle_R_FRAME_READY": "Middle Body R",
  "MEV_Exterior_Rear_L_FRAME_READY": "Rear Body L",
  "MEV_Exterior_Rear_R_FRAME_READY": "Rear Body R",
  "MEV_Exterior_Wing_L_FRAME_READY": "Wing L",
  "MEV_Exterior_Wing_R_FRAME_READY": "Wing R",
  "MEV_Front_Bumper_L_FRAME_READY": "Front Bumper L",
  "MEV_Front_Bumper_R_FRAME_READY": "Front Bumper R",
  "MEV_Rear_Bumper_L_FRAME_READY": "Rear Bumper L",
  "MEV_Rear_Bumper_R_FRAME_READY": "Rear Bumper R",
  "Rally_Auxiliary_Lens": "Aux Lens",
  "Rally_Auxiliary_Pod": "Aux Pod",
  "Rally_Body_Front": "Front Body",
  "Rally_Body_Rear": "Rear Body",
  "Rally_Grille": "Grille",
  "Rally_Lamp-55": "Headlight R",
  "Rally_Lamp55": "Headlight L",
  "Rally_LampLens-55": "Headlight Lens R",
  "Rally_LampLens55": "Headlight Lens L",
  "Rally_Pod_Nut_Retainer": "Nut Clip",
  "Rally_RearGlass": "Rear Window",
  "Rally_SideL": "Side Window L",
  "Rally_SideR": "Side Window R",
  "Rally_Taillight-53": "Taillight R",
  "Rally_Taillight53": "Taillight L",
  "Rally_Taillight_Bezel_L": "Taillight Bezel L",
  "Rally_Taillight_Bezel_R": "Taillight Bezel R",
  "Rally_Windscreen": "Windscreen",
  "Retro_Front_Module": "Front Body",
  "Retro_Headlamp_Housing_L": "Headlight L",
  "Retro_Headlamp_Housing_R": "Headlight R",
  "Retro_Headlamp_Lens": "Headlight Lens",
  "Retro_Middle_Module": "Middle Body",
  "Retro_Rear_Module": "Rear Body",
  "Track_Front_Module": "Front Body",
  "Track_Headlamp_Housing_L": "Headlight L",
  "Track_Headlamp_Housing_R": "Headlight R",
  "Track_Headlamp_Lens_L": "Headlight Lens L",
  "Track_Headlamp_Lens_R": "Headlight Lens R",
  "Track_Rear_Light_L_Insert": "Taillight L",
  "Track_Rear_Light_R_Insert": "Taillight R",
  "Track_Rear_Module": "Rear Body",
  "Track_Rear_Window_Rear_Insert": "Rear Window",
  "Track_Side_Window_L_Insert": "Side Window L",
  "Track_Side_Window_R_Insert": "Side Window R",
  "Track_Windscreen_Front_Insert": "Windscreen"
};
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
 const manifest=exteriorManifests[name]||(exteriorManifests[name]=await fetch(`./assets/${name}-exterior-only.json?v=windows-48`).then(r=>{if(!r.ok)throw Error('Exterior file list unavailable');return r.json();}));
 window.setDownloadModel?.(name);
 const title=manifest.title==='Retro'?'Retro GT':manifest.title;
 document.querySelector('#assembly-name').textContent=title;
 document.querySelector('#assembly-description').textContent=name==='kart'?'Join the body halves, then glue the cockpit tray from underneath with the shallow end toward the windshield. Use the full-size SVG in the Clear folder to cut the 1 mm windshield insert.':name==='track'?'Two body halves, four headlight pieces, two rear-light inserts and four window inserts. Exterior only; no mounting blocks.':'Exterior shell modules and visible lamp pieces only. Chassis and mounting parts are omitted.';
 document.querySelector('#assembly-part-count').textContent=manifest.parts.length;
 document.querySelector('#assembly-span').textContent=Math.max(...manifest.parts.flatMap(p=>p.size_mm)).toFixed(1)+' mm';
 document.querySelector('#assembly-kit').href=`./assets/${name[0].toUpperCase()+name.slice(1)}_Exterior_Only.zip?v=windows-48`;
 document.querySelector('#assembly-full-kit').href=`./assets/${name[0].toUpperCase()+name.slice(1)}_Shell_Chassis.zip?v=windows-48`;
 const kitName=name==='retro'?'Retro GT':name[0].toUpperCase()+name.slice(1);
 document.querySelector('#assembly-kit').download=kitName+' Shell.zip';
 document.querySelector('#assembly-full-kit').download=kitName+' Full Car.zip';
 const rows=[];
 for(const p of manifest.parts){
  const group=Object.entries(printGroups).find(([,parts])=>parts.includes(p.name));
  if(group && group[1][0]!==p.name)continue;
  const base=group?group[0]:p.name;
  const count=group?group[1].length:1;
  const simpleName=partNames[base] || base.replace(/^[^_]+_/, '').replaceAll('_',' ');
  const label=simpleName+(count>1?' &times;'+count:'');
  const links=['step','stl'].map(format=>{
   const flat=format==='stl' && name==='kart' && (base.includes('_Lamp_')||base==='Kart_Logo_Badge');
   const path=flat?base+'_Print_Flat.stl':'parts/'+name+'/'+encodeURIComponent(p[format].split('/').pop());
   const file=simpleName+(count>1?' x'+count:'')+'.'+format;
   return `<a class="part-file" href="./assets/${path}?v=windows-48" download="${file}" title="${file}" aria-label="${label} ${format.toUpperCase()}">${format.toUpperCase()} <svg aria-hidden="true"><use href="#download"/></svg></a>`;
  }).join('');
  rows.push(`<tr><th scope="row">${label}</th><td class="part-dimensions">${p.size_mm.map(n=>n.toFixed(1)).join(' &times; ')}</td><td><div class="part-files">${links}</div></td></tr>`);
 }
 document.querySelector('#assembly-parts').innerHTML=rows.join('');
}
document.querySelectorAll('[data-assembly]').forEach(b=>b.addEventListener('click',()=>selectAssembly(b.dataset.assembly).catch(()=>{document.querySelector('#assembly-description').textContent='The exterior file list could not load. Reload the page or use the ZIP download.';})));
