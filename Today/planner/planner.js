const $=s=>document.querySelector(s),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),ic=n=>`<i data-lucide="${n}"></i>`,btn=(t,fn,c='',icon='',label=t)=>`<button type=button class="${c}" onclick="${fn}" aria-label="${label}" title="${label}">${icon?ic(icon):''}${t}</button>`,round=(n,fn,l)=>btn('',fn,'round',n,l),icons=()=>lucide.createIcons()
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10),mins=()=>Math.floor((Date.now()/60000+330)%1440),at=d=>new Date(d+'T00:00Z'),add=(d,n)=>new Date(+at(d)+864e5*n).toISOString().slice(0,10),fmt=(d,f)=>at(d).toLocaleDateString('en-GB',{...f,timeZone:'UTC'}),num=n=>String(n).padStart(2,'0'),hm=n=>num(Math.floor(n/60))+':'+num(n%60),start=d=>add(d,-((at(d).getUTCDay()+6)%7)),month=d=>d.slice(0,7)+'-01',arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const phone=matchMedia('(max-width:900px)'),tabs=['Calendar','Tasks','Focus','Brain dump'],projects=['No project','Korvio','Zipora','SubmitFarm','CareerRadar','InkLayer','Jobs'],filters=['Inbox','Today','Upcoming','Overdue','Completed'],dlg=$('dialog'),key='planner-design-v1'
let db=JSON.parse(localStorage.getItem(key)||'null')||{tasks:[],blocks:[],notes:[],logs:[],timer:{duration:25,rest:5,task:'',mode:'Focus'}},tm=db.timer,date=day(),mode=phone.matches?0:1,tab=0,filter=0,arch=false,msg,drag,allDay=false,last=day()
const save=()=>localStorage.setItem(key,JSON.stringify(db)),active=()=>db.tasks.filter(x=>!x.done),pending=()=>active().filter(x=>!x.due),id=()=>Date.now(),find=(kind,i)=>db[kind].find(x=>x.id===+i),note=t=>{clearTimeout(msg);$('#notice').textContent=t;msg=setTimeout(()=>$('#notice').textContent='',3100)}
const heading=(n,t,act='')=>`<div class=between><div class=row><span class=badge>${ic(n)}</span><h2>${t}</h2></div>${act}</div>`,empty=(n,t,h='')=>`<div class=empty>${ic(n)}<strong>${t}</strong>${h?'<br>'+h:''}</div>`
$('nav').innerHTML=btn('','quick()','round primary','plus','Quick add')+round('search','searchBox()','Search Planner')+'<section>'+['Today','Health','Planner','Projects','Money'].map((n,j)=>j<2?`<a href="${j?'../health/':'../review/'}" aria-label="${n}">${ic(j?'heart-pulse':'house')}<small>${n}</small></a>`:btn('<small>'+n+'</small>',j===2?'go(0)':'outside()',j===2?'active':'',['','','calendar-days','layers','wallet'][j],n)).join('')+'</section><div style="margin-top:auto"></div>'+round('notebook-pen','go(3)','Brain dump')+round('bell','go(1);filter=3;render()','Overdue tasks')+round('settings','openSettings()','Settings')+'<div class=avatar>P</div>'
function outside(){note('Outside the Planner design preview')}
function go(n){tab=n;render();scrollTo(0,0)}
function view(i){mode=i;allDay=false;render()}
phone.onchange=()=>view(phone.matches?0:1)
function pick(d){date=d;view(0)}
function move(n){date=n?(mode===2?new Date(Date.UTC(+date.slice(0,4),+date.slice(5,7)-1+n,1)).toISOString().slice(0,10):add(date,n*(mode?7:1))):day();render()}
function banner(){
 let a=mode===1?start(date):date,b=add(a,6),m=d=>fmt(d,{month:'short'}),title=mode===1?Number(a.slice(-2))+(m(a)!==m(b)?' '+m(a):'')+' – '+Number(b.slice(-2))+' '+fmt(b,{month:'long'}):fmt(a,mode===2?{month:'long'}:{weekday:'long',day:'numeric',month:phone.matches?'short':'long'})
 return `<section class=land><div class=eyebrow>${ic('calendar-days')} ${['Day','Week','Month'][mode]} view · ${a.slice(0,4)}${phone.matches?" · IST":""}</div><h2>${title}</h2><div class=row>${round('chevron-left','move(-1)','Previous')+btn('Today','move(0)')+round('chevron-right','move(1)','Next')}</div></section>`
}
function render(keep=false){
 let sc=$('.viewport')?.scrollTop, draft=$('#thought')?.value
 $('main').innerHTML=`<header><h1>Planner</h1><div class=tabs>${tabs.map((t,i)=>btn(t,'go('+i+')',tab===i?'active':'')).join('')}</div><div class=sub>${ic('calendar-days')} ${fmt(day(),{weekday:'short',day:'numeric',month:'short'})}</div>${btn(['Add block','Add task','Timer setup','New note'][tab],['block()','task()','setup()','editNote()'][tab],'primary',tab===2?'sliders-horizontal':'plus')}<div class="mobile avatar">P</div></header>`+[calendar,taskPage,focusPage,brain][tab]()
 icons()
 if(draft&&$('#thought'))$('#thought').value=draft; if(allDay&&$('.viewport'))$('.viewport').style.height='auto'; if($('.viewport'))$('.viewport').scrollTop=keep&&sc!=null?sc:allDay?0:Math.max(0,(includesToday()?mins()/60-1.25:8)*62)
 tick()
}
function includesToday(){return mode===1?start(date)===start(day()):date===day()}
function occurs(x,d){return x.date===d||x.date<d&&(x.repeat==='Daily'||x.repeat==='Weekly'&&at(x.date).getUTCDay()===at(d).getUTCDay())&&!x.skip?.includes(d)}
const events=d=>db.blocks.filter(x=>occurs(x,d)).sort((a,b)=>a.time.localeCompare(b.time)),dead=d=>active().filter(x=>x.due===d),minutes=t=>+t.slice(0,2)*60+(+t.slice(-2))
function due(d){return dead(d).map(x=>btn(esc(x.name),'task('+x.id+')','due','','Deadline · '+esc(x.name))).join('')}
function entries(d,monthView=false){
 let data=events(d)
 return data.map(x=>{
 let a=minutes(x.time),dur=minutes(x.end)-a,peers=data.filter(y=>y.time<x.end&&y.end>x.time),w=100/peers.length
 return `<button class="${monthView?'due':'event'}" data-kind="${x.kind}" draggable=true ondragstart="drag=[${x.id},'${d}']" onclick="block(${x.id},'${d}')" title="${esc(x.name)} · ${x.time}–${x.end}" style="${monthView?'':`top:${a*62/60}px;height:${Math.max(14,dur*62/60-1)}px;width:${w}%;left:${peers.indexOf(x)*w}%`}">${esc(x.name)}${monthView||dur<38?'':'<small>'+x.time+' – '+x.end+'</small>'}</button>`
 }).join('')
}
function calGrid(){
 let wd=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],first=start(month(date)),cls=d=>(d===day()?' current':'')+(d===date?' picked':'')
 if(mode===2)return '<div class=month>'+wd.map(x=>'<div class=zone>'+x+'</div>').join('')+arr(add(first,35).slice(0,7)===date.slice(0,7)?42:35,i=>{
 let d=add(first,i)
 return `<div class="${cls(d)} ${d.slice(0,7)===date.slice(0,7)?'':'faint'}" ondragover="event.preventDefault()" ondrop="dropOn('${d}')"><button onclick="pick('${d}')"><b>${+d.slice(-2)}</b></button>${due(d)+entries(d,true)}</div>`
 })+'</div>'
 let days=mode?7:1,dates=Array.from({length:days},(_,i)=>mode?add(start(date),i):date)
 return `<div style="--days:${days}"><div class="dates line"><div class=zone>${ic('globe')} IST</div>${arr(7,i=>{let d=add(start(date),i);return `<button class="${cls(d)}" onclick="pick('${d}')"><span>${wd[i]}</span><b>${+d.slice(-2)}</b></button>`})}</div>
 ${dates.some(d=>dead(d).length)?`<div class="deadlines line ${mode?'':'single'}"><div class=zone>Due</div>${dates.map(d=>'<div>'+due(d)+'</div>').join('')}</div>`:''}
 ${!mode?`<div class="onlyday line"><span class=sub>${events(date).length?'Scheduled blocks':'No blocks scheduled'}</span>${btn('Add block','block()','text','plus')}</div>`:''}
 <div class="viewport line" tabindex="0" aria-label="24 hour schedule"><div class="daygrid ${mode?'':'single'}">
 <div class=hours>${arr(24,i=>'<div>'+num(i)+':00</div>')}</div>
 ${dates.map(d=>`<div class="column${cls(d)}">${arr(24,i=>`<button class=slot onclick="block(0,'${d}',${i})" aria-label="Schedule ${d} ${num(i)}:00" ondragover="event.preventDefault()" ondrop="dropOn('${d}',${i})"></button>`)}${entries(d)}${d===day()?'<div class=now></div>':''}</div>`).join('')}${includesToday()?'<div class=clock></div>':''}</div></div></div>`
}
function calendar(){
 return banner()+`<div class=workspace><section class="calendar box"><div class=between><div class=row><span class=badge>${ic('calendar-range')}</span><h2>${['Day','Week','Month'][mode]} schedule</h2></div><div class=seg>${['Day','Week','Month'].map((t,i)=>btn(t,'view('+i+')',i===mode?'active':'')).join('')}</div></div>
 ${calGrid()}<div class="foot between line"><div class=row>${ic('cloud-off')} Google Calendar <span class=status>· Disconnected</span></div>${mode===2?'':btn(allDay?'Compact view':'Full day','toggleDay()','text',allDay?'clock':'expand')}</div></section>
 <aside><section class="box inbox">${heading('inbox','Task inbox',btn('View all','go(1)','text','arrow-up-right'))}${pending().length?pending().slice(0,3).map(taskRow).join(''):empty('list-checks','Inbox is clear','Tasks without a due date appear here.')}${btn('Add a task','task()','slab','plus')}</section>${focusCard()}<section class="box notes">${heading('notebook-pen','Brain dump',round('arrow-up-right','go(3)','Open notes'))}${capture()}</section></aside></div>`
}
function toggleDay(){allDay=!allDay;$('.viewport').style.height=allDay?'auto':'';$('.viewport').scrollTop=allDay?0:Math.max(0,(mins()/60-1.25)*62);$('.foot button').outerHTML=btn(allDay?'Compact view':'Full day','toggleDay()','text',allDay?'minimize':'expand');icons()}
function dropOn(d,h){
 if(!drag)return
 let [i,old]=drag,x=find('blocks',i);drag=null
 if(!x)return
 let a=h==null?minutes(x.time):h*60,b=a+minutes(x.end)-minutes(x.time)
 if(b>=1440)return note('Choose an earlier slot for this duration.')
 if(x.repeat!=='Never'){(x.skip??=[]).push(old);x={...x,id:id(),repeat:'Never'};db.blocks.push(x)}
 Object.assign(x,{date:d,time:hm(a),end:hm(b)});save();render(true)
}

