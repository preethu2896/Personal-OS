const $=s=>document.querySelector(s),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),ic=n=>`<i data-lucide="${n}"></i>`,btn=(t,fn,c='',icon='',label=t)=>`<button type=button class="${c}" onclick="${fn}" aria-label="${label}" title="${label}">${icon?ic(icon):''}${t}</button>`,round=(n,fn,l)=>btn('',fn,'round',n,l),icons=()=>lucide.createIcons()
const names=['Day dial','Schedule','Top three','Water','Sleep','Steps','Nutrition','Self-care','Needs You','Project tasks','Money','Focus','Quick notes','Quick add'],signs=['sun','calendar-days','star','droplet','moon','footprints','utensils','sparkles','inbox','layers','wallet','timer','notebook-pen','plus']
const projs=['No project','Korvio','Zipora','SubmitFarm','CareerRadar','InkLayer','Jobs'],sizes=['Small','Medium','Large'],layouts=['Day','Health','Work'],dlg=$('dialog')
const groups=[
[[0,34,34,2],[3,34,280,0],[11,298,280,0],[12,34,491,2],[1,1054,34,1],[2,1054,275,1],[8,1054,534,1],[13,556,716,2]],
[[0,34,34,2],[3,34,280,2],[6,34,533,2],[4,1054,34,1],[5,1054,265,1],[7,1054,493,1],[13,556,716,2]],
[[0,34,34,2],[9,34,280,2],[10,34,532,2],[11,1054,34,1],[2,1054,272,1],[12,1054,533,1],[13,556,716,2]]]
let sessionActive=false,layout=0,windows=[],prefs={},dark=false,mask=true,glass=false,locked=false,hidden=false,offline=false,failed=false,paused=false,water=0,undo=[],sleep='',steps='',meals=[],tasks=[],notes=[],blocks=[],expenses=[],care=[],minutes=25,left=1500,ends=0,task='',z=1,msg,draft='',project='No project',ratio=1,selected=0,mode='overview',previewSize=1
const now=()=>new Date(Date.now()+19800000),num=n=>String(n).padStart(2,'0'),clock=()=>num(now().getUTCHours())+':'+num(now().getUTCMinutes()),dateText=(long=false)=>now().toLocaleDateString('en-GB',{timeZone:'UTC',weekday:long?'long':'short',day:'numeric',month:long?'long':'short'}),time=t=>Number(t.slice(0,2))*60+Number(t.slice(3)),remaining=()=>ends?Math.max(0,Math.ceil((ends-Date.now())/1000)):left,secs=()=>num(Math.floor(remaining()/60))+':'+num(remaining()%60)
function fit(){ratio=Math.min(innerWidth/1440,innerHeight/900);Object.assign($('main').style,{transform:'scale('+ratio+')',left:(innerWidth-1440*ratio)/2+'px',top:(innerHeight-900*ratio)/2+'px'})}
function notify(t){clearTimeout(msg);$('#toast').textContent=t;msg=setTimeout(()=>$('#toast').textContent='',2600)}
function dim(i,s){return [[246,352,510][s],i===0?[155,190,228][s]:i===13?[164,160,116][s]:i===2?[213,242,267][s]:i===7||i===10?[212,253,270][s]:i===12?[187,223,231][s]:[193,215,234][s]]}
function preset(n){layout=n;windows=groups[n].map(([i,x,y,s])=>({i,x,y,s,z:1}));hidden=false;$('#panel').innerHTML='';render()}
const win=i=>windows.find(w=>w.i===i)
function dial(){
 let min=time(clock()),deg=min/4,r=66
 let ring=blocks.map(b=>`<circle r="64" stroke="#089781" stroke-width="6" fill="none" pathLength="1440" stroke-dasharray="${time(b.end)-time(b.start)} 1440" transform="rotate(${time(b.start)/4-90})"/>`).join('')
 return `<svg class=dial viewBox="-90 -90 180 180" role="img" aria-label="24 hours, blue elapsed, teal scheduled"><circle r="88" fill="#f5fbfff2"/><circle r="71" fill="none" stroke="#dbe5f3" stroke-width="6"/><circle r="71" fill="none" stroke="#515ef6" transform="rotate(-90)" pathLength="1440" stroke-width="6" stroke-dasharray="${min} 1440"/>${ring}${Array.from({length:24},(_,j)=>`<path d="M0 -58V${j%3?-60:-62}" stroke="#76839d" stroke-width="1.2" transform="rotate(${15*j})"/>`+(j%3?'':`<text x="${80*Math.sin(Math.PI*j/12)}" y="${-80*Math.cos(Math.PI*j/12)+3}" fill="#243e62" font-size="9" font-weight="600" text-anchor="middle">${num(j)}</text>`)).join('')}<circle cy="-71" r="5" transform="rotate(${deg})" fill="#ee4365" stroke="white" stroke-width="2"/><text y="-20" fill="#525cd3" font-size="9" text-anchor="middle" letter-spacing="1" font-weight="700">NOW · IST</text><text y="13" font-size="36" font-family="Instrument Serif" text-anchor="middle" fill="#1c2846">${clock()}</text><text y="33" fill="#46516d" font-size="10" text-anchor="middle">${active()?'Scheduled':'Unscheduled'}</text></svg>`
}
function active(){return blocks.find(b=>b.start<=clock()&&b.end>clock())}
function later(){return blocks.filter(b=>b.start>clock()).sort((a,b)=>a.start.localeCompare(b.start))[0]}
function data(i,s){
 const large=s===2,small=s===0,add=(t,k)=>btn(t,`editor(${k})`,'text','plus'),value=(n,t)=>`<div class=between><small>${n}</small><b>${t}</b></div>`
 if(i===0)return `<div class=display>Good ${now().getUTCHours()<12?'morning':now().getUTCHours()<17?'afternoon':'evening'},<br><i>Preetham.</i></div>${small?'<div class=clock>'+clock()+'</div>':''}${dial()}`
 if(i===1)return `<div class=mini>Now</div><h3>${esc(active()?.name||'Unscheduled')}</h3><div class="between rule"><small>Next</small><b>${later()?esc(later().start+' '+later().name):'No upcoming blocks'}</b></div>${large?'<small>Blue · elapsed time &nbsp; Teal · scheduled blocks</small>':''}${add('Time block',1)}`
 if(i===2)return [0,1,2].map((j)=>{let t=tasks.filter(t=>t.priority)[j];return `<button class="entry ${t?.done?'done':''}" onclick="${t?'complete('+tasks.indexOf(t)+')':'editor(2)'}"><span class=no>${j+1}</span>${t?esc(t.name)+(t.project!=='No project'?' · '+esc(t.project):''):'Choose a priority'}<span class=end>${ic(t?t.done?'circle-check':'circle':'plus')}</span></button>`}).join('')
 if(i===3)return `<div class=between><span><span class=display>${water||'—'}</span> <small>ml / 2.5 L</small></span>${btn('250 ml','drink()','primary','plus')}</div><div class=glasses>${Array.from({length:10},(_,j)=>`<svg viewBox="0 0 20 24"><path d="M2 3H18L16 21H4Z" fill="${water>=250*(j+1)?'#259be5':'#ffffff9a'}"/></svg>`).join('')}</div><div class=between>${water?btn('Undo','undoWater()','text','undo-2'):'<small>No entries today</small>'}${large?'<small>'+Math.max(0,2500-water).toLocaleString('en-IN')+' ml to goal</small>':''}${btn('Custom','editor(3)','text')}</div>`
 if(i===4)return `<h3>${sleep||'Not logged'}</h3><small>${sleep?'Recorded manually':'No sleep recorded today.'}</small>${large?'<small>Last 7 days · '+(sleep?'One interval recorded':'No records')+'</small>':''}${add('Log sleep',4)}`
 if(i===5)return `<h3>${steps||'Unavailable'}</h3><small>${steps?'Manual · ':''}Apple Health · Never synced</small>${large?'<small>Everyday walking included when available.</small>':''}${add('Manual entry',5)}`
 if(i===6)return value('Calories',meals.length?meals.reduce((a,m)=>a+ +m.cal,0)+' kcal':'— kcal')+value('Protein',meals.length?Number(meals.reduce((a,m)=>a+ +m.pro,0).toFixed(1))+' g':'— g')+(large?'<small>'+esc(meals.at(-1)?.name||'No meals recorded')+'</small>':'')+add('Log meal',6)
 if(i===7)return `<small>AM & PM skincare · Unset</small><div class=rule>Hair care</div><small>${esc(care.filter(x=>x.startsWith('Next wash')).at(-1)||'No wash planned')}</small>${large?'<small>Last wash · '+esc(care.filter(x=>x.startsWith('Hair wash')).at(-1)?.split(' · ')[1]||'Not logged')+'</small>':''}${add('Hair care',7)}`
 if(i===8){
 const due=tasks.filter(t=>!t.done&&t.due&&t.due<=now().toISOString().slice(0,10))
 if(due.length)return due.map(t=>btn(esc(t.name)+' · '+t.due,'complete('+tasks.indexOf(t)+')','entry','circle')).join('')
 return `<h3>No recorded actions</h3><small>Mail and payments disconnected</small>${small?'':btn('Review sources','sources()','text','arrow-up-right')}`
 }
 if(i===9)return (tasks.filter(t=>!t.done&&(t.project!=='No project'||!t.priority)).map(t=>btn(esc(t.name)+' · '+t.project+(t.due?' · '+t.due:''),'complete('+tasks.indexOf(t)+')','entry','circle')).join('')||'<h3>No open project tasks</h3><small>No milestones recorded</small>')+(large?'<small>Due and overdue tasks also appear in Needs You.</small>':'')+add('Project task',9)
 if(i===10)return `<div class=between>Today’s expenses ${btn(mask?'Show':'Hide','mask=!mask;render()','soft',mask?'eye':'eye-off')}</div><h3>${expenses.length?mask?'••••':'₹'+(expenses.reduce((a,x)=>a+Math.round(+x.amount*100),0)/100).toLocaleString('en-IN'):'No entries'}</h3><small class=rule>Canara Bank · 16 Nov 2027 · ${mask?'••••':'Not provided'}</small>${large?'<small>Education loan · Next installment</small>':''}${add('Expense',10)}`
 if(i===11)return `<div class=between><span class=timer>${secs()}</span>${small?'':btn(esc(task||'Select task'),'editor(11)','soft')}</div><div class=timerButtons>${btn(ends?'Pause':sessionActive?'Resume':'Start focus','timer()','primary',ends?'pause':'play')}${ends||sessionActive?btn('Stop','stopTimer()','soft'):round('sliders-horizontal','editor(11)','Timer setup')}</div>`
 if(i===12)return `<textarea rows="${small?1:2}" placeholder="Jot down a thought…" aria-label="Quick note" oninput="draft=this.value" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();capture()}">${esc(draft)}</textarea><div class=between>${options('Project',projs,project,'project=this.value')}${btn('Save','capture()','primary','arrow-up')}</div>${notes.length?btn('Notes ('+notes.length+')','viewNotes()','text'):''}`
 if(i===13)return '<div class=quick>'+[9,1,3,12,10].slice(0,small?4:5).map((k,j)=>btn(['Task','Block','Water','Note','Expense'][j],`editor(${k})`,'',signs[k])).join('')+'</div>'
}
function widget(w){
 let {i,s,x,y}=w,[width,height]=dim(i,s)
 let h=i===0?`<span class=stamp>${ic('calendar-days')}${dateText(s===2)}</span>`:`<span class=badge>${ic(signs[i])}</span><h2>${names[i]}</h2>`
 return `<article class="widget w${i} ${'sml'[s]}" data-i="${i}" style="left:${x}px;top:${y}px;width:${width}px;height:${height}px;z-index:${w.z+(prefs[i]?.top?200:0)};${prefs[i]?.glass?'--alpha:.82':''}" aria-label="${names[i]}"><header onpointerdown="drag(event,${i},false)">${h}<div class=end>${round(prefs[i]?.top?'pin':'ellipsis',`settings(${i})`,names[i]+' settings')}</div></header><div class=content>${locked?'<b>Private</b>':data(i,s)}</div><button class=resize aria-label="Resize ${names[i]}" title="Drag to resize" onpointerdown="drag(event,${i},true)" onclick="if(event.detail===0)settings(${i})"></button></article>`
}
function render(){
 $('main').classList.toggle('dark',dark);$('main').style.setProperty('--alpha',glass?'.83':'.975')
 $('#layout').innerHTML=layouts.map((n,j)=>btn(n,'preset('+j+')',j===layout?'active':'')).join('')+'<span class=sep></span>'+btn('Widgets','settings()','','layout-grid')+round('settings','settings()','Widget settings')
 $('#windows').innerHTML=hidden||locked?'':windows.map(widget).join('')
 $('#taskbar').innerHTML=`<div class=row>${ic(offline?'cloud-off':failed?'cloud-alert':'panels-top-left')}<small>${offline?'Offline · Preview':failed?'Sync error · Preview':'Life OS · Design preview'}</small></div><div class="center row"><div class=winlogo><i></i><i></i><i></i><i></i></div><span class=os>${ic('search')} Search</span>${ic('folder')}${ic('globe')}<button class=app onclick="tray()" aria-label="Life OS tray">P</button></div><div class="end row">${round('chevron-up','tray()','Tray controls')}${round(locked?'lock':'shield','lock()','Privacy lock')}${ic(paused?'bell-off':'bell')}<span class=traytime>${clock()}<br>${dateText()}</span></div>`
 if(locked)$('#layout').innerHTML=btn('Unlock preview','lock()','','lock')
 icons()
}

