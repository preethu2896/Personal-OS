"""Completed-workout logger against disposable D1; no production account."""
from playwright.sync_api import sync_playwright,expect
import subprocess,datetime
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4567/'
def button(a,n):return a.locator('#trainingApp').get_by_role('button',name=n,exact=True).first
def sync(a):expect(a.locator('#state')).to_contain_text('Synced',timeout=20000)
def profile(b,key,w=390):
 c=b.new_context(viewport={'width':w,'height':900 if w==1440 else 844 if w==390 else 720},has_touch=True,is_mobile=w<500);c.add_cookies([dict(name='__Host-life',value=key,url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')]);a=c.new_page();a.set_default_timeout(15000);a.goto(base+'health');sync(a);a.locator('#workspacePage header').get_by_role('button',name='Training',exact=True).click();return a
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);a=profile(b,'desktop');errors=[];a.on('pageerror',lambda e:errors.append(str(e)))
  button(a,'Log completed workout').click();expect(a.locator('.tr-completed')).to_be_visible();expect(a.locator('.tr-rest')).to_have_count(0)
  a.locator('[data-draft="header:date"]').fill('2026-06-01');a.locator('[data-draft="header:name"]').fill('Isolated completed workout');button(a,'Add exercise').click();a.locator('#trPickSearch').fill('barbell bench');a.locator('#trPickList button').first.click();expect(a.locator('dialog')).not_to_be_visible()
  a.locator('[aria-label="Exercise 1 set 1 weight"]').fill('40');a.locator('[aria-label="Exercise 1 set 1 reps"]').fill('10');button(a,'Add set').click();a.locator('[aria-label="Exercise 1 set 2 weight"]').fill('40');a.locator('[aria-label="Exercise 1 set 2 reps"]').fill('10');a.locator('[data-draft="header:notes"]').fill('Isolated test notes');expect(a.locator('#trDraftStatus')).to_contain_text('saved on this device')
  a.reload();expect(a.locator('.tr-completed')).to_be_visible();expect(a.locator('[aria-label="Exercise 1 set 2 weight"]')).to_have_value('40')
  for w,h in [(1440,900),(390,844),(320,720)]:
   a.set_viewport_size({'width':w,'height':h});assert a.evaluate('document.documentElement.scrollWidth<=innerWidth+1');assert a.locator('.tr-exercise h3').first.bounding_box()['width']>=180;a.screenshot(path=f'local/retrospective-{w}.png',full_page=True)
  a.evaluate('navigator.serviceWorker.ready.then(()=>true)');a.context.set_offline(True);button(a,'Save completed workout').click();expect(a.locator('.tr-session')).to_contain_text('Duration not logged');expect(a.locator('.tr-rest')).to_have_count(0);a.reload();expect(a.locator('.tr-session')).to_contain_text('2026-06-01');a.context.set_offline(False);sync(a)
  button(a,'History').click();expect(a.locator('#trainingApp')).to_contain_text('800 kg');m=profile(b,'phone',320);button(m,'History').click();expect(m.locator('#trainingApp')).to_contain_text('Isolated completed workout');button(m,'Review').click();m.locator('[data-field=weight]').first.fill('30');m.locator('[data-field=weight]').first.blur();m.locator('dialog [type=submit]').click();sync(m);button(m,'History').click();expect(m.locator('#trainingApp')).to_contain_text('700 kg');assert not errors,errors
  button(m,'Review').click();button(m,'Save as routine').click();m.locator('dialog [type=submit]').click();expect(m.locator('dialog')).not_to_be_visible();button(m,'Routines').click();m.locator('[data-tr^="completedRoutineLog:"]').first.click();expect(m.locator('.tr-completed')).to_be_visible();expect(m.locator('[aria-label="Exercise 1 set 1 weight"]')).to_have_value('');expect(m.locator('.tr-rest')).to_have_count(0);button(m,'Discard draft').click();m.locator('dialog [type=submit]').click();expect(m.locator('dialog')).not_to_be_visible()
  print('PASS retrospective date/sets/notes, optional unknown duration, local draft refresh, 1440/390/320px, offline save/replay, cross-browser history and corrected PR volume')
  b.close()
finally:host.terminate();host.wait(timeout=10)
