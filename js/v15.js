/* One-shot annotations on the architecture image; timeline refers only to
   approximate visual timestamps in the bundled 35.5 s, 4× video. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const figure=$('architecture'),image=figure?.querySelector('img');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let observer=null,armed=false,shown=false,visible=false,cycle=0;
 function reveal(){
  if(!armed||shown||!visible||!image.complete||!image.naturalWidth)return;
  shown=true;observer?.disconnect();observer=null;
  // A rendered unmarked diagram is visible before the first delayed outline.
  const token=cycle;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(token!==cycle)return;
   figure.classList.remove('arch-pending');
   figure.classList.add('arch-running');
  }));
 }
 function arm(){
  if(!figure||!image)return;
  cycle++;observer?.disconnect();observer=null;shown=false;visible=false;armed=false;
  figure.classList.remove('arch-pending','arch-running');
  if(reduce.matches)return; // Static highlighted figure for reduced motion.
  armed=true;figure.classList.add('arch-pending');
  if('IntersectionObserver' in window){
   observer=new IntersectionObserver(es=>{for(const e of es)if(e.target===image){visible=e.isIntersecting&&e.intersectionRatio>=.18;reveal()}},{threshold:.18});
   observer.observe(image);
  }else{visible=true;reveal();}
 }
 if(figure&&image){
  image.addEventListener('load',reveal);
  image.addEventListener('error',()=>{observer?.disconnect();figure.classList.remove('arch-pending')});
  arm();
  // A real new page load resets naturally. A back/forward-cache restoration
  // is also a re-entry; ordinary scrolling and tab switching do not reset.
  addEventListener('pageshow',e=>{if(e.persisted)arm()});
  reduce.addEventListener?.('change',()=>{if(reduce.matches){observer?.disconnect();cycle++;armed=false;figure.classList.remove('arch-pending','arch-running')}});
 }

 const video=$('threebox-video'),track=$('timeline-track'),head=$('timeline-playhead');
 if(!video||!track||!head)return;
 const total=35.5;
 const spans=[
  [0,7.1,'TRACK'],[7.1,10,'REACTIVE'],[10,12.12,'TRACK'],
  [12.12,14.2,'REACTIVE'],[14.2,15.1,'TRACK'],[15.1,16,'STITCH'],
  [16,18,'TRACK'],[18,22,'REACTIVE'],[22,24,'TRACK'],[24,26,'REACTIVE'],
  [26,27,'REPLAN','Width'],[27,28,'TRACK'],[28,29,'REPLAN','Goal'],[29,30,'TRACK'],[30,34,'REACTIVE'],[34,35.5,'TRACK']
 ];
 const format=t=>{
  const rounded=Math.round(t*10)/10,m=Math.floor(rounded/60),s=rounded-m*60;
  const v=Number.isInteger(s)?String(s).padStart(2,'0'):s.toFixed(1).padStart(4,'0');
  return m+':'+v;
 };
 const buttons=spans.map(([a,b,mode,reason])=>{
  const label=reason?mode+' · '+reason:mode;
  const button=document.createElement('button');
  button.type='button';button.dataset.mode=mode;button.style.setProperty('--seg',String(b-a));
  button.title=label+' · approx. '+format(a)+'–'+format(b);
  button.setAttribute('aria-label',button.title);
  button.addEventListener('click',()=>seek(a,label+' · '+format(a)));
  track.append(button);return button;
 });
 const chapters=[...document.querySelectorAll('#timeline-chapters [data-timeline-seek]')];
 for(const button of chapters){button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>seek(Number(button.dataset.timelineSeek),button.querySelector('strong').textContent))}
 let pendingSeek=null,lastMode=-1,lastChapter=-1;
 const status=$('chapter-status'),clock=$('timeline-clock'),box=$('timeline-box'),modeLabel=$('timeline-mode');
 function seek(t,label){
  const target=Math.min(total-.01,Math.max(0,t));
  status.textContent='Jumped to '+label+' · approximate video time.';
  if(video.readyState>=1){pendingSeek=null;video.currentTime=target;}else{pendingSeek=target;try{video.currentTime=target}catch(_){}}
  update(target);
  video.play().catch(()=>{status.textContent='Selected '+label+'. Press play on the video if playback does not start.'});
 }
 function update(time=video.currentTime){
  const t=Math.min(total,Math.max(0,Number(time)||0));
  head.style.left=(100*t/total).toFixed(3)+'%';
  clock.textContent=format(t)+' / '+format(total);
  box.textContent=t>=22?'Box 3':t>=10?'Box 2':'Box 1';
  let index=spans.findIndex(([a,b])=>t>=a&&t<b);if(index<0)index=spans.length-1;
  if(lastMode!==index){
   const [, , mode, reason]=spans[index];
   modeLabel.textContent=reason?mode+' · '+reason:mode;modeLabel.dataset.mode=mode;
   buttons.forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','time');else b.removeAttribute('aria-current')});
   lastMode=index;
  }
  let chapter=0;
  for(let i=0;i<chapters.length;i++)if(t>=Number(chapters[i].dataset.timelineSeek))chapter=i;
  if(chapter!==lastChapter){chapters.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chapter)));lastChapter=chapter}
 }
 video.addEventListener('loadedmetadata',()=>{if(pendingSeek!==null){video.currentTime=Math.min(pendingSeek,video.duration||total);pendingSeek=null;}update()});
 for(const event of ['timeupdate','seeking','seeked','play','pause','ended'])video.addEventListener(event,()=>update());
 update(0);
})();
