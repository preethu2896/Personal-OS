"""Concurrent offline workout starts in isolated local D1, never production."""
from playwright.sync_api import sync_playwright,expect
import subprocess
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4567/'
def click(a,n):a.locator('#trainingApp').get_by_role('button',name=n,exact=True).first.click()
def save(a):a.locator('dialog [type=submit]').click();expect(a.locator('dialog')).not_to_be_visible()
def sync(a):expect(a.locator('#state')).to_contain_text('Synced',timeout=20000)
def profile(b,key):
 c=b.new_context(viewport={'width':390,'height':844});c.add_cookies([dict(name='__Host-life',value=key,url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')]);a=c.new_page();a.set_default_timeout(15000);a.goto(base+'health');sync(a);a.locator('#workspacePage header').get_by_role('button',name='Training',exact=True).click();a.evaluate('navigator.serviceWorker.ready.then(()=>true)');return a
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);a=profile(b,'desktop');a.locator('.tr-live-options summary').click();click(a,'Restart training');save(a);sync(a);m=profile(b,'phone')
  m.locator('.tr-live-options summary').click();a.context.set_offline(True);m.context.set_offline(True)
  for page in [a,m]:
   click(page,'Track live · optional');click(page,'Add exercise');page.locator('#trPickSearch').fill('barbell bench');page.locator('#trPickList button').first.click();page.locator('[data-field=weight]').fill('20');page.locator('[data-field=weight]').blur();page.locator('[data-field=reps]').fill('8');page.locator('[data-field=reps]').blur();click(page,'Complete set 1');expect(page.locator('.tr-set.complete')).to_have_count(1)
  a.context.set_offline(False);sync(a);m.context.set_offline(False);expect(m.locator('#state')).to_contain_text('Conflicting edit',timeout=20000);m.locator('#workspacePage #sync').click();expect(m.get_by_role('button',name='Download local workout copy')).to_be_visible();expect(m.get_by_role('button',name='Use this device',exact=True)).not_to_be_visible();m.get_by_role('button',name='Use other device',exact=True).click();expect(m.locator('dialog')).not_to_be_visible();sync(m)
  count=m.evaluate('''async()=>{const {openJournal}=await import('/store.js');const j=await openJournal('life-os-owner-v1');const s=await j.snapshot();return s.records.filter(r=>r.kind==='training'&&r.entry.type==='session').length}''');assert count==1
  archives=m.evaluate('''()=>new Promise((resolve,reject)=>{const r=indexedDB.open('life-os-owner-v1');r.onsuccess=()=>{const q=r.result.transaction('meta').objectStore('meta').getAll();q.onsuccess=()=>resolve(q.result.filter(x=>x.id.startsWith('review:')&&x.local?.kind==='training').length)}})''');assert archives>=3
  print('PASS concurrent offline starts: one canonical session, no duplicate sets, explicit review, local archive and downloadable copy')
  b.close()
finally:
 host.terminate();host.wait(timeout=10)
