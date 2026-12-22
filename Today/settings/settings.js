const $=s=>document.querySelector(s),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),ic=n=>`<i data-lucide="${n}"></i>`,btn=(t,fn,c='',icon='',label=t)=>`<button type=button class="${c}" onclick="${fn}" aria-label="${label}" title="${label}">${icon?ic(icon):''}${t}</button>`,round=(n,fn,l)=>btn('',fn,'round',n,l),icons=()=>lucide.createIcons()
const dlg=$('dialog'),sections=['Connections','Assistant access','Preferences','Privacy & account','Devices'],symbols=['cable','shield-check','sliders-horizontal','lock-keyhole','monitor-smartphone']
const services=['Apple Health','Google Calendar','Korvio Gmail','Personal Gmail','Dodo Payments','Private assistant API'],marks=['heart-pulse','calendar-days','mail','mail-open','indian-rupee','bot'],desc=['Steps, sleep and activity','Events and reminders','Client and creator email','Personal email and bills','Project payments and refunds','Permissions and credentials']
const resources=['Water','Sleep','Tasks','Payments'],projects=['Zipora','Korvio','SubmitFarm','CareerRadar','InkLayer']
let section=0,scenario='',draft={goal:'Muscle gain',target:'2500',units:'Metric',tz:'Asia/Kolkata',date:'Day Month Year',previews:'Hidden',theme:'Follow system',size:'Medium',opacity:'Opaque',...Object.fromEntries(dodoPreview.projects().map(n=>[n,true])),maskWidget:true},saved={...draft},status='',dirty=false
const badge=(symbol,n=0)=>`<span class="badge tone${n}">${ic(symbol)}</span>`
const navItems=['Today','Health','Planner','Projects','Money']
$('nav').innerHTML=`<a class="primary round" href="../review/" aria-label="Return to Today">${ic('arrow-left')}</a><section>${navItems.map((n,i)=>`<a href="../${['review','health','planner','projects','money'][i]}/" aria-label="${n}">${ic(['house','heart-pulse','calendar-days','layers','wallet'][i])}<small>${n}</small></a>`).join('')}</section><div class=spacer></div>${btn('','jump(0)','round active','settings','Settings')}<div class=avatar>P</div>`
function menu(){
 return sections.map((n,i)=>`<button type=button onclick="jump(${i})" class="menuitem ${section===i?'chosen':''}" ${section===i?'aria-current=page':''}>${ic(symbols[i])}${n}${ic(section===i?'check':'chevron-right')}</button>`).join('')
}
const sheets=window.installSheets(dlg)
function jump(i){sheets.dismiss();section=i;render();scrollTo(0,0)}
function sheet(t,content,action='',fn=null){
 dlg.innerHTML=`<div class="between head"><h2 id=dialogName>${t}</h2>${round('x','','Close')}</div><div class="inside sheet-content">${content}</div>${action?btn(action,'','primary confirm'):''}`
 if(action)dlg.querySelector('.confirm').onclick=()=>{sheets.dismiss();fn()}
 icons();sheets.open()
}
function chooseSection(){sheet('Settings',menu())}
function scenarios(){
 sheet('Preview states','<p>Simulate how Settings responds. No data leaves this preview.</p>'+['Default','Saved','Offline','Sync error'].map((t,i)=>btn(t,`demo(${i})`,'menuitem',['layout-panel-left','circle-check','cloud-off','cloud-alert'][i])).join(''))
}
function demo(i){sheets.dismiss();scenario=['','Saved','Offline','Sync error'][i];status='';render();scrollTo(0,0)}
function banner(){
 const s=scenario||status
 if(!s)return ''
 const failed=s==='Sync error',offline=s==='Offline'
 return `<div role=status class="notice ${failed?'bad':offline?'off':''}">${ic(failed?'circle-alert':offline?'cloud-off':'circle-check')}<span><b>${s} · Preview</b><small>${failed?'Sync failed. Changes are still on this device.':offline?'Changes stay on this device until reconnection.':'Changes saved for this preview only.'}</small></span>${failed||offline?btn(failed?'Retry':'Reconnect','demo(1)','light'):round('x','demo(0)','Dismiss')}</div>`
}
function render(){
 $('main').innerHTML=`<header><h1>Settings</h1>${btn('Preview states','scenarios()','states','eye')}</header>
 <div class=layout><aside><div class=box><div class=scene><div class=who><i>P</i><span>Preetham</span></div></div><div class=sections>${menu()}</div></div></aside>
 <div class=body><button class=chooser onclick="chooseSection()" aria-label="Choose settings section">${ic(symbols[section])}<span>${sections[section]}</span>${ic('chevrons-up-down')}</button>
 <div id=feedback>${banner()}</div><div class=bodyhead><h2>${sections[section]}</h2><p>${['Review services, permissions and sync status.','Control what the private assistant can read and change.','Health goals, local time and reminders.','Choose what stays private and manage account access.','Mobile installation and planned Windows preferences.'][section]}</p></div>
 ${[connections,assistant,preferences,privacy,devices][section]()}
 <div id=save></div><footer>Visual preview · Project selections last for this tab. Other changes reset on reload.</footer></div></div>`
 savebar();icons()
}
function savebar(){
 $('#save').innerHTML=dirty?`<div class=savebar>${btn('Discard','discard()','plain')}${btn('Save changes','save()','primary','check')}</div>`:''
}
function discard(){draft={...saved};dirty=false;scenario=status='';render()}
function save(){
 let elevated=Object.keys(draft).some(k=>(k==='access'||/^(read|write)/.test(k))&&draft[k]&&!saved[k])
 const finish=()=>{saved={...draft};dodoPreview.save(projects.filter(n=>draft[n]));dirty=false;if(scenario==='Saved')scenario='';status='Saved';render();scrollTo(0,0)}
 if(elevated)return sheet('Confirm permission changes','<p>Review access before saving. This only changes the preview policy. The API remains unconfigured.</p>'+resources.map((n,i)=>line(n,[draft['read'+i]?'Read':'',draft['write'+i]?'Write':''].filter(Boolean).join(' and ')||'No access')).join(''),'Confirm preview',finish)
 finish()
}
function set(k,v){draft[k]=v;dirty=JSON.stringify(saved)!==JSON.stringify(draft);status='';if(scenario==='Saved')scenario='';$('#feedback').innerHTML=banner();savebar();icons()}
function toggle(k){
 const update=()=>{set(k,!draft[k]);if(projects.includes(k)){dlg.querySelector('[aria-label="'+k+'"]').closest('.setting').querySelector('small').textContent=dodoStatus(k)}if(dlg.open){dlg.querySelectorAll("[role=switch]").forEach(el=>{if(el.getAttribute("onclick")==="toggle('"+k+"')")el.setAttribute("aria-checked",String(!!draft[k]))})}else render()}
 if(!draft[k]&&['access','write3','write1','write0','write2'].includes(k)){
 let text=k==='access'?'Enable the access preference?':'Allow writes to '+resources[+k.slice(-1)].toLowerCase()+'?'
 return sheet('Sensitive change',`<p>${text}</p><p>This is a draft permission. Saving cannot activate the API. Financial changes and destructive actions will still require approval.</p>`,'Confirm preference',update)}
 update()
}
function sw(k,l,lock=false){return `<button type=button role=switch aria-label="${l}" aria-checked="${!!draft[k]}" onclick="toggle('${k}')" ${lock?'disabled':''} class=switch><i></i></button>`}
function line(t,h='',action=''){return `<div class=setting><div><b>${t}</b>${h?`<small>${h}</small>`:''}</div>${action}</div>`}
function toggleRow(k,t,h=''){return line(t,h,sw(k,t))}
function select(k,t,list){return line(t,'',`<select aria-label="${t}" onchange="set('${k}',this.value)">${list.map(v=>`<option ${draft[k]===v?'selected':''}>${v}</option>`).join('')}</select>`)}
function card(n,t,body,c=0){return `<section class="box group"><div class=title>${badge(n,c)}<h3>${t}</h3></div>${body}</section>`}
function service(i){
 return `<button class=service onclick="configure(${i})" aria-label="${services[i]}">${badge(marks[i],i)}<span class=label><b>${services[i]}</b><small>${desc[i]}</small></span><span class=state>${i===5?'Not configured':'Not connected'}</span>${ic('chevron-right')}</button>`
}
function connections(){
 return `<section class="box list">${[0,1,2,3].map(service).join('')}</section>
 <div class=required><h3>Required for launch</h3><span>${ic('shield-check')} Both pending</span></div>
 <section class="box list">${service(4)+service(5)}</section>
 <div class=hint>${ic('info')}<span>Manual entries remain available while services are disconnected.</span></div>`
}
const steps=()=>line('Today’s steps','Indoor walking included','<strong>Unavailable</strong>')+line('Last successful sync','','<strong>Never synced</strong>')
function dodoStatus(n){return n===dodoPreview.required?'Required · Not connected':draft[n]?'Selected · Not connected':'Not associated'}
function configure(i){
 if(i===5)return jump(1)
 let details=''
 if(i===0)details=steps()+'<p>Read through the planned iPhone companion. Everyday steps need no workout or location permission.</p><h3>Requested readings</h3>'+['Step count','Sleep intervals','Active energy'].map((t,j)=>toggleRow('health'+j,t)).join('')
 if(i===1)details=line('Last successful sync','','<strong>Never synced</strong>')+toggleRow('events','Read calendar events','Meetings and time blocks')+toggleRow('calendarWrite','Write calendar events','Only changes you approve')+toggleRow('alarms','Calendar reminders')
 if(i===2||i===3)details=line('Last successful sync','','<strong>Never synced</strong>')+toggleRow('headers'+i,'Read message headers','Sender, date and subject')+toggleRow('classify'+i,'Classify priority',i===2?'Client and creator replies':'Important personal messages')+toggleRow('bills'+i,'Suggest bills and deadlines','Review before adding to Life OS')+'<p>Separate read-only permissions for this mailbox. No sending or deleting email.</p>'
 if(i===4)details='<h3>Connected projects</h3><p>Zipora is required for launch. Select other projects as they start using Dodo.</p>'+projects.map(n=>line(n,dodoStatus(n),sw(n,n,n===dodoPreview.required))).join('')+'<div class=callout>Each verified payment belongs to one project. Refunds follow the original payment. Repeated events count once.</div><small>Saved associations apply to previews in this tab only.</small>'
 sheet(services[i],`<div class=serviceState>${badge(marks[i],i)}<b>Not connected</b></div>${details}<button class=disabled disabled>${ic('lock-keyhole')} Connection unavailable in preview</button><small>These selections are preferences only. No permissions are granted.</small>`,'Done',()=>render())
}
function assistant(){
 return card('bot','Private assistant API',line('Not configured','Required for launch · No key issued')+toggleRow('access','Enable assistant access','Preview preference only. Access remains off.'),5)+
 card('shield-check','Data permissions',`<div class=perm><div class=matrix><small>Category</small><small>Read</small><small>Write</small></div>${resources.map((n,i)=>`<div class=matrix><b>${n}</b>${sw('read'+i,'Read '+n)+sw('write'+i,'Write '+n)}</div>`).join('')}</div><div class=callout>Approval is required for sensitive changes, including payments, access changes and deletions.</div>`,1)+
 card('key-round','Credentials',line('API key','No key configured',btn('Rotate','keyInfo(0)','soft')+btn('Revoke','keyInfo(1)','danger'))+line('Activity history','No assistant activity recorded.',round('history','historyInfo()','Review activity')),4)+
 '<div class=hint>'+ic('lock-keyhole')+'<span>Dashboard data only. No Git or source code access, pushes, deployments, infrastructure administration or unrestricted database access.</span></div>'
}
function keyInfo(i){sheet(i?'Revoke key':'Rotate key',`<p>${i?'Revoking a key stops access for any assistant using it.':'Rotation replaces the current credential and retires the previous key.'}</p><div class=callout>No key configured. This action is unavailable.</div><button class=disabled disabled>Confirm ${i?'revocation':'rotation'}</button>`)}
function historyInfo(){sheet('Activity history','<p>No assistant activity recorded.</p><small>Requests, approvals and changes will appear here. Credentials are never shown.</small>')}

