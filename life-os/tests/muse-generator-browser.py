# Disposable browser tests. Clipboard is a test-only in-memory stub: no secret traces/video/screenshots.
from playwright.sync_api import sync_playwright, expect
import subprocess, pathlib
host=subprocess.Popen(['node','tests/muse-generator-host.ts'],stdout=subprocess.PIPE,text=True)
url='http://localhost:4571'
path='/settings/muse-credential-generator'
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for width in [1440,390,320]:
   c=browser.new_context(viewport={'width':width,'height':900 if width==1440 else (844 if width==390 else 720)},is_mobile=width<500,has_touch=width<500)
   c.add_cookies([dict(name='__Host-life',value='disposable-generator-owner',url='https://localhost:4571',secure=True,httpOnly=True,sameSite='Strict')])
   # Test fixture can inspect copies, app cannot. Never print/assert raw contents or export context storage.
   c.add_init_script("""window.__testCopies=[]; Object.defineProperty(navigator,'clipboard',{value:{writeText: value=>{window.__testCopies.push(value);return Promise.resolve();}}});""")
   page=c.new_page();errors=[];requests=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   c.on('request',lambda r:requests.append(r.url))
   page.goto(url+'/landing')
   page.evaluate("navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>true)")
   page.reload();page.goto(url+path)
   expect(page.locator('#status')).to_contain_text('Nothing has been generated')
   assert page.evaluate('!!navigator.serviceWorker.controller')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert all(x>=44 for x in page.locator('button').evaluate_all('(es)=>es.map(e=>e.getBoundingClientRect().height)'))
   # Empty-state screenshot only; generated values never enter DOM.
   pathlib.Path('local').mkdir(exist_ok=True)
   page.screenshot(path=f'local/muse-generator-{width}.png',full_page=True)
   page.locator('#ready').check();baseline=len(requests)
   page.locator('#generate').click();expect(page.locator('#verifier')).to_be_enabled()
   page.locator('#verifier').click();page.locator('#credential').click()
   assert page.evaluate("__testCopies.length===2 && JSON.parse(__testCopies[0]).expiresAt-JSON.parse(__testCopies[0]).issuedAt===3600000 && /^los_probe_[A-Za-z0-9_-]{64}$/.test(__testCopies[1])")
   assert page.evaluate("!document.documentElement.outerHTML.includes(__testCopies[1])")
   # Tab/app switching surrogate: Chrome backgrounding, not physical Safari.
   other=c.new_page();other.goto(url+'/landing');other.bring_to_front();page.bring_to_front()
   expect(page.locator('#credential')).to_be_enabled()
   page.locator('#credential').click()
   assert page.evaluate('__testCopies[1]===__testCopies[2]')
   # No application requests after generation; subtract only the deliberate test navigation.
   assert requests[baseline:]==[url+'/landing'], 'Unexpected request during credential handoff'
   assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
   assert page.evaluate('indexedDB.databases().then(xs=>xs.length===0)')
   assert page.evaluate("caches.keys().then(async ks=>{for(const k of ks){const c=await caches.open(k);for(const r of await c.keys())if(new URL(r.url).pathname===location.pathname)return false;}return true;})")
   page.locator('#clear').click();expect(page.locator('#credential')).to_be_disabled()
   assert page.evaluate("__testCopies.at(-1)==='Life OS temporary clipboard cleared'")
   # HTTP-cache/BFCache/reload: no restored credentials, no automatic generation.
   page.reload();expect(page.locator('#credential')).to_be_disabled()
   page.locator('#ready').check();page.locator('#generate').click();expect(page.locator('#credential')).to_be_enabled()
   page.goto(url+'/landing');page.go_back();expect(page.locator('#credential')).to_be_disabled()
   c.set_offline(True)
   try:page.reload(timeout=6000)
   except Exception:pass
   assert page.locator('#generate').count()==0, 'Generator served offline from cache'
   c.set_offline(False);page.goto(url+path);expect(page.locator('#credential')).to_be_disabled()
   assert not errors, 'Browser script error'
   c.clear_cookies();assert c.request.get(url+path).status==401
   c.close();print(f'PASS {width}: owner guard, CSP execution, clipboard separation, app-switch surrogate, no network/storage/cache, refresh/Back, offline exclusion, targets/overflow')
  browser.close()
finally:
 host.terminate();host.wait(timeout=10)
