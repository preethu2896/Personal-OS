// UI review only. No credentials, payment imports or network calls.
const dodoPreview=(()=>{
 const key='life-os.design.dodo',required='Zipora'
 function projects(){return [...new Set([required,...JSON.parse(sessionStorage.getItem(key)||'[]')])]}
 function save(names){sessionStorage.setItem(key,JSON.stringify(names))}
 // This input models an already verified feed. Trust must be established server-side in Phase 5.
 function unique(records,allowed){
  const all=new Map(),conflicts=new Set()
  for(const r of records){
   if(r.verified!==true||!r.id||!['payment','refund'].includes(r.type)||!Number.isSafeInteger(r.paise)||r.paise<=0)continue
   const id=r.type+':'+r.id,old=all.get(id)
   if(old&&['project','paymentId','paise','date'].some(k=>old[k]!==r[k]))conflicts.add(id)
   all.set(id,r)
  }
  const result=[]
  for(const [id,r] of all){
   if(conflicts.has(id))continue
   const parent=r.type==='payment'?r:all.get('payment:'+r.paymentId)
   if(!parent||conflicts.has('payment:'+parent.id)||!allowed.includes(parent.project)||r.project&&r.project!==parent.project)continue
   result.push({...r,project:parent.project})
  }
  return result
 }
 function panel(name,month='',mask=false,source=[]){
  if(!projects().includes(name))return ''
  const rows=unique(source,projects()).filter(x=>x.project===name&&(!month||x.date.slice(0,7)===month.slice(0,7)))
  const format=n=>mask?'••••':(n/100).toLocaleString('en-IN',{style:'currency',currency:'INR'})
  const total=rows.reduce((a,r)=>a+(r.type==='payment'?1:-1)*r.paise,0)
  return '<div class="dodoFeed"><b>Dodo Payments · '+name+'</b><small>Not connected</small>'+(rows.length?rows.map(r=>'<p>'+(r.type==='payment'?'Payment':'Refund')+' · '+format(r.paise)+'</p>').join('')+(rows.some(r=>r.type==='payment')?'<strong>Net revenue · '+format(total)+'</strong>':''):'<p>No verified payments or refunds.</p>')+'</div>'
 }
 return {projects,save,unique,panel,required}
})()