function drag(e,i,resize){
 if(e.button||!resize&&e.target.closest('button'))return
 const w=win(i),el=e.target.closest('article'),{x,y,s}=w,X=e.clientX,Y=e.clientY
 w.z=++z;el.style.zIndex=z+(prefs[i]?.top?200:0)
 function move(a){
  let dx=(a.clientX-X)/ratio,dy=(a.clientY-Y)/ratio
  if(resize)w.s=Math.min(2,Math.max(0,s+Math.round((dx+dy*.3)/110)))
  let [u,v]=dim(i,w.s);w.x=Math.min(1438-u,Math.max(2,x+(resize?0:dx)));w.y=Math.min(844-v,Math.max(2,y+(resize?0:dy)))
  Object.assign(el.style,{width:u+'px',height:v+'px',left:w.x+'px',top:w.y+'px'})
 }
 function end(){window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);render()}
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end)
}
function drink(n=250){water+=n;undo.push(n);render();return true}
function undoWater(){water-=undo.pop()||0;render()}
function complete(i){tasks[i].done=!tasks[i].done;render()}
function timer(){sessionActive=true;if(ends){left=remaining();ends=0}else ends=Date.now()+1000*left;render()}
function stopTimer(){sessionActive=false;ends=0;left=minutes*60;render()}
function capture(){if(!draft.trim())return notify('Enter a note first');notes.push({text:draft,project});draft='';render();notify('Saved in preview')}
function viewNotes(){modal('Notes',notes.map(n=>'<div class=rule>'+esc(n.text)+'<p>'+n.project+'</p></div>').join(''))}
function options(n,list,v='',action=''){return `<select aria-label="${n}" name="${n}" onchange="${action}">${list.map(x=>`<option ${v===x?'selected':''}>${esc(x)}</option>`).join('')}</select>`}
function input(n,t='text',v='',extra=''){return `<label>${n}<input required name="${n}" type="${t}" value="${v}" ${extra}></label>`}
function modal(title,body,save,fn){
 $('#panel').innerHTML=''
 dlg.innerHTML=`<form><div class=between><h2>${title}</h2>${round('x','dlg.close()','Close')}</div>${body}<p role=alert></p>${save?`<button class=primary>${save}</button>`:''}<small>Visual preview · Changes reset on reload</small></form>`
 $('form').onsubmit=e=>{e.preventDefault();if(!fn)return;let v=Object.fromEntries(new FormData(e.target)),err=fn(v);if(err){$('dialog [role=alert]').textContent=err;return}dlg.close();render()}
 icons();dlg.showModal()
}
function sources(){modal('Needs You','<p>No approvals, replies or payment records available.</p><small>Email and payments are disconnected. Urgent items cannot be inferred.</small>')}
function editor(k){
 let p=options('Project',projs),n=input('Title','text','','maxlength=60'),qty=(t,min=0)=>input(t,'number','',`min=${min} step=1`)
 if(k===1)modal('Time block',n+input('Start','time')+input('End','time'),'Save block',v=>{if(v.End<=v.Start)return 'Choose a later end time.';blocks.push({name:v.Title,start:v.Start,end:v.End})})
 if(k===2||k===9)modal(k===2?'Top priority':'Task',n+p+'<label>Due date (optional)<input name=due type=date></label>'+(k===9?options('Type',['Task','Milestone']):''),'Save',v=>{tasks.push({name:(v.Type==='Milestone'?'Milestone · ':'')+v.Title,project:v.Project,priority:k===2,due:v.due});notify('Saved in preview')})
 if(k===3)modal('Water',input('Millilitres','number','250','min=1 max=5000 step=1'),'Log water',v=>{drink(+v.Millilitres)})
 if(k===4)modal('Sleep',input('Bedtime','datetime-local')+input('Wake','datetime-local'),'Log sleep',v=>{let t=(Date.parse(v.Wake+'Z')-Date.parse(v.Bedtime+'Z'))/60000;if(t<=0||Date.parse(v.Wake+'Z')>+now())return 'Check both dates and times.';sleep=Math.floor(t/60)+'h '+t%60+'m'})
 if(k===5)modal('Manual steps',qty('Steps'),'Save',v=>{steps=v.Steps})
 if(k===6)modal('Meal',input('Meal')+qty('Calories')+input('Protein','number','','min=0 step=0.1'),'Log meal',v=>{meals.push({name:v.Meal,cal:v.Calories,pro:v.Protein})})
 if(k===7)modal('Hair care',options('Activity',['Hair wash','Next wash','Coconut oil','Shampoo','Conditioner'])+input('Date','date',now().toISOString().slice(0,10)),'Save',v=>{care.push(v.Activity+' · '+v.Date);notify('Saved in preview')})
 if(k===10)modal('Daily expense',input('Amount (₹)','number','','min=.01 step=.01')+input('Category')+p,'Record',v=>{expenses.push({...v,amount:v['Amount (₹)']});notify('Expense recorded in preview')})
 if(k===11&&ends)return notify("Pause focus before changing the timer");if(k===11)modal('Focus setup',input('Minutes','number',minutes,'min=1 max=240')+options('Task',['No task',...tasks.filter(t=>!t.done).map(t=>t.name)],task),'Apply',v=>{minutes=+v.Minutes;task=v.Task==='No task'?'':v.Task;stopTimer()})
 if(k===12)modal('Quick note','<textarea name=text required placeholder="Your note"></textarea>'+p,'Save',v=>{notes.push({text:v.text,project:v.Project});notify('Note saved in preview')})
}
function lock(){locked=!locked;dlg.close();$('#panel').innerHTML='';$('#toast').textContent='';render()}
function tray(){
 $('#panel').innerHTML=`<div class=tray><h3>Life OS</h3>${locked?btn('Unlock preview','lock()','','lock'):btn(hidden?'Show widgets':'Hide widgets',"hidden=!hidden;closePanel();render()",'','panels-top-left')+btn(paused?'Resume reminders':'Pause reminders','paused=!paused;closePanel();render()','',paused?'bell':'bell-off')+btn('Privacy lock','lock()','','lock')+btn('Widget settings','settings()','','settings')}</div>`;icons()
}
function closePanel(){$('#panel').innerHTML=''}
function pin(i){
 if(win(i))windows=windows.filter(w=>w.i!==i)
 else windows.push({i,x:555+((z%4)*14),y:180+((z%6)*36),s:prefs[i]?.size??1,z:++z})
 hidden=false;render();settings(i)
}
function setting(i,k,v){
 let pref=prefs[i]??={};pref[k]=v;const w=win(i)
 if(k==='size'&&w){w.s=v;let [x,y]=dim(i,v);w.x=Math.min(w.x,1436-x);w.y=Math.min(w.y,842-y)}
 render();settings(i)
}
function settings(i=-1){
 selected=i
 let toggle=(t,b,fn)=>`<button class=toggle role=switch aria-checked="${!!b}" onclick="${fn}">${t}<i></i></button>`
 $('#panel').innerHTML=`<div class=back onclick="if(event.target===this)closePanel()"><section class=drawer><div class=between><h2>Widget settings</h2>${round('x','closePanel()','Close')}</div><small>Windows · Design preview</small>
 ${i<0?`<button class=soft onclick="compare(0)">Compare all sizes</button><div class=opts>${toggle('Dark appearance',dark,'dark=!dark;render();settings()')+toggle('Transparency',glass,'glass=!glass;render();settings()')+toggle('Hide amounts',mask,'mask=!mask;render();settings()')}</div><div class=between><h3>Pinned widgets</h3><small>${windows.length} of 14</small></div>
 <div class=pins>${names.map((n,j)=>`<div class="between w${j}-option"><button onclick="settings(${j})">${ic(signs[j])}${n}</button>${round(win(j)?'pin':'plus',`pin(${j})`,(win(j)?'Unpin ':'Pin ')+n)}</div>`).join('')}</div>
 <div class=between><span>Preview state</span>${options('State',['Disconnected','Offline','Sync error'],offline?'Offline':failed?'Sync error':'Disconnected',"offline=this.selectedIndex===1;failed=this.selectedIndex===2;render()")}</div><a href="../settings/?devices" target="_blank">All device preferences ↗</a>`:
 `<div class=between>${btn('All widgets','settings()','','arrow-left')}${btn(win(i)?'Unpin':'Pin widget',`pin(${i})`,'soft','pin')}</div><h3>${names[i]}</h3><div class=row>${sizes.map((n,j)=>btn(n,`setting(${i},'size',${j})`,(win(i)?.s??prefs[i]?.size??1)===j?'active':'soft')).join('')}</div>
 ${toggle('Always on top',prefs[i]?.top,`setting(${i},'top',${!prefs[i]?.top})`)+toggle('Transparency',prefs[i]?.glass,`setting(${i},'glass',${!prefs[i]?.glass})`)}
 <p>Drag the title to move. Drag the lower right corner to change size.</p>`}
 <small>Layout presets replace the current arrangement. No system preferences change.</small></section></div>`
 icons()
}
window.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel()})
let prev=clock()
setInterval(()=>{
 if(document.hidden)return
 if(ends){if(!remaining()){stopTimer();if(!paused&&!locked)notify('Focus session finished')}else if($('.timer'))$('.timer').textContent=secs()}
 if(prev!==clock()){prev=clock();$('.traytime').innerHTML=clock()+'<br>'+dateText();for(let i of [0,1]){let el=$('[data-i="'+i+'"]');if(el){el.outerHTML=widget(win(i));icons()}}}
},1000)
onresize=fit;fit();preset(0)

function compare(index=0){
 const rows=[[0,3,11],[1,2,8],[4,5,6],[7,9,10],[12,13]][index]
 const xs=[116,405,800]
 $('#panel').innerHTML=`<div class=compare><div class=heading><h2>Widget sizes</h2><small>Design study · ${index+1} / 5</small>${btn('Previous',`compare(${(4+index)%5})`,'soft','chevron-left')+btn('Next',`compare(${(index+1)%5})`,'primary','chevron-right')+round('x','closePanel()','Close')}</div>
 ${sizes.map((s,j)=>`<span class=slabel style="left:${xs[j]}px">${s}</span>`).join('')}
 <div inert>${rows.map((i,k)=>[0,1,2].map(s=>widget({i,s,x:xs[s],y:103+[0,250,528][k],z:1})).join('')).join('')}</div></div>`
 icons()
}
