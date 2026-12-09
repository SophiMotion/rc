// Download scope is independent of the displayed preview mode.
const designDownloads={
 original:{shell:'Original_Shell.zip',full:'Original_Shell_Chassis.zip'},
 track:{shell:'Track_Exterior_Only.zip',full:'Track_Shell_Chassis.zip'},
 formula:{shell:'Formula_Exterior_Only.zip',full:'Formula_Shell_Chassis.zip'},
 rally:{shell:'Rally_Exterior_Only.zip',full:'Rally_Shell_Chassis.zip'},
 retro:{shell:'Retro_Exterior_Only.zip',full:'Retro_Shell_Chassis.zip'},
 cybertruck:{shell:'Cybertruck_Exterior_Only.zip',full:'Cybertruck_Shell_Chassis.zip'}
};
let downloadModel=document.body.dataset.design||'track';
window.setDownloadModel=function(name){
 if(!designDownloads[name])return;
 downloadModel=name;
 const scope=document.querySelector('#download-content').value;
 const link=document.querySelector('.header-download');
 link.href='./assets/'+designDownloads[name][scope]+'?v=downloads-1';
 link.querySelector('span').textContent='Download ZIP';
 link.setAttribute('aria-label',scope==='full'?'Download shell + chassis':'Download shell');
 document.querySelector('#download-design').textContent=name==='retro'?'Retro GT':name[0].toUpperCase()+name.slice(1);
};
document.querySelector('#download-content').addEventListener('change',()=>window.setDownloadModel(downloadModel));
window.setDownloadModel(downloadModel);
