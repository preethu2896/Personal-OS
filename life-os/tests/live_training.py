"""Read-only production Training check. No workout writes or fixture imports.
Temporary test browser approval is revoked in finally. Secrets never printed.
"""
from playwright.sync_api import sync_playwright,expect
import subprocess,os,re,json,sys
base=os.environ['LIFE_OS_URL'].rstrip('/')
env=dict(os.environ,XDG_CONFIG_HOME=os.getcwd()+'/.wrangler/private',WRANGLER_SEND_METRICS='false',WRANGLER_LOG='error')
reference=None;stage='startup';writes=[];errors=[]
def operator(action):
 r=subprocess.run(['node','local/approve-device.mjs',action,reference],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=70)
 if r.returncode:raise RuntimeError('Temporary browser '+action+' failed')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);c=b.new_context(viewport={'width':1440,'height':900},has_touch=True)
 def restrict(route):
  if route.request.method!='GET':writes.append(True);route.abort()
  else:route.continue_()
 c.route('**/api/today**',restrict);a=c.new_page();a.set_default_timeout(18000);a.on('pageerror',lambda e:errors.append(str(e)))
 def button(n):return a.get_by_role('button',name=n,exact=True).first
 def training(n):return a.locator('#trainingApp').get_by_role('button',name=n,exact=True).first
 try:
  a.goto(base+'/health?training-check=1',timeout=45000);expect(a.locator('output')).to_contain_text('Device reference',timeout=30000);reference=a.locator('output').inner_text().split('·')[-1].strip();assert re.fullmatch('[A-Za-z0-9_-]{43}',reference)
  operator('approve');button('Try opening again').click();expect(a.locator('#state')).to_contain_text('Synced',timeout=45000);stage='Training'
  a.locator('#workspacePage header').get_by_role('button',name='Training',exact=True).click()
  for w,h in [(1440,900),(390,844),(320,720)]:
   a.set_viewport_size({'width':w,'height':h});training('Dashboard').click();expect(a.locator('#trainingApp')).to_contain_text('Training is paused');a.screenshot(path=f'local/training-live-{w}.png',full_page=True)
   for section in ['Workout','Routines','Exercises','Schedule','History','Progress','Dashboard']:
    stage=str(w)+' '+section;training(section).click();expect(training(section)).to_have_attribute('aria-pressed','true');assert a.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    if section=='Exercises':
     a.locator('#trSearch').fill('bench');expect(a.locator('.tr-library')).to_contain_text('Bench Press');a.locator('.tr-library button').first.click();expect(a.locator('dialog')).to_contain_text('Primary: Chest');button('Close').click();expect(a.locator('dialog')).not_to_be_visible()
   a.reload();expect(a.locator('#state')).to_contain_text('Synced',timeout=45000);expect(a.locator('#trainingApp')).to_contain_text('Training is paused');print(w,'PASS live Training sections, library, dismissal, refresh and overflow',flush=True)
  stage='usage and permissions';usage=a.evaluate('fetch("/api/training/usage",{cache:"no-store"}).then(r=>r.json())');open('local/training-live-usage.json','w').write(json.dumps(usage,indent=2))
  assert a.evaluate('fetch("/api/muse/training?resource=session").then(r=>r.status)')==401
  a.locator('nav a[aria-label=Today]').click();expect(a.locator('#trainingSummary')).to_contain_text('Training paused')
  a.locator('nav a[aria-label=Settings]').click();expect(a.locator('#workspacePage')).to_contain_text('Disconnected')
  assert not writes and not errors
  print('PASS live owner-only usage, Muse denied without key, Today shared paused state, disconnected Settings; no workout writes',flush=True)
 except Exception as e:
  print('FAIL live',stage,type(e).__name__,str(e)[:220],flush=True);sys.exitcode=1
 finally:
  if reference:
   operator('revoke');assert a.evaluate('fetch("/api/today",{cache:"no-store"}).then(r=>r.status)')==401;print('PASS temporary test browser revoked',flush=True)
  b.close()
if getattr(sys,'exitcode',0):sys.exit(1)
