# Real Chromium + disposable local D1. Clipboard stub stays in test memory, never logged/exported.
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import subprocess,json
host=subprocess.Popen(['node','tests/muse-permanent-host.ts'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4571';evidence=[];out=Path('docs/review/muse-permanent');out.mkdir(parents=True,exist_ok=True)
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for width,height in [(1440,900),(390,844),(320,720)]:
   c=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
   c.add_cookies([dict(name='__Host-life',value='disposable-generator-owner',url='https://localhost:4571',secure=True,httpOnly=True,sameSite='Strict')])
   c.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:x=>{window.__fixtureCopy=x;return Promise.resolve();}}});")
   p=c.new_page();p.goto(base+'/settings');panel=p.locator('#museSettings');expect(panel).to_contain_text('Disconnected')
   assert p.evaluate('innerWidth')==width and p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   panel.locator('#museConfirm').check();panel.get_by_role('button',name='Create credential',exact=True).click();expect(panel.get_by_role('button',name='Copy credential for Muse Vault')).to_be_enabled()
   panel.get_by_role('button',name='Copy credential for Muse Vault').click()
   assert p.evaluate("/^los_muse_[A-Za-z0-9_-]{64}$/.test(window.__fixtureCopy)")
   assert p.evaluate("!document.documentElement.outerHTML.includes(window.__fixtureCopy)")
   assert p.evaluate("!Object.values(localStorage).join('').includes(window.__fixtureCopy) && !Object.values(sessionStorage).join('').includes(window.__fixtureCopy)")
   for a in ['read','write']:panel.locator(f'[data-scope="water:{a}"]').check()
   panel.locator('#museConfirm').check();panel.get_by_role('button',name='Save permissions',exact=True).click();expect(panel.locator('[role=status]')).to_contain_text('Saved')
   assert p.evaluate("fetch('/api/muse/v1/status',{headers:{Authorization:'Bearer '+window.__fixtureCopy}}).then(r=>r.status)")==200
   panel.get_by_role('button',name='Refresh status',exact=True).click();expect(panel).to_contain_text('Connected')
   assert panel.locator('[data-scope="payments:write"]').is_disabled()
   assert p.evaluate("fetch('/api/today',{headers:{Authorization:'Bearer '+window.__fixtureCopy}}).then(r=>r.status)")==403
   p.screenshot(path=str(out/f'settings-{width}.png'),full_page=True)
   # Rotation uses the same secure-handoff slot; old key is kept only in test memory.
   panel.get_by_role('button',name='Clear memory and clipboard',exact=True).click();p.evaluate("window.__oldFixtureKey=undefined")
   # Re-copy is intentionally impossible after Clear: test rotate from owner state.
   panel.locator('#museConfirm').check();panel.get_by_role('button',name='Rotate credential',exact=True).click();expect(panel.get_by_role('button',name='Copy credential for Muse Vault')).to_be_enabled();panel.get_by_role('button',name='Copy credential for Muse Vault').click()
   assert p.evaluate("fetch('/api/muse/v1/status',{headers:{Authorization:'Bearer '+window.__fixtureCopy}}).then(r=>r.status)")==200
   panel.locator('#museConfirm').check();panel.get_by_role('button',name='Disable access',exact=True).click();expect(panel).to_contain_text('Disabled')
   assert p.evaluate("fetch('/api/muse/v1/status',{headers:{Authorization:'Bearer '+window.__fixtureCopy}}).then(r=>r.status)")==401
   panel.locator('#museConfirm').check();panel.get_by_role('button',name='Enable access',exact=True).click();expect(panel.get_by_role('button',name='Disable access',exact=True)).to_be_visible()
   panel.locator('#museConfirm').check();panel.get_by_role('button',name='Disconnect and revoke',exact=True).click();expect(panel).to_contain_text('Disconnected')
   assert p.evaluate("fetch('/api/muse/v1/status',{headers:{Authorization:'Bearer '+window.__fixtureCopy}}).then(r=>r.status)")==401
   p.reload();expect(p.locator('#museSettings')).to_contain_text('Disconnected')
   c.set_offline(True);panel.get_by_role('button',name='Refresh status',exact=True).click();expect(panel).to_contain_text('Unavailable')
   c.set_offline(False);panel.get_by_role('button',name='Refresh status',exact=True).click();expect(panel).to_contain_text('Disconnected')
   for name in ['Today','Health','Planner','Projects','Money','Settings']:
    nav=p.locator('nav a[aria-label="'+name+'"]');nav.click();expect(nav).to_have_attribute('aria-current','page');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   c.close();evidence.append({'width':width,'height':height,'settingsEnrollment':True,'grants':True,'rotationDisableEnableRevoke':True,'unsupportedScopesDisabled':True,'ownerRouteSeparation':True,'noTokenInDOMOrWebStorage':True,'noOverflow':True,'sixPageNavigation':True,'clipboard':'test-only in-memory stub, not physical Safari'})
   print('PASS',width,'Settings enrollment/grants/rotation/disable/revoke, scope boundaries, storage, refresh and six-page navigation',flush=True)
  browser.close();(out/'browser-evidence.json').write_text(json.dumps(evidence,indent=2)+'\n')
finally:host.terminate();host.wait(timeout=10)
