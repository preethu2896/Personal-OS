# Real Chromium + disposable local D1. Clipboard stub stays in test memory, never logged/exported.
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import subprocess,json
host=subprocess.Popen(['node','tests/muse-permanent-host.ts'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4571';evidence=[];out=Path('docs/review/settings');out.mkdir(parents=True,exist_ok=True)
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for width,height in [(1440,900),(390,844),(320,720)]:
   c=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
   c.add_cookies([dict(name='__Host-life',value='disposable-generator-owner',url='https://localhost:4571',secure=True,httpOnly=True,sameSite='Strict')])
   c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:x=>{window.__fixtureCopy=x;return Promise.resolve();}}});")
   p=c.new_page();p.set_default_timeout(6000);p.route('https://**',lambda r:r.abort())
   errors=[];p.on('pageerror',lambda e:errors.append(e.name))
   p.goto(base+'/settings');panel=p.locator('#museSettings')
   def click(op): panel.locator('[data-action="'+op+'"]').click()
   def confirm(op):
    click(op);d=p.locator('dialog[open]');expect(d).to_be_visible()
    assert d.bounding_box()['y']>=0 and d.bounding_box()['height']<=height
    d.locator('[type=submit]').click();expect(d).not_to_be_visible()
   def status(code):
    assert p.evaluate("fetch('/api/muse/v1/status',{headers:{Authorization:'Bearer '+window.__fixtureCopy}}).then(r=>r.status)")==code
   expect(panel).to_contain_text('Not configured' if width==1440 else 'Revoked')
   click('enroll');p.locator('dialog [aria-label=Close]').click()
   expect(panel).not_to_contain_text('Awaiting verification')
   if width==390:
    def dropped(r):
     assert r.fetch().status==200
     r.abort()
    p.route('**/api/muse/settings',dropped,times=1)
    confirm('enroll');expect(panel).to_contain_text('Registration unconfirmed');click('retry')
   else:confirm('enroll')
   expect(panel).to_contain_text('Awaiting verification')
   p.evaluate('window.goodCopy=navigator.clipboard.writeText;navigator.clipboard.writeText=async()=>{throw Error()};true')
   click('copy');expect(panel).to_contain_text('Copy blocked')
   p.evaluate('navigator.clipboard.writeText=window.goodCopy;true')
   click('copy')
   assert p.evaluate("/^los_muse_[A-Za-z0-9_-]{64}$/.test(window.__fixtureCopy)")
   assert p.evaluate("!document.documentElement.outerHTML.includes(window.__fixtureCopy)")
   assert p.evaluate("!Object.values(localStorage).join('').includes(window.__fixtureCopy) && !Object.values(sessionStorage).join('').includes(window.__fixtureCopy)")
   p.evaluate('window.__saved=window.__fixtureCopy');click('clear')
   assert p.evaluate("window.__fixtureCopy!==window.__saved")
   panel.locator('[data-scope]').first.check();expect(panel.locator('#saveRow')).to_be_visible()
   click('reset');expect(panel.locator('[data-scope]').first).not_to_be_checked()
   for a in ['read','write']:panel.locator(f'[data-scope="water:{a}"]').check()
   confirm('permissions');expect(panel).to_contain_text('Permissions saved')
   p.evaluate("window.__fixtureCopy=window.__saved");status(200)
   assert p.evaluate("fetch('/api/today',{headers:{Authorization:'Bearer '+window.__fixtureCopy}}).then(r=>r.status)")==403
   click('refresh');expect(panel).to_contain_text('Connected')
   p.reload();expect(panel).to_contain_text('Connected')
   assert panel.locator('[data-scope]:checked').count()==2 and panel.locator('[data-scope]').count()==6
   assert p.evaluate('innerWidth')==width and p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert panel.locator('[data-action=copy]').count()==0
   p.evaluate("window.scrollTo(0,0)");p.wait_for_timeout(350)
   assert panel.locator('label').evaluate_all('ls=>ls.every(l=>l.offsetWidth>=44 && l.offsetHeight>=44)')
   if width<500:
    expect(p.locator('nav a[aria-label=Settings] small')).to_be_visible()
    p.screenshot(path=str(out/f'viewport-{width}.png'))
   p.screenshot(path=str(out/f'after-{width}.png'),full_page=True,style='@media(max-width:760px){body nav{position:absolute!important;top:'+str(p.evaluate('document.documentElement.scrollHeight-78'))+'px!important;bottom:auto!important}}')
   for id in ['upcoming','history','manage']:
    panel.locator('#'+id+' summary').click()
   expect(panel.locator('#upcoming')).to_contain_text('Personal Gmail')
   expect(panel.locator('#history')).to_contain_text('200')
   confirm('rotate');click('copy');status(200)
   confirm('disable');expect(panel).to_contain_text('Disabled');status(401)
   confirm('enable');status(200)
   confirm('revoke');expect(panel).to_contain_text('Revoked');status(401)
   c.set_offline(True);click('refresh');expect(panel).to_contain_text('Connection error')
   c.set_offline(False);click('refresh');expect(panel).to_contain_text('Revoked')
   p.locator('#checkSync').click()
   p.get_by_role('button',name='Edit daily water target').click()
   p.locator('dialog input').fill('2600');p.locator('dialog [type=submit]').click();expect(p.locator('#waterGoal')).to_have_text('2.6 L')
   p.get_by_role('button',name='Review training requests').click();expect(p.locator('dialog')).to_contain_text('No pending training')
   p.locator('dialog [aria-label=Close]').click()
   p.get_by_role('button',name='Remove browser access').click();expect(p.locator('dialog')).to_contain_text('queued edits')
   p.locator('dialog [aria-label=Close]').click()
   for name in ['Today','Health','Planner','Projects','Money','Settings']:
    nav=p.locator('nav a[aria-label="'+name+'"]');nav.click();expect(nav).to_have_attribute('aria-current','page');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not errors,errors
   c.close();evidence.append({'width':width,'height':height,'credentialLifecycle':True,'grantsPersist':True,'unsupportedScopesDisabled':True,'ownerRouteSeparation':True,'noTokenInDOMOrWebStorage':True,'noOverflow':True,'sixPageNavigation':True,'clipboard':'memory stub, Chromium'})
   print('PASS Settings',width,flush=True)
  browser.close();(out/'browser-evidence.json').write_text(json.dumps(evidence,indent=2)+'\n')
finally:host.terminate();host.wait(timeout=10)
