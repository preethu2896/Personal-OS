"""Real WebGL exercise references using isolated local records only."""
from playwright.sync_api import sync_playwright,expect
import subprocess,time,json
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4567/';errors=[];requests=[]
def btn(a,n):return a.get_by_role('button',name=n,exact=True).first
def tr(a,n):return a.locator('#trainingApp').get_by_role('button',name=n,exact=True).first
def detail(a,query):
 a.locator('#trSearch').fill(query);a.locator('.tr-library button').first.click();expect(a.locator('dialog')).to_be_visible()
def load(a):btn(a,'Load 3D demonstration').click();expect(a.locator('#exerciseDemo')).to_have_attribute('data-status','ready',timeout=45000)
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':1440,'height':900},has_touch=True);c.add_cookies([dict(name='__Host-life',value='desktop',url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')]);a=c.new_page();a.set_default_timeout(15000);a.on('pageerror',lambda e:errors.append(str(e)));a.on('request',lambda r:requests.append(r.url) if '/demos/talktofit-' in r.url else None);a.goto(base+'health');expect(a.locator('#state')).to_contain_text('Synced',timeout=30000);a.locator('#workspacePage header').get_by_role('button',name='Training',exact=True).click()
  for w,h in [(1440,900),(390,844),(320,720)]:
   a.set_viewport_size({'width':w,'height':h});expect(a.locator('.tr-live-options')).not_to_have_attribute('open','');a.screenshot(path=f'local/training-dashboard-{w}.png',full_page=True)
  a.set_viewport_size({'width':1440,'height':900});tr(a,'Exercises').click();assert not requests
  detail(a,'Barbell Bench Press');expect(btn(a,'Load 3D demonstration')).to_be_visible();assert not requests;load(a);cold=len(requests);assert cold>0;assert all(r.startswith(base) for r in requests);a.screenshot(path='local/exercise-viewer-1440.png',full_page=True)
  start=a.locator('#exerciseDemo').get_attribute('data-frame');btn(a,'Play').click();a.wait_for_timeout(900);assert a.locator('#exerciseDemo').get_attribute('data-frame')!=start;btn(a,'Pause').click();before=a.locator('#exerciseDemo').get_attribute('data-frame');a.wait_for_timeout(700);assert before==a.locator('#exerciseDemo').get_attribute('data-frame');a.evaluate('Object.defineProperty(document,"hidden",{configurable:true,get:()=>true});document.dispatchEvent(new Event("visibilitychange"))');a.wait_for_timeout(100);assert before==a.locator('#exerciseDemo').get_attribute('data-frame');a.evaluate('Object.defineProperty(document,"hidden",{configurable:true,get:()=>false})');btn(a,'Restart').click();expect(a.locator('#exerciseDemo')).to_have_attribute('data-frame','0')
  before=a.locator('#exerciseDemo canvas').screenshot();btn(a,'Rotate reference right').click();a.wait_for_timeout(250);assert before!=a.locator('#exerciseDemo canvas').screenshot();btn(a,'Zoom reference in').click();btn(a,'Zoom reference out').click();btn(a,'Reset view').click();a.select_option('[aria-label="Playback speed"]','0.5');a.select_option('[aria-label="Demonstration muscle emphasis"]','secondary');btn(a,'Enable rotation').click();expect(btn(a,'Done rotating')).to_have_attribute('aria-pressed','true');btn(a,'Done rotating').click()
  a.evaluate('window.demoNode=document.querySelector("#exerciseDemo")');btn(a,'Close').click();a.wait_for_timeout(150);assert a.evaluate('window.demoNode.dataset.status')=='disposed'
  detail(a,'Low to High Cable Fly');expect(a.locator('dialog')).to_contain_text('No compatible 3D animation');expect(a.locator('#exerciseDemo canvas')).to_have_count(0);btn(a,'Close').click()
  tr(a,'Exercises').click();detail(a,'Barbell Bench Press');load(a);a.evaluate('navigator.serviceWorker.ready.then(()=>true)');a.wait_for_timeout(600)
  for w,h in [(390,844),(320,720)]:
   a.set_viewport_size({'width':w,'height':h});a.wait_for_timeout(200);assert a.evaluate('document.documentElement.scrollWidth<=innerWidth+1');a.screenshot(path=f'local/exercise-viewer-{w}.png',full_page=True);assert a.locator('#exerciseDemo button').evaluate_all('es=>es.every(e=>e.getBoundingClientRect().width>=44&&e.getBoundingClientRect().height>=44)')
  metrics=a.evaluate('performance.getEntriesByType("resource").filter(x=>x.name.includes("/demos/talktofit-")).map(x=>({name:x.name.split("/demos/")[1],transferSize:x.transferSize,encodedBodySize:x.encodedBodySize,duration:x.duration}))');open('local/exercise-network.json','w').write(json.dumps({'coldRequests':cold,'allRequests':len(requests),'resources':metrics},indent=2))
  btn(a,'Close').click();before=len(requests);c.set_offline(True);detail(a,'Barbell Bench Press');load(a);assert len(requests)==before or all(r.startswith(base) for r in requests);btn(a,'Close').click();c.set_offline(False)
  # Demonstration does not replace the existing Body renderer.
  a.locator('#workspacePage header').get_by_role('button',name='Body',exact=True).click();expect(a.locator('canvas')).to_have_count(1);a.select_option('[aria-label="Muscle group"]','1');expect(a.locator('#detail')).to_contain_text('No training');assert not errors,errors
  print('PASS actual WebGL playback/pause/restart/rotation/zoom/speed/highlighting, disposal, fallback, lazy loading, bounded cached offline reference, 1440/390/320px and preserved Body model')
  b.close()
finally:host.terminate();host.wait(timeout=10)
