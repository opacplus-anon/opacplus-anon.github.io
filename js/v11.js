/* Current-section navigation and a user-controlled architecture annotation. */
(()=>{
 'use strict';
 const nav=document.querySelector('nav.sec'),bar=nav.querySelector('.scroll'),select=document.getElementById('jump');
 const links=[...bar.querySelectorAll('a[href^="#"]')];
 const entries=links.map(a=>({a,section:document.getElementById(a.hash.slice(1))})).filter(x=>x.section);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let current=null,pending=false;
 function spy(){
  pending=false;
  const line=nav.getBoundingClientRect().height+42;
  const visible=entries.filter(({section})=>section.getClientRects().length&&section.getBoundingClientRect().height>0);
  const passed=visible.filter(({section})=>section.getBoundingClientRect().top<=line);
  // Choose the last visible section above the reading line, rather than a hidden panel's zero rectangle.
  const atBottom=scrollY+innerHeight>=document.documentElement.scrollHeight-4;
  const next=atBottom?visible.at(-1)?.a:passed.at(-1)?.a;
  if(select&&select.value!==(next?.hash||''))select.value=next?.hash||'';
  if(next===current)return;
  current=next;
  for(const a of links){if(a===next)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}
  if(next&&bar.clientWidth){
   const ar=next.getBoundingClientRect(),br=bar.getBoundingClientRect();
   if(ar.left<br.left+8||ar.right>br.right-8)bar.scrollTo({left:bar.scrollLeft+ar.left-br.left-(bar.clientWidth-ar.width)/2,behavior:reduce?'auto':'smooth'});
  }
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(spy)}}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 addEventListener('load',queue);addEventListener('hashchange',queue);
 document.addEventListener('click',queue);document.addEventListener('toggle',queue,true);
 // Observe visibility changes from both compact/full mode and individual tabs.
 if('MutationObserver' in window)new MutationObserver(queue).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','open']});
 if(document.fonts?.ready)document.fonts.ready.then(queue);
 queue();
 const btn=document.getElementById('arch-toggle'),marks=document.querySelector('.arch-marks'),legend=document.getElementById('arch-legend');
 if(btn&&marks&&legend){
  btn.hidden=false;
  btn.addEventListener('click',()=>{
   const on=btn.getAttribute('aria-pressed')!=='true';
   btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'Hide highlights':'Highlight OpAC+ additions';
   marks.hidden=legend.hidden=!on;
  });
 }
})();
