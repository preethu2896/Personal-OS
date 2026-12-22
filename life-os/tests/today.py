"""Browser acceptance tests. Run with the web directory served on localhost."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
url=os.getenv("TODAY_URL","http://127.0.0.1:3000/local/")
shots=Path(os.getenv("SHOTS","/workspace/shared/Today/local-shots"))
shots.mkdir(exist_ok=True)
p=sync_playwright().start()
browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
errors=[]
for w,h in [(1440,900),(390,844),(320,720)]:
 c=browser.new_context(viewport={'width':w,'height':h},is_mobile=w<760,has_touch=w<760)
 a=c.new_page()
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.set_default_timeout(3500)
 a.goto(url)
 print(w,errors,a.locator('#state').text_content(),flush=True)
 a.wait_for_selector('main:not([hidden])')
 a.evaluate("document.fonts.ready")
 a.evaluate("navigator.serviceWorker.ready.then(()=>true)")
 a.wait_for_function("!!navigator.serviceWorker.controller")
 def fits():
  assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  assert a.evaluate('!document.querySelector("dialog[open]") || document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
 fits()
 a.screenshot(path=shots/f'{w}.png')
 a.screenshot(path=shots/f'{w}-full.png',full_page=True)
 if w<760:
  a.set_viewport_size({'width':w,'height':a.evaluate('document.documentElement.scrollHeight')})
  a.screenshot(path=shots/f'{w}-full.png')
  a.set_viewport_size({'width':w,'height':h})
 def btn(name):a.get_by_role('button',name=name,exact=True).first.click()
 def field(name):return a.locator(f'dialog [name={name}]')
 def save(name):
  fits()
  btn(name)
  expect(a.locator("dialog")).not_to_be_visible()
 def snap():return a.evaluate("async()=>{const db=await (await import('./store.js')).openJournal();const data=await db.snapshot();db.close();return data}")
 def ready():a.wait_for_selector('main:not([hidden])')
 def reload():a.reload();ready()
 def stored():return {r['kind']:r for r in snap()['records']}
 btn('Choose priority 1')
 field("title").fill('Temporary test')
 field("urgent").check()
 save('Save priority')
 expect(a.locator('.needs')).to_contain_text('Temporary test')
 reload()
 task=stored()['task']
 c.set_offline(True)
 expect(a.locator('#state')).to_contain_text('Offline')
 a.locator('.chip button').click()
 expect(a.locator('.card .value').first).to_contain_text('250 ml')
 btn("Edit priority 1")
 field('title').fill("Updated task")
 save('Save priority')
 a.locator('.paper').click()
 field('note').fill('Local note <test> & text')
 save('Add note')
 assert snap()['pending']==3,snap()
 reload()
 expect(a.locator('.journal-items')).to_have_text('Local note <test> & text')
 expect(a.locator('.card .value').first).to_contain_text('250 ml')
 expect(a.locator('.priority')).to_contain_text('Updated task')
 s=stored()
 assert task['id']==s['task']['id'] and s['task']['revision']==2 and s['priorities']['slots']==[task['id'],None,None]
 assert snap()['pending']==3
 c.set_offline(False)
 a.wait_for_function("document.querySelector('#state').textContent==='Saved on this device'")
 reload()
 assert snap()['pending']==0 and len(snap()['records'])==4
 a.locator('.priority input').check()
 expect(a.locator('.needs')).not_to_contain_text('Updated task')
 btn('Add block')
 field("name").fill("Schedule check")
 field("start").fill("11:05")
 field("finish").fill("11:55")
 save('Save block')
 expect(a.locator('.tick .event')).to_have_text("11:05 Schedule check")
 def arc():return a.locator('#ring circle[r="103"]')
 expect(arc()).to_have_attribute('stroke-dasharray','50 1440')
 reload()
 btn("Full day")
 btn("Inspect 11:00")
 a.locator("dialog form button").first.click()
 field('finish').fill('11:40')
 save('Save block')
 expect(arc()).to_have_attribute('stroke-dasharray','35 1440')
 assert len([r for r in snap()['records'] if r['kind']=='block'])==1
 btn('Next day')
 expect(a.locator('.tick .event')).to_have_count(0)
 btn('Today')
 expect(a.locator('.tick .event')).to_have_count(1)
 fits()
 # A read of the old revision stays open in the second editor.
 b=c.new_page();b.goto(url);b.wait_for_selector('main:not([hidden])')
 b.get_by_role('button',name='Edit priority 1').click()
 btn('Edit priority 1')
 field('title').fill('New revision')
 save('Save priority')
 b.locator('input[name=title]').fill('Stale revision')
 b.get_by_role('button',name='Save priority').click()
 expect(b.locator('#err')).to_contain_text('another tab')
 b.close()
 assert stored()['task']['title']=='New revision'
 # Isolate transport failure from app state in this disposable browser.
 assert a.evaluate("""async()=>{
  const m=await import('./store.js'), db=await m.openJournal('ack-test')
  const item={kind:'water',id:crypto.randomUUID(),ml:250}
  await db.save([item])
  let original
  try{await db.flush(async cmd=>{original=cmd;await db.receive(cmd);throw Error('dropped')})}catch(e){if(e.message!=='dropped')throw e}
  if((await db.snapshot()).pending!==1)return false
  db.close()
  const next=await m.openJournal('ack-test')
  await Promise.all([next.flush(),next.flush()])
  try{await next.receive({...original,items:[]});return false}catch(e){if(!e.message.includes('reused'))throw e}
  const s=await next.snapshot()
  next.close()
  return s.pending===0&&s.records.length===1&&s.records[0].revision===1
 }""")
 # Priority reassignment must keep a single underlying task.
 btn('Tasks')
 btn('New task')
 field('title').fill('Another task')
 save('Save task')
 btn('Choose priority 2')
 btn('Another task')
 save('Save priority')
 btn('Edit priority 2')
 field('slot').select_option('2')
 save('Save priority')
 reload()
 expect(a.locator('.task-title').nth(2)).to_have_text('Another task')
 assert len([r for r in snap()['records'] if r['kind']=='task'])==2
 btn('Edit priority 3')
 field('slot').select_option('')
 save('Save priority')
 assert stored()['priorities']['slots']==[task['id'],None,None]
 a.locator('.glasses').click()
 field('amount').fill('125')
 save('Log water')
 expect(a.locator('.card .value').first).to_contain_text('375 ml')
 a.locator('.glasses').click()
 btn('Undo last 125 ml')
 expect(a.locator('dialog')).not_to_be_visible()
 reload()
 expect(a.locator('.card .value').first).to_contain_text('250 ml')
 assert not errors,errors
 print(w,'passed',flush=True)
 c.close()
browser.close()
p.stop()
