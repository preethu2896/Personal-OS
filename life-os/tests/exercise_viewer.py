"""Model-only exercise viewer: isolated records, real WebGL, no production."""
from playwright.sync_api import sync_playwright,expect
import subprocess,json
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4567/';errors=[];requests=[]
def btn(a,n):return a.get_by_role('button',name=n,exact=True).first
def detail(a,q):a.locator('#trSearch').fill(q);a.locator('.tr-library button').first.click();expect(a.locator('dialog')).to_be_visible()
def load(a):btn(a,'Load 3D demonstration').click();expect(a.locator('#exerciseDemo')).to_have_attribute('data-status','ready',timeout=45000)
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':1440,'height':900},has_touch=True);c.add_cookies([dict(name='__Host-life',value='desktop',url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')]);a=c.new_page();a.set_default_timeout(15000);a.on('pageerror',lambda e:errors.append(str(e)));a.on('request',lambda r:requests.append(r.url) if '/demos/talktofit-' in r.url else None);a.goto(base+'health');expect(a.locator('#state')).to_contain_text('Synced',timeout=30000);a.locator('#workspacePage header').get_by_role('button',name='Training',exact=True).click();a.locator('#trainingApp').get_by_role('button',name='Exercises',exact=True).click();a.evaluate('navigator.serviceWorker.ready.then(()=>true)');a.wait_for_function('!!navigator.serviceWorker.controller')
  detail(a,'Barbell Bench Press');assert not requests;load(a);canvas=a.locator('#exerciseDemo canvas');expect(a.locator('#exerciseDemo button,#exerciseDemo select,#exerciseDemo p,#exerciseDemo a')).to_have_count(0)
  before=a.locator('#exerciseDemo').get_attribute('data-frame');a.wait_for_timeout(600);assert a.locator('#exerciseDemo').get_attribute('data-frame')!=before
  canvas.press('Space');expect(a.locator('#exerciseDemo')).to_have_attribute('data-status','paused');before=a.locator('#exerciseDemo').get_attribute('data-frame');a.wait_for_timeout(350);assert a.locator('#exerciseDemo').get_attribute('data-frame')==before
  image=canvas.screenshot();canvas.press('ArrowRight');a.wait_for_timeout(100);assert image!=canvas.screenshot();canvas.press('+');canvas.press('-');canvas.press('Home');canvas.press('r');expect(a.locator('#exerciseDemo')).to_have_attribute('data-frame','0')
  for w,h in [(1440,900),(390,844),(320,720)]:
   a.set_viewport_size({'width':w,'height':h});a.wait_for_timeout(150);assert a.evaluate('document.documentElement.scrollWidth<=innerWidth+1');a.screenshot(path=f'local/exercise-viewer-{w}.png',full_page=True)
  canvas.tap();expect(a.locator('#exerciseDemo')).to_have_attribute('data-status','playing');canvas.tap();expect(a.locator('#exerciseDemo')).to_have_attribute('data-status','paused')
  a.evaluate('window.demoNode=document.querySelector("#exerciseDemo")');btn(a,'Close').click();a.wait_for_timeout(100);assert a.evaluate('window.demoNode.dataset.status')=='disposed'
  detail(a,'Low to High Cable Fly');expect(a.locator('dialog')).to_contain_text('No compatible 3D animation');btn(a,'Close').click();a.evaluate('navigator.serviceWorker.ready.then(()=>true)');c.set_offline(True);detail(a,'Barbell Bench Press');load(a);expect(a.locator('#exerciseDemo button,#exerciseDemo select,#exerciseDemo p,#exerciseDemo a')).to_have_count(0);btn(a,'Close').click();assert not errors,errors
  print('PASS model-only 1440/390/320: removed controls/status/footer, real playback, tap/keyboard, view adjustment, offline cache and disposal');b.close()
finally:host.terminate();host.wait(timeout=10)
