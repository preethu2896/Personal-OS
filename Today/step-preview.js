// Display adapter for the design preview. No HealthKit connection or sample data.
const dailySteps = (() => {
 const dayKey = () => new Date(Date.now()+19800000).toISOString().slice(0,10)
 const key='life-os.preview.manualSteps'
 let fallback
 function manual(){
   let item=fallback
   try{item=JSON.parse(sessionStorage.getItem(key))||fallback}catch{}
   return item?.day===dayKey()?item.count:null
 }
 function log(value){
   fallback={day:dayKey(),count:Number(value)}
   try{sessionStorage.setItem(key,JSON.stringify(fallback))}catch{}
 }
 function status(record=null,local=manual(),today=dayKey()){
   const synced=record?.syncedAt?new Date(record.syncedAt):null
   const valid=synced&&Number.isFinite(+synced)
   const measured=valid&&record.day===today&&Number.isSafeInteger(record.count)&&record.count>=0
   const stamp=valid?synced.toLocaleString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''
   const sync=stamp?'Last synced '+stamp+' IST':'Never synced'
   const count=measured?record.count:local
   return {value:count==null?'Unavailable':count.toLocaleString('en-IN'),caption:!measured&&local!=null?'Manual · '+sync:sync,sync}
 }
 function description(){
   return '<p style="font-size:14px;margin:10px 0 14px">Apple Health · Disconnected<br>'+status().sync+'</p><p style="font-size:14px;margin-bottom:14px">Includes everyday indoor steps recorded while carrying your iPhone. No workout or location access needed. Manual totals stay in this preview tab.</p>'
 }
 return {status,description,log,manual,dayKey}
})()
