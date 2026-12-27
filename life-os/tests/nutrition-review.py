"""Empty-state review captures and partial-value UI assertions, isolated local D1 only."""
from playwright.sync_api import sync_playwright,expect
import subprocess,os
os.makedirs('docs/screenshots/nutrition',exist_ok=True)
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
def btn(p,n):return p.get_by_role('button',name=n,exact=True).first
def save(p):p.locator('dialog button[type=submit]').click();expect(p.locator('dialog')).not_to_be_visible();expect(p.locator('#state')).to_contain_text('Synced')
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);c=b.new_context(viewport={'width':1440,'height':900},has_touch=True);c.add_cookies([dict(name='__Host-life',value='desktop',url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')]);p=c.new_page();p.set_default_timeout(14000);p.goto('http://localhost:4567/health');expect(p.locator('#state')).to_contain_text('Synced');btn(p,'Fueling').click()
  for w,h in [(1440,900),(390,844),(320,720)]:
   p.set_viewport_size({'width':w,'height':h});p.evaluate('scrollTo(0,0)');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1');p.screenshot(path=f'docs/screenshots/nutrition/{w}-viewport.png');p.screenshot(path=f'docs/screenshots/nutrition/{w}-full.png',full_page=True)
   btn(p,'Log meal').click();p.screenshot(path=f'docs/screenshots/nutrition/{w}-logging.png');p.locator('dialog textarea').scroll_into_view_if_needed();expect(p.locator('dialog button[type=submit]')).to_be_visible();btn(p,'Close').click()
  btn(p,'Log meal').click();p.locator('dialog [name=Meal]').fill('Known fixture');p.locator('dialog [name=cal]').fill('100');p.locator('[name=estimate]').check();save(p);btn(p,'Save reusable').click();save(p);btn(p,'Reusable meals').click();btn(p,'Log').click();expect(p.locator('[name=estimate]')).to_be_checked();btn(p,'Close').click()
  btn(p,'Log meal').click();p.locator('dialog [name=Meal]').fill('Unknown fixture');save(p);expect(p.locator('.nutrition-metric').first).to_contain_text('1 known · 1 missing');p.locator('nav a[aria-label="Today"]').click();expect(p.locator('body>main')).to_contain_text('≥ 100');expect(p.locator('body>main')).to_contain_text('Includes estimated values');p.locator('nav a[aria-label="Health"]').click();btn(p,'Overview').click();expect(p.locator('.food')).to_contain_text('≥ 100 kcal');btn(p,'Fueling').click();btn(p,'Log meal').click();p.go_back();expect(p.locator('dialog')).not_to_be_visible();p.reload();expect(p.locator('#state')).to_contain_text('Synced');expect(p.locator('dialog')).not_to_be_visible()
  print('PASS final captures 1440/390/320; partial/estimated Today and Overview; reusable estimate; back/refresh; form scrolling')
  b.close()
finally:host.terminate();host.wait(timeout=10)
