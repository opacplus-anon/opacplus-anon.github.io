/* v3 recording explorer. Files are resolved relative to the project root.
   HEAD checks only for availability; video bytes are requested on playback. */
(() => {
 'use strict';
 const catalog=window.opacVideoCatalog;
 const $=id=>document.getElementById(id);
 const outcomes={P:'Pass',T:'Excess tilt',M:'Goal miss',D:'Contact loss',NL:'No lift','P†':'Pass; later drop'};
 const states=new Map(), cards=new Map();
 let pairAllowed=new Set();
 const add=(tag,parent,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;if(parent)parent.append(node);return node;};
 const all=[...catalog.planning,...catalog.ablations];
 const available=()=>location.protocol==='http:'||location.protocol==='https:';
 function counts(){for(const [list,id] of [[catalog.planning,'planning-count'],[catalog.ablations,'ablation-count']]){const ready=list.filter(d=>states.get(d.id)?.availability==='ready').length;const known=list.filter(d=>['ready','missing','error'].includes(states.get(d.id)?.availability)).length;$(id).textContent=known===list.length?`${ready} / ${list.length} recordings available`:ready?`${ready} available · ${list.length} recordings`:`${list.length} recordings`;}}
 function state(d,availability){const s=states.get(d.id);s.availability=availability;const c=cards.get(d.id);if(c){const ready=availability==='ready';c.status.textContent=ready?'':availability==='missing'?'Recording not found':availability==='error'?'Unable to play recording':'Checking recording…';c.status.hidden=ready;c.open.textContent=ready?'▶  Play recording':'Retry recording';c.ph.classList.toggle('unavailable',!ready);}counts();}
 function fact(parent,label,value){const item=add('div',parent);add('span',item,'',label);add('b',item,'',value);}
 function makeCard(d,parent){
  const el=add('article',parent,'record-card');el.dataset.clipId=d.id;
  const media=add('div',el,'record-media');const ph=add('div',media,'record-placeholder');
  ph.classList.add('has-poster');
  const poster=add('img',ph,'record-poster');poster.src=d.poster;poster.alt='';poster.loading='lazy';poster.decoding='async';poster.width=640;poster.height=360;
  poster.addEventListener('error',()=>{poster.hidden=true;ph.classList.add('no-poster');});
  const duration=add('span',ph,'record-duration',d.duration.toFixed(1)+' s · 1× playback');
  const status=add('strong',ph,'record-status','');status.hidden=true;status.setAttribute('aria-live','polite');
  const open=add('button',ph,'record-open','▶  Play recording');open.type='button';open.setAttribute('aria-label','Play recording: '+(d.kind==='planning'?d.id+' '+d.title:d.method+' '+d.width+' cm'));
  const body=add('div',el,'record-body');const title=add('div',body,'record-title');
  if(d.kind==='planning'){
   const name=d.id==='T4'?'Reverse transport':d.description;
   add('h4',title,'',`${d.id} · ${name}`);
   add('p',body,'',`${d.start} → ${d.goal} m${d.id==='T2'?', about +90° about world x':''}`);
  }else{
   add('span',title,'record-id',`${d.method} · ${d.width} cm`);add('h4',title,'',d.title);add('p',body,'',d.description);
  }
  if(d.kind==='ablation'){
   add('div',body,'record-benchmark','Original quantitative benchmark');
   const facts=add('div',body,'record-facts');
   fact(facts,'Transport / hold',outcomes[d.outcome]);
   fact(facts,'Force RMSE',d.force===null?'Not comparable':d.force+' N');
  }
  // Nominal task geometry is consolidated in the shared disclosure below the four clips.
  let details=null;
  if(d.kind==='ablation'){
   details=add('details',body,'v7-card-details');add('summary',details,'','Run details and filename');
   if(d.goal||d.tilt||(d.width===30&&['V1','V6'].includes(d.method))){
    const facts=add('div',details,'record-facts');
    if(d.goal)fact(facts,'Goal error',d.goal+' mm');
    if(d.tilt)fact(facts,'Residual tilt',d.tilt+'°');
    if(d.width===30&&['V1','V6'].includes(d.method))fact(facts,'Min. joint margin',d.method==='V1'?'0.142 rad':'0.010 rad');
   }
   add('p',details,'record-note',d.note);add('p',details,'','Demo platform: '+d.platform+' m · collisions enabled');
   const file=add('div',details,'record-filename');add('span',file,'','Recording filename: ');add('code',file,'',d.path);
  }
  cards.set(d.id,{el,media,ph,status,open,details});states.set(d.id,{availability:'ready',video:null,checked:false});
  open.addEventListener('click',()=>{pairAllowed.clear();if(d.kind==='planning'){const v=mountLoop(d);v.controls=true;v.play().catch(()=>{});}else start(d).catch(()=>{});});
  ph.addEventListener('click',e=>{if(!open.contains(e.target)&&!open.disabled)open.click();});
  if(d.kind==='planning'){mountLoop(d);media.append(duration);}
  return el;
 }
 function mountLoop(d){
  const s=states.get(d.id),c=cards.get(d.id);
  if(s.video)return s.video;
  const v=add('video',c.media,'nominal-loop');
  v.loop=true;v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='none';v.poster=d.poster;
  v.setAttribute('data-auto','');v.setAttribute('aria-label',d.id+' '+d.title+' looping recording');
  v.dataset.v3clip=d.id;s.video=v;c.ph.hidden=true;
  v.addEventListener('loadeddata',()=>state(d,'ready'));
  v.addEventListener('error',()=>{window.opacUnregisterLoop?.(v);v.remove();s.video=null;c.ph.hidden=false;state(d,'error');});
  v.src=d.path;
  if(window.opacRegisterLoop)window.opacRegisterLoop(v);else v.controls=true;
  return v;
 }
 async function check(d){const s=states.get(d.id);if(s.checked||!available())return;s.checked=true;try{const res=await fetch(d.path,{method:'HEAD',cache:'no-store'});const type=res.headers.get('content-type')||'';if(s.availability==='ready'&&s.video)return;state(d,res.ok&&!type.includes('text/html')?'ready':'missing');}catch(e){/* file may be accessible through video even if HEAD is blocked */}}
 function ensure(d){const s=states.get(d.id);if(s.video)return s.video;const c=cards.get(d.id);const v=add('video',c.media);v.controls=true;v.muted=true;v.playsInline=true;v.preload='none';v.poster=d.poster;v.setAttribute('aria-label',`${d.id} ${d.title} recording`);v.dataset.v3clip=d.id;v.hidden=true;s.video=v;
  v.addEventListener('loadeddata',()=>{v.hidden=false;c.ph.hidden=true;state(d,'ready');c.open.disabled=false;});
  v.addEventListener('error',()=>{v.hidden=true;c.ph.hidden=false;c.open.disabled=false;s.video=null;v.remove();state(d,available()&&s.availability==='missing'?'missing':'error');if(pairAllowed.has(v)){$('pair-status').textContent='One recording could not be loaded. Check the filenames and try again.';pairAllowed.forEach(x=>x.pause());pairAllowed.clear();}});
  v.src=d.path;return v;
 }
 function start(d,reset=false){const c=cards.get(d.id),v=ensure(d);c.open.disabled=true;c.status.textContent='Opening recording…';c.status.hidden=false;if(reset)try{v.currentTime=0}catch(e){}return v.play().then(()=>{c.open.disabled=false;}).catch(e=>{c.open.disabled=false;if(v.error)return;if(e.name!=='AbortError'){c.status.textContent='Press play or try again.';c.status.hidden=false;v.hidden=false;c.ph.hidden=true;}});}
 // Preserve v2's one-at-a-time policy, except for an explicit two-video comparison.
 document.addEventListener('play',e=>{const v=e.target;if(!(v instanceof HTMLVideoElement)||v.hasAttribute('data-auto'))return;const hwPair=window.opacHardwarePair; if(!hwPair?.has(v))hwPair?.clear();if(!pairAllowed.has(v))pairAllowed.clear();for(const other of document.querySelectorAll('video:not([data-auto])'))if(other!==v&&!(pairAllowed.has(v)&&pairAllowed.has(other))&&!(hwPair?.has(v)&&hwPair?.has(other)))other.pause();},true);
 catalog.planning.forEach(d=>makeCard(d,$('planning-clips')));
 // Build the ablation cards once, but attach only the two selected recordings.
 // Detached cards retain their metadata and video state without taking up any layout space.
 catalog.ablations.forEach(d=>makeCard(d,null));
 // Include detached run disclosures in the existing full-technical-view toggle.
 window.opacAblationDetails=()=>catalog.ablations.map(d=>cards.get(d.id).details);
 const presets=[
  ['nominal','20 cm controllers',d=>d.width===20,'Every principal controller variant under the nominal object geometry.',['20-V1','20-V6']],
  ['robustness','Width robustness',d=>d.method==='V1','Same nominal OpAC+ reference across all five actual widths (−50% to +50%).',['10-V1','30-V1']],
  ['force','Force feedback',d=>['V1','V4','V5'].includes(d.method),'PI feedback, constant force and no explicit force term; V5 at 20, 25 and 30 cm shows three distinct outcomes.',['20-V1','20-V5']],
  ['cartesian','Cartesian stabilization',d=>[20,30].includes(d.width)&&['V1','V2','V3'].includes(d.method),'Nominal and extreme-width cases reveal the contribution of Cartesian stabilization.',['30-V1','30-V3']],
  ['reference','Cartesian impedance & reference',d=>[20,30].includes(d.width)&&['V1','V6','V7m','V8m'].includes(d.method),'Two reference sources × two execution controllers at the nominal and largest widths; compare full OpAC+ with Cartesian impedance without joint tracking.',['30-V1','30-V6']],
  ['naive','Planning-free alternatives',d=>(d.width===20&&['V1','N1','N2','N3'].includes(d.method))||(d.width===10&&d.method==='N2'),'Goal-point and straight-line alternatives, including a posture objective and a narrow-box contact-loss example.',['20-V1','20-N2']],
  ['small','10 cm cases',d=>d.width===10,'−50% width mismatch.',['10-V1','10-N2']],
  ['wide','30 cm cases',d=>d.width===30,'+50% width mismatch.',['30-V1','30-V5']],
  ['all','All recordings',()=>true,'Complete selected recording library, grouped by object width. Mix any two controller and width combinations.',['20-V1','20-V7m']]
 ].map(([id,label,filter,description,defaults])=>({id,label,description,defaults,entries:catalog.ablations.filter(filter)}));
 const view=$('clip-view'),l=$('pair-left'),r=$('pair-right');
 const leftSlot=$('comparison-left-slot'),rightSlot=$('comparison-right-slot');
 const categoryButtons=new Map(),rememberedPairs=new Map();
 const initialStatus='Start both together for a qualitative comparison; the original captures are not phase-synchronized.';
 let active=presets[0],selection=[...active.defaults];
 const byId=id=>catalog.ablations.find(d=>d.id===id);
 const stopSelection=()=>{pairAllowed.clear();for(const d of catalog.ablations)states.get(d.id).video?.pause();};
 function updateOptions(){
  for(const [s,own,other] of [[l,selection[0],selection[1]],[r,selection[1],selection[0]]]){
   s.replaceChildren();
   // Width groups make even the complete set of 24 clips quick to scan.
   const widths=[...new Set(active.entries.map(d=>d.width))];
   for(const width of widths){
    const parent=widths.length>1?add('optgroup',s):s;
    if(parent!==s)parent.label=width+' cm box';
    for(const d of active.entries.filter(d=>d.width===width)){
     const op=add('option',parent,'',`${d.width} cm · ${d.method} — ${d.title}`);
     op.value=d.id;op.disabled=d.id===other;
    }
   }
   s.value=own;
  }
 }
 function renderPair(){
  stopSelection();
  // Remove both previous cards before inserting the new pair (also handles swapping).
  leftSlot.replaceChildren();rightSlot.replaceChildren();
  const [ld,rd]=selection.map(byId);
  leftSlot.append(cards.get(ld.id).el);rightSlot.append(cards.get(rd.id).el);
  check(ld);check(rd);updateOptions();
  rememberedPairs.set(active.id,[...selection]);
  $('pair-status').textContent=initialStatus;
 }
 function chooseCategory(p){
  active=p;selection=[...(rememberedPairs.get(p.id)||p.defaults)];
  for(const [id,button] of categoryButtons)button.setAttribute('aria-pressed',String(id===active.id));
  $('view-summary').textContent=`${p.entries.length} of 24 recordings in this category`;
  $('view-description').textContent=p.description;
  renderPair();
 }
 for(const p of presets){
  const button=add('button',view,'comparison-category');
  button.type='button';button.dataset.category=p.id;button.setAttribute('aria-pressed','false');
  add('span',button,'category-label',p.label);add('span',button,'category-count',String(p.entries.length));
  button.addEventListener('click',()=>{if(p!==active)chooseCategory(p);});
  categoryButtons.set(p.id,button);
 }
 function changeSide(index,id){
  if(!active.entries.some(d=>d.id===id)||id===selection[index])return;
  // The other selection is disabled in the menu, but preserve a valid pair if a
  // keyboard/browser event supplies it anyway.
  if(id===selection[1-index])selection.reverse();else selection[index]=id;
  renderPair();
 }
 l.addEventListener('change',()=>changeSide(0,l.value));r.addEventListener('change',()=>changeSide(1,r.value));
 $('pair-swap').addEventListener('click',()=>{selection.reverse();renderPair();});
 $('pair-play').addEventListener('click',()=>{
  const ds=selection.map(byId);
  if(ds.some(d=>states.get(d.id).availability==='missing')){$('pair-status').textContent='Both video files must be available for paired playback.';return;}
  const vs=ds.map(ensure);pairAllowed=new Set(vs);
  $('pair-status').textContent='Starting both from their beginning; the original captures are not phase-synchronized.';
  Promise.allSettled(ds.map(d=>start(d,true))).then(()=>{if(vs.some(v=>v.error)&&vs.every(v=>pairAllowed.has(v)))$('pair-status').textContent='One recording could not be loaded.';});
 });
 $('pair-pause').addEventListener('click',()=>{selection.forEach(id=>states.get(id)?.video?.pause());pairAllowed.clear();$('pair-status').textContent='Both recordings paused.';});
 // Check file existence without downloading video data. On file:// use the explicit open button.
 if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){const d=all.find(d=>d.id===e.target.dataset.clipId);if(d)check(d);io.unobserve(e.target);}}),{rootMargin:'200px'});for(const d of catalog.planning)io.observe(cards.get(d.id).el);}else all.forEach(check);
 // Check every slot once when the relevant gallery is reached, keeping the counts accurate.
 if('IntersectionObserver'in window&&available()){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){(e.target.id==='nominal-videos'?catalog.planning:catalog.ablations).forEach(check);io.unobserve(e.target);}}),{rootMargin:'150px'});io.observe($('nominal-videos'));io.observe($('ablation-videos'));}
 counts();chooseCategory(active);
})();
