/* Edited and original-speed footage are separate encodes; never retime either. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id), base='media/hardware_ablations/';
 const catalog=[
 ['1','Full OpAC+','opacplus',44.47,113.40],['2','Constant contact force','constantForce',43.70,111.13],['3','No force component','noForce',16,16],['4','Cartesian impedance · faster trial','impedance_1',18.93,18.93],['5','Cartesian impedance · intermediate trial','impedance_2',32.83,78.47],['6','Cartesian impedance · slower trial','impedance_3',45.07,115.30]
 ].map(([id,title,file,edited,real])=>({id,title,file,edited,real}));
 let real=false;
 const byId=id=>catalog.find(x=>x.id===id), featured=catalog.map(d=>$('video-hw'+d.id));
 const originalSpeeds=new Map(catalog.map(d=>[d.id,document.querySelector(`[data-hw-speed="${d.id}"]`).textContent.trim()]));
 const l=$('hw-left'),r=$('hw-right'),grid=$('hw-custom-grid');
 window.opacHardwarePair=new Set();
 function path(d){return base+'hw_'+d.file+(real&&d.real!==d.edited?'_realtime':'')+'.mp4';}
 function duration(d){return (real?d.real:d.edited).toFixed(1)+' s '+(real||d.real===d.edited?'real time':'edited');}
 function speed(d){return real||d.real===d.edited?'1× throughout':originalSpeeds.get(d.id);}
 function stopAll(){document.querySelectorAll('#hardware-ablations video').forEach(v=>v.pause());window.opacHardwarePair.clear();}
 function updateVideo(v,d){const src=v.querySelector('source');if(src.getAttribute('src')!==path(d)){v.pause();src.setAttribute('src',path(d));v.querySelector('a')?.setAttribute('href',path(d));v.load();}v.playbackRate=1;}
 function updateFeatured(){for(const d of catalog){updateVideo(featured[Number(d.id)-1],d);document.querySelector(`[data-hw-duration="${d.id}"]`).textContent=duration(d);document.querySelector(`[data-hw-speed="${d.id}"]`).textContent=speed(d);}}
 for(const d of catalog) for(const select of [l,r]){const o=document.createElement('option');o.value=d.id;o.textContent=d.title;select.append(o);}
 l.value='1';r.value='2';
 function customCard(id,side){const d=byId(id),card=$('hardware-hw'+id).cloneNode(true);card.removeAttribute('id');const v=card.querySelector('video');v.id='custom-hw-'+side;v.removeAttribute('data-hw-id');card.querySelector('[data-hw-duration]').removeAttribute('data-hw-duration');card.querySelector('[data-hw-speed]').removeAttribute('data-hw-speed');card.querySelector('.hardware-meta span:last-child').textContent=duration(d);card.querySelector('.hardware-speed').textContent=speed(d);updateVideo(v,d);return card;}
 function refresh(){stopAll();grid.replaceChildren(customCard(l.value,'left'),customCard(r.value,'right'));$('hw-custom-status').textContent='Both recordings start together; physical phases are not synchronized.';}
 function setMode(value){stopAll();real=value;$('hw-edited').setAttribute('aria-pressed',String(!real));$('hw-real').setAttribute('aria-pressed',String(real));updateFeatured();refresh();$('hw-pair-status').textContent='Selected '+(real?'real-time':'edited')+' footage. Start both from the beginning.';}
 $('hw-edited').addEventListener('click',()=>setMode(false));$('hw-real').addEventListener('click',()=>setMode(true));
 l.addEventListener('change',refresh);r.addEventListener('change',refresh);
 document.querySelectorAll('[data-hw-preset]').forEach(b=>b.addEventListener('click',()=>{[l.value,r.value]=b.dataset.hwPreset.split(',');refresh();}));
 function playPair(vs,status){stopAll();window.opacHardwarePair=new Set(vs);for(const v of vs){v.playbackRate=1;try{v.currentTime=0}catch(e){}}status.textContent='Starting together; physical phases are not synchronized.';Promise.allSettled(vs.map(v=>v.play())).then(results=>{if(results.some(x=>x.status==='rejected')){vs.forEach(v=>v.pause());window.opacHardwarePair.clear();status.textContent='Unable to start both videos. Use individual player controls.';}});}
 function bind(play,pause,status,vs){$(play).addEventListener('click',()=>playPair(vs(),$(status)));$(pause).addEventListener('click',()=>{vs().forEach(v=>v.pause());window.opacHardwarePair.clear();$(status).textContent='Both recordings paused.';});}
 bind('hw-pair-play','hw-pair-pause','hw-pair-status',()=>featured.slice(0,2));
 bind('hw-custom-play','hw-custom-pause','hw-custom-status',()=>[...grid.querySelectorAll('video')]);
 $('hardware-explorer').addEventListener('toggle',()=>{if(!$('hardware-explorer').open)grid.querySelectorAll('video').forEach(v=>v.pause());});
 updateFeatured();refresh();
})();
