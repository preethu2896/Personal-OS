# Disposable localhost verification, not physical iPhone Safari. No operator config or real records.
from playwright.sync_api import sync_playwright, expect
import subprocess, json
from pathlib import Path
proof=[]
output=Path("docs/review/muse-retirement");output.mkdir(parents=True,exist_ok=True)
host=subprocess.Popen(['node','tests/muse-retirement-host.ts'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4571';path='/settings/muse-credential-generator'
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for w,h in [(1440,900),(390,844),(320,720)]:
   c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500)
   c.add_cookies([dict(name='__Host-life',value='disposable-generator-owner',url='https://localhost:4571',secure=True,httpOnly=True,sameSite='Strict')])
   p=c.new_page();p.goto(base+'/landing')
   p.evaluate("navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>true)")
   p.reload();assert p.evaluate('!!navigator.serviceWorker.controller')
   # Deliberate stale test HTML proves a cache entry cannot resurrect retired setup.
   p.evaluate("caches.open('test-stale-setup').then(c=>c.put('/settings/muse-credential-generator',new Response('<h1>stale setup fixture</h1>',{headers:{'Content-Type':'text/html'}})))")
   for _ in range(2):
    r=p.goto(base+path);assert r.status==410
    assert r.json()=={'error':'setup_retired'}
    assert 'no-store' in r.headers['cache-control'] and r.headers['cdn-cache-control']=='no-store'
    assert p.locator('#generate,#verifier,#credential,script[src]').count()==0
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   r=p.reload();assert r.status==410
   p.screenshot(path=str(output/f'retired-{w}.png'),full_page=False)
   p.goto(base+'/landing');p.go_back();expect(p.locator('body')).to_contain_text('setup_retired')
   c.set_offline(True)
   try:p.reload(timeout=6000)
   except Exception:pass
   assert 'stale setup fixture' not in p.locator('body').inner_text()
   assert p.locator('#generate,#verifier,#credential,script[src]').count()==0
   c.set_offline(False);p.goto(base+'/today')
   for name in ['Health','Planner','Projects','Money','Settings','Today']:
    nav=p.locator('nav a[aria-label="'+name+'"]');nav.click();expect(nav).to_have_attribute('aria-current','page')
    assert p.evaluate('innerWidth')==w
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   p.reload();expect(p.locator('nav a[aria-label=Today]')).to_have_attribute('aria-current','page')
   p.locator('nav a[aria-label=Health]').click();p.go_back();expect(p.locator('nav a[aria-label=Today]')).to_have_attribute('aria-current','page')
   assert c.request.get(base+path).status==410
   assert c.request.post(base+path).status==405
   probe=c.request.post(base+'/api/muse/connectivity',data={'operation':'connectivity.check','protocol':'life-os-connectivity/1','requestId':'00000000-0000-4000-8000-000000000003'})
   assert probe.status==401 and probe.json()=={'error':'unauthorized'}
   c.clear_cookies();assert c.request.get(base+path).status==401
   proof.append({'viewport':{'width':w,'height':h},'ownerStatus':410,'anonymousStatus':401,'unsupportedMethodStatus':405,'connectivityUnauthorizedStatus':401,'cacheControl':r.headers['cache-control'],'cdnCacheControl':r.headers['cdn-cache-control'],'activeServiceWorker':True,'staleCachedSetupIgnored':True,'offlineSetupNotServed':True,'refreshAndBack':True,'navigation':['Today','Health','Planner','Projects','Money','Settings'],'horizontalOverflow':False,'browser':'Chromium, simulated mobile, not physical Safari'})
   c.close();print(f'PASS {w}x{h}: owner 410/anonymous 401, no UI/scripts, no-store, active SW ignores stale cache/offline, reload/Back, all-page navigation and no overflow',flush=True)
  b.close()
  (output/"browser-evidence.json").write_text(json.dumps(proof,indent=2)+"\n")
finally:host.terminate();host.wait(timeout=10)