const input=(label,n,v='',t='text',other='')=>`<label>${label}<input name="${n}" type="${t}" value="${esc(v)}" ${other}></label>`,select=(label,n,list,v)=>`<label>${label}<select name="${n}">${list.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`,area=(label,n,v='',req='')=>`<label>${label}<textarea name="${n}" rows=3 ${req}>${esc(v)}</textarea></label>`,pair=(a,b)=>'<div class=two>'+a+b+'</div>',project=x=>select('Project','project',projects,x.project),repeat=x=>select('Repeat','repeat',['Never','Daily','Weekly'],x.repeat)
function modal(title,body,label,fn,extra=''){
 dlg.innerHTML=`<form><div class=between><h2>${title}</h2>${round('x','dlg.close()','Close')}</div>${body}<div role=alert class=danger></div>${label?`<div class=between>${extra}<button class="primary end">${label}</button></div>`:''}</form>`
 icons();if(!dlg.open)dlg.showModal()
 dlg.querySelector('form').onsubmit=e=>{e.preventDefault();let v=Object.fromEntries(new FormData(e.target));for(let k in v)v[k]=v[k].trim()
 if(['name','text'].some(k=>k in v&&!v[k]))return $('dialog [role=alert]').textContent='Enter some text.'
 let err=fn(v);if(err)return $('dialog [role=alert]').textContent=err
 dlg.close();save();render(true)}
}
function removeBtn(k,i){return i?btn('Delete',`removeItem('${k}',${i})`,'danger','trash-2'):''}
function removeItem(k,i){modal('Delete '+(k==='blocks'?'block':'task')+'?','<p>Remove this entry from the local preview?</p>','Delete',()=>{db[k]=db[k].filter(x=>x.id!==i)})}
function put(k,i,v){if(i)Object.assign(find(k,i),v);else db[k].push({...v,id:id()})}
function quick(){modal('Quick add',btn('Task','task()','slab','list-plus')+btn('Time block','block()','slab','calendar-plus')+btn('Note or idea','editNote()','slab','notebook-pen')+btn('Focus session','dlg.close();go(2)','slab','timer')+'<small>Design preview · Saved only in this browser.</small>')}
function searchBox(){modal('Search Planner',input('Search tasks, notes and blocks','search','','search','oninput="results(this.value)"')+'<div id=results></div>');results('')}
function results(q){$('#results').innerHTML=[['tasks','task'],['blocks','block'],['notes','editNote']].map(([k,f])=>db[k].filter(x=>(x.name||x.text).toLowerCase().includes(q.toLowerCase())).map(x=>btn(esc((x.name||x.text).slice(0,70)),f+'('+x.id+')','slab')).join('')).join('')||'<small>No matching records</small>'}
function block(i=0,d=date,h=Math.min(23,Math.ceil(mins()/60))){
 let x=find('blocks',i)||{date:d,time:hm(h*60),end:hm(Math.min(1439,(h+1)*60))}
 modal(i?'Edit time block':'New time block',input('Activity','name',x.name,'text','required maxlength=130')+input('Date','date',x.date,'date','required')+pair(input('Start · IST','time',x.time,'time','required'),input('End · IST','end',x.end,'time','required'))+pair(select('Type','kind',['Work','Personal','Focus','Meeting'],x.kind),repeat(x))+project(x)+(i&&x.repeat!=='Never'?'<small>Changes apply to the entire series.</small>':''),'Save block',v=>{if(v.time>=v.end)return 'End must be later on the same day.';put('blocks',i,v);date=v.date;allDay=false;requestAnimationFrame(()=>{if($('.viewport'))$('.viewport').scrollTop=Math.max(0,minutes(v.time)*62/60-75)})},removeBtn('blocks',i))
}
function task(i=0,source=0){
 let n=find('notes',source),x=find('tasks',i)||{name:n?.text.split('\n')[0],project:n?.project,notes:n?.text,due:tab===1&&filter===1?day():''}
 modal(i?'Edit task':'New task',input('Task','name',x.name,'text','required')+pair(input('Due date','due',x.due,'date'),select('Priority','priority',['Normal','High','Low'],x.priority))+pair(project(x),repeat(x))+area('Subtasks · one per line','subs',x.subs)+area('Notes','notes',x.notes),'Save task',v=>{if(!v.due&&v.repeat!=='Never')return 'Choose a first due date to repeat this task.'
 put('tasks',i,v);if(n){n.archived=true;tab=1}if(tab===1)filter=x.done?4:!v.due?0:v.due===day()?1:v.due>day()?2:3
 if(tab===0&&v.due)date=v.due
 },removeBtn('tasks',i))
}
function complete(i){
 let x=find('tasks',i);x.done=!x.done
 if(x.done&&x.repeat!=='Never'&&!db.tasks.some(y=>y.parent===i)){db.tasks.push({...x,id:id(),done:false,parent:i,checked:[],due:add(x.due,x.repeat==='Daily'?1:7)})}
 save();render(true)
}
function sub(i,j){let x=find('tasks',i);x.checked??=[];x.checked[j]=!x.checked[j];save();render(true)}
function taskRow(x){return `<div class="item ${x.done?'completed':''}">${round(x.done?'circle-check':'circle','complete('+x.id+')',x.done?'Reopen task':'Complete task')}<button class=copy onclick="task(${x.id})">${esc(x.name)}<small>${esc([x.due,x.project==='No project'?'':x.project,x.priority==='Normal'?'':x.priority].filter(Boolean).join(' · '))}</small></button>${tab===1?round('timer','focusTask('+x.id+')','Focus on task'):''}</div>`+(tab===1&&x.subs?x.subs.split('\n').map((s,j)=>btn(esc(s),'sub('+x.id+','+j+')','text',x.checked?.[j]?'check-square':'square')).join(''):'')}
function taskPage(){let data=db.tasks.filter(x=>filter===4?x.done:!x.done&&[!x.due,x.due===day(),x.due>day(),x.due&&x.due<day()][filter]).sort((a,b)=>a.due.localeCompare(b.due))
 return `<div class="workspace taskview"><section class="panel box">${heading('list-checks','Tasks')}<div class=filter>${filters.map((n,j)=>btn(n,'filter='+j+';render()',filter===j?'active':'')).join('')}</div>${data.map(taskRow).join('')||empty('inbox',['Inbox is clear','No tasks due today','No upcoming tasks','No overdue tasks','No completed tasks'][filter],filter?'':'Tasks without a due date appear here.')}</section><aside>${focusCard()}<section class="box notes">${heading('notebook-pen','Brain dump',round('arrow-up-right','go(3)','Open notes'))}${capture()}</section></aside></div>`}
