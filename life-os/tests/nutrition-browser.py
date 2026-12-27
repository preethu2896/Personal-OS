"""Isolated Miniflare/Chromium fixtures only; no production records or credentials."""
from playwright.sync_api import sync_playwright,expect
import subprocess,datetime,os
os.makedirs('local',exist_ok=True)
def button(p,n):return p.get_by_role('button',name=n,exact=True).first
def settle(p):expect(p.locator('#state')).to_contain_text('Synced',timeout=15000)
def save(p):
 p.locator('dialog button[type=submit]').click();expect(p.locator('dialog')).not_to_be_visible();settle(p)
def fill(p,values):
 for k,v in values.items():p.locator(f'dialog [name="{k}"]').fill(str(v))
def profile(b,w,key):
 c=b.new_context(viewport={'width':w,'height':900 if w==1440 else 844 if w==390 else 720},is_mobile=w<500,has_touch=w<500)
 c.add_cookies([dict(name='__Host-life',value=key,url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')]);p=c.new_page();p.set_default_timeout(14000);p.goto('http://localhost:4567/health');settle(p);button(p,'Fueling').click();expect(p.locator('#nutritionApp')).to_be_visible();return p
with sync_playwright() as pw:
 for w in [1440,390,320]:
  host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
  try:
   assert host.stdout.readline().strip()=='Ready'
   b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=profile(b,w,'desktop');errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   expect(p.locator('.nutrition-metric').first).to_contain_text('Not recorded');expect(p.locator('.nutrition-metric').first).not_to_contain_text('0 kcal')
   p.screenshot(path=f'local/nutrition-{w}-empty.png',full_page=True)
   button(p,'Log meal').click();fill(p,{'Meal':'Isolated meal fixture','cal':400,'protein':20,'carbs':0});p.locator('dialog [name=category]').select_option('Breakfast');save(p)
   expect(p.locator('.nutrition-metric').nth(0)).to_contain_text('400 kcal');expect(p.locator('.nutrition-metric').nth(2)).to_contain_text('0 g');expect(p.locator('.nutrition-metric').nth(3)).to_contain_text('Not recorded')
   button(p,'Edit').click();fill(p,{'protein':25});save(p)
   button(p,'Edit targets').click();fill(p,{'cal':2200,'protein':140});p.locator('[name=confirm]').check();save(p)
   expect(p.locator('.nutrition-metric').first).to_contain_text('Target 2,200 kcal')
   button(p,'Save reusable').click();save(p);button(p,'Reusable meals').click();button(p,'Log').click();fill(p,{'Meal':'Second isolated fixture'});save(p)
   expect(p.locator('.nutrition-metric').first).to_contain_text('800 kcal');expect(p.locator('.nutrition-meal')).to_have_count(2)
   # Persist records then offline update + reload/replay, exactly one update.
   p.reload();settle(p);button(p,'Fueling').click();expect(p.locator('.nutrition-meal')).to_have_count(2)
   p.context.set_offline(True);button(p,'Edit').click();fill(p,{'cal':450});p.locator('dialog button[type=submit]').click();expect(p.locator('dialog')).not_to_be_visible();p.reload();button(p,'Fueling').click();expect(p.locator('.nutrition-metric').first).to_contain_text('850 kcal');p.context.set_offline(False);settle(p)
   p.reload();settle(p);button(p,'Fueling').click();expect(p.locator('.nutrition-meal')).to_have_count(2);expect(p.locator('.nutrition-metric').first).to_contain_text('850 kcal')
   p.screenshot(path=f'local/nutrition-{w}-recorded.png',full_page=True)
   # Close, backdrop, date navigation, history and real seven-day gaps.
   button(p,'Log meal').click();p.screenshot(path=f'local/nutrition-{w}-logging.png',full_page=True);button(p,'Close').click();expect(p.locator('dialog')).not_to_be_visible()
   button(p,'Log meal').click();p.mouse.click(2,2);expect(p.locator('dialog')).not_to_be_visible()
   button(p,'Trends').click();expect(p.locator('.nutrition-trend')).to_have_count(4);p.screenshot(path=f'local/nutrition-{w}-trends.png',full_page=True)
   button(p,'History').click();expect(p.locator('.nutrition-history')).to_have_count(2);button(p,'View day').click();button(p,'‹').click();expect(p.locator('.nutrition-metric').first).to_contain_text('Not recorded');button(p,'Today').click()
   assert p.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
   # All new actions touch targets at least 44px.
   sizes=p.locator('#nutritionApp button').evaluate_all('(els)=>els.map(e=>[e.innerText,e.getBoundingClientRect().height])');assert all(h>=44 for _,h in sizes),sizes
   if w==1440:
    other=profile(b,390,'phone');expect(other.locator('.nutrition-metric').first).to_contain_text('850 kcal');expect(other.locator('.nutrition-metric').nth(1)).to_contain_text('50 g')
    other.locator('nav a[aria-label="Today"]').click();expect(other.locator('body>main')).to_contain_text('850');expect(other.locator('body>main')).to_contain_text('2,200 kcal target')
   button(p,'Delete').click();button(p,'Delete meal').click();expect(p.locator('dialog')).not_to_be_visible();settle(p);expect(p.locator('.nutrition-meal')).to_have_count(1)
   assert not errors,errors
   print(f'PASS {w}: creation/edit/targets/reusable/offline/reload/date/trends/history/delete/dismiss/overflow/touch',flush=True)
   b.close()
  finally:host.terminate();host.wait(timeout=8)
