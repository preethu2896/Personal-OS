const $=s=>document.querySelector(s),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),ic=n=>`<i data-lucide="${n}"></i>`,btn=(t,fn,c='',icon='',label=t)=>`<button type=button class="${c}" onclick="${fn}" aria-label="${label}" title="${label}">${icon?ic(icon):''}${t}</button>`,round=(n,fn,l)=>btn('',fn,'round',n,l),icons=()=>lucide.createIcons()
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10),mins=()=>Math.floor((Date.now()/60000+330)%1440),at=d=>new Date(d+'T00:00Z'),add=(d,n)=>new Date(+at(d)+864e5*n).toISOString().slice(0,10),fmt=(d,f)=>at(d).toLocaleDateString('en-GB',{...f,timeZone:'UTC'}),num=n=>String(n).padStart(2,'0'),hm=n=>num(Math.floor(n/60))+':'+num(n%60),start=d=>add(d,-((at(d).getUTCDay()+6)%7)),month=d=>d.slice(0,7)+'-01',arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const heading=(n,t,act='')=>`<div class=between><div class=row><span class=badge>${ic(n)}</span><h2>${t}</h2></div>${act}</div>`,empty=(n,t,h='')=>`<div class=empty>${ic(n)}<strong>${t}</strong>${h?'<br>'+h:''}</div>`
const tabs=['Overview','Payments','Transactions','Subscriptions','Loans','Projects'],projects=['Unassigned','Korvio','Zipora','SubmitFarm','CareerRadar','InkLayer','Jobs'],types=['Personal','Business'],flows=['Incoming','Outgoing'],dialog=$('dialog')
let tab=0,period=month(day()),scope='All',hidden=false,seq=0,payments=[],ledger=[],subs=[],selected='All projects',direction='All',notice
const loans=[{name:'Canara Bank',kind:'Education loan',amount:null,next:null,due:null},{}]
const loanName=i=>loans[i].name||'Second loan',sum=xs=>xs.reduce((n,x)=>n+x.amount,0),money=n=>n==null?'—':hidden?'••••':(n<0?'−':'')+'₹'+(Math.abs(n)/100).toLocaleString('en-IN',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}),amt=n=>`<b class="amount ${n!=null&&Math.abs(n)>99999999?'long':''}">${money(n)}</b>`
const date=d=>d?fmt(d,{day:'numeric',month:'long',year:'numeric'}):'Not set',mn=()=>fmt(period,{month:'long',year:'numeric'}),applies=x=>scope==='All'||scope===x.scope,live=()=>payments.filter(x=>!x.tx&&applies(x)).sort((a,b)=>a.due.localeCompare(b.due)),entries=()=>ledger.filter(x=>applies(x)&&month(x.date)===period).sort((a,b)=>b.date.localeCompare(a.date)),arrow=(n,l)=>round('arrow-up-right','go('+n+')',l),plus=(fn,l)=>btn(l,fn,'soft','plus')
function go(i){dialog.close();tab=i;selected='All projects';direction='All';render();scrollTo(0,0)}
function shift(n){period=n?new Date(Date.UTC(+period.slice(0,4),+period.slice(5,7)-1+n,1)).toISOString().slice(0,10):month(day());render()}
function tell(t){clearTimeout(notice);$('#notice').textContent=t;notice=setTimeout(()=>$('#notice').textContent='',3300)}
function toggle(){hidden=!hidden;dialog.close();dialog.replaceChildren();$('#notice').textContent='';render()}
function segment(opts,which){return '<div class=seg>'+opts.map(o=>btn(o,`${which}='${o}';render()`,o===(which==='scope'?scope:direction)?'active':'')).join('')+'</div>'}
function render(){
 $('nav').innerHTML=btn('','quick()','primary round','plus','Quick add')+round('search','searchMoney()','Find a record')+'<section>'+['Today','Health','Planner','Projects','Money'].map((n,i)=>i===4?btn('<small>Money</small>','go(0)','active','wallet','Money'):`<a href="../${['review','health','planner','projects'][i]}/" aria-label="${n}">${ic(['house','heart-pulse','calendar-days','layers'][i])}<small>${n}</small></a>`).join('')+'</section><div style="margin-top:auto"></div>'+round('bell','go(1)','Due payments')+round('settings','openSettings()','Settings')+'<div class=avatar>P</div>'
 $('main').innerHTML=`<header><h1>Money</h1><div class=tabs>${tabs.map((n,i)=>btn(n,'go('+i+')',i===tab?'active':'')).join('')}</div><div class=privacy>${btn('',"toggle()",'round',hidden?'eye-off':'eye',hidden?'Show amounts':'Hide amounts')}</div>${btn('Add','quick()','primary','plus')}</header>
 <div class="between toolbar">${[0,2,5].includes(tab)?`<div class=period>${round('chevron-left','shift(-1)','Previous month')+btn(mn(),'shift(0)','monthName','','Return to current month')+round('chevron-right','shift(1)','Next month')}</div>`:`<h2>${tabs[tab]}</h2>`}${tab===4?'<small>Personal · User-reported</small>':segment(['All',...types],'scope')}</div>
 ${[overview,()=>pending(false),()=>transactions(false),()=>subscriptions(false),()=>debt(false),()=>business(false)][tab]()}
 <footer>Design preview · INR · Changes reset on reload</footer>`
 icons()
}
function overview(){return `<div class=dashboard><div class=leftcol>${summary()+pending(true)+transactions(true)}</div><aside>${scope!=='Business'?debt(true):''}${subscriptions(true)+business(true)}</aside></div>`}
function summary(){
 let xs=entries(),inc=xs.filter(x=>x.flow==='Incoming'),exp=xs.filter(x=>x.flow==='Outgoing')
 return `<section class="box summary"><div class=coast><div class=eyebrow>${ic('chart-no-axes-combined')} Net cash flow</div>${amt(xs.length?sum(inc)-sum(exp):null)}<p>${xs.length?'Completed only':'No entries yet'}</p></div>
 <div class=totals>${[inc,exp].map((set,i)=>`<button onclick="go(2);direction='${flows[i]}';render()" class="${i?'out':'in'}"><span class=badge>${ic(i?'arrow-up-right':'arrow-down-left')}</span><span>${i?'Expenses':'Income'}${amt(set.length?sum(set):null)}</span></button>`).join('')}</div></section>`
}
function pending(short){
 let rows=live()
 return `<section class="box pending">${heading('clock-3','Pending payments',short?arrow(1,'View payments'):plus('payment()','Payment'))}
 <div class=between><span class=sub>All due dates · Excluded from cash flow</span>${btn('How it works','explain()','text','circle-help')}</div>
 <div class=split>${flows.map((f,j)=>{let a=rows.filter(x=>x.flow===f);return `<div class="stream ${j?'out':'in'}"><div class=between><strong>${ic(j?'arrow-up-right':'arrow-down-left')}${f}</strong>${round('plus','payment('+j+')','Add '+f.toLowerCase()+' payment')}</div>${a.length?(short?a.slice(0,2):a).map(x=>row(x,'pay')).join(''):'<p>Nothing pending</p>'}</div>`}).join('')}</div></section>`+(short?'':`<section class="box settled">${heading('circle-check','Settled payments')}<p class=sub>Each payment links to one completed transaction.</p>${payments.filter(x=>x.tx&&applies(x)).map(x=>row(x,'paid')).join('')||'<p class=muted>No settled payments.</p>'}</section>`)
}
function row(x,kind){
 let isPay=kind==='pay',isSub=kind==='sub',isDone=kind==='paid',attached=payments.find(y=>y.tx===x.id),tx=isDone?ledger.find(t=>t.id===x.tx):x
 let action=isPay?'settle('+x.id+')':isSub?'subscription('+x.id+')':'detail('+tx.id+')'
 let label=isPay?(x.due<day()?'Overdue · ':'Due ')+date(x.due):isSub?x.cycle+' · '+(x.active==='Active'?'Renews '+date(x.due):'Cancelled'):date(tx.date)+' · '+(isDone||attached?'Paid · Linked':x.flow==='Incoming'?'Income':'Expense')
 return `<div class=record><button class=entry onclick="${action}"><span>${esc(x.name)}<small class="${isPay&&x.due<day()?'late':''}">${label}</small><small>${esc([x.scope,x.project==='Unassigned'?'':x.project,x.category].filter(Boolean).join(' · '))}</small></span>${amt(x.amount)}</button>${isPay?btn(x.flow==='Incoming'?'Mark received':'Mark paid',action,'soft','check'):''}</div>`
}
function transactions(short){
 let a=entries().filter(x=>(direction==='All'||x.flow===direction)&&(selected==='All projects'||x.project===selected))
 return `<section class="box tx">${heading('receipt-text','Transactions',short?arrow(2,'View transactions'):plus('transaction()','Transaction'))}
 ${short?'':`<div class="between filters">${segment(['All',...flows],'direction')}<select aria-label="Filter by project" onchange="selected=this.value;render()">${options(['All projects',...projects],selected)}</select></div>`}
 ${a.length?(short?a.slice(0,4):a).map(x=>row(x,'tx')).join(''):`<div class=blank>${ic('receipt')}<span>No completed transactions<small>${mn()} · Payments appear here once settled.</small></span></div>`}</section>`
}
function debt(short){
 return `<section class="box loans">${heading('landmark',short?'Loans':'Loan details',short?arrow(4,'View loans'):'')}
 ${loans.map((x,i)=>{
 if(!x.name)return `<button class=unknown onclick="editLoan(1)"><span class=badge>${ic('plus')}</span><span>Second loan<small>Details not provided</small></span>${ic('chevron-right')}</button>`
 let history=ledger.filter(t=>t.loan===i)
 return `<article class=loan><div class=between><div><h3>${esc(x.name)}</h3><small>${esc(x.kind)}</small></div>${round('pencil','editLoan('+i+')','Edit '+esc(x.name))}</div><div class=outstanding>Outstanding balance${amt(x.amount)}</div>
 <div class=inst><span>Next installment${amt(x.next)}</span><span>Due date<strong>${date(x.due)}</strong></span></div></article>
 ${short?'':`<div class=history><div class=between><h3>Repayment history</h3>${plus('repay('+i+')','Repayment')}</div>${history.map(t=>row(t,'tx')).join('')||'<p class=muted>No repayments recorded.</p>'}</div>`}`
 }).join('')}</section>`
}
function subscriptions(short){
 let a=subs.filter(applies),active=a.filter(x=>x.active==='Active'),annual=active.reduce((s,x)=>s+x.amount*({Monthly:12,Quarterly:4,Yearly:1})[x.cycle],0)
 return `<section class="box recurring">${heading('repeat-2',short?'Subscriptions':'Recurring costs',short?arrow(3,'View subscriptions'):plus('subscription()','Add'))}
 ${!short||a.length?`<div class=split><div>Monthly${amt(active.length?Math.round(annual/12):null)}</div><div>Annual${amt(active.length?annual:null)}</div></div>`:''}
 ${a.length?(short?a.slice(0,2):a).map(x=>row(x,'sub')).join(''):'<p class=muted>No subscriptions recorded.</p>'}</section>`
}
function business(short){
 let a=entries().filter(x=>x.project!=='Unassigned')
 return `<section class="box linked">${heading('layers','Project finances',short?arrow(5,'View project finances'):plus('transaction()','Transaction'))}<p class=sub>Manual records · ${mn()}</p>
 ${projects.slice(1).map(n=>{let list=a.filter(x=>x.project===n);return list.length?`<button class=project onclick="go(2);selected='${n}';render()"><strong>${n}</strong>${flows.map((f,j)=>{let z=list.filter(x=>x.flow===f);return `<span>${j?'Expenses':'Manual income'}${amt(z.length?sum(z):null)}</span>`}).join('')}</button>`:''}).join('')}
 ${a.length?'':'<p class=muted>No linked transactions.</p>'}${scope==='Personal'?'':projects.slice(1).map(n=>dodoPreview.panel(n,period,hidden)).join('')}</section>`
}

