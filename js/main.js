{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* main video version switch */
const mv=$('mainv'),nar=$('vNar'),sil=$('vSil');
function setV(voice){const t=mv.currentTime||0,play=!mv.paused;mv.querySelector('source').src=voice?'media/opacplus_video_voice.mp4':'media/opacplus_video.mp4';mv.addEventListener('loadedmetadata',()=>{try{mv.currentTime=Math.min(t,mv.duration-0.5)}catch(e){}if(play)mv.play().catch(()=>{})},{once:true});mv.load();nar.setAttribute('aria-pressed',voice);sil.setAttribute('aria-pressed',!voice)}
nar.addEventListener('click',()=>setV(true));sil.addEventListener('click',()=>setV(false));

/* looping clips play only while visible */
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
window.opacPauseLoops=reduce;
const loops=new Set();
const viewable=v=>{const r=v.getBoundingClientRect();return r.height>0&&r.width>0&&r.bottom>0&&r.top<innerHeight&&Math.min(r.bottom,innerHeight)-Math.max(r.top,0)>=.35*r.height};
const playLoop=v=>{if(v.preload==='none')v.preload='auto';v.play().catch(()=>{})};
const io='IntersectionObserver' in window?new IntersectionObserver(es=>{
 for(const e of es){const v=e.target;if(!loops.has(v))continue;
  if(e.isIntersecting&&e.intersectionRatio>=.35&&!window.opacPauseLoops)playLoop(v);else if(!e.isIntersecting||e.intersectionRatio<.35)v.pause();
 }
},{threshold:.35}):null;
window.opacRegisterLoop=v=>{loops.add(v);v.controls=window.opacPauseLoops||!io;if(io)io.observe(v)};
window.opacUnregisterLoop=v=>{loops.delete(v);if(io)io.unobserve(v)};
window.opacRefreshLoops=()=>{for(const v of loops){
 v.controls=window.opacPauseLoops||!io;
 if(window.opacPauseLoops)v.pause();else if(io&&viewable(v))playLoop(v);
}};
document.querySelectorAll('video[data-auto]').forEach(window.opacRegisterLoop);

/* heatmap */
function heat(el,cols,rows,{max=100,min=0,fmt=v=>v.toFixed(0),tip}={}){
 const head='<thead><tr><th></th>'+cols.map(c=>`<th>${esc(c)}</th>`).join('')+'</tr></thead>';
 const body=rows.map(r=>'<tr><th class="rl" title="'+esc(r.title||r.label)+'">'+esc(r.label)+'</th>'+r.v.map((v,j)=>{const p=Math.round(6+84*Math.max(0,(v-min)/(max-min)));return `<td class="${p>58?'hi':''}" style="background:color-mix(in oklab,var(--seq) ${p}%,var(--bg))" title="${esc(tip?tip(r,j,v):fmt(v))}"><button type="button" class="heat-cell" data-detail="${esc(tip?tip(r,j,v):`${r.label}, ${cols[j]}: ${fmt(v)}`)}" data-value="${esc(fmt(v))}" aria-label="${esc(tip?tip(r,j,v):`${r.label}, ${cols[j]}: ${fmt(v)}`)}">${esc(fmt(v))}</button></td>`}).join('')+'</tr>').join('');
 el.innerHTML=head+'<tbody>'+body+'</tbody>'}
function rowsT(el,data){el.innerHTML=data.map(r=>'<tr>'+r.map((c,i)=>i===0?`<td>${c}</td>`:`<td class="n">${esc(c)}</td>`).join('')+'</tr>').join('')}

/* planning */
const pc=['Task 2D','Task 3D','Task 4D','Goal 2D','Goal 3D','Goal 4D'],nc=[52,96,64,52,96,64];
const pv={T1:[52,87,55,52,94,62],T2:[50,89,59,50,88,60],T3:[50,80,40,50,84,43],T4:[52,94,53,52,96,62]};
heat($('hmPlan'),pc,Object.entries(pv).map(([k,a])=>({label:k,cnt:a,v:a.map((x,j)=>100*x/nc[j])})),{min:50,fmt:v=>v.toFixed(1),tip:(r,j,v)=>`${r.label}, ${pc[j]}: ${r.cnt[j]}/${nc[j]} verified (${v.toFixed(1)}%)`});
const lvC=['color-mix(in oklab,var(--seq) 100%,var(--bg))','color-mix(in oklab,var(--seq) 72%,var(--bg))','color-mix(in oklab,var(--seq) 48%,var(--bg))','color-mix(in oklab,var(--seq) 30%,var(--bg))','color-mix(in oklab,var(--seq) 16%,var(--bg))','var(--orange)'];
const lvN=['L1','L2','L3','L4','L5','Not verified'];
const hs=[['Whole task, 2 changed',[131,41,14,2,16,4]],['Whole task, 3 changed',[179,62,51,18,40,34]],['Whole task, 4 changed',[95,34,37,15,26,49]],['Goal only, 2 changed',[141,41,9,0,13,4]],['Goal only, 3 changed',[230,67,37,1,27,22]],['Goal only, 4 changed',[140,42,27,3,15,29]]];
$('stkPlan').innerHTML=hs.map(([n,a])=>{const t=a.reduce((x,y)=>x+y,0);return `<span>${esc(n)}</span><div class="bar">${a.map((x,i)=>x?`<s style="width:${100*x/t}%;background:${lvC[i]}" title="${lvN[i]}: ${x} of ${t} (${(100*x/t).toFixed(1)}%)"></s>`:'').join('')}</div><span class="n mute">${t}</span>`}).join('');
$('lgPlan').innerHTML=lvN.map((n,i)=>`<span style="--c:${lvC[i]}">${n}</span>`).join('');
rowsT($('diagT'),[['<b>T1</b>','440/465','25','0','465/465'],['<b>T2</b>','435/465','4','26','439/465'],['<b>T3</b>','386/465','17','62','403/465'],['<b>T4</b>','448/465','17','0','465/465'],['<b>Total</b>','1709/1860','63','88','1772/1860']]);

/* stitching */
const sp=['T1→T2','T1→T3','T1→T4','T2→T1','T2→T3','T2→T4','T3→T1','T3→T2','T3→T4','T4→T1','T4→T2','T4→T3'];
const SN={S0:'Cold KTO',S1:'Linear bridge + append',S2:'Optimized bridge + append',S3a:'Warm KTO, linear bridge',S3c:'Warm KTO, Hermite bridge, hard end pin',S3ca:'Warm KTO, Hermite bridge',S4a:'Warm KTO from optimized bridge',S5:'Warm KTO from optimized bridge, soft end cost',S0Full:'Cold KTO, full hierarchy',S3cFull:'Warm KTO, Hermite, end pin, full hierarchy',S3caFull:'Warm KTO, Hermite, full hierarchy',S5Full:'Warm KTO, optimized bridge, soft end, full hierarchy'};
const all8=Array(12).fill(8);
const sd=[['S0',[6,8,8,8,6,6,4,4,8,8,8,8]],['S1',[0,0,8,0,0,0,0,0,0,2,0,4]],['S2',[2,3,0,3,3,0,4,4,4,4,0,4]],['S3a',all8],['S3c',[0,0,8,8,0,8,8,0,8,8,0,0]],['S3ca',all8],['S4a',[8,4,0,4,4,4,4,8,4,4,8,4]],['S5',[8,4,0,4,4,4,4,8,4,4,7,4]],['S0Full',all8],['S3cFull',all8],['S3caFull',all8],['S5Full',all8]];
heat($('hmStitch'),sp,sd.map(([k,a])=>({label:SN[k],title:k,cnt:a,v:a.map(x=>100*x/8)})),{tip:(r,j)=>`${r.label}, ${sp[j]}: ${r.cnt[j]}/8 verified`});
rowsT($('tStitch'),[['S0',82,'519.7','698.0','3.87'],['S1',14,'0.31','0.33','16.41'],['S2',31,'75.7','149.2','7.33'],['S3a',96,'166.1','296.6','1.09'],['S3c',48,'105.5','144.9','0.98'],['S3ca',96,'183.5','281.9','1.14'],['S4a',56,'235.8','379.8','1.07'],['S5',55,'717.0','961.1','1.13'],['S0Full',96,'2329.7','4554.7','2.03'],['S3cFull',96,'255.0','412.6','1.00'],['S3caFull',96,'2074.9','4218.2','1.10'],['S5Full',96,'2184.6','3749.8','1.09']].map(r=>[esc(SN[r[0]]),...r.slice(1)]));
const SD={S0:'New trajectory from the current configuration to the goal, no warm start.',S1:'Stored segments joined by a linear joint-space bridge; no optimization.',S2:'Locally optimized constrained bridge, then appended; route not re-optimized.',S3a:'Linearly joined stored route used only to initialize KTO; terminal joints free.',S3c:'Cubic-Hermite bridge using library velocities; terminal joints hard-pinned to the stored endpoint.',S3ca:'Same Hermite warm start without the terminal pin.',S4a:'Optimized bridge first, then the whole route warm-starts a global KTO.',S5:'As above, with a soft terminal joint cost instead of a pin.',Full:'The same initialization searched over the full Level 1–5 hierarchy.'};
$('vStitch').innerHTML=Object.entries(SD).map(([k,d])=>`<div><b>${esc(SN[k]||'Full variants')}</b> ${esc(d)}</div>`).join('');

/* goal change */
const gc=['Near','Moderate','Large'];
const GN={E1:'Cold KTO',E2:'Warm KTO',E3:'Warm KTO + IK hint',E3b:'Warm KTO + soft end-posture cost',E3d:'Warm KTO + hard end pin',E1Full:'Cold KTO, full hierarchy',E2Full:'Warm KTO, full hierarchy',E3Full:'Warm + IK hint, full hierarchy',E3bFull:'Warm + soft end cost, full hierarchy',E3dFull:'Warm + hard end pin, full hierarchy'};
const gd=[['Reachable by static IK',[83.3,63.3,40.1]],['Solved by any method',[86.1,67.0,47.2]],['E1',[56.7,43.8,30.9]],['E2',[86.1,66.7,46.1]],['E3',[86.1,67.0,46.2]],['E3b',[85.6,66.9,45.9]],['E3d',[71.5,59.7,39.9]],['E1Full',[85.5,65.8,46.1]],['E2Full',[86.1,66.9,46.2]],['E3Full',[86.1,66.9,46.2]],['E3bFull',[85.8,66.8,46.2]],['E3dFull',[71.9,59.8,40.0]]];
heat($('hmGoal'),gc,gd.map(([k,a])=>({label:GN[k]||k,title:k,v:a})),{fmt:v=>v.toFixed(1),tip:(r,j,v)=>`${r.label}, ${gc[j]}: ${v.toFixed(1)}% of 972`});
rowsT($('tGoal'),[['E1',300,'144.7','246.8','6.03'],['E2',448,'51.8','78.7','1.55'],['E3',449,'52.1','84.7','1.73'],['E3b',446,'61.2','77.9','1.76'],['E3d',388,'30.5','39.3','1.77'],['E1Full',448,'701.3','2365.3','6.45'],['E2Full',449,'90.5','126.8','6.16'],['E3Full',449,'92.2','134.9','6.17'],['E3bFull',449,'212.6','303.0','5.89'],['E3dFull',389,'50.5','76.2','5.89']].map(r=>[esc(GN[r[0]]),...r.slice(1)]));
const GD={E1:'New KTO solve to the updated end-effector goals, no warm start.',E2:'The remaining part of the active trajectory, resampled, is the warm start.',E3:'As E2, with an IK solution for the new goal inserted as the last warm-start waypoint (not enforced).',E3b:'Hard Cartesian goal plus a quadratic cost toward an IK-derived end posture.',E3d:'Alignment-consistent IK posture used as warm start and as a hard terminal joint constraint.',Full:'The same initialization searched over the full Level 1–5 hierarchy.'};
$('vGoal').innerHTML=Object.entries(GD).map(([k,d])=>`<div><b>${esc(GN[k]||'Full variants')}</b> ${esc(d)}</div>`).join('');

/* width */
const wc=['5','10','15','20','23','25','27','29','31','33','35','37','39','41','43','45','50','55','60','65'];
const WN={F0:'Cold KTO',F1:'Warm KTO (nominal trajectory)',F2:'Warm KTO + IK end hint',F3:'Warm KTO + hard IK end pin',F4:'Warm KTO + soft IK end cost',F5:'IK continuation, no KTO',F6b:'Multi-IK warm start + KTO',FullCold:'Cold, full hierarchy',FullWarm:'Warm, full hierarchy'};
const four=Array(20).fill(4);
const wd=[['F0',[3,3,3,3,3,3,4,3,2,2,4,2,3,2,3,2,3,2,2,1]],['F1',[4,4,4,4,4,4,4,4,4,4,4,4,3,4,4,4,4,4,4,3]],['F2',[3,3,4,4,4,3,4,4,4,4,4,3,3,4,3,4,3,2,4,3]],['F3',[3,4,3,4,4,3,4,4,4,4,4,3,3,3,3,3,2,2,4,3]],['F4',[2,4,4,4,4,4,4,4,3,4,4,2,3,4,3,4,3,2,4,3]],['F5',[0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],['F6b',[2,4,4,3,4,3,4,3,4,4,4,2,3,4,4,4,4,2,4,3]],['FullCold',four],['FullWarm',four]];
heat($('hmWidth'),wc.map(c=>c+' cm'),wd.map(([k,a])=>({label:WN[k],title:k,cnt:a,v:a.map(x=>25*x)})),{tip:(r,j)=>`${r.label}, ${wc[j]} cm: ${r.cnt[j]}/4 verified`});
rowsT($('tWidth'),[['F0',53,'668.4','1069.1','4.76'],['F1',78,'323.0','645.8','2.50'],['F2',70,'339.9','645.6','2.45'],['F3',67,'266.2','736.8','2.11'],['F4',69,'289.0','802.9','2.34'],['F5',1,'51.3','51.3','19.39'],['F6b',69,'395.8','802.5','2.56'],['FullCold',80,'1106.5','5964.8','3.19'],['FullWarm',80,'537.2','3421.8','1.88']].map(r=>[esc(WN[r[0]]),...r.slice(1)]));
const WD={F0:'Width-consistent trajectory solved without a warm start.',F1:'The old library trajectory initializes KTO; path and terminal constraints rebuilt for the new width.',F2:'IK for the corrected terminal grasp inserted as the last warm-start waypoint.',F3:'That IK configuration imposed as a hard terminal joint constraint.',F4:'Quadratic terminal cost toward the IK posture; Cartesian goal still hard.',F5:'Width-corrected IK along the nominal path, converted to a B-spline, no optimization.',F6b:'Multi-waypoint width-corrected IK chain used as the KTO warm start.',FullCold:'Full Level 1–5 search from a cold start.',FullWarm:'Full Level 1–5 search warm-started by the nominal trajectory.'};
$('vWidth').innerHTML=Object.entries(WD).map(([k,d])=>`<div><b>${esc(WN[k])}</b> ${esc(d)}</div>`).join('');

/* three-box */
rowsT($('tBox'),[['<b>Box 1</b>','T','0.664','7.90','1.01'],['','H+P','0.280','5.65','0.53'],['','All','0.502','6.82','0.80'],['<b>Box 2</b>','T','2.233','14.65','0.87'],['','H+P','5.558','38.36','1.79'],['','All','4.262','29.22','1.42'],['<b>Box 3</b>','T','0.788','11.58','1.39'],['','H+P','3.989','14.15','1.16'],['','All','2.505','12.59','1.31'],['<b>All boxes</b>','T','1.480','12.06','1.12'],['','H+P','4.166','26.42','1.35'],['','All','3.050','20.12','1.23']]);

/* ablations */
const ab=[['V1 full controller','OpAC+ · PD · pos+ori · PI',['P','6.52'],['P','3.45'],['P','0.70'],['P','2.57'],['P','8.33']],['V2','OpAC+ · PD · pos · PI',['P','6.42'],['P','3.45'],['P','0.77'],['P','2.35'],['P','6.18']],['V3','OpAC+ · full PD · none · PI',['P','13.95'],['P','7.16'],['P','0.88'],['P','7.33'],['T','30.30']],['V4','OpAC+ · PD · pos+ori · constant',['T','54.75'],['P','28.92'],['P','4.26'],['P','19.34'],['P','41.41']],['V5','OpAC+ · PD · pos+ori · none',['NL','–'],['NL','–'],['NL','–'],['D','–'],['P†','–']],['V6','OpAC+ · none · pos+ori · PI',['P','3.10'],['P','1.68'],['P','0.58'],['P','1.78'],['P','3.31']],['V7m','analytic IK · PD · pos+ori · PI',['P','2.51'],['P','1.53'],['P','1.06'],['P','1.75'],['P','2.53']],['V8m','analytic IK · none · pos+ori · PI',['P','1.36'],['P','1.22'],['P','1.12'],['P','1.30'],['M','1.61']],['N1','goal point · none · yes · PI',['M','24.42'],['M','29.93'],['M','50.58'],['M','46.36'],['M','39.20']],['N2','straight line · none · yes · PI',['D','32.33'],['T','12.49'],['T','11.67'],['T','9.89'],['T','7.31']],['N3','line + posture · yes · PI',['NR','–'],['NR','–'],['T','11.74'],['NR','–'],['NR','–']]];
$('tAbl').innerHTML=ab.map(([n,d,...c])=>`<tr><td class="name"><b>${esc(n)}</b></td><td class="small">${esc(d)}</td>${c.map(([o,f])=>`<td class="o ${o==='P'?'P':o==='NR'?'NR':'F'}"><b>${esc(o)}</b>${esc(f)}</td>`).join('')}</tr>`).join('');
rowsT($('tNom'),[['V1 full','0.70','7.6','5.5','2.00'],['V6 Cartesian only','0.58','9.0','7.7','2.03'],['V7m analytic IK','1.06','14.0','31.3','7.07'],['V8m analytic IK, Cartesian','1.12','20.6','71.8','6.94'],['N1 goal point','50.58','955.1','608.6','13.45'],['N2 straight line','11.67','80.5','35.1','17.74'],['N3 line + posture','11.74','80.1','34.3','19.84']].map(r=>[esc(r[0]),...r.slice(1)]));

/* hardware */
rowsT($('tHw'),[['A (30 / 6)',6,'1.64 ± 0.13','23.29 ± 5.55','2.64 ± 0.21','2.39 ± 0.17','2.62 ± 0.28','1.62 ± 0.02','29.45 ± 0.05'],['B (25 / 5)',3,'1.76 ± 0.04','27.23 ± 0.44','2.99 ± 0.04','2.54 ± 0.03','2.84 ± 0.04','1.65 ± 0.02','29.42 ± 0.05'],['C (25 / 4)',1,'1.98','29.11','3.08','2.65','2.94','1.63','29.43'],['D (25 / 3)',6,'1.93 ± 0.13','28.72 ± 1.50','3.07 ± 0.07','2.65 ± 0.05','2.96 ± 0.10','1.66 ± 0.01','29.48 ± 0.05']]);
const runs=[['Slow run (30 s segments, 6 s reactive legs)','EXP2_slow'],['Fast run (25 s segments, 3 s reactive legs)','EXP14_fast'],['Constant 12 N force, no feedback','FF_best'],['Cartesian impedance + PI force, no joint tracking','IMP_best']];
const q=[['force_vs_time','Measured contact force of both arms'],['alignment_vs_time','Antiparallel alignment error'],['physical_distance_vs_time','TCP-to-TCP separation']];
$('runPlots').innerHTML=runs.map(([t,k])=>`<h3 style="font-size:17px">${esc(t)}</h3><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))">${q.map(([f,a])=>`<figure><div class="figimg"><img src="img/${k}_${f}.jpg" alt="${esc(t+': '+a)}" loading="lazy"></div><figcaption class="cap">${esc(a)}</figcaption></figure>`).join('')}</div>`).join('');

/* maths */
const math=()=>{if(window.renderMathInElement)renderMathInElement(document.body,{delimiters:[{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false}],throwOnError:false})};
if(document.readyState==='complete')math();else addEventListener('load',math);
}