function preferences(){
 return card('heart-pulse','Health goals',select('goal','Primary goal',['Muscle gain','Maintenance','General fitness'])+select('units','Measurement units',['Metric','Imperial'])+line('Daily water target',Number(draft.target).toLocaleString('en-IN')+' ml',btn('Edit','water()','soft','pencil')),0)+
 card('footprints','Step sync',line('Apple Health','Not connected',btn('Review','configure(0)','soft'))+steps(),3)+
 card('calendar-days','Time & date',select('tz','Time zone',['Asia/Kolkata','Device time zone','UTC','Europe/London','America/New_York'])+select('date','Date format',['Day Month Year','DD/MM/YYYY','YYYY-MM-DD']),1)+
 card('bell','Notifications',toggleRow('healthRem','Health reminders')+toggleRow('dueRem','Tasks and deadlines')+toggleRow('payRem','Payments and renewals')+toggleRow('mailRem','Important email'),4)
}
function water(){
 sheet('Daily water target',`<label>Millilitres per day<input type=number inputmode=numeric min=1 step=1 required value="${draft.target}" id=ml></label><small>Current target · ${draft.target} ml</small>`)
 dlg.querySelector('.inside').insertAdjacentHTML('beforeend',btn('Apply target',"applyTarget()",'primary'))
}
function applyTarget(){let el=$('#ml');if(el.reportValidity()){set('target',String(el.valueAsNumber));sheets.dismiss();render()}}
function privacy(){
 return card('eye-off','Privacy',toggleRow('hide','Conceal financial amounts','Hide amounts in Money and linked records')+select('previews','Notification previews',['Hidden','When unlocked','Always'])+line('Notification example',draft.previews==='Always'?'Payment reminder · Example only':'Life OS · Details hidden'),2)+
 card('shield','Account security',line('Sign-in security','Account setup unavailable in this preview',btn('Review','security()','soft'))+line('Device sessions','No session information available',round('monitor-smartphone','sessions()','View sessions')),1)+
 card('archive','Export & backups',line('Export my data','Choose records and format',btn('Review','exportInfo()','soft'))+toggleRow('backup','Automatic backups','Preference only · No backup service configured')+line('Last successful backup','','<strong>Unavailable</strong>'),3)
}
function security(){sheet('Account security','<p>Account authentication is outside this preview.</p>'+line('Passkeys','Not configured')+line('Two-step verification','Unavailable')+'<button disabled class=disabled>Manage sign-in</button>')}
function sessions(){sheet('Device sessions','<p>Sign in to review devices and revoke sessions. No session data is available in the preview.</p><button class=disabled disabled>Sign out other devices</button>')}
function exportInfo(){sheet('Export my data',select('format','File format',['JSON','CSV'])+['Health','Planner','Projects','Money'].map(n=>toggleRow('export'+n,n)).join('')+'<button disabled class=disabled>Confirm export</button><small>Export requires authentication. No files will be created.</small>','Done',render)}
function devices(){
 return card('smartphone','Install on mobile',line('iPhone','Safari · Add to Home Screen',btn('Guide','guide(0)','soft'))+line('Android','Chrome · Install app',btn('Guide','guide(1)','soft')),1)+
 card('panels-top-left','Windows desktop widgets','<div class=callout>Planned desktop companion · Preferences only</div>'+toggleRow('start','Start with Windows')+toggleRow('tray','Show in system tray')+select('theme','Appearance',['Follow system','Light','Dark'])+select('size','Default size',['Small','Medium','Large'])+select('opacity','Transparency',['Opaque','Light','Medium'])+toggleRow('top','Always on top')+toggleRow('maskWidget','Hide private details')+toggleRow('widgetAlerts','Desktop reminders')+line('Pinned widgets','Set individual preferences',btn('Choose','pins()','soft')),5)
}
const widgets=['Greeting, clock & dial','Schedule','Top priorities','Water','Sleep','Steps','Nutrition','Skincare & hair care','Needs You','Project tasks','Focus timer','Expenses & payments','Quick notes','Quick add']
function pins(){sheet('Pinned widgets','<p>Planned options only. No windows will open.</p>'+widgets.map((n,j)=>line(n,'',sw('pin'+j,'Pin '+n)+round('sliders-horizontal',`pin(${j})`,'Customize '+n))).join(''),'Done',render)}
function pin(j){sheet(widgets[j],toggleRow('pin'+j,'Pin to desktop')+select('size'+j,'Size',['Default','Small','Medium','Large'])+select('layer'+j,'Always on top',['Default','On','Off'])+select('opacity'+j,'Transparency',['Default','Opaque','Light','Medium'])+toggleRow('private'+j,'Conceal details'),'Back to list',pins)}
function guide(j){sheet(j?'Install on Android':'Install on iPhone',`<p>For the released PWA. This design preview is not installable.</p><ol><li>Open Life OS in ${j?'Chrome':'Safari'}.</li><li>${j?'Open the three-dot menu and select Add to Home screen.':'Tap Share, then Add to Home Screen.'}</li><li>${j?'Choose Install and confirm.':'Enable Open as Web App if available, then tap Add.'}</li></ol>`)}
document.addEventListener('change',e=>{if(e.target.matches('main select'))render()})
render()
if(location.search==='?devices')jump(4)
