"""Isolated D1 fixtures only. Run tests/browser-host.ts --devices first."""
from playwright.sync_api import sync_playwright,expect
import json,sys,time,subprocess,atexit
if "--host" in sys.argv:
 host=subprocess.Popen(["node","tests/browser-host.ts","--devices"],stdout=subprocess.PIPE,text=True)
 assert host.stdout.readline().strip()=="Ready"
 atexit.register(lambda:(host.terminate(),host.wait(timeout=10)))
base='http://localhost:4567/'
errors=[]
def profile(browser,w,key):
 c=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 844 if w==390 else 720},is_mobile=w<500,has_touch=True)
 c.add_cookies([dict(name='__Host-life',value=key,url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')])
 a=c.new_page();a.set_default_timeout(15000);a.on('pageerror',lambda e:errors.append(str(e)))
 a.goto(base+'health');expect(a.locator('#state')).to_contain_text('Synced',timeout=30000)
 a.locator('#workspacePage header').get_by_role('button',name='Training',exact=True).click()
 return a

def click(a,n):
 el=a.locator('#trainingApp').get_by_role('button',name=n,exact=True).first
 (el.tap if a.viewport_size['width']<500 else el.click)()
def save(a):a.locator('dialog button[type=submit]').click();expect(a.locator('dialog')).not_to_be_visible()
def synced(a):expect(a.locator('#state')).to_contain_text('Synced',timeout=20000)
def nooverflow(a):assert a.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 a=profile(b,1440,'desktop');click(a,'Dashboard');expect(a.locator('#trainingApp')).to_contain_text('Training is paused')
 for w,h in [(1440,900),(390,844),(320,720)]:
  a.set_viewport_size({'width':w,'height':h});nooverflow(a);a.screenshot(path=f'local/training-{w}-paused.png',full_page=True)
 a.locator('.tr-live-options summary').click();click(a,'Restart training');save(a);click(a,'Track live · optional');expect(a.locator('.tr-session')).to_be_visible();click(a,'Add exercise')
 a.locator('#trPickSearch').fill('barbell bench');a.locator('#trPickList button').first.click();expect(a.locator('dialog')).not_to_be_visible()
 a.locator('[data-field=weight]').fill('40');a.locator('[data-field=weight]').blur();a.locator('[data-field=reps]').fill('10');a.locator('[data-field=reps]').blur();click(a,'Complete set 1');expect(a.locator('.tr-set.complete')).to_have_count(1);synced(a)
 expect(a.locator('.tr-rest')).to_contain_text('1:')
 for w,h in [(1440,900),(390,844),(320,720)]:
  a.set_viewport_size({'width':w,'height':h});nooverflow(a);a.screenshot(path=f'local/training-{w}-workout.png',full_page=True)
 a.reload();expect(a.locator('.tr-set.complete')).to_have_count(1);expect(a.locator('.tr-rest')).to_be_visible();synced(a)
 m=profile(b,390,'phone');click(m,'Workout');expect(m.locator('.tr-set.complete')).to_have_count(1)
 click(a,'Pause');expect(a.locator('.tr-session').get_by_role('button',name='Resume',exact=True)).to_be_visible();synced(a);before=a.locator('[data-rest]').inner_text();time.sleep(1.2);assert before==a.locator('[data-rest]').inner_text();click(a,'Resume');synced(a)
 click(a,'+ Add set');a.context.set_offline(True);inputs=a.locator('[data-field=weight]');inputs.nth(1).fill('35');inputs.nth(1).blur();a.locator('[data-field=reps]').nth(1).fill('12');a.locator('[data-field=reps]').nth(1).blur();click(a,'Complete set 2');expect(a.locator('.tr-set.complete')).to_have_count(2);a.reload();expect(a.locator('.tr-set.complete')).to_have_count(2)
 a.context.set_offline(False);synced(a);m.reload();synced(m);expect(m.locator('.tr-set.complete')).to_have_count(2)
 click(a,'Finish workout');save(a);synced(a);click(a,'History');expect(a.locator('#trainingApp')).to_contain_text('820 kg');click(a,'Review');a.locator('[data-field=weight]').first.fill('30');a.locator('[data-field=weight]').first.blur();save(a);synced(a);click(a,'History');expect(a.locator('#trainingApp')).to_contain_text('720 kg')
 click(a,'Review');click(a,'Save as routine');save(a);synced(a);click(a,'Routines');expect(a.locator('#trainingApp')).to_contain_text('1 exercises')
 click(a,'Optional templates');a.get_by_role('button',name='Push',exact=True).click();a.locator('dialog [name=name]').fill('Fixture push');save(a);synced(a)
 click(a,'Schedule');click(a,'Edit week');a.select_option('dialog [name=day1]',label='Fixture push');save(a);synced(a)
 click(a,'Exercises');a.locator('#trSearch').fill('bench');expect(a.locator('.tr-library')).to_contain_text('Bench Press');a.select_option('#trGroup','1');nooverflow(a)
 a.locator('.tr-library button').first.click();expect(a.locator('dialog')).to_contain_text('Primary: Chest');a.get_by_role('button',name='Close',exact=True).click();expect(a.locator('dialog')).not_to_be_visible();a.locator('.tr-library button').first.click();a.go_back();expect(a.locator('dialog')).not_to_be_visible()
 click(a,'Custom exercise');a.locator('dialog [name=name]').fill('Fixture custom press');a.locator('dialog [name=equipment]').fill('Cable');a.locator('dialog [name=instructions]').fill('Original isolated reference instructions.');a.select_option('dialog [name=primary]',['1']);a.select_option('dialog [name=secondary]',['4']);save(a);synced(a)
 a.locator('#trSearch').fill('Fixture');a.locator('.tr-library button').first.click();a.get_by_role('button',name='Edit',exact=True).last.click();a.locator('dialog [name=name]').fill('Fixture renamed press');save(a);synced(a);expect(a.locator('.tr-library')).to_contain_text('Fixture renamed')
 click(a,'Progress');expect(a.locator('#trainingApp')).to_contain_text('Estimated 1RM');a.screenshot(path='local/training-progress.png',full_page=True)
 assert not errors,errors
 print('PASS 1440/390/320 layouts, paused state, active logging, refresh, rest recovery, isolated cross-browser sync, offline replay, history correction, templates, schedule, library, sheets and progress')
 b.close()
