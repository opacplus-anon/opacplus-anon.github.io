/* Progressive enhancement: native disclosures, nested keyboard-accessible tabs and hash-aware navigation.
   Panels remain visible if JavaScript is unavailable. No assets or experimental data are replaced. */
(() => {
 'use strict';
 const groupNodes=[...document.querySelectorAll('[data-v7-tabs]')];
 const groups=new Map();
 const reading=document.getElementById('v7-reading-toggle');
 let full=false, snapshots=null, printing=false, printState=null;
 const videosIn=node=>node.querySelectorAll('video');
 const stop=node=>{for(const v of videosIn(node))v.pause();};
 function activate(group,index,{focus=false}={}){
   const info=groups.get(group); if(!info)return;
   if(index<0||index>=info.buttons.length)return;
   info.index=index;
   info.buttons.forEach((button,i)=>{
     button.setAttribute('aria-selected',String(i===index));
     button.tabIndex=i===index?0:-1;
   });
   info.panels.forEach((panel,i)=>{
     const hide=!full && i!==index;
     if(hide&&!panel.hidden)stop(panel);
     panel.hidden=hide;
   });
   if(focus)info.buttons[index].focus();
 }
 for(const group of groupNodes){
   const strip=[...group.children].find(e=>e.classList.contains('v7-tabbar'));
   const panels=[...group.children].filter(e=>e.classList.contains('v7-panel'));
   const buttons=[...strip.children];
   groups.set(group,{strip,panels,buttons,index:0});
   buttons.forEach((button,i)=>{
     button.addEventListener('click',()=>activate(group,i));
     button.addEventListener('keydown',ev=>{
       const key=ev.key;
       const next=key==='ArrowRight'?(i+1)%buttons.length:key==='ArrowLeft'?(i+buttons.length-1)%buttons.length:key==='Home'?0:key==='End'?buttons.length-1:null;
       if(next===null)return;
       ev.preventDefault();activate(group,next,{focus:true});
     });
   });
   strip.hidden=false; activate(group,0);
 }
 function resolveHash(hash){
   if(!hash||hash.charAt(0)!=='#')return null;
   try{return document.getElementById(decodeURIComponent(hash.slice(1)));}catch(_){return null;}
 }
 function reveal(target){
   if(!target)return;
   const trail=[];
   for(let el=target;el;el=el.parentElement)trail.unshift(el);
   for(const el of trail){
     if(el.tagName==='DETAILS')el.open=true;
     if(el.classList.contains('v7-panel')){
       const parent=el.parentElement;
       const info=groups.get(parent);
       if(info)activate(parent,info.panels.indexOf(el));
     }
   }
 }
 function jump(hash,scroll){
   const target=resolveHash(hash);if(!target)return;
   reveal(target);
   if(scroll)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
 }
 document.addEventListener('click',event=>{
   const a=event.target.closest?.('a[href^="#"]');
   if(!a||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   // Reveal first so native anchor navigation can scroll to a panel which was hidden.
   jump(a.hash,false);
   if(a.hash===location.hash)jump(a.hash,true);
 });
 window.addEventListener('hashchange',()=>jump(location.hash,true));
 const relevantDetails=()=>[...new Set([...document.querySelectorAll('#results details,#regularization details,#cohn details,#adaptation details,#threebox details,#ablations details,#hardware details,#theory details'),...(window.opacAblationDetails?.()||[])])];
 for(const d of relevantDetails())d.addEventListener('toggle',()=>{if(!d.open)stop(d)});
 function enableFull(){
   if(full)return;
   snapshots=relevantDetails().map(d=>[d,d.open]);full=true;
   document.documentElement.classList.add('v7-full-view');
   for(const [group,info] of groups){info.strip.hidden=true;activate(group,info.index);}
   for(const [d] of snapshots)d.open=true;
   if(reading){reading.setAttribute('aria-pressed','true');reading.textContent='Return to compact view';}
 }
 function disableFull(){
   if(!full)return;
   full=false;document.documentElement.classList.remove('v7-full-view');
   for(const [d,wasOpen] of snapshots||[])d.open=wasOpen;
   for(const [group,info] of groups){info.strip.hidden=false;activate(group,info.index);}
   snapshots=null;
   if(reading){reading.setAttribute('aria-pressed','false');reading.textContent='Show full technical view';}
 }
 if(reading){reading.hidden=false;reading.addEventListener('click',()=>full?disableFull():enableFull());}
 // Printing includes all technical panels and expandable content, then restores the on-screen reading mode.
 window.addEventListener('beforeprint',()=>{if(printing)return;printing=true;printState=full;if(!full)enableFull()});
 window.addEventListener('afterprint',()=>{if(!printing)return;if(!printState)disableFull();printing=false;printState=null;});
 jump(location.hash,Boolean(location.hash));
})();