function capture(){return `<div class=capture><textarea id=thought rows=2 placeholder="Jot down a thought…" aria-label="Quick note" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();captureNow()}"></textarea>${btn('','captureNow()','primary round','arrow-up','Save note')}</div>`}
function captureNow(){let text=$('#thought').value.trim();if(!text)return $('#thought').focus();$('#thought').value='';put('notes',0,{text,type:'Note',project:'No project'});save();arch=false;render(true);note('Saved to Brain dump')}
function editNote(i=0){let x=find('notes',i)||{};modal(i?'Edit note':'New note',area('Thought','text',x.text,'required')+pair(select('Type','type',['Note','Idea'],x.type),project(x)),'Save note',v=>{put('notes',i,v)})}
function archive(i){find('notes',i).archived=!arch;save();render()}
function brain(){return `<div class=compact><section class="panel box notes">${heading('notebook-pen','Brain dump',btn(arch?'Active notes':'Archive','arch=!arch;render()','text','archive'))}${arch?'':capture()}${db.notes.filter(x=>!!x.archived===arch).reverse().map(x=>`<div class=item><button class="copy entry" onclick="editNote(${x.id})">${esc(x.text)}<small>${esc(x.type+' · '+x.project)}</small></button>${arch?'':btn('Make task','task(0,'+x.id+')','text','list-plus')}${round(arch?'archive-restore':'archive','archive('+x.id+')',arch?'Restore':'Archive note')}</div>`).join('')||empty('notebook',arch?'Archive is empty':'No notes yet')}</section></div>`}
function setup(taskId=+tm.task){if(tm.end||tm.remaining)return note('Stop the current timer before changing it.')
 modal('Timer setup',pair(input('Focus · min','duration',tm.duration,'number','min=1 max=240 required'),input('Break · min','rest',tm.rest,'number','min=0 max=60 required'))+`<label>Task<select name=task><option value="">No task selected</option>${active().map(x=>`<option value="${x.id}" ${x.id===taskId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`,'Apply',v=>{Object.assign(tm,v,{mode:'Focus'})})}
function focusTask(i){go(2);setup(i)}
const total=()=>60000*(tm.mode==='Focus'?tm.duration:tm.rest)
function run(){if(tm.end){tm.remaining=Math.max(1,tm.end-Date.now());tm.end=0}else{tm.end=Date.now()+(tm.remaining||total());tm.remaining=0;let x=find('tasks',tm.task);if(x){tm.name=x.name;tm.project=x.project}else tm.name=tm.project=''}save();render(true)}
function finish(auto=false){
 let elapsed=total()-(auto?0:tm.end?Math.max(0,tm.end-Date.now()):tm.remaining)
 if(tm.mode==='Focus'&&elapsed>=1000)db.logs.unshift({date:day(),name:tm.name||'Focus',project:tm.project,seconds:Math.floor(elapsed/1000)})
 tm.mode=auto&&tm.mode==='Focus'&&+tm.rest?'Break':'Focus';tm.end=tm.remaining=0;save();render(true)
}
function tick(){
 if(day()!==last){if(date===last)date=day();last=day();render();return}
 if($('.clock')){document.querySelectorAll('.hours div').forEach((x,j)=>x.style.visibility=Math.abs(mins()*62/60-(j*62+13))<20?'hidden':'visible');$('.clock').textContent=hm(mins());$('.clock').style.top=$('.now').style.top=(mins()*62/60)+'px'}
 if(tm.end&&tm.end<=Date.now()){finish(true);return}
 let s=Math.ceil((tm.end?tm.end-Date.now():tm.remaining||total())/1000)
 if($('.time'))$('.time').textContent=num(Math.floor(s/60))+':'+num(s%60)
}
function focusCard(big=false){return `<section class="box focus ${big?'large':''}"><div>${heading('timer',tm.mode+' timer',round('sliders-horizontal','setup()','Timer settings'))}<span class=time></span><div class=between>${btn(tm.end?'Pause':tm.remaining?'Resume':tm.mode==='Break'?'Start break':'Start focus','run()','primary',tm.end?'pause':'play')}${tm.end||tm.remaining?btn('Stop','finish()','soft','square'):btn(esc(find('tasks',tm.task)?.name||'Select task'),'setup()','sub','list')}</div></div></section>`}
const duration=s=>Math.floor(s/60)+'m '+s%60+'s'
function focusPage(){let sums={};for(let x of db.logs)if(x.project&&x.project!=='No project')sums[x.project]=(sums[x.project]||0)+x.seconds
 return '<div class=compact>'+focusCard(true)+'<section class="box panel">'+heading('history','Focus history')+Object.entries(sums).map(([p,s])=>'<p>'+esc(p)+' · '+duration(s)+'</p>').join('')+(db.logs.map(x=>'<div class=item>'+esc(x.date+' · '+x.name+' · '+duration(x.seconds))+'</div>').join('')||empty('timer','No focus sessions recorded','Project totals will appear here.'))+'</section></div>'}
render();setInterval(tick,1000)

function openSettings(){location.href='../settings/'}
