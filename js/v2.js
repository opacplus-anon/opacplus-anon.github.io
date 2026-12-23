/* v2 interactions. No framework or backend required. */
(() => {
 const $=id=>document.getElementById(id);
 const root=document.documentElement;
 const themes=['auto','light','dark'];
 let theme='auto';try{theme=localStorage.getItem('opac-theme')||'auto'}catch(e){}if(!themes.includes(theme))theme='auto';
 function applyTheme(){if(theme==='auto')delete root.dataset.theme;else root.dataset.theme=theme;$('themeToggle').textContent='Theme: '+theme[0].toUpperCase()+theme.slice(1);try{localStorage.setItem('opac-theme',theme)}catch(e){}}
 applyTheme();$('themeToggle').addEventListener('click',()=>{theme=themes[(themes.indexOf(theme)+1)%themes.length];applyTheme()});
 const jump=$('jump'); const opt=document.createElement('option');opt.value='';opt.textContent='Jump to section';jump.append(opt);
 document.querySelectorAll('nav.sec .scroll a').forEach(a=>{const o=document.createElement('option');o.value=a.hash;o.textContent=a.textContent;jump.append(o)});jump.addEventListener('change',()=>{if(jump.value)location.hash=jump.value});
 function motion(){const paused=window.opacPauseLoops;$('motionToggle').textContent=paused?'Resume loops':'Pause loops';$('motionToggle').setAttribute('aria-pressed',String(paused));window.opacRefreshLoops?.()}
 motion();$('motionToggle').addEventListener('click',()=>{window.opacPauseLoops=!window.opacPauseLoops;motion()});
 // One manually played video at a time, excluding silent decorative loops.
 // Manual playback policy is centralized in v3.js (supports explicit comparison pairs).
 const labels={hmPlan:'Automated planning',hmStitch:'Trajectory stitching',hmGoal:'Goal replanning',hmWidth:'Width replanning',tAbl:'Controller ablation'};
 const ab=$('tAbl');if(ab)Array.from(ab.rows).forEach(row=>Array.from(row.cells).slice(2).forEach((cell,i)=>{const outcome=cell.querySelector('b').textContent;const rmse=cell.textContent.slice(outcome.length);const b=document.createElement('button');b.type='button';b.className='heat-cell';b.dataset.value=rmse;b.dataset.detail=`${row.cells[0].textContent}, ${[10,15,20,25,30][i]} cm: outcome ${outcome}; transport force RMSE ${rmse==='–'?'not reported':rmse+' N'}`;b.setAttribute('aria-label',b.dataset.detail);b.innerHTML=cell.innerHTML;cell.replaceChildren(b)}));
 for(const [id,label] of Object.entries(labels)){
  const node=$(id);if(!node)continue;const table=node.tagName==='TABLE'?node:node.closest('table');table.setAttribute('aria-label',label+' results');const sc=table.closest('.scroll')||table;
  const tools=document.createElement('div');tools.className='hm-tools';const hint=document.createElement('span');hint.className='small mute';hint.textContent='Select a cell for details.';tools.append(hint);
  const download=document.createElement('button');download.type='button';download.textContent='Download CSV';tools.append(download);sc.before(tools);
  const detail=document.createElement('div');detail.className='hm-detail';detail.setAttribute('aria-live','polite');detail.textContent='No cell selected.';sc.after(detail);
  const buttons=[...table.querySelectorAll('.heat-cell')];buttons.forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{buttons.forEach(o=>o.setAttribute('aria-pressed',String(o===b)));detail.textContent=b.dataset.detail});});
  download.addEventListener('click',()=>{const quote=x=>'"'+String(x).replaceAll('"','""')+'"';const lines=[['Study','Method or task','Condition','Displayed value','Cell detail']];buttons.forEach(b=>{const c=b.closest('td'),r=c.parentElement,head=table.tHead.rows[0].cells[c.cellIndex];lines.push([label,r.cells[0].textContent,head.textContent,b.dataset.value,b.dataset.detail])});const url=URL.createObjectURL(new Blob([lines.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=id+'-website-data.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
  if(id==='hmStitch'){const toggle=document.createElement('button');toggle.type='button';toggle.setAttribute('aria-expanded','false');tools.append(toggle);let full=false;const rows=Array.from(table.tBodies[0].rows);const principal=new Set([0,1,2,3,5]);function show(){rows.forEach((r,i)=>r.hidden=!full&&!principal.has(i));toggle.textContent=full?'Show 5 principal methods':'Show all 12 methods';toggle.setAttribute('aria-expanded',String(full));}toggle.addEventListener('click',()=>{full=!full;show()});show();}
 }
 const v=$('threebox-video');const chapters=[...document.querySelectorAll('[data-seek]')];chapters.forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{const t=Number(b.dataset.seek);function seek(){v.currentTime=Math.min(t,v.duration||t);v.play().catch(()=>{});}$('chapter-status').textContent=`Jumped to ${b.textContent.trim().replace(/(\d)([A-Z])/,'$1 · $2')}. Approximate visual chapter, not logged event time.`;chapters.forEach(o=>o.setAttribute('aria-pressed',String(o===b)));if(v.readyState>=1)seek();else{v.addEventListener('loadedmetadata',seek,{once:true});v.load()}})});
})();