const options=(list,v)=>list.map(n=>`<option ${n===v?'selected':''}>${esc(n)}</option>`).join(''),sel=(l,n,list,v)=>`<label>${l}<select name="${n}">${options(list,v)}</select></label>`
const field=(l,n,v='',type='text',extra='required')=>`<label>${l}<input type="${type}" name="${n}" value="${esc(v)}" ${extra}></label>`,pair=(a,b)=>'<div class=pair>'+a+b+'</div>',amount=(l='Amount',n='amount',v,required=true)=>field(l+' (₹)',n,v==null?'':v/100,'number',(required?'required ':'')+'min='+(n==='amount'&&l==='Outstanding'?'0':'0.01')+' step=0.01 max=99999999999 inputmode=decimal'),dateInput=(l,n,v='',extra='')=>field(l,n,v,'date',extra),paise=v=>v===''?null:Math.round(Number(v)*100)
function modal(title,body,action,fn){
 dialog.innerHTML=`<form><div class=between><h2>${title}</h2>${round('x','dialog.close()','Close')}</div>${body}<div role=alert></div>${action?`<button class=primary>${action}</button>`:''}<small>Design preview · Changes reset on reload</small></form>`
 let form=dialog.querySelector('form')
 form.onsubmit=e=>{e.preventDefault();if(!fn||!dialog.open||form!==dialog.querySelector('form'))return
 let data=Object.fromEntries(new FormData(form));for(let k in data)if(typeof data[k]==='string')data[k]=data[k].trim()
 if('name'in data&&!data.name)return error('Enter a name.')
 if(data.amount!=null)data.amount=paise(data.amount)
 if(data.attachment)data.attachment=data.attachment.name
 let result=fn(data)
 if(typeof result==='string')return error(result)
 if(form!==dialog.querySelector('form'))return
 dialog.close();render()}
 icons();if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
function error(t){$('dialog [role=alert]').textContent=t}
function guard(){if(hidden){dialog.close()}if(hidden)tell('Show amounts to view or change financial details.');return hidden}
function quick(){modal('Add entry',[['Transaction','receipt','transaction()'],['Pending payment','clock-3','payment()'],['Subscription','repeat-2','subscription()'],['Loan details','landmark','go(4)']].map(([n,i,fn])=>btn(n,fn,'slab',i)).join(''))}
function explain(){modal('From pending to paid',`<div class=guide><p>Mark an outgoing payment paid or an incoming payment received. Confirm one of these two outcomes.</p><div class="path one"><h3>${ic('file-plus-2')} Create transaction</h3><p>When there’s no match, confirm the payment date. One new transaction enters that month’s cash flow.</p></div><div class="path two"><h3>${ic('link')} Link transaction</h3><p>Choose an existing match by date. The payment uses that transaction’s date. Cash flow stays unchanged.</p></div><p>Both routes remove the item from Pending and keep a link in Settled payments.</p></div>`+btn('View payments','go(1)','soft','arrow-right'))}
function common(x={}){return pair(sel('Scope','scope',types,x.scope||(scope==='Business'?'Business':'Personal')),sel('Project','project',projects,x.project||(selected==='All projects'?'Unassigned':selected)))}
const extra=()=>field('Notes (optional)','notes','','text','')+field('Receipt or invoice (optional)','attachment','','file','accept="image/*,application/pdf"')+'<small>Only the filename is retained in this preview.</small>'
const same=(a,b)=>a.scope===b.scope&&a.project===b.project&&a.amount===b.amount&&a.flow===b.flow&&a.name.trim().toLowerCase()===b.name.trim().toLowerCase()
function payment(j=0){
 if(guard())return
 modal('Pending payment',field('Person or company','name')+pair(sel('Direction','flow',flows,flows[j]),amount())+pair(dateInput('Due date','due','','required'),dateInput('Reminder','remind'))+common()+extra(),'Save pending payment',v=>{
 if(v.remind>v.due)return 'Reminder must be on or before the due date.'
 if(payments.some(x=>same(x,v)&&x.due===v.due))return 'This payment is already recorded for that due date.'
 payments.push({...v,id:++seq});scope='All';tab=1;scrollTo(0,0)})
}
function transaction(){
 if(guard())return
 modal('Completed transaction',field('Person or company','name')+pair(sel('Direction','flow',flows),amount())+pair(dateInput('Payment date','date',day(),'required max="'+day()+'"'),field('Category','category','','text',''))+common()+extra(),'Record transaction',v=>{
 if(ledger.some(t=>same(t,v)&&t.date===v.date))return 'A matching transaction already exists for this date.'
 let match=payments.find(x=>!x.tx&&same(v,x))
 if(match)return settle(match.id,v)
 ledger.push({...v,id:++seq});period=month(v.date);scope='All';selected='All projects';direction='All';tab=2;scrollTo(0,0)})
}
function settle(id,draft,separate=false){
 if(guard())return
 let x=payments.find(y=>y.id===id);if(!x)return
 if(x.tx)return detail(x.tx)
 let found=separate?[]:ledger.filter(t=>same(t,x)&&!payments.some(y=>y.tx===t.id)&&t.loan==null)
 let incoming=x.flow==='Incoming'
 let choice=found.length?`<label>Matching transaction<select name=existing required>${found.map(t=>`<option value="${t.id}">${date(t.date)} · ${money(t.amount)} · #${t.id}</option>`).join('')}</select></label><p>Link this existing transaction. Its payment date will be used and cash flow will stay unchanged.</p><button type=button id=otherDate class=text>Different payment date</button>`:dateInput('Payment date','date',draft?.date||day(),'required max="'+day()+'"')+'<p>Confirming creates one completed transaction and links it to this payment.</p>'
 modal(incoming?'Mark received':'Mark paid',`<div class=match>${esc(x.name)}${amt(x.amount)}<small>Due ${date(x.due)} · ${x.scope} · ${x.project}</small></div>${choice}`,found.length?'Link transaction':'Create transaction',v=>{
 if(x.tx)return 'Already settled.'
 let t=found.find(y=>y.id===+v.existing)
 if(found.length&&(!t||payments.some(y=>y.tx===t.id)))return 'Choose an available transaction.'
 if(!t){if(!v.date||ledger.some(y=>same(x,y)&&y.date===v.date))return 'A matching transaction exists for this date. Close and reopen this payment to link it.'
 t={...x,...draft,date:v.date,id:++seq};ledger.push(t)}
 x.tx=t.id;period=month(t.date);scope='All';tab=1;scrollTo(0,0);detail(t.id)})
 if(found.length)$('#otherDate').onclick=()=>settle(id,draft,true)
}
function detail(id){
 let t=ledger.find(x=>x.id===id),x=payments.find(y=>y.tx===id)
 modal('Transaction #'+t.id,`<div class=match>${esc(t.name)}${amt(t.amount)}<small>${t.flow} · ${date(t.date)} · ${t.scope} · ${t.project}</small></div>${x?`<div class=linkedMsg>${ic('link')} Linked to payment #${x.id} · Settled<br><small>Counted once in ${fmt(t.date,{month:'long',year:'numeric'})}.</small></div>`:''}${!hidden?esc([t.category,t.notes,t.attachment].filter(Boolean).join(' · ')):''}`+btn('View transactions',`period='${month(t.date)}';scope='All';go(2)`,'soft','arrow-right'))
}
function subscription(id){
 if(guard())return
 let x=subs.find(y=>y.id===id)||{}
 modal(id?'Edit subscription':'New subscription',field('Subscription name','name',x.name)+pair(amount('Amount','amount',x.amount),sel('Billing cycle','cycle',['Monthly','Quarterly','Yearly'],x.cycle))+pair(dateInput('Next renewal','due',x.due),sel('Status','active',['Active','Cancelled'],x.active))+common(x),'Save subscription',v=>{
 if(v.active==='Active'&&!v.due)return 'Enter the next renewal date.'
 if(id)Object.assign(x,v);else subs.push({...v,id:++seq});scope='All';tab=3;scrollTo(0,0)})
}
function editLoan(i){
 if(guard())return
 let x=loans[i]
 modal(i?'Second loan':'Edit loan','<small>Manually reported · No repayment schedule assumed.</small>'+field('Lender','name',x.name)+field('Loan type','kind',x.kind,'text','')+amount('Outstanding','amount',x.amount,false)+amount('Next installment','next',x.next,false)+dateInput('Next installment date','due',x.due),'Save details',v=>{loans[i]={...v,next:paise(v.next)}})
}
function repay(i){
 if(guard())return
 let x=loans[i]
 modal('Record repayment',`<p>${esc(x.name)}</p>`+amount()+dateInput('Payment date','date',day(),'required max="'+day()+'"')+amount('Outstanding','amountAfter',undefined,false)+'<small>Optional new balance. No interest or principal split is assumed. Update the next installment separately.</small>','Record repayment',v=>{
 if(ledger.some(t=>t.loan===i&&v.date===t.date&&v.amount===t.amount))return 'This repayment is already recorded.'
 ledger.push({...v,name:x.name,category:'Loan repayment',scope:'Personal',flow:'Outgoing',project:'Unassigned',id:++seq,loan:i});if(v.amountAfter)x.amount=paise(v.amountAfter);period=month(v.date);scope='All'})
}
function searchMoney(){modal('Find a record',field('Name','search','','search','oninput="results(this.value)"')+'<div id=results></div>');results('')}
function results(q){$('#results').innerHTML=[...loans.map((x,i)=>[x.name,'go(4)']),...payments.map(x=>[x.name,'settle('+x.id+')']),...ledger.map(x=>[x.name,'detail('+x.id+')']),...subs.map(x=>[x.name,'subscription('+x.id+')'])].filter(([s])=>s&&s.toLowerCase().includes(q.toLowerCase())).map(([n,f])=>btn(esc(n),f,'slab')).join('')||'No matching records'}
render()

function openSettings(){location.href='../settings/'}